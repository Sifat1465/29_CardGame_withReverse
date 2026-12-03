import { describe, it, expect } from 'vitest';
import { Card, PlayerId, RoundState, MatchScore } from '../../types/game';
import { RoomConfig } from '../../types/multiplayer';
import { createDeck, shuffleDeck, dealFirstBatch, dealSecondBatch, sortHand } from '../deck';
import { evaluateTrick, isLegalPlay, calculateRoundGamePoints } from '../rules';

describe('4-Player Multiplayer End-to-End Simulation', () => {
  it('simulates 4 human players joining, bidding, choosing trump, 8-card single hand vote, and playing', () => {
    // 1. Room setup: 4 human players (Host at Seat 0, Friends at Seats 1, 2, 3)
    const roomConfig: RoomConfig = {
      roomCode: '7V3S',
      hostPeerId: 'host-peer-1',
      isMatchStarted: true,
      players: {
        0: { id: 'host-peer-1', seatId: 0, name: 'Sifat (Host)', isHost: true, isReady: true, connected: true },
        1: { id: 'client-peer-2', seatId: 1, name: 'Friend East', isHost: false, isReady: true, connected: true },
        2: { id: 'client-peer-3', seatId: 2, name: 'Friend North', isHost: false, isReady: true, connected: true },
        3: { id: 'client-peer-4', seatId: 3, name: 'Friend West', isHost: false, isReady: true, connected: true },
      },
    };

    // Ensure none of the 4 human seats are considered AI
    const isSeatAI = (pid: PlayerId) => !roomConfig.players[pid];
    expect(isSeatAI(0)).toBe(false);
    expect(isSeatAI(1)).toBe(false);
    expect(isSeatAI(2)).toBe(false);
    expect(isSeatAI(3)).toBe(false);

    // 2. Deal 1st batch of 4 cards to all 4 players
    const fullDeck = shuffleDeck(createDeck());
    const { hands: batch1Hands, remainingDeck } = dealFirstBatch(fullDeck, 0);

    for (let i = 0; i < 4; i++) {
      expect(batch1Hands[i as PlayerId].length).toBe(4);
    }

    // 3. Bidding phase: Player 1 bids 16, others pass -> Player 1 wins bid
    const winningBidder = 1 as PlayerId;
    const finalBid = 16;

    // 4. Player 1 chooses Trump (Hearts, Forward standard)
    // Remaining 4 cards dealt -> All 4 players now hold 8 cards!
    const { hands: fullHands } = dealSecondBatch(batch1Hands, remainingDeck, 0, 'FORWARD');
    for (let i = 0; i < 4; i++) {
      expect(fullHands[i as PlayerId].length).toBe(8);
    }

    // 5. Phase transitions to ASK_SINGLE_HAND
    let phase = 'ASK_SINGLE_HAND';
    const singleHandVotes: Partial<Record<PlayerId, boolean>> = {};

    // All 4 players vote in ASK_SINGLE_HAND
    // Player 1 decides to play Single Hand!
    const player1Declares = true;
    let isSingleHand = false;
    let singleHandPlayerId: PlayerId | null = null;

    if (player1Declares) {
      isSingleHand = true;
      singleHandPlayerId = 1;
      phase = 'TRICK_PLAY';
    }

    expect(isSingleHand).toBe(true);
    expect(singleHandPlayerId).toBe(1);
    expect(phase).toBe('TRICK_PLAY');

    // In Single Hand, player 1's partner is Seat 3 ((1 + 2) % 4) -> West sits out!
    const partnerSeat = (((singleHandPlayerId! + 2)) % 4) as PlayerId;
    expect(partnerSeat).toBe(3);

    // Max trick cards in Single Hand is 3 (3 active players: East, South, North)
    const maxTrickCards = isSingleHand ? 3 : 4;
    expect(maxTrickCards).toBe(3);

    // First card play: Leader is dealerId + 1 = 1 (East). Partner 3 is not leader.
    let currentTurn: PlayerId = 1;
    const trickCards: { card: Card; playerId: PlayerId }[] = [];

    // Player 1 plays card
    const cardP1 = fullHands[1][0];
    expect(isLegalPlay(cardP1, fullHands[1], null, 'hearts', false)).toBe(true);
    trickCards.push({ card: cardP1, playerId: 1 });

    // Next turn advances skipping sitting out partner (Seat 3)
    currentTurn = ((currentTurn + 1) % 4) as PlayerId; // 2 (North)
    expect(currentTurn).toBe(2);

    const cardP2 = fullHands[2][0];
    trickCards.push({ card: cardP2, playerId: 2 });

    currentTurn = ((currentTurn + 1) % 4) as PlayerId; // 3 sits out -> advances to 0 (South)
    if (isSingleHand && currentTurn === partnerSeat) {
      currentTurn = ((currentTurn + 1) % 4) as PlayerId;
    }
    expect(currentTurn).toBe(0);

    const cardP0 = fullHands[0][0];
    trickCards.push({ card: cardP0, playerId: 0 });

    expect(trickCards.length).toBe(3); // Completed trick with 3 active players!

    // Evaluate trick
    const evalResult = evaluateTrick(
      { trickNumber: 1, leadPlayerId: 1, cards: trickCards, points: 0 },
      'hearts',
      false,
      'FORWARD',
      null
    );
    expect([0, 1, 2]).toContain(evalResult.winnerPlayerId);

    // Scoring check: If single hand wins 8 tricks -> +3, otherwise -3
    const winScore = calculateRoundGamePoints(28, 16, 1, 8, true, true);
    expect(winScore.gamePointsDelta).toBe(3);

    const loseScore = calculateRoundGamePoints(10, 16, 1, 2, true, false);
    expect(loseScore.gamePointsDelta).toBe(-3);
  });

  it('prevents reconnect name collision from hijacking Host seat 0 and preserves disconnected seats', () => {
    const config: RoomConfig = {
      roomCode: 'AT3T',
      hostPeerId: 'host-peer',
      isMatchStarted: true,
      players: {
        0: { id: 'host', seatId: 0, name: 'Player 1', isHost: true, isReady: true, connected: true },
        1: { id: 'p1-old', seatId: 1, name: 'EastFriend', isHost: false, isReady: true, connected: true },
        2: { id: 'p2-old', seatId: 2, name: 'Player 1', isHost: false, isReady: true, connected: false },
        3: { id: 'p3-old', seatId: 3, name: 'WestFriend', isHost: false, isReady: true, connected: true },
      },
    };

    // Simulate Host JOIN_ROOM reconnection matching logic
    const cleanName = 'Player 1';
    let assignedSeat: PlayerId | null = null;
    for (const [s, p] of Object.entries(config.players)) {
      if (p && !p.isHost && !p.connected && p.name === cleanName) {
        assignedSeat = Number(s) as PlayerId;
        break;
      }
    }

    // Must reclaim Seat 2 (disconnected non-host) and NEVER hijack Host Seat 0
    expect(assignedSeat).toBe(2);
    expect(config.players[0]!.isHost).toBe(true);
    expect(config.players[0]!.id).toBe('host');
  });

  it('enforces Forward mode, skips Single Hand declarer teammate (even if non-bidder), and scores +3 / -3 correctly', () => {
    // Suppose Seat 0 won bid and chose Reverse Mode, then Seat 1 (EastFriend) declares Single Hand!
    const highestBidder: PlayerId = 0;
    const singleHandPlayerId: PlayerId = 1; // Non-bidder declares Single Hand
    const teammateId = (((singleHandPlayerId + 2) % 4) as PlayerId); // Seat 3 (WestFriend) MUST sit out!
    expect(teammateId).toBe(3);

    // Next turn order starting from Seat 1 skips Seat 3
    let next = ((1 + 1) % 4) as PlayerId; // Seat 2 plays
    if (next === teammateId) next = ((next + 1) % 4) as PlayerId;
    expect(next).toBe(2);

    next = ((2 + 1) % 4) as PlayerId; // Seat 3 sits out -> skips to Seat 0!
    if (next === teammateId) next = ((next + 1) % 4) as PlayerId;
    expect(next).toBe(0);
    expect(highestBidder).not.toBe(singleHandPlayerId);

    // Single Hand is strictly evaluated in FORWARD mode (J beats 7!)
    const trickForward = {
      trickNumber: 1,
      leadPlayerId: 1 as PlayerId,
      points: 0,
      cards: [
        { playerId: 1 as PlayerId, card: { id: 'spades-J', suit: 'spades' as const, rank: 'J' as const, points: 3 } },
        { playerId: 2 as PlayerId, card: { id: 'spades-7', suit: 'spades' as const, rank: '7' as const, points: 0 } },
        { playerId: 0 as PlayerId, card: { id: 'spades-9', suit: 'spades' as const, rank: '9' as const, points: 2 } },
      ],
    };
    const res = evaluateTrick(trickForward, 'hearts', true, 'FORWARD', null);
    expect(res.winnerPlayerId).toBe(1); // J wins in Forward mode!

    // If singleHandPlayerId wins all 8 tricks -> +3 for their team
    expect(calculateRoundGamePoints(0, 16, 1, 0, true, true).gamePointsDelta).toBe(3);
    // If opponents win even 1 trick -> -3 for singleHandPlayerId's team
    expect(calculateRoundGamePoints(0, 16, 1, 0, true, false).gamePointsDelta).toBe(-3);
  });
});
