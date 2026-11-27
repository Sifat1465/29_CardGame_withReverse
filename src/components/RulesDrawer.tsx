import React from 'react';
import { X, Sparkles, RefreshCcw, Crown, Dice5, Award, Layers } from 'lucide-react';

interface RulesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const RulesDrawer: React.FC<RulesDrawerProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex justify-end">
      <div className="w-full max-w-xl h-full bg-slate-900 border-l border-slate-700 p-6 overflow-y-auto flex flex-col gap-6 text-slate-100 shadow-2xl animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold font-serif">
              29
            </div>
            <div>
              <h2 className="text-xl font-black font-serif text-white">29 Card Game Rules</h2>
              <p className="text-xs text-slate-400">South Asian Classic with Joker &amp; 7th Card Modes</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1. Players & Deck */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> 1. Players &amp; Deck
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            • 4 players in 2 fixed partnerships: <strong>Player 1 &amp; 3 (Team 1)</strong> vs.{' '}
            <strong>Player 2 &amp; 4 (Team 2)</strong>, seated opposite each other.
            <br />
            • Standard 32-card deck: <strong>J, 9, A, 10, K, Q, 8, 7</strong> of all 4 suits.
            <br />
            • Total round points = <strong>28 points</strong> (J=3, 9=2, A=1, 10=1, K/Q/8/7=0).
          </p>
        </div>

        {/* 2. Constant Card Points */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400" /> 2. Constant Card Points
          </h3>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-extrabold text-amber-400 text-sm">Jack (J)</div>
              <div className="font-bold text-white text-base">3 pts</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-extrabold text-amber-400 text-sm">Nine (9)</div>
              <div className="font-bold text-white text-base">2 pts</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-extrabold text-amber-400 text-sm">Ace (A)</div>
              <div className="font-bold text-white text-base">1 pt</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-extrabold text-amber-400 text-sm">Ten (10)</div>
              <div className="font-bold text-white text-base">1 pt</div>
            </div>
          </div>
          <p className="text-xs text-slate-400">
            • K, Q, 8, 7 = 0 points. Total round points = 28 points.
          </p>
        </div>

        {/* 3. Trump / Joker Modes (Chosen by Highest Bidder) */}
        <div className="flex flex-col gap-3 p-4 rounded-2xl bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 border-2 border-amber-500/40 shadow-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Crown className="w-4 h-4 text-amber-400" /> 3. Trump / Joker Modes (Chosen by Highest Bidder)
            </h3>
          </div>

          <div className="flex flex-col gap-2.5 text-xs text-slate-300">
            {/* Forward Joker */}
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
              <span className="font-bold text-emerald-300 block mb-0.5">
                • Forward Joker Mode:
              </span>
              <p className="leading-relaxed text-[11px]">
                The bidder selects a card face-down as the indicator. When revealed, the card{' '}
                <strong>immediately higher in the game's rank hierarchy</strong> of the same suit
                becomes the highest power card/Trump for the round (Rank order: J &gt; 9 &gt; A &gt; 10 &gt; K &gt; Q &gt; 8 &gt; 7; e.g., if 9 is revealed, <strong>J is the Forward Joker</strong>).
              </p>
            </div>

            {/* Reverse Joker */}
            <div className="p-3 rounded-xl bg-fuchsia-950/40 border border-fuchsia-500/30">
              <span className="font-bold text-fuchsia-300 block mb-0.5">
                • Reverse Joker Mode:
              </span>
              <p className="leading-relaxed text-[11px]">
                The bidder selects a card face-down as the indicator. When revealed, the card{' '}
                <strong>immediately lower in rank</strong> of the same suit becomes the highest power
                card/Trump (e.g., if 9 is revealed, <strong>A is the Reverse Joker</strong>).
              </p>
            </div>

            {/* 7th Card Mode */}
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30">
              <span className="font-bold text-amber-300 block mb-0.5">
                • 7th Card Mode:
              </span>
              <p className="leading-relaxed text-[11px]">
                Instead of choosing from hand, the <strong>7th card dealt to the bidder</strong>{' '}
                automatically becomes the secret Trump suit/card, which is revealed when a player cannot follow the lead suit and asks to reveal the Trump.
              </p>
            </div>
          </div>
        </div>

        {/* 4. Trump Reveal & Marriage Rule */}
        <div className="flex flex-col gap-2 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-400" /> 4. Trump Reveal &amp; Marriage Rule
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            • <strong>Trump Reveal</strong>: The Trump/Joker remains hidden until a player has no cards of the led suit and requests to reveal the Trump.
            <br />
            • <strong>Marriage Rule (King &amp; Queen of Trump Suit)</strong>: Once the Trump is revealed, check who holds both the King (K) and Queen (Q) of the active Trump suit:
          </p>
          <div className="flex flex-col gap-1.5 pl-3 border-l-2 border-amber-500/50 text-[11px] text-slate-300">
            <div>
              • <strong>Bidding Team (Bidder or Teammate)</strong>: Target bid is reduced by 4 points (Target = Bid - 4), subject to a <strong>minimum target floor of 16</strong> (e.g., if Bid was 21, new Target is 17; if Bid was 18, new Target is 16).
            </div>
            <div>
              • <strong>Opponent Team</strong>: Bidding Team's target bid is increased by 4 points (Target = Bid + 4), capped at a <strong>maximum of 28</strong> (e.g., if Bid was 20, new Target is 24; if Bid was 26, new Target is 28).
            </div>
            <div className="text-[10px] text-slate-400 italic">
              (Note: Marriage only triggers if the player holds both K and Q of Trump at the time of or after the Trump is revealed).
            </div>
          </div>
        </div>

        {/* 5. Scoring & Match Winning */}
        <div className="flex flex-col gap-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-400" /> 5. Scoring &amp; Match Win
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            • If bidding team achieves their target: <strong>+1 Game Point</strong> (+2 if Doubled, +4
            if Redoubled).
            <br />
            • If bidding team fails: <strong>-1 Game Point</strong> (-2 if Doubled, -4 if Redoubled).
            <br />• First team to reach <strong>+6 Game Points wins the match</strong> (or -6 loses).
          </p>
        </div>
      </div>
    </div>
  );
};
