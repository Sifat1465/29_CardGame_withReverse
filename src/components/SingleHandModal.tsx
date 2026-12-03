import React, { useState, useEffect, useRef } from 'react';
import { Card, PlayerId } from '../types/game';
import { sortHand } from '../logic/deck';
import { CardView } from './CardView';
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
  hand,
  hasVoted,
  votesCount = 0,
  onDeclare,
}) => {
  const [timeLeft, setTimeLeft] = useState(20);
  const onDeclareRef = useRef(onDeclare);
  onDeclareRef.current = onDeclare;

  useEffect(() => {
    if (!isOpen || hasVoted) return;
    setTimeLeft(20);
    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen, hasVoted]);

  useEffect(() => {
    if (isOpen && !hasVoted && timeLeft === 0) {
      onDeclareRef.current(false);
    }
  }, [isOpen, hasVoted, timeLeft]);

  if (!isOpen) return null;

  const sortedCards = sortHand(hand, 'FORWARD');
  const totalPoints = hand.reduce((sum, c) => sum + c.points, 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-2.5 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-500/60 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3 text-slate-100 max-h-[94vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/40 flex items-center justify-center font-bold shrink-0">
              <Zap className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black font-serif text-white leading-tight">
                Play Single Hand?
              </h2>
              <span className="text-[11px] text-slate-400">
                Inspect all 8 cards before deciding
              </span>
            </div>
          </div>
          {!hasVoted && (
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950 border border-slate-700 text-xs text-amber-300 font-mono font-bold shrink-0">
              <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
              <span>{timeLeft}s</span>
            </div>
          )}
        </div>

        {/* Full 8-Card Hand Preview (Sharp, Unblurred, Sorted by Suit) */}
        <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-950 border border-amber-500/30 shadow-inner">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Your 8 Cards:
            </span>
            <span className="text-[11px] font-mono font-bold text-emerald-400">
              Total: {totalPoints} pts
            </span>
          </div>
          <div className="grid grid-cols-4 gap-2 justify-items-center py-1">
            {sortedCards.map((card) => (
              <CardView
                key={card.id}
                card={card}
                size="sm"
                showPoints={true}
              />
            ))}
          </div>
        </div>

        {/* Short Rules */}
        <div className="p-2.5 sm:p-3 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs flex flex-col gap-1 text-slate-300">
          <div className="flex items-center gap-2 text-slate-200 font-bold">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Solo 8-Trick Forward Challenge (+3 / -3)</span>
          </div>
          <p className="text-[11px] text-slate-400 pl-5 leading-snug">
            Played in <strong className="text-sky-300">Forward Mode</strong> (J &gt; 9 &gt; A &gt; 10...). Your partner sits out. Win all 8 tricks for <strong className="text-emerald-400">+3 pts</strong>, or lose <strong className="text-rose-400">-3 pts</strong> if opponents take even 1 trick.
          </p>
        </div>

        {/* Decision Buttons */}
        {hasVoted ? (
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 text-center flex flex-col items-center gap-1.5">
            <span className="text-xs font-bold text-amber-300">
              Waiting for other players ({votesCount}/4)...
            </span>
            <div className="w-5 h-5 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="flex flex-col gap-2 pt-0.5">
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
