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
  Zap,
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
  onToggleSingleHand?: (isSingleHand: boolean) => void;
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
  onToggleSingleHand,
}) => {
  // Rotate seats around myPlayerId so the current user is ALWAYS at the bottom ("You")
  const bottomPlayer = myPlayerId;
  const topPlayer = ((myPlayerId + 2) % 4) as PlayerId;
  const leftPlayer = ((myPlayerId + 3) % 4) as PlayerId;
  const rightPlayer = ((myPlayerId + 1) % 4) as PlayerId;

  const isSingleHand = !!round.isSingleHand;
  const singleHandPlayer = round.singleHandPlayerId ?? round.highestBidder;
  const singleHandTeammate =
    singleHandPlayer !== null && singleHandPlayer !== undefined
      ? (((singleHandPlayer + 2) % 4) as PlayerId)
      : null;
  const isMySittingOut = isSingleHand && bottomPlayer === singleHandTeammate;

  const myHand = round.hands[bottomPlayer];
  const ledSuit =
    round.currentTrick.cards.length > 0 ? round.currentTrick.cards[0].card.suit : null;
  const isMyTurn =
    !isMySittingOut &&
    round.currentTurn === bottomPlayer &&
    round.phase === 'TRICK_PLAY' &&
    !isTrickClearing;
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
  const liveWinnerName =
    liveStatus.winningPlayerId !== null
      ? getPlayerDisplayName(liveStatus.winningPlayerId, playerName, roomConfig?.players)
      : null;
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
          isSittingOut={isSingleHand && topPlayer === singleHandTeammate}
          biddingStatus={{
            isCurrentBidder: round.bidding.currentBidderIndex === topPlayer,
            hasPassed: round.bidding.passedPlayers.includes(topPlayer),
            highestBid: round.bidding.highestBidder === topPlayer ? round.bidding.highestBid : undefined,
            isHighestBidder: round.bidding.highestBidder === topPlayer,
          }}
        />
        {/* Top Hand (Face Down) */}
        <div className={`flex -space-x-6 sm:-space-x-8 py-0.5 ${isSingleHand && topPlayer === singleHandTeammate ? 'opacity-30 pointer-events-none' : ''}`}>
          {round.hands[topPlayer].map((c, idx) => (
            <CardView key={c.id || idx} isFaceDown={true} size="xs" />
          ))}
        </div>
      </div>

      {/* MIDDLE ROW: Left Seat, Center Arena, Right Seat */}
      <div className="relative z-10 w-full flex-1 flex items-center justify-between px-1 sm:px-4 md:px-6 my-auto">
        {/* LEFT: Opponent Seat */}
        <div className="w-14 sm:w-22 md:w-26 shrink-0 flex flex-col items-center gap-1">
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
            compactOnMobile={true}
            isSittingOut={isSingleHand && leftPlayer === singleHandTeammate}
            biddingStatus={{
              isCurrentBidder: round.bidding.currentBidderIndex === leftPlayer,
              hasPassed: round.bidding.passedPlayers.includes(leftPlayer),
              highestBid: round.bidding.highestBidder === leftPlayer ? round.bidding.highestBid : undefined,
              isHighestBidder: round.bidding.highestBidder === leftPlayer,
            }}
          />
          <div className={`flex flex-col -space-y-11 sm:-space-y-13 py-0.5 ${isSingleHand && leftPlayer === singleHandTeammate ? 'opacity-30 pointer-events-none' : ''}`}>
            {round.hands[leftPlayer].map((c, idx) => (
              <CardView key={c.id || idx} isFaceDown={true} size="xs" />
            ))}
          </div>
        </div>

        {/* CENTER TRICK / PIT ARENA */}
        <div className="relative flex-1 min-w-[210px] max-w-[340px] sm:max-w-[460px] md:max-w-[560px] h-60 sm:h-74 md:h-84 rounded-3xl bg-emerald-950/40 border-2 border-emerald-400/20 backdrop-blur-xs flex items-center justify-center shadow-inner my-auto overflow-hidden shrink-0 mx-1 sm:mx-3">
          {/* Bidding Phase: Sleek, compact High Call Indicator */}
          {round.phase === 'BIDDING' ? (
            <div className="flex flex-col items-center justify-center p-2 text-center animate-in fade-in">
              {round.bidding.highestBid > 0 && round.bidding.highestBidder !== null ? (
                <div className="px-3.5 py-1.5 rounded-2xl bg-slate-950/90 border border-amber-400/60 shadow-2xl flex flex-col items-center gap-0.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                    🏆 High Call
                  </span>
                  <span className="text-xl sm:text-2xl font-black font-serif text-white">
                    {round.bidding.highestBid} Points
                  </span>
                  <span className="text-[11px] font-bold text-slate-300">
                    {getPlayerDisplayName(round.bidding.highestBidder, playerName, roomConfig?.players)}
                  </span>
                </div>
              ) : (
                <div className="px-3.5 py-1.5 rounded-2xl bg-slate-950/80 border border-amber-500/30 text-center shadow">
                  <span className="text-xs font-bold text-amber-300">🎯 Opening Call</span>
                  <span className="text-sm font-black text-white block">Min 16 Points</span>
                </div>
              )}
            </div>
          ) : (round.phase === 'CHOOSE_TRUMP_AND_MODE' || round.phase === 'PICK_SEVENTH_CARD') ? (
            <div className="flex flex-col items-center justify-center p-3 text-center animate-in fade-in">
              <div className="px-4 py-2.5 rounded-2xl bg-slate-950/90 border border-amber-400/50 shadow-2xl flex flex-col items-center gap-1">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300">
                  🤫 Secret Trump Phase
                </span>
                <span className="text-sm font-black text-white">
                  {round.highestBidder !== null
                    ? `${getPlayerDisplayName(round.highestBidder, playerName, roomConfig?.players)} is setting Trump...`
                    : 'Setting Trump...'}
                </span>
              </div>
            </div>
          ) : (
            <>
              {/* Status Banner when all 4 cards played (Trick clearing pause) - Centered in Arena */}
              {isTrickClearing && liveWinnerName ? (
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 px-3.5 py-1.5 rounded-2xl bg-slate-950/95 border-2 border-amber-400 text-amber-300 font-black text-xs shadow-2xl flex items-center gap-2 animate-in zoom-in-95">
                  <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="text-white whitespace-nowrap">
                    <strong className={liveWinnerTeam === 0 ? 'text-sky-300' : 'text-rose-300'}>
                      {liveWinnerName.split(' ')[0]}
                    </strong>{' '}
                    won Pit #{round.currentTrick.trickNumber} (+{liveStatus.points} pts)!
                  </span>
                  <button
                    type="button"
                    onClick={onSkipTrickDelay}
                    title="Skip wait"
                    className="ml-1 px-2 py-0.5 bg-amber-400 hover:bg-amber-300 text-slate-950 rounded text-[10px] uppercase font-black flex items-center gap-0.5 cursor-pointer shadow"
                  >
                    Next <FastForward className="w-2.5 h-2.5" />
                  </button>
                </div>
              ) : liveWinnerName ? (
                /* Live Pit Leader Banner - Positioned neatly inside arena at bottom */
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full bg-slate-950/90 border border-amber-400/60 shadow-md flex items-center gap-1.5 animate-in fade-in whitespace-nowrap">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                  <span className="text-[10px] font-bold text-slate-300">
                    Winning: <strong className={liveWinnerTeam === 0 ? 'text-sky-300' : 'text-rose-300'}>
                      {liveWinnerName.split(' ')[0]}
                    </strong>{' '}
                    ({liveStatus.winningCard?.rank}
                    {liveStatus.winningCard && SUIT_DISPLAY[liveStatus.winningCard.suit].symbol})
                  </span>
                </div>
              ) : null}

              {/* Cards on table for current pit (Rotated relative to bottomPlayer - PROMINENT & LARGE) */}
              {/* Top Card (Played by Top Player) */}
              {trickCardsByPlayer.has(topPlayer) && (
                <div className="absolute top-1 sm:top-2 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center z-10">
                  <span className="text-center text-[8.5px] sm:text-xs text-white font-bold leading-none mb-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700/80 shadow">
                    {getPlayerDisplayName(topPlayer, playerName, roomConfig?.players)}
                  </span>
                  <CardView
                    card={trickCardsByPlayer.get(topPlayer)!}
                    size="lg"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === topPlayer}
                  />
                </div>
              )}

              {/* Bottom Card (Played by You - Bottom Player) */}
              {trickCardsByPlayer.has(bottomPlayer) && (
                <div className="absolute bottom-1 sm:bottom-2 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center z-10">
                  <CardView
                    card={trickCardsByPlayer.get(bottomPlayer)!}
                    size="lg"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === bottomPlayer}
                  />
                  <span className="text-center text-[8.5px] sm:text-xs text-white font-bold leading-none mt-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700/80 shadow">
                    {getPlayerDisplayName(bottomPlayer, playerName, roomConfig?.players)}
                  </span>
                </div>
              )}

              {/* Left Card (Played by Left Player) */}
              {trickCardsByPlayer.has(leftPlayer) && (
                <div className="absolute left-1 sm:left-3 md:left-5 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center z-10">
                  <CardView
                    card={trickCardsByPlayer.get(leftPlayer)!}
                    size="lg"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === leftPlayer}
                  />
                  <span className="text-center text-[8.5px] sm:text-xs text-white font-bold leading-none mt-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700/80 shadow">
                    {getPlayerDisplayName(leftPlayer, playerName, roomConfig?.players)}
                  </span>
                </div>
              )}

              {/* Right Card (Played by Right Player) */}
              {trickCardsByPlayer.has(rightPlayer) && (
                <div className="absolute right-1 sm:right-3 md:right-5 transition-all duration-300 animate-in fade-in zoom-in flex flex-col items-center z-10">
                  <CardView
                    card={trickCardsByPlayer.get(rightPlayer)!}
                    size="lg"
                    activeMode={effectiveMode}
                    showPowerRank={trumpRevealed}
                    isWinning={liveStatus.winningPlayerId === rightPlayer}
                  />
                  <span className="text-center text-[8.5px] sm:text-xs text-white font-bold leading-none mt-0.5 px-1.5 py-0.5 rounded-full bg-slate-950/90 border border-slate-700/80 shadow">
                    {getPlayerDisplayName(rightPlayer, playerName, roomConfig?.players)}
                  </span>
                </div>
              )}
            </>
          )}

        </div>

        {/* RIGHT: Opponent Seat */}
        <div className="w-14 sm:w-22 md:w-26 shrink-0 flex flex-col items-center gap-1">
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
            compactOnMobile={true}
            isSittingOut={isSingleHand && rightPlayer === singleHandTeammate}
            biddingStatus={{
              isCurrentBidder: round.bidding.currentBidderIndex === rightPlayer,
              hasPassed: round.bidding.passedPlayers.includes(rightPlayer),
              highestBid: round.bidding.highestBidder === rightPlayer ? round.bidding.highestBid : undefined,
              isHighestBidder: round.bidding.highestBidder === rightPlayer,
            }}
          />
          <div className={`flex flex-col -space-y-11 sm:-space-y-13 py-0.5 ${isSingleHand && rightPlayer === singleHandTeammate ? 'opacity-30 pointer-events-none' : ''}`}>
            {round.hands[rightPlayer].map((c, idx) => (
              <CardView key={c.id || idx} isFaceDown={true} size="xs" />
            ))}
          </div>
        </div>
      </div>

      {/* Single Hand Active Banner Across Table */}
      {isSingleHand && (
        <div className="absolute top-2.5 sm:top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-[10px] sm:text-xs font-black shadow-lg flex items-center gap-1.5 animate-in fade-in">
          <Zap className="w-3.5 h-3.5 fill-current text-amber-400 animate-pulse" />
          <span>Single Hand Challenge: {round.highestBidder !== null ? getPlayerDisplayName(round.highestBidder, playerName, roomConfig?.players) : 'Bidder'} must win all 8 tricks (+3 / -3 pts)</span>
        </div>
      )}

      {/* BOTTOM: You (Bottom Player) */}
      <div className="relative z-10 w-full flex flex-col items-center gap-1 mt-auto shrink-0 pb-1">
        {/* Impossible Target Notice Banner */}
        {isTargetImpossible && onOpenConcedeModal && (
          <div className="flex items-center justify-between gap-2 px-3 py-1 rounded-xl bg-rose-950/85 border border-rose-500/60 text-rose-200 text-xs shadow-md animate-in fade-in max-w-sm">
            <span className="truncate text-[11px]">
              ⚠️ Target impossible! Opponents scored {opponentPoints} pts.
            </span>
            <button
              type="button"
              onClick={onOpenConcedeModal}
              className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] shrink-0 cursor-pointer shadow"
            >
              Concede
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
              <span>Concede (Target Impossible)</span>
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

          {/* Pre-Round Single Hand Activation Button for Bidder */}
          {round.phase === 'TRICK_PLAY' &&
            round.currentTrick.trickNumber === 1 &&
            round.currentTrick.cards.length === 0 &&
            round.highestBidder === bottomPlayer &&
            onToggleSingleHand && (
              !isSingleHand ? (
                <button
                  type="button"
                  onClick={() => onToggleSingleHand(true)}
                  className="py-1 px-3 rounded-lg bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-500 hover:from-amber-400 hover:to-yellow-300 text-slate-950 font-black text-xs shadow-xl border border-yellow-200 animate-pulse flex items-center gap-1 cursor-pointer transition active:scale-95"
                  title="Challenge Single Hand: Teammate sits out; win all 8 tricks alone (+3 pts / -3 pts)"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>⚡ Single Hand (+3 / -3)</span>
                </button>
              ) : (
                <div className="flex items-center gap-1 bg-amber-500/20 border border-amber-400/60 rounded-lg px-2.5 py-1 text-xs text-amber-300 font-bold shadow">
                  <Zap className="w-3.5 h-3.5 fill-current text-amber-400" />
                  <span>Single Hand Active (+3/-3)</span>
                  <button
                    type="button"
                    onClick={() => onToggleSingleHand(false)}
                    className="ml-1.5 px-1.5 py-0.2 bg-slate-900 hover:bg-slate-800 rounded text-[10px] text-slate-300 font-semibold border border-slate-700 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              )
            )}
        </div>

        {/* Sitting Out Banner for Teammate */}
        {isMySittingOut && (
          <div className="px-3.5 py-1.5 rounded-2xl bg-purple-950/90 border border-purple-500/60 text-purple-200 text-xs font-bold shadow-lg flex items-center gap-2 mb-1 animate-in fade-in">
            <span className="text-base">💤</span>
            <span>Sitting out: Partner is playing Single Hand (8-trick solo challenge).</span>
          </div>
        )}

        {/* Mandatory Trump Notice */}
        {isMyTurn && isMandatoryTrump && trumpSuit && myHand.some((c) => c.suit === trumpSuit) && (
          <div className="px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-black animate-pulse shadow-md mb-0.5">
            🎺 Trump Revealed: Must play Trump card this turn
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
          } ${isMySittingOut ? 'opacity-40 grayscale pointer-events-none select-none' : ''} transition-all duration-200 py-1 px-2 sm:px-4 max-w-full justify-center items-center overflow-visible`}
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
          isSittingOut={isMySittingOut}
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
  compactOnMobile?: boolean;
  isSittingOut?: boolean;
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
  compactOnMobile = false,
  isSittingOut = false,
}) => {
  const info = PLAYER_CONFIGS[playerId];
  const displayName = playerName || info.name;
  const isBidder = bidderId === playerId;

  return (
    <div
      className={`
        px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-full flex ${
          compactOnMobile ? 'flex-col sm:flex-row' : 'flex-row'
        } items-center gap-0.5 sm:gap-1.5 transition-all shadow-md shrink-0 ${
          compactOnMobile ? 'max-w-[68px] sm:max-w-none text-center' : ''
        }
        ${
          isSittingOut
            ? 'opacity-60 bg-slate-950/70 border border-purple-900/40'
            : biddingPhase && biddingStatus?.isCurrentBidder
            ? 'ring-2 ring-amber-400 bg-slate-900 shadow-[0_0_15px_rgba(251,191,36,0.6)] scale-105 animate-pulse'
            : isCurrentTurn
            ? 'ring-2 ring-amber-400 bg-slate-900 shadow-[0_0_12px_rgba(251,191,36,0.5)] scale-102'
            : 'bg-slate-950/85 border border-slate-800'
        }
      `}
    >
      <div className="flex items-center gap-1">
        <div
          className={`w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full flex items-center justify-center text-[8px] sm:text-[9px] font-bold ${
            relationship === 'YOU'
              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
              : relationship === 'TEAMMATE'
              ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
              : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
          }`}
        >
          {isHuman ? <User className="w-2 h-2 sm:w-2.5 sm:h-2.5" /> : <Bot className="w-2 h-2 sm:w-2.5 sm:h-2.5" />}
        </div>

        <span className={`text-[10px] sm:text-xs font-bold text-slate-100 ${compactOnMobile ? 'truncate max-w-[42px] sm:max-w-none' : ''}`}>
          {displayName}
        </span>

        {isDealer && (
          <span
            className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-amber-500 text-slate-950 text-[7px] sm:text-[8px] font-black flex items-center justify-center leading-none shrink-0"
            title="Dealer"
          >
            D
          </span>
        )}
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1 leading-none flex-wrap justify-center">
        {/* Role Badge: You / Teammate / Opponent */}
        {relationship === 'YOU' ? (
          <span className="px-1 sm:px-1.5 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[7px] sm:text-[8px] font-black">
            You
          </span>
        ) : relationship === 'TEAMMATE' ? (
          <span className="px-1 sm:px-1.5 py-0.2 rounded-full bg-sky-500/20 text-sky-300 border border-sky-400/30 text-[7px] sm:text-[8px] font-black">
            Team
          </span>
        ) : (
          <span className="px-1 sm:px-1.5 py-0.2 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30 text-[7px] sm:text-[8px] font-black">
            Opp
          </span>
        )}

        {/* Bidding status pills during bidding */}
        {biddingPhase && biddingStatus && (
          <>
            {biddingStatus.isCurrentBidder && (
              <span className="px-1 py-0.2 rounded-full bg-amber-400 text-slate-950 text-[6.5px] sm:text-[7px] font-black animate-bounce">
                CALL
              </span>
            )}
            {biddingStatus.isHighestBidder && (
              <span className="px-1 py-0.2 rounded-full bg-amber-400/25 text-amber-300 border border-amber-400/50 text-[6.5px] sm:text-[7px] font-black">
                {biddingStatus.highestBid}p
              </span>
            )}
            {biddingStatus.hasPassed && (
              <span className="px-1 py-0.2 rounded-full bg-slate-800 text-slate-400 text-[6.5px] sm:text-[7px] font-bold">
                Pass
              </span>
            )}
          </>
        )}

        {!biddingPhase && isBidder && (
          <span
            className="px-1 py-0.2 bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[6.5px] sm:text-[7px] font-black rounded"
            title="Highest Bidder"
          >
            BID
          </span>
        )}
      </div>
    </div>
  );
};

