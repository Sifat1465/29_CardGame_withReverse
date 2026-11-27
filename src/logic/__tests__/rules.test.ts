import { describe, it, expect } from 'vitest';
import {
  createDeck,
  CARD_POINTS,
  dealFirstBatch,
  dealSecondBatch,
  INDICATOR_CARDS,
  sortHand,
} from '../deck';
import {
  getCardPower,
  compareCardsInSuit,
  evaluateTrick,
  isLegalPlay,
  calculateMarriageTarget,
  calculateRoundGamePoints,
  checkMatchWinner,
  FORWARD_POWER,
  REVERSE_POWER,
  getForwardJokerRank,
  getReverseJokerRank,
} from '../rules';
import { Card, Trick, PlayerId } from '../../types/game';

describe('29 Card Game - Deck & Point Values', () => {
  it('should create standard 32-card deck with correct card point values', () => {
    const deck = createDeck();
    expect(deck.length).toBe(32);

    expect(CARD_POINTS['J']).toBe(3);
    expect(CARD_POINTS['9']).toBe(2);
    expect(CARD_POINTS['A']).toBe(1);
    expect(CARD_POINTS['10']).toBe(1);
    expect(CARD_POINTS['K']).toBe(0);
    expect(CARD_POINTS['Q']).toBe(0);
    expect(CARD_POINTS['8']).toBe(0);
    expect(CARD_POINTS['7']).toBe(0);

    const totalPoints = deck.reduce((sum, c) => sum + c.points, 0);
    expect(totalPoints).toBe(28);
  });

  it('should support Indicator Cards "3" for Forward and "2" for Reverse', () => {
    expect(INDICATOR_CARDS.FORWARD.value).toBe('3');
    expect(INDICATOR_CARDS.FORWARD.mode).toBe('FORWARD');

    expect(INDICATOR_CARDS.REVERSE.value).toBe('2');
    expect(INDICATOR_CARDS.REVERSE.mode).toBe('REVERSE');
  });

  it('should auto-sort hand grouping all suits together serially', () => {
    const unsortedHand: Card[] = [
      { id: 'h-7', suit: 'hearts', rank: '7', points: 0 },
      { id: 's-j', suit: 'spades', rank: 'J', points: 3 },
      { id: 'h-j', suit: 'hearts', rank: 'J', points: 3 },
      { id: 'c-a', suit: 'clubs', rank: 'A', points: 1 },
      { id: 's-9', suit: 'spades', rank: '9', points: 2 },
      { id: 'h-9', suit: 'hearts', rank: '9', points: 2 },
    ];

    const sorted = sortHand(unsortedHand, 'FORWARD');

    // Spades first (J then 9)
    expect(sorted[0].suit).toBe('spades');
    expect(sorted[0].rank).toBe('J');
    expect(sorted[1].suit).toBe('spades');
    expect(sorted[1].rank).toBe('9');

    // Hearts second (J then 9 then 7) - all hearts together!
    expect(sorted[2].suit).toBe('hearts');
    expect(sorted[2].rank).toBe('J');
    expect(sorted[3].suit).toBe('hearts');
    expect(sorted[3].rank).toBe('9');
    expect(sorted[4].suit).toBe('hearts');
    expect(sorted[4].rank).toBe('7');

    // Clubs third
    expect(sorted[5].suit).toBe('clubs');
    expect(sorted[5].rank).toBe('A');
  });

  it('should deal 4 cards first and 4 cards second to all 4 players', () => {
    const deck = createDeck();
    const batch1 = dealFirstBatch(deck, 0);
    expect(batch1.hands[0].length).toBe(4);
    expect(batch1.hands[1].length).toBe(4);
    expect(batch1.hands[2].length).toBe(4);
    expect(batch1.hands[3].length).toBe(4);
    expect(batch1.remainingDeck.length).toBe(16);

    const batch2 = dealSecondBatch(batch1.hands, batch1.remainingDeck, 0);
    expect(batch2.hands[0].length).toBe(8);
    expect(batch2.hands[1].length).toBe(8);
    expect(batch2.hands[2].length).toBe(8);
    expect(batch2.hands[3].length).toBe(8);
    expect(batch2.dealtBatches[0].length).toBe(4);
    expect(batch2.dealtBatches[1].length).toBe(4);
    expect(batch2.dealtBatches[2].length).toBe(4);
    expect(batch2.dealtBatches[3].length).toBe(4);
  });
});

