import React from 'react';
import { Trick } from '../types/game';
import { PLAYER_CONFIGS, getPlayerTeam } from '../logic/rules';
import { CardView } from './CardView';
import { Trophy, X, Eye } from 'lucide-react';

interface LastPitModalProps {
  isOpen: boolean;
  trick: Trick | null;
  onClose: () => void;
}

export const LastPitModal: React.FC<LastPitModalProps> = ({
  isOpen,
  trick,
  onClose,
}) => {
  if (!isOpen || !trick) return null;

  const winner = trick.winnerPlayerId !== undefined ? PLAYER_CONFIGS[trick.winnerPlayerId] : null;
  const winnerTeam = trick.winnerPlayerId !== undefined ? getPlayerTeam(trick.winnerPlayerId) : null;
  const leadPlayer = PLAYER_CONFIGS[trick.leadPlayerId];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Eye className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black font-serif text-white">
                Last Pit (Pit #{trick.trickNumber})
              </h2>
              <p className="text-xs text-slate-400">
                Led by <span className="text-slate-200 font-semibold">{leadPlayer.name}</span>
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Winner Highlight Banner */}
        {winner && (
          <div
            className={`p-3 rounded-2xl border flex items-center justify-between ${
              winnerTeam === 0
                ? 'bg-sky-950/60 border-sky-500/40 text-sky-200'
                : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2">
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                  winnerTeam === 0 ? 'bg-sky-500/20 text-sky-400' : 'bg-rose-500/20 text-rose-400'
                }`}
              >
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">
                  Pit Winner
                </span>
                <span className="text-sm font-black">
                  {winner.name} ({winnerTeam === 0 ? 'Team 1' : 'Team 2'})
                </span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] font-bold uppercase tracking-wider block opacity-75">
                Points Won
              </span>
              <span className="text-base font-black text-amber-300">
                +{trick.points} pts
              </span>
            </div>
          </div>
        )}

        {/* 4 Cards Played in this Pit */}
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Cards Played in Sequence:
          </span>
          <div className="grid grid-cols-4 gap-2 sm:gap-3 py-1">
            {trick.cards.map((play, index) => {
              const player = PLAYER_CONFIGS[play.playerId];
              const isWinner = play.playerId === trick.winnerPlayerId;

              return (
                <div
                  key={play.playerId}
                  className={`flex flex-col items-center p-2 rounded-2xl border transition-all ${
                    isWinner
                      ? 'bg-amber-500/15 border-amber-400 ring-2 ring-amber-400/40 shadow-lg'
                      : 'bg-slate-950/80 border-slate-800'
                  }`}
                >
                  <span className="text-[10px] font-bold text-slate-300 mb-1 truncate max-w-full text-center">
                    {player.name.split(' ')[0]}
                  </span>
                  <CardView card={play.card} size="sm" showPoints={true} />
                  {isWinner ? (
                    <span className="mt-1.5 px-1.5 py-0.5 bg-amber-400 text-slate-950 text-[8px] font-black rounded uppercase tracking-wider">
                      WON PIT
                    </span>
                  ) : (
                    <span className="mt-1.5 text-[8px] text-slate-500 font-mono">
                      #{index + 1} play
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-sm rounded-xl border border-slate-700 transition cursor-pointer mt-1"
        >
          Close Review
        </button>
      </div>
    </div>
  );
};
