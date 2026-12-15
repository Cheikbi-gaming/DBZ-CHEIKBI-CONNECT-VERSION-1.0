import React, { useState } from 'react';
import { ArrowLeft, FolderOpen, LogOut, RotateCcw, Save, Trash2, User } from 'lucide-react';
import { getCharacterById } from '../game/characters';
import { hasSaveSlot, loadSaveSlot } from '../game/saveSystem';
import { soundEngine } from '../game/SoundEngine';
import { SaveData } from '../game/types';

interface ProfileSaveScreenProps {
  mode: 'profile' | 'save_load' | 'exit';
  saveData: SaveData;
  onBack: () => void;
  onRenamePlayer: (name: string) => void;
  onSaveCurrent: () => void;
  onSwitchSlot: (slotId: number) => void;
  onResetSlot: (slotId: number) => void;
}

export const ProfileSaveScreen: React.FC<ProfileSaveScreenProps> = ({
  mode,
  saveData,
  onBack,
  onRenamePlayer,
  onSaveCurrent,
  onSwitchSlot,
  onResetSlot,
}) => {
  const [nameDraft, setNameDraft] = useState(saveData.playerName);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [confirmResetSlot, setConfirmResetSlot] = useState<number | null>(null);

  if (mode === 'exit') {
    return (
      <div className="w-full h-full bg-[#060911] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-amber-400/35 bg-slate-900 p-7 text-center flex flex-col gap-4">
          <div className="mx-auto w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
            <LogOut className="w-6 h-6" />
          </div>
          <h2 className="font-display text-2xl font-bold text-white">Progress Saved Safely</h2>
          <p className="text-sm text-slate-300">
            Your fighters, Story Mode sagas, Shop unlocks, and Zeni on Save Slot{' '}
            <strong className="font-mono-num text-amber-300">{saveData.slotId}</strong> are stored
            locally. You can close this tab anytime or jump back into DBZ Cheikbi Connect.
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.playMenuClick();
              onBack();
            }}
            className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm"
          >
            Return to Main Menu
          </button>
        </div>
      </div>
    );
  }

  const totalMatches = saveData.stats.totalWins + saveData.stats.totalLosses;
  const winRate =
    totalMatches > 0 ? Math.round((saveData.stats.totalWins / totalMatches) * 100) : 0;

  return (
    <div className="w-full h-full overflow-y-auto bg-[#070B14] text-slate-100 p-4 sm:p-6">
      <div className="max-w-5xl mx-auto flex flex-col gap-5">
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
              <div className="text-[11px] uppercase tracking-[0.22em] text-sky-400 font-semibold">
                {mode === 'profile' ? 'Warrior Records & Stats' : '3-Slot Local Storage'}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                {mode === 'profile' ? 'PLAYER PROFILE' : 'SAVE & LOAD SLOTS'}
              </h2>
            </div>
          </div>

          {statusMsg && (
            <span className="text-xs font-semibold text-emerald-400">{statusMsg}</span>
          )}
        </div>

        {mode === 'profile' ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div className="md:col-span-5 rounded-xl border border-white/10 bg-slate-900/80 p-5 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
                  <User className="w-6 h-6" />
                </div>
                <div>
                  <div className="font-display text-xl font-bold text-white">
                    {saveData.playerName}
                  </div>
                  <div className="text-xs text-amber-300">{saveData.activeTitle}</div>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={18}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  className="flex-1 bg-slate-950 border border-white/15 rounded-lg px-3 py-2 text-xs text-white"
                  placeholder="Enter warrior name"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = nameDraft.trim() || 'Z-Warrior';
                    onRenamePlayer(clean);
                    setStatusMsg('Warrior name updated!');
                    soundEngine.playMenuClick();
                  }}
                  className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold"
                >
                  Rename
                </button>
              </div>

              <div className="text-xs text-slate-400 border-t border-white/10 pt-3">
                Active Slot: <strong className="font-mono-num text-white">Slot {saveData.slotId}</strong> ·
                Last Saved: {new Date(saveData.updatedAt).toLocaleString()}
              </div>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Total Wins', value: saveData.stats.totalWins },
                { label: 'Total Losses', value: saveData.stats.totalLosses },
                { label: 'Win Rate', value: `${winRate}%` },
                { label: 'Highest Combo', value: `${saveData.stats.highestCombo} Hits` },
                { label: 'Transformations', value: saveData.stats.totalTransformations },
                { label: 'Story Cleared', value: saveData.completedStoryMissions.length },
                { label: 'Boss Rush Best', value: `Wave ${saveData.stats.bossRushBest}` },
                { label: 'Survival Best', value: `Wave ${saveData.stats.survivalBest}` },
                { label: 'Zeni Balance', value: saveData.coins.toLocaleString() },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-white/10 bg-slate-900/80 p-3.5"
                >
                  <div className="text-[11px] text-slate-400">{s.label}</div>
                  <div className="font-mono-num text-lg font-bold text-white mt-1">{s.value}</div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[1, 2, 3].map((slotId) => {
              const exists = hasSaveSlot(slotId);
              const data = slotId === saveData.slotId ? saveData : loadSaveSlot(slotId);
              const isActive = slotId === saveData.slotId;
              return (
                <div
                  key={slotId}
                  className={`rounded-xl border p-5 flex flex-col justify-between gap-4 ${
                    isActive
                      ? 'bg-amber-500/10 border-amber-400/60'
                      : 'bg-slate-900/80 border-white/10'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-lg text-white">
                        Save Slot {slotId}
                      </span>
                      {isActive && (
                        <span className="text-[11px] font-bold text-emerald-400">Active</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      {exists || isActive ? (
                        <>
                          <div>
                            {data.playerName} · {data.activeTitle}
                          </div>
                          <div className="font-mono-num text-amber-300 mt-1">
                            {data.coins.toLocaleString()} Zeni · {data.completedStoryMissions.length}{' '}
                            Story Cleared
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1">
                            Roster: {data.unlockedStoryCharacters.length} Story +{' '}
                            {data.purchasedShopCharacters.length} Shop · Lead:{' '}
                            {getCharacterById(data.unlockedStoryCharacters[0] ?? 'goku').name}
                          </div>
                        </>
                      ) : (
                        <div className="text-slate-500 mt-2">Empty Save Slot</div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    {isActive ? (
                      <button
                        type="button"
                        onClick={() => {
                          onSaveCurrent();
                          soundEngine.playMenuClick();
                          setStatusMsg(`Saved to Slot ${slotId}!`);
                        }}
                        className="w-full py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Save Progress Now
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          onSwitchSlot(slotId);
                          soundEngine.playMenuClick();
                          setStatusMsg(`Loaded Slot ${slotId}!`);
                        }}
                        className="w-full py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        {exists ? 'Load This Slot' : 'Start New Save Here'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setConfirmResetSlot(slotId)}
                      className="w-full py-1.5 rounded-lg bg-slate-950 border border-white/10 hover:border-rose-400/50 text-rose-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Reset Slot
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {confirmResetSlot !== null && (
        <div className="fixed inset-0 z-50 bg-slate-950/88 flex items-center justify-center p-4">
          <div className="max-w-sm w-full rounded-2xl border border-rose-500/40 bg-slate-900 p-6 flex flex-col gap-4">
            <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-rose-400" />
              Reset Save Slot {confirmResetSlot}?
            </h3>
            <p className="text-xs text-slate-300">
              All Story progress, Zeni, and unlocked fighters in Slot {confirmResetSlot} will be
              reset to defaults.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetSlot(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetSlot(confirmResetSlot);
                  setStatusMsg(`Slot ${confirmResetSlot} reset.`);
                  setConfirmResetSlot(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-xs font-bold text-white"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
