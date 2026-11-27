import React from 'react';
import { PlayerId, RoundState, TeamId } from '../types/game';
import { PLAYER_CONFIGS } from '../logic/rules';
import { Award, ArrowRight, CheckCircle2, XCircle, Swords, Flame } from 'lucide-react';

interface RoundEndModalProps {
  isOpen: boolean;
  round: RoundState;
  onNextRound: () => void;
}

export const RoundEndModal: React.FC<RoundEndModalProps> = ({
  isOpen,
  round,
  onNextRound,
}) => {
  if (!isOpen) return null;

  const bidder = round.highestBidder !== null ? PLAYER_CONFIGS[round.highestBidder] : null;
  const isBidderTeam0 = round.biddingTeam === 0;
  const bidderPoints = isBidderTeam0 ? round.roundScore.team0Points : round.roundScore.team1Points;
  const target = round.effectiveTarget;
  const targetMet = bidderPoints >= target;
  const multiplier = round.doubling.multiplier;
  const delta = (targetMet ? 1 : -1) * multiplier;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-slate-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold ${
                targetMet
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-400/30'
              }`}
            >
              {targetMet ? <CheckCircle2 className="w-6 h-6" /> : <XCircle className="w-6 h-6" />}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Round Finished
              </span>
              <h2 className="text-xl font-black font-serif text-white">
                {targetMet ? 'Target Achieved!' : 'Target Failed (Set)!'}
              </h2>
            </div>
          </div>

          {multiplier > 1 && (
            <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-400/30 text-xs font-black flex items-center gap-1">
              {multiplier === 2 ? <Swords className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
              {multiplier}X STAKES
            </span>
          )}
        </div>

        {/* Score comparison card */}
        <div className="grid grid-cols-2 gap-3">
          {/* Team 1 */}
          <div
            className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center ${
              round.biddingTeam === 0
                ? 'bg-sky-950/40 border-sky-500/40'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">
              Team 1 (You &amp; North)
            </span>
            <span className="text-3xl font-black text-white mt-1">
              {round.roundScore.team0Points}
              <span className="text-xs font-normal text-slate-400"> / 28 pts</span>
            </span>
            {round.biddingTeam === 0 && (
              <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                Bidder (Target: {target})
              </span>
            )}
          </div>

          {/* Team 2 */}
          <div
            className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center ${
              round.biddingTeam === 1
                ? 'bg-rose-950/40 border-rose-500/40'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">
              Team 2 (East &amp; West)
            </span>
            <span className="text-3xl font-black text-white mt-1">
              {round.roundScore.team1Points}
              <span className="text-xs font-normal text-slate-400"> / 28 pts</span>
            </span>
            {round.biddingTeam === 1 && (
              <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                Bidder (Target: {target})
              </span>
            )}
          </div>
        </div>

        {/* Outcome details */}
        <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs flex flex-col gap-1.5">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Bidding Team:</span>
            <span className="font-bold text-amber-300">
              {bidder?.name} ({round.biddingTeam === 0 ? 'Team 1' : 'Team 2'})
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Mode Played:</span>
            <span className="font-bold text-purple-300">
              {round.gameMode === 'REVERSE' ? '⚡ Reverse Mode (Indicator 2)' : '✨ Forward Mode (Indicator 3)'}
            </span>
          </div>
          <div className="flex justify-between items-center pt-1 border-t border-slate-800">
            <span className="text-slate-300 font-bold">Game Points Delta:</span>
            <span
              className={`text-sm font-black ${
                (round.biddingTeam === 0 && targetMet) || (round.biddingTeam === 1 && !targetMet)
                  ? 'text-emerald-400'
                  : 'text-rose-400'
              }`}
            >
              {round.biddingTeam === 0
                ? targetMet
                  ? `+${delta} for Team 1`
                  : `${delta} for Team 1`
                : targetMet
                ? `+${delta} for Team 2`
                : `${delta} for Team 2`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onNextRound}
          className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-lg transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Deal Next Round</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
