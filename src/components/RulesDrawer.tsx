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
              <Crown className="w-4 h-4 text-amber-400" /> 3. Trump Modes &amp; Card Hierarchy
            </h3>
          </div>

          <div className="flex flex-col gap-2.5 text-xs text-slate-300">
            {/* Forward Mode */}
            <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30">
              <span className="font-bold text-emerald-300 block mb-0.5">
                • Forward Mode (Standard - Indicator '3'):
              </span>
              <p className="leading-relaxed text-[11px]">
                Standard hierarchy: <strong>J &gt; 9 &gt; A &gt; 10 &gt; K &gt; Q &gt; 8 &gt; 7</strong> (Jacks are highest). The selected suit acts as Trump.
              </p>
            </div>

            {/* Reverse Mode */}
            <div className="p-3 rounded-xl bg-purple-950/40 border border-fuchsia-500/30">
              <span className="font-bold text-fuchsia-300 block mb-0.5">
                • Reverse Mode (Inverted - Indicator '2'):
              </span>
              <p className="leading-relaxed text-[11px]">
                Completely inverted hierarchy: <strong>7 &gt; 8 &gt; Q &gt; K &gt; 10 &gt; A &gt; 9 &gt; J</strong>. Sevens (7) are highest power, Jacks are lowest! Selected suit acts as Trump. Card points remain constant (J is still 3p).
              </p>
            </div>

            {/* Joker Mode */}
            <div className="p-3 rounded-xl bg-purple-950/50 border border-amber-500/40">
              <span className="font-bold text-amber-300 block mb-0.5 flex items-center gap-1">
                <span>🃏</span> Joker Mode (No-Trump):
              </span>
              <p className="leading-relaxed text-[11px]">
                <strong>No suit acts as trump.</strong> Card power follows standard Forward ranking (<strong>J &gt; 9 &gt; A &gt; 10 &gt; K &gt; Q &gt; 8 &gt; 7</strong>), and <strong>only the lead suit of the trick can win</strong>! Cards of other suits cannot win the trick.
              </p>
            </div>

            {/* 7th Card Mode */}
            <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30">
              <span className="font-bold text-amber-300 block mb-0.5">
                • 7th Card Mode:
              </span>
              <p className="leading-relaxed text-[11px]">
                The bidder inspects only 1 of their second batch of 4 cards to set Trump (Forward '3' or Reverse '2'). If the other 7 cards have 0 points, the round can be cancelled.
              </p>
            </div>
          </div>
        </div>

        {/* 4. Trump Reveal & Mandatory Trump Play Rule */}
        <div className="flex flex-col gap-2 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
          <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Crown className="w-4 h-4 text-amber-400" /> 4. Trump Reveal &amp; Mandatory Play Rule
          </h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            • <strong>Trump Reveal</strong>: When a player cannot follow the led suit, they may choose to reveal the hidden Trump.
            <br />
            • <strong>Mandatory Trump on Reveal</strong>: The specific player who reveals the hidden trump <strong>MUST play a trump card on that exact turn</strong> (if they hold at least one trump card in hand).
            <br />
            • <strong>Optional on Subsequent Turns</strong>: For all subsequent turns after the reveal (including for the player who revealed it), playing a trump card when void in the lead suit is <strong>optional</strong> (players can play any card they want).
            <br />
            • <strong>Marriage Rule (King &amp; Queen of Trump Suit)</strong>: Once Trump is revealed, if held by Bidding Team, target reduces by 4 (floor 16); if held by Opponent Team, target increases by 4 (cap 28). In Joker Mode, Marriage does not apply.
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
