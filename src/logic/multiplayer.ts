import Peer, { DataConnection } from 'peerjs';
import { ClientAction, HostMessage, RoomConfig } from '../types/multiplayer';
import { PlayerId } from '../types/game';

// Peer prefix to avoid colliding with other apps on the public peer server
export const PEER_ID_PREFIX = 'twenty-nine-game-';

export function formatRoomPeerId(roomCode: string): string {
  return `${PEER_ID_PREFIX}${roomCode.trim().toLowerCase()}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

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
        callbacks.onClientMessage(conn, data as ClientAction);
      } catch (e) {
        console.error('Error handling client message:', e);
      }
    });

    conn.on('close', () => {
      connections.delete(conn.peer);
      callbacks.onClientDisconnected(conn);
    });

    conn.on('error', (err) => {
      console.warn('Connection error with peer:', conn.peer, err);
      connections.delete(conn.peer);
      callbacks.onClientDisconnected(conn);
    });
  });

  peer.on('error', (err) => {
    console.error('Host peer error:', err);
    callbacks.onError(err);
  });

  const broadcast = (message: HostMessage) => {
    connections.forEach((conn) => {
      if (conn.open) {
        conn.send(message);
      }
    });
  };

  const sendTo = (peerId: string, message: HostMessage) => {
    const conn = connections.get(peerId);
    if (conn && conn.open) {
      conn.send(message);
    }
  };

  const destroy = () => {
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
    onConnected: () => void;
    onHostMessage: (msg: HostMessage) => void;
    onDisconnected: () => void;
    onError: (err: any) => void;
  }
): ClientNetworkManager {
  const peer = new Peer({
    debug: 1,
  });

  let connection: DataConnection | null = null;
  const targetHostId = formatRoomPeerId(roomCode);

  peer.on('open', () => {
    const conn = peer.connect(targetHostId, {
      reliable: true,
    });
    connection = conn;

    conn.on('open', () => {
      callbacks.onConnected();
    });

    conn.on('data', (data) => {
      try {
        callbacks.onHostMessage(data as HostMessage);
      } catch (e) {
        console.error('Error handling host message:', e);
      }
    });

    conn.on('close', () => {
      callbacks.onDisconnected();
    });

    conn.on('error', (err) => {
      callbacks.onError(err);
    });
  });

  peer.on('error', (err) => {
    console.error('Client peer error:', err);
    callbacks.onError(err);
  });

  const sendAction = (action: ClientAction) => {
    if (connection && connection.open) {
      connection.send(action);
    } else {
      console.warn('Cannot send action, connection not open:', action);
    }
  };

  const destroy = () => {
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
