import React, { useState, useEffect } from 'react';
import { Card, PlayerId } from '../types/game';
import { Zap, Users, Clock, ShieldAlert } from 'lucide-react';

interface SingleHandModalProps {
  isOpen: boolean;
  myPlayerId: PlayerId;
  hand: Card[];
  hasVoted: boolean;
  votesCount?: number;
  onDeclare: (declare: boolean) => void;
}

export const SingleHandModal: React.FC<SingleHandModalProps> = ({
  isOpen,
  hasVoted,
  votesCount = 0,
  onDeclare,
}) => {
  const [timeLeft, setTimeLeft] = useState(12);

  useEffect(() => {
    if (!isOpen || hasVoted) return;
    setTimeLeft(12);
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          onDeclare(false); // auto pass when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, hasVoted, onDeclare]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-md bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-5 shadow-2xl flex flex-col gap-3 text-slate-100 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/40 flex items-center justify-center font-bold">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h2 className="text-lg font-black font-serif text-white leading-tight">
                Play Single Hand?
              </h2>
              <span className="text-[11px] text-slate-400">
                You now hold all 8 cards
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950 border border-slate-700 text-xs text-amber-300 font-mono font-bold">
            <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>{timeLeft}s</span>
          </div>
        </div>

        {/* Short Rules */}
        <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs flex flex-col gap-1.5 text-slate-300">
          <div className="flex items-center gap-2 text-slate-200 font-bold">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Solo 8-Trick Challenge</span>
          </div>
          <p className="text-[11px] text-slate-400 pl-5 leading-normal">
            Your partner sits out this round. Win all 8 tricks alone for <strong className="text-emerald-400 font-bold">+3 pts</strong>. If you miss even 1 trick, you lose with <strong className="text-rose-400 font-bold">-3 pts</strong>.
          </p>
        </div>

        {/* Decision Buttons */}
        {hasVoted ? (
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center flex flex-col items-center gap-1.5">
            <span className="text-xs font-bold text-amber-300">
              Waiting for other players to decide ({votesCount}/4)...
            </span>
            <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => onDeclare(true)}
              className="w-full py-3 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap className="w-4 h-4 fill-current" />
              <span>Yes, Play Single Hand (+3 / -3)</span>
            </button>

            <button
              type="button"
              onClick={() => onDeclare(false)}
              className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5 text-slate-400" />
              <span>Pass (Play Normal with Partner)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
