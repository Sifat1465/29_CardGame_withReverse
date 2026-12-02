import React, { useEffect } from 'react';
import { Card, GameMode, PlayerId, Rank, Suit, TrumpSelectionMode } from '../types/game';
import { RoomConfig } from '../types/multiplayer';
import { getPlayerDisplayName } from '../logic/rules';
import { SUIT_DISPLAY } from './TrumpSelectionModal';
import { CardView } from './CardView';
import { X } from 'lucide-react';

interface ModeRevealBannerProps {
  isOpen: boolean;
  trumpSuit: Suit | null;
  gameMode: GameMode;
  trumpSelectionMode?: TrumpSelectionMode;
  indicatorCard?: Card | null;
  jokerRank?: Rank | null;
  seventhCard?: Card | null;
  revealedBy: PlayerId;
  roomConfig?: RoomConfig | null;
  onDismiss: () => void;
}

export const ModeRevealBanner: React.FC<ModeRevealBannerProps> = ({
  isOpen,
  trumpSuit,
  gameMode,
  trumpSelectionMode = 'STANDARD',
  indicatorCard,
  seventhCard,
  revealedBy,
  roomConfig = null,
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

  const revealerName = getPlayerDisplayName(revealedBy, undefined, roomConfig?.players);
  const isJokerMode =
    trumpSelectionMode === 'JOKER' ||
    trumpSelectionMode === 'FORWARD_JOKER' ||
    trumpSelectionMode === 'REVERSE_JOKER' ||
    !trumpSuit;
  const isRevJoker =
    trumpSelectionMode === 'REVERSE_JOKER' ||
    (isJokerMode && gameMode === 'REVERSE');
  const isSeventhCard = trumpSelectionMode === 'SEVENTH_CARD';
  const effectiveSuit = trumpSuit || seventhCard?.suit || null;
  const suitInfo = effectiveSuit ? SUIT_DISPLAY[effectiveSuit] : null;

  return (
    <div className="fixed top-14 sm:top-16 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-3 pointer-events-none animate-in slide-in-from-top-4 duration-300">
      <div className="w-full rounded-2xl p-3 shadow-2xl flex items-center justify-between gap-3 text-slate-100 border-2 border-amber-400 bg-zinc-950/95 pointer-events-auto">
        <div className="flex items-center gap-2.5">
          {/* Card / Graphic preview */}
          {isJokerMode ? (
            <CardView
              isJokerCard={true}
              jokerSubtext={isRevJoker ? 'Rev' : 'Forward'}
              size="xs"
            />
          ) : isSeventhCard && seventhCard ? (
            <CardView
              card={seventhCard}
              subtext={gameMode === 'REVERSE' ? 'Reverse' : 'Forward'}
              size="xs"
              activeMode={gameMode}
            />
          ) : (
            <CardView
              card={
                indicatorCard || {
                  id: 'reveal-card',
                  suit: trumpSuit || 'spades',
                  rank: gameMode === 'REVERSE' ? '2' : '3',
                  points: 0,
                }
              }
              subtext={gameMode === 'REVERSE' ? 'Reverse' : 'Forward'}
              size="xs"
              activeMode={gameMode}
            />
          )}

          <div className="flex flex-col text-left leading-tight">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              Trump Revealed • {revealerName}
            </span>
            <div className="text-xs sm:text-sm font-black text-white flex items-center gap-1.5 flex-wrap">
              {isJokerMode ? (
                <>
                  <span>{isRevJoker ? '🃏 Rev Joker' : '🃏 Forward Joker'}</span>
                  <span className="px-1.5 py-0.2 rounded bg-purple-500/20 text-purple-300 text-[10px] font-black border border-purple-400/30">
                    No-Trump • {isRevJoker ? '7>8' : 'J>9'}
                  </span>
                </>
              ) : isSeventhCard ? (
                <>
                  <span>7th Card: {suitInfo?.name}</span>
                  <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 text-[10px] font-black border border-amber-400/30">
                    {gameMode === 'REVERSE' ? 'Reverse (Inverted)' : 'Forward'}
                  </span>
                </>
              ) : (
                <>
                  <span>{suitInfo?.name}</span>
                  <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-black border border-emerald-400/30">
                    Mode: {gameMode === 'REVERSE' ? '2 (Reverse)' : '3 (Forward)'}
                  </span>
                </>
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
