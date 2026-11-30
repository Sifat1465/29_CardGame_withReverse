export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank = 'J' | '9' | 'A' | '10' | 'K' | 'Q' | '8' | '7' | '2' | '3';

export type GameMode = 'FORWARD' | 'REVERSE' | 'JOKER'; // Forward = '3', Reverse = '2', Joker = 'Joker (No-Trump)'

export type TrumpSelectionMode =
  | 'FORWARD_STANDARD' // Standard Trump with Forward Mode '3' (J > 9 > A > 10 > K > Q > 8 > 7)
  | 'REVERSE_MODE' // Reverse Mode with Indicator '2' (7 > 8 > Q > K > 10 > A > 9 > J)
  | 'FORWARD_JOKER' // Forward Joker (No-Trump): J > 9 > A > 10 > K > Q > 8 > 7, only led suit wins, 'Forward' under 🃏
  | 'REVERSE_JOKER' // Reverse Joker (No-Trump): Inverted 7 > 8 > Q > K > 10 > A > 9 > J, only led suit wins, 'Rev' under 🃏
  | 'JOKER' // (generic alias for Forward Joker)
  | 'SEVENTH_CARD' // 7th card dealt to bidder automatically becomes secret Trump
  | 'STANDARD'
  | 'REVERSE';

export interface Card {
  id: string; // e.g. "hearts-J"
  suit: Suit;
  rank: Rank;
  points: number;
}

export interface IndicatorCard {
  value: '2' | '3';
  mode: GameMode;
  name: string;
  description: string;
}

export type PlayerId = 0 | 1 | 2 | 3; // 0: South (Player 1), 1: East (Player 2), 2: North (Player 3), 3: West (Player 4)
export type TeamId = 0 | 1; // Team 0 = Player 1 & 3; Team 1 = Player 2 & 4

export interface Player {
  id: PlayerId;
  name: string;
  team: TeamId;
  isHuman: boolean;
  avatar: string;
}

export interface PlayedCard {
  card: Card;
  playerId: PlayerId;
  revealedTrumpOnThisPlay?: boolean;
}

export interface Trick {
  trickNumber: number; // 1 to 8
  leadPlayerId: PlayerId;
  cards: PlayedCard[];
  winnerPlayerId?: PlayerId;
  points: number; // Sum of card points + (1 point if 8th trick)
}

export type GamePhase =
  | 'DEAL_FIRST_FOUR'
  | 'BIDDING'
  | 'CHOOSE_TRUMP_AND_MODE'
  | 'PICK_SEVENTH_CARD'
  | 'SEVENTH_CARD_ZERO_POINTS'
  | 'DEAL_REMAINING_FOUR'
  | 'ASK_SINGLE_HAND'
  | 'DOUBLING'
  | 'TRICK_PLAY'
  | 'ROUND_OVER'
  | 'MATCH_OVER';

export interface BiddingState {
  currentBidderIndex: PlayerId;
  highestBid: number;
  highestBidder: PlayerId | null;
  consecutivePasses: number;
  passedPlayers: PlayerId[];
  biddingHistory: { playerId: PlayerId; bid: number | 'PASS' }[];
  minBid: number; // starts at 16
  maxBid: number; // 28
}

export interface DoubleState {
  doubledBy: PlayerId | null; // opponent of highest bidder
  redoubledBy: PlayerId | null; // member of highest bidder team
  multiplier: 1 | 2 | 4; // 1 = normal, 2 = doubled, 4 = redoubled
  status: 'PENDING' | 'RESOLVED';
}

export interface MarriageState {
  declared: boolean;
  declaredBy: PlayerId | null;
  trumpSuit: Suit;
  targetAdjustment: number; // -4 or +4
}

export interface RoundScore {
  team0Points: number; // Team 1 (Players 1 & 3)
  team1Points: number; // Team 2 (Players 2 & 4)
  team0Pits: number; // Count of pits/tricks won by Team 1
  team1Pits: number; // Count of pits/tricks won by Team 2
  lastTrickWinnerTeam: TeamId | null;
  lastTrickWinnerPlayer: PlayerId | null;
  lastTrickPoints: number;
}

export interface MatchScore {
  team0GamePoints: number; // starts at 0, target +6 (or opponent -6)
  team1GamePoints: number; // starts at 0, target +6 (or opponent -6)
  roundsPlayed: number;
}

export interface RoundState {
  dealerId: PlayerId;
  currentTurn: PlayerId;
  hands: Record<PlayerId, Card[]>;
  trumpSuit: Suit | null;
  gameMode: GameMode | null; // FORWARD ('3') or REVERSE ('2')
  trumpSelectionMode: TrumpSelectionMode;
  indicatorCard: Card | null; // Chosen face-down indicator card (for Joker modes)
  jokerRank: Rank | null; // The calculated supreme Joker rank
  seventhCard: Card | null; // The 7th card dealt to bidder (for 7th Card mode)
  firstHandCards?: Card[]; // The 4 cards dealt to bidder in the 1st batch (for reference during trump setting)
  secondBatchCards?: Card[]; // The 4 cards dealt to bidder in the 2nd batch (for 7th Card selection)
  pendingFullHands?: Record<PlayerId, Card[]>; // Full 8-card hands waiting to be dealt once 7th card trump is confirmed
  
  isSingleHand?: boolean; // Single Hand challenge: partner sits out; bidder must win all 8 tricks alone (+3/-3 pts)
  singleHandPlayerId?: PlayerId | null;
  singleHandVotes?: Partial<Record<PlayerId, boolean>>; // votes in ASK_SINGLE_HAND phase (true = declared single hand, false = passed)

  trumpRevealed: boolean;
  trumpRevealedBy: PlayerId | null;
  trumpRevealedInTrick: number | null;
  
  bidding: BiddingState;
  finalBid: number;
  biddingTeam: TeamId | null;
  highestBidder: PlayerId | null;
  
  effectiveTarget: number; // base bid +/- marriage modification (clamped 16..28)
  doubling: DoubleState;
  marriage: MarriageState | null;

  tricks: Trick[];
  currentTrick: Trick;
  roundScore: RoundScore;
  phase: GamePhase;
  
  logs: string[];
}
