import React from 'react';
import { GameMode, MatchScore, PlayerId, RoundState, Suit, TeamId } from '../types/game';
import { RoomConfig } from '../types/multiplayer';
import { getPlayerDisplayName, getPlayerTeam } from '../logic/rules';
import { SUIT_DISPLAY } from './TrumpSelectionModal';
import {
  Trophy,
  Volume2,
  VolumeX,
  BookOpen,
  RotateCcw,
  Sparkles,
  Shield,
  Flame,
  Swords,
  Eye,
  RefreshCcw,
  ArrowUpRight,
  History,
  Users,
  Home,
  Crown,
} from 'lucide-react';

interface ScoreboardProps {
  round: RoundState;
  matchScore: MatchScore;
  isMuted: boolean;
  isInRoom?: boolean;
  roomCode?: string | null;
  myPlayerId?: PlayerId;
  roomConfig?: RoomConfig | null;
  onToggleMute: () => void;
  onOpenRules: () => void;
  onOpenHistory: () => void;
  onResetMatch: () => void;
  onOpenMultiplayer?: () => void;
  onGoHome?: () => void;
}

export const Scoreboard: React.FC<ScoreboardProps> = ({
  round,
  matchScore,
  isMuted,
  isInRoom = false,
  roomCode = null,
  myPlayerId = 0,
  roomConfig = null,
  onToggleMute,
  onOpenRules,
  onOpenHistory,
  onResetMatch,
  onOpenMultiplayer,
  onGoHome,
}) => {
  const bidderName =
    round.highestBidder !== null
      ? getPlayerDisplayName(round.highestBidder, undefined, roomConfig?.players)
      : null;
  const trumpInfo = round.trumpSuit ? SUIT_DISPLAY[round.trumpSuit] : null;
  const myTeam = getPlayerTeam(myPlayerId);
  const p0Name = getPlayerDisplayName(0, undefined, roomConfig?.players).split(' ')[0];
  const p2Name = getPlayerDisplayName(2, undefined, roomConfig?.players).split(' ')[0];
  const p1Name = getPlayerDisplayName(1, undefined, roomConfig?.players).split(' ')[0];
  const p3Name = getPlayerDisplayName(3, undefined, roomConfig?.players).split(' ')[0];

  return (
    <header className="w-full bg-slate-900/95 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-4 py-2 sm:py-2.5 flex flex-wrap items-center justify-between gap-3 z-20">
      {/* Brand & Team Scores */}
      <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt="29 Reverse"
            className="w-9 h-9 rounded-xl shadow-md shadow-amber-500/20 object-cover border border-amber-400/40"
          />
          <div>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white flex items-center gap-1.5 font-serif leading-none">
              Twenty-Nine
              <span className="text-[9px] uppercase font-sans font-bold px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-400/30">
                Forward &amp; Reverse
              </span>
            </h1>
            <div className="text-[10px] text-slate-400 mt-0.5">
              Target: +6 Game Points to Win (-6 Loses)
            </div>
          </div>
        </div>

        {/* Live Team Score & Pit Counter */}
        <div className="flex items-center gap-2 bg-slate-950/90 px-3 py-1.5 rounded-xl border border-slate-800 shadow-inner">
          {/* Team 0 (Blue) */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">
                {myTeam === 0 ? `Your Team (${p0Name} & ${p2Name})` : `Team 1 (${p0Name} & ${p2Name})`}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={`text-base font-black leading-none ${
                  matchScore.team0GamePoints >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
                title="Match Game Points"
              >
                {matchScore.team0GamePoints > 0 ? `+${matchScore.team0GamePoints}` : matchScore.team0GamePoints}
              </span>
              <span className="text-[11px] font-bold text-sky-200">
                {round.roundScore.team0Points} pts
              </span>
              <span className="text-[9px] px-1 bg-sky-500/20 text-sky-300 rounded font-semibold">
                {round.roundScore.team0Pits} pits
              </span>
            </div>
          </div>

          <div className="text-slate-600 font-bold px-1 text-xs">VS</div>

          {/* Team 1 (Red) */}
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">
                {myTeam === 1 ? `Your Team (${p1Name} & ${p3Name})` : `Team 2 (${p1Name} & ${p3Name})`}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5 mt-0.5">
              <span
                className={`text-base font-black leading-none ${
                  matchScore.team1GamePoints >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
                title="Match Game Points"
              >
                {matchScore.team1GamePoints > 0 ? `+${matchScore.team1GamePoints}` : matchScore.team1GamePoints}
              </span>
              <span className="text-[11px] font-bold text-rose-200">
                {round.roundScore.team1Points} pts
              </span>
              <span className="text-[9px] px-1 bg-rose-500/20 text-rose-300 rounded font-semibold">
                {round.roundScore.team1Pits} pits
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Round HUD: Trick X/8, Target, Trump & Active Mode Status */}
      <div className="flex items-center flex-wrap gap-2">
        {/* Trick & Target pill */}
        <div className="flex items-center gap-2 bg-slate-950/90 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs shadow-inner">
          <div>
            <span className="text-[9px] text-slate-400 block uppercase font-bold leading-none">Pit</span>
            <span className="font-bold text-slate-200 text-xs">
              {Math.min(8, round.tricks.length + 1)} / 8
            </span>
          </div>

          <div className="h-5 w-px bg-slate-800" />

          <div>
            <span className="text-[9px] text-slate-400 block uppercase font-bold leading-none">Target</span>
            <span className="font-black text-amber-300 text-xs">
              {round.effectiveTarget > 0 ? `${round.effectiveTarget} pts` : '--'}
            </span>
          </div>

          {bidderName && (
            <>
              <div className="h-5 w-px bg-slate-800" />
              <div>
                <span className="text-[9px] text-slate-400 block uppercase font-bold leading-none">Bidder</span>
                <span className="font-bold text-slate-300 text-xs truncate max-w-[90px] block">
                  {bidderName.split(' ')[0]}
                </span>
              </div>
            </>
          )}

          {round.doubling.multiplier > 1 && (
            <>
              <div className="h-5 w-px bg-slate-800" />
              <div className="flex items-center gap-1 font-bold text-rose-400 text-xs animate-pulse">
                {round.doubling.multiplier === 2 ? (
                  <>
                    <Swords className="w-3 h-3" /> 2X
                  </>
                ) : (
                  <>
                    <Flame className="w-3 h-3" /> 4X
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Trump & Mode Badge (Clean & visible when revealed) */}
        {round.trumpRevealed && trumpInfo && round.gameMode ? (
          <div className="flex items-center gap-1.5 bg-slate-950/90 px-2.5 py-1.5 rounded-xl border border-slate-800 text-xs shadow-inner animate-in fade-in">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1">
                <span className={`text-base ${trumpInfo.color} leading-none`}>{trumpInfo.symbol}</span>
                <span className="font-bold text-slate-200 text-xs">{trumpInfo.name}</span>
              </div>

              <div className="h-4 w-px bg-slate-700" />

              <div
                className={`flex items-center gap-1 font-bold px-1.5 py-0.5 rounded text-[11px] ${
                  round.jokerRank
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                    : round.gameMode === 'REVERSE'
                    ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/40'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                }`}
              >
                {round.jokerRank ? (
                  <>
                    <Crown className="w-2.5 h-2.5 text-amber-400" /> Joker: {round.jokerRank}
                  </>
                ) : round.gameMode === 'REVERSE' ? (
                  <>
                    <RefreshCcw className="w-2.5 h-2.5" /> 2 (Reverse)
                  </>
                ) : (
                  <>
                    <ArrowUpRight className="w-2.5 h-2.5" /> 3 (Forward)
                  </>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Action buttons */}
        <div className="flex items-center gap-1">
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              title="Return to Home Screen"
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer flex items-center gap-1 text-xs font-bold px-2"
            >
              <Home className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Home</span>
            </button>
          )}
          {onOpenMultiplayer && (
            <button
              type="button"
              onClick={onOpenMultiplayer}
              title={isInRoom ? `Connected to Room: ${roomCode}` : 'Create or Join 4-Player Room'}
              className={`p-1.5 rounded-lg transition cursor-pointer flex items-center gap-1.5 text-xs font-bold px-2.5 ${
                isInRoom
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shadow-sm'
                  : 'bg-gradient-to-r from-sky-600 to-blue-600 hover:from-sky-500 hover:to-blue-500 text-white shadow'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>{isInRoom ? `Room: ${roomCode}` : '4-Player Room'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenHistory}
            title="Pit / Trick History"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-amber-400 transition cursor-pointer flex items-center gap-1 text-xs font-bold px-2"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Pits ({round.tricks.length})</span>
          </button>
          <button
            type="button"
            onClick={onOpenRules}
            title="Rules & Hierarchy Cheat Sheet"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={onResetMatch}
            title="Restart Match"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-rose-400 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </header>
  );
};
