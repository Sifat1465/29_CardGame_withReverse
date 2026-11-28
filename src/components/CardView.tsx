import React from 'react';
import { Card, GameMode, Rank, Suit } from '../types/game';
import { getCardPower } from '../logic/rules';

interface CardViewProps {
  card?: Card;
  isFaceDown?: boolean;
  isPlayable?: boolean;
  isSelected?: boolean;
  isWinning?: boolean;
  activeMode?: GameMode;
  showPoints?: boolean;
  showPowerRank?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  onClick?: () => void;
  className?: string;
  isJokerCard?: boolean;
  jokerSubtext?: string;
  subtext?: string;
}

const SUIT_SYMBOLS: Record<Suit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

const SUIT_COLORS: Record<Suit, { text: string; bg: string; border: string }> = {
  spades: { text: 'text-slate-950', bg: 'bg-white', border: 'border-slate-300' },
  clubs: { text: 'text-slate-950', bg: 'bg-white', border: 'border-slate-300' },
  hearts: { text: 'text-rose-600', bg: 'bg-white', border: 'border-rose-200' },
  diamonds: { text: 'text-red-500', bg: 'bg-white', border: 'border-red-200' },
};

const SIZE_CLASSES = {
  xs: 'w-11 h-16 text-[10px] rounded-md shadow-xs',
  sm: 'w-13 h-19 text-xs rounded-md shadow-md',
  md: 'w-14 h-21 sm:w-16 sm:h-24 text-xs rounded-lg shadow-md',
  lg: 'w-16 h-24 sm:w-22 sm:h-32 md:w-26 md:h-38 text-xs sm:text-sm rounded-xl shadow-2xl',
  xl: 'w-24 h-35 sm:w-28 sm:h-42 text-base rounded-2xl shadow-2xl',
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  isFaceDown = false,
  isPlayable = false,
  isSelected = false,
  isWinning = false,
  activeMode = 'FORWARD',
  showPoints = true,
  showPowerRank = false,
  size = 'md',
  onClick,
  className = '',
  isJokerCard = false,
  jokerSubtext,
  subtext,
}) => {
  const isLarge = size === 'lg' || size === 'xl';

  if (isJokerCard) {
    const sub = jokerSubtext || (activeMode === 'REVERSE' ? 'Rev' : 'Forward');
    return (
      <div
        className={`relative ${SIZE_CLASSES[size]} rounded-lg bg-gradient-to-br from-purple-950 via-indigo-900 to-slate-950 border-2 border-amber-400/90 flex flex-col justify-between p-1 sm:p-1.5 shadow-xl overflow-hidden shrink-0 select-none ${className}`}
      >
        <div className="flex items-center justify-between text-amber-300 font-black leading-none">
          <span className={isLarge ? 'text-sm sm:text-base' : 'text-xs'}>🃏</span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px]'} font-mono tracking-tighter uppercase text-amber-200/90 font-bold`}>
            JOKER
          </span>
        </div>
        <div className="my-auto flex flex-col items-center justify-center leading-none">
          <span className={`${isLarge ? 'text-3xl sm:text-4xl md:text-5xl' : 'text-2xl sm:text-3xl'} filter drop-shadow`}>
            🃏
          </span>
          <span className={`${isLarge ? 'text-[10px] sm:text-xs' : 'text-[8px] sm:text-[9px]'} font-black uppercase tracking-wider text-amber-300 font-serif mt-1`}>
            {sub}
          </span>
        </div>
        <div className="flex items-center justify-between text-amber-300 font-black leading-none rotate-180">
          <span className={isLarge ? 'text-sm sm:text-base' : 'text-xs'}>🃏</span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px]'} font-mono tracking-tighter uppercase text-amber-200/90 font-bold`}>
            JOKER
          </span>
        </div>
      </div>
    );
  }

  if (isFaceDown || !card) {
    return (
      <div
        className={`relative ${SIZE_CLASSES[size]} border border-amber-900/60 rounded-lg bg-gradient-to-br from-indigo-950 via-blue-900 to-slate-900 flex items-center justify-center cursor-default shadow-md overflow-hidden shrink-0 ${className}`}
      >
        {/* Card back pattern */}
        <div className="absolute inset-0.5 border border-amber-500/30 rounded-md flex items-center justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-800/40 via-indigo-900/80 to-slate-950">
          <div className="text-amber-400/40 font-bold text-center select-none leading-tight">
            <span className={isLarge ? 'text-sm' : 'text-xs'}>♦</span>
            <div className={`${isLarge ? 'text-[10px] sm:text-xs' : 'text-[8px]'} tracking-widest uppercase font-serif font-black`}>
              29
            </div>
            <span className={isLarge ? 'text-sm' : 'text-xs'}>♣</span>
          </div>
        </div>
      </div>
    );
  }

  const { suit, rank, points } = card;
  const symbol = SUIT_SYMBOLS[suit];
  const color = SUIT_COLORS[suit];
  const power = getCardPower(rank, activeMode);
  const isClickable = isPlayable && onClick;

  const renderCenterGraphic = () => {
    if (rank === '3' || rank === '2') {
      const modeLabel = rank === '2' ? 'Reverse' : 'Forward';
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className={`${isLarge ? 'text-3xl sm:text-4xl md:text-5xl' : 'text-xl sm:text-2xl'} ${color.text} filter drop-shadow`}>
            {symbol}
          </span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px] sm:text-[8px]'} font-black uppercase tracking-wider text-amber-600 font-serif mt-1`}>
            {subtext || modeLabel}
          </span>
        </div>
      );
    }
    if (rank === 'J') {
      return (
        <div className="flex flex-col items-center justify-center font-serif leading-none">
          <span className={`${isLarge ? 'text-2xl sm:text-3xl md:text-4xl' : 'text-base sm:text-lg'} filter drop-shadow`}>
            ⚔️
          </span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px] sm:text-[8px]'} font-black uppercase tracking-wider text-slate-500 mt-1`}>
            {subtext || 'JACK'}
          </span>
        </div>
      );
    }
    if (rank === 'Q') {
      return (
        <div className="flex flex-col items-center justify-center font-serif leading-none">
          <span className={`${isLarge ? 'text-2xl sm:text-3xl md:text-4xl' : 'text-base sm:text-lg'} filter drop-shadow`}>
            👑
          </span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px] sm:text-[8px]'} font-black uppercase tracking-wider text-slate-500 mt-1`}>
            {subtext || 'QUEEN'}
          </span>
        </div>
      );
    }
    if (rank === 'K') {
      return (
        <div className="flex flex-col items-center justify-center font-serif leading-none">
          <span className={`${isLarge ? 'text-2xl sm:text-3xl md:text-4xl' : 'text-base sm:text-lg'} filter drop-shadow`}>
            🤴
          </span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px] sm:text-[8px]'} font-black uppercase tracking-wider text-slate-500 mt-1`}>
            {subtext || 'KING'}
          </span>
        </div>
      );
    }
    if (rank === 'A') {
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className={`${isLarge ? 'text-3xl sm:text-4xl md:text-5xl' : 'text-xl sm:text-2xl'} ${color.text} filter drop-shadow`}>
            {symbol}
          </span>
          <span className={`${isLarge ? 'text-[9px] sm:text-[10px]' : 'text-[7px] sm:text-[8px]'} font-black uppercase tracking-wider text-slate-400 mt-1`}>
            {subtext || 'ACE'}
          </span>
        </div>
      );
    }
    // Number cards (10, 9, 8, 7)
    return (
      <div className="flex flex-col items-center justify-center leading-none">
        <span className={`${isLarge ? 'text-2xl sm:text-3xl md:text-4xl' : 'text-lg sm:text-xl'} ${color.text}`}>
          {symbol}
        </span>
        <span className={`${isLarge ? 'text-[11px] sm:text-xs md:text-sm font-black' : 'text-[8px] sm:text-[9px] font-bold'} text-slate-500 font-mono mt-1`}>
          {subtext || rank}
        </span>
      </div>
    );
  };

  return (
    <div
      onClick={isClickable ? onClick : undefined}
      className={`
        relative ${SIZE_CLASSES[size]} ${color.bg} border ${color.border}
        overflow-hidden flex flex-col justify-between p-1 sm:p-1.5 transition-all duration-200 select-none shrink-0
        ${isPlayable ? 'cursor-pointer hover:-translate-y-2 hover:shadow-xl ring-2 ring-emerald-400/90' : ''}
        ${!isPlayable && onClick ? 'opacity-65 cursor-not-allowed' : ''}
        ${isSelected ? '-translate-y-2.5 ring-3 ring-amber-400 shadow-2xl' : ''}
        ${isWinning ? 'ring-4 ring-yellow-400 shadow-xl shadow-yellow-400/40 animate-pulse' : ''}
        ${className}
      `}
      style={{ userSelect: 'none' }}
    >
      {/* Top Left corner pip */}
      <div className={`absolute top-0.5 left-0.5 sm:left-1 flex flex-col items-center leading-none ${color.text}`}>
        <span className={`${isLarge ? 'text-sm sm:text-base md:text-lg' : 'text-[11px] sm:text-xs'} font-black font-serif tracking-tighter`}>
          {rank}
        </span>
        <span className={`${isLarge ? 'text-xs sm:text-sm md:text-base' : 'text-[9px] sm:text-[10px]'} leading-none`}>
          {symbol}
        </span>
      </div>

      {/* Point badge (constant in both modes) */}
      {showPoints && points > 0 && (
        <div className={`absolute top-0.5 right-0.5 sm:right-1 ${isLarge ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px] md:text-[10px]' : 'px-1 py-0.2 text-[7px] sm:text-[8px]'} bg-amber-500 text-slate-950 font-black rounded-md shadow-xs leading-none`}>
          {points}p
        </div>
      )}

      {/* Center artwork */}
      <div className="flex-1 flex items-center justify-center my-auto py-0.5 sm:py-1">
        {renderCenterGraphic()}
      </div>

      {/* Bottom Right corner pip (rotated) */}
      <div className={`absolute bottom-0.5 right-0.5 sm:right-1 flex flex-col items-center leading-none ${color.text} rotate-180`}>
        <span className={`${isLarge ? 'text-sm sm:text-base md:text-lg' : 'text-[11px] sm:text-xs'} font-black font-serif tracking-tighter`}>
          {rank}
        </span>
        <span className={`${isLarge ? 'text-xs sm:text-sm md:text-base' : 'text-[9px] sm:text-[10px]'} leading-none`}>
          {symbol}
        </span>
      </div>

      {/* Subtext badge for 7th card or special modes */}
      {subtext && rank !== '3' && rank !== '2' && (
        <div className={`absolute bottom-0.5 left-1/2 -translate-x-1/2 ${isLarge ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px]' : 'px-1 py-0.2 text-[6px] sm:text-[7px]'} font-black uppercase tracking-wider rounded bg-amber-500/20 text-amber-600 border border-amber-400/40 whitespace-nowrap leading-none shadow-xs`}>
          {subtext}
        </div>
      )}

      {/* Power ranking badge if requested */}
      {showPowerRank && (
        <div
          className={`absolute bottom-0.5 left-0.5 sm:left-1 ${isLarge ? 'px-1.5 py-0.5 text-[8px] sm:text-[9px]' : 'px-1 py-0.2 text-[6px] sm:text-[7px]'} font-bold rounded leading-none ${
            activeMode === 'REVERSE' ? 'bg-purple-600 text-white' : 'bg-slate-700 text-white'
          }`}
          title={`Power in ${activeMode} mode: rank ${power + 1}/8`}
        >
          #{8 - power}
        </div>
      )}
    </div>
  );
};
