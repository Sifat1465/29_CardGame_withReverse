import React, { useState, useEffect } from 'react';
import { Card, GameMode, Suit } from '../types/game';
import { CardView } from './CardView';
import { SUIT_DISPLAY } from './TrumpSelectionModal';
import {
  Dice5,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  RefreshCcw,
  ArrowUpRight,
  Ban,
  ArrowRight,
  Lock,
  Check,
  Zap,
} from 'lucide-react';

interface SeventhCardModalProps {
  isOpen: boolean;
  firstHandCards?: Card[];
  secondBatchCards: Card[];
  highestBid: number;
  onConfirm: (chosenCard: Card, mode: GameMode, isSingleHand?: boolean) => void;
  onCancelRound: () => void;
}

export const SeventhCardModal: React.FC<SeventhCardModalProps> = ({
  isOpen,
  firstHandCards = [],
  secondBatchCards,
  highestBid,
  onConfirm,
  onCancelRound,
}) => {
  const [inspectedCardId, setInspectedCardId] = useState<string | null>(null);
  const [selectedMode, setSelectedMode] = useState<GameMode>('FORWARD');
  const [isSingleHand, setIsSingleHand] = useState<boolean>(false);

  // Reset selection when modal opens
  useEffect(() => {
    if (isOpen) {
      setInspectedCardId(null);
      setSelectedMode('FORWARD');
      setIsSingleHand(false);
    }
  }, [isOpen]);

  if (!isOpen || secondBatchCards.length === 0) return null;

  const inspectedCard = secondBatchCards.find((c) => c.id === inspectedCardId) || null;
  const other7Cards = inspectedCard
    ? [
        ...firstHandCards,
        ...secondBatchCards.filter((c) => c.id !== inspectedCard.id),
      ]
    : [];

  const trumpSuit = inspectedCard ? inspectedCard.suit : null;
  // Rule: In the other 7 cards, does the bidder have ANY point card (J, 9, 10, A) in the chosen TRUMP SUIT?
  const hasTrumpPointCardInOther7 = inspectedCard
    ? other7Cards.some((c) => c.suit === trumpSuit && c.points > 0)
    : false;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-amber-500/50 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Dice5 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black font-serif text-white">
                7th Card Mode: Inspect &amp; Set Trump
              </h2>
              <p className="text-xs text-slate-400">
                Bid: {highestBid} Points • Pick any 1 of your 2nd 4 cards
              </p>
            </div>
          </div>
        </div>

        {/* 1st Hand Cards Display (Always visible to the bidder while inspecting 7th card) */}
        {firstHandCards.length > 0 && (
          <div className="p-3 rounded-2xl bg-slate-950/90 border border-slate-800">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <span>🃏 Your 1st Hand (4 Cards):</span>
              </span>
              <span className="text-[10px] text-slate-400 font-mono">
                Points: <strong className="text-emerald-400">{firstHandCards.reduce((s, c) => s + c.points, 0)} pts</strong>
              </span>
            </div>
            <div className="flex justify-center gap-2 sm:gap-2.5">
              {firstHandCards.map((card) => (
                <CardView key={card.id} card={card} size="sm" showPoints={true} />
              ))}
            </div>
          </div>
        )}

        {/* 4 Cards from 2nd batch: Only 1 can be inspected */}
        <div>
          <span className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 text-center">
            {inspectedCard
              ? 'Selected 7th Card Trump (বাকি ৩টি কার্ড গোপন থাকবে):'
              : '👉 যেকোনো ১টি কার্ড বেছে নিন — শুধুমাত্র এই ১টি কার্ডই দেখা যাবে:'}
          </span>

          <div className="flex justify-center gap-2.5 sm:gap-3 py-2 px-3 bg-slate-950/80 rounded-2xl border border-slate-800">
            {secondBatchCards.map((card, index) => {
              const isSelected = inspectedCardId === card.id;
              const isLocked = inspectedCardId !== null && !isSelected;

              return (
                <div
                  key={card.id || index}
                  onClick={() => {
                    // Strictly allow picking only when no card has been inspected yet!
                    if (!inspectedCardId) {
                      setInspectedCardId(card.id);
                    }
                  }}
                  className={`flex flex-col items-center gap-1 transition-all ${
                    isSelected
                      ? 'scale-105 ring-2 ring-amber-400 rounded-xl p-1 bg-amber-500/10'
                      : isLocked
                      ? 'opacity-40 cursor-not-allowed pointer-events-none'
                      : 'hover:-translate-y-1.5 cursor-pointer hover:shadow-lg'
                  }`}
                >
                  <CardView
                    card={card}
                    size="md"
                    isFaceDown={!isSelected}
                    isSelected={isSelected}
                    showPoints={isSelected}
                  />
                  {isSelected ? (
                    <span className="text-[10px] font-black text-amber-300 flex items-center gap-0.5">
                      ⭐ 7th Card
                    </span>
                  ) : isLocked ? (
                    <span className="text-[9px] font-mono text-slate-500 flex items-center gap-0.5">
                      <Lock className="w-2.5 h-2.5" /> Hidden
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono text-slate-400">
                      Card #{index + 5}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {!inspectedCard && (
            <p className="text-[11px] text-amber-400/90 text-center mt-1.5 font-medium">
              💡 নিয়ম: ২য় ৪টি কার্ডের মধ্য থেকে যেকোনো ১টি কার্ড দেখেই ট্রাম্প এবং Forward '3' বা Reverse '2' নির্ধারণ করতে হবে।
            </p>
          )}
        </div>

        {/* Once a card is inspected */}
        {inspectedCard && (
          <div className="flex flex-col gap-3 animate-in fade-in">
            {/* Card Result Details */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span
                  className={`text-3xl ${SUIT_DISPLAY[inspectedCard.suit].color} leading-none`}
                >
                  {SUIT_DISPLAY[inspectedCard.suit].symbol}
                </span>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold block">
                    Trump Suit
                  </span>
                  <span className="text-base font-black text-white">
                    {SUIT_DISPLAY[inspectedCard.suit].name} ({inspectedCard.rank})
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">
                  Point Value
                </span>
                <span
                  className={`text-base font-black ${
                    inspectedCard.points > 0 ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {inspectedCard.points > 0 ? `${inspectedCard.points} Points` : '0 Points'}
                </span>
              </div>
            </div>

            {/* Choose Mode for this Trump: Forward or Reverse */}
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                Select Hierarchy Mode for this Trump:
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMode('FORWARD')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer ${
                    selectedMode === 'FORWARD'
                      ? 'bg-emerald-950 border-emerald-400 text-emerald-200 ring-2 ring-emerald-400/40'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Forward Mode (J &gt; 9)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedMode('REVERSE')}
                  className={`p-2.5 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition cursor-pointer ${
                    selectedMode === 'REVERSE'
                      ? 'bg-fuchsia-950 border-fuchsia-400 text-fuchsia-200 ring-2 ring-fuchsia-400/40'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  <RefreshCcw className="w-3.5 h-3.5 text-fuchsia-400" />
                  <span>Reverse Mode (7 &gt; 8)</span>
                </button>
              </div>
            </div>

            {/* Single Hand Challenge Option */}
            <div
              onClick={() => setIsSingleHand(!isSingleHand)}
              className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
                isSingleHand
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md shadow-amber-500/10'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-sm transition-colors shrink-0 ${
                    isSingleHand ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Zap className="w-4 h-4 fill-current" />
                </div>
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-white">Single Hand Mode (একক হাত)</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[8px] font-black uppercase tracking-wider ${
                        isSingleHand ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isSingleHand ? 'Active' : 'Optional'}
                    </span>
                  </div>
                  <span className="text-[10.5px] text-slate-400 leading-tight">
                    পার্টনার বসে থাকবে। একাই ৮টি ট্রিক জিতলে <strong className="text-amber-300">+৩</strong>, ১টি মিসেই <strong className="text-rose-400">-৩</strong>।
                  </span>
                </div>
              </div>
              <div
                className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all shrink-0 ${
                  isSingleHand ? 'bg-amber-400 border-amber-400 text-slate-950' : 'border-slate-700 bg-slate-900'
                }`}
              >
                {isSingleHand && <Check className="w-3.5 h-3.5 stroke-[3]" />}
              </div>
            </div>

            {/* Point Card vs Zero-Point in Trump Suit Rule Banner & Buttons */}
            {hasTrumpPointCardInOther7 ? (
              /* Case 1: Trump Suit Point Card in other 7 cards -> Game must continue! */
              <div className="flex flex-col gap-2">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
                  <span>
                    <strong>ট্রাম্প স্যুটে পয়েন্ট কার্ড আছে!</strong> আপনার বাকি ৭টি কার্ডে {SUIT_DISPLAY[trumpSuit!].name} ({SUIT_DISPLAY[trumpSuit!].symbol}) স্যুটের পয়েন্ট কার্ড (J, 9, 10, বা A) রয়েছে — খেলা চলবে!
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onConfirm(inspectedCard, selectedMode, isSingleHand)}
                  className={`w-full py-3.5 px-4 font-black text-sm rounded-xl shadow-lg transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer ${
                    isSingleHand
                      ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-amber-300 text-slate-950'
                      : 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950'
                  }`}
                >
                  {isSingleHand ? (
                    <>
                      <Zap className="w-4 h-4 fill-current" />
                      <span>Start Single Hand Match (+3 / -3 Challenge)</span>
                    </>
                  ) : (
                    <>
                      <span>Confirm Trump &amp; Start Play ({selectedMode === 'REVERSE' ? "Reverse '2'" : "Forward '3'"})</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            ) : (
              /* Case 2: No point cards of Trump Suit in other 7 cards -> Bidder can choose to Play OR Cancel Round! */
              <div className="flex flex-col gap-2.5">
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                  <div className="leading-tight">
                    <strong>বাকি ৭টি কার্ডে {SUIT_DISPLAY[trumpSuit!].name} এর কোনো পয়েন্ট নেই!</strong>
                    <p className="text-[11px] text-slate-300 mt-0.5">
                      ৭ম কার্ডে পয়েন্ট থাকলেও বাকি ৭টি কার্ডে {SUIT_DISPLAY[trumpSuit!].name} স্যুটের কোনো পয়েন্ট কার্ড (J, 9, 10, A) নেই। নিয়ম অনুযায়ী আপনি চাইলে খেলা চালিয়ে যেতে পারেন অথবা <strong className="text-amber-300">খেলা বাতিল (Cancel Round)</strong> করতে পারেন!
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onConfirm(inspectedCard, selectedMode, isSingleHand)}
                    className="py-3 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-bold text-xs rounded-xl border border-slate-700 transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <span>Play &amp; Start Match</span>
                  </button>

                  <button
                    type="button"
                    onClick={onCancelRound}
                    className="py-3 px-3 bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 text-white font-black text-xs rounded-xl shadow-lg transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Cancel Round (খেলা বাতিল)</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
