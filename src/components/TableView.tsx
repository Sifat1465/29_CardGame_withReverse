import React from 'react';
import { Card, GameMode, PlayerId, RoundState, Suit, TeamId, Trick } from '../types/game';
import { RoomConfig } from '../types/multiplayer';
import {
  PLAYER_CONFIGS,
  getPlayerDisplayName,
  isLegalPlay,
  isMandatoryTrumpTurn,
  checkMarriageAvailable,
  getCurrentTrickStatus,
  getPlayerTeam,
  getPlayerRelationship,
  PlayerRelationship,
} from '../logic/rules';
import { CardView } from './CardView';
import { SUIT_DISPLAY } from './TrumpSelectionModal';
import {
  Eye,
  Crown,
  Sparkles,
  ArrowUpDown,
  User,
  Bot,
  Trophy,
  History,
  FastForward,
  Users,
  Flag,
} from 'lucide-react';

interface TableViewProps {
  round: RoundState;
  myPlayerId?: PlayerId;
  playerName?: string;
  roomConfig?: RoomConfig | null;
  lastCompletedTrick: Trick | null;
  isTrickClearing: boolean;
  onPlayCard: (card: Card) => void;
  onRevealTrumpAndMode: () => void;
  onDeclareMarriage: () => void;
  onSortHand: () => void;
  onOpenLastPit: () => void;
  onSkipTrickDelay: () => void;
  onOpenMultiplayer?: () => void;
  onOpenConcedeModal?: () => void;
}

