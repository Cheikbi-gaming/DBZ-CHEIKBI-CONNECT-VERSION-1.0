import React, { useState } from 'react';
import { ArrowLeft, Award, CheckCircle2, Coins, Trophy } from 'lucide-react';
import { ACHIEVEMENTS, CHALLENGE_MISSIONS, getMissionProgress } from '../game/missionsCatalog';
import { soundEngine } from '../game/SoundEngine';
import { MissionChallenge, SaveData } from '../game/types';

interface MissionsScreenProps {
  saveData: SaveData;
  onBack: () => void;
  onClaimMission: (mission: MissionChallenge) => void;
  onEquipTitle: (title: string) => void;
}

export const MissionsScreen: React.FC<MissionsScreenProps> = ({
  saveData,
  onBack,
  onClaimMission,
  onEquipTitle,
}) => {
  const [tab, setTab] = useState<'missions' | 'achievements'>('missions');

  return (
    <div className="w-full h-full overflow-y-auto bg-[#070B14] text-slate-100 p-4 sm:p-6">
      <div className="max-w-6xl mx-auto flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                onBack();
              }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 border border-white/10 hover:bg-slate-800 text-xs font-semibold"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </button>
            <div>
              <div className="text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold">
                Rewards & Progression
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                MISSIONS & ACHIEVEMENTS
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-amber-500/35 rounded-lg px-3.5 py-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono-num text-sm font-bold text-amber-300">
              {saveData.coins.toLocaleString()} Zeni
            </span>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              setTab('missions');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'missions'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 border border-white/10 text-slate-300'
            }`}
          >
            <Trophy className="w-4 h-4" />
            Challenge Missions
          </button>
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              setTab('achievements');
            }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              tab === 'achievements'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 border border-white/10 text-slate-300'
            }`}
          >
            <Award className="w-4 h-4" />
            Achievements ({saveData.unlockedAchievements.length}/{ACHIEVEMENTS.length})
          </button>
        </div>

        {tab === 'missions' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {CHALLENGE_MISSIONS.map((m) => {
              const progress = getMissionProgress(m, saveData);
              const pct = Math.min(100, Math.round((progress / m.target) * 100));
              const claimed = saveData.claimedChallengeMissions.includes(m.id);
              const ready = !claimed && progress >= m.target;
              return (
                <div
                  key={m.id}
                  className="rounded-xl border border-white/10 bg-slate-900/80 p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-bold text-base text-white">{m.title}</h3>
                      <span className="font-mono-num text-xs text-amber-300 font-bold shrink-0">
                        +{m.coinReward} Z · +{m.xpReward} XP
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{m.description}</p>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-mono-num text-slate-300 mb-1">
                      <span>Progress</span>
                      <span>
                        {Math.min(progress, m.target)} / {m.target}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-950 overflow-hidden border border-white/10">
                      <div
                        className={`h-full ${ready || claimed ? 'bg-emerald-400' : 'bg-sky-400'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    {claimed ? (
                      <span className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        Claimed
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => {
                          soundEngine.playTransform();
                          onClaimMission(m);
                        }}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold ${
                          ready
                            ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {ready ? 'Claim Reward' : 'In Progress'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = saveData.unlockedAchievements.includes(ach.id) || ach.check(saveData);
              const equipped = saveData.activeTitle === ach.titleReward;
              return (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-4 flex items-center justify-between gap-3 ${
                    unlocked
                      ? 'bg-amber-500/10 border-amber-400/40'
                      : 'bg-slate-900/70 border-white/10 opacity-75'
                  }`}
                >
                  <div>
                    <div className="font-display font-bold text-base text-white">{ach.title}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{ach.description}</div>
                    <div className="text-[11px] text-amber-300 mt-1.5">
                      Reward: <span className="font-mono-num">+{ach.coinReward} Zeni</span> · Title:{' '}
                      <strong>{ach.titleReward}</strong>
                    </div>
                  </div>

                  {unlocked ? (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuClick();
                        onEquipTitle(ach.titleReward);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 ${
                        equipped
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                      }`}
                    >
                      {equipped ? 'Equipped' : 'Equip Title'}
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500 font-semibold shrink-0">Locked</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
