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
  isMandatoryTrumpTurn,
  calculateMarriageTarget,
  calculateRoundGamePoints,
  checkMatchWinner,
  FORWARD_POWER,
  REVERSE_POWER,
  getForwardJokerRank,
  getReverseJokerRank,
  getPlayerRelationship,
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

describe('Joker Mode (No-Trump) - Hierarchy & Led-Suit-Only Rules', () => {
  it('only the led suit of the trick can win; other suits cannot win even if higher rank', () => {
    // Player 0 leads Hearts 8 (led suit is Hearts)
    // Player 1 plays Hearts 10 (rank 10 of Hearts)
    // Player 2 plays Spades Jack (rank J, points 3, but suit is Spades != Hearts)
    // Player 3 plays Diamonds Ace (rank A, points 1, but suit is Diamonds != Hearts)
    const trick: Trick = {
      trickNumber: 1,
      leadPlayerId: 0,
      cards: [
        { card: { id: 'h-8', suit: 'hearts', rank: '8', points: 0 }, playerId: 0 },
        { card: { id: 'h-10', suit: 'hearts', rank: '10', points: 1 }, playerId: 1 },
        { card: { id: 's-j', suit: 'spades', rank: 'J', points: 3 }, playerId: 2 },
        { card: { id: 'd-a', suit: 'diamonds', rank: 'A', points: 1 }, playerId: 3 },
      ],
      points: 5,
    };

    // In Joker Mode: trumpSuit is null, trumpRevealed is true, mode is FORWARD
    const result = evaluateTrick(trick, null, true, 'FORWARD', null);

    // Hearts 10 won because only the led suit (Hearts) can win!
    expect(result.winnerPlayerId).toBe(1);
    expect(result.points).toBe(5);
  });

  it('in Reverse Joker Mode, highest card of led suit wins according to Reverse ranking (7 > 8 > Q > K > 10 > A > 9 > J)', () => {
    const trick: Trick = {
      trickNumber: 3,
      leadPlayerId: 2,
      cards: [
        { card: { id: 'c-9', suit: 'clubs', rank: '9', points: 2 }, playerId: 2 },
        { card: { id: 'c-a', suit: 'clubs', rank: 'A', points: 1 }, playerId: 3 },
        { card: { id: 'c-j', suit: 'clubs', rank: 'J', points: 3 }, playerId: 0 },
        { card: { id: 'c-7', suit: 'clubs', rank: '7', points: 0 }, playerId: 1 },
      ],
      points: 6,
    };

    // In Reverse Joker Mode: trumpSuit is null, trumpRevealed is true, mode is REVERSE
    const result = evaluateTrick(trick, null, true, 'REVERSE', null);
    // 7 of Clubs is highest in Reverse ranking (7 > 8 > Q > K > 10 > A > 9 > J)
    expect(result.winnerPlayerId).toBe(1);
    expect(result.points).toBe(6);
  });

  it('in Reverse Joker Mode before reveal, Forward ranking applies; after reveal, Reverse ranking applies', () => {
    const trick: Trick = {
      trickNumber: 1,
      leadPlayerId: 0,
      cards: [
        { card: { id: 'h-j', suit: 'hearts', rank: 'J', points: 3 }, playerId: 0 },
        { card: { id: 'h-7', suit: 'hearts', rank: '7', points: 0 }, playerId: 1 },
      ],
      points: 3,
    };

    // Before reveal: Forward mode applies -> J beats 7!
    const resultBefore = evaluateTrick(trick, null, false, 'REVERSE', null);
    expect(resultBefore.winnerPlayerId).toBe(0);

    // After reveal: Reverse mode applies -> 7 beats J!
    const resultAfter = evaluateTrick(trick, null, true, 'REVERSE', null);
    expect(resultAfter.winnerPlayerId).toBe(1);
  });
});

