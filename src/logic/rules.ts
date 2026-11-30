import {
  Card,
  GameMode,
  PlayerId,
  Rank,
  Suit,
  TeamId,
  PlayedCard,
  Trick,
} from '../types/game';

/**
 * Standard 29 Rank Hierarchy:
 * J > 9 > A > 10 > K > Q > 8 > 7
 */
export const HIERARCHY_RANKS: Rank[] = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];

export const FORWARD_POWER: Record<Rank, number> = {
  J: 7,
  '9': 6,
  A: 5,
  '10': 4,
  K: 3,
  Q: 2,
  '8': 1,
  '7': 0,
  '3': 0,
  '2': 0,
};

export const REVERSE_POWER: Record<Rank, number> = {
  '7': 7,
  '8': 6,
  Q: 5,
  K: 4,
  '10': 3,
  A: 2,
  '9': 1,
  J: 0,
  '2': 0,
  '3': 0,
};

/**
 * Forward Joker:
 * When revealed, the card immediately higher in the rank hierarchy
 * of the same suit becomes the supreme Joker / Trump!
 * (e.g., if 9 is revealed, J is the Forward Joker).
 */
export function getForwardJokerRank(indicatorRank: Rank): Rank {
  const idx = HIERARCHY_RANKS.indexOf(indicatorRank);
  const higherIdx = (idx - 1 + HIERARCHY_RANKS.length) % HIERARCHY_RANKS.length;
  return HIERARCHY_RANKS[higherIdx];
}

/**
 * Reverse Joker:
 * When revealed, the card immediately lower in rank of the same suit
 * becomes the supreme Joker / Trump!
 * (e.g., if 9 is revealed, A is the Reverse Joker).
 */
export function getReverseJokerRank(indicatorRank: Rank): Rank {
  const idx = HIERARCHY_RANKS.indexOf(indicatorRank);
  const lowerIdx = (idx + 1) % HIERARCHY_RANKS.length;
  return HIERARCHY_RANKS[lowerIdx];
}

export function getCardPower(
  rank: Rank,
  mode: GameMode = 'FORWARD',
  isJoker: boolean = false
): number {
  if (isJoker) return 10; // Supreme Trump Power!
  return mode === 'REVERSE' ? REVERSE_POWER[rank] : FORWARD_POWER[rank];
}

/**
 * Compare two cards of the same suit in the given game mode and Joker setting.
 */
export function compareCardsInSuit(
  cardA: Card,
  cardB: Card,
  mode: GameMode = 'FORWARD',
  jokerRank: Rank | null = null,
  isTrumpSuit: boolean = false
): number {
  if (isTrumpSuit && jokerRank) {
    const aIsJoker = cardA.rank === jokerRank;
    const bIsJoker = cardB.rank === jokerRank;
    if (aIsJoker && !bIsJoker) return 1;
    if (!aIsJoker && bIsJoker) return -1;
  }
  return getCardPower(cardA.rank, mode) - getCardPower(cardB.rank, mode);
}

/**
 * Check if player has cards of a specific suit
 */
export function hasSuit(hand: Card[], suit: Suit): boolean {
  return hand.some((c) => c.suit === suit);
}

/**
 * Get all cards of a given suit in hand
 */
export function getCardsOfSuit(hand: Card[], suit: Suit): Card[] {
  return hand.filter((c) => c.suit === suit);
}

/**
 * Check if a card can be legally played.
 *
 * Rules:
 * 1. Must follow led suit if player holds any card of that suit.
 * 2. Mandatory Trump Play Rule on Reveal:
 *    - When a player cannot follow the lead suit and chooses to reveal the hidden trump,
 *      that specific player who revealed the trump MUST play a trump card on that exact turn
 *      (if they have at least one trump card in their hand).
 *    - For all subsequent turns after the reveal (including for the player who revealed it),
 *      playing a trump card when void in the lead suit is OPTIONAL (players can play any card they want).
 *    - In Joker Mode (No-Trump), there is no trump suit, so any card can be played when void in the led suit.
 */
export function isLegalPlay(
  card: Card,
  hand: Card[],
  ledSuit: Suit | null,
  trumpSuit: Suit | null,
  isMandatoryTrumpTurn: boolean = false
): boolean {
  if (!hand.some((c) => c.id === card.id)) return false;

  // Leading card: any card in hand is valid
  if (!ledSuit) return true;

  // Must follow led suit if player has it
  const playerHasLedSuit = hasSuit(hand, ledSuit);
  if (playerHasLedSuit) {
    return card.suit === ledSuit;
  }

  // Player does NOT have led suit:
  // If this is the exact turn where this player revealed the hidden trump,
  // this specific player MUST play a trump card if they have at least one in hand.
  if (isMandatoryTrumpTurn && trumpSuit) {
    const playerHasTrump = hasSuit(hand, trumpSuit);
    if (playerHasTrump) {
      return card.suit === trumpSuit;
    }
  }

  // For all subsequent turns after the reveal (including for the player who revealed it),
  // playing a trump card when void in the lead suit is optional (players can play any card they want).
  return true;
}

