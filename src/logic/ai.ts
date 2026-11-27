import {
  Card,
  GameMode,
  PlayerId,
  Rank,
  RoundState,
  Suit,
  TeamId,
  Trick,
} from '../types/game';
import { SUITS } from './deck';
import {
  compareCardsInSuit,
  evaluateTrick,
  getCardPower,
  getCardsOfSuit,
  hasSuit,
  isLegalPlay,
  checkMarriageAvailable,
  getPlayerTeam,
} from './rules';

export interface EvaluatedStrategy {
  suit: Suit;
  mode: GameMode;
  estimatedStrength: number;
}

/**
 * Evaluate the first 4 cards to determine optimal Trump Suit and Game Mode (Forward vs. Reverse)
 */
export function evaluateBestSuitAndMode(hand: Card[]): EvaluatedStrategy {
  let bestStrategy: EvaluatedStrategy = {
    suit: 'spades',
    mode: 'FORWARD',
    estimatedStrength: 0,
  };

  for (const suit of SUITS) {
    const cardsOfSuit = getCardsOfSuit(hand, suit);
    const suitLength = cardsOfSuit.length;

    // Evaluate in FORWARD MODE (J=3.5, 9=2.5, A=1.5, 10=1.0)
    let forwardScore = suitLength * 2;
    for (const card of cardsOfSuit) {
      if (card.rank === 'J') forwardScore += 3.5;
      else if (card.rank === '9') forwardScore += 2.5;
      else if (card.rank === 'A') forwardScore += 1.5;
      else if (card.rank === '10') forwardScore += 1.0;
    }

    // Add off-suit power in Forward mode
    for (const card of hand) {
      if (card.suit !== suit) {
        if (card.rank === 'J') forwardScore += 2.0;
        else if (card.rank === '9') forwardScore += 1.2;
        else if (card.rank === 'A') forwardScore += 0.8;
      }
    }

    // Evaluate in REVERSE MODE (7=3.5, 8=2.5, Q=1.5, K=1.0)
    let reverseScore = suitLength * 2;
    for (const card of cardsOfSuit) {
      if (card.rank === '7') reverseScore += 3.5;
      else if (card.rank === '8') reverseScore += 2.5;
      else if (card.rank === 'Q') reverseScore += 1.5;
      else if (card.rank === 'K') reverseScore += 1.0;
    }

    // Add off-suit power in Reverse mode (7s and 8s are lethal!)
    for (const card of hand) {
      if (card.suit !== suit) {
        if (card.rank === '7') reverseScore += 2.0;
        else if (card.rank === '8') reverseScore += 1.2;
        else if (card.rank === 'Q') reverseScore += 0.8;
      }
    }

    if (forwardScore > bestStrategy.estimatedStrength) {
      bestStrategy = { suit, mode: 'FORWARD', estimatedStrength: forwardScore };
    }
    if (reverseScore > bestStrategy.estimatedStrength) {
      bestStrategy = { suit, mode: 'REVERSE', estimatedStrength: reverseScore };
    }
  }

  return bestStrategy;
}

/**
 * Determine AI bid given its 4 cards and current bidding state
 */
export function getAIBid(
  playerId: PlayerId,
  hand: Card[],
  currentHighestBid: number,
  isForcedBid: boolean
): number | 'PASS' {
  const strategy = evaluateBestSuitAndMode(hand);
  
  let maxWillingBid = 15;
  if (strategy.estimatedStrength >= 10.0) {
    maxWillingBid = 22;
  } else if (strategy.estimatedStrength >= 8.5) {
    maxWillingBid = 20;
  } else if (strategy.estimatedStrength >= 7.0) {
    maxWillingBid = 19;
  } else if (strategy.estimatedStrength >= 5.5) {
    maxWillingBid = 18;
  } else if (strategy.estimatedStrength >= 4.0) {
    maxWillingBid = 17;
  } else if (strategy.estimatedStrength >= 3.0) {
    maxWillingBid = 16;
  }

  if (isForcedBid) {
    return Math.max(16, currentHighestBid === 0 ? 16 : currentHighestBid + 1);
  }

  const nextBid = currentHighestBid === 0 ? 16 : currentHighestBid + 1;
  if (nextBid <= maxWillingBid && nextBid <= 28) {
    return nextBid;
  }

  return 'PASS';
}

/**
 * AI Decision to Double / Redouble
 */
export function getAIDoubleDecision(
  playerId: PlayerId,
  hand: Card[],
  biddingTeam: TeamId,
  effectiveBid: number,
  multiplier: 1 | 2
): boolean {
  const myTeam = getPlayerTeam(playerId);

  if (multiplier === 1) {
    if (myTeam === biddingTeam) return false;
    const hasAces = hand.filter((c) => c.rank === 'A').length;
    const hasSevens = hand.filter((c) => c.rank === '7').length;
    const hasJacks = hand.filter((c) => c.rank === 'J').length;
    if (effectiveBid >= 20 && (hasAces + hasSevens + hasJacks >= 4)) {
      return true;
    }
    return false;
  } else if (multiplier === 2) {
    if (myTeam !== biddingTeam) return false;
    const strategy = evaluateBestSuitAndMode(hand);
    return strategy.estimatedStrength >= 11;
  }

  return false;
}

/**
 * Determine if AI wants to reveal trump when void of led suit
 */
export function shouldAIRevealTrump(
  trick: Trick,
  myHand: Card[],
  trumpSuit: Suit,
  mode: GameMode,
  myTeam: TeamId,
  jokerRank: Rank | null = null
): boolean {
  const hasTrump = hasSuit(myHand, trumpSuit);
  if (!hasTrump) return false;

  const tempResult = evaluateTrick(trick, trumpSuit, false, mode, jokerRank);
  const currentWinnerTeam = getPlayerTeam(tempResult.winnerPlayerId);

  // If partner is currently winning the trick, don't reveal trump
  if (currentWinnerTeam === myTeam) {
    return false;
  }

  return true;
}