describe('7th Card Mode Logic', () => {
  it('correctly identifies point cards (> 0) vs zero-point cards (= 0)', () => {
    // Points > 0: J (3), 9 (2), A (1), 10 (1) -> Must continue
    const jack: Card = { id: 'c-J', suit: 'clubs', rank: 'J', points: 3 };
    const nine: Card = { id: 'h-9', suit: 'hearts', rank: '9', points: 2 };
    const ace: Card = { id: 's-A', suit: 'spades', rank: 'A', points: 1 };
    const ten: Card = { id: 'd-10', suit: 'diamonds', rank: '10', points: 1 };

    expect(jack.points > 0).toBe(true);
    expect(nine.points > 0).toBe(true);
    expect(ace.points > 0).toBe(true);
    expect(ten.points > 0).toBe(true);

    // Points = 0: K, Q, 8, 7 -> Can continue or cancel round
    const king: Card = { id: 'c-K', suit: 'clubs', rank: 'K', points: 0 };
    const queen: Card = { id: 'h-Q', suit: 'hearts', rank: 'Q', points: 0 };
    const eight: Card = { id: 's-8', suit: 'spades', rank: '8', points: 0 };
    const seven: Card = { id: 'd-7', suit: 'diamonds', rank: '7', points: 0 };

    expect(king.points === 0).toBe(true);
    expect(queen.points === 0).toBe(true);
    expect(eight.points === 0).toBe(true);
    expect(seven.points === 0).toBe(true);
  });
});

describe('Joker Modes (Forward Joker & Reverse Joker)', () => {
  it('calculates Forward Joker rank (immediately higher in hierarchy)', () => {
    // If 9 revealed -> J is Forward Joker
    expect(getForwardJokerRank('9')).toBe('J');
    // If A revealed -> 9 is Forward Joker
    expect(getForwardJokerRank('A')).toBe('9');
    // If 10 revealed -> A is Forward Joker
    expect(getForwardJokerRank('10')).toBe('A');
    // If K revealed -> 10 is Forward Joker
    expect(getForwardJokerRank('K')).toBe('10');
    // If Q revealed -> K is Forward Joker
    expect(getForwardJokerRank('Q')).toBe('K');
    // If 8 revealed -> Q is Forward Joker
    expect(getForwardJokerRank('8')).toBe('Q');
    // If 7 revealed -> 8 is Forward Joker
    expect(getForwardJokerRank('7')).toBe('8');
    // If J revealed -> wraps to 7
    expect(getForwardJokerRank('J')).toBe('7');
  });

  it('calculates Reverse Joker rank (immediately lower in hierarchy)', () => {
    // If J revealed -> 9 is Reverse Joker
    expect(getReverseJokerRank('J')).toBe('9');
    // If 9 revealed -> A is Reverse Joker
    expect(getReverseJokerRank('9')).toBe('A');
    // If A revealed -> 10 is Reverse Joker
    expect(getReverseJokerRank('A')).toBe('10');
    // If 10 revealed -> K is Reverse Joker
    expect(getReverseJokerRank('10')).toBe('K');
    // If K revealed -> Q is Reverse Joker
    expect(getReverseJokerRank('K')).toBe('Q');
    // If Q revealed -> 8 is Reverse Joker
    expect(getReverseJokerRank('Q')).toBe('8');
    // If 8 revealed -> 7 is Reverse Joker
    expect(getReverseJokerRank('8')).toBe('7');
    // If 7 revealed -> wraps to J
    expect(getReverseJokerRank('7')).toBe('J');
  });

  it('evaluates trick strictly in FORWARD mode before trump is revealed, even if Reverse mode was set', () => {
    // Player 0 leads Heart Jack (points 3, forward power 7).
    // Player 1 plays Heart 7 (points 0, reverse power 7, forward power 0).
    const trick: Trick = {
      trickNumber: 1,
      leadPlayerId: 0,
      cards: [
        { card: { id: 'h-j', suit: 'hearts', rank: 'J', points: 3 }, playerId: 0 },
        { card: { id: 'h-7', suit: 'hearts', rank: '7', points: 0 }, playerId: 1 },
      ],
      points: 3,
    };

    // Mode is 'REVERSE', but trumpRevealed is FALSE!
    // Before reveal, Forward mode MUST be used! So Jack beats 7!
    const resultUnrevealed = evaluateTrick(trick, 'spades', false, 'REVERSE', 'A');
    expect(resultUnrevealed.winnerPlayerId).toBe(0); // Jack won!

    // If trump WAS revealed, then Reverse mode applies and 7 beats Jack!
    const resultRevealed = evaluateTrick(trick, 'spades', true, 'REVERSE', 'A');
    expect(resultRevealed.winnerPlayerId).toBe(1); // 7 won!
  });

  it('evaluates trick where Joker beats standard higher cards', () => {
    // Spades is Trump. Indicator was 10, so Ace is Forward Joker!
    const cardS_J: Card = { id: 's-j', suit: 'spades', rank: 'J', points: 3 };
    const cardS_A: Card = { id: 's-a', suit: 'spades', rank: 'A', points: 1 }; // Joker!
    const cardH_9: Card = { id: 'h-9', suit: 'hearts', rank: '9', points: 2 };

    const trick: Trick = {
      trickNumber: 2,
      leadPlayerId: 0,
      cards: [
        { card: cardH_9, playerId: 0 },
        { card: cardS_J, playerId: 1 }, // Trump Jack
        { card: cardS_A, playerId: 2 }, // Trump Ace (JOKER!)
      ],
      points: 0,
    };

    // Ace of Spades is the Joker, so it must beat Jack of Spades!
    const result = evaluateTrick(trick, 'spades', true, 'FORWARD', 'A');
    expect(result.winnerPlayerId).toBe(2);
  });

  it('evaluates trick points strictly based on cards with no 8th trick bonus (total 28 points)', () => {
    // 8th trick with Jack (3), 9 (2), 8 (0), 7 (0)
    const trick8: Trick = {
      trickNumber: 8,
      leadPlayerId: 0,
      cards: [
        { card: { id: 'c-j', suit: 'clubs', rank: 'J', points: 3 }, playerId: 0 },
        { card: { id: 'c-9', suit: 'clubs', rank: '9', points: 2 }, playerId: 1 },
        { card: { id: 'c-8', suit: 'clubs', rank: '8', points: 0 }, playerId: 2 },
        { card: { id: 'c-7', suit: 'clubs', rank: '7', points: 0 }, playerId: 3 },
      ],
      points: 5,
    };

    const result = evaluateTrick(trick8, 'spades', false, 'FORWARD', null);
    // Points must be exactly 3 + 2 = 5 (no +1 bonus)
    expect(result.points).toBe(5);
  });
});