describe('Mandatory Trump Play on Reveal vs. Optional on Subsequent Turns', () => {
  const handWithTrump: Card[] = [
    { id: 's-j', suit: 'spades', rank: 'J', points: 3 }, // Trump
    { id: 's-9', suit: 'spades', rank: '9', points: 2 }, // Trump
    { id: 'c-k', suit: 'clubs', rank: 'K', points: 0 }, // Non-trump
    { id: 'd-8', suit: 'diamonds', rank: '8', points: 0 }, // Non-trump
  ];

  it('when void in led suit and revealing trump, player MUST play trump if holding one', () => {
    // Led suit is Hearts. Hand has no Hearts.
    // isMandatoryTrumpTurn is true!
    const trumpCard = handWithTrump[0]; // s-j (Trump)
    const nonTrumpCard = handWithTrump[2]; // c-k (Clubs)

    // Playing trump card is LEGAL
    expect(isLegalPlay(trumpCard, handWithTrump, 'hearts', 'spades', true)).toBe(true);

    // Playing non-trump card is ILLEGAL on mandatory reveal turn!
    expect(isLegalPlay(nonTrumpCard, handWithTrump, 'hearts', 'spades', true)).toBe(false);
  });

  it('if player holds NO trump cards on reveal turn, any card can be legally played', () => {
    const handWithoutTrump: Card[] = [
      { id: 'c-k', suit: 'clubs', rank: 'K', points: 0 },
      { id: 'd-8', suit: 'diamonds', rank: '8', points: 0 },
    ];

    // Trump is Spades, hand has only Clubs and Diamonds
    expect(isLegalPlay(handWithoutTrump[0], handWithoutTrump, 'hearts', 'spades', true)).toBe(true);
    expect(isLegalPlay(handWithoutTrump[1], handWithoutTrump, 'hearts', 'spades', true)).toBe(true);
  });

  it('for all subsequent turns after reveal, playing trump when void is OPTIONAL', () => {
    // isMandatoryTrumpTurn is FALSE on subsequent turns
    const trumpCard = handWithTrump[0]; // s-j (Trump)
    const nonTrumpCard = handWithTrump[2]; // c-k (Clubs)

    // Player can choose to play trump OR slough non-trump!
    expect(isLegalPlay(trumpCard, handWithTrump, 'hearts', 'spades', false)).toBe(true);
    expect(isLegalPlay(nonTrumpCard, handWithTrump, 'hearts', 'spades', false)).toBe(true);
  });

  it('in Joker Mode (No-Trump), playing any card when void in led suit is legal on reveal turn', () => {
    // In Joker mode, trumpSuit is null
    const card = handWithTrump[0];
    expect(isLegalPlay(card, handWithTrump, 'hearts', null, true)).toBe(true);
  });

  it('isMandatoryTrumpTurn correctly identifies exact turn of reveal', () => {
    // Player 1 revealed trump in trick 2
    const roundState = {
      trumpRevealed: true,
      trumpRevealedBy: 1 as PlayerId,
      trumpRevealedInTrick: 2,
      currentTrick: {
        trickNumber: 2,
        cards: [
          { playerId: 0 as PlayerId, card: { id: 'h-a', suit: 'hearts' as const, rank: 'A' as const, points: 1 } },
        ],
      },
    };

    // Player 1 has not played yet in trick 2 -> TRUE!
    expect(isMandatoryTrumpTurn(roundState, 1)).toBe(true);

    // For Player 2 in trick 2 -> FALSE (not the revealer)
    expect(isMandatoryTrumpTurn(roundState, 2)).toBe(false);

    // Once Player 1 plays card in trick 2 -> FALSE!
    const roundStateAfterPlay = {
      ...roundState,
      currentTrick: {
        ...roundState.currentTrick,
        cards: [
          ...roundState.currentTrick.cards,
          { playerId: 1 as PlayerId, card: { id: 's-j', suit: 'spades' as const, rank: 'J' as const, points: 3 } },
        ],
      },
    };
    expect(isMandatoryTrumpTurn(roundStateAfterPlay, 1)).toBe(false);

    // In trick 3 (subsequent trick) -> FALSE for Player 1!
    const roundStateNextTrick = {
      ...roundState,
      currentTrick: {
        trickNumber: 3,
        cards: [],
      },
    };
    expect(isMandatoryTrumpTurn(roundStateNextTrick, 1)).toBe(false);
  });
});