export const TableView: React.FC<TableViewProps> = ({
  round,
  myPlayerId = 0,
  playerName = 'You',
  roomConfig = null,
  lastCompletedTrick,
  isTrickClearing,
  onPlayCard,
  onRevealTrumpAndMode,
  onDeclareMarriage,
  onSortHand,
  onOpenLastPit,
  onSkipTrickDelay,
  onOpenMultiplayer,
  onOpenConcedeModal,
}) => {
  // Rotate seats around myPlayerId so the current user is ALWAYS at the bottom ("You")
  const bottomPlayer = myPlayerId;
  const topPlayer = ((myPlayerId + 2) % 4) as PlayerId;
  const leftPlayer = ((myPlayerId + 3) % 4) as PlayerId;
  const rightPlayer = ((myPlayerId + 1) % 4) as PlayerId;

  const myHand = round.hands[bottomPlayer];
  const ledSuit =
    round.currentTrick.cards.length > 0 ? round.currentTrick.cards[0].card.suit : null;
  const isMyTurn = round.currentTurn === bottomPlayer && round.phase === 'TRICK_PLAY' && !isTrickClearing;
  const trumpRevealed = round.trumpRevealed;
  const trumpSuit = round.trumpSuit;
  const mode = round.gameMode || 'FORWARD';
  const effectiveMode = trumpRevealed ? mode : 'FORWARD';

  // Can player reveal trump? (Void of led suit, trump not yet revealed)
  const myHasLedSuit = ledSuit ? myHand.some((c) => c.suit === ledSuit) : true;
  const canMyRevealTrump = isMyTurn && !trumpRevealed && !myHasLedSuit;

  // Mandatory Trump check for bottom player (revealer on exact turn of reveal)
  const isMandatoryTrump = isMandatoryTrumpTurn(
    {
      trumpRevealed,
      trumpRevealedBy: round.trumpRevealedBy,
      trumpRevealedInTrick: round.trumpRevealedInTrick,
      currentTrick: round.currentTrick,
    },
    bottomPlayer
  );

  // Can player declare marriage?
  const canMyDeclareMarriage =
    trumpRevealed &&
    trumpSuit !== null &&
    !round.marriage?.declared &&
    checkMarriageAvailable(myHand, trumpSuit);

  // Mathematical impossibility check after Trump Reveal
  const opponentPoints =
    round.biddingTeam !== null
      ? round.biddingTeam === 0
        ? round.roundScore.team1Points
        : round.roundScore.team0Points
      : 0;
  const isTargetImpossible =
    round.trumpRevealed &&
    round.phase === 'TRICK_PLAY' &&
    round.biddingTeam !== null &&
    28 - opponentPoints < round.effectiveTarget;

  // Live status of current pit (who is currently winning it)
  const liveStatus = getCurrentTrickStatus(
    round.currentTrick,
    trumpSuit,
    trumpRevealed,
    mode,
    round.jokerRank
  );
  const liveWinnerInfo = liveStatus.winningPlayerId !== null ? PLAYER_CONFIGS[liveStatus.winningPlayerId] : null;
  const liveWinnerTeam = liveStatus.winningPlayerId !== null ? getPlayerTeam(liveStatus.winningPlayerId) : null;

  // Cards played in current trick mapped by player
  const trickCardsByPlayer = new Map<PlayerId, Card>();
  round.currentTrick.cards.forEach((p) => {
    trickCardsByPlayer.set(p.playerId, p.card);
  });

  return (
    <div className="relative flex-1 w-full max-w-7xl h-full flex flex-col items-center justify-between p-1 sm:p-2 overflow-hidden">
      {/* Felt Table Surface */}
      <div className="absolute inset-1 sm:inset-2 rounded-[32px] sm:rounded-[48px] bg-[radial-gradient(ellipse_at_center,_#064e3b_0%,_#022c22_60%,_#021914_100%)] border-6 sm:border-10 border-amber-950/70 shadow-[inset_0_0_60px_rgba(0,0,0,0.8),_0_15px_40px_rgba(0,0,0,0.9)] pointer-events-none" />

      {/* Table Inner Ring Felt Accent */}
      <div className="absolute inset-4 sm:inset-6 rounded-[26px] sm:rounded-[40px] border border-emerald-500/10 pointer-events-none" />

      {/* DEDICATED TRUMP SECTION (Top Right of Table) */}
      {(() => {
        const isJokerMode =
          round.trumpSelectionMode === 'FORWARD_JOKER' ||
          round.trumpSelectionMode === 'REVERSE_JOKER' ||
          round.trumpSelectionMode === 'JOKER';
        const isRevJoker =
          round.trumpSelectionMode === 'REVERSE_JOKER' ||
          (isJokerMode && round.gameMode === 'REVERSE');
        const isSeventhCard = round.trumpSelectionMode === 'SEVENTH_CARD';

        if (round.trumpSuit === null && !isJokerMode && !isSeventhCard) return null;

        return (
          <div className="absolute top-2.5 sm:top-4 right-2.5 sm:right-6 z-20 flex flex-col items-center animate-in fade-in">
            <div className="px-2 py-0.5 rounded-t-lg bg-slate-950/90 border border-b-0 border-amber-500/40 text-[9px] font-black uppercase tracking-wider text-amber-400">
              TRUMP
            </div>
            <div
              onClick={() => {
                if (canMyRevealTrump) onRevealTrumpAndMode();
              }}
              className={`p-1.5 rounded-xl bg-slate-950/90 border border-amber-500/40 shadow-2xl flex flex-col items-center gap-1 transition-all ${
                canMyRevealTrump
                  ? 'cursor-pointer hover:scale-105 ring-2 ring-amber-400 shadow-amber-400/30 animate-pulse'
                  : ''
              }`}
              title={
                canMyRevealTrump
                  ? 'Click to Ask / Reveal Trump'
                  : round.trumpRevealed
                  ? 'Trump Card (Revealed)'
                  : 'Trump Card (Face-Down / Hidden)'
              }
            >
              {round.trumpRevealed ? (
                isJokerMode ? (
                  <CardView
                    isJokerCard={true}
                    jokerSubtext={isRevJoker ? 'Rev' : 'Forward'}
                    size="sm"
                  />
                ) : isSeventhCard && round.seventhCard ? (
                  <CardView
                    card={round.seventhCard}
                    subtext={round.gameMode === 'REVERSE' ? 'Reverse' : 'Forward'}
                    size="sm"
                    activeMode={round.gameMode || 'FORWARD'}
                  />
                ) : (
                  <CardView
                    card={
                      round.indicatorCard || {
                        id: 'trump-card-display',
                        suit: round.trumpSuit || 'spades',
                        rank: round.gameMode === 'REVERSE' ? '2' : '3',
                        points: 0,
                      }
                    }
                    subtext={round.gameMode === 'REVERSE' ? 'Reverse' : 'Forward'}
                    size="sm"
                    activeMode={round.gameMode || 'FORWARD'}
                  />
                )
              ) : (
                <div className="relative">
                  <CardView isFaceDown={true} size="sm" />
                  {canMyRevealTrump && (
                    <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.2 bg-amber-500 text-slate-950 font-black text-[8px] rounded-full whitespace-nowrap shadow">
                      REVEAL
                    </span>
                  )}
                </div>
              )}

              {/* Mode Badge underneath trump card */}
              {round.trumpRevealed ? (
                <div className="mt-0.5">
                  {isJokerMode ? (
                    <span className="px-2 py-0.5 rounded-full bg-purple-500/25 text-purple-200 border border-purple-400/50 text-[10px] font-black tracking-tight whitespace-nowrap shadow flex items-center gap-1">
                      <span>🃏</span> {isRevJoker ? 'Rev Joker' : 'Forward Joker'}
                    </span>
                  ) : isSeventhCard ? (
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        round.gameMode === 'REVERSE'
                          ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-400/50'
                          : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                      } border text-[10px] font-black shadow whitespace-nowrap`}
                    >
                      7th ({round.gameMode === 'REVERSE' ? 'Reverse' : 'Forward'})
                    </span>
                  ) : round.gameMode === 'REVERSE' ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/50 text-xs font-black shadow whitespace-nowrap">
                      2 (Reverse)
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 text-xs font-black shadow whitespace-nowrap">
                      3 (Forward)
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </div>
        );
      })()}

      {/* TOP: Partner Seat */}
      <div className="relative z-10 flex flex-col items-center gap-1 mt-1 shrink-0">
        <PlayerBadge
          playerId={topPlayer}
          relationship="TEAMMATE"
          seatRole="North (Partner)"
          isCurrentTurn={round.currentTurn === topPlayer && !isTrickClearing}
          isDealer={round.dealerId === topPlayer}
          cardCount={round.hands[topPlayer].length}
          bidderId={round.highestBidder}
          roundScore={round.roundScore}
          playerName={getPlayerDisplayName(topPlayer, playerName, roomConfig?.players)}
          isHuman={!!roomConfig?.players[topPlayer]}
          biddingPhase={round.phase === 'BIDDING'}
          biddingStatus={{
            isCurrentBidder: round.bidding.currentBidderIndex === topPlayer,
            hasPassed: round.bidding.passedPlayers.includes(topPlayer),
            highestBid: round.bidding.highestBidder === topPlayer ? round.bidding.highestBid : undefined,
            isHighestBidder: round.bidding.highestBidder === topPlayer,
          }}
        />
        {/* Top Hand (Face Down) */}
        <div className="flex -space-x-6 sm:-space-x-8 py-0.5">
          {round.hands[topPlayer].map((c, idx) => (
            <CardView key={c.id || idx} isFaceDown={true} size="xs" />
          ))}
        </div>
      </div>

      {/* MIDDLE ROW: Left Seat, Center Arena, Right Seat */}
      <div className="relative z-10 w-full flex-1 flex items-center justify-between px-2 sm:px-6 my-auto">
        {/* LEFT: Opponent Seat */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <PlayerBadge
            playerId={leftPlayer}
            relationship="OPPONENT"
            seatRole="West (Opponent)"
            isCurrentTurn={round.currentTurn === leftPlayer && !isTrickClearing}
            isDealer={round.dealerId === leftPlayer}
            cardCount={round.hands[leftPlayer].length}
            bidderId={round.highestBidder}
            roundScore={round.roundScore}
            playerName={getPlayerDisplayName(leftPlayer, playerName, roomConfig?.players)}
            isHuman={!!roomConfig?.players[leftPlayer]}
            biddingPhase={round.phase === 'BIDDING'}
            biddingStatus={{
              isCurrentBidder: round.bidding.currentBidderIndex === leftPlayer,
              hasPassed: round.bidding.passedPlayers.includes(leftPlayer),
              highestBid: round.bidding.highestBidder === leftPlayer ? round.bidding.highestBid : undefined,
              isHighestBidder: round.bidding.highestBidder === leftPlayer,
            }}
          />
          <div className="flex flex-col -space-y-11 sm:-space-y-13 py-0.5">
            {round.hands[leftPlayer].map((c, idx) => (
              <CardView key={c.id || idx} isFaceDown={true} size="xs" />
            ))}
          </div>
        </div>

        {/* CENTER TRICK / PIT ARENA */}
        <div className="relative w-72 h-60 sm:w-96 sm:h-72 md:w-[460px] md:h-[340px] rounded-3xl bg-emerald-950/45 border-2 border-emerald-400/20 backdrop-blur-xs flex items-center justify-center shadow-inner my-auto overflow-hidden">
          {/* Bidding Phase: Live Calling Arena & Seating Map */}
          {round.phase === 'BIDDING' ? (
            <div className="absolute inset-2 flex flex-col items-center justify-between p-2.5 sm:p-3 text-center animate-in fade-in zoom-in-95 duration-200">
              {/* Header */}
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-black uppercase tracking-wider">
                  📢 Calling Phase (ডাক পর্ব)
                </span>
                <span className="text-[10px] text-slate-400 font-mono">16 - 28 Pts</span>
              </div>

              {/* Center Call Status */}
              <div className="my-auto flex flex-col items-center gap-1.5 w-full max-w-xs">
                {round.bidding.highestBid > 0 && round.bidding.highestBidder !== null ? (
                  (() => {
                    const highestBidderRel = getPlayerRelationship(round.bidding.highestBidder, myPlayerId);
                    const highestBidderName = getPlayerDisplayName(round.bidding.highestBidder, playerName, roomConfig?.players);

                    return (
                      <div
                        className={`w-full py-2 px-3 rounded-2xl border shadow-xl flex flex-col items-center gap-0.5 ${
                          highestBidderRel === 'YOU'
                            ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200 shadow-emerald-500/20'
                            : highestBidderRel === 'TEAMMATE'
                            ? 'bg-sky-950/90 border-sky-400 text-sky-200 shadow-sky-500/20'
                            : 'bg-rose-950/90 border-rose-400 text-rose-200 shadow-rose-500/20'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
                          <span>{highestBidderRel === 'OPPONENT' ? '⚠️' : '🏆'}</span>
                          <span>Current High Call</span>
                        </div>
                        <div className="text-xl sm:text-2xl font-black font-serif text-white">
                          {round.bidding.highestBid} Points
                        </div>
                        <div className="text-[11px] font-bold flex items-center gap-1">
                          {highestBidderRel === 'YOU' ? (
                            <span className="text-emerald-300">🤝 You hold the call</span>
                          ) : highestBidderRel === 'TEAMMATE' ? (
                            <span className="text-sky-300">🤝 Your Teammate ({highestBidderName})</span>
                          ) : (
                            <span className="text-rose-300">⚔️ Opponent ({highestBidderName})</span>
                          )}
                        </div>
                      </div>
                    );
                  })()
                ) : (
                  <div className="w-full py-2 px-3 rounded-2xl bg-slate-950/80 border border-amber-500/40 text-center shadow-lg">
                    <span className="text-xs font-bold text-amber-300 block">🎯 Opening Call</span>
                    <span className="text-lg font-black text-white">Minimum 16 Points</span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">First 4 cards dealt • Choose to Call or Pass</span>
                  </div>
                )}

                {/* 4-Seats Mini Bidding Status Grid */}
                <div className="grid grid-cols-2 gap-1.5 w-full text-[10px]">
                  {/* Top: Partner */}
                  <div className="px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-sky-300 font-bold truncate">🤝 Partner (N):</span>
                    <span className="font-mono text-slate-200 shrink-0">
                      {round.bidding.passedPlayers.includes(topPlayer)
                        ? '❌ Pass'
                        : round.bidding.highestBidder === topPlayer
                        ? `🏆 ${round.bidding.highestBid}`
                        : round.bidding.currentBidderIndex === topPlayer
                        ? '📢 Call...'
                        : 'Waiting'}
                    </span>
                  </div>

                  {/* Bottom: You */}
                  <div className="px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-emerald-300 font-bold truncate">🤝 You (S):</span>
                    <span className="font-mono text-slate-200 shrink-0">
                      {round.bidding.passedPlayers.includes(bottomPlayer)
                        ? '❌ Pass'
                        : round.bidding.highestBidder === bottomPlayer
                        ? `🏆 ${round.bidding.highestBid}`
                        : round.bidding.currentBidderIndex === bottomPlayer
                        ? '👉 Your Turn'
                        : 'Waiting'}
                    </span>
                  </div>

                  {/* Left: Opponent */}
                  <div className="px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-rose-300 font-bold truncate">⚔️ Opponent (W):</span>
                    <span className="font-mono text-slate-200 shrink-0">
                      {round.bidding.passedPlayers.includes(leftPlayer)
                        ? '❌ Pass'
                        : round.bidding.highestBidder === leftPlayer
                        ? `🏆 ${round.bidding.highestBid}`
                        : round.bidding.currentBidderIndex === leftPlayer
                        ? '📢 Call...'
                        : 'Waiting'}
                    </span>
                  </div>

                  {/* Right: Opponent */}
                  <div className="px-2 py-1 rounded-lg bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                    <span className="text-rose-300 font-bold truncate">⚔️ Opponent (E):</span>
                    <span className="font-mono text-slate-200 shrink-0">
                      {round.bidding.passedPlayers.includes(rightPlayer)
                        ? '❌ Pass'
                        : round.bidding.highestBidder === rightPlayer
                        ? `🏆 ${round.bidding.highestBid}`
                        : round.bidding.currentBidderIndex === rightPlayer
                        ? '📢 Call...'
                        : 'Waiting'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Turn Banner */}
              <div className="w-full">
                {round.bidding.currentBidderIndex === myPlayerId ? (
                  <div className="px-3 py-1 rounded-full bg-emerald-500 text-slate-950 font-black text-xs shadow animate-pulse flex items-center justify-center gap-1.5">
                    <span>👉 Your turn to Call or Pass!</span>
                  </div>
                ) : (
                  <div className="px-3 py-1 rounded-full bg-slate-900/90 border border-amber-400/50 text-slate-200 font-bold text-[11px] shadow flex items-center justify-center gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                    <span>
                      Waiting for{' '}
                      <strong
                        className={
                          getPlayerRelationship(round.bidding.currentBidderIndex, myPlayerId) === 'TEAMMATE'
                            ? 'text-sky-300'
                            : 'text-rose-300'
                        }
                      >
                        {getPlayerRelationship(round.bidding.currentBidderIndex, myPlayerId) === 'TEAMMATE'
                          ? '🤝 Teammate'
                          : '⚔️ Opponent'}{' '}
                        ({getPlayerDisplayName(round.bidding.currentBidderIndex, playerName, roomConfig?.players)})
                      </strong>{' '}
                      to call...
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Center logo */}
              <div className="absolute flex flex-col items-center justify-center opacity-15 pointer-events-none">
                <span className="text-3xl font-serif font-black text-amber-300">29</span>
                <span className="text-[9px] tracking-widest uppercase font-mono text-emerald-200">
                  PIT {round.currentTrick.trickNumber}/8
                </span>
              </div>

              {/* Status Banner when all 4 cards played (Trick clearing pause) */}
              {isTrickClearing && liveWinnerInfo ? (
                <div className="absolute -bottom-4.5 z-30 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black text-xs shadow-xl flex items-center gap-2 animate-bounce border border-yellow-200">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>
                    {liveWinnerInfo.name} won Pit #{round.currentTrick.trickNumber} (+{liveStatus.points} pts)!
                  </span>
                  <button
                    type="button"
                    onClick={onSkipTrickDelay}
                    title="Skip wait"
                    className="ml-1 px-1.5 py-0.2 bg-slate-950/20 hover:bg-slate-950/40 rounded text-[9px] uppercase font-bold flex items-center gap-0.5"
                  >
                    Next <FastForward className="w-2.5 h-2.5" />
                  </button>
                </div>
              ) : liveWinnerInfo ? (
                /* Live Pit Leader Banner */
                <div className="absolute -bottom-3.5 z-20 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/60 shadow-md flex items-center gap-1.5 animate-in fade-in">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  <span className="text-[10px] font-bold text-slate-300">
                    Winning Pit: <strong className={liveWinnerTeam === 0 ? 'text-sky-300' : 'text-rose-300'}>
                      {liveWinnerInfo.name.split(' ')[0]}
                    </strong>{' '}
                    ({liveStatus.winningCard?.rank}
                    {liveStatus.winningCard && SUIT_DISPLAY[liveStatus.winningCard.suit].symbol})
                  </span>
                </div>
              ) : null}

              {/* Cards on table for current pit (Rotated relative to bottomPlayer) */}
              {/* Top Card (Played by Top Player) */}
              {trickCardsByPlayer.has(topPlayer) && (
                <div className="absolute top-8 sm:top-7 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center">
                  <CardView
                    card={trickCardsByPlayer.get(topPlayer)!}
                    size="md"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === topPlayer}
                  />
                  <span className="text-center text-[9px] text-slate-300 font-bold leading-none mt-0.5">
                    {getPlayerDisplayName(topPlayer, playerName, roomConfig?.players)}
                  </span>
                </div>
              )}

              {/* Bottom Card (Played by You - Bottom Player) */}
              {trickCardsByPlayer.has(bottomPlayer) && (
                <div className="absolute bottom-2 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center">
                  <span className="text-center text-[9px] text-slate-300 font-bold leading-none mb-0.5">
                    {getPlayerDisplayName(bottomPlayer, playerName, roomConfig?.players)}
                  </span>
                  <CardView
                    card={trickCardsByPlayer.get(bottomPlayer)!}
                    size="md"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === bottomPlayer}
                  />
                </div>
              )}

              {/* Left Card (Played by Left Player) */}
              {trickCardsByPlayer.has(leftPlayer) && (
                <div className="absolute left-3 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center">
                  <CardView
                    card={trickCardsByPlayer.get(leftPlayer)!}
                    size="md"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === leftPlayer}
                  />
                  <span className="text-center text-[9px] text-slate-300 font-bold leading-none mt-0.5">
                    {getPlayerDisplayName(leftPlayer, playerName, roomConfig?.players)}
                  </span>
                </div>
              )}

              {/* Right Card (Played by Right Player) */}
              {trickCardsByPlayer.has(rightPlayer) && (
                <div className="absolute right-3 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center">
                  <CardView
                    card={trickCardsByPlayer.get(rightPlayer)!}
                    size="md"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === rightPlayer}
                  />
                  <span className="text-center text-[9px] text-slate-300 font-bold leading-none mt-0.5">
                    {getPlayerDisplayName(rightPlayer, playerName, roomConfig?.players)}
                  </span>
                </div>
              )}
            </>
          )}

        </div>

        {/* RIGHT: Opponent Seat */}
        <div className="flex flex-col items-center gap-1 shrink-0">
          <PlayerBadge
            playerId={rightPlayer}
            relationship="OPPONENT"
            seatRole="East (Opponent)"
            isCurrentTurn={round.currentTurn === rightPlayer && !isTrickClearing}
            isDealer={round.dealerId === rightPlayer}
            cardCount={round.hands[rightPlayer].length}
            bidderId={round.highestBidder}
            roundScore={round.roundScore}
            playerName={getPlayerDisplayName(rightPlayer, playerName, roomConfig?.players)}
            isHuman={!!roomConfig?.players[rightPlayer]}
            biddingPhase={round.phase === 'BIDDING'}
            biddingStatus={{
              isCurrentBidder: round.bidding.currentBidderIndex === rightPlayer,
              hasPassed: round.bidding.passedPlayers.includes(rightPlayer),
              highestBid: round.bidding.highestBidder === rightPlayer ? round.bidding.highestBid : undefined,
              isHighestBidder: round.bidding.highestBidder === rightPlayer,
            }}
          />
          <div className="flex flex-col -space-y-11 sm:-space-y-13 py-0.5">
            {round.hands[rightPlayer].map((c, idx) => (
              <CardView key={c.id || idx} isFaceDown={true} size="xs" />
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM: You (Bottom Player) */}
      <div className="relative z-10 w-full flex flex-col items-center gap-1 mt-auto shrink-0 pb-1">
        {/* Impossible Target Notice Banner */}
        {isTargetImpossible && onOpenConcedeModal && (
          <div className="flex items-center justify-between gap-2 px-3 py-1 rounded-xl bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs shadow-md animate-in fade-in max-w-sm">
            <span className="truncate text-[11px]">
              ⚠️ অপোনেন্ট {opponentPoints}p পেয়েছে, টার্গেট {round.effectiveTarget}p আর সম্ভব নয়!
            </span>
            <button
              type="button"
              onClick={onOpenConcedeModal}
              className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] shrink-0 cursor-pointer shadow"
            >
              সমাপ্ত করুন
            </button>
          </div>
        )}

        {/* Action Bar (Trump Reveal, Marriage, Sort, Last Pit Review, Multiplayer Room) */}
        <div className="flex items-center gap-2 flex-wrap justify-center">
          {isTargetImpossible && onOpenConcedeModal && (
            <button
              type="button"
              onClick={onOpenConcedeModal}
              title="Target is mathematically impossible. End round and give minus points to trump setter team."
              className="py-1 px-3 rounded-lg bg-gradient-to-r from-rose-600 via-red-600 to-rose-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs shadow-xl border border-rose-400 animate-pulse flex items-center gap-1.5 cursor-pointer transition active:scale-95"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>খেলা শেষ করুন (টার্গেট অসম্ভব)</span>
            </button>
          )}

          {canMyRevealTrump && (
            <button
              type="button"
              onClick={onRevealTrumpAndMode}
              className="py-1 px-3 rounded-lg bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs shadow-xl border border-amber-300 animate-bounce flex items-center gap-1 cursor-pointer outline-none focus:outline-none"
            >
              <Eye className="w-3.5 h-3.5" />
              Reveal Trump &amp; Mode!
            </button>
          )}

          {canMyDeclareMarriage && (
            <button
              type="button"
              onClick={onDeclareMarriage}
              className="py-1 px-3 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs shadow-lg border border-amber-300 animate-pulse flex items-center gap-1 cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5" />
              Declare Marriage (Pair)!
            </button>
          )}

          {/* Quick "View Last Pit" Button */}
          {lastCompletedTrick && (
            <button
              type="button"
              onClick={onOpenLastPit}
              className="py-1 px-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 text-xs font-bold border border-amber-500/40 flex items-center gap-1 transition cursor-pointer"
            >
              <Eye className="w-3 h-3 text-amber-400" />
              Last Pit #{lastCompletedTrick.trickNumber}
            </button>
          )}

          <button
            type="button"
            onClick={onSortHand}
            title="Sort Hand by Suit"
            className="py-1 px-2.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700 flex items-center gap-1 transition cursor-pointer"
          >
            <ArrowUpDown className="w-3 h-3" />
            Sort Hand
          </button>

          {onOpenMultiplayer && (
            <button
              type="button"
              onClick={onOpenMultiplayer}
              className="py-1 px-2.5 rounded-lg bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white text-xs font-bold shadow flex items-center gap-1 transition cursor-pointer"
            >
              <Users className="w-3 h-3" />
              <span>4-Player Room</span>
            </button>
          )}
        </div>

        {/* Mandatory Trump Notice */}
        {isMyTurn && isMandatoryTrump && trumpSuit && myHand.some((c) => c.suit === trumpSuit) && (
          <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black animate-pulse shadow-md mb-0.5">
            🎺 ট্রাম্প রিভিল করেছেন: ট্রাম্প কার্ড খেলা বাধ্যতামূলক (Mandatory Trump Play)
          </div>
        )}

        {/* Hand Cards (Face Up for mySeat) */}
        <div
          className={`flex ${
            myHand.length <= 4
              ? '-space-x-2 sm:space-x-1'
              : myHand.length <= 6
              ? '-space-x-4 sm:-space-x-3'
              : '-space-x-5 sm:-space-x-4 md:-space-x-3'
          } transition-all duration-200 py-1 px-2 sm:px-4 max-w-full justify-center items-center overflow-visible`}
        >
          {myHand.map((card) => {
            const playable =
              isMyTurn && isLegalPlay(card, myHand, ledSuit, trumpSuit, isMandatoryTrump);

            return (
              <div
                key={card.id}
                className="transition-transform duration-200 hover:-translate-y-3 sm:hover:-translate-y-4"
              >
                <CardView
                  card={card}
                  isPlayable={playable}
                  size="md"
                  activeMode={effectiveMode}
                  showPowerRank={trumpRevealed}
                  onClick={() => {
                    if (playable) onPlayCard(card);
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Bottom Player Badge */}
        <PlayerBadge
          playerId={bottomPlayer}
          relationship="YOU"
          seatRole="South (You)"
          isCurrentTurn={round.currentTurn === bottomPlayer && !isTrickClearing}
          isDealer={round.dealerId === bottomPlayer}
          cardCount={myHand.length}
          bidderId={round.highestBidder}
          isHuman={true}
          roundScore={round.roundScore}
          playerName={getPlayerDisplayName(bottomPlayer, playerName, roomConfig?.players)}
          biddingPhase={round.phase === 'BIDDING'}
          biddingStatus={{
            isCurrentBidder: round.bidding.currentBidderIndex === bottomPlayer,
            hasPassed: round.bidding.passedPlayers.includes(bottomPlayer),
            highestBid: round.bidding.highestBidder === bottomPlayer ? round.bidding.highestBid : undefined,
            isHighestBidder: round.bidding.highestBidder === bottomPlayer,
          }}
        />
      </div>

      {/* Bottom Live Pit Ticker */}
      <div className="relative z-10 px-3 py-0.5 rounded-full bg-slate-950/85 border border-slate-800 text-[10px] text-slate-300 flex items-center gap-2 max-w-2xl text-center shadow-md shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
        <span className="truncate">
          {round.logs.length > 0
            ? round.logs[round.logs.length - 1]
            : 'Welcome to 29 Card Game with Forward/Reverse Mode!'}
        </span>
      </div>
    </div>
  );
};

interface PlayerBadgeProps {
  playerId: PlayerId;
  relationship: PlayerRelationship;
  seatRole?: string;
  isCurrentTurn: boolean;
  isDealer: boolean;
  cardCount: number;
  bidderId: PlayerId | null;
  isHuman?: boolean;
  playerName?: string;
  roundScore?: RoundState['roundScore'];
  biddingPhase?: boolean;
  biddingStatus?: {
    isCurrentBidder: boolean;
    hasPassed: boolean;
    highestBid?: number;
    isHighestBidder: boolean;
  };
}

const PlayerBadge: React.FC<PlayerBadgeProps> = ({
  playerId,
  relationship,
  seatRole,
  isCurrentTurn,
  isDealer,
  bidderId,
  isHuman = false,
  playerName,
  biddingPhase = false,
  biddingStatus,
}) => {
  const info = PLAYER_CONFIGS[playerId];
  const displayName = playerName || info.name;
  const isBidder = bidderId === playerId;

  return (
    <div
      className={`
        px-2.5 py-1 rounded-full flex items-center gap-1.5 transition-all shadow-md shrink-0
        ${
          biddingPhase && biddingStatus?.isCurrentBidder
            ? 'ring-2 ring-amber-400 bg-slate-900 shadow-[0_0_15px_rgba(251,191,36,0.6)] scale-105 animate-pulse'
            : isCurrentTurn
            ? 'ring-2 ring-amber-400 bg-slate-900 shadow-[0_0_12px_rgba(251,191,36,0.5)] scale-102'
            : 'bg-slate-950/85 border border-slate-800'
        }
      `}
    >
      <div
        className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold ${
          relationship === 'YOU'
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
            : relationship === 'TEAMMATE'
            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
            : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
        }`}
      >
        {isHuman ? <User className="w-2.5 h-2.5" /> : <Bot className="w-2.5 h-2.5" />}
      </div>

      <div className="flex items-center gap-1 leading-none">
        <span className="text-xs font-bold text-slate-100">{displayName}</span>

        {/* Role Badge: You / Teammate / Opponent */}
        {relationship === 'YOU' ? (
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[8px] font-black">
            You
          </span>
        ) : relationship === 'TEAMMATE' ? (
          <span className="px-1.5 py-0.2 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[8px] font-black">
            Teammate
          </span>
        ) : (
          <span className="px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30 text-[8px] font-black">
            Opponent
          </span>
        )}

        {isDealer && (
          <span
            className="w-3.5 h-3.5 rounded-full bg-amber-500 text-slate-950 text-[8px] font-black flex items-center justify-center leading-none"
            title="Dealer"
          >
            D
          </span>
        )}

        {/* Bidding status pills during bidding */}
        {biddingPhase && biddingStatus && (
          <>
            {biddingStatus.isCurrentBidder && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[7px] font-black animate-bounce">
                CALLING
              </span>
            )}
            {biddingStatus.isHighestBidder && (
              <span className="px-1.5 py-0.2 rounded-full bg-amber-400/25 text-amber-300 border border-amber-400/50 text-[7px] font-black">
                {biddingStatus.highestBid}p
              </span>
            )}
            {biddingStatus.hasPassed && (
              <span className="px-1 py-0.2 rounded-full bg-slate-800 text-slate-400 text-[7px] font-bold">
                Pass
              </span>
            )}
          </>
        )}

        {!biddingPhase && isBidder && (
          <span
            className="px-1 py-0.2 bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[7px] font-black rounded"
            title="Highest Bidder"
          >
            BID
          </span>
        )}
      </div>
    </div>
  );
};

