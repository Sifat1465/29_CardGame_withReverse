import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { MatchScore, TeamId } from '../types/game';
import { Trophy, RotateCcw, Award } from 'lucide-react';
import { sounds } from '../logic/sound';

interface GameOverModalProps {
  isOpen: boolean;
  winningTeam: TeamId | null;
  matchScore: MatchScore;
  onPlayAgain: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  winningTeam,
  matchScore,
  onPlayAgain,
}) => {
  useEffect(() => {
    if (isOpen) {
      sounds.playVictory();
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  }, [isOpen]);

  if (!isOpen || winningTeam === null) return null;

  const isHumanWinner = winningTeam === 0;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border-2 border-amber-400 rounded-3xl p-6 shadow-2xl flex flex-col items-center text-center gap-5 text-slate-100 animate-in zoom-in-95 duration-300">
        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center text-slate-950 shadow-xl shadow-amber-500/30 animate-bounce">
          <Trophy className="w-10 h-10" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-400 block mb-1">
            Match Finished!
          </span>
          <h2 className="text-3xl font-black font-serif text-white">
            {isHumanWinner ? 'VICTORY!' : 'TEAM 2 WINS!'}
          </h2>
          <p className="text-sm text-slate-300 mt-1">
            {isHumanWinner
              ? 'Congratulations! You and Partner North (Team 1) won the match!'
              : 'Opponents East & West (Team 2) reached the target game points.'}
          </p>
        </div>

        {/* Final Game Scoreboard */}
        <div className="w-full p-4 rounded-2xl bg-slate-950 border border-slate-800 flex justify-around items-center">
          <div className="flex flex-col items-center">
            <span className="text-xs font-bold text-sky-400 uppercase">Team 1 (You &amp; P3)</span>
            <span className="text-3xl font-black text-white mt-1">
              {matchScore.team0GamePoints > 0 ? `+${matchScore.team0GamePoints}` : matchScore.team0GamePoints}
            </span>
          </div>

          <div className="text-xl font-bold text-slate-600">vs</div>

          <div className="flex flex-col items-center">
            <span className="text-xs font-bold text-rose-400 uppercase">Team 2 (P2 &amp; P4)</span>
            <span className="text-3xl font-black text-white mt-1">
              {matchScore.team1GamePoints > 0 ? `+${matchScore.team1GamePoints}` : matchScore.team1GamePoints}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onPlayAgain}
          className="w-full py-4 px-6 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-base rounded-2xl shadow-xl transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          Play New Match
        </button>
      </div>
    </div>
  );
};