describe('Card Power & Mode Hierarchy (Critical Rule)', () => {
  it('FORWARD MODE: J > 9 > A > 10 > K > Q > 8 > 7', () => {
    const ranks = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'] as const;
    for (let i = 0; i < ranks.length - 1; i++) {
      const higher = ranks[i];
      const lower = ranks[i + 1];
      expect(FORWARD_POWER[higher]).toBeGreaterThan(FORWARD_POWER[lower]);
      expect(getCardPower(higher, 'FORWARD')).toBeGreaterThan(getCardPower(lower, 'FORWARD'));
    }
  });

  it('REVERSE MODE: 7 > 8 > Q > K > 10 > A > 9 > J', () => {
    const ranks = ['7', '8', 'Q', 'K', '10', 'A', '9', 'J'] as const;
    for (let i = 0; i < ranks.length - 1; i++) {
      const higher = ranks[i];
      const lower = ranks[i + 1];
      expect(REVERSE_POWER[higher]).toBeGreaterThan(REVERSE_POWER[lower]);
      expect(getCardPower(higher, 'REVERSE')).toBeGreaterThan(getCardPower(lower, 'REVERSE'));
    }

    expect(getCardPower('7', 'REVERSE')).toBe(7);
    expect(getCardPower('J', 'REVERSE')).toBe(0);
  });

  it('In Reverse Mode, Card point values remain strictly unchanged', () => {
    expect(CARD_POINTS['J']).toBe(3);
    expect(CARD_POINTS['9']).toBe(2);
    expect(CARD_POINTS['A']).toBe(1);
    expect(CARD_POINTS['10']).toBe(1);
    expect(CARD_POINTS['7']).toBe(0);
  });
});

