import React from 'react';
import { Card, GameMode } from '../types/game';
import { CardView } from './CardView';
import { SUIT_DISPLAY } from './TrumpSelectionModal';
import { ShieldAlert, Ban, ArrowRight } from 'lucide-react';

interface SeventhCardZeroPointsModalProps {
  isOpen: boolean;
  trumpCard: Card | null;
  other7Cards: Card[];
  gameMode: GameMode | null;
  highestBid: number;
  onContinue: () => void;
  onCancelRound: () => void;
}

export const SeventhCardZeroPointsModal: React.FC<SeventhCardZeroPointsModalProps> = ({
  isOpen,
  trumpCard,
  other7Cards,
  gameMode,
  highestBid,
  onContinue,
  onCancelRound,
}) => {
  if (!isOpen || !trumpCard) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-rose-500/50 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 text-rose-400 flex items-center justify-center font-bold shrink-0">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black font-serif text-white">
                ৭ম কার্ড রুল: বাকি ৭টি কার্ডে ট্রাম্পের কোনো পয়েন্ট নেই!
              </h2>
              <p className="text-xs text-rose-300/80">
                Bid: {highestBid} Points • No {SUIT_DISPLAY[trumpCard.suit].name} Point Cards in Other 7 Cards
              </p>
            </div>
          </div>
        </div>

        {/* Selected Trump Card */}
        <div className="p-3.5 rounded-2xl bg-slate-950 border border-amber-500/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className={`text-3xl ${SUIT_DISPLAY[trumpCard.suit].color} leading-none`}
            >
              {SUIT_DISPLAY[trumpCard.suit].symbol}
            </span>
            <div>
              <span className="text-[10px] text-amber-300 uppercase font-bold block">
                Selected 7th Card Trump
              </span>
              <span className="text-base font-black text-white">
                {SUIT_DISPLAY[trumpCard.suit].name} ({trumpCard.rank}) • {gameMode === 'REVERSE' ? "Reverse '2'" : "Forward '3'"}
              </span>
            </div>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">
              Trump Card Value
            </span>
            <span className="text-sm font-black text-emerald-400">
              {trumpCard.points} Points
            </span>
          </div>
        </div>

        {/* Remaining 7 Cards Display */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              🃏 বাকি ৭টি কার্ড:
            </span>
            <span className="text-[10px] font-mono text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/30">
              No J, 9, A, 10 of {SUIT_DISPLAY[trumpCard.suit].name}
            </span>
          </div>

          <div className="flex justify-center -space-x-3 sm:-space-x-2 py-2 px-3 bg-slate-950/80 rounded-2xl border border-slate-800 overflow-x-auto">
            {other7Cards.map((card, idx) => (
              <div key={card.id || idx} className="shrink-0 hover:-translate-y-1 transition-transform">
                <CardView card={card} size="sm" showPoints={true} />
              </div>
            ))}
          </div>
        </div>

        {/* Official Rule Notice */}
        <div className="p-3.5 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 flex flex-col gap-1.5 leading-relaxed">
          <div className="font-bold flex items-center gap-1.5 text-amber-300">
            <span>⚠️ ২৯ কার্ড গেম অফিশিয়াল রুল:</span>
          </div>
          <p className="text-[11px] text-slate-200">
            যেহেতু ৭ম কার্ডে পয়েন্ট থাকলেও আপনার বাকি ৭টি কার্ডে <strong>{SUIT_DISPLAY[trumpCard.suit].name}</strong> ({SUIT_DISPLAY[trumpCard.suit].symbol}) স্যুটের কোনো পয়েন্ট কার্ড (<strong>J, 9, A, 10</strong>) নেই, তাই নিয়ম অনুযায়ী আপনি চাইলে এই রাউন্ডটি <strong>সম্পূর্ণ বাতিল (Cancel Round)</strong> করতে পারেন অথবা এই হাত নিয়েই <strong>খেলা চালিয়ে যেতে</strong> পারেন!
          </p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onCancelRound}
            className="py-3.5 px-3 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-sm rounded-xl shadow-lg transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 border border-red-400/40"
          >
            <Ban className="w-4 h-4" />
            <span>Cancel Round (খেলা বাতিল)</span>
          </button>

          <button
            type="button"
            onClick={onContinue}
            className="py-3.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-sm rounded-xl border border-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Play with this Hand (খেলা চালান)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
