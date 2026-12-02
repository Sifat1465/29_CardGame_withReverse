import Peer, { DataConnection } from 'peerjs';
import { ClientAction, HostMessage, RoomConfig } from '../types/multiplayer';
import { PlayerId } from '../types/game';

// Peer prefix to avoid colliding with other apps on the public peer server
export const PEER_ID_PREFIX = 'twentynine28-room-';

export function formatRoomPeerId(roomCode: string): string {
  const sanitized = roomCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${PEER_ID_PREFIX}${sanitized}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Global high-availability STUN + OpenRelay TURN servers across Google, Cloudflare, Mozilla, Twilio & Metered
// This enables reliable peer-to-peer gameplay across different countries, symmetric NATs, firewalls, and mobile data (4G/5G)
export const PEER_ICE_CONFIG = {
  iceServers: [
    // Google STUN (Global Anycast)
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    // Cloudflare STUN (Global Edge)
    { urls: 'stun:stun.cloudflare.com:3478' },
    // Mozilla STUN
    { urls: 'stun:stun.services.mozilla.com:3478' },
    // Twilio Global STUN
    { urls: 'stun:global.stun.twilio.com:3478' },
    // OpenRelay Free Global TURN Servers (Relays UDP & TCP over 80 and 443 across international networks & CGNAT)
    {
      urls: [
        'turn:openrelay.metered.ca:80',
        'turn:openrelay.metered.ca:443',
        'turn:openrelay.metered.ca:443?transport=tcp',
      ],
      username: 'openrelayproject',
      credential: 'openrelayproject',
    },
  ],
  iceCandidatePoolSize: 10,
};

export interface HostNetworkManager {
  peer: Peer;
  roomCode: string;
  connections: Map<string, DataConnection>; // peerId -> DataConnection
  broadcast: (message: HostMessage) => void;
  sendTo: (peerId: string, message: HostMessage) => void;
  destroy: () => void;
}

export interface ClientNetworkManager {
  peer: Peer;
  connection: DataConnection | null;
  sendAction: (action: ClientAction) => void;
  destroy: () => void;
}

/**
 * Initialize Host Peer and listen for player connections
 */
export function startHostSession(
  roomCode: string,
  callbacks: {
    onOpen: (peerId: string) => void;
    onClientConnected: (conn: DataConnection) => void;
    onClientMessage: (conn: DataConnection, action: ClientAction) => void;
    onClientDisconnected: (conn: DataConnection) => void;
    onError: (err: any) => void;
  }
): HostNetworkManager {
  const hostPeerId = formatRoomPeerId(roomCode);
  const peer = new Peer(hostPeerId, {
    debug: 1,
    config: PEER_ICE_CONFIG,
  });

  const connections = new Map<string, DataConnection>();

  peer.on('open', (id) => {
    callbacks.onOpen(id);
  });

  peer.on('connection', (conn) => {
    connections.set(conn.peer, conn);

    conn.on('open', () => {
      callbacks.onClientConnected(conn);
    });

    conn.on('data', (data) => {
      try {
        const action = data as ClientAction;
        if (action.type === 'PING') {
          try {
            conn.send({ type: 'PONG', timestamp: action.timestamp });
          } catch {}
          return;
        }
        if (action.type === 'PONG') {
          return;
        }
        callbacks.onClientMessage(conn, action);
      } catch (e) {
        console.error('Error handling client message:', e);
      }
    });

    conn.on('close', () => {
      if (connections.get(conn.peer) === conn) {
        connections.delete(conn.peer);
        callbacks.onClientDisconnected(conn);
      }
    });

    conn.on('error', (err) => {
      console.warn('Connection error with peer:', conn.peer, err);
      if (connections.get(conn.peer) === conn) {
        connections.delete(conn.peer);
        callbacks.onClientDisconnected(conn);
      }
    });
  });

  peer.on('disconnected', () => {
    if (!peer.destroyed) {
      try {
        peer.reconnect();
      } catch (e) {
        console.warn('Host peer reconnect failed:', e);
      }
    }
  });

  peer.on('error', (err: any) => {
    console.error('Host peer error:', err);
    callbacks.onError(err);
  });

  const broadcast = (message: HostMessage) => {
    connections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send(message);
        } catch (e) {
          console.error('Broadcast send error:', e);
        }
      }
    });
  };

  const sendTo = (peerId: string, message: HostMessage) => {
    const conn = connections.get(peerId);
    if (conn && conn.open) {
      try {
        conn.send(message);
      } catch (e) {
        console.error('SendTo error:', e);
      }
    }
  };

  // Heartbeat keepalive every 4 seconds to maintain NAT pinholes across international & mobile carriers
  const heartbeatInterval = setInterval(() => {
    connections.forEach((conn) => {
      if (conn.open) {
        try {
          conn.send({ type: 'PING', timestamp: Date.now() });
        } catch {}
      }
    });
  }, 4000);

  const destroy = () => {
    clearInterval(heartbeatInterval);
    connections.forEach((conn) => {
      try {
        conn.close();
      } catch {
        // ignore
      }
    });
    connections.clear();
    try {
      peer.destroy();
    } catch {
      // ignore
    }
  };

  return {
    peer,
    roomCode,
    connections,
    broadcast,
    sendTo,
    destroy,
  };
}