/**
 * Helper to determine if the current play is the exact turn where the player revealed trump
 */
export function isMandatoryTrumpTurn(
  round: {
    trumpRevealed: boolean;
    trumpRevealedBy: PlayerId | null;
    trumpRevealedInTrick: number | null;
    currentTrick: { trickNumber: number; cards: { playerId: PlayerId }[] };
  },
  playerId: PlayerId
): boolean {
  return (
    round.trumpRevealed &&
    round.trumpRevealedBy === playerId &&
    round.trumpRevealedInTrick === round.currentTrick.trickNumber &&
    !round.currentTrick.cards.some((p) => p.playerId === playerId)
  );
}

/**
 * Determine the winner of a trick and points in that trick.
 */
export function evaluateTrick(
  trick: Trick,
  trumpSuit: Suit | null,
  trumpRevealed: boolean,
  mode: GameMode = 'FORWARD',
  jokerRank: Rank | null = null
): { winnerPlayerId: PlayerId; points: number } {
  if (trick.cards.length === 0) {
    throw new Error('Cannot evaluate empty trick');
  }

  // CRITICAL RULE:
  // Before Trump is revealed, all cards of the led suit are evaluated strictly
  // according to FORWARD mode (J > 9 > A > 10 > K > Q > 8 > 7), even if Reverse
  // Mode or Reverse Joker was secretly set by the bidder!
  // Only ONCE Trump is revealed does the active Mode (Reverse/Forward) and Joker rank apply!
  const effectiveMode: GameMode = trumpRevealed ? mode : 'FORWARD';
  const effectiveJokerRank: Rank | null = trumpRevealed ? jokerRank : null;

  const ledSuit = trick.cards[0].card.suit;
  let winningPlay: PlayedCard = trick.cards[0];
  let isWinningPlayTrump = trumpRevealed && trumpSuit !== null && trick.cards[0].card.suit === trumpSuit;

  const points = trick.cards.reduce((sum, play) => sum + play.card.points, 0);

  for (let i = 0; i < trick.cards.length; i++) {
    const play = trick.cards[i];
    const isTrump = trumpRevealed && trumpSuit !== null && play.card.suit === trumpSuit;

    if (i === 0) {
      winningPlay = play;
      isWinningPlayTrump = isTrump;
      continue;
    }

    if (isTrump) {
      if (!isWinningPlayTrump) {
        // First trump beats any led suit card
        winningPlay = play;
        isWinningPlayTrump = true;
      } else {
        // Both are trumps: compare in active mode with Joker rank check!
        if (compareCardsInSuit(play.card, winningPlay.card, effectiveMode, effectiveJokerRank, true) > 0) {
          winningPlay = play;
        }
      }
    } else if (!isWinningPlayTrump) {
      // Neither is trump: must match led suit to win
      if (play.card.suit === ledSuit) {
        if (compareCardsInSuit(play.card, winningPlay.card, effectiveMode) > 0) {
          winningPlay = play;
        }
      }
    }
  }

  return {
    winnerPlayerId: winningPlay.playerId,
    points,
  };
}

/**
 * Live trick evaluation helper to show who currently has the winning card on the table
 */
export function getCurrentTrickStatus(
  trick: Trick,
  trumpSuit: Suit | null,
  trumpRevealed: boolean,
  mode: GameMode = 'FORWARD',
  jokerRank: Rank | null = null
): { winningPlayerId: PlayerId | null; winningCard: Card | null; points: number } {
  if (trick.cards.length === 0) {
    return { winningPlayerId: null, winningCard: null, points: 0 };
  }

  const result = evaluateTrick(trick, trumpSuit, trumpRevealed, mode, jokerRank);
  const winningPlay = trick.cards.find((p) => p.playerId === result.winnerPlayerId);

  return {
    winningPlayerId: result.winnerPlayerId,
    winningCard: winningPlay?.card || null,
    points: result.points,
  };
}

/**
 * Marriage (Pair) check:
 * A player holding both King (K) and Queen (Q) of the Trump suit can declare Marriage.
 * (In Joker Mode / No-Trump, trumpSuit is null, so marriage is not available).
 */
export function checkMarriageAvailable(hand: Card[], trumpSuit: Suit | null): boolean {
  if (!trumpSuit) return false;
  const hasK = hand.some((c) => c.suit === trumpSuit && c.rank === 'K');
  const hasQ = hand.some((c) => c.suit === trumpSuit && c.rank === 'Q');
  return hasK && hasQ;
}

/**
 * Check if any player at the table holds both K and Q of the Trump suit
 */