/**
 * Select the best card to play for AI
 */
export function getAICardPlay(
  playerId: PlayerId,
  round: RoundState
): { card: Card; revealTrump: boolean } {
  const hand = round.hands[playerId];
  const myTeam = getPlayerTeam(playerId);
  const trick = round.currentTrick;
  const isLeading = trick.cards.length === 0;
  const ledSuit = isLeading ? null : trick.cards[0].card.suit;
  const trumpSuit = round.trumpSuit;
  const trumpRevealed = round.trumpRevealed;
  const mode = round.gameMode || 'FORWARD';

  // 1. Check if AI can and should reveal Trump
  let revealTrump = false;
  if (!isLeading && ledSuit && !trumpRevealed && trumpSuit) {
    const canFollow = hasSuit(hand, ledSuit);
    if (!canFollow) {
      revealTrump = shouldAIRevealTrump(trick, hand, trumpSuit, mode, myTeam, round.jokerRank);
    }
  }

  // Filter legal cards under the updated rule:
  // If AI is revealing on this turn, it must play trump if holding one
  const legalCards = hand.filter((c) =>
    isLegalPlay(c, hand, ledSuit, trumpSuit, revealTrump)
  );

  if (legalCards.length === 0) {
    return { card: hand[0], revealTrump };
  }

  // Leading:
  if (isLeading) {
    const nonTrumps = trumpSuit ? legalCards.filter((c) => c.suit !== trumpSuit) : legalCards;
    const candidates = nonTrumps.length > 0 ? nonTrumps : legalCards;
    candidates.sort((a, b) => getCardPower(b.rank, mode) - getCardPower(a.rank, mode));
    return { card: candidates[0], revealTrump };
  }

  // Following:
  const effectiveTrumpRevealed = trumpRevealed || revealTrump;
  const currentEval = evaluateTrick(
    trick,
    effectiveTrumpRevealed ? trumpSuit : null,
    effectiveTrumpRevealed,
    mode,
    round.jokerRank
  );
  const partnerId = ((playerId + 2) % 4) as PlayerId;
  const partnerWinning = currentEval.winnerPlayerId === partnerId;

  // Can we follow led suit?
  const followingSuitCards = legalCards.filter((c) => c.suit === ledSuit);
  if (followingSuitCards.length > 0) {
    if (partnerWinning) {
      // Sluff points to partner
      const sortedByPointsDesc = [...followingSuitCards].sort((a, b) => b.points - a.points);
      return { card: sortedByPointsDesc[0], revealTrump };
    }

    // Opponent is winning: try to beat opponent with lowest winning card
    const winningPlay = trick.cards.find((p) => p.playerId === currentEval.winnerPlayerId);
    const winningCard = winningPlay?.card;

    if (winningCard && winningCard.suit === ledSuit) {
      const beaters = followingSuitCards.filter(
        (c) => compareCardsInSuit(c, winningCard, mode) > 0
      );
      if (beaters.length > 0) {
        beaters.sort((a, b) => getCardPower(a.rank, mode) - getCardPower(b.rank, mode));
        return { card: beaters[0], revealTrump };
      }
    }

    // Cannot beat: discard lowest value/power card
    followingSuitCards.sort((a, b) => {
      if (a.points !== b.points) return a.points - b.points;
      return getCardPower(a.rank, mode) - getCardPower(b.rank, mode);
    });
    return { card: followingSuitCards[0], revealTrump };
  }

  // Void in led suit:
  // Under the updated rule, trumping is optional unless AI just revealed on this play!
  const trumpCards = (effectiveTrumpRevealed && trumpSuit)
    ? legalCards.filter((c) => c.suit === trumpSuit)
    : [];
  const nonTrumpCards = legalCards.filter((c) => c.suit !== trumpSuit);

  // If partner is already winning:
  if (partnerWinning) {
    // Prefer to sluff non-trump points to partner if available, rather than waste a trump!
    if (nonTrumpCards.length > 0) {
      const sortedByPoints = [...nonTrumpCards].sort((a, b) => b.points - a.points);
      return { card: sortedByPoints[0], revealTrump };
    }
    // Only trumps left
    trumpCards.sort((a, b) => getCardPower(a.rank, mode) - getCardPower(b.rank, mode));
    return { card: trumpCards[0] || legalCards[0], revealTrump };
  }

  // Opponent winning:
  if (trumpCards.length > 0) {
    const currentWinnerCard = trick.cards.find(
      (p) => p.playerId === currentEval.winnerPlayerId
    )?.card;

    if (currentWinnerCard && currentWinnerCard.suit === trumpSuit) {
      // Overtrump if possible
      const overtrumps = trumpCards.filter(
        (c) => compareCardsInSuit(c, currentWinnerCard, mode) > 0
      );
      if (overtrumps.length > 0) {
        overtrumps.sort((a, b) => getCardPower(a.rank, mode) - getCardPower(b.rank, mode));
        return { card: overtrumps[0], revealTrump };
      }
    } else {
      // Trump wins against non-trump
      trumpCards.sort((a, b) => getCardPower(a.rank, mode) - getCardPower(b.rank, mode));
      return { card: trumpCards[0], revealTrump };
    }
  }

  // Discarding without trump (dump zero points to opponents)
  legalCards.sort((a, b) => {
    if (a.points !== b.points) return a.points - b.points;
    return getCardPower(a.rank, mode) - getCardPower(b.rank, mode);
  });
  return { card: legalCards[0], revealTrump };
}
