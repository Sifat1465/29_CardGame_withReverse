import { Card, GameMode, IndicatorCard, PlayerId, Rank, Suit } from '../types/game';

export const SUITS: Suit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export const RANKS: Rank[] = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];

export const CARD_POINTS: Record<Rank, number> = {
  J: 3,
  9: 2,
  A: 1,
  10: 1,
  K: 0,
  Q: 0,
  8: 0,
  7: 0,
  2: 0,
  3: 0,
};

export const INDICATOR_CARDS: Record<GameMode, IndicatorCard> = {
  FORWARD: {
    value: '3',
    mode: 'FORWARD',
    name: '3 - Forward Mode',
    description: 'Standard Hierarchy: J > 9 > A > 10 > K > Q > 8 > 7 (Jacks are highest)',
  },
  REVERSE: {
    value: '2',
    mode: 'REVERSE',
    name: '2 - Reverse Mode',
    description: 'Inverted Hierarchy: 7 > 8 > Q > K > 10 > A > 9 > J (Sevens are highest!)',
  },
  JOKER: {
    value: '3',
    mode: 'JOKER',
    name: '🃏 Joker Mode',
    description: 'No-Trump: Forward Hierarchy (J > 9 > A > 10 > K > Q > 8 > 7), only led suit wins',
  },
};

export const SUIT_ORDER: Record<Suit, number> = {
  spades: 0,
  hearts: 1,
  clubs: 2,
  diamonds: 3,
};

export const RANK_ORDER_FORWARD: Record<Rank, number> = {
  J: 0,
  '9': 1,
  A: 2,
  '10': 3,
  K: 4,
  Q: 5,
  '8': 6,
  '7': 7,
  '3': 8,
  '2': 9,
};

export const RANK_ORDER_REVERSE: Record<Rank, number> = {
  '7': 0,
  '8': 1,
  Q: 2,
  K: 3,
  '10': 4,
  A: 5,
  '9': 6,
  J: 7,
  '2': 8,
  '3': 9,
};

/**
 * Sort cards cleanly by suit (all hearts together, all spades together, etc.)
 * and within each suit in rank hierarchy order.
 * 
 * CRITICAL RULE (Bug Fix):
 * Visual hand-sorting order must strictly remain in standard high-to-low order
 * (J > 9 > A > 10 > K > Q > 8 > 7) for both user and opponents/AI, even when Reverse
 * mode is active, so opponents cannot deduce the secret mode from the hand alignment.
 * Only trick-winning evaluation uses reverse card hierarchy, not the hand display sorting.
 */
export function sortHand(cards: Card[], _mode: GameMode = 'FORWARD'): Card[] {
  return [...cards].sort((a, b) => {
    if (a.suit !== b.suit) {
      return SUIT_ORDER[a.suit] - SUIT_ORDER[b.suit];
    }
    return RANK_ORDER_FORWARD[a.rank] - RANK_ORDER_FORWARD[b.rank];
  });
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        points: CARD_POINTS[rank],
      });
    }
  }
  return deck;
}

/**
 * Fisher-Yates shuffle
 */
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Deal first 4 cards to each of the 4 players and sort each hand by suit & rank
 */
export function dealFirstBatch(
  shuffledDeck: Card[],
  dealerId: PlayerId
): { hands: Record<PlayerId, Card[]>; remainingDeck: Card[] } {
  const hands: Record<PlayerId, Card[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
  };

  const remaining = [...shuffledDeck];
  for (let round = 0; round < 4; round++) {
    for (let p = 1; p <= 4; p++) {
      const pid = ((dealerId + p) % 4) as PlayerId;
      const card = remaining.shift();
      if (card) hands[pid].push(card);
    }
  }

  for (let p = 0; p < 4; p++) {
    const pid = p as PlayerId;
    hands[pid] = sortHand(hands[pid], 'FORWARD');
  }

  return { hands, remainingDeck: remaining };
}

/**
 * Deal remaining 4 cards to each player and capture the specific 2nd batch for each player
 */
export function dealSecondBatch(
  existingHands: Record<PlayerId, Card[]>,
  remainingDeck: Card[],
  dealerId: PlayerId,
  mode: GameMode = 'FORWARD'
): {
  hands: Record<PlayerId, Card[]>;
  dealtBatches: Record<PlayerId, Card[]>;
} {
  const hands: Record<PlayerId, Card[]> = {
    0: [...existingHands[0]],
    1: [...existingHands[1]],
    2: [...existingHands[2]],
    3: [...existingHands[3]],
  };

  const dealtBatches: Record<PlayerId, Card[]> = {
    0: [],
    1: [],
    2: [],
    3: [],
  };

  const remaining = [...remainingDeck];
  for (let round = 0; round < 4; round++) {
    for (let p = 1; p <= 4; p++) {
      const pid = ((dealerId + p) % 4) as PlayerId;
      const card = remaining.shift();
      if (card) {
        hands[pid].push(card);
        dealtBatches[pid].push(card);
      }
    }
  }

  // Auto-sort each player's complete 8-card hand by suit and rank
  for (let p = 0; p < 4; p++) {
    const pid = p as PlayerId;
    hands[pid] = sortHand(hands[pid], mode);
  }

  return { hands, dealtBatches };
}

export const SUIT_INFO: Record<
  Suit,
  { name: string; symbol: string; color: string; bgColor: string }
> = {
  spades: { name: 'Spades', symbol: '♠', color: 'text-slate-900', bgColor: 'bg-slate-100' },
  hearts: { name: 'Hearts', symbol: '♥', color: 'text-rose-600', bgColor: 'bg-rose-50' },
  diamonds: { name: 'Diamonds', symbol: '♦', color: 'text-red-500', bgColor: 'bg-red-50' },
  clubs: { name: 'Clubs', symbol: '♣', color: 'text-slate-900', bgColor: 'bg-slate-100' },
};
