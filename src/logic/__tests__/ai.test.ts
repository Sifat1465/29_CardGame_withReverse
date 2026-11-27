import { describe, it, expect } from 'vitest';
import { evaluateBestSuitAndMode, getAIBid, shouldAIRevealTrump } from '../ai';
import { Card, Trick } from '../../types/game';

describe('AI Strategy & Decision Making', () => {
  it('identifies REVERSE MODE when holding multiple 7s and 8s', () => {
    // Hand rich in 7s and 8s
    const hand: Card[] = [
      { id: 's-7', suit: 'spades', rank: '7', points: 0 },
      { id: 's-8', suit: 'spades', rank: '8', points: 0 },
      { id: 's-q', suit: 'spades', rank: 'Q', points: 0 },
      { id: 'h-7', suit: 'hearts', rank: '7', points: 0 },
    ];

    const strategy = evaluateBestSuitAndMode(hand);
    expect(strategy.suit).toBe('spades');
    expect(strategy.mode).toBe('REVERSE');
  });

  it('identifies FORWARD MODE when holding Jacks and 9s', () => {
    const hand: Card[] = [
      { id: 'h-j', suit: 'hearts', rank: 'J', points: 3 },
      { id: 'h-9', suit: 'hearts', rank: '9', points: 2 },
      { id: 'h-a', suit: 'hearts', rank: 'A', points: 1 },
      { id: 's-j', suit: 'spades', rank: 'J', points: 3 },
    ];

    const strategy = evaluateBestSuitAndMode(hand);
    expect(strategy.suit).toBe('hearts');
    expect(strategy.mode).toBe('FORWARD');
  });

  it('bids properly on strong hand and passes on weak hand', () => {
    const strongHand: Card[] = [
      { id: 'h-j', suit: 'hearts', rank: 'J', points: 3 },
      { id: 'h-9', suit: 'hearts', rank: '9', points: 2 },
      { id: 'h-a', suit: 'hearts', rank: 'A', points: 1 },
      { id: 'h-10', suit: 'hearts', rank: '10', points: 1 },
    ];
    const weakHand: Card[] = [
      { id: 'h-k', suit: 'hearts', rank: 'K', points: 0 },
      { id: 's-k', suit: 'spades', rank: 'K', points: 0 },
      { id: 'c-8', suit: 'clubs', rank: '8', points: 0 },
      { id: 'd-10', suit: 'diamonds', rank: '10', points: 1 },
    ];

    const strongBid = getAIBid(1, strongHand, 0, false);
    expect(strongBid).toBe(16);

    const weakBid = getAIBid(1, weakHand, 17, false);
    expect(weakBid).toBe('PASS');
  });

  it('reveals trump when opponent is winning trick and AI holds trump', () => {
    const trick: Trick = {
      trickNumber: 1,
      leadPlayerId: 0,
      cards: [{ card: { id: 'c-a', suit: 'clubs', rank: 'A', points: 1 }, playerId: 0 }],
      points: 0,
    };
    // Player 1 is on Team 1. Player 0 is on Team 0 (opponent).
    const myHand: Card[] = [{ id: 's-7', suit: 'spades', rank: '7', points: 0 }];
    const shouldReveal = shouldAIRevealTrump(trick, myHand, 'spades', 'FORWARD', 1);
    expect(shouldReveal).toBe(true);
  });
});
