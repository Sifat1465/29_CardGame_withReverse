import React, { useEffect } from 'react';
import { Card, GameMode, PlayerId, Rank, Suit, TrumpSelectionMode } from '../types/game';
import { PLAYER_CONFIGS } from '../logic/rules';
import { SUIT_DISPLAY } from './TrumpSelectionModal';
import { CardView } from './CardView';
import { Sparkles, Eye, Crown, RefreshCcw, Dice5, X } from 'lucide-react';

interface ModeRevealBannerProps {
  isOpen: boolean;
  trumpSuit: Suit;
  gameMode: GameMode;
  trumpSelectionMode?: TrumpSelectionMode;
  indicatorCard?: Card | null;
  jokerRank?: Rank | null;
  seventhCard?: Card | null;
  revealedBy: PlayerId;
  onDismiss: () => void;
}

export const ModeRevealBanner: React.FC<ModeRevealBannerProps> = ({
  isOpen,
  trumpSuit,
  gameMode,
  trumpSelectionMode = 'STANDARD',
  indicatorCard,
  jokerRank,
  seventhCard,
  revealedBy,
  onDismiss,
}) => {
  // Auto-dismiss after 2s so it never freezes or blocks gameplay
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onDismiss();
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const revealerName = PLAYER_CONFIGS[revealedBy]?.name || `Player ${revealedBy + 1}`;
  const suitInfo = SUIT_DISPLAY[trumpSuit];

  const isForwardJoker = trumpSelectionMode === 'FORWARD_JOKER';
  const isReverseJoker = trumpSelectionMode === 'REVERSE_JOKER';
  const isSeventhCard = trumpSelectionMode === 'SEVENTH_CARD';

  return (
    <div className="fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-3 pointer-events-none animate-in slide-in-from-top-4 duration-300">
      <div className="w-full rounded-2xl p-3 shadow-2xl flex items-center justify-between gap-3 text-slate-100 border-2 border-amber-400 bg-zinc-950/95 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          <span className={`text-2xl sm:text-3xl ${suitInfo.color} filter drop-shadow`}>
            {suitInfo.symbol}
          </span>
          <div className="flex flex-col text-left leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Trump Revealed • {revealerName}
            </span>
            <div className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5">
              <span>{suitInfo.name}</span>
              {isForwardJoker ? (
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-black border border-amber-400/30">
                  Joker: {jokerRank}
                </span>
              ) : isReverseJoker ? (
                <span className="px-1.5 py-0.2 rounded bg-fuchsia-500/20 text-fuchsia-300 text-[10px] font-black border border-fuchsia-400/30">
                  Rev Joker: {jokerRank}
                </span>
              ) : (
                <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black border border-emerald-400/30">
                  Mode: {gameMode === 'REVERSE' ? "2 (Reverse)" : "3 (Forward)"}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