describe('Marriage Rule (Exact Clamping & Formulas)', () => {
  it('reduces target by 4 if held by bidding team with minimum floor 16', () => {
    // If Bid was 21, new Target is 17
    expect(calculateMarriageTarget(21, 0, 0).newTarget).toBe(17);
    // If Bid was 18, new Target is 16 (floor 16)
    expect(calculateMarriageTarget(18, 0, 0).newTarget).toBe(16);
    // If Bid was 16, stays 16
    expect(calculateMarriageTarget(16, 0, 0).newTarget).toBe(16);
  });

  it('increases target by 4 if held by opponent team with maximum cap 28', () => {
    // If Bid was 20, new Target is 24
    expect(calculateMarriageTarget(20, 1, 0).newTarget).toBe(24);
    // If Bid was 26, new Target is 28 (capped at 28)
    expect(calculateMarriageTarget(26, 1, 0).newTarget).toBe(28);
    // If Bid was 28, stays 28
    expect(calculateMarriageTarget(28, 1, 0).newTarget).toBe(28);
  });
});

describe('7th Card Mode - Zero Points in Remaining 7 Cards Rule', () => {
  it('correctly detects when remaining 7 cards have 0 point cards (No J, 9, A, 10)', () => {
    const trumpCard: Card = { id: 'c-trump', suit: 'spades', rank: 'J', points: 3 };

    // 7 cards with only K, Q, 8, 7
    const zeroPointOther7: Card[] = [
      { id: 'c1', suit: 'hearts', rank: 'K', points: 0 },
      { id: 'c2', suit: 'hearts', rank: 'Q', points: 0 },
      { id: 'c3', suit: 'diamonds', rank: '8', points: 0 },
      { id: 'c4', suit: 'diamonds', rank: '7', points: 0 },
      { id: 'c5', suit: 'clubs', rank: 'K', points: 0 },
      { id: 'c6', suit: 'clubs', rank: '8', points: 0 },
      { id: 'c7', suit: 'spades', rank: '7', points: 0 },
    ];

    const hasPointInOther7 = zeroPointOther7.some((c) => c.points > 0);
    const other7TotalPoints = zeroPointOther7.reduce((s, c) => s + c.points, 0);

    expect(hasPointInOther7).toBe(false);
    expect(other7TotalPoints).toBe(0);
  });

  it('correctly detects when remaining 7 cards contain at least one point card (e.g. 10 or 9 or A)', () => {
    const normalOther7: Card[] = [
      { id: 'c1', suit: 'hearts', rank: '10', points: 1 },
      { id: 'c2', suit: 'hearts', rank: 'Q', points: 0 },
      { id: 'c3', suit: 'diamonds', rank: '8', points: 0 },
      { id: 'c4', suit: 'diamonds', rank: '7', points: 0 },
      { id: 'c5', suit: 'clubs', rank: 'K', points: 0 },
      { id: 'c6', suit: 'clubs', rank: '8', points: 0 },
      { id: 'c7', suit: 'spades', rank: '7', points: 0 },
    ];

    const hasPointInOther7 = normalOther7.some((c) => c.points > 0);
    expect(hasPointInOther7).toBe(true);
  });
});

describe('Target Impossibility Rule (Early Concede Option)', () => {
  it('correctly calculates when target is impossible based on opponent points', () => {
    // Total deck points: 28
    const checkImpossible = (opponentPoints: number, target: number) => {
      const maxPossibleBiddingPoints = 28 - opponentPoints;
      return maxPossibleBiddingPoints < target;
    };

    // Target 16: opponent has 12 -> max 16 -> NOT impossible yet
    expect(checkImpossible(12, 16)).toBe(false);
    // Target 16: opponent has 13 -> max 15 -> IMPOSSIBLE!
    expect(checkImpossible(13, 16)).toBe(true);

    // Target 20: opponent has 8 -> max 20 -> NOT impossible yet
    expect(checkImpossible(8, 20)).toBe(false);
    // Target 20: opponent has 9 -> max 19 -> IMPOSSIBLE!
    expect(checkImpossible(9, 20)).toBe(true);

    // Target 24: opponent has 5 -> max 23 -> IMPOSSIBLE!
    expect(checkImpossible(5, 24)).toBe(true);
  });
});

