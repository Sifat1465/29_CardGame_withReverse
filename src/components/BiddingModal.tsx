import React from 'react';
import { Card, PlayerId } from '../types/game';
import { RoomConfig } from '../types/multiplayer';
import { CardView } from './CardView';
import {
  PLAYER_CONFIGS,
  getPlayerDisplayName,
  getPlayerRelationship,
} from '../logic/rules';
import { ShieldAlert, Award, ArrowUp, Users } from 'lucide-react';

interface BiddingModalProps {
  isOpen: boolean;
  hand: Card[];
  currentBidder: PlayerId;
  highestBid: number;
  highestBidder: PlayerId | null;
  isHumanTurn: boolean;
  isForcedBid: boolean;
  myPlayerId?: PlayerId;
  roomConfig?: RoomConfig | null;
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
  myPlayerId = 0,
  roomConfig = null,
  onBid,
  onPass,
}) => {
  if (!isOpen) return null;

  const currentBidderInfo = PLAYER_CONFIGS[currentBidder];
  const highestBidderName =
    highestBidder !== null
      ? getPlayerDisplayName(highestBidder, PLAYER_CONFIGS[highestBidder].name, roomConfig?.players)
      : null;

  const highestBidderRel =
    highestBidder !== null ? getPlayerRelationship(highestBidder, myPlayerId) : null;

  const topPlayer = ((myPlayerId + 2) % 4) as PlayerId;
  const leftPlayer = ((myPlayerId + 3) % 4) as PlayerId;
  const rightPlayer = ((myPlayerId + 1) % 4) as PlayerId;

  const partnerName = getPlayerDisplayName(topPlayer, 'Partner', roomConfig?.players);
  const westName = getPlayerDisplayName(leftPlayer, 'Opponent 2', roomConfig?.players);
  const eastName = getPlayerDisplayName(rightPlayer, 'Opponent 1', roomConfig?.players);

  const minPossibleBid = highestBid === 0 ? 16 : highestBid + 1;
  const bidOptions = [];
  for (let b = minPossibleBid; b <= 28; b++) {
    bidOptions.push(b);
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-2 sm:p-4 pointer-events-auto">
      <div className="w-full max-w-lg bg-slate-900/95 border-2 border-amber-500/60 rounded-3xl p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5 text-slate-100 max-h-[90vh] overflow-y-auto animate-in slide-in-from-bottom duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400 font-bold shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black font-serif text-amber-400">
                আপনার ডাকের পালা (Your Turn to Call)
              </h2>
              <p className="text-[11px] text-slate-400">Target Range: 16 to 28 Points</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <span className="text-[9px] uppercase font-bold text-slate-500 block">Current High</span>
            <div className="text-base font-black text-amber-300">
              {highestBid > 0 ? (
                <>
                  {highestBid} pts{' '}
                  <span className="text-[10px] font-normal text-slate-400">
                    ({highestBidderName})
                  </span>
                </>
              ) : (
                'None (Min 16)'
              )}
            </div>
          </div>
        </div>

        {/* Seating & Teammate / Opponent Position Banner */}
        <div className="px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-1.5 truncate">
            <span className="text-sky-300 font-bold flex items-center gap-1">
              <span>🤝 আপনার দল:</span>
              <strong className="text-white">You (South)</strong> + <strong className="text-sky-200">{partnerName} (North)</strong>
            </span>
          </div>
          <div className="text-rose-300 font-bold shrink-0 ml-2">
            <span>⚔️ প্রতিপক্ষ:</span> <span className="text-rose-200">{eastName} &amp; {westName}</span>
          </div>
        </div>

        {/* Teammate vs Opponent Call Banner */}
        {highestBidder !== null ? (
          highestBidderRel === 'TEAMMATE' ? (
            <div className="p-3 rounded-2xl bg-sky-950/80 border border-sky-400/50 flex items-center gap-3">
              <span className="text-2xl shrink-0">🤝</span>
              <div className="leading-tight">
                <span className="text-[10px] font-black uppercase tracking-wider text-sky-300 block">
                  আপনার সহযোদ্ধা / পার্টনার কল ধরে রেখেছেন!
                </span>
                <span className="text-xs sm:text-sm font-bold text-white">
                  {highestBidderName} বর্তমানে <strong>{highestBid} পয়েন্টে</strong> কল ধরেছেন।
                </span>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  আপনি চাইলে পার্টনারকে সমর্থন করে পাস (Pass) দিতে পারেন, অথবা আরও বেশি ডাক দিতে পারেন।
                </p>
              </div>
            </div>
          ) : highestBidderRel === 'OPPONENT' ? (
            <div className="p-3 rounded-2xl bg-rose-950/80 border border-rose-400/50 flex items-center gap-3">
              <span className="text-2xl shrink-0">⚔️</span>
              <div className="leading-tight">
                <span className="text-[10px] font-black uppercase tracking-wider text-rose-300 block">
                  প্রতিপক্ষ কল ধরে রেখেছেন!
                </span>
                <span className="text-xs sm:text-sm font-bold text-white">
                  {highestBidderName} বর্তমানে <strong>{highestBid} পয়েন্টে</strong> কল ধরেছেন।
                </span>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  ট্রাম্প ও খেলা নিজের পক্ষে নিতে {minPossibleBid} বা তার বেশি ডাকুন, অথবা Pass দিন।
                </p>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-emerald-950/80 border border-emerald-400/50 flex items-center gap-3">
              <span className="text-2xl shrink-0">🏆</span>
              <div className="leading-tight">
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-300 block">
                  আপনি বর্তমানে সর্বোচ্চ কল ধরে রেখেছেন
                </span>
                <span className="text-xs sm:text-sm font-bold text-white">
                  আপনার কল: <strong>{highestBid} পয়েন্ট</strong>
                </span>
              </div>
            </div>
          )
        ) : (
          <div className="p-3 rounded-2xl bg-amber-950/80 border border-amber-400/50 flex items-center gap-3">
            <span className="text-2xl shrink-0">🎯</span>
            <div className="leading-tight">
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 block">
                প্রথম ডাক (Opening Call): ১৬ থেকে ২৮ পয়েন্ট
              </span>
              <span className="text-[11px] text-slate-300">
                আপনার প্রথম ৪টি কার্ড বিবেচনা করে ১৬ বা তার বেশি ডাক দিন, অথবা Pass দিন।
              </span>
            </div>
          </div>
        )}

        {/* Hand Preview (First 4 cards) */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
              আপনার প্রথম ৪টি কার্ড:
            </span>
            <span className="text-[10px] text-emerald-400 font-mono font-bold">
              পয়েন্ট: {hand.reduce((s, c) => s + c.points, 0)} pts
            </span>
          </div>
          <div className="flex justify-center gap-2 py-2 px-3 bg-slate-950/80 rounded-2xl border border-slate-800">
            {hand.map((c) => (
              <CardView key={c.id} card={c} size="sm" showPoints={true} />
            ))}
          </div>
        </div>

        {/* Action Controls for Human */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              ডাক পয়েন্ট বেছে নিন (Select Points):
            </span>
            <span className="text-[10px] text-amber-400 font-bold">
              ন্যূনতম: {minPossibleBid} পয়েন্ট
            </span>
          </div>

          <div className="grid grid-cols-5 sm:grid-cols-7 gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-950/50 rounded-2xl border border-slate-800">
            {bidOptions.map((amount) => (
              <button
                key={amount}
                type="button"
                onClick={() => onBid(amount)}
                className="py-2 px-1.5 bg-gradient-to-b from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-xs sm:text-sm rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-0.5 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3 stroke-[3]" />
                {amount}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
            {!isForcedBid && (
              <button
                type="button"
                onClick={onPass}
                className="flex-1 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-black text-sm rounded-2xl border border-slate-700 transition cursor-pointer shadow active:scale-98"
              >
                Pass (পাস দিন)
              </button>
            )}
            {isForcedBid && (
              <div className="flex-1 py-2.5 px-3 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-xs text-amber-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0 text-amber-400" />
                <span>সবাই পাস দিয়েছে। ডিলারকে বাধ্যতামূলক ন্যূনতম ১৬ ডাকতে হবে।</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