/**
 * Initialize Client Peer and connect to Host room
 */
export function startClientSession(
  roomCode: string,
  callbacks: {
    onConnected: (sendAction: (action: ClientAction) => void) => void;
    onHostMessage: (msg: HostMessage) => void;
    onDisconnected: () => void;
    onError: (err: any) => void;
  }
): ClientNetworkManager {
  const peer = new Peer({
    debug: 1,
    config: PEER_ICE_CONFIG,
  });

  let connection: DataConnection | null = null;
  let isConnected = false;
  let connectionTimeout: any = null;
  const targetHostId = formatRoomPeerId(roomCode);

  const sendAction = (action: ClientAction) => {
    if (connection && connection.open) {
      try {
        connection.send(action);
      } catch (e) {
        console.error('Error sending action to host:', e);
      }
    } else {
      console.warn('Cannot send action, connection not open:', action);
    }
  };

  peer.on('open', () => {
    // Note: Do NOT pass { reliable: true } as PeerJS reliable emulation hangs on mobile
    const conn = peer.connect(targetHostId);
    connection = conn;

    // Timeout if connection does not open within 18 seconds (allows international TURN negotiation)
    connectionTimeout = setTimeout(() => {
      if (!isConnected) {
        console.warn('Connection to host timed out');
        try {
          conn.close();
        } catch {}
        callbacks.onError(
          new Error('Connection timed out. Make sure the Host room is open and both devices have internet.')
        );
      }
    }, 18000);

    conn.on('open', () => {
      isConnected = true;
      if (connectionTimeout) clearTimeout(connectionTimeout);
      callbacks.onConnected(sendAction);
    });

    conn.on('data', (data) => {
      try {
        const msg = data as HostMessage;
        if (msg.type === 'PING') {
          try {
            conn.send({ type: 'PONG', timestamp: msg.timestamp });
          } catch {}
          return;
        }
        if (msg.type === 'PONG') {
          return;
        }
        callbacks.onHostMessage(msg);
      } catch (e) {
        console.error('Error handling host message:', e);
      }
    });

    conn.on('close', () => {
      if (connectionTimeout) clearTimeout(connectionTimeout);
      callbacks.onDisconnected();
    });

    conn.on('error', (err) => {
      if (connectionTimeout) clearTimeout(connectionTimeout);
      console.error('Client data connection error:', err);
      callbacks.onError(err);
    });
  });

  peer.on('error', (err: any) => {
    if (connectionTimeout) clearTimeout(connectionTimeout);
    console.error('Client peer error:', err);
    if (err?.type === 'peer-unavailable') {
      callbacks.onError(
        new Error(`Room "${roomCode}" not found. Check the code and make sure the Host created the room.`)
      );
    } else {
      callbacks.onError(err);
    }
  });

  const destroy = () => {
    if (connectionTimeout) clearTimeout(connectionTimeout);
    if (connection) {
      try {
        connection.close();
      } catch {
        // ignore
      }
    }
    try {
      peer.destroy();
    } catch {
      // ignore
    }
  };

  return {
    peer,
    connection,
    sendAction,
    destroy,
  };
}
