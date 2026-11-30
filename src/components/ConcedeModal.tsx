import React from 'react';
import { RoundState } from '../types/game';
import { Flag, X } from 'lucide-react';

interface ConcedeModalProps {
  isOpen: boolean;
  round: RoundState;
  onConfirmConcede: () => void;
  onClose: () => void;
}

export const ConcedeModal: React.FC<ConcedeModalProps> = ({
  isOpen,
  round,
  onConfirmConcede,
  onClose,
}) => {
  if (!isOpen) return null;

  const biddingTeam = round.biddingTeam ?? 0;
  const opponentPoints =
    biddingTeam === 0 ? round.roundScore.team1Points : round.roundScore.team0Points;
  const maxPossibleBiddingPoints = Math.max(0, 28 - opponentPoints);
  const target = round.effectiveTarget;
  const multiplier = round.doubling.multiplier;
  const delta = -1 * multiplier;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border-2 border-rose-500/50 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold shrink-0">
              <Flag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black font-serif text-white">
                Target Impossible — Concede Round
              </h2>
              <p className="text-xs text-rose-300">
                End Round Early &amp; Apply Penalty
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col gap-2 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Bidder Team:</span>
            <span className="font-bold text-amber-300">
              {biddingTeam === 0 ? 'Team 1 (South & North)' : 'Team 2 (East & West)'}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Target:</span>
            <span className="font-bold text-white">{target} Points</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Opponents Scored:</span>
            <span className="font-bold text-rose-400">{opponentPoints} Points</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Max Possible for Bidder:</span>
            <span className="font-bold text-amber-400">{maxPossibleBiddingPoints} Points</span>
          </div>
          <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
            <span className="text-slate-300 font-bold">Penalty (Game Points):</span>
            <span className="font-black text-rose-400 text-sm">
              {biddingTeam === 0 ? 'Team 1' : 'Team 2'}: {delta} Points
            </span>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 leading-relaxed">
          Opponents have taken too many points, making the target mathematically impossible. You can concede now to apply the <strong>{delta} pts penalty</strong> and move to the next round.
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="py-3 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            Keep Playing
          </button>

          <button
            type="button"
            onClick={onConfirmConcede}
            className="py-3 px-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white text-xs font-black shadow-lg transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border border-red-400/40"
          >
            <Flag className="w-3.5 h-3.5" />
            <span>Concede Round</span>
          </button>
        </div>
      </div>
    </div>
  );
};
