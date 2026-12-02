import { Card, GameMode, MatchScore, PlayerId, RoundState, Suit, TrumpSelectionMode } from './game';

export interface NetworkPlayer {
  id: string; // Peer ID
  seatId: PlayerId; // 0 (South), 1 (East), 2 (North), 3 (West)
  name: string;
  isHost: boolean;
  isReady: boolean;
  connected: boolean;
}

export interface RoomConfig {
  roomCode: string;
  hostPeerId: string;
  isMatchStarted: boolean;
  players: Record<PlayerId, NetworkPlayer | null>; // null = AI Bot
}

// Actions sent from Client to Host
export type ClientAction =
  | { type: 'JOIN_ROOM'; name: string; requestedSeat?: PlayerId }
  | { type: 'CLAIM_SEAT'; seatId: PlayerId; name: string }
  | { type: 'SET_READY'; isReady: boolean }
  | { type: 'START_MATCH' }
  | { type: 'PING'; timestamp: number }
  | { type: 'PONG'; timestamp: number }
  | { type: 'BID_ACTION'; playerId: PlayerId; action: number | 'PASS' }
  | {
      type: 'SELECT_TRUMP_AND_MODE';
      playerId: PlayerId;
      selectionMode: TrumpSelectionMode;
      selectedSuit: Suit | null;
      mode: GameMode;
      indicatorCard: Card | null;
      isSingleHand?: boolean;
    }
  | {
      type: 'CONFIRM_SEVENTH_CARD';
      playerId: PlayerId;
      chosenCard: Card;
      mode: GameMode;
      isSingleHand?: boolean;
    }
  | { type: 'TOGGLE_SINGLE_HAND'; playerId: PlayerId; isSingleHand: boolean }
  | { type: 'DECLARE_SINGLE_HAND'; playerId: PlayerId; declare: boolean }
  | { type: 'CANCEL_ROUND_SEVENTH_CARD'; playerId: PlayerId }
  | { type: 'CONTINUE_FROM_ZERO_POINTS'; playerId: PlayerId }
  | { type: 'CONCEDE_ROUND'; playerId: PlayerId }
  | { type: 'DOUBLE_ACTION'; playerId: PlayerId; multiplier: 1 | 2 | 4 }
  | { type: 'REVEAL_TRUMP'; playerId: PlayerId }
  | { type: 'PLAY_CARD'; playerId: PlayerId; card: Card }
  | { type: 'DECLARE_MARRIAGE'; playerId: PlayerId }
  | { type: 'SKIP_TRICK_DELAY' }
  | { type: 'NEXT_ROUND' }
  | { type: 'RESET_MATCH' };

// Messages sent from Host to Clients
export type HostMessage =
  | {
      type: 'ROOM_STATE';
      roomConfig: RoomConfig;
      assignedSeat?: PlayerId;
    }
  | {
      type: 'MATCH_STARTED';
      round: RoundState;
      matchScore: MatchScore;
      roomConfig: RoomConfig;
    }
  | {
      type: 'GAME_SYNC';
      round: RoundState;
      matchScore: MatchScore;
      roomConfig: RoomConfig;
    }
  | {
      type: 'PLAYER_JOINED';
      player: NetworkPlayer;
    }
  | {
      type: 'PLAYER_LEFT';
      seatId: PlayerId;
    }
  | {
      type: 'PING';
      timestamp: number;
    }
  | {
      type: 'PONG';
      timestamp: number;
    }
  | {
      type: 'ERROR_MSG';
      message: string;
    };
