import React from 'react';
import { Trick } from '../types/game';
import { PLAYER_CONFIGS, getPlayerTeam } from '../logic/rules';
import { CardView } from './CardView';
import { Trophy, X, History } from 'lucide-react';

interface PitHistoryModalProps {
  isOpen: boolean;
  tricks: Trick[];
  onClose: () => void;
}

export const PitHistoryModal: React.FC<PitHistoryModalProps> = ({
  isOpen,
  tricks,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[85vh] overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-black font-serif text-white">Pit (Trick) History</h2>
              <p className="text-xs text-slate-400">
                Detailed record of all pits won in this round ({tricks.length} completed)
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

        {/* Trick list */}
        <div className="flex-1 overflow-y-auto flex flex-col gap-3 pr-1">
          {tricks.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">
              No pits completed yet in this round.
            </div>
          ) : (
            tricks.map((trick) => {
              const winner = trick.winnerPlayerId !== undefined ? PLAYER_CONFIGS[trick.winnerPlayerId] : null;
              const winnerTeam = trick.winnerPlayerId !== undefined ? getPlayerTeam(trick.winnerPlayerId) : null;

              return (
                <div
                  key={trick.trickNumber}
                  className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 font-black text-xs flex items-center justify-center">
                        #{trick.trickNumber}
                      </span>
                      <span className="font-bold text-xs text-white">
                        Pit {trick.trickNumber}
                      </span>
                    </div>

                    {winner && (
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold border flex items-center gap-1 ${
                            winnerTeam === 0
                              ? 'bg-sky-500/20 text-sky-300 border-sky-400/40'
                              : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                          }`}
                        >
                          <Trophy className="w-3 h-3" />
                          Won by {winner.name} ({winnerTeam === 0 ? 'Team 1' : 'Team 2'})
                        </span>
                        <span className="text-xs font-black text-amber-300 bg-slate-900 px-2 py-0.5 rounded-lg border border-slate-800">
                          +{trick.points} pts
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Cards played in this trick */}
                  <div className="flex items-center gap-2 pt-1 overflow-x-auto justify-start sm:justify-center">
                    {trick.cards.map((play) => {
                      const player = PLAYER_CONFIGS[play.playerId];
                      const isWinnerCard = play.playerId === trick.winnerPlayerId;

                      return (
                        <div
                          key={play.playerId}
                          className={`flex flex-col items-center p-1.5 rounded-xl border transition-all ${
                            isWinnerCard
                              ? 'bg-amber-500/10 border-amber-400/60 ring-2 ring-amber-400/40'
                              : 'bg-slate-900/60 border-slate-800'
                          }`}
                        >
                          <span className="text-[9px] font-bold text-slate-300 mb-1">
                            {player.name}
                          </span>
                          <CardView card={play.card} size="xs" showPoints={true} />
                          {isWinnerCard && (
                            <span className="mt-1 text-[8px] font-black text-amber-400 uppercase tracking-wider">
                              WINNER
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
