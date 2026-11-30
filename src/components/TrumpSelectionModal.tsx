import React, { useState } from 'react';
import { Card, GameMode, Rank, Suit, TrumpSelectionMode } from '../types/game';
import { SUITS } from '../logic/deck';
import { CardView } from './CardView';
import { IndicatorCardView } from './IndicatorCardView';
import {
  getForwardJokerRank,
  getReverseJokerRank,
} from '../logic/rules';
import {
  Lock,
  Sparkles,
  RefreshCcw,
  Crown,
  Dice5,
  ArrowUpRight,
  Flame,
  Check,
  Zap,
} from 'lucide-react';

export const SUIT_DISPLAY: Record<
  Suit,
  { name: string; symbol: string; color: string; border: string }
> = {
  spades: { name: 'Spades', symbol: '♠', color: 'text-slate-100', border: 'border-slate-500' },
  hearts: { name: 'Hearts', symbol: '♥', color: 'text-rose-500', border: 'border-rose-500' },
  diamonds: { name: 'Diamonds', symbol: '♦', color: 'text-red-500', border: 'border-red-500' },
  clubs: { name: 'Clubs', symbol: '♣', color: 'text-slate-100', border: 'border-slate-500' },
};

interface TrumpSelectionModalProps {
  isOpen: boolean;
  hand: Card[];
  highestBid: number;
  onConfirm: (
    selectionMode: TrumpSelectionMode,
    trumpSuit: Suit | null,
    gameMode: GameMode,
    indicatorCard: Card | null,
    isSingleHand?: boolean
  ) => void;
}

