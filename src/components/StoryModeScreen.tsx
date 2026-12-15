import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Coins, Lock, Play, Sparkles } from 'lucide-react';
import { getCharacterById, STORY_CHARACTERS } from '../game/characters';
import { soundEngine } from '../game/SoundEngine';
import { getStageById } from '../game/stages';
import { STORY_SAGAS } from '../game/storySagas';
import { ActiveBattleConfig, SaveData, StoryMission } from '../game/types';
import { CharacterPosterCase } from './CharacterCasesGrid';

interface StoryModeScreenProps {
  saveData: SaveData;
  onBack: () => void;
  onLaunchBattle: (config: ActiveBattleConfig) => void;
}

export const StoryModeScreen: React.FC<StoryModeScreenProps> = ({
  saveData,
  onBack,
  onLaunchBattle,
}) => {
  // Determine which sagas are unlocked chronologically (Saga 1 always unlocked; Saga N unlocks when all missions of N-1 are done)
  const unlockedSagaIds = useMemo(() => {
    const unlocked = new Set<string>();
    STORY_SAGAS.forEach((saga, idx) => {
      if (idx === 0) {
        unlocked.add(saga.id);
      } else {
        const prev = STORY_SAGAS[idx - 1];
        const prevComplete = prev.missions.every((m) =>
          saveData.completedStoryMissions.includes(m.id)
        );
        if (prevComplete) unlocked.add(saga.id);
      }
    });
    return unlocked;
  }, [saveData.completedStoryMissions]);

  const [selectedSagaId, setSelectedSagaId] = useState<string>(STORY_SAGAS[0].id);
  const selectedSaga = STORY_SAGAS.find((s) => s.id === selectedSagaId) ?? STORY_SAGAS[0];

  const [selectedMissionId, setSelectedMissionId] = useState<string>(
    selectedSaga.missions[0].id
  );
  const selectedMission: StoryMission =
    selectedSaga.missions.find((m) => m.id === selectedMissionId) ?? selectedSaga.missions[0];

  // Story-mode selectable characters: strictly STORY_CHARACTERS only (never shop-exclusives)
  const allowedStoryIds = useMemo(() => {
    const baseAllowed = selectedMission.allowedStoryChars ?? [selectedMission.playerCharId];
    return STORY_CHARACTERS.filter(
      (c) =>
        baseAllowed.includes(c.id) &&
        (saveData.unlockedStoryCharacters.includes(c.id) || c.id === selectedMission.playerCharId)
    );
  }, [selectedMission, saveData.unlockedStoryCharacters]);

  const [chosenCharId, setChosenCharId] = useState<string>(selectedMission.playerCharId);
  const activePlayerCharId = allowedStoryIds.some((c) => c.id === chosenCharId)
    ? chosenCharId
    : selectedMission.playerCharId;

  const [cutsceneIdx, setCutsceneIdx] = useState<number | null>(null);

  const enemyCfg = getCharacterById(selectedMission.enemyCharId);
  const enemyForm =
    enemyCfg.forms[Math.min(selectedMission.enemyFormIndex, enemyCfg.forms.length - 1)];
  const stageCfg = getStageById(selectedMission.stageId);
  const sagaUnlocked = unlockedSagaIds.has(selectedSaga.id);

  const startMissionBattle = () => {
    setCutsceneIdx(null);
    onLaunchBattle({
      mode: 'story',
      playerCharId: activePlayerCharId,
      playerStartFormIndex:
        activePlayerCharId === selectedMission.playerCharId
          ? selectedMission.startFormIndex ?? 0
          : 0,
      enemyCharId: selectedMission.enemyCharId,
      enemyStartFormIndex: selectedMission.enemyFormIndex,
      enemyLevel: selectedMission.enemyLevel,
      enemyHpMult: selectedMission.enemyHpMult,
      stageId: selectedMission.stageId,
      difficulty: saveData.options.gameplay.difficulty,
      storyMissionId: selectedMission.id,
      storyRewardCoins: selectedMission.coinReward,
      storyRewardXp: selectedMission.xpReward,
      storyUnlockCharId: selectedMission.unlockCharId,
    });
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-[#070B14] text-slate-100 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto flex flex-col gap-5">
        {/* Header */}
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
                Chronological Story Campaign
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
                DRAGON BALL STORY MODE
              </h2>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            Cleared{' '}
            <strong className="font-mono-num text-amber-300">
              {saveData.completedStoryMissions.length}
            </strong>{' '}
            of{' '}
            <strong className="font-mono-num text-white">
              {STORY_SAGAS.reduce((acc, s) => acc + s.missions.length, 0)}
            </strong>{' '}
            Missions · Story Roster Only
          </div>
        </div>

        {/* Layout: Sagas Sidebar + Mission Details */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Chronological Sagas */}
          <div className="lg:col-span-4 flex flex-col gap-2">
            {STORY_SAGAS.map((saga) => {
              const isUnlocked = unlockedSagaIds.has(saga.id);
              const doneCount = saga.missions.filter((m) =>
                saveData.completedStoryMissions.includes(m.id)
              ).length;
              const active = saga.id === selectedSaga.id;
              return (
                <button
                  key={saga.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playMenuClick();
                    setSelectedSagaId(saga.id);
                    setSelectedMissionId(saga.missions[0].id);
                    setChosenCharId(saga.missions[0].playerCharId);
                  }}
                  className={`text-left px-3.5 py-3 rounded-xl border transition-all ${
                    active
                      ? 'bg-amber-500/15 border-amber-400/60 text-white'
                      : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm">{saga.title}</span>
                    {!isUnlocked ? (
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    ) : doneCount === saga.missions.length ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <span className="font-mono-num text-xs text-amber-300">
                        {doneCount}/{saga.missions.length}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{saga.eraLabel}</div>
                </button>
              );
            })}
          </div>

          {/* Selected Saga Missions + Briefing */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="rounded-xl border border-white/10 bg-slate-900/75 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-xl font-bold text-white">{selectedSaga.title}</h3>
                <span className="text-xs text-amber-400 font-medium">{selectedSaga.eraLabel}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">{selectedSaga.description}</p>

              {/* Mission Tabs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-4">
                {selectedSaga.missions.map((mission, idx) => {
                  const isDone = saveData.completedStoryMissions.includes(mission.id);
                  const isPrevDone =
                    idx === 0 ||
                    saveData.completedStoryMissions.includes(selectedSaga.missions[idx - 1].id);
                  const missionOpen = sagaUnlocked && isPrevDone;
                  const isSelected = mission.id === selectedMission.id;
                  return (
                    <button
                      key={mission.id}
                      type="button"
                      onClick={() => {
                        soundEngine.playMenuClick();
                        setSelectedMissionId(mission.id);
                        setChosenCharId(mission.playerCharId);
                      }}
                      className={`text-left rounded-lg border px-3.5 py-3 transition-all ${
                        isSelected
                          ? 'bg-sky-500/15 border-sky-400/60'
                          : 'bg-slate-950/70 border-white/10 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-sm text-white">{mission.title}</span>
                        {!missionOpen ? (
                          <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        ) : isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <span className="text-[11px] font-semibold text-sky-400">Open</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">{mission.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Mission Details + Story Character Picker */}
            <div className="rounded-xl border border-white/10 bg-slate-900/80 p-5 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-sky-400 font-semibold">
                    Mission Briefing · {stageCfg.name}
                  </div>
                  <h4 className="font-display text-2xl font-bold text-white mt-0.5">
                    {selectedMission.title}
                  </h4>
                  <p className="text-xs text-slate-400 mt-1">
                    Opponent: <strong className="text-rose-300">{enemyCfg.name}</strong> ({enemyForm.name}) · Lv{' '}
                    <span className="font-mono-num">{selectedMission.enemyLevel}</span>
                  </p>
                </div>

                <div className="text-right text-xs">
                  <div className="flex items-center justify-end gap-1.5 text-amber-300 font-mono-num font-bold">
                    <Coins className="w-3.5 h-3.5" />+{selectedMission.coinReward} Zeni
                  </div>
                  <div className="text-sky-300 font-mono-num mt-0.5">
                    +{selectedMission.xpReward} XP
                  </div>
                  {selectedMission.unlockCharId && (
                    <div className="text-emerald-400 mt-0.5 flex items-center justify-end gap-1">
                      <Sparkles className="w-3 h-3" />
                      Unlocks {getCharacterById(selectedMission.unlockCharId).name}
                    </div>
                  )}
                </div>
              </div>

              {/* Story Roster Picker (Character Cases) */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-2">
                  Select Playable Story Fighter (Shop Exclusives Disabled in Story)
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                  {allowedStoryIds.map((c) => (
                    <CharacterPosterCase
                      key={c.id}
                      character={c}
                      selected={activePlayerCharId === c.id}
                      slotMarks={
                        activePlayerCharId === c.id
                          ? [
                              {
                                charId: c.id,
                                label: '1P',
                                ringClass: 'border-amber-400 ring-2 ring-amber-400/70',
                                badgeBgClass: 'bg-amber-400 text-slate-950',
                              },
                            ]
                          : []
                      }
                      onClick={() => setChosenCharId(c.id)}
                    />
                  ))}
                </div>
              </div>

              {(() => {
                const mIdx = selectedSaga.missions.findIndex((m) => m.id === selectedMission.id);
                const prevDone =
                  mIdx === 0 ||
                  saveData.completedStoryMissions.includes(selectedSaga.missions[mIdx - 1].id);
                const canPlay = sagaUnlocked && prevDone;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <span className="text-xs text-slate-400">
                      {canPlay
                        ? 'Includes pre-battle dialogue cutscene before 3D combat.'
                        : 'Complete previous missions chronologically to unlock this battle.'}
                    </span>
                    <button
                      type="button"
                      disabled={!canPlay}
                      onClick={() => {
                        soundEngine.playMenuClick();
                        if (selectedMission.cutscene.length > 0) {
                          setCutsceneIdx(0);
                        } else {
                          startMissionBattle();
                        }
                      }}
                      className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-display font-bold text-sm transition-all ${
                        canPlay
                          ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Play className="w-4 h-4" />
                      {canPlay ? 'Start Mission' : 'Locked'}
                    </button>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </div>

      {/* Cutscene Dialogue Overlay */}
      {cutsceneIdx !== null && selectedMission.cutscene[cutsceneIdx] && (
        <div className="fixed inset-0 z-50 bg-slate-950/92 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full rounded-2xl border border-amber-400/40 bg-slate-900 p-6 flex flex-col gap-5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase tracking-widest text-amber-400 font-semibold">
                {selectedSaga.title} · {selectedMission.title}
              </span>
              <span className="font-mono-num">
                {cutsceneIdx + 1} / {selectedMission.cutscene.length}
              </span>
            </div>

            <div className="rounded-xl bg-slate-950 border border-white/10 p-5 min-h-[130px] flex flex-col justify-center">
              <div
                className={`text-xs font-bold uppercase tracking-wider mb-1.5 ${
                  selectedMission.cutscene[cutsceneIdx].side === 'left'
                    ? 'text-sky-400'
                    : 'text-rose-400'
                }`}
              >
                {selectedMission.cutscene[cutsceneIdx].speaker}
              </div>
              <p className="text-base sm:text-lg text-white leading-relaxed">
                “{selectedMission.cutscene[cutsceneIdx].text}”
              </p>
            </div>

            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={startMissionBattle}
                className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:bg-white/10"
              >
                Skip Cutscene
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playMenuClick();
                  if (cutsceneIdx + 1 < selectedMission.cutscene.length) {
                    setCutsceneIdx(cutsceneIdx + 1);
                  } else {
                    startMissionBattle();
                  }
                }}
                className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm"
              >
                {cutsceneIdx + 1 < selectedMission.cutscene.length ? 'Next' : 'Fight Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
