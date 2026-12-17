import React from 'react';
import { Award, CheckCircle2, Play, RotateCcw, Settings, Star, Wrench, X } from 'lucide-react';
import { getCareerTitle, xpForLevel } from '../data/missions';
import { MissionSummary, SaveGameData } from '../types/game';

interface PauseModalProps {
  saveData: SaveGameData;
  onResume: () => void;
  onOpenGarage: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  onExitToMenu: () => void;
  onClaimGoal: (goalId: string) => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  saveData,
  onResume,
  onOpenGarage,
  onOpenMap,
  onOpenSettings,
  onExitToMenu,
  onClaimGoal,
}) => {
  const isHi = saveData.settings.language === 'hi';
  const tier = getCareerTitle(saveData.level);
  const nextLvlXp = xpForLevel(saveData.level + 1);
  const currLvlXp = xpForLevel(saveData.level);
  const xpPct = Math.min(
    100,
    Math.round(((saveData.xp - currLvlXp) / Math.max(1, nextLvlXp - currLvlXp)) * 100),
  );

  return (
    <div className="fixed inset-0 z-30 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#12151d] border border-white/15 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              {isHi ? 'गेम पॉज़' : 'Game Paused'}
            </h2>
            <p className="text-xs text-slate-400">
              Level {saveData.level} · {isHi ? tier.titleHi : tier.title} · ₹
              {saveData.moneyInr.toLocaleString('en-IN')}
            </p>
          </div>
          <button
            onClick={onResume}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 grid md:grid-cols-2 gap-6 max-h-[75vh] overflow-y-auto">
          {/* Left: Navigation Actions */}
          <div className="flex flex-col gap-2.5">
            <button
              onClick={onResume}
              className="flex items-center justify-center gap-2 py-3 rounded-lg bg-[#f5b800] hover:bg-[#ffca28] text-black font-bold text-sm cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{isHi ? 'ड्राइविंग जारी रखें' : 'Resume Driving'}</span>
            </button>
            <button
              onClick={onOpenGarage}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>{isHi ? 'टैक्सी गैराज और शोरूम' : 'Taxi Garage & Showroom'}</span>
            </button>
            <button
              onClick={onOpenMap}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              <Award className="w-4 h-4 text-sky-400" />
              <span>{isHi ? 'मुंबई मैप' : 'Mumbai City Map'}</span>
            </button>
            <button
              onClick={onOpenSettings}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-100 text-sm font-semibold cursor-pointer"
            >
              <Settings className="w-4 h-4 text-slate-300" />
              <span>{isHi ? 'सेटिंग्स' : 'Settings'}</span>
            </button>
            <button
              onClick={onExitToMenu}
              className="mt-2 flex items-center gap-2.5 px-4 py-2.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-sm font-semibold cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isHi ? 'मुख्य मेनू' : 'Main Menu'}</span>
            </button>
          </div>

          {/* Right: Career Stats & Daily Goals */}
          <div className="flex flex-col gap-4">
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">XP Progress</span>
                <span className="font-mono-num text-[#f5b800]">
                  {saveData.xp} / {nextLvlXp} XP
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div className="h-full bg-[#f5b800]" style={{ width: `${xpPct}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="bg-white/5 rounded-lg p-2.5">
                <div className="text-slate-400">Rides Done</div>
                <div className="font-mono-num font-bold text-white text-base">
                  {saveData.stats.totalRidesCompleted}
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-2.5">
                <div className="text-slate-400">Total Distance</div>
                <div className="font-mono-num font-bold text-white text-base">
                  {saveData.stats.totalDistanceKm.toFixed(1)} km
                </div>
              </div>
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-300 mb-2">Daily Goals</div>
              <div className="flex flex-col gap-2">
                {saveData.dailyGoals.map((dg) => {
                  const done = dg.progress >= dg.target;
                  return (
                    <div
                      key={dg.id}
                      className="flex items-center justify-between gap-2 bg-white/5 rounded-lg px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="text-slate-200 truncate">
                          {isHi ? dg.labelHi : dg.label}
                        </div>
                        <div className="text-slate-400 font-mono-num">
                          {Math.min(dg.progress, dg.target)} / {dg.target} · +₹{dg.rewardInr}
                        </div>
                      </div>
                      {dg.claimed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      ) : done ? (
                        <button
                          onClick={() => onClaimGoal(dg.id)}
                          className="px-2.5 py-1 rounded bg-emerald-500 text-black font-bold shrink-0 cursor-pointer"
                        >
                          Claim
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface MissionResultModalProps {
  summary: MissionSummary;
  onContinue: () => void;
}

export const MissionResultModal: React.FC<MissionResultModalProps> = ({ summary, onContinue }) => {
  return (
    <div className="fixed inset-0 z-30 bg-black/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#12151d] border border-[#f5b800]/40 rounded-xl p-6 shadow-2xl">
        <div className="text-xs font-semibold text-[#f5b800] tracking-wider uppercase">
          Ride Completed · Meter Receipt
        </div>
        <h2 className="font-display text-2xl font-bold text-white mt-1">{summary.title}</h2>
        <div className="text-xs text-slate-400 mt-0.5">
          {summary.pickupName} → {summary.dropName} · {summary.passengerCategory}
        </div>

        <div className="flex items-center gap-1 mt-3">
          {[1, 2, 3, 4, 5].map((s) => (
            <Star
              key={s}
              className={`w-4 h-4 ${
                s <= summary.rating ? 'text-[#f5b800] fill-[#f5b800]' : 'text-slate-600'
              }`}
            />
          ))}
        </div>

        <div className="mt-4 space-y-2 text-sm border-t border-b border-white/10 py-3.5">
          <div className="flex justify-between text-slate-300">
            <span>Base Meter Fare</span>
            <span className="font-mono-num">₹{summary.baseFare}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Distance Bonus</span>
            <span className="font-mono-num">₹{summary.distanceBonus}</span>
          </div>
          <div className="flex justify-between text-slate-300">
            <span>Passenger Tip</span>
            <span className="font-mono-num text-emerald-400">+₹{summary.tipAmount}</span>
          </div>
          {summary.safeDrivingBonus > 0 && (
            <div className="flex justify-between text-slate-300">
              <span>Safe Driving Bonus</span>
              <span className="font-mono-num text-emerald-400">+₹{summary.safeDrivingBonus}</span>
            </div>
          )}
          {summary.weatherNightBonus > 0 && (
            <div className="flex justify-between text-slate-300">
              <span>Monsoon / Night Bonus</span>
              <span className="font-mono-num text-sky-400">+₹{summary.weatherNightBonus}</span>
            </div>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-400">Total Earned</div>
            <div className="font-display text-3xl font-bold text-emerald-400 font-mono-num">
              ₹{summary.totalEarned.toLocaleString('en-IN')}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Career XP</div>
            <div className="font-mono-num text-lg font-bold text-[#f5b800]">
              +{summary.xpEarned} XP
            </div>
          </div>
        </div>

        {summary.leveledUpTo && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-[#f5b800]/15 border border-[#f5b800]/40 text-xs font-semibold text-[#f5b800]">
            Level Up! Reached Level {summary.leveledUpTo} — {getCareerTitle(summary.leveledUpTo).title}
          </div>
        )}

        <button
          onClick={onContinue}
          className="mt-5 w-full py-3 rounded-lg bg-[#f5b800] hover:bg-[#ffca28] text-black font-bold text-sm cursor-pointer"
        >
          Back to Mumbai Streets
        </button>
      </div>
    </div>
  );
};