export function findMarriageHolder(
  hands: Record<PlayerId, Card[]>,
  trumpSuit: Suit | null
): { available: boolean; playerId: PlayerId | null; teamId: TeamId | null } {
  if (!trumpSuit) return { available: false, playerId: null, teamId: null };
  for (let p = 0; p < 4; p++) {
    const pid = p as PlayerId;
    if (checkMarriageAvailable(hands[pid], trumpSuit)) {
      return { available: true, playerId: pid, teamId: getPlayerTeam(pid) };
    }
  }
  return { available: false, playerId: null, teamId: null };
}

/**
 * Apply Marriage modification to target:
 * - If held by Bidding Team: Target = Bid - 4 (minimum floor 16).
 * - If held by Opponent Team: Target = Bid + 4 (capped at maximum 28).
 */
export function calculateMarriageTarget(
  baseTarget: number,
  declarerTeam: TeamId,
  biddingTeam: TeamId
): { newTarget: number; adjustment: number } {
  const isBiddingTeam = declarerTeam === biddingTeam;
  const adjustment = isBiddingTeam ? -4 : 4;
  const rawTarget = baseTarget + adjustment;
  const newTarget = Math.max(16, Math.min(28, rawTarget));
  return {
    newTarget,
    adjustment: newTarget - baseTarget,
  };
}

/**
 * Round Scoring
 * - Standard Win: +1 point (multiplied by Doubling multiplier)
 * - All 8-Tricks Bonus: +2 points if the trump-setting team wins all 8 tricks (8 pits)
 * - Single Hand Challenge:
 *   - Win (all 8 tricks won alone): +3 points
 *   - Loss (misses even 1 trick): -3 points
 */
export function calculateRoundGamePoints(
  biddingTeamPoints: number,
  effectiveTarget: number,
  multiplier: 1 | 2 | 4 = 1,
  biddingTeamPits?: number,
  isSingleHand?: boolean,
  singleHandWon?: boolean
): {
  bidderWon: boolean;
  gamePointsDelta: number;
  isAllTricksBonus?: boolean;
  isSingleHand?: boolean;
} {
  if (isSingleHand) {
    const bidderWon = !!singleHandWon;
    const delta = (bidderWon ? 3 : -3) * multiplier;
    return {
      bidderWon,
      gamePointsDelta: delta,
      isSingleHand: true,
    };
  }

  const bidderWon = biddingTeamPoints >= effectiveTarget;
  const isAllTricksBonus = bidderWon && biddingTeamPits === 8;
  const basePoints = isAllTricksBonus ? 2 : 1;
  const delta = (bidderWon ? basePoints : -1) * multiplier;

  return {
    bidderWon,
    gamePointsDelta: delta,
    isAllTricksBonus,
    isSingleHand: false,
  };
}

/**
 * Check if match is finished (+6 or -6)
 */
export function checkMatchWinner(
  team0GamePoints: number,
  team1GamePoints: number
): { isGameOver: boolean; winningTeam: TeamId | null } {
  if (team0GamePoints >= 6 || team1GamePoints <= -6) {
    return { isGameOver: true, winningTeam: 0 };
  }
  if (team1GamePoints >= 6 || team0GamePoints <= -6) {
    return { isGameOver: true, winningTeam: 1 };
  }
  return { isGameOver: false, winningTeam: null };
}

/**
 * Get Team of Player
 */
export function getPlayerTeam(playerId: PlayerId): TeamId {
  return playerId === 0 || playerId === 2 ? 0 : 1;
}

export type PlayerRelationship = 'YOU' | 'TEAMMATE' | 'OPPONENT';

export function getPlayerRelationship(
  targetPlayerId: PlayerId,
  myPlayerId: PlayerId = 0
): PlayerRelationship {
  if (targetPlayerId === myPlayerId) return 'YOU';
  return getPlayerTeam(targetPlayerId) === getPlayerTeam(myPlayerId)
    ? 'TEAMMATE'
    : 'OPPONENT';
}

export const PLAYER_CONFIGS: {
  id: PlayerId;
  name: string;
  role: string;
  team: TeamId;
  position: 'south' | 'east' | 'north' | 'west';
}[] = [
  { id: 0, name: 'You', role: 'South', team: 0, position: 'south' },
  { id: 1, name: 'East', role: 'East', team: 1, position: 'east' },
  { id: 2, name: 'North', role: 'North', team: 0, position: 'north' },
  { id: 3, name: 'West', role: 'West', team: 1, position: 'west' },
];

/**
 * Get clean display name for any player, respecting human custom names in solo or room multiplayer
 */
export function getPlayerDisplayName(
  playerId: PlayerId,
  playerName?: string,
  players?: Record<PlayerId, { name: string } | null> | null
): string {
  if (players && players[playerId]?.name) {
    return players[playerId]!.name;
  }
  if (playerId === 0 && playerName && playerName.trim()) {
    return playerName.trim();
  }
  return PLAYER_CONFIGS[playerId]?.name || `Player ${playerId + 1}`;
}
