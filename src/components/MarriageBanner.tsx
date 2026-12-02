import React, { useEffect } from 'react';
import { PlayerId, Suit, TeamId } from '../types/game';
import { RoomConfig } from '../types/multiplayer';
import { getPlayerDisplayName } from '../logic/rules';
import { Crown, X } from 'lucide-react';
import { CardView } from './CardView';

interface MarriageBannerProps {
  isOpen: boolean;
  trumpSuit: Suit;
  declaredBy: PlayerId;
  declarerTeam: TeamId;
  biddingTeam: TeamId;
  oldTarget: number;
  newTarget: number;
  roomConfig?: RoomConfig | null;
  onDismiss: () => void;
}

export const MarriageBanner: React.FC<MarriageBannerProps> = ({
  isOpen,
  trumpSuit,
  declaredBy,
  declarerTeam,
  biddingTeam,
  oldTarget,
  newTarget,
  roomConfig = null,
  onDismiss,
}) => {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onDismiss();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const declarerName = getPlayerDisplayName(declaredBy, undefined, roomConfig?.players);
  const isBiddingTeam = declarerTeam === biddingTeam;

  return (
    <div className="fixed top-28 sm:top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-md sm:max-w-lg px-3 animate-in slide-in-from-top-4 duration-300">
      <div className="w-full bg-slate-900/98 border-2 border-amber-400 rounded-2xl p-4 shadow-[0_10px_35px_rgba(0,0,0,0.85)] flex flex-col gap-3 text-slate-100">
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <Crown className="w-4 h-4" />
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-widest text-amber-400 block leading-tight">
                Royal Declaration
              </span>
              <h3 className="text-sm sm:text-base font-black font-serif text-white leading-tight">
                MARRIAGE (PAIR) DECLARED!
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 bg-slate-950 p-2.5 rounded-xl border border-slate-800">
          <div className="flex items-center gap-2">
            <CardView
              card={{ id: `${trumpSuit}-K`, suit: trumpSuit, rank: 'K', points: 0 }}
              size="xs"
              showPoints={false}
            />
            <CardView
              card={{ id: `${trumpSuit}-Q`, suit: trumpSuit, rank: 'Q', points: 0 }}
              size="xs"
              showPoints={false}
            />
          </div>

          <div className="flex flex-col text-right">
            <span className="text-[10px] text-slate-400">
              Held by <strong>{declarerName}</strong> ({isBiddingTeam ? 'Bidder Team' : 'Opponent Team'})
            </span>
            <div className="text-xs sm:text-sm font-black mt-0.5">
              Target: <span className="line-through text-slate-500">{oldTarget}</span> →{' '}
              <span className={isBiddingTeam ? 'text-emerald-400' : 'text-rose-400'}>
                {newTarget} pts ({isBiddingTeam ? '-4' : '+4'})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
