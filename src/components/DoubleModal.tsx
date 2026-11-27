import React from 'react';
import { PlayerId, TeamId } from '../types/game';
import { PLAYER_CONFIGS } from '../logic/rules';
import { Swords, Flame, X } from 'lucide-react';

interface DoubleModalProps {
  isOpen: boolean;
  multiplier: 1 | 2 | 4;
  biddingTeam: TeamId;
  effectiveTarget: number;
  highestBidder: PlayerId;
  canDouble: boolean;
  canRedouble: boolean;
  onDouble: () => void;
  onRedouble: () => void;
  onContinue: () => void;
}

export const DoubleModal: React.FC<DoubleModalProps> = ({
  isOpen,
  multiplier,
  biddingTeam,
  effectiveTarget,
  highestBidder,
  canDouble,
  canRedouble,
  onDouble,
  onRedouble,
  onContinue,
}) => {
  if (!isOpen) return null;

  const bidderInfo = PLAYER_CONFIGS[highestBidder];

  return (
    <div className="fixed inset-0 z-40 bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-950 border-2 border-amber-500/50 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-slate-100 animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center text-rose-400">
              <Swords className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-serif text-slate-100">
                {multiplier === 1 ? 'Challenge: Double Bid?' : 'Challenge: Redouble Bid?'}
              </h2>
              <p className="text-xs text-slate-400">Optional High-Stakes Multiplier</p>
            </div>
          </div>
        </div>

        {/* Info card */}
        <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 flex flex-col gap-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Bidding Team:</span>
            <span className="font-bold text-amber-300">
              {bidderInfo.name} ({biddingTeam === 0 ? 'Team Blue' : 'Team Red'})
            </span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Current Target:</span>
            <span className="font-bold text-white">{effectiveTarget} Points</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-slate-400">Current Stakes:</span>
            <span className="font-bold text-rose-400">
              {multiplier === 1 ? 'Normal (±1 Game Point)' : 'Doubled (±2 Game Points)'}
            </span>
          </div>
        </div>

        <div className="text-xs text-slate-300 leading-relaxed bg-slate-800/40 p-3 rounded-xl border border-slate-700/50">
          {canDouble && (
            <p>
              As opponents of the bidding team, you can <strong>Double</strong> the bid. If the
              bidding team fails, they lose <strong>2 Game Points</strong> (or win 2 if successful).
            </p>
          )}
          {canRedouble && (
            <p>
              The bid has been Doubled! As the bidding team, you can <strong>Redouble</strong> to
              raise the stakes to <strong>±4 Game Points</strong>!
            </p>
          )}
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onContinue}
            className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-sm rounded-xl border border-slate-600 transition cursor-pointer"
          >
            Continue Without {multiplier === 1 ? 'Double' : 'Redouble'}
          </button>

          {canDouble && (
            <button
              type="button"
              onClick={onDouble}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 text-white font-black text-sm rounded-xl shadow-lg transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Swords className="w-4 h-4" />
              Double (x2)
            </button>
          )}

          {canRedouble && (
            <button
              type="button"
              onClick={onRedouble}
              className="flex-1 py-3 px-4 bg-gradient-to-r from-red-600 to-purple-600 hover:from-red-500 hover:to-purple-500 text-white font-black text-sm rounded-xl shadow-lg transition active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              Redouble (x4)!
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
