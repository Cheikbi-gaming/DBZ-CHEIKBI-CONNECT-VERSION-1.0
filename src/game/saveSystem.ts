import { CHARACTERS } from './characters';
import { CharacterProgression, GameOptions, SaveData } from './types';

const ALL_STORY_CHAR_IDS = CHARACTERS.filter((c) => c.rosterType === 'story').map((c) => c.id);
const ALL_SHOP_CHAR_IDS = CHARACTERS.filter((c) => c.rosterType === 'shop').map((c) => c.id);

const SLOT_PREFIX = 'dbz_cheikbi_connect_slot_';
const ACTIVE_SLOT_KEY = 'dbz_cheikbi_connect_active_slot';

export const DEFAULT_OPTIONS: GameOptions = {
  graphics: {
    quality: 'high',
    resolutionScale: 1,
    fpsLimit: 60,
    shadows: true,
    textures: 'crisp',
    effects: 'full',
    antialias: true,
  },
  audio: {
    masterVolume: 0.75,
    musicVolume: 0.5,
    sfxVolume: 0.85,
    voiceVolume: 0.8,
    muted: false,
  },
  controls: {
    cameraSensitivity: 1.0,
    mobileSensitivity: 1.0,
    showMobileControls: 'auto',
    compactLayout: false,
    bindings: {
      rush: 'KeyJ',
      heavy: 'KeyK',
      kiBlast: 'KeyU',
      charge: 'KeyE',
      guard: 'KeyL',
      dodge: 'KeyB',
      vanish: 'KeyV',
      grab: 'KeyG',
      transform: 'KeyT',
      super1: 'Digit1',
      ultimate: 'Digit2',
      heal: 'KeyR',
    },
  },
  gameplay: {
    difficulty: 'normal',
    subtitles: true,
    language: 'English',
    cameraModeDefault: 'lockon',
    combatAssist: true,
    autoKiCharge: false,
  },
};

export function createDefaultProgression(): CharacterProgression {
  return {
    level: 1,
    xp: 0,
    statPoints: 0,
    bonusHp: 0,
    bonusAttack: 0,
    bonusDefense: 0,
    bonusSpeed: 0,
    bonusKi: 0,
  };
}

export function createDefaultSaveData(slotId: number): SaveData {
  return {
    slotId,
    playerName: slotId === 1 ? 'Z-Warrior' : `Warrior ${slotId}`,
    activeTitle: 'Earth Defender',
    updatedAt: new Date().toISOString(),
    coins: 1200,
    unlockedStoryCharacters: ALL_STORY_CHAR_IDS,
    purchasedShopCharacters: ALL_SHOP_CHAR_IDS,
    purchasedItems: [],
    completedStoryMissions: [],
    claimedChallengeMissions: [],
    unlockedAchievements: [],
    characterProgress: {
      goku: createDefaultProgression(),
      piccolo: createDefaultProgression(),
      gohan: createDefaultProgression(),
      krillin: createDefaultProgression(),
    },
    purchaseHistory: [],
    stats: {
      totalWins: 0,
      totalLosses: 0,
      highestCombo: 0,
      totalTransformations: 0,
      bossRushBest: 0,
      survivalBest: 0,
      damageDealtTotal: 0,
    },
    options: structuredClone(DEFAULT_OPTIONS),
  };
}

export function getActiveSlotId(): number {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
    const parsed = Number(raw);
    if (parsed >= 1 && parsed <= 3) return parsed;
  } catch {
    // ignore
  }
  return 1;
}

export function setActiveSlotId(slotId: number) {
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(slotId));
  } catch {
    // ignore
  }
}

export function loadSaveSlot(slotId: number): SaveData {
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${slotId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const base = createDefaultSaveData(slotId);
      return {
        ...base,
        ...parsed,
        slotId,
        unlockedStoryCharacters: Array.from(
          new Set([...(parsed.unlockedStoryCharacters ?? []), ...ALL_STORY_CHAR_IDS])
        ),
        purchasedShopCharacters: Array.from(
          new Set([...(parsed.purchasedShopCharacters ?? []), ...ALL_SHOP_CHAR_IDS])
        ),
        stats: { ...base.stats, ...(parsed.stats ?? {}) },
        options: {
          graphics: { ...base.options.graphics, ...(parsed.options?.graphics ?? {}) },
          audio: { ...base.options.audio, ...(parsed.options?.audio ?? {}) },
          controls: {
            ...base.options.controls,
            ...(parsed.options?.controls ?? {}),
            bindings: {
              ...base.options.controls.bindings,
              ...(parsed.options?.controls?.bindings ?? {}),
            },
          },
          gameplay: { ...base.options.gameplay, ...(parsed.options?.gameplay ?? {}) },
        },
      };
    }
  } catch {
    // fallback
  }
  return createDefaultSaveData(slotId);
}

export function saveSlotData(data: SaveData): SaveData {
  const stamped: SaveData = {
    ...data,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(`${SLOT_PREFIX}${stamped.slotId}`, JSON.stringify(stamped));
  } catch {
    // ignore quota errors
  }
  return stamped;
}

export function resetSaveSlot(slotId: number): SaveData {
  const fresh = createDefaultSaveData(slotId);
  return saveSlotData(fresh);
}

export function hasSaveSlot(slotId: number): boolean {
  try {
    return localStorage.getItem(`${SLOT_PREFIX}${slotId}`) !== null;
  } catch {
    return false;
  }
}

export function getCharacterProg(data: SaveData, charId: string): CharacterProgression {
  return data.characterProgress[charId] ?? createDefaultProgression();
}

export function grantCharacterXp(
  data: SaveData,
  charId: string,
  xpAmount: number
): { nextData: SaveData; leveledUp: boolean } {
  const prev = getCharacterProg(data, charId);
  let level = prev.level;
  let xp = prev.xp + xpAmount;
  let statPoints = prev.statPoints;
  let leveledUp = false;

  while (xp >= level * 220 && level < 99) {
    xp -= level * 220;
    level += 1;
    statPoints += 3;
    leveledUp = true;
  }

  return {
    leveledUp,
    nextData: {
      ...data,
      characterProgress: {
        ...data.characterProgress,
        [charId]: {
          ...prev,
          level,
          xp,
          statPoints,
        },
      },
    },
  };
}
