import React from 'react';
import { PlayerId, RoundState, TeamId } from '../types/game';
import { RoomConfig } from '../types/multiplayer';
import { calculateRoundGamePoints, getPlayerDisplayName, getPlayerTeam } from '../logic/rules';
import { Award, ArrowRight, CheckCircle2, XCircle, Swords, Flame, Zap, Trophy } from 'lucide-react';

interface RoundEndModalProps {
  isOpen: boolean;
  round: RoundState;
  myPlayerId?: PlayerId;
  roomConfig?: RoomConfig | null;
  onNextRound: () => void;
}

export const RoundEndModal: React.FC<RoundEndModalProps> = ({
  isOpen,
  round,
  roomConfig = null,
  onNextRound,
}) => {
  if (!isOpen) return null;

  const bidderName =
    round.highestBidder !== null
      ? getPlayerDisplayName(round.highestBidder, undefined, roomConfig?.players)
      : 'Bidder';
  const p0Name = getPlayerDisplayName(0, undefined, roomConfig?.players).split(' ')[0];
  const p2Name = getPlayerDisplayName(2, undefined, roomConfig?.players).split(' ')[0];
  const p1Name = getPlayerDisplayName(1, undefined, roomConfig?.players).split(' ')[0];
  const p3Name = getPlayerDisplayName(3, undefined, roomConfig?.players).split(' ')[0];
  const isBidderTeam0 = round.biddingTeam === 0;
  const bidderPoints = isBidderTeam0 ? round.roundScore.team0Points : round.roundScore.team1Points;
  const bidderPits = isBidderTeam0 ? round.roundScore.team0Pits : round.roundScore.team1Pits;
  const target = round.effectiveTarget;
  const multiplier = round.doubling.multiplier;

  const singleHandPlayerId = round.singleHandPlayerId ?? round.highestBidder ?? 0;
  const singleHandName = getPlayerDisplayName(singleHandPlayerId, undefined, roomConfig?.players);
  const singleHandTeam = getPlayerTeam(singleHandPlayerId);
  const singleHandWon = round.isSingleHand
    ? round.tricks.length === 8 && round.tricks.every((t) => t.winnerPlayerId === singleHandPlayerId)
    : undefined;

  const roundResult = calculateRoundGamePoints(
    bidderPoints,
    target,
    multiplier,
    bidderPits,
    round.isSingleHand,
    singleHandWon
  );

  const scoringTeam = round.isSingleHand ? singleHandTeam : (round.biddingTeam ?? 0);

  const targetMet = roundResult.bidderWon;
  const delta = roundResult.gamePointsDelta;

  const title = round.isSingleHand
    ? targetMet
      ? 'Single Hand Victory!'
      : 'Single Hand Failed!'
    : roundResult.isAllTricksBonus
    ? 'All 8 Tricks Bonus!'
    : targetMet
    ? 'Target Achieved!'
    : 'Target Failed (Set)!';

  const subtitle = round.isSingleHand
    ? targetMet
      ? 'Won all 8 tricks alone (+3 Game Points)!'
      : 'Missed winning all 8 tricks (-3 Game Points).'
    : roundResult.isAllTricksBonus
    ? 'Won all 8 pits! Awarded +2 Game Points instead of +1.'
    : targetMet
    ? `Target of ${target} pts successfully reached.`
    : `Failed to reach target of ${target} pts.`;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-slate-900 border-2 border-slate-700 rounded-3xl p-6 shadow-2xl flex flex-col gap-5 text-slate-100 animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold ${
                targetMet
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-400/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-400/30'
              }`}
            >
              {round.isSingleHand ? (
                targetMet ? <Trophy className="w-6 h-6 text-amber-400" /> : <XCircle className="w-6 h-6" />
              ) : targetMet ? (
                <CheckCircle2 className="w-6 h-6" />
              ) : (
                <XCircle className="w-6 h-6" />
              )}
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                {round.isSingleHand ? 'Single Hand Challenge' : 'Round Finished'}
              </span>
              <h2 className="text-xl font-black font-serif text-white">
                {title}
              </h2>
              <p className="text-[11px] text-slate-400 font-medium">{subtitle}</p>
            </div>
          </div>

          {round.isSingleHand ? (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-400/30 text-xs font-black flex items-center gap-1">
              <Zap className="w-3.5 h-3.5 fill-current" />
              SOLO 8-PIT
            </span>
          ) : multiplier > 1 && (
            <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-400/30 text-xs font-black flex items-center gap-1">
              {multiplier === 2 ? <Swords className="w-3.5 h-3.5" /> : <Flame className="w-3.5 h-3.5" />}
              {multiplier}X STAKES
            </span>
          )}
        </div>

        {/* Score comparison card */}
        <div className="grid grid-cols-2 gap-3">
          {/* Team 1 */}
          <div
            className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center ${
              round.biddingTeam === 0
                ? 'bg-sky-950/40 border-sky-500/40'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <span className="text-[10px] font-bold text-sky-400 uppercase tracking-wider">
              Team 1 ({p0Name} &amp; {p2Name})
            </span>
            <span className="text-3xl font-black text-white mt-1">
              {round.roundScore.team0Points}
              <span className="text-xs font-normal text-slate-400"> / 28 pts</span>
            </span>
            {round.biddingTeam === 0 && (
              <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                Bidder (Target: {target})
              </span>
            )}
          </div>

          {/* Team 2 */}
          <div
            className={`p-4 rounded-2xl border flex flex-col items-center justify-center text-center ${
              round.biddingTeam === 1
                ? 'bg-rose-950/40 border-rose-500/40'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <span className="text-[10px] font-bold text-rose-400 uppercase tracking-wider">
              Team 2 ({p1Name} &amp; {p3Name})
            </span>
            <span className="text-3xl font-black text-white mt-1">
              {round.roundScore.team1Points}
              <span className="text-xs font-normal text-slate-400"> / 28 pts</span>
            </span>
            {round.biddingTeam === 1 && (
              <span className="mt-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                Bidder (Target: {target})
              </span>
            )}
          </div>
        </div>

        {/* Outcome details */}
        <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-slate-800 text-xs flex flex-col gap-1.5">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">
              {round.isSingleHand ? 'Single Hand Player:' : 'Bidding Team:'}
            </span>
            <span className="font-bold text-amber-300">
              {round.isSingleHand
                ? `${singleHandName} (Team ${singleHandTeam + 1})`
                : `${bidderName} (${round.biddingTeam === 0 ? 'Team 1' : 'Team 2'})`}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Mode Played:</span>
            <span className="font-bold text-purple-300">
              {round.gameMode === 'REVERSE' ? '⚡ Reverse Mode (Indicator 2)' : '✨ Forward Mode (Indicator 3)'}
            </span>
          </div>
          {round.isSingleHand ? (
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Challenge Mode:</span>
              <span className="font-bold text-amber-300 flex items-center gap-1">
                <Zap className="w-3 h-3 fill-current" />
                <span>Single Hand (Solo 8-Trick Challenge)</span>
              </span>
            </div>
          ) : roundResult.isAllTricksBonus ? (
            <div className="flex justify-between items-center">
              <span className="text-slate-400">Special Bonus:</span>
              <span className="font-bold text-yellow-300 flex items-center gap-1">
                <Award className="w-3.5 h-3.5" />
                <span>All 8 Tricks Bonus (+2 Game Points)</span>
              </span>
            </div>
          ) : null}
          <div className="flex justify-between items-center pt-1 border-t border-slate-800">
            <span className="text-slate-300 font-bold">Game Points Delta:</span>
            <span
              className={`text-sm font-black ${
                targetMet ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {targetMet ? `+${delta}` : delta} for Team {scoringTeam + 1}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onNextRound}
          className="w-full py-3.5 px-4 bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 font-black text-sm rounded-xl shadow-lg transition active:scale-95 flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Deal Next Round</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
