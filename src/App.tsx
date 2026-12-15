/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { BattleHud } from './components/BattleHud';
import { BattleSetupScreen } from './components/BattleSetupScreen';
import { CollectionScreen } from './components/CollectionScreen';
import { MainMenu } from './components/MainMenu';
import { MissionsScreen } from './components/MissionsScreen';
import { OptionsScreen } from './components/OptionsScreen';
import { ProfileSaveScreen } from './components/ProfileSaveScreen';
import { ShopScreen } from './components/ShopScreen';
import { StoryModeScreen } from './components/StoryModeScreen';
import { UniverseMapScreen } from './components/UniverseMapScreen';
import { getCharacterById } from './game/characters';
import { GameEngine } from './game/GameEngine';
import { ACHIEVEMENTS } from './game/missionsCatalog';
import {
  getActiveSlotId,
  getCharacterProg,
  grantCharacterXp,
  loadSaveSlot,
  resetSaveSlot,
  saveSlotData,
  setActiveSlotId,
} from './game/saveSystem';
import { soundEngine } from './game/SoundEngine';
import {
  ActiveBattleConfig,
  BattleHudSnapshot,
  GameOptions,
  MissionChallenge,
  SaveData,
  ScreenRoute,
  ShopItem,
  StageId,
} from './game/types';

const BOSS_RUSH_ROSTER = [
  { charId: 'vegeta', form: 1, stage: 'rocky_mountains' as StageId, mult: 1.0 },
  { charId: 'frieza', form: 5, stage: 'namek' as StageId, mult: 1.15 },
  { charId: 'perfect_cell', form: 0, stage: 'world_tournament' as StageId, mult: 1.25 },
  { charId: 'shop_goku_black', form: 1, stage: 'destroyed_city' as StageId, mult: 1.4 },
  { charId: 'shop_jiren_fp', form: 0, stage: 'top_arena' as StageId, mult: 1.65 },
];

const SURVIVAL_POOL: { charId: string; stage: StageId }[] = [
  { charId: 'raditz', stage: 'earth' },
  { charId: 'nappa', stage: 'rocky_mountains' },
  { charId: 'ginyu', stage: 'namek' },
  { charId: 'android_17', stage: 'capsule_corp' },
  { charId: 'majin_buu', stage: 'hyperbolic' },
  { charId: 'cabba', stage: 'planet_vegeta' },
  { charId: 'beerus', stage: 'beerus_planet' },
  { charId: 'shop_broly_fp', stage: 'top_arena' },
];