export const TrumpSelectionModal: React.FC<TrumpSelectionModalProps> = ({
  isOpen,
  hand,
  highestBid,
  onConfirm,
}) => {
  // Default to FORWARD_STANDARD
  const [activeTab, setActiveTab] = useState<TrumpSelectionMode>('FORWARD_STANDARD');
  const [selectedCardId, setSelectedCardId] = useState<string>(hand[0]?.id || '');
  const [selectedSuit, setSelectedSuit] = useState<Suit>('spades');
  const [isSingleHand, setIsSingleHand] = useState<boolean>(false);

  if (!isOpen) return null;

  const selectedCard = hand.find((c) => c.id === selectedCardId) || hand[0];
  const forwardJokerRank = selectedCard ? getForwardJokerRank(selectedCard.rank) : 'J';
  const reverseJokerRank = selectedCard ? getReverseJokerRank(selectedCard.rank) : 'A';

  const handleConfirm = () => {
    if (activeTab === 'FORWARD_STANDARD') {
      onConfirm('FORWARD_STANDARD', selectedSuit, 'FORWARD', null, isSingleHand);
    } else if (activeTab === 'REVERSE_MODE') {
      onConfirm('REVERSE_MODE', selectedSuit, 'REVERSE', null, isSingleHand);
    } else if (activeTab === 'FORWARD_JOKER') {
      onConfirm('FORWARD_JOKER', null, 'FORWARD', null, isSingleHand);
    } else if (activeTab === 'REVERSE_JOKER') {
      onConfirm('REVERSE_JOKER', null, 'REVERSE', null, isSingleHand);
    } else if (activeTab === 'SEVENTH_CARD') {
      onConfirm('SEVENTH_CARD', null, 'FORWARD', null, isSingleHand);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-2xl bg-slate-900 border border-amber-500/40 rounded-3xl p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-slate-100 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold border border-amber-400/30">
                Bid Won: {highestBid} Points
              </span>
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Lock className="w-3.5 h-3.5 text-amber-400" /> Secret from opponents
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black font-serif text-amber-400 mt-1">
              Select Trump Suit &amp; Mode
            </h2>
          </div>
        </div>

        {/* 1st Hand Cards Display (Always visible to the bidder while choosing Trump) */}
        <div className="p-3 rounded-2xl bg-slate-950/90 border border-amber-500/30 shadow-inner">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <span>🃏 Your 1st Hand (4 Cards):</span>
            </span>
            <span className="text-[10px] text-slate-400 font-mono">
              Total Points:{' '}
              <strong className="text-emerald-400">
                {hand.reduce((s, c) => s + c.points, 0)} pts
              </strong>
            </span>
          </div>
          <div className="flex justify-center gap-2.5">
            {hand.map((card) => {
              const isSelected =
                (activeTab === 'FORWARD_JOKER' || activeTab === 'REVERSE_JOKER') &&
                selectedCard?.id === card.id;

              return (
                <div
                  key={card.id}
                  onClick={() => {
                    if (activeTab === 'FORWARD_JOKER' || activeTab === 'REVERSE_JOKER') {
                      setSelectedCardId(card.id);
                    }
                  }}
                  className={`flex flex-col items-center gap-1 transition-all ${
                    activeTab === 'FORWARD_JOKER' || activeTab === 'REVERSE_JOKER'
                      ? 'cursor-pointer hover:-translate-y-1'
                      : ''
                  }`}
                >
                  <CardView
                    card={card}
                    size="sm"
                    showPoints={true}
                    isSelected={isSelected}
                  />
                  {(activeTab === 'FORWARD_JOKER' || activeTab === 'REVERSE_JOKER') && isSelected && (
                    <span className="text-[9px] font-black text-amber-400 bg-amber-400/20 px-1.5 py-0.2 rounded-full border border-amber-400/40">
                      Indicator
                    </span>
                  )}
                </div>
              );
            })}
          </div>
          {(activeTab === 'FORWARD_JOKER' || activeTab === 'REVERSE_JOKER') && (
            <p className="text-[10px] text-slate-400 text-center mt-1.5">
              👆 Click any of your 4 cards above to select it as the Joker indicator card.
            </p>
          )}
        </div>

        {/* 5 Mode Selector Tabs */}
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
            Choose Trump Mode:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 sm:gap-2">
            {/* 1. Forward Mode '3' */}
            <button
              type="button"
              onClick={() => setActiveTab('FORWARD_STANDARD')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all text-xs font-bold cursor-pointer ${
                activeTab === 'FORWARD_STANDARD'
                  ? 'bg-emerald-950 border-emerald-400 text-emerald-200 ring-2 ring-emerald-400/40'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" />
              <span className="truncate">Forward '3'</span>
              <span className="text-[9px] opacity-70 font-normal">Card '3'</span>
            </button>

            {/* 2. Reverse Mode '2' */}
            <button
              type="button"
              onClick={() => setActiveTab('REVERSE_MODE')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all text-xs font-bold cursor-pointer ${
                activeTab === 'REVERSE_MODE'
                  ? 'bg-purple-950 border-fuchsia-400 text-fuchsia-200 ring-2 ring-fuchsia-400/40'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <RefreshCcw className="w-3.5 h-3.5 text-fuchsia-400" />
              <span className="truncate">Reverse '2'</span>
              <span className="text-[9px] opacity-70 font-normal">Card '2'</span>
            </button>

            {/* 3. Forward Joker */}
            <button
              type="button"
              onClick={() => setActiveTab('FORWARD_JOKER')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all text-xs font-bold cursor-pointer ${
                activeTab === 'FORWARD_JOKER'
                  ? 'bg-purple-950 border-amber-400 text-amber-200 ring-2 ring-amber-400/40'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="text-sm leading-none">🃏</span>
              <span className="truncate">Fwd Joker</span>
              <span className="text-[9px] opacity-70 font-normal">Forward</span>
            </button>

            {/* 4. Reverse Joker */}
            <button
              type="button"
              onClick={() => setActiveTab('REVERSE_JOKER')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all text-xs font-bold cursor-pointer ${
                activeTab === 'REVERSE_JOKER'
                  ? 'bg-fuchsia-950 border-fuchsia-400 text-fuchsia-200 ring-2 ring-fuchsia-400/40'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="text-sm leading-none">🃏</span>
              <span className="truncate">Rev Joker</span>
              <span className="text-[9px] opacity-70 font-normal">Rev</span>
            </button>

            {/* 5. 7th Card Mode */}
            <button
              type="button"
              onClick={() => setActiveTab('SEVENTH_CARD')}
              className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-all text-xs font-bold cursor-pointer ${
                activeTab === 'SEVENTH_CARD'
                  ? 'bg-amber-950 border-amber-400 text-amber-200 ring-2 ring-amber-400/40'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              <Dice5 className="w-3.5 h-3.5 text-amber-400" />
              <span className="truncate">7th Card</span>
              <span className="text-[9px] opacity-70 font-normal">Mystery Card</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Forward Mode '3' (Standard Trump) */}
        {activeTab === 'FORWARD_STANDARD' && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 animate-in fade-in">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-300 block">
                  Forward Mode (Indicator Card '3')
                </span>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Standard 29 hierarchy: <strong className="text-emerald-300">J &gt; 9 &gt; A &gt; 10 &gt; K &gt; Q &gt; 8 &gt; 7</strong> (Jacks are highest).
                </p>
              </div>
              <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 rounded text-[10px] font-black">
                CARD '3'
              </span>
            </div>

            <span className="text-[11px] font-semibold text-slate-400 block">
              Step 1: Choose Trump Suit:
            </span>
            <div className="grid grid-cols-4 gap-2.5">
              {SUITS.map((suit) => {
                const info = SUIT_DISPLAY[suit];
                const isSelected = selectedSuit === suit;
                const count = hand.filter((c) => c.suit === suit).length;

                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => setSelectedSuit(suit)}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                      isSelected
                        ? `bg-slate-800 ${info.border} ring-2 ring-emerald-400`
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <span className={`text-3xl ${info.color}`}>{info.symbol}</span>
                    <span className="font-bold text-xs text-white">{info.name}</span>
                    <span className="text-[10px] text-slate-400">{count} in hand</span>
                  </button>
                );
              })}
            </div>

            {/* Preview of Trump Card (3 of selected suit) */}
            <div className="p-2.5 rounded-xl bg-slate-950/90 border border-emerald-500/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CardView
                  card={{ id: 'preview-3', suit: selectedSuit, rank: '3', points: 0 }}
                  size="xs"
                />
                <div className="text-xs">
                  <span className="font-bold text-emerald-300 block">Trump Card on Table:</span>
                  <span className="text-slate-300">
                    <strong>{selectedSuit.toUpperCase()} '3'</strong> Card (Forward)
                  </span>
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-400/30">
                Forward 3
              </span>
            </div>
          </div>
        )}

        {/* Tab 2: Reverse Mode '2' */}
        {activeTab === 'REVERSE_MODE' && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-purple-950/30 border border-fuchsia-500/30 animate-in fade-in">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-fuchsia-300 block">
                  Reverse Mode (Indicator Card '2')
                </span>
                <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  Completely inverted ranking: <strong className="text-fuchsia-300">7 &gt; 8 &gt; Q &gt; K &gt; 10 &gt; A &gt; 9 &gt; J</strong>.
                  ⭐ <strong>Sevens (7) are strongest</strong> and Jacks are lowest! Point values remain standard (J is 3p).
                </p>
              </div>
              <span className="px-2 py-0.5 bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/40 rounded text-[10px] font-black">
                CARD '2'
              </span>
            </div>

            <span className="text-[11px] font-semibold text-slate-400 block">
              Step 1: Choose Trump Suit:
            </span>
            <div className="grid grid-cols-4 gap-2.5">
              {SUITS.map((suit) => {
                const info = SUIT_DISPLAY[suit];
                const isSelected = selectedSuit === suit;
                const count = hand.filter((c) => c.suit === suit).length;

                return (
                  <button
                    key={suit}
                    type="button"
                    onClick={() => setSelectedSuit(suit)}
                    className={`p-3 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition cursor-pointer ${
                      isSelected
                        ? `bg-slate-800 ${info.border} ring-2 ring-fuchsia-400`
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <span className={`text-3xl ${info.color}`}>{info.symbol}</span>
                    <span className="font-bold text-xs text-white">{info.name}</span>
                    <span className="text-[10px] text-slate-400">{count} in hand</span>
                  </button>
                );
              })}
            </div>

            {/* Preview of Trump Card (2 of selected suit) */}
            <div className="p-2.5 rounded-xl bg-slate-950/90 border border-fuchsia-500/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CardView
                  card={{ id: 'preview-2', suit: selectedSuit, rank: '2', points: 0 }}
                  size="xs"
                />
                <div className="text-xs">
                  <span className="font-bold text-fuchsia-300 block">Trump Card on Table:</span>
                  <span className="text-slate-300">
                    <strong>{selectedSuit.toUpperCase()} '2'</strong> Card (Reverse)
                  </span>
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 font-bold border border-fuchsia-400/30">
                Reverse 2
              </span>
            </div>
          </div>
        )}

        {/* Tab 3: Forward Joker */}
        {activeTab === 'FORWARD_JOKER' && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-purple-950/40 border border-amber-500/40 animate-in fade-in">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <span className="text-base">🃏</span> Forward Joker Mode (No-Trump)
                </span>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  No suit acts as trump. Card power follows standard Forward ranking (<strong className="text-emerald-300">J &gt; 9 &gt; A &gt; 10 &gt; K &gt; Q &gt; 8 &gt; 7</strong>), and <strong>only the lead suit of the trick can win</strong>!
                </p>
              </div>
              <span className="px-2.5 py-1 bg-amber-500/20 text-amber-200 border border-amber-400/40 rounded-xl text-xs font-black shadow flex items-center gap-1">
                <span>🃏</span> FORWARD
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/90 border border-amber-500/30 flex items-center gap-4">
              <div className="shrink-0">
                <CardView isJokerCard={true} jokerSubtext="Forward" size="md" />
              </div>
              <div className="flex flex-col gap-1.5 text-xs text-slate-200">
                <div className="flex items-center gap-1.5 font-bold text-amber-300">
                  <span>👑 Joker Symbol:</span>
                  <span className="text-lg">🃏</span>
                  <span className="text-xs text-amber-400 underline font-mono">Forward</span>
                </div>
                <div className="text-[11px] text-slate-300 leading-normal space-y-1">
                  <div>• ট্রাম্প কার্ডে 🃏 জোকার সিম্বলের নিচে <strong>Forward</strong> লেখা থাকবে।</div>
                  <div>• কোনো স্যুট ট্রাম্প হবে না — কেবল লিড স্যুট জিতবে (J &gt; 9 &gt; A &gt; 10)।</div>
                  <div>• পয়েন্ট মান অপরিবর্তিত থাকবে (J=3p, 9=2p, A=1p, 10=1p)।</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Reverse Joker */}
        {activeTab === 'REVERSE_JOKER' && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-fuchsia-950/40 border border-fuchsia-500/40 animate-in fade-in">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-fuchsia-300 flex items-center gap-1.5">
                  <span className="text-base">🃏</span> Reverse Joker Mode (No-Trump • Rev)
                </span>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  No suit acts as trump. After reveal, card power follows completely inverted Reverse ranking (<strong className="text-fuchsia-300">7 &gt; 8 &gt; Q &gt; K &gt; 10 &gt; A &gt; 9 &gt; J</strong>), and <strong>only the lead suit can win</strong>!
                </p>
              </div>
              <span className="px-2.5 py-1 bg-fuchsia-500/20 text-fuchsia-200 border border-fuchsia-400/40 rounded-xl text-xs font-black shadow flex items-center gap-1">
                <span>🃏</span> REV
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/90 border border-fuchsia-500/30 flex items-center gap-4">
              <div className="shrink-0">
                <CardView isJokerCard={true} jokerSubtext="Rev" size="md" />
              </div>
              <div className="flex flex-col gap-1.5 text-xs text-slate-200">
                <div className="flex items-center gap-1.5 font-bold text-fuchsia-300">
                  <span>👑 Joker Symbol:</span>
                  <span className="text-lg">🃏</span>
                  <span className="text-xs text-fuchsia-400 underline font-mono">Rev</span>
                </div>
                <div className="text-[11px] text-slate-300 leading-normal space-y-1">
                  <div>• ট্রাম্প কার্ডে 🃏 জোকার সিম্বলের নিচে <strong>Rev</strong> লেখা থাকবে।</div>
                  <div>• রিভিলের পর সেভেন (7) সর্বোচ্চ ও জ্যাক (J) সর্বনিম্ন শক্তি হবে।</div>
                  <div>• কেবল লিড স্যুট জিতবে, পয়েন্ট মান অপরিবর্তিত থাকবে (J=3p, 9=2p)।</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: 7th Card Mode */}
        {activeTab === 'SEVENTH_CARD' && (
          <div className="flex flex-col gap-3 p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 animate-in fade-in">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300 block">
                7th Card Mode (Inspect &amp; Set Trump)
              </span>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                The 2nd batch of 4 cards will be dealt face-down to you. You can click and inspect any 1 of them to set Trump (Forward '3' or Reverse '2').
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-col gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold shrink-0">
                  <Dice5 className="w-5 h-5" />
                </div>
                <div className="text-xs text-slate-200">
                  <strong className="text-amber-300 block">Point Card Rule:</strong>
                  If the inspected card has points (&gt; 0 pts: J, 9, A, 10), the game must proceed!
                </div>
              </div>
              <div className="text-[11px] text-slate-300 pl-2 border-l-2 border-amber-400/50">
                If the inspected card has 0 points (K, Q, 8, 7), you have the choice to either play or <strong>cancel the round (খেলা বাতিল)</strong>!
              </div>
            </div>
          </div>
        )}

        {/* Single Hand Challenge Option */}
        <div
          onClick={() => setIsSingleHand(!isSingleHand)}
          className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none ${
            isSingleHand
              ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-lg shadow-amber-500/10'
              : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base transition-colors shrink-0 ${
                isSingleHand ? 'bg-amber-400 text-slate-950 shadow-md' : 'bg-slate-800 text-slate-400'
              }`}
            >
              <Zap className="w-5 h-5 fill-current" />
            </div>
            <div className="flex flex-col text-left">
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-black text-white">
                  Single Hand Mode (একক হাত)
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                    isSingleHand
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {isSingleHand ? 'Active' : 'Optional'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 leading-tight mt-0.5">
                টিমমেট বসে থাকবে। একাই সবকটি (৮টি) ট্রিক জিতলে{' '}
                <strong className="text-amber-300 font-bold">+৩ পয়েন্ট</strong>। ১টি ট্রিক মিস করলেই{' '}
                <strong className="text-rose-400 font-bold">-৩ পয়েন্ট</strong>।
              </span>
            </div>
          </div>
          <div
            className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all shrink-0 ${
              isSingleHand
                ? 'bg-amber-400 border-amber-400 text-slate-950'
                : 'border-slate-700 bg-slate-900'
            }`}
          >
            {isSingleHand && <Check className="w-4 h-4 stroke-[3]" />}
          </div>
        </div>

        {/* Confirm Button */}
        <button
          type="button"
          onClick={handleConfirm}
          className={`w-full py-3.5 px-4 font-black text-sm rounded-2xl shadow-xl transition active:scale-98 flex items-center justify-center gap-2 cursor-pointer mt-1 ${
            isSingleHand
              ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:from-amber-300 hover:to-yellow-200 text-slate-950 ring-2 ring-amber-300 shadow-amber-400/20'
              : 'bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950'
          }`}
        >
          {isSingleHand ? (
            <>
              <Zap className="w-4 h-4 fill-current text-slate-950 animate-bounce" />
              <span>Start Single Hand Match (+3 / -3 Challenge)</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Confirm Mode &amp; Deal Remaining Cards</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