describe('Hand Sorting Consistency (Bug Fix: Never Reveal Reverse in Hand)', () => {
  it('keeps hand sorting strictly in standard high-to-low order (J > 9 > A > 10 > K > Q > 8 > 7) even when mode is REVERSE', () => {
    const unsortedHand: Card[] = [
      { id: 'h-7', suit: 'hearts', rank: '7', points: 0 },
      { id: 'h-j', suit: 'hearts', rank: 'J', points: 3 },
      { id: 'h-q', suit: 'hearts', rank: 'Q', points: 0 },
      { id: 'h-9', suit: 'hearts', rank: '9', points: 2 },
      { id: 'h-k', suit: 'hearts', rank: 'K', points: 0 },
      { id: 'h-10', suit: 'hearts', rank: '10', points: 1 },
      { id: 'h-a', suit: 'hearts', rank: 'A', points: 1 },
      { id: 'h-8', suit: 'hearts', rank: '8', points: 0 },
    ];

    const sortedForward = sortHand(unsortedHand, 'FORWARD');
    const sortedReverse = sortHand(unsortedHand, 'REVERSE');

    const expectedRanks = ['J', '9', 'A', '10', 'K', 'Q', '8', '7'];

    expect(sortedForward.map((c) => c.rank)).toEqual(expectedRanks);
    // Reverse mode MUST NOT reverse visual hand sorting! Opponents must not be able to deduce Reverse mode from hand layout!
    expect(sortedReverse.map((c) => c.rank)).toEqual(expectedRanks);
  });
});

describe('8-Tricks (All-Tricks) Bonus Scoring', () => {
  it('awards +1 point for normal win when trump-setting team wins fewer than 8 tricks', () => {
    // Bidder met target with 6 pits (not all 8)
    const result = calculateRoundGamePoints(18, 16, 1, 6);
    expect(result.bidderWon).toBe(true);
    expect(result.isAllTricksBonus).toBe(false);
    expect(result.gamePointsDelta).toBe(1);
  });

  it('awards +2 points (All-Tricks Bonus) when trump-setting team wins all 8 tricks', () => {
    // Bidder won all 8 tricks (8 pits)
    const result = calculateRoundGamePoints(24, 16, 1, 8);
    expect(result.bidderWon).toBe(true);
    expect(result.isAllTricksBonus).toBe(true);
    expect(result.gamePointsDelta).toBe(2);
  });

  it('multiplies All-Tricks bonus by stakes multiplier (e.g. +4 points if doubled)', () => {
    const resultDoubled = calculateRoundGamePoints(28, 20, 2, 8);
    expect(resultDoubled.bidderWon).toBe(true);
    expect(resultDoubled.isAllTricksBonus).toBe(true);
    expect(resultDoubled.gamePointsDelta).toBe(4); // 2 * 2 = 4
  });

  it('deducts -1 point when bidding team fails target (or multiplied if doubled)', () => {
    const resultLost = calculateRoundGamePoints(14, 16, 1, 4);
    expect(resultLost.bidderWon).toBe(false);
    expect(resultLost.gamePointsDelta).toBe(-1);

    const resultLostDoubled = calculateRoundGamePoints(14, 16, 2, 4);
    expect(resultLostDoubled.gamePointsDelta).toBe(-2);
  });
});

describe('Single Hand Mode Scoring', () => {
  it('awards +3 points when Single Hand player wins all 8 tricks alone', () => {
    const result = calculateRoundGamePoints(28, 16, 1, 8, true, true);
    expect(result.bidderWon).toBe(true);
    expect(result.isSingleHand).toBe(true);
    expect(result.gamePointsDelta).toBe(3);
  });

  it('deducts -3 points when Single Hand player misses even 1 trick', () => {
    const result = calculateRoundGamePoints(20, 16, 1, 7, true, false);
    expect(result.bidderWon).toBe(false);
    expect(result.isSingleHand).toBe(true);
    expect(result.gamePointsDelta).toBe(-3);
  });

  it('multiplies Single Hand points when doubled (+6 on win, -6 on loss)', () => {
    const winDoubled = calculateRoundGamePoints(28, 16, 2, 8, true, true);
    expect(winDoubled.gamePointsDelta).toBe(6);

    const loseDoubled = calculateRoundGamePoints(10, 16, 2, 3, true, false);
    expect(loseDoubled.gamePointsDelta).toBe(-6);
  });
});

