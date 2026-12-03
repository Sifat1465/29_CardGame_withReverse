import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card,
  GameMode,
  MatchScore,
  PlayerId,
  Rank,
  RoundState,
  Suit,
  TeamId,
  Trick,
  TrumpSelectionMode,
} from './types/game';
import {
  createDeck,
  dealFirstBatch,
  dealSecondBatch,
  shuffleDeck,
  sortHand,
} from './logic/deck';
import {
  calculateMarriageTarget,
  calculateRoundGamePoints,
  checkMarriageAvailable,
  findMarriageHolder,
  checkMatchWinner,
  evaluateTrick,
  getPlayerTeam,
  getForwardJokerRank,
  getReverseJokerRank,
  PLAYER_CONFIGS,
  getPlayerDisplayName,
  isLegalPlay,
} from './logic/rules';
import {
  evaluateBestSuitAndMode,
  getAIBid,
  getAICardPlay,
  getAIDoubleDecision,
} from './logic/ai';
import { sounds } from './logic/sound';

import { HomeScreen } from './components/HomeScreen';
import { Scoreboard } from './components/Scoreboard';
import { TableView } from './components/TableView';
import { BiddingModal } from './components/BiddingModal';
import { TrumpSelectionModal } from './components/TrumpSelectionModal';
import { DoubleModal } from './components/DoubleModal';
import { ModeRevealBanner } from './components/ModeRevealBanner';
import { MarriageBanner } from './components/MarriageBanner';
import { RoundEndModal } from './components/RoundEndModal';
import { GameOverModal } from './components/GameOverModal';
import { RulesDrawer } from './components/RulesDrawer';
import { PitHistoryModal } from './components/PitHistoryModal';
import { LastPitModal } from './components/LastPitModal';
import { SeventhCardModal } from './components/SeventhCardModal';
import { SeventhCardZeroPointsModal } from './components/SeventhCardZeroPointsModal';
import { SingleHandModal } from './components/SingleHandModal';
import { ConcedeModal } from './components/ConcedeModal';
import { MultiplayerModal } from './components/MultiplayerModal';
import {
  startHostSession,
  startClientSession,
  generateRoomCode,
  HostNetworkManager,
  ClientNetworkManager,
} from './logic/multiplayer';
import { RoomConfig, NetworkPlayer, ClientAction, HostMessage } from './types/multiplayer';
import { DataConnection } from 'peerjs';

