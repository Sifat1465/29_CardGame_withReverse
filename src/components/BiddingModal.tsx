import React from 'react';
import { Card, PlayerId } from '../types/game';
import { CardView } from './CardView';
import { PLAYER_CONFIGS } from '../logic/rules';
import { ShieldAlert, Award, ArrowUp } from 'lucide-react';

interface BiddingModalProps {
  isOpen: boolean;
  hand: Card[];
  currentBidder: PlayerId;
  highestBid: number;
  highestBidder: PlayerId | null;
  isHumanTurn: boolean;
  isForcedBid: boolean;
  onBid: (amount: number) => void;
  onPass: () => void;
}

export const BiddingModal: React.FC<BiddingModalProps> = ({
  isOpen,
  hand,
  currentBidder,
  highestBid,
  highestBidder,
  isHumanTurn,
  isForcedBid,
  onBid,
  onPass,
}) => {
  if (!isOpen) return null;

  const currentBidderInfo = PLAYER_CONFIGS[currentBidder];
  const highestBidderInfo = highestBidder !== null ? PLAYER_CONFIGS[highestBidder] : null;

  const minPossibleBid = highestBid === 0 ? 16 : highestBid + 1;
  const bidOptions = [];
  for (let b = minPossibleBid; b <= 28; b++) {
    bidOptions.push(b);
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-slate-100 animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 font-bold">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-serif text-amber-400">Bidding Phase</h2>
              <p className="text-xs text-slate-400">Target Range: 16 to 28 Points</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] uppercase font-bold text-slate-500 block">Current High</span>
            <div className="text-lg font-black text-amber-300">
              {highestBid > 0 ? (
                <>
                  {highestBid} pts{' '}
                  <span className="text-xs font-normal text-slate-400">
                    ({highestBidderInfo?.name})
                  </span>
                </>
              ) : (
                'None (Min 16)'
              )}
            </div>
          </div>
        </div>

        {/* Hand Preview (First 4 cards) */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-300">Your First 4 Cards:</span>
            <span className="text-[10px] text-slate-400">Evaluate suit strength & mode potential</span>
          </div>
          <div className="flex justify-center gap-2 py-2 px-3 bg-slate-950/60 rounded-2xl border border-slate-800">
            {hand.map((c) => (
              <CardView key={c.id} card={c} size="sm" showPoints={true} />
            ))}
          </div>
        </div>

        {/* Status indicator */}
        <div className="text-center py-2 px-4 rounded-xl bg-slate-800/60 border border-slate-700/60">
          {isHumanTurn ? (
            <div className="text-sm font-semibold text-emerald-400 flex items-center justify-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
              Your turn to bid or pass!
            </div>
          ) : (
            <div className="text-sm text-slate-300 flex items-center justify-center gap-2">
              <div className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
              Waiting for {currentBidderInfo.name} to bid...
            </div>
          )}
        </div>

        {/* Action Controls for Human */}
        {isHumanTurn && (
          <div className="flex flex-col gap-3">
            <div className="text-xs font-semibold text-slate-400">Select Bid Amount:</div>
            <div className="grid grid-cols-5 sm:grid-cols-7 gap-2 max-h-36 overflow-y-auto p-1">
              {bidOptions.map((amount) => (
                <button
                  key={amount}
                  onClick={() => onBid(amount)}
                  className="py-2.5 px-2 bg-gradient-to-b from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-0.5 cursor-pointer"
                >
                  <ArrowUp className="w-3 h-3 stroke-[3]" />
                  {amount}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-2 border-t border-slate-800">
              {!isForcedBid && (
                <button
                  onClick={onPass}
                  className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-sm rounded-xl border border-slate-600 transition cursor-pointer"
                >
                  Pass
                </button>
              )}
              {isForcedBid && (
                <div className="flex-1 py-2 px-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Everyone passed. Dealer must bid minimum 16.</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