export default function App() {
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveSlot(getActiveSlotId()));
  const [screen, setScreen] = useState<ScreenRoute>('menu');
  const [activeBattle, setActiveBattle] = useState<ActiveBattleConfig | null>(null);
  const [matchNonce, setMatchNonce] = useState(0);
  const [hud, setHud] = useState<BattleHudSnapshot | null>(null);
  const [contextError, setContextError] = useState(false);
  const [rewardSummary, setRewardSummary] = useState<{
    coins: number;
    xp: number;
    unlockedCharName?: string;
  } | null>(null);

  const canvasHostRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const battleRewardAppliedRef = useRef<number>(-1);

  const commitSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      return saveSlotData(next);
    });
  }, []);

  // Sync audio options on mount / slot switch
  useEffect(() => {
    soundEngine.applyOptions(saveData.options.audio);
  }, [saveData.options.audio]);

  // Switch background music based on route (respect user's manual jukebox choice)
  useEffect(() => {
    if (saveData.options.audio.muted) return;
    if (soundEngine.hasManualTrack()) return;

    if (screen === 'battle' && activeBattle) {
      const isBoss =
        activeBattle.mode === 'boss_rush' ||
        activeBattle.mode === 'story' ||
        activeBattle.mode === 'survival';
      soundEngine.startMusic(
        activeBattle.mode === 'explore'
          ? 'east_district_439'
          : isBoss
          ? 'bt2_crisis'
          : 'bt3_dynamite_battle'
      );
    } else if (screen === 'universe_map') {
      soundEngine.startMusic('east_district_439');
    } else if (screen === 'collection' || screen === 'shop') {
      soundEngine.startMusic('menu_chill');
    } else if (screen === 'menu') {
      const cur = soundEngine.getCurrentTrack();
      if (
        cur === 'battle_rock' ||
        cur === 'boss_fury' ||
        cur === 'bt2_crisis' ||
        cur === 'bt3_dynamite_battle'
      ) {
        soundEngine.startMusic('title_theme');
      }
    }
  }, [screen, activeBattle, saveData.options.audio.muted]);

  const launchBattle = useCallback((config: ActiveBattleConfig) => {
    setRewardSummary(null);
    setContextError(false);
    setHud(null);
    setActiveBattle(config);
    setScreen('battle');
    setMatchNonce((n) => n + 1);
  }, []);

  // Mount & dispose 3D GameEngine when in battle
  useEffect(() => {
    if (screen !== 'battle' || !activeBattle || !canvasHostRef.current) return;

    const engine = new GameEngine({
      container: canvasHostRef.current,
      battleConfig: activeBattle,
      saveData,
      onHudUpdate: setHud,
      onContextError: () => setContextError(true),
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, activeBattle, matchNonce]);

  // Process battle rewards once when KO occurs
  useEffect(() => {
    if (!hud || hud.phase !== 'ko' || !activeBattle) return;
    if (battleRewardAppliedRef.current === matchNonce) return;
    battleRewardAppliedRef.current = matchNonce;

    if (activeBattle.mode === 'training' || activeBattle.mode === 'explore') return;

    const won = hud.winner === 'player';
    if (won) soundEngine.playVictoryFanfare();

    const baseCoins = won ? activeBattle.storyRewardCoins ?? 420 : 110;
    const baseXp = won ? activeBattle.storyRewardXp ?? 220 : 75;
    let unlockedCharName: string | undefined;

    commitSave((prev) => {
      let next: SaveData = {
        ...prev,
        coins: prev.coins + baseCoins,
        stats: {
          ...prev.stats,
          totalWins: prev.stats.totalWins + (won ? 1 : 0),
          totalLosses: prev.stats.totalLosses + (won ? 0 : 1),
          highestCombo: Math.max(prev.stats.highestCombo, hud.maxComboAchieved),
          totalTransformations: prev.stats.totalTransformations + hud.transformationsUsed,
          damageDealtTotal: prev.stats.damageDealtTotal + hud.damageDealt,
          bossRushBest:
            activeBattle.mode === 'boss_rush' && won
              ? Math.max(prev.stats.bossRushBest, activeBattle.gauntletWave ?? 1)
              : prev.stats.bossRushBest,
          survivalBest:
            activeBattle.mode === 'survival' && won
              ? Math.max(prev.stats.survivalBest, activeBattle.gauntletWave ?? 1)
              : prev.stats.survivalBest,
        },
      };

      // Story Mission completion & character unlock
      if (won && activeBattle.storyMissionId) {
        if (!next.completedStoryMissions.includes(activeBattle.storyMissionId)) {
          next = {
            ...next,
            completedStoryMissions: [...next.completedStoryMissions, activeBattle.storyMissionId],
          };
        }
        if (
          activeBattle.storyUnlockCharId &&
          !next.unlockedStoryCharacters.includes(activeBattle.storyUnlockCharId)
        ) {
          unlockedCharName = getCharacterById(activeBattle.storyUnlockCharId).name;
          next = {
            ...next,
            unlockedStoryCharacters: [
              ...next.unlockedStoryCharacters,
              activeBattle.storyUnlockCharId,
            ],
          };
        }
      }

      // Grant character XP
      const xpResult = grantCharacterXp(next, activeBattle.playerCharId, baseXp);
      next = xpResult.nextData;

      // Auto-check achievements
      for (const ach of ACHIEVEMENTS) {
        if (!next.unlockedAchievements.includes(ach.id) && ach.check(next)) {
          next = {
            ...next,
            coins: next.coins + ach.coinReward,
            unlockedAchievements: [...next.unlockedAchievements, ach.id],
          };
        }
      }

      return next;
    });

    setRewardSummary({ coins: baseCoins, xp: baseXp, unlockedCharName });
  }, [hud, activeBattle, matchNonce, commitSave]);

  const handleQuickBossRush = () => {
    const first = BOSS_RUSH_ROSTER[0];
    const leadId = saveData.unlockedStoryCharacters[0] ?? 'goku';
    launchBattle({
      mode: 'boss_rush',
      playerCharId: leadId,
      enemyCharId: first.charId,
      enemyStartFormIndex: first.form,
      enemyHpMult: first.mult,
      stageId: first.stage,
      difficulty: saveData.options.gameplay.difficulty,
      gauntletWave: 1,
      gauntletTotal: BOSS_RUSH_ROSTER.length,
    });
  };

  const handleQuickSurvival = () => {
    const first = SURVIVAL_POOL[0];
    const leadId = saveData.unlockedStoryCharacters[0] ?? 'goku';
    launchBattle({
      mode: 'survival',
      playerCharId: leadId,
      enemyCharId: first.charId,
      stageId: first.stage,
      difficulty: saveData.options.gameplay.difficulty,
      gauntletWave: 1,
    });
  };

  const handleNextWaveOrContinue = () => {
    if (!activeBattle || !hud) return;
    const wave = (activeBattle.gauntletWave ?? 1) + 1;

    if (activeBattle.mode === 'boss_rush') {
      const nextBoss = BOSS_RUSH_ROSTER[wave - 1];
      if (!nextBoss) {
        setScreen('menu');
        return;
      }
      launchBattle({
        ...activeBattle,
        enemyCharId: nextBoss.charId,
        enemyStartFormIndex: nextBoss.form,
        enemyHpMult: nextBoss.mult,
        stageId: nextBoss.stage,
        gauntletWave: wave,
        carryHpRatio: Math.max(0.35, hud.player.hp / hud.player.maxHp),
      });
      return;
    }

    if (activeBattle.mode === 'survival') {
      const pick = SURVIVAL_POOL[(wave - 1) % SURVIVAL_POOL.length];
      launchBattle({
        ...activeBattle,
        enemyCharId: pick.charId,
        enemyHpMult: 1 + (wave - 1) * 0.14,
        stageId: pick.stage,
        gauntletWave: wave,
        carryHpRatio: Math.min(1, hud.player.hp / hud.player.maxHp + 0.15),
      });
      return;
    }

    if (
      activeBattle.mode === 'free' &&
      activeBattle.enemyQueue &&
      activeBattle.enemyQueue.length > 0
    ) {
      const [nextEnemy, ...restEnemies] = activeBattle.enemyQueue;
      launchBattle({
        ...activeBattle,
        enemyCharId: nextEnemy,
        enemyStartFormIndex: 0,
        enemyQueue: restEnemies,
        gauntletWave: wave,
      });
    }
  };

  const hasNextWave = Boolean(
    activeBattle &&
      ((activeBattle.mode === 'boss_rush' &&
        (activeBattle.gauntletWave ?? 1) < BOSS_RUSH_ROSTER.length) ||
        activeBattle.mode === 'survival' ||
        (activeBattle.mode === 'free' &&
          activeBattle.enemyQueue &&
          activeBattle.enemyQueue.length > 0))
  );

  const hasTeamBackup = Boolean(
    activeBattle && activeBattle.teamQueue && activeBattle.teamQueue.length > 0
  );

  const handleTeamTagNext = () => {
    if (!activeBattle || !activeBattle.teamQueue || activeBattle.teamQueue.length === 0) return;
    const [nextAlly, ...restTeam] = activeBattle.teamQueue;
    launchBattle({
      ...activeBattle,
      playerCharId: nextAlly,
      playerStartFormIndex: 0,
      teamQueue: restTeam,
    });
  };

  const handlePurchaseItem = (item: ShopItem) => {
    commitSave((prev) => {
      if (prev.coins < item.price) return prev;
      if (item.category === 'character' && item.charId) {
        if (prev.purchasedShopCharacters.includes(item.charId)) return prev;
        return {
          ...prev,
          coins: prev.coins - item.price,
          purchasedShopCharacters: [...prev.purchasedShopCharacters, item.charId],
          purchaseHistory: [
            {
              id: item.id,
              itemName: item.name,
              category: item.category,
              price: item.price,
              timestamp: new Date().toISOString(),
            },
            ...prev.purchaseHistory,
          ],
        };
      }
      if (prev.purchasedItems.includes(item.id)) return prev;
      return {
        ...prev,
        coins: prev.coins - item.price,
        purchasedItems: [...prev.purchasedItems, item.id],
        purchaseHistory: [
          {
            id: item.id,
            itemName: item.name,
            category: item.category,
            price: item.price,
            timestamp: new Date().toISOString(),
          },
          ...prev.purchaseHistory,
        ],
      };
    });
  };

  const handleUpgradeStat = (
    charId: string,
    stat: 'bonusHp' | 'bonusAttack' | 'bonusDefense' | 'bonusSpeed' | 'bonusKi'
  ) => {
    commitSave((prev) => {
      const cur = getCharacterProg(prev, charId);
      if (cur.statPoints <= 0) return prev;
      return {
        ...prev,
        characterProgress: {
          ...prev.characterProgress,
          [charId]: {
            ...cur,
            statPoints: cur.statPoints - 1,
            [stat]: cur[stat] + 1,
          },
        },
      };
    });
  };

  const handleEquipGear = (
    charId: string,
    slot: 'equippedAuraId' | 'equippedCostumeId' | 'equippedAbilityId',
    itemId: string | undefined
  ) => {
    commitSave((prev) => {
      const cur = getCharacterProg(prev, charId);
      return {
        ...prev,
        characterProgress: {
          ...prev.characterProgress,
          [charId]: {
            ...cur,
            [slot]: itemId,
          },
        },
      };
    });
  };

  const handleClaimMission = (mission: MissionChallenge) => {
    commitSave((prev) => {
      if (prev.claimedChallengeMissions.includes(mission.id)) return prev;
      let next: SaveData = {
        ...prev,
        coins: prev.coins + mission.coinReward,
        claimedChallengeMissions: [...prev.claimedChallengeMissions, mission.id],
      };
      next = grantCharacterXp(next, next.unlockedStoryCharacters[0] ?? 'goku', mission.xpReward)
        .nextData;
      return next;
    });
  };

  const handleSaveOptions = (nextOptions: GameOptions) => {
    commitSave((prev) => ({ ...prev, options: nextOptions }));
  };

  if (screen === 'menu') {
    return (
      <MainMenu
        saveData={saveData}
        onNavigate={setScreen}
        onQuickBossRush={handleQuickBossRush}
        onQuickSurvival={handleQuickSurvival}
      />
    );
  }

  if (screen === 'story') {
    return (
      <StoryModeScreen
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onLaunchBattle={launchBattle}
      />
    );
  }

  if (screen === 'free_setup' || screen === 'training_setup') {
    return (
      <BattleSetupScreen
        mode={screen === 'training_setup' ? 'training' : 'free'}
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onStartBattle={launchBattle}
      />
    );
  }

  if (screen === 'universe_map') {
    return (
      <UniverseMapScreen
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onLaunchBattle={launchBattle}
        onEarnReward={(coins, xp, charId) => {
          commitSave((prev) => {
            const withCoins = { ...prev, coins: prev.coins + coins };
            return grantCharacterXp(withCoins, charId, xp).nextData;
          });
        }}
      />
    );
  }

  if (screen === 'shop') {
    return (
      <ShopScreen
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onPurchaseItem={handlePurchaseItem}
      />
    );
  }

  if (screen === 'collection') {
    return (
      <CollectionScreen
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onUpgradeStat={handleUpgradeStat}
        onEquipGear={handleEquipGear}
      />
    );
  }

  if (screen === 'missions') {
    return (
      <MissionsScreen
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onClaimMission={handleClaimMission}
        onEquipTitle={(title) => commitSave((prev) => ({ ...prev, activeTitle: title }))}
      />
    );
  }

  if (screen === 'profile' || screen === 'save_load' || screen === 'exit') {
    return (
      <ProfileSaveScreen
        mode={screen}
        saveData={saveData}
        onBack={() => setScreen('menu')}
        onRenamePlayer={(playerName) => commitSave((prev) => ({ ...prev, playerName }))}
        onSaveCurrent={() => commitSave((prev) => prev)}
        onSwitchSlot={(slotId) => {
          setActiveSlotId(slotId);
          setSaveData(loadSaveSlot(slotId));
        }}
        onResetSlot={(slotId) => {
          const fresh = resetSaveSlot(slotId);
          if (slotId === saveData.slotId) setSaveData(fresh);
        }}
      />
    );
  }

  if (screen === 'options') {
    return (
      <OptionsScreen
        options={saveData.options}
        onBack={() => setScreen('menu')}
        onSaveOptions={handleSaveOptions}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-slate-950">
      <div ref={canvasHostRef} className="w-full h-full" />

      {contextError && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex items-center justify-center p-6 text-center">
          <div className="max-w-md rounded-2xl border border-rose-500/40 bg-slate-900 p-6 flex flex-col gap-3">
            <h2 className="font-display text-xl font-bold text-rose-400">
              WebGL Context Interrupted
            </h2>
            <p className="text-xs text-slate-300">
              The 3D graphics context was reset. Click Reload Arena to continue fighting.
            </p>
            <button
              type="button"
              onClick={() => launchBattle(activeBattle!)}
              className="px-4 py-2 rounded-lg bg-amber-500 text-slate-950 font-bold text-sm"
            >
              Reload Arena
            </button>
          </div>
        </div>
      )}

      {hud && activeBattle && (
        <BattleHud
          hud={hud}
          battleConfig={activeBattle}
          saveData={saveData}
          engine={engineRef.current}
          onRematch={() => launchBattle(activeBattle)}
          onNextWaveOrContinue={handleNextWaveOrContinue}
          onTeamTagNext={handleTeamTagNext}
          onChallengeExploreGuardian={
            activeBattle.mode === 'explore'
              ? () => launchBattle({ ...activeBattle, mode: 'free' })
              : undefined
          }
          onExitToMenu={() => {
            const wasExplore = activeBattle.mode === 'explore';
            setActiveBattle(null);
            setScreen(wasExplore ? 'universe_map' : 'menu');
          }}
          hasNextWave={hasNextWave}
          hasTeamBackup={hasTeamBackup}
          rewardSummary={rewardSummary}
        />
      )}
    </div>
  );
}