export function App() {
  const [currentScreen, setCurrentScreen] = useState<'HOME' | 'GAME'>('HOME');
  const [playerName, setPlayerName] = useState(() => {
    try {
      return localStorage.getItem('29_player_name') || 'Player 1';
    } catch {
      return 'Player 1';
    }
  });

  const handleUpdatePlayerName = (name: string) => {
    setPlayerName(name);
    try {
      localStorage.setItem('29_player_name', name);
    } catch {
      // ignore
    }
  };

  const [matchScore, setMatchScore] = useState<MatchScore>({
    team0GamePoints: 0,
    team1GamePoints: 0,
    roundsPlayed: 0,
  });

  const [round, setRound] = useState<RoundState>(() => createInitialRound(0));
  const [deckRemaining, setDeckRemaining] = useState<Card[]>([]);

  // Modals & UI overlays
  const [isRulesOpen, setIsRulesOpen] = useState(false);
  const [isPitHistoryOpen, setIsPitHistoryOpen] = useState(false);
  const [isLastPitModalOpen, setIsLastPitModalOpen] = useState(false);
  const [lastCompletedTrick, setLastCompletedTrick] = useState<Trick | null>(null);
  const [isTrickClearing, setIsTrickClearing] = useState(false);

  const [revealBannerState, setRevealBannerState] = useState<{
    isOpen: boolean;
    trumpSuit: Suit | null;
    gameMode: GameMode;
    trumpSelectionMode?: TrumpSelectionMode;
    indicatorCard?: Card | null;
    jokerRank?: Rank | null;
    seventhCard?: Card | null;
    revealedBy: PlayerId;
  } | null>(null);

  const [marriageBannerState, setMarriageBannerState] = useState<{
    isOpen: boolean;
    trumpSuit: Suit;
    declaredBy: PlayerId;
    declarerTeam: TeamId;
    biddingTeam: TeamId;
    oldTarget: number;
    newTarget: number;
  } | null>(null);

  const [isRoundEndOpen, setIsRoundEndOpen] = useState(false);
  const [isGameOverOpen, setIsGameOverOpen] = useState(false);
  const [isConcedeModalOpen, setIsConcedeModalOpen] = useState(false);
  const [winningTeam, setWinningTeam] = useState<TeamId | null>(null);
  const [isMuted, setIsMuted] = useState(sounds.getIsMuted());

  const isProcessingAITurn = useRef(false);
  const trickAdvanceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 4-Player Local Multiplayer State
  const [isMultiplayerOpen, setIsMultiplayerOpen] = useState(false);
  const [isHost, setIsHost] = useState(true);
  const [isInRoom, setIsInRoom] = useState(false);
  const [roomCode, setRoomCode] = useState<string | null>(null);
  const [mySeatId, setMySeatId] = useState<PlayerId>(0);
  const mySeatIdRef = useRef<PlayerId>(0);
  const updateMySeatId = (seat: PlayerId) => {
    mySeatIdRef.current = seat;
    setMySeatId(seat);
  };
  const [roomConfig, setRoomConfig] = useState<RoomConfig | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    'IDLE' | 'CONNECTING' | 'CONNECTED' | 'ERROR'
  >('IDLE');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const hostManagerRef = useRef<HostNetworkManager | null>(null);
  const clientManagerRef = useRef<ClientNetworkManager | null>(null);
  const roomConfigRef = useRef<RoomConfig | null>(null);
  const roundRef = useRef<RoundState>(round);
  const matchScoreRef = useRef<MatchScore>(matchScore);
  const deckRemainingRef = useRef<Card[]>(deckRemaining);
  const isTrickClearingRef = useRef<boolean>(isTrickClearing);
  const prevTrumpRevealedRef = useRef<boolean>(false);
  const prevMarriageDeclaredRef = useRef<boolean>(false);
  const onClientActionRef = useRef<(conn: any, action: ClientAction) => void>(() => {});

  useEffect(() => {
    roundRef.current = round;
  }, [round]);

  useEffect(() => {
    matchScoreRef.current = matchScore;
  }, [matchScore]);

  useEffect(() => {
    deckRemainingRef.current = deckRemaining;
  }, [deckRemaining]);

  useEffect(() => {
    isTrickClearingRef.current = isTrickClearing;
  }, [isTrickClearing]);

  // Keep RoundEnd, GameOver, Reveal, and Marriage banners synchronized across Host & Clients
  useEffect(() => {
    if (round.phase === 'ROUND_OVER') {
      setIsRoundEndOpen(true);
      setIsGameOverOpen(false);
    } else if (round.phase === 'MATCH_OVER') {
      setIsRoundEndOpen(false);
      const check = checkMatchWinner(matchScore.team0GamePoints, matchScore.team1GamePoints);
      setWinningTeam(check.winningTeam);
      setIsGameOverOpen(true);
    } else {
      setIsRoundEndOpen(false);
      setIsGameOverOpen(false);
    }

    if (round.tricks.length > 0) {
      setLastCompletedTrick(round.tricks[round.tricks.length - 1]);
    } else if (round.phase === 'BIDDING') {
      setLastCompletedTrick(null);
    }
  }, [round.phase, round.tricks, matchScore]);

  useEffect(() => {
    if (round.trumpRevealed && !prevTrumpRevealedRef.current && round.trumpRevealedBy !== null) {
      const isJokerMode =
        round.trumpSelectionMode === 'JOKER' ||
        round.trumpSelectionMode === 'FORWARD_JOKER' ||
        round.trumpSelectionMode === 'REVERSE_JOKER';
      if (!isHost && isInRoom) {
        sounds.playTrumpReveal(isJokerMode ? 'JOKER' : round.gameMode || 'FORWARD');
      }
      setRevealBannerState({
        isOpen: true,
        trumpSuit: round.trumpSuit,
        gameMode: round.gameMode || 'FORWARD',
        trumpSelectionMode: round.trumpSelectionMode,
        indicatorCard: round.indicatorCard,
        jokerRank: round.jokerRank,
        seventhCard: round.seventhCard,
        revealedBy: round.trumpRevealedBy,
      });
    }
    prevTrumpRevealedRef.current = round.trumpRevealed;
  }, [
    round.trumpRevealed,
    round.trumpRevealedBy,
    round.trumpSuit,
    round.gameMode,
    round.trumpSelectionMode,
    round.indicatorCard,
    round.jokerRank,
    round.seventhCard,
    isHost,
    isInRoom,
  ]);

  useEffect(() => {
    const isDeclared = !!round.marriage?.declared;
    if (
      isDeclared &&
      !prevMarriageDeclaredRef.current &&
      round.marriage &&
      round.marriage.declaredBy !== null
    ) {
      const declarerId = round.marriage.declaredBy;
      const declarerTeam = getPlayerTeam(declarerId);
      const adj = round.marriage.targetAdjustment;
      const newTarget = round.effectiveTarget;
      const oldTarget = newTarget - adj;
      if (!isHost && isInRoom) {
        sounds.playMarriage();
      }
      setMarriageBannerState({
        isOpen: true,
        trumpSuit: round.marriage.trumpSuit,
        declaredBy: declarerId,
        declarerTeam,
        biddingTeam: round.biddingTeam ?? 0,
        oldTarget,
        newTarget,
      });
    }
    prevMarriageDeclaredRef.current = isDeclared;
  }, [round.marriage, round.effectiveTarget, round.biddingTeam, isHost, isInRoom]);

  // Check if URL contains ?room=CODE
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam) {
      setIsMultiplayerOpen(true);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      hostManagerRef.current?.destroy();
      clientManagerRef.current?.destroy();
    };
  }, []);

  // Helper: check if a seat is played by AI Bot
  const isSeatAI = useCallback(
    (playerId: PlayerId) => {
      if (!isInRoom) return playerId !== 0;
      const config = roomConfigRef.current || roomConfig;
      if (!config) return playerId !== 0;
      return !config.players[playerId];
    },
    [isInRoom, roomConfig]
  );

  function createInitialRound(dealerId: PlayerId): RoundState {
    return {
      dealerId,
      currentTurn: ((dealerId + 1) % 4) as PlayerId,
      hands: { 0: [], 1: [], 2: [], 3: [] },
      trumpSuit: null,
      gameMode: null,
      trumpSelectionMode: 'STANDARD',
      indicatorCard: null,
      jokerRank: null,
      seventhCard: null,
      trumpRevealed: false,
      trumpRevealedBy: null,
      trumpRevealedInTrick: null,
      bidding: {
        currentBidderIndex: ((dealerId + 1) % 4) as PlayerId,
        highestBid: 0,
        highestBidder: null,
        consecutivePasses: 0,
        passedPlayers: [],
        biddingHistory: [],
        minBid: 16,
        maxBid: 28,
      },
      finalBid: 0,
      biddingTeam: null,
      highestBidder: null,
      effectiveTarget: 0,
      doubling: {
        doubledBy: null,
        redoubledBy: null,
        multiplier: 1,
        status: 'PENDING',
      },
      marriage: null,
      tricks: [],
      currentTrick: {
        trickNumber: 1,
        leadPlayerId: ((dealerId + 1) % 4) as PlayerId,
        cards: [],
        points: 0,
      },
      roundScore: {
        team0Points: 0,
        team1Points: 0,
        team0Pits: 0,
        team1Pits: 0,
        lastTrickWinnerTeam: null,
        lastTrickWinnerPlayer: null,
        lastTrickPoints: 0,
      },
      phase: 'DEAL_FIRST_FOUR',
      logs: ['New round started. Dealing first 4 cards...'],
    };
  }

  // Start new round
  const startNewRound = useCallback((newDealerId: PlayerId) => {
    sounds.playCardDeal();
    const fullDeck = shuffleDeck(createDeck());
    const { hands, remainingDeck } = dealFirstBatch(fullDeck, newDealerId);

    const firstBidder = ((newDealerId + 1) % 4) as PlayerId;
    deckRemainingRef.current = remainingDeck;
    setDeckRemaining(remainingDeck);
    isTrickClearingRef.current = false;
    setIsTrickClearing(false);
    setLastCompletedTrick(null);

    const cfgPlayers = roomConfigRef.current?.players;
    const dealerName = cfgPlayers?.[newDealerId]?.name || PLAYER_CONFIGS[newDealerId].name;
    const firstBidderName = cfgPlayers?.[firstBidder]?.name || PLAYER_CONFIGS[firstBidder].name;

    setRound({
      dealerId: newDealerId,
      currentTurn: firstBidder,
      hands,
      firstHandCards: hands[0],
      isSingleHand: false,
      singleHandPlayerId: null,
      trumpSuit: null,
      gameMode: null,
      trumpSelectionMode: 'STANDARD',
      indicatorCard: null,
      jokerRank: null,
      seventhCard: null,
      trumpRevealed: false,
      trumpRevealedBy: null,
      trumpRevealedInTrick: null,
      bidding: {
        currentBidderIndex: firstBidder,
        highestBid: 0,
        highestBidder: null,
        consecutivePasses: 0,
        passedPlayers: [],
        biddingHistory: [],
        minBid: 16,
        maxBid: 28,
      },
      finalBid: 0,
      biddingTeam: null,
      highestBidder: null,
      effectiveTarget: 0,
      doubling: {
        doubledBy: null,
        redoubledBy: null,
        multiplier: 1,
        status: 'PENDING',
      },
      marriage: null,
      tricks: [],
      currentTrick: {
        trickNumber: 1,
        leadPlayerId: firstBidder,
        cards: [],
        points: 0,
      },
      roundScore: {
        team0Points: 0,
        team1Points: 0,
        team0Pits: 0,
        team1Pits: 0,
        lastTrickWinnerTeam: null,
        lastTrickWinnerPlayer: null,
        lastTrickPoints: 0,
      },
      phase: 'BIDDING',
      logs: [
        `Round started. Dealer is ${dealerName}.`,
        `First 4 cards dealt. Bidding opened by ${firstBidderName}.`,
      ],
    });

    setIsRoundEndOpen(false);
  }, []);

  // Initialize on mount
  useEffect(() => {
    startNewRound(0);
  }, [startNewRound]);

  // Handle Human Bid
  const handleHumanBid = (amount: number) => {
    const seat = mySeatIdRef.current;
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'BID_ACTION',
        playerId: seat,
        action: amount,
      });
      return;
    }
    handleBidAction(seat, amount);
  };

  const handleHumanPass = () => {
    const seat = mySeatIdRef.current;
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'BID_ACTION',
        playerId: seat,
        action: 'PASS',
      });
      return;
    }
    handleBidAction(seat, 'PASS');
  };

  // Common Bid Action processor
  const handleBidAction = useCallback(
    (playerId: PlayerId, action: number | 'PASS') => {
      setRound((prev) => {
        if (prev.phase !== 'BIDDING' || prev.bidding.currentBidderIndex !== playerId) {
          return prev;
        }

        const newHistory = [...prev.bidding.biddingHistory, { playerId, bid: action }];
        const newPassed =
          action === 'PASS'
            ? prev.bidding.passedPlayers.includes(playerId)
              ? prev.bidding.passedPlayers
              : [...prev.bidding.passedPlayers, playerId]
            : prev.bidding.passedPlayers;
        let newHighestBid = prev.bidding.highestBid;
        let newHighestBidder = prev.bidding.highestBidder;
        const newLogs = [...prev.logs];

        const cfgPlayers = roomConfigRef.current?.players;
        const playerName = cfgPlayers?.[playerId]?.name || PLAYER_CONFIGS[playerId].name;

        if (action === 'PASS') {
          newLogs.push(`${playerName} passed.`);
        } else {
          newHighestBid = action;
          newHighestBidder = playerId;
          newLogs.push(`${playerName} bid ${action} points.`);
        }

        let nextBidder = ((playerId + 1) % 4) as PlayerId;
        const passCount = newPassed.length;

        if (passCount === 4 && newHighestBid === 0) {
          newHighestBid = 16;
          newHighestBidder = prev.dealerId;
          const dealerName = cfgPlayers?.[prev.dealerId]?.name || PLAYER_CONFIGS[prev.dealerId].name;
          newLogs.push(
            `All players passed. Dealer ${dealerName} is forced to bid 16 points.`
          );
        }

        const biddingEnded =
          (newPassed.length === 3 && newHighestBid > 0) || (newPassed.length === 4 && newHighestBid > 0);

        if (biddingEnded && newHighestBidder !== null) {
          const bidderTeam = getPlayerTeam(newHighestBidder);
          const winnerName = cfgPlayers?.[newHighestBidder]?.name || PLAYER_CONFIGS[newHighestBidder].name;
          newLogs.push(
            `Bidding won by ${winnerName} at ${newHighestBid} points!`
          );

          return {
            ...prev,
            phase: 'CHOOSE_TRUMP_AND_MODE',
            currentTurn: newHighestBidder,
            finalBid: newHighestBid,
            highestBidder: newHighestBidder,
            biddingTeam: bidderTeam,
            effectiveTarget: newHighestBid,
            bidding: {
              ...prev.bidding,
              highestBid: newHighestBid,
              highestBidder: newHighestBidder,
              passedPlayers: newPassed,
              biddingHistory: newHistory,
            },
            logs: newLogs,
          };
        }

        while (newPassed.includes(nextBidder) && newPassed.length < 4) {
          nextBidder = ((nextBidder + 1) % 4) as PlayerId;
        }

        return {
          ...prev,
          bidding: {
            ...prev.bidding,
            currentBidderIndex: nextBidder,
            highestBid: newHighestBid,
            highestBidder: newHighestBidder,
            passedPlayers: newPassed,
            biddingHistory: newHistory,
          },
          currentTurn: nextBidder,
          logs: newLogs,
        };
      });
    },
    []
  );

  // Bot Bidding Automation (Paced at 1000ms)
  useEffect(() => {
    if (round.phase !== 'BIDDING') return;
    if (!isHost && isInRoom) return; // Client never runs AI
    const currentBidder = round.bidding.currentBidderIndex;
    if (!isSeatAI(currentBidder)) return; // Human seat acts via UI

    const timer = setTimeout(() => {
      const isForced =
        round.bidding.passedPlayers.length === 3 &&
        !round.bidding.passedPlayers.includes(currentBidder) &&
        round.bidding.highestBid === 0;

      const aiDecision = getAIBid(
        currentBidder,
        round.hands[currentBidder],
        round.bidding.highestBid,
        isForced
      );
      handleBidAction(currentBidder, aiDecision);
    }, 1000);

    return () => clearTimeout(timer);
  }, [
    round.phase,
    round.bidding.currentBidderIndex,
    round.bidding.highestBid,
    round.bidding.passedPlayers,
    handleBidAction,
    isHost,
    isInRoom,
    isSeatAI,
  ]);

  // Handle Trump & Mode Selection (Supports Forward Joker, Reverse Joker, 7th Card Mode, Standard Trump)
  const handleSelectTrumpAndMode = useCallback(
    (
      selectionMode: TrumpSelectionMode,
      selectedSuit: Suit | null,
      mode: GameMode,
      chosenIndicatorCard: Card | null = null,
      fromPlayerId?: PlayerId
    ) => {
      if (!isHost && clientManagerRef.current) {
        clientManagerRef.current.sendAction({
          type: 'SELECT_TRUMP_AND_MODE',
          playerId: mySeatIdRef.current,
          selectionMode,
          selectedSuit,
          mode,
          indicatorCard: chosenIndicatorCard,
        });
        return;
      }

      sounds.playCardDeal();

      setRound((prev) => {
        if (prev.phase !== 'CHOOSE_TRUMP_AND_MODE') return prev;
        if (fromPlayerId !== undefined && fromPlayerId !== prev.highestBidder) return prev;

        const { hands: fullHands, dealtBatches } = dealSecondBatch(
          prev.hands,
          deckRemainingRef.current,
          prev.dealerId,
          mode
        );

        const cfgPlayers = roomConfigRef.current?.players;
        const bidderSeat = prev.highestBidder!;
        const bidderName = cfgPlayers?.[bidderSeat]?.name || PLAYER_CONFIGS[bidderSeat].name;

        // 7th Card Mode handling
        if (selectionMode === 'SEVENTH_CARD') {
          if (!isSeatAI(prev.highestBidder!)) {
            // Human bidder: proceed to PICK_SEVENTH_CARD phase
            return {
              ...prev,
              trumpSelectionMode: 'SEVENTH_CARD',
              isSingleHand: false,
              singleHandPlayerId: null,
              hands: prev.hands, // Keep 4 cards only! Do NOT deal full hands yet
              pendingFullHands: fullHands,
              firstHandCards: prev.firstHandCards || prev.hands[bidderSeat],
              secondBatchCards: dealtBatches[bidderSeat],
              phase: 'PICK_SEVENTH_CARD',
              logs: [
                ...prev.logs,
                `${bidderName} chose 7th Card Mode. 2nd batch of 4 cards is ready face-down.`,
                '👉 Click any ONE card from your 2nd batch to inspect its suit & points and set Trump.',
              ],
            };
          } else {
            // Bot bidder: pick one card from its 2nd batch
            const botBatch = dealtBatches[prev.highestBidder!];
            const inspectedCard = botBatch[Math.floor(Math.random() * botBatch.length)];
            const isPointCard = inspectedCard.points > 0;
            const totalBotPoints = fullHands[prev.highestBidder!].reduce((s, c) => s + c.points, 0);

            if (!isPointCard && totalBotPoints < 2) {
              // Bot cancels round if weak
              setTimeout(() => startNewRound(prev.dealerId), 500);
              return {
                ...prev,
                logs: [
                  ...prev.logs,
                  `${PLAYER_CONFIGS[prev.highestBidder!].name} inspected a 0-point card (${inspectedCard.rank}) in 7th Card Mode and cancelled the round!`,
                  'Dealing fresh round with no penalty...',
                ],
              };
            }

            const botMode: GameMode = 'FORWARD';
            return {
              ...prev,
              trumpSelectionMode: 'SEVENTH_CARD',
              trumpSuit: inspectedCard.suit,
              gameMode: botMode,
              indicatorCard: inspectedCard,
              seventhCard: inspectedCard,
              hands: fullHands,
              isSingleHand: false,
              singleHandPlayerId: null,
              singleHandVotes: {},
              phase: 'ASK_SINGLE_HAND',
              logs: [
                ...prev.logs,
                `${PLAYER_CONFIGS[prev.highestBidder!].name} secretly set 7th Card Trump (${botMode} mode).`,
                'All 8 cards dealt. Decide Single Hand challenge (+3 / -3).',
              ],
            };
          }
        }

        let finalTrumpSuit: Suit | null = selectedSuit;
        let finalIndicatorCard: Card | null = chosenIndicatorCard;
        let finalMode: GameMode = mode;
        let jokerRank: Rank | null = null;

        if (selectionMode === 'FORWARD_STANDARD') {
          finalTrumpSuit = selectedSuit;
          finalMode = 'FORWARD';
          finalIndicatorCard = {
            id: `trump-${selectedSuit}-3`,
            suit: selectedSuit!,
            rank: '3',
            points: 0,
          };
        } else if (selectionMode === 'REVERSE_MODE') {
          finalTrumpSuit = selectedSuit;
          finalMode = 'REVERSE';
          finalIndicatorCard = {
            id: `trump-${selectedSuit}-2`,
            suit: selectedSuit!,
            rank: '2',
            points: 0,
          };
        } else if (selectionMode === 'FORWARD_JOKER') {
          finalTrumpSuit = null;
          finalMode = 'FORWARD';
          finalIndicatorCard = null;
        } else if (selectionMode === 'REVERSE_JOKER') {
          finalTrumpSuit = null;
          finalMode = 'REVERSE';
          finalIndicatorCard = null;
        } else if (selectionMode === 'JOKER') {
          finalTrumpSuit = null;
          finalMode = mode || 'FORWARD';
          finalIndicatorCard = null;
        }

        const modeDesc =
          selectionMode === 'FORWARD_STANDARD'
            ? `Standard Trump Forward '3' (${selectedSuit})`
            : selectionMode === 'REVERSE_MODE'
            ? `Reverse Mode '2' (${selectedSuit}, Inverted 7>8)`
            : selectionMode === 'FORWARD_JOKER'
            ? `🃏 Forward Joker Mode (No-Trump, Forward J>9)`
            : selectionMode === 'REVERSE_JOKER'
            ? `🃏 Reverse Joker Mode (No-Trump, Rev 7>8)`
            : selectionMode === 'JOKER'
            ? `🃏 Joker Mode (No-Trump)`
            : `${finalMode === 'REVERSE' ? "Indicator '2' (Reverse)" : "Standard Trump"}`;

        const newLogs = [
          ...prev.logs,
          `${bidderName} secretly set Trump Mode: ${modeDesc}.`,
          'All 8 cards dealt. Decide Single Hand challenge (+3 / -3).',
        ];

        return {
          ...prev,
          trumpSelectionMode: selectionMode,
          trumpSuit: finalTrumpSuit,
          gameMode: finalMode,
          indicatorCard: finalIndicatorCard,
          jokerRank,
          seventhCard: null,
          hands: fullHands,
          isSingleHand: false,
          singleHandPlayerId: null,
          singleHandVotes: {},
          phase: 'ASK_SINGLE_HAND',
          logs: newLogs,
        };
      });
    },
    [startNewRound, isHost, isSeatAI]
  );

  // Handle 7th Card Confirmation
  const handleConfirmSeventhCard = useCallback(
    (chosenCard: Card, mode: GameMode, fromPlayerId?: PlayerId) => {
      if (!isHost && clientManagerRef.current) {
        clientManagerRef.current.sendAction({
          type: 'CONFIRM_SEVENTH_CARD',
          playerId: mySeatIdRef.current,
          chosenCard,
          mode,
        });
        return;
      }

      sounds.playCardDeal();

      setRound((prev) => {
        if (prev.phase !== 'PICK_SEVENTH_CARD') return prev;
        if (fromPlayerId !== undefined && fromPlayerId !== prev.highestBidder) return prev;

        const modeDesc =
          mode === 'REVERSE'
            ? `Reverse Mode '2' (${chosenCard.suit}, Inverted 7>8)`
            : `Forward Mode '3' (${chosenCard.suit}, Standard J>9)`;

        const bidderSeat = prev.highestBidder ?? 0;
        const bidderName =
          roomConfigRef.current?.players[bidderSeat]?.name ||
          PLAYER_CONFIGS[bidderSeat].name;

        const finalHands = prev.pendingFullHands || prev.hands;

        return {
          ...prev,
          trumpSuit: chosenCard.suit,
          gameMode: mode,
          indicatorCard: chosenCard,
          seventhCard: chosenCard,
          hands: finalHands,
          isSingleHand: false,
          singleHandPlayerId: null,
          singleHandVotes: {},
          pendingFullHands: undefined,
          secondBatchCards: undefined,
          phase: 'ASK_SINGLE_HAND',
          logs: [
            ...prev.logs,
            `${bidderName} inspected 2nd batch card (${chosenCard.rank} of ${chosenCard.suit}) and set Trump (${modeDesc})!`,
            'All 8 cards dealt. Decide Single Hand challenge (+3 / -3).',
          ],
        };
      });
    },
    [isHost, roomConfig, sounds]
  );

  // Handle Single Hand declaration (+3 / -3 Challenge)
  const handleDeclareSingleHand = useCallback(
    (playerId: PlayerId, declare: boolean) => {
      if (!isHost && clientManagerRef.current) {
        clientManagerRef.current.sendAction({
          type: 'DECLARE_SINGLE_HAND',
          playerId: mySeatIdRef.current,
          declare,
        });
        return;
      }

      setRound((prev) => {
        if (prev.phase !== 'ASK_SINGLE_HAND') return prev;

        const playerName =
          roomConfig?.players[playerId]?.name || PLAYER_CONFIGS[playerId].name;

        if (declare) {
          // Player declared Single Hand! Partner sits out and play is strictly FORWARD mode.
          const teammateId = ((playerId + 2) % 4) as PlayerId;
          let firstLeader = ((prev.dealerId + 1) % 4) as PlayerId;
          if (firstLeader === teammateId) {
            firstLeader = ((firstLeader + 1) % 4) as PlayerId;
          }

          const nextSelectionMode =
            prev.trumpSelectionMode === 'REVERSE_MODE'
              ? 'FORWARD_STANDARD'
              : prev.trumpSelectionMode === 'REVERSE_JOKER'
              ? 'FORWARD_JOKER'
              : prev.trumpSelectionMode;

          const nextIndicatorCard =
            prev.trumpSelectionMode === 'REVERSE_MODE' && prev.trumpSuit
              ? {
                  id: `trump-${prev.trumpSuit}-3`,
                  suit: prev.trumpSuit,
                  rank: '3' as Rank,
                  points: 0,
                }
              : prev.indicatorCard;

          return {
            ...prev,
            isSingleHand: true,
            singleHandPlayerId: playerId,
            gameMode: 'FORWARD',
            trumpSelectionMode: nextSelectionMode,
            indicatorCard: nextIndicatorCard,
            phase: 'TRICK_PLAY',
            currentTurn: firstLeader,
            currentTrick: {
              trickNumber: 1,
              leadPlayerId: firstLeader,
              cards: [],
              points: 0,
            },
            logs: [
              ...prev.logs,
              `⚡ SINGLE HAND: ${playerName} plays alone in Forward Mode! Partner sits out. Must win all 8 tricks (+3 / -3 pts)!`,
            ],
          };
        }

        // Player passed Single Hand
        const updatedVotes = {
          ...(prev.singleHandVotes || {}),
          [playerId]: false,
        };

        const allPassed = ([0, 1, 2, 3] as PlayerId[]).every((p) => {
          if (isSeatAI(p)) return true;
          return updatedVotes[p] !== undefined;
        });

        if (allPassed) {
          const firstLeader = ((prev.dealerId + 1) % 4) as PlayerId;
          return {
            ...prev,
            isSingleHand: false,
            singleHandPlayerId: null,
            singleHandVotes: updatedVotes,
            phase: 'TRICK_PLAY',
            currentTurn: firstLeader,
            currentTrick: {
              trickNumber: 1,
              leadPlayerId: firstLeader,
              cards: [],
              points: 0,
            },
            logs: [
              ...prev.logs,
              'All players passed Single Hand. Normal 4-player Trick Play begins!',
            ],
          };
        }

        return {
          ...prev,
          singleHandVotes: updatedVotes,
        };
      });
    },
    [isHost, roomConfig, isSeatAI]
  );

  // Bot Auto-Pass in ASK_SINGLE_HAND phase (batch all bots together cleanly)
  useEffect(() => {
    if (round.phase !== 'ASK_SINGLE_HAND') return;
    if (!isHost && isInRoom) return;

    const unvotedBots = ([0, 1, 2, 3] as PlayerId[]).filter(
      (p) => isSeatAI(p) && round.singleHandVotes?.[p] === undefined
    );

    if (unvotedBots.length > 0) {
      const timer = setTimeout(() => {
        setRound((prev) => {
          if (prev.phase !== 'ASK_SINGLE_HAND') return prev;
          const updatedVotes = { ...(prev.singleHandVotes || {}) };
          for (const b of unvotedBots) {
            updatedVotes[b] = false;
          }
          const allPassed = ([0, 1, 2, 3] as PlayerId[]).every((p) => {
            if (isSeatAI(p)) return true;
            return updatedVotes[p] !== undefined;
          });
          if (allPassed) {
            const firstLeader = ((prev.dealerId + 1) % 4) as PlayerId;
            return {
              ...prev,
              isSingleHand: false,
              singleHandPlayerId: null,
              singleHandVotes: updatedVotes,
              phase: 'TRICK_PLAY',
              currentTurn: firstLeader,
              currentTrick: {
                trickNumber: 1,
                leadPlayerId: firstLeader,
                cards: [],
                points: 0,
              },
              logs: [
                ...prev.logs,
                'All players passed Single Hand. Normal 4-player Trick Play begins!',
              ],
            };
          }
          return {
            ...prev,
            singleHandVotes: updatedVotes,
          };
        });
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [round.phase, round.singleHandVotes, isHost, isInRoom, isSeatAI]);

  // Handle Continue Playing from 7th Card Zero Points
  const handleContinueFromZeroPoints = useCallback(() => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'CONTINUE_FROM_ZERO_POINTS',
        playerId: mySeatIdRef.current,
      });
      return;
    }

    setRound((prev) => {
      const bidderSeat = prev.highestBidder ?? 0;
      const bidderName =
        roomConfigRef.current?.players[bidderSeat]?.name ||
        PLAYER_CONFIGS[bidderSeat].name;
      const firstLeader = ((prev.dealerId + 1) % 4) as PlayerId;

      return {
        ...prev,
        phase: 'TRICK_PLAY',
        currentTurn: firstLeader,
        currentTrick: {
          trickNumber: 1,
          leadPlayerId: firstLeader,
          cards: [],
          points: 0,
        },
        logs: [
          ...prev.logs,
          `${bidderName} chose to continue playing! Trick play begins.`,
        ],
      };
    });
  }, [isHost]);

  // Handle 7th Card Round Cancellation
  const handleCancelRoundFromSeventhCard = useCallback(() => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'CANCEL_ROUND_SEVENTH_CARD',
        playerId: mySeatIdRef.current,
      });
      return;
    }

    const cur = roundRef.current;
    const bidderName =
      roomConfigRef.current?.players[cur.highestBidder ?? 0]?.name ||
      PLAYER_CONFIGS[cur.highestBidder ?? 0].name;

    setRound((prev) => ({
      ...prev,
      logs: [
        ...prev.logs,
        `${bidderName} chose to CANCEL the round due to 0 trump points in remaining 7 cards!`,
        'Dealing fresh round with no penalty...',
      ],
    }));
    setTimeout(() => {
      startNewRound(cur.dealerId);
    }, 450);
  }, [isHost, startNewRound]);

  // Handle Toggle Single Hand mode before trick 1 starts
  const handleToggleSingleHand = useCallback(
    (isSingleHand: boolean) => {
      if (!isHost && clientManagerRef.current) {
        clientManagerRef.current.sendAction({
          type: 'TOGGLE_SINGLE_HAND',
          playerId: mySeatIdRef.current,
          isSingleHand,
        });
        return;
      }

      setRound((prev) => {
        if (prev.phase !== 'TRICK_PLAY') return prev;
        if (prev.currentTrick.trickNumber !== 1 || prev.currentTrick.cards.length !== 0) return prev;

        const bidderSeat = prev.highestBidder ?? 0;
        const bidderName =
          roomConfigRef.current?.players[bidderSeat]?.name ||
          PLAYER_CONFIGS[bidderSeat].name;

        const teammateId = ((bidderSeat + 2) % 4) as PlayerId;
        let newTurn = prev.currentTurn;
        if (isSingleHand && newTurn === teammateId) {
          newTurn = ((teammateId + 1) % 4) as PlayerId;
        }

        const log = isSingleHand
          ? `⚡ ${bidderName} activated SINGLE HAND Mode (একক হাত)! Teammate sits out. Must win all 8 tricks alone (+3 / -3 pts)!`
          : `⚡ ${bidderName} switched back to Team Mode. Teammate is active.`;

        return {
          ...prev,
          isSingleHand,
          singleHandPlayerId: isSingleHand ? bidderSeat : null,
          currentTurn: newTurn,
          currentTrick: {
            ...prev.currentTrick,
            leadPlayerId: newTurn,
          },
          logs: [...prev.logs, log],
        };
      });
    },
    [isHost]
  );

  // Bot Trump & Mode Selection Automation
  useEffect(() => {
    if (round.phase !== 'CHOOSE_TRUMP_AND_MODE') return;
    if (!isHost && isInRoom) return;
    if (round.highestBidder === null || !isSeatAI(round.highestBidder)) return;

    const timer = setTimeout(() => {
      const bidderHand = round.hands[round.highestBidder!];
      const strategy = evaluateBestSuitAndMode(bidderHand);
      if (strategy.mode === 'REVERSE') {
        handleSelectTrumpAndMode('REVERSE_MODE', strategy.suit, 'REVERSE', null);
      } else {
        handleSelectTrumpAndMode('FORWARD_STANDARD', strategy.suit, 'FORWARD', null);
      }
    }, 1100);

    return () => clearTimeout(timer);
  }, [round.phase, round.highestBidder, handleSelectTrumpAndMode, isHost, isInRoom, isSeatAI]);

  // Doubling Phase Logic
  const handleDoubleAction = (multiplier: 1 | 2 | 4) => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'DOUBLE_ACTION',
        playerId: mySeatIdRef.current,
        multiplier,
      });
      return;
    }

    setRound((prev) => {
      const firstLeader = ((prev.dealerId + 1) % 4) as PlayerId;
      const newLogs = [...prev.logs];

      if (multiplier === 2) {
        newLogs.push('Bid DOUBLED by opponents! Stakes increased to ±2 Game Points.');
      } else if (multiplier === 4) {
        newLogs.push('Bid REDOUBLED by bidder team! High Stakes ±4 Game Points!');
      } else {
        newLogs.push('Trick play begins with standard stakes (±1 Game Point).');
      }

      return {
        ...prev,
        doubling: {
          ...prev.doubling,
          multiplier,
          status: 'RESOLVED',
        },
        phase: 'TRICK_PLAY',
        currentTurn: firstLeader,
        currentTrick: {
          trickNumber: 1,
          leadPlayerId: firstLeader,
          cards: [],
          points: 0,
        },
        logs: newLogs,
      };
    });
  };

  // Bot Doubling Automation (Paced at 1000ms, auto-resolves in solo bot play)
  useEffect(() => {
    if (round.phase !== 'DOUBLING') return;

    // In solo vs Bot mode, skip doubling popup and proceed straight to trick play!
    if (!isInRoom) {
      handleDoubleAction(1);
      return;
    }

    if (!isHost && isInRoom) return;

    const opposingTeam = round.biddingTeam === 0 ? 1 : 0;
    const opposingSeats: PlayerId[] = opposingTeam === 0 ? [0, 2] : [1, 3];
    const hasHumanOpponent = opposingSeats.some((s) => !isSeatAI(s));

    if (round.doubling.multiplier === 1) {
      // If there is any human opponent, let them double or skip in DoubleModal! Do NOT auto-pass!
      if (hasHumanOpponent) return;

      const botOpponent = opposingSeats[0];
      const timer = setTimeout(() => {
        const wantsDouble = getAIDoubleDecision(
          botOpponent,
          round.hands[botOpponent],
          round.biddingTeam!,
          round.effectiveTarget,
          1
        );

        if (wantsDouble) {
          handleDoubleAction(2);
        } else {
          handleDoubleAction(1);
        }
      }, 1000);

      return () => clearTimeout(timer);
    } else if (round.doubling.multiplier === 2) {
      const bidderTeam = round.biddingTeam!;
      const bidderTeamSeats: PlayerId[] = bidderTeam === 0 ? [0, 2] : [1, 3];
      const hasHumanBidderTeam = bidderTeamSeats.some((s) => !isSeatAI(s));
      if (hasHumanBidderTeam) return;

      const timer = setTimeout(() => {
        handleDoubleAction(2);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [
    round.phase,
    round.doubling.multiplier,
    round.biddingTeam,
    round.effectiveTarget,
    isHost,
    isInRoom,
    isSeatAI,
    handleDoubleAction,
  ]);

  // Reveal Trump & Mode (With Marriage Check)
  const triggerRevealTrumpAndMode = useCallback((revealerId: PlayerId) => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'REVEAL_TRUMP',
        playerId: mySeatIdRef.current,
      });
      return;
    }

    setRound((prev) => {
      if (prev.trumpRevealed) return prev;

      let effectiveTrump = prev.trumpSuit;
      if (prev.trumpSelectionMode === 'SEVENTH_CARD' && prev.seventhCard) {
        effectiveTrump = prev.seventhCard.suit;
      }
      const isJokerMode =
        prev.trumpSelectionMode === 'JOKER' ||
        prev.trumpSelectionMode === 'FORWARD_JOKER' ||
        prev.trumpSelectionMode === 'REVERSE_JOKER';
      if (!effectiveTrump && !isJokerMode) return prev;

      const isRevJoker =
        prev.trumpSelectionMode === 'REVERSE_JOKER' ||
        (isJokerMode && prev.gameMode === 'REVERSE');

      sounds.playTrumpReveal(isJokerMode ? 'JOKER' : prev.gameMode || 'FORWARD');

      const revealerName =
        roomConfigRef.current?.players[revealerId]?.name || PLAYER_CONFIGS[revealerId].name;
      const newLogs = [
        ...prev.logs,
        isJokerMode
          ? `🔮 Trump revealed by ${revealerName}! Mode is ${isRevJoker ? '🃏 REVERSE JOKER (Rev)' : '🃏 FORWARD JOKER (Forward)'} (No-Trump). ${isRevJoker ? 'Reverse ranking (7>8>Q>K>10>A>9>J)' : 'Forward ranking (J>9>A>10>K>Q>8>7)'}. Only led suits can win.`
          : prev.trumpSelectionMode === 'SEVENTH_CARD'
          ? `🔮 Trump revealed by ${revealerName}! 7th Card Trump is ${effectiveTrump!.toUpperCase()} (${prev.seventhCard?.rank} of ${effectiveTrump}) in ${prev.gameMode === 'REVERSE' ? 'Reverse Mode (Inverted 7>8)' : 'Forward Mode (Standard J>9)'}.`
          : `🔮 Trump revealed by ${revealerName}! Trump is ${effectiveTrump!.toUpperCase()} (Indicator: ${prev.gameMode === 'REVERSE' ? "'2' (Reverse)" : "'3' (Forward)"}).`,
      ];

      if (prev.jokerRank && effectiveTrump) {
        newLogs.push(`👑 Supreme Joker: ${prev.jokerRank} of ${effectiveTrump.toUpperCase()}!`);
      }

      // Check Marriage Rule immediately upon Trump reveal (skipped in Single Hand)
      let newTarget = prev.effectiveTarget;
      let newMarriageState = prev.marriage;

      if (effectiveTrump && !prev.isSingleHand) {
        const marriageCheck = findMarriageHolder(prev.hands, effectiveTrump);
        if (marriageCheck.available && marriageCheck.playerId !== null) {
          const declarerId = marriageCheck.playerId;
          const declarerTeam = marriageCheck.teamId!;
          const { newTarget: adjTarget, adjustment } = calculateMarriageTarget(
            prev.effectiveTarget,
            declarerTeam,
            prev.biddingTeam!
          );

          newTarget = adjTarget;
          newMarriageState = {
            declared: true,
            declaredBy: declarerId,
            trumpSuit: effectiveTrump,
            targetAdjustment: adjustment,
          };

          sounds.playMarriage();

          const declarerName =
            roomConfigRef.current?.players[declarerId]?.name || PLAYER_CONFIGS[declarerId].name;
          newLogs.push(
            `👑 Marriage (Pair) Triggered! ${declarerName} holds King & Queen of Trump! Target adjusted by ${adjustment > 0 ? `+${adjustment}` : adjustment} points (New target: ${adjTarget}).`
          );
        }
      }

      return {
        ...prev,
        trumpSuit: effectiveTrump,
        trumpRevealed: true,
        trumpRevealedBy: revealerId,
        trumpRevealedInTrick: prev.currentTrick.trickNumber,
        effectiveTarget: newTarget,
        marriage: newMarriageState,
        logs: newLogs,
      };
    });
  }, [isHost]);

  // Declare Marriage manually if triggered later
  const triggerDeclareMarriage = useCallback((declarerId: PlayerId) => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'DECLARE_MARRIAGE',
        playerId: mySeatIdRef.current,
      });
      return;
    }

    setRound((prev) => {
      if (!prev.trumpSuit || prev.marriage?.declared) return prev;

      const declarerTeam = getPlayerTeam(declarerId);
      const biddingTeam = prev.biddingTeam!;
      const { newTarget, adjustment } = calculateMarriageTarget(
        prev.effectiveTarget,
        declarerTeam,
        biddingTeam
      );

      sounds.playMarriage();

      const declarerName =
        roomConfigRef.current?.players[declarerId]?.name || PLAYER_CONFIGS[declarerId].name;
      const newLogs = [
        ...prev.logs,
        `👑 ${declarerName} declared Marriage (Pair)! Target adjusted by ${adjustment > 0 ? `+${adjustment}` : adjustment} points (New target: ${newTarget}).`,
      ];

      return {
        ...prev,
        effectiveTarget: newTarget,
        marriage: {
          declared: true,
          declaredBy: declarerId,
          trumpSuit: prev.trumpSuit,
          targetAdjustment: adjustment,
        },
        logs: newLogs,
      };
    });
  }, [isHost]);

  // Advance trick after delay callback
  const completeCurrentTrickTransition = useCallback(
    (completedTrick: Trick, evalResult: { winnerPlayerId: PlayerId; points: number }) => {
      if (trickAdvanceTimerRef.current) {
        clearTimeout(trickAdvanceTimerRef.current);
        trickAdvanceTimerRef.current = null;
      }

      const prev = roundRef.current;
      if (prev.phase !== 'TRICK_PLAY') return;

      const winnerId = evalResult.winnerPlayerId;
      const winnerTeam = getPlayerTeam(winnerId);

      setLastCompletedTrick(completedTrick);
      isTrickClearingRef.current = false;
      setIsTrickClearing(false);

      const updatedTeam0Points =
        prev.roundScore.team0Points + (winnerTeam === 0 ? evalResult.points : 0);
      const updatedTeam1Points =
        prev.roundScore.team1Points + (winnerTeam === 1 ? evalResult.points : 0);

      const updatedTeam0Pits =
        prev.roundScore.team0Pits + (winnerTeam === 0 ? 1 : 0);
      const updatedTeam1Pits =
        prev.roundScore.team1Pits + (winnerTeam === 1 ? 1 : 0);

      const newTricks = [...prev.tricks, completedTrick];
      const curMatchScore = matchScoreRef.current;
      const cfgPlayers = roomConfigRef.current?.players;

      if (newTricks.length === 8) {
        sounds.playTrickWon();

        const singleHandPlayerId = prev.singleHandPlayerId ?? prev.highestBidder ?? 0;
        const singleHandTeam = getPlayerTeam(singleHandPlayerId);
        const isBidderTeam0 = prev.biddingTeam === 0;
        const bidderPoints = isBidderTeam0 ? updatedTeam0Points : updatedTeam1Points;
        const bidderPits = isBidderTeam0 ? updatedTeam0Pits : updatedTeam1Pits;
        const singleHandWon = prev.isSingleHand
          ? newTricks.every((t) => t.winnerPlayerId === singleHandPlayerId)
          : undefined;

        const roundResult = calculateRoundGamePoints(
          bidderPoints,
          prev.effectiveTarget,
          prev.doubling.multiplier,
          bidderPits,
          prev.isSingleHand,
          singleHandWon
        );

        const scoringTeam = prev.isSingleHand
          ? singleHandTeam
          : (prev.biddingTeam ?? 0);

        const nextMatchScore: MatchScore = {
          team0GamePoints:
            curMatchScore.team0GamePoints +
            (scoringTeam === 0 ? roundResult.gamePointsDelta : 0),
          team1GamePoints:
            curMatchScore.team1GamePoints +
            (scoringTeam === 1 ? roundResult.gamePointsDelta : 0),
          roundsPlayed: curMatchScore.roundsPlayed + 1,
        };

        matchScoreRef.current = nextMatchScore;
        setMatchScore(nextMatchScore);

        const matchCheck = checkMatchWinner(
          nextMatchScore.team0GamePoints,
          nextMatchScore.team1GamePoints
        );

        const actorId = prev.isSingleHand ? singleHandPlayerId : (prev.highestBidder ?? 0);
        const bidderName =
          cfgPlayers?.[actorId]?.name ||
          PLAYER_CONFIGS[actorId].name;

        let bonusLog = '';
        if (prev.isSingleHand) {
          bonusLog = singleHandWon
            ? `👑 Single Hand Victory! ${bidderName} won ALL 8 tricks alone (+${roundResult.gamePointsDelta} pts)!`
            : `❌ Single Hand Failed! ${bidderName} did not win all 8 tricks (${roundResult.gamePointsDelta} pts).`;
        } else if (roundResult.isAllTricksBonus) {
          bonusLog = `🌟 All 8 Tricks Bonus! ${bidderName}'s team won all 8 tricks and was awarded +${roundResult.gamePointsDelta} Game Points (instead of +${1 * prev.doubling.multiplier})!`;
        }

        setRound({
          ...prev,
          tricks: newTricks,
          currentTrick: completedTrick,
          roundScore: {
            team0Points: updatedTeam0Points,
            team1Points: updatedTeam1Points,
            team0Pits: updatedTeam0Pits,
            team1Pits: updatedTeam1Pits,
            lastTrickWinnerTeam: winnerTeam,
            lastTrickWinnerPlayer: winnerId,
            lastTrickPoints: evalResult.points,
          },
          phase: matchCheck.isGameOver ? 'MATCH_OVER' : 'ROUND_OVER',
          logs: bonusLog ? [...prev.logs, bonusLog] : prev.logs,
        });
        return;
      }

      // Check Single Hand Immediate Loss condition: If bidder misses even 1 trick, immediately lose round!
      if (prev.isSingleHand) {
        const singleHandPlayerId = prev.singleHandPlayerId ?? prev.highestBidder ?? 0;
        if (winnerId !== singleHandPlayerId) {
          sounds.playTrickWon();
          const roundResult = calculateRoundGamePoints(
            0,
            prev.effectiveTarget,
            prev.doubling.multiplier,
            0,
            true,
            false
          );

          const delta = roundResult.gamePointsDelta; // -3 * multiplier
          const singleHandTeam = PLAYER_CONFIGS[singleHandPlayerId].team;

          const nextMatchScore: MatchScore = {
            team0GamePoints:
              curMatchScore.team0GamePoints +
              (singleHandTeam === 0 ? delta : 0),
            team1GamePoints:
              curMatchScore.team1GamePoints +
              (singleHandTeam === 1 ? delta : 0),
            roundsPlayed: curMatchScore.roundsPlayed + 1,
          };

          matchScoreRef.current = nextMatchScore;
          setMatchScore(nextMatchScore);

          const matchCheck = checkMatchWinner(
            nextMatchScore.team0GamePoints,
            nextMatchScore.team1GamePoints
          );

          const bidderName =
            cfgPlayers?.[singleHandPlayerId]?.name ||
            PLAYER_CONFIGS[singleHandPlayerId].name;
          const winnerName =
            cfgPlayers?.[winnerId]?.name ||
            PLAYER_CONFIGS[winnerId].name;

          setRound({
            ...prev,
            tricks: newTricks,
            currentTrick: completedTrick,
            roundScore: {
              team0Points: updatedTeam0Points,
              team1Points: updatedTeam1Points,
              team0Pits: updatedTeam0Pits,
              team1Pits: updatedTeam1Pits,
              lastTrickWinnerTeam: winnerTeam,
              lastTrickWinnerPlayer: winnerId,
              lastTrickPoints: evalResult.points,
            },
            phase: matchCheck.isGameOver ? 'MATCH_OVER' : 'ROUND_OVER',
            logs: [
              ...prev.logs,
              `❌ Single Hand Failed! Pit #${completedTrick.trickNumber} was won by ${winnerName}.`,
              `${bidderName} missed winning all 8 tricks alone. ${bidderName}'s team loses round and receives ${delta} Game Points.`,
            ],
          });
          return;
        }
      }

      // Check if target is now mathematically impossible after Trump Reveal (not applicable in Single Hand)
      const opponentPoints =
        prev.biddingTeam === 0 ? updatedTeam1Points : updatedTeam0Points;
      const isTargetImpossible =
        !prev.isSingleHand &&
        prev.trumpRevealed &&
        prev.biddingTeam !== null &&
        28 - opponentPoints < prev.effectiveTarget;

      if (isTargetImpossible && isSeatAI(prev.highestBidder ?? 0)) {
        // AI Bot as trump setter concedes immediately when target is impossible
        const biddingTeam = prev.biddingTeam;
        const multiplier = prev.doubling.multiplier;
        const delta = -1 * multiplier;

        const nextMatchScore: MatchScore = {
          team0GamePoints:
            curMatchScore.team0GamePoints + (biddingTeam === 0 ? delta : 0),
          team1GamePoints:
            curMatchScore.team1GamePoints + (biddingTeam === 1 ? delta : 0),
          roundsPlayed: curMatchScore.roundsPlayed + 1,
        };

        matchScoreRef.current = nextMatchScore;
        setMatchScore(nextMatchScore);

        const matchCheck = checkMatchWinner(
          nextMatchScore.team0GamePoints,
          nextMatchScore.team1GamePoints
        );

        const bidderName =
          cfgPlayers?.[prev.highestBidder ?? 0]?.name ||
          PLAYER_CONFIGS[prev.highestBidder ?? 0].name;

        setRound({
          ...prev,
          tricks: newTricks,
          currentTrick: completedTrick,
          roundScore: {
            team0Points: updatedTeam0Points,
            team1Points: updatedTeam1Points,
            team0Pits: updatedTeam0Pits,
            team1Pits: updatedTeam1Pits,
            lastTrickWinnerTeam: winnerTeam,
            lastTrickWinnerPlayer: winnerId,
            lastTrickPoints: evalResult.points,
          },
          phase: matchCheck.isGameOver ? 'MATCH_OVER' : 'ROUND_OVER',
          logs: [
            ...prev.logs,
            `🏳️ ${bidderName} conceded early! Opponents won ${opponentPoints} pts, making target ${prev.effectiveTarget} impossible.`,
            `${bidderName}'s team receives ${delta} Game Points.`,
          ],
        });
        return;
      }

      sounds.playTrickWon();
      setRound({
        ...prev,
        tricks: newTricks,
        currentTrick: {
          trickNumber: prev.currentTrick.trickNumber + 1,
          leadPlayerId: winnerId,
          cards: [],
          points: 0,
        },
        currentTurn: winnerId,
        roundScore: {
          team0Points: updatedTeam0Points,
          team1Points: updatedTeam1Points,
          team0Pits: updatedTeam0Pits,
          team1Pits: updatedTeam1Pits,
          lastTrickWinnerTeam: winnerTeam,
          lastTrickWinnerPlayer: winnerId,
          lastTrickPoints: evalResult.points,
        },
      });
    },
    [isSeatAI]
  );

  // Handle Concede / Early Round Finish when Target is Impossible
  const handleConcedeRound = useCallback(() => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'CONCEDE_ROUND',
        playerId: mySeatIdRef.current,
      });
      setIsConcedeModalOpen(false);
      return;
    }

    setIsConcedeModalOpen(false);

    const prev = roundRef.current;
    if (prev.biddingTeam === null) return;

    const biddingTeam = prev.biddingTeam;
    const multiplier = prev.doubling.multiplier;
    const delta = -1 * multiplier;
    const curMatchScore = matchScoreRef.current;

    // ONLY the bidding team (trump taker) gets minus game points!
    const nextMatchScore: MatchScore = {
      team0GamePoints:
        curMatchScore.team0GamePoints + (biddingTeam === 0 ? delta : 0),
      team1GamePoints:
        curMatchScore.team1GamePoints + (biddingTeam === 1 ? delta : 0),
      roundsPlayed: curMatchScore.roundsPlayed + 1,
    };

    matchScoreRef.current = nextMatchScore;
    setMatchScore(nextMatchScore);

    const matchCheck = checkMatchWinner(
      nextMatchScore.team0GamePoints,
      nextMatchScore.team1GamePoints
    );

    sounds.playTrickWon();

    const bidderName =
      roomConfigRef.current?.players[prev.highestBidder ?? 0]?.name ||
      PLAYER_CONFIGS[prev.highestBidder ?? 0].name;

    const newLogs = [
      ...prev.logs,
      `🏳️ Round ended early! Reaching target of ${prev.effectiveTarget} became mathematically impossible.`,
      `${bidderName}'s team conceded and received ${delta} Game Points.`,
    ];

    setRound({
      ...prev,
      phase: matchCheck.isGameOver ? 'MATCH_OVER' : 'ROUND_OVER',
      logs: newLogs,
    });
  }, [isHost]);

  // Play Card in Trick (Pit) with 1900ms pause for the 4th card!
  const handlePlayCard = useCallback(
    (card: Card, revealTrumpFirst: boolean = false, fromPlayerId?: PlayerId) => {
      const cur = roundRef.current;
      const maxCurCards = cur.isSingleHand ? 3 : 4;
      const clearingNow =
        isTrickClearingRef.current ||
        (cur.phase === 'TRICK_PLAY' && cur.currentTrick.cards.length >= maxCurCards);

      const playerId = fromPlayerId !== undefined ? fromPlayerId : cur.currentTurn;

      if (cur.phase !== 'TRICK_PLAY' || clearingNow) return;
      if (cur.currentTurn !== playerId) return;

      const hand = cur.hands[playerId];
      const ledSuit =
        cur.currentTrick.cards.length > 0 ? cur.currentTrick.cards[0].card.suit : null;
      const isMandatoryTrump =
        (cur.trumpRevealed || revealTrumpFirst) &&
        (cur.trumpRevealedBy === playerId || revealTrumpFirst) &&
        cur.trumpRevealedInTrick === cur.currentTrick.trickNumber &&
        !cur.currentTrick.cards.some((p) => p.playerId === playerId);

      // Validate legality of card play (mandatory trump on reveal turn, led suit follow)
      if (!isLegalPlay(card, hand, ledSuit, cur.trumpSuit, isMandatoryTrump)) {
        return;
      }

      if (!isHost && clientManagerRef.current) {
        clientManagerRef.current.sendAction({
          type: 'PLAY_CARD',
          playerId: mySeatIdRef.current,
          card,
        });
        return;
      }

      if (revealTrumpFirst && !cur.trumpRevealed) {
        triggerRevealTrumpAndMode(playerId);
      }

      sounds.playCardPlay();

      setRound((prev) => {
        if (prev.phase !== 'TRICK_PLAY' || prev.currentTurn !== playerId) return prev;
        const maxTrickCards = prev.isSingleHand ? 3 : 4;
        if (prev.currentTrick.cards.length >= maxTrickCards) return prev;
        if (prev.currentTrick.cards.some((p) => p.playerId === playerId)) return prev;

        const newHand = prev.hands[playerId].filter((c) => c.id !== card.id);
        const newHands = {
          ...prev.hands,
          [playerId]: newHand,
        };

        const newCards = [
          ...prev.currentTrick.cards,
          {
            card,
            playerId,
            revealedTrumpOnThisPlay: revealTrumpFirst,
          },
        ];

        const cfgPlayers = roomConfigRef.current?.players;
        const playerName = cfgPlayers?.[playerId]?.name || PLAYER_CONFIGS[playerId].name;
        const newLogs = [
          ...prev.logs,
          `${playerName} played ${card.rank} of ${card.suit}.`,
        ];

        if (newCards.length === maxTrickCards) {
          const evalResult = evaluateTrick(
            { ...prev.currentTrick, cards: newCards },
            prev.trumpSuit,
            prev.trumpRevealed,
            prev.gameMode || 'FORWARD',
            prev.jokerRank
          );

          const winnerId = evalResult.winnerPlayerId;
          const winnerName = cfgPlayers?.[winnerId]?.name || PLAYER_CONFIGS[winnerId].name;

          newLogs.push(
            `🏆 Pit ${prev.currentTrick.trickNumber} complete! Won by ${winnerName} (+${evalResult.points} pts).`
          );

          const fullTrick: Trick = {
            ...prev.currentTrick,
            cards: newCards,
            winnerPlayerId: winnerId,
            points: evalResult.points,
          };

          isTrickClearingRef.current = true;
          setIsTrickClearing(true);

          if (trickAdvanceTimerRef.current) {
            clearTimeout(trickAdvanceTimerRef.current);
          }
          trickAdvanceTimerRef.current = setTimeout(() => {
            completeCurrentTrickTransition(fullTrick, evalResult);
          }, 1900);

          return {
            ...prev,
            hands: newHands,
            currentTrick: fullTrick,
            logs: newLogs,
          };
        }

        let nextPlayer = ((playerId + 1) % 4) as PlayerId;
        if (prev.isSingleHand) {
          const soloPlayer = prev.singleHandPlayerId ?? prev.highestBidder!;
          const teammateId = ((soloPlayer + 2) % 4) as PlayerId;
          if (nextPlayer === teammateId) {
            nextPlayer = ((nextPlayer + 1) % 4) as PlayerId;
          }
        }

        return {
          ...prev,
          hands: newHands,
          currentTrick: {
            ...prev.currentTrick,
            cards: newCards,
          },
          currentTurn: nextPlayer,
          logs: newLogs,
        };
      });
    },
    [
      triggerRevealTrumpAndMode,
      completeCurrentTrickTransition,
      isHost,
    ]
  );

  const handleSkipTrickDelay = useCallback(() => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({ type: 'SKIP_TRICK_DELAY' });
      return;
    }
    const cur = roundRef.current;
    const maxTrickCards = cur.isSingleHand ? 3 : 4;
    if (
      (isTrickClearingRef.current || cur.currentTrick.cards.length === maxTrickCards) &&
      cur.currentTrick.cards.length === maxTrickCards
    ) {
      const evalResult = evaluateTrick(
        cur.currentTrick,
        cur.trumpSuit,
        cur.trumpRevealed,
        cur.gameMode || 'FORWARD',
        cur.jokerRank
      );
      completeCurrentTrickTransition(cur.currentTrick, evalResult);
    }
  }, [isHost, completeCurrentTrickTransition]);

  // Bot Trick Play Turn Automation (Paced at 1200ms)
  useEffect(() => {
    if (round.phase !== 'TRICK_PLAY' || isTrickClearing) return;
    if (!isHost && isInRoom) return; // Clients NEVER run bot AI!
    if (!isSeatAI(round.currentTurn)) return; // Human seat: Host waits for them to click!

    if (isProcessingAITurn.current) return;
    isProcessingAITurn.current = true;

    const timer = setTimeout(() => {
      const botId = round.currentTurn;
      const playDecision = getAICardPlay(botId, round);

      if (
        !round.isSingleHand &&
        round.trumpRevealed &&
        round.trumpSuit &&
        !round.marriage?.declared &&
        checkMarriageAvailable(round.hands[botId], round.trumpSuit)
      ) {
        triggerDeclareMarriage(botId);
      }

      handlePlayCard(playDecision.card, playDecision.revealTrump);
      isProcessingAITurn.current = false;
    }, 1200);

    return () => {
      clearTimeout(timer);
      isProcessingAITurn.current = false;
    };
  }, [
    round.phase,
    round.currentTurn,
    round.currentTrick.cards.length,
    round.trumpRevealed,
    isTrickClearing,
    handlePlayCard,
    triggerDeclareMarriage,
  ]);

  // Sort Human Hand
  const handleSortHand = () => {
    setRound((prev) => {
      const mode = prev.gameMode || 'FORWARD';
      const sorted = sortHand(prev.hands[mySeatId], mode);
      return {
        ...prev,
        hands: {
          ...prev.hands,
          [mySeatId]: sorted,
        },
      };
    });
  };

  // Reset Match
  const handleResetMatch = useCallback(() => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({ type: 'RESET_MATCH' });
      return;
    }
    if (trickAdvanceTimerRef.current) {
      clearTimeout(trickAdvanceTimerRef.current);
      trickAdvanceTimerRef.current = null;
    }
    const zeroScore = {
      team0GamePoints: 0,
      team1GamePoints: 0,
      roundsPlayed: 0,
    };
    matchScoreRef.current = zeroScore;
    setMatchScore(zeroScore);
    setIsGameOverOpen(false);
    startNewRound(0);
  }, [isHost, startNewRound]);

  const handleNextRound = useCallback(() => {
    if (!isHost && clientManagerRef.current) {
      clientManagerRef.current.sendAction({
        type: 'NEXT_ROUND',
      });
      return;
    }
    const nextDealer = ((roundRef.current.dealerId + 1) % 4) as PlayerId;
    startNewRound(nextDealer);
  }, [isHost, startNewRound]);

  // Register freshest onClientAction handler on every render (Eliminates stale closures!)
  onClientActionRef.current = (conn, action) => {
    if (action.type === 'JOIN_ROOM') {
      const cur = roomConfigRef.current;
      if (!cur) return;

      const currentPlayers = { ...cur.players };
      const cleanName = (action.name || '').trim();
      let assignedSeat: PlayerId | null = null;

      // Check if this peer ID already has a seat
      for (const [s, p] of Object.entries(currentPlayers)) {
        if (p && !p.isHost && p.id === conn.peer) {
          assignedSeat = Number(s) as PlayerId;
          break;
        }
      }

      // If match is started, reclaim ONLY disconnected non-host seat matching name or requested seat
      if (assignedSeat === null && cur.isMatchStarted) {
        for (const [s, p] of Object.entries(currentPlayers)) {
          if (p && !p.isHost && !p.connected && cleanName && p.name === cleanName) {
            assignedSeat = Number(s) as PlayerId;
            break;
          }
        }
        if (assignedSeat === null) {
          for (const [s, p] of Object.entries(currentPlayers)) {
            if (p && !p.isHost && !p.connected) {
              assignedSeat = Number(s) as PlayerId;
              break;
            }
          }
        }
      }

      if (assignedSeat === null) {
        if (
          action.requestedSeat !== undefined &&
          action.requestedSeat !== 0 &&
          !currentPlayers[action.requestedSeat]
        ) {
          assignedSeat = action.requestedSeat;
        } else {
          for (const s of [1, 2, 3] as PlayerId[]) {
            if (!currentPlayers[s]) {
              assignedSeat = s;
              break;
            }
          }
        }
      }

      if (assignedSeat === null) {
        try {
          conn.send({
            type: 'ERROR_MSG',
            message: 'Room is full! All 4 seats are occupied.',
          });
        } catch (e) {
          console.error('Failed to send ERROR_MSG to client:', e);
        }
        return;
      }

      const newPlayer: NetworkPlayer = {
        id: conn.peer,
        seatId: assignedSeat,
        name: cleanName || `Player ${assignedSeat + 1}`,
        isHost: false,
        isReady: true,
        connected: true,
      };

      currentPlayers[assignedSeat] = newPlayer;
      const updatedConfig: RoomConfig = {
        ...cur,
        players: currentPlayers,
      };

      roomConfigRef.current = updatedConfig;
      setRoomConfig(updatedConfig);

      try {
        conn.send({
          type: 'ROOM_STATE',
          roomConfig: updatedConfig,
          assignedSeat,
        });
        if (updatedConfig.isMatchStarted) {
          conn.send({
            type: 'MATCH_STARTED',
            round: roundRef.current,
            matchScore: matchScoreRef.current,
            roomConfig: updatedConfig,
          });
        }
      } catch (e) {
        console.error('Failed to send ROOM_STATE to connecting peer:', e);
      }

      try {
        hostManagerRef.current?.broadcast({
          type: 'ROOM_STATE',
          roomConfig: updatedConfig,
        });
      } catch (e) {
        console.error('Failed to broadcast room state:', e);
      }
      return;
    }

    if (action.type === 'CLAIM_SEAT') {
      const cur = roomConfigRef.current;
      if (!cur || cur.isMatchStarted) return;
      const targetSeat = action.seatId;
      if (targetSeat === 0 || cur.players[targetSeat]) return;

      const currentPlayers = { ...cur.players };
      let existingPlayer: NetworkPlayer | null = null;
      for (const [s, p] of Object.entries(currentPlayers)) {
        if (p && !p.isHost && p.id === conn.peer) {
          existingPlayer = p;
          currentPlayers[Number(s) as PlayerId] = null;
          break;
        }
      }
      if (!existingPlayer) return;

      const movedPlayer: NetworkPlayer = {
        ...existingPlayer,
        seatId: targetSeat,
        name: action.name?.trim() || existingPlayer.name,
      };
      currentPlayers[targetSeat] = movedPlayer;
      const updatedConfig: RoomConfig = { ...cur, players: currentPlayers };
      roomConfigRef.current = updatedConfig;
      setRoomConfig(updatedConfig);

      try {
        conn.send({
          type: 'ROOM_STATE',
          roomConfig: updatedConfig,
          assignedSeat: targetSeat,
        });
        hostManagerRef.current?.broadcast({
          type: 'ROOM_STATE',
          roomConfig: updatedConfig,
        });
      } catch {}
      return;
    }

    if (action.type === 'BID_ACTION') {
      handleBidAction(action.playerId, action.action);
    } else if (action.type === 'SELECT_TRUMP_AND_MODE') {
      handleSelectTrumpAndMode(
        action.selectionMode,
        action.selectedSuit,
        action.mode,
        action.indicatorCard,
        action.playerId
      );
    } else if (action.type === 'CONFIRM_SEVENTH_CARD') {
      handleConfirmSeventhCard(action.chosenCard, action.mode, action.playerId);
    } else if (action.type === 'DECLARE_SINGLE_HAND') {
      handleDeclareSingleHand(action.playerId, action.declare);
    } else if (action.type === 'TOGGLE_SINGLE_HAND') {
      handleToggleSingleHand(action.isSingleHand);
    } else if (action.type === 'CANCEL_ROUND_SEVENTH_CARD') {
      handleCancelRoundFromSeventhCard();
    } else if (action.type === 'CONTINUE_FROM_ZERO_POINTS') {
      handleContinueFromZeroPoints();
    } else if (action.type === 'CONCEDE_ROUND') {
      handleConcedeRound();
    } else if (action.type === 'DOUBLE_ACTION') {
      handleDoubleAction(action.multiplier);
    } else if (action.type === 'REVEAL_TRUMP') {
      triggerRevealTrumpAndMode(action.playerId);
    } else if (action.type === 'PLAY_CARD') {
      handlePlayCard(action.card, false, action.playerId);
    } else if (action.type === 'DECLARE_MARRIAGE') {
      triggerDeclareMarriage(action.playerId);
    } else if (action.type === 'SKIP_TRICK_DELAY') {
      handleSkipTrickDelay();
    } else if (action.type === 'NEXT_ROUND') {
      handleNextRound();
    } else if (action.type === 'RESET_MATCH') {
      handleResetMatch();
    }
  };

  // Host Room Handler
  const handleHostRoom = useCallback(
    (name: string) => {
      setConnectionStatus('CONNECTING');
      setErrorMessage(null);
      const code = generateRoomCode();

      if (hostManagerRef.current) hostManagerRef.current.destroy();
      if (clientManagerRef.current) clientManagerRef.current.destroy();

      const initialConfig: RoomConfig = {
        roomCode: code,
        hostPeerId: '',
        isMatchStarted: false,
        players: {
          0: {
            id: 'host',
            seatId: 0,
            name: name.trim() || 'Player 1 (Host)',
            isHost: true,
            isReady: true,
            connected: true,
          },
          1: null,
          2: null,
          3: null,
        },
      };
      roomConfigRef.current = initialConfig;

      const hostManager = startHostSession(code, {
        onOpen: (peerId) => {
          const openedConfig: RoomConfig = {
            ...initialConfig,
            hostPeerId: peerId,
          };
          setRoomCode(code);
          setIsHost(true);
          setIsInRoom(true);
          updateMySeatId(0);
          roomConfigRef.current = openedConfig;
          setRoomConfig(openedConfig);
          setConnectionStatus('CONNECTED');
        },
        onClientConnected: (conn) => {
          console.log('Client connected:', conn.peer);
        },
        onClientMessage: (conn, action) => {
          onClientActionRef.current(conn, action);
        },
        onClientDisconnected: (conn) => {
          const cur = roomConfigRef.current;
          if (!cur) return;
          const updated = { ...cur.players };
          for (const [seat, p] of Object.entries(updated)) {
            if (p && p.id === conn.peer) {
              if (cur.isMatchStarted) {
                // Keep player in seat during match! Do not turn them into a bot!
                updated[Number(seat) as PlayerId] = { ...p, connected: false };
              } else {
                updated[Number(seat) as PlayerId] = null;
              }
            }
          }
          const newConfig = { ...cur, players: updated };
          roomConfigRef.current = newConfig;
          setRoomConfig(newConfig);
          try {
            hostManagerRef.current?.broadcast({
              type: 'ROOM_STATE',
              roomConfig: newConfig,
            });
          } catch (e) {
            console.error('Failed to broadcast room state on disconnect:', e);
          }
        },
        onError: (err) => {
          setErrorMessage(err.message || 'Host connection error');
          setConnectionStatus('ERROR');
        },
      });

      hostManagerRef.current = hostManager;
    },
    [
      round,
      matchScore,
      handleBidAction,
      handleSelectTrumpAndMode,
      handleConfirmSeventhCard,
      handleCancelRoundFromSeventhCard,
      handleToggleSingleHand,
      handleDoubleAction,
      triggerRevealTrumpAndMode,
      handlePlayCard,
      triggerDeclareMarriage,
      handleNextRound,
    ]
  );

  // Join Room Handler
  const handleJoinRoom = useCallback(
    (code: string, name: string, preferredSeat: PlayerId) => {
      setConnectionStatus('CONNECTING');
      setErrorMessage(null);

      if (hostManagerRef.current) hostManagerRef.current.destroy();
      if (clientManagerRef.current) clientManagerRef.current.destroy();

      const cleanCode = code.trim().toUpperCase();

      const clientManager = startClientSession(cleanCode, {
        onConnected: (sendAction) => {
          setConnectionStatus('CONNECTED');
          setIsHost(false);
          setIsInRoom(true);
          setRoomCode(cleanCode);

          sendAction({
            type: 'JOIN_ROOM',
            name: name.trim() || 'Friend',
            requestedSeat: preferredSeat,
          });
        },
        onHostMessage: (msg: HostMessage) => {
          if (msg.type === 'ROOM_STATE') {
            roomConfigRef.current = msg.roomConfig;
            setRoomConfig(msg.roomConfig);
            if (msg.assignedSeat !== undefined) {
              updateMySeatId(msg.assignedSeat);
            }
          } else if (msg.type === 'MATCH_STARTED' || msg.type === 'GAME_SYNC') {
            roomConfigRef.current = msg.roomConfig;
            setRoomConfig(msg.roomConfig);
            setRound(msg.round);
            setMatchScore(msg.matchScore);

            // Re-verify my seat from roomConfig players
            const myPeerId = clientManagerRef.current?.peer?.id;
            if (myPeerId && msg.roomConfig?.players) {
              for (const [seatStr, player] of Object.entries(msg.roomConfig.players)) {
                if (player && player.id === myPeerId) {
                  updateMySeatId(Number(seatStr) as PlayerId);
                  break;
                }
              }
            }

            if (msg.roomConfig.isMatchStarted) {
              setCurrentScreen('GAME');
              setIsMultiplayerOpen(false);
            }
          } else if (msg.type === 'ERROR_MSG') {
            setErrorMessage(msg.message);
            setConnectionStatus('ERROR');
          }
        },
        onDisconnected: () => {
          const wasStarted = !!roomConfigRef.current?.isMatchStarted;
          roomConfigRef.current = null;
          setIsInRoom(false);
          if (wasStarted) {
            setConnectionStatus('ERROR');
            setErrorMessage('Disconnected from Host room. Open 4-Player Room to rejoin.');
          } else {
            setConnectionStatus('IDLE');
            setRoomConfig(null);
            updateMySeatId(0);
          }
        },
        onError: (err: any) => {
          setErrorMessage(err?.message || 'Unable to connect to room. Please check room code and connection.');
          setConnectionStatus('ERROR');
        },
      });

      clientManagerRef.current = clientManager;
    },
    []
  );

  // Claim open seat in Lobby
  const handleClaimSeat = useCallback(
    (seatId: PlayerId) => {
      if (isHost || !clientManagerRef.current) return;
      clientManagerRef.current.sendAction({
        type: 'CLAIM_SEAT',
        seatId,
        name: playerName,
      });
    },
    [isHost, playerName]
  );

  // Leave Room Handler
  const handleLeaveRoom = useCallback(() => {
    if (hostManagerRef.current) {
      hostManagerRef.current.destroy();
      hostManagerRef.current = null;
    }
    if (clientManagerRef.current) {
      clientManagerRef.current.destroy();
      clientManagerRef.current = null;
    }
    roomConfigRef.current = null;
    setIsHost(true);
    setIsInRoom(false);
    setRoomCode(null);
    updateMySeatId(0);
    setRoomConfig(null);
    setConnectionStatus('IDLE');
    setErrorMessage(null);
  }, []);

  // Start 4-Player Multiplayer Match by Host
  const handleStartMultiplayerMatch = useCallback(() => {
    if (!isHost) return;

    sounds.playCardDeal();
    const fullDeck = shuffleDeck(createDeck());
    const { hands, remainingDeck } = dealFirstBatch(fullDeck, 0); // Host is Dealer 0
    const firstBidder = 1 as PlayerId;

    deckRemainingRef.current = remainingDeck;
    setDeckRemaining(remainingDeck);
    isTrickClearingRef.current = false;
    setIsTrickClearing(false);
    setLastCompletedTrick(null);

    const freshScore: MatchScore = {
      team0GamePoints: 0,
      team1GamePoints: 0,
      roundsPlayed: 0,
    };
    matchScoreRef.current = freshScore;
    setMatchScore(freshScore);

    const cfgPlayers = roomConfigRef.current?.players || roomConfig?.players;
    const firstBidderName = cfgPlayers?.[firstBidder]?.name || PLAYER_CONFIGS[firstBidder].name;

    const freshRound: RoundState = {
      dealerId: 0,
      currentTurn: firstBidder,
      hands,
      firstHandCards: hands[0],
      isSingleHand: false,
      singleHandPlayerId: null,
      trumpSuit: null,
      gameMode: null,
      trumpSelectionMode: 'STANDARD',
      indicatorCard: null,
      jokerRank: null,
      seventhCard: null,
      trumpRevealed: false,
      trumpRevealedBy: null,
      trumpRevealedInTrick: null,
      bidding: {
        currentBidderIndex: firstBidder,
        highestBid: 0,
        highestBidder: null,
        consecutivePasses: 0,
        passedPlayers: [],
        biddingHistory: [],
        minBid: 16,
        maxBid: 28,
      },
      finalBid: 0,
      biddingTeam: null,
      highestBidder: null,
      effectiveTarget: 0,
      doubling: {
        doubledBy: null,
        redoubledBy: null,
        multiplier: 1,
        status: 'PENDING',
      },
      marriage: null,
      tricks: [],
      currentTrick: {
        trickNumber: 1,
        leadPlayerId: firstBidder,
        cards: [],
        points: 0,
      },
      roundScore: {
        team0Points: 0,
        team1Points: 0,
        team0Pits: 0,
        team1Pits: 0,
        lastTrickWinnerTeam: null,
        lastTrickWinnerPlayer: null,
        lastTrickPoints: 0,
      },
      phase: 'BIDDING',
      logs: [`Match started by Host! Dealing first 4 cards. Bidding opened by ${firstBidderName}.`],
    };

    const cur = roomConfigRef.current || roomConfig;
    const startedConfig: RoomConfig = {
      ...(cur || {
        roomCode: roomCode || '',
        hostPeerId: '',
        isMatchStarted: true,
        players: { 0: null, 1: null, 2: null, 3: null },
      }),
      isMatchStarted: true,
    };

    roomConfigRef.current = startedConfig;
    setRoomConfig(startedConfig);
    setRound(freshRound);

    setCurrentScreen('GAME');
    setIsMultiplayerOpen(false);

    try {
      hostManagerRef.current?.broadcast({
        type: 'MATCH_STARTED',
        round: freshRound,
        matchScore,
        roomConfig: startedConfig,
      });
    } catch (e) {
      console.error('Failed to broadcast MATCH_STARTED:', e);
    }
  }, [isHost, roomConfig, roomCode, matchScore]);

  // Synchronize live gameplay to all connected clients on every Host state update
  useEffect(() => {
    if (isHost && isInRoom && roomConfig?.isMatchStarted && hostManagerRef.current) {
      try {
        hostManagerRef.current.broadcast({
          type: 'GAME_SYNC',
          round,
          matchScore,
          roomConfig,
        });
      } catch (e) {
        console.error('Failed to broadcast GAME_SYNC:', e);
      }
    }
  }, [round, matchScore, isHost, isInRoom, roomConfig]);

  if (currentScreen === 'HOME') {
    return (
      <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
        <HomeScreen
          playerName={playerName}
          onUpdatePlayerName={handleUpdatePlayerName}
          onStartSoloMatch={() => {
            handleResetMatch();
            setCurrentScreen('GAME');
          }}
          onOpenMultiplayer={() => setIsMultiplayerOpen(true)}
          onOpenRules={() => setIsRulesOpen(true)}
          isMuted={isMuted}
          onToggleMute={() => setIsMuted(sounds.toggleMute())}
        />

        {/* Rules Drawer */}
        <RulesDrawer isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

        {/* 4-Player Local Multiplayer Modal */}
        <MultiplayerModal
          isOpen={isMultiplayerOpen}
          onClose={() => setIsMultiplayerOpen(false)}
          isHost={isHost}
          isInRoom={isInRoom}
          roomCode={roomCode}
          mySeatId={mySeatId}
          roomConfig={roomConfig}
          defaultPlayerName={playerName}
          onHostRoom={handleHostRoom}
          onJoinRoom={handleJoinRoom}
          onClaimSeat={handleClaimSeat}
          onLeaveRoom={handleLeaveRoom}
          onStartMatch={handleStartMultiplayerMatch}
          connectionStatus={connectionStatus}
          errorMessage={errorMessage}
        />
      </div>
    );
  }

  const maxTrickCardsForView = round.isSingleHand ? 3 : 4;
  const effectiveIsTrickClearing =
    isTrickClearing ||
    (round.phase === 'TRICK_PLAY' && round.currentTrick.cards.length >= maxTrickCardsForView);

  return (
    <div className="flex flex-col h-screen w-screen bg-slate-950 text-slate-100 overflow-hidden font-sans select-none">
      {/* Global Scoreboard Header */}
      <Scoreboard
        round={round}
        matchScore={matchScore}
        isMuted={isMuted}
        isInRoom={isInRoom}
        roomCode={roomCode}
        myPlayerId={mySeatId}
        roomConfig={roomConfig}
        onToggleMute={() => setIsMuted(sounds.toggleMute())}
        onOpenRules={() => setIsRulesOpen(true)}
        onOpenHistory={() => setIsPitHistoryOpen(true)}
        onResetMatch={handleResetMatch}
        onOpenMultiplayer={() => setIsMultiplayerOpen(true)}
        onGoHome={() => setCurrentScreen('HOME')}
      />

      {/* Main Table Felt Arena */}
      <main className="flex-1 w-full flex flex-col items-center justify-center overflow-hidden p-1 sm:p-2">
        <TableView
          round={round}
          myPlayerId={mySeatId}
          playerName={playerName}
          roomConfig={roomConfig}
          lastCompletedTrick={lastCompletedTrick}
          isTrickClearing={effectiveIsTrickClearing}
          onPlayCard={(card) => handlePlayCard(card, false)}
          onRevealTrumpAndMode={() => triggerRevealTrumpAndMode(mySeatId)}
          onDeclareMarriage={() => triggerDeclareMarriage(mySeatId)}
          onSortHand={handleSortHand}
          onOpenLastPit={() => setIsLastPitModalOpen(true)}
          onSkipTrickDelay={handleSkipTrickDelay}
          onOpenMultiplayer={() => setIsMultiplayerOpen(true)}
          onOpenConcedeModal={() => setIsConcedeModalOpen(true)}
          onToggleSingleHand={handleToggleSingleHand}
        />
      </main>

      {/* Modals & Dialogs */}
      {/* 1. Bidding Modal (Opens only when it is Human's turn to call) */}
      <BiddingModal
        isOpen={round.phase === 'BIDDING' && round.bidding.currentBidderIndex === mySeatId}
        hand={round.hands[mySeatId]}
        currentBidder={round.bidding.currentBidderIndex}
        highestBid={round.bidding.highestBid}
        highestBidder={round.bidding.highestBidder}
        isHumanTurn={round.bidding.currentBidderIndex === mySeatId}
        myPlayerId={mySeatId}
        roomConfig={roomConfig}
        isForcedBid={
          round.bidding.passedPlayers.length === 3 &&
          !round.bidding.passedPlayers.includes(mySeatId) &&
          round.bidding.highestBid === 0
        }
        onBid={handleHumanBid}
        onPass={handleHumanPass}
      />

      {/* 2. Trump & Mode Selection Modal */}
      <TrumpSelectionModal
        isOpen={round.phase === 'CHOOSE_TRUMP_AND_MODE' && round.highestBidder === mySeatId}
        hand={round.hands[mySeatId]}
        highestBid={round.finalBid}
        onConfirm={handleSelectTrumpAndMode}
      />

      {/* 2b. 7th Card Inspect & Set Modal */}
      <SeventhCardModal
        isOpen={round.phase === 'PICK_SEVENTH_CARD' && round.highestBidder === mySeatId}
        firstHandCards={round.hands[mySeatId].slice(0, 4)}
        secondBatchCards={round.secondBatchCards || []}
        highestBid={round.finalBid}
        onConfirm={handleConfirmSeventhCard}
        onCancelRound={handleCancelRoundFromSeventhCard}
      />

      {/* 2c. Single Hand 8-Card Declaration Modal (All players see their 8 cards & decide) */}
      <SingleHandModal
        isOpen={round.phase === 'ASK_SINGLE_HAND'}
        myPlayerId={mySeatId}
        hand={round.hands[mySeatId] || []}
        hasVoted={round.singleHandVotes ? round.singleHandVotes[mySeatId] !== undefined : false}
        votesCount={Object.keys(round.singleHandVotes || {}).length}
        onDeclare={(declare) => handleDeclareSingleHand(mySeatId, declare)}
      />

      {/* 2d. 7th Card Zero Points Remaining Modal */}
      <SeventhCardZeroPointsModal
        isOpen={round.phase === 'SEVENTH_CARD_ZERO_POINTS' && round.highestBidder === mySeatId}
        trumpCard={round.seventhCard}
        other7Cards={
          round.hands[round.highestBidder ?? 0]?.filter((c) => {
            return c.id !== round.seventhCard?.id;
          }) || []
        }
        gameMode={round.gameMode}
        highestBid={round.finalBid}
        onContinue={handleContinueFromZeroPoints}
        onCancelRound={handleCancelRoundFromSeventhCard}
      />

      {/* Non-bidder notice when trump setter has 0 points in remaining 7 cards */}
      {round.phase === 'SEVENTH_CARD_ZERO_POINTS' && round.highestBidder !== mySeatId && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-slate-900/95 border-2 border-amber-500/60 text-amber-200 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-pulse">
          <span>⚠️ Trump setter has 0 points in remaining 7 cards and is deciding to play or cancel the round...</span>
        </div>
      )}

      {/* 2d. Concede / End Round Early Modal (Target Impossible) */}
      <ConcedeModal
        isOpen={isConcedeModalOpen}
        round={round}
        onConfirmConcede={handleConcedeRound}
        onClose={() => setIsConcedeModalOpen(false)}
      />

      {/* 3. Double / Redouble Modal */}
      <DoubleModal
        isOpen={
          round.phase === 'DOUBLING' &&
          ((round.doubling.multiplier === 1 && getPlayerTeam(mySeatId) !== round.biddingTeam) ||
            (round.doubling.multiplier === 2 && getPlayerTeam(mySeatId) === round.biddingTeam))
        }
        multiplier={round.doubling.multiplier}
        biddingTeam={round.biddingTeam ?? 0}
        effectiveTarget={round.effectiveTarget}
        highestBidder={round.highestBidder ?? 0}
        canDouble={round.doubling.multiplier === 1 && getPlayerTeam(mySeatId) !== round.biddingTeam}
        canRedouble={round.doubling.multiplier === 2 && getPlayerTeam(mySeatId) === round.biddingTeam}
        onDouble={() => handleDoubleAction(2)}
        onRedouble={() => handleDoubleAction(4)}
        onContinue={() => handleDoubleAction(round.doubling.multiplier)}
      />

      {/* 4. Trump & Mode Reveal Banner */}
      {revealBannerState && (
        <ModeRevealBanner
          isOpen={revealBannerState.isOpen}
          trumpSuit={revealBannerState.trumpSuit}
          gameMode={revealBannerState.gameMode}
          trumpSelectionMode={revealBannerState.trumpSelectionMode}
          indicatorCard={revealBannerState.indicatorCard}
          jokerRank={revealBannerState.jokerRank}
          seventhCard={revealBannerState.seventhCard}
          revealedBy={revealBannerState.revealedBy}
          roomConfig={roomConfig}
          onDismiss={() => setRevealBannerState(null)}
        />
      )}

      {/* 5. Marriage Announcement Banner */}
      {marriageBannerState && (
        <MarriageBanner
          isOpen={marriageBannerState.isOpen}
          trumpSuit={marriageBannerState.trumpSuit}
          declaredBy={marriageBannerState.declaredBy}
          declarerTeam={marriageBannerState.declarerTeam}
          biddingTeam={marriageBannerState.biddingTeam}
          oldTarget={marriageBannerState.oldTarget}
          newTarget={marriageBannerState.newTarget}
          roomConfig={roomConfig}
          onDismiss={() => setMarriageBannerState(null)}
        />
      )}

      {/* 6. Round End Modal */}
      <RoundEndModal
        isOpen={isRoundEndOpen}
        round={round}
        myPlayerId={mySeatId}
        roomConfig={roomConfig}
        onNextRound={handleNextRound}
      />

      {/* 7. Game Over Modal */}
      <GameOverModal
        isOpen={isGameOverOpen}
        winningTeam={winningTeam}
        matchScore={matchScore}
        myPlayerId={mySeatId}
        roomConfig={roomConfig}
        onPlayAgain={handleResetMatch}
      />

      {/* 8. Rules Drawer */}
      <RulesDrawer isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />

      {/* 9. Pit History Modal */}
      <PitHistoryModal
        isOpen={isPitHistoryOpen}
        tricks={round.tricks}
        onClose={() => setIsPitHistoryOpen(false)}
      />

      {/* 10. View Last Pit Modal */}
      <LastPitModal
        isOpen={isLastPitModalOpen}
        trick={lastCompletedTrick}
        onClose={() => setIsLastPitModalOpen(false)}
      />

      {/* 11. 4-Player Local Multiplayer Modal */}
      <MultiplayerModal
        isOpen={isMultiplayerOpen}
        onClose={() => setIsMultiplayerOpen(false)}
        isHost={isHost}
        isInRoom={isInRoom}
        roomCode={roomCode}
        mySeatId={mySeatId}
        roomConfig={roomConfig}
        defaultPlayerName={playerName}
        onHostRoom={handleHostRoom}
        onJoinRoom={handleJoinRoom}
        onClaimSeat={handleClaimSeat}
        onLeaveRoom={handleLeaveRoom}
        onStartMatch={handleStartMultiplayerMatch}
        connectionStatus={connectionStatus}
        errorMessage={errorMessage}
      />
    </div>
  );
}
export default App;