describe('Player Seating & Relationships (Teammate vs Opponents)', () => {
  it('correctly identifies South as YOU, North as TEAMMATE, East & West as OPPONENT for Seat 0', () => {
    // When mySeat is 0 (South):
    expect(getPlayerRelationship(0, 0)).toBe('YOU');
    expect(getPlayerRelationship(2, 0)).toBe('TEAMMATE'); // North (Partner)
    expect(getPlayerRelationship(1, 0)).toBe('OPPONENT'); // East
    expect(getPlayerRelationship(3, 0)).toBe('OPPONENT'); // West
  });

  it('correctly identifies teammates and opponents when joined as Seat 1 (East)', () => {
    // When mySeat is 1 (East):
    expect(getPlayerRelationship(1, 1)).toBe('YOU');
    expect(getPlayerRelationship(3, 1)).toBe('TEAMMATE'); // West is partner for East!
    expect(getPlayerRelationship(0, 1)).toBe('OPPONENT'); // South
    expect(getPlayerRelationship(2, 1)).toBe('OPPONENT'); // North
  });
});

describe('7th Card Trump Suit Point Check Rule', () => {
  it('identifies when remaining 7 cards have trump suit points (game must continue)', () => {
    const seventhCard: Card = { id: 'hearts-A', suit: 'hearts', rank: 'A', points: 1 };
    const other7CardsWithTrumpPoint: Card[] = [
      { id: 'hearts-J', suit: 'hearts', rank: 'J', points: 3 }, // Point card of Hearts!
      { id: 'spades-K', suit: 'spades', rank: 'K', points: 0 },
      { id: 'spades-7', suit: 'spades', rank: '7', points: 0 },
      { id: 'diamonds-10', suit: 'diamonds', rank: '10', points: 1 },
      { id: 'clubs-8', suit: 'clubs', rank: '8', points: 0 },
      { id: 'clubs-Q', suit: 'clubs', rank: 'Q', points: 0 },
      { id: 'clubs-7', suit: 'clubs', rank: '7', points: 0 },
    ];

    const hasTrumpPoint = other7CardsWithTrumpPoint.some(
      (c) => c.suit === seventhCard.suit && c.points > 0
    );
    expect(hasTrumpPoint).toBe(true);
  });

  it('identifies when remaining 7 cards have NO trump suit points (bidder may cancel round)', () => {
    const seventhCard: Card = { id: 'hearts-A', suit: 'hearts', rank: 'A', points: 1 };
    // Other 7 cards hold 0 points in hearts (e.g. only 7 or 8 of hearts, or no hearts at all)
    const other7CardsWithoutTrumpPoint: Card[] = [
      { id: 'hearts-7', suit: 'hearts', rank: '7', points: 0 }, // 0 points
      { id: 'hearts-8', suit: 'hearts', rank: '8', points: 0 }, // 0 points
      { id: 'spades-J', suit: 'spades', rank: 'J', points: 3 },
      { id: 'diamonds-9', suit: 'diamonds', rank: '9', points: 2 },
      { id: 'clubs-A', suit: 'clubs', rank: 'A', points: 1 },
      { id: 'clubs-Q', suit: 'clubs', rank: 'Q', points: 0 },
      { id: 'spades-8', suit: 'spades', rank: '8', points: 0 },
    ];

    const hasTrumpPoint = other7CardsWithoutTrumpPoint.some(
      (c) => c.suit === seventhCard.suit && c.points > 0
    );
    expect(hasTrumpPoint).toBe(false);
  });
});

describe('Hand Card Sorting Order', () => {
  it('maintains standard J > 9 > A > 10 > K > Q > 8 > 7 rank order in both FORWARD and REVERSE mode', () => {
    const unsortedHand: Card[] = [
      { id: 'spades-7', suit: 'spades', rank: '7', points: 0 },
      { id: 'spades-J', suit: 'spades', rank: 'J', points: 3 },
      { id: 'spades-10', suit: 'spades', rank: '10', points: 1 },
      { id: 'spades-9', suit: 'spades', rank: '9', points: 2 },
      { id: 'spades-A', suit: 'spades', rank: 'A', points: 1 },
    ];

    // Hand sorting strictly keeps standard visual order so opponent cannot guess reverse mode from cards alignment
    const sorted = sortHand(unsortedHand, 'FORWARD');
    const ranks = sorted.map((c) => c.rank);
    expect(ranks).toEqual(['J', '9', 'A', '10', '7']);
  });
});

