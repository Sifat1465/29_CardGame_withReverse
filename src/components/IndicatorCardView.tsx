import React from 'react';
import { GameMode } from '../types/game';
import { ArrowUpRight, RefreshCcw, Sparkles } from 'lucide-react';

interface IndicatorCardViewProps {
  mode: GameMode;
  isSelected?: boolean;
  isRevealed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  onClick?: () => void;
  className?: string;
}

export const IndicatorCardView: React.FC<IndicatorCardViewProps> = ({
  mode,
  isSelected = false,
  isRevealed = true,
  size = 'md',
  onClick,
  className = '',
}) => {
  const isForward = mode === 'FORWARD';
  const indicatorNumber = isForward ? '3' : '2';

  const sizeClasses = {
    sm: 'w-24 h-36 p-2 text-xs',
    md: 'w-36 h-52 p-3 text-sm',
    lg: 'w-48 h-68 p-4 text-base',
  };

  if (!isRevealed) {
    return (
      <div
        className={`relative ${sizeClasses[size]} rounded-2xl border-2 border-amber-500/50 bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 shadow-2xl flex flex-col items-center justify-center cursor-default overflow-hidden ${className}`}
      >
        <div className="absolute inset-2 border border-amber-400/20 rounded-xl flex flex-col items-center justify-center p-2 text-center">
          <div className="w-12 h-12 rounded-full border border-amber-400/40 flex items-center justify-center mb-2 bg-slate-900/60">
            <span className="text-xl">🔮</span>
          </div>
          <span className="text-amber-400/80 font-bold uppercase tracking-wider text-[11px]">
            Secret Mode Card
          </span>
          <span className="text-slate-400 text-[9px] mt-1">Hidden until reveal</span>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`
        relative ${sizeClasses[size]} rounded-2xl transition-all duration-300 select-none
        flex flex-col justify-between overflow-hidden shadow-2xl
        ${
          isForward
            ? 'bg-gradient-to-br from-emerald-950 via-teal-900 to-slate-950 border-2 border-emerald-400 text-emerald-100'
            : 'bg-gradient-to-br from-purple-950 via-fuchsia-950 to-slate-950 border-2 border-fuchsia-400 text-fuchsia-100'
        }
        ${onClick ? 'cursor-pointer hover:scale-105 hover:shadow-emerald-500/20' : ''}
        ${isSelected ? 'ring-4 ring-amber-400 shadow-[0_0_30px_rgba(251,191,36,0.6)] scale-105' : ''}
        ${className}
      `}
    >
      {/* Background glow & decoration */}
      <div className="absolute -top-10 -right-10 w-28 h-28 rounded-full bg-white/5 blur-xl pointer-events-none" />

      {/* Top Header */}
      <div className="flex items-center justify-between z-10">
        <div className="flex items-center gap-1.5">
          <span className="text-2xl font-black font-serif tracking-tighter leading-none">
            {indicatorNumber}
          </span>
          <span className="text-[10px] uppercase tracking-wider font-bold opacity-80">
            Indicator
          </span>
        </div>
        {isForward ? (
          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-[9px] font-bold uppercase tracking-wide flex items-center gap-1">
            <ArrowUpRight className="w-2.5 h-2.5" /> Forward
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded-full bg-fuchsia-500/20 border border-fuchsia-400/40 text-[9px] font-bold uppercase tracking-wide flex items-center gap-1">
            <RefreshCcw className="w-2.5 h-2.5" /> Reverse
          </span>
        )}
      </div>

      {/* Center Visual */}
      <div className="flex-1 flex flex-col items-center justify-center my-1 z-10 text-center">
        <div
          className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-1.5 shadow-inner ${
            isForward ? 'bg-emerald-500/20 text-emerald-300' : 'bg-fuchsia-500/20 text-fuchsia-300'
          }`}
        >
          {isForward ? (
            <Sparkles className="w-7 h-7 animate-pulse" />
          ) : (
            <RefreshCcw className="w-7 h-7 animate-spin [animation-duration:6s]" />
          )}
        </div>
        <div className="font-extrabold tracking-wide text-xs sm:text-sm uppercase font-serif">
          {isForward ? 'FORWARD MODE' : 'REVERSE MODE'}
        </div>
        <div className="text-[10px] opacity-75 mt-0.5">
          {isForward ? 'Standard Hierarchy' : 'Inverted Hierarchy'}
        </div>
      </div>

      {/* Bottom Power Hierarchy Strip */}
      <div
        className={`p-1.5 rounded-xl text-center z-10 border ${
          isForward
            ? 'bg-emerald-950/70 border-emerald-500/30'
            : 'bg-purple-950/70 border-fuchsia-500/30'
        }`}
      >
        <div className="text-[9px] font-bold tracking-wider uppercase opacity-70 mb-0.5">
          Power Hierarchy
        </div>
        <div className="font-mono font-bold text-[10px] tracking-tight text-white drop-shadow">
          {isForward
            ? 'J > 9 > A > 10 > K > Q > 8 > 7'
            : '7 > 8 > Q > K > 10 > A > 9 > J'}
        </div>
        <div className="text-[8px] opacity-60 mt-0.5">
          {isForward ? 'Jacks are strongest' : '⭐ 7s are strongest!'}
        </div>
      </div>
    </div>
  );
};
