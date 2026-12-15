export type HairStyle =
  | 'goku_base'
  | 'goku_ssj'
  | 'goku_ssj3'
  | 'vegeta_flame'
  | 'gohan_sharp'
  | 'gohan_beast'
  | 'trunks_sword'
  | 'piccolo_turban'
  | 'piccolo_unleashed'
  | 'frieza_first'
  | 'frieza_second'
  | 'frieza_dome'
  | 'broly_wild'
  | 'cell_crown'
  | 'buu_antenna'
  | 'beerus_ears'
  | 'bald_monk'
  | 'jiren_alien'
  | 'hit_hood'
  | 'android_17'
  | 'android_18'
  | 'kefla_wild'
  | 'ssj4_mane'
  | 'janemba_horns'
  | 'cooler_crown'
  | 'roshi_beard'
  | 'gotenks_v'
  | 'baby_crest'
  | 'shenron_horns'
  | 'gamma_fin_1'
  | 'gamma_fin_2';

export type OutfitStyle =
  | 'gi'
  | 'saiyan_armor'
  | 'namekian'
  | 'bio_armor'
  | 'wrath_pelt'
  | 'jacket'
  | 'kai_robe'
  | 'pride_trooper'
  | 'god_attire'
  | 'coat';

export type FightingStyle =
  | 'Martial Master'
  | 'Saiyan Tactician'
  | 'Relentless Striker'
  | 'Berserker Titan'
  | 'Time Assassin'
  | 'Destroyer Arts'
  | 'Android Precision';

export type Difficulty = 'easy' | 'normal' | 'hard' | 'expert';

export type StageId =
  | 'earth'
  | 'world_tournament'
  | 'rocky_mountains'
  | 'namek'
  | 'capsule_corp'
  | 'hyperbolic'
  | 'destroyed_city'
  | 'planet_vegeta'
  | 'beerus_planet'
  | 'top_arena'
  | 'kame_house'
  | 'kami_lookout'
  | 'king_kai_planet'
  | 'snake_way'
  | 'cell_games'
  | 'supreme_kai_world'
  | 'namek_dying'
  | 'ice_continent'
  | 'arctic_volcano'
  | 'space_orbit'
  | 'west_city'
  | 'hell_janemba'
  | 'zeno_palace'
  | 'tsufuru_planet';

export type GameMode = 'story' | 'free' | 'training' | 'boss_rush' | 'survival' | 'explore';

export type ScreenRoute =
  | 'menu'
  | 'story'
  | 'free_setup'
  | 'training_setup'
  | 'universe_map'
  | 'boss_rush'
  | 'survival'
  | 'shop'
  | 'collection'
  | 'missions'
  | 'profile'
  | 'options'
  | 'save_load'
  | 'battle'
  | 'exit';

export interface FormConfig {
  id: string;
  name: string;
  shortName: string;
  kiCost: number;
  powerMult: number;
  speedMult: number;
  defenseMult: number;
  hairStyle: HairStyle;
  hairColor: string;
  eyeColor: string;
  skinTint?: string;
  auraColor: string;
  auraSecondary: string;
  auraIntensity: number;
  lightningColor?: string;
  superName: string;
  ultimateName: string;
  beamColor: string;
  beamCoreColor: string;
  bulkScale?: number;
  kiDrainPerSec?: number;
}

export interface CharacterConfig {
  id: string;
  name: string;
  title: string;
  race: string;
  fightingStyle: FightingStyle;
  rosterType: 'story' | 'shop' | 'boss';
  shopPrice?: number;
  storyUnlockHint?: string;
  outfitStyle: OutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  skinColor: string;
  hasTail?: boolean;
  hasCape?: boolean;
  hasSword?: boolean;
  hasHalo?: boolean;
  maxHp: number;
  baseAttack: number;
  baseDefense: number;
  baseSpeed: number;
  baseKiPower: number;
  forms: FormConfig[];
}

export interface StageConfig {
  id: StageId;
  name: string;
  subtitle: string;
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  groundPrimary: string;
  groundSecondary: string;
  pillarColor: string;
  waterColor?: string;
  ringRadius: number;
  maxAltitude: number;
}

export interface StoryDialogueLine {
  speaker: string;
  text: string;
  side: 'left' | 'right';
}

export interface StoryMission {
  id: string;
  sagaId: string;
  title: string;
  subtitle: string;
  playerCharId: string;
  allowedStoryChars?: string[];
  startFormIndex?: number;
  enemyCharId: string;
  enemyFormIndex: number;
  enemyLevel: number;
  enemyHpMult: number;
  stageId: StageId;
  coinReward: number;
  xpReward: number;
  unlockCharId?: string;
  cutscene: StoryDialogueLine[];
}

export interface StorySaga {
  id: string;
  order: number;
  title: string;
  eraLabel: string;
  description: string;
  missions: StoryMission[];
}

export interface ShopItem {
  id: string;
  category: 'character' | 'aura' | 'costume' | 'ability' | 'victory';
  name: string;
  description: string;
  price: number;
  charId?: string;
  colorHex?: string;
  statTag?: string;
}

export interface MissionChallenge {
  id: string;
  title: string;
  description: string;
  target: number;
  coinReward: number;
  xpReward: number;
  metric:
    | 'wins'
    | 'storyMissions'
    | 'transformations'
    | 'maxCombo'
    | 'shopOwned'
    | 'bossRushBest'
    | 'survivalBest';
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  coinReward: number;
  titleReward: string;
  check: (data: SaveData) => boolean;
}

export interface CharacterProgression {
  level: number;
  xp: number;
  statPoints: number;
  bonusHp: number;
  bonusAttack: number;
  bonusDefense: number;
  bonusSpeed: number;
  bonusKi: number;
  equippedAuraId?: string;
  equippedCostumeId?: string;
  equippedAbilityId?: string;
}

export interface GraphicsOptions {
  quality: 'low' | 'medium' | 'high' | 'ultra';
  resolutionScale: number;
  fpsLimit: 30 | 60;
  shadows: boolean;
  textures: 'standard' | 'crisp';
  effects: 'reduced' | 'full';
  antialias: boolean;
}

export interface AudioOptions {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  voiceVolume: number;
  muted: boolean;
}

export interface ControlOptions {
  cameraSensitivity: number;
  mobileSensitivity: number;
  showMobileControls: 'auto' | 'always' | 'off';
  compactLayout: boolean;
  bindings: {
    rush: string;
    heavy: string;
    kiBlast: string;
    charge: string;
    guard: string;
    dodge: string;
    vanish: string;
    grab: string;
    transform: string;
    super1: string;
    ultimate: string;
    heal: string;
  };
}

export interface GameplayOptions {
  difficulty: Difficulty;
  subtitles: boolean;
  language: 'English' | 'Español' | 'Français' | '日本語';
  cameraModeDefault: 'lockon' | 'freefly';
  combatAssist: boolean;
  autoKiCharge: boolean;
}

export interface GameOptions {
  graphics: GraphicsOptions;
  audio: AudioOptions;
  controls: ControlOptions;
  gameplay: GameplayOptions;
}

export interface PurchaseReceipt {
  id: string;
  itemName: string;
  category: string;
  price: number;
  timestamp: string;
}

export interface SaveData {
  slotId: number;
  playerName: string;
  activeTitle: string;
  updatedAt: string;
  coins: number;
  unlockedStoryCharacters: string[];
  purchasedShopCharacters: string[];
  purchasedItems: string[];
  completedStoryMissions: string[];
  claimedChallengeMissions: string[];
  unlockedAchievements: string[];
  characterProgress: Record<string, CharacterProgression>;
  purchaseHistory: PurchaseReceipt[];
  stats: {
    totalWins: number;
    totalLosses: number;
    highestCombo: number;
    totalTransformations: number;
    bossRushBest: number;
    survivalBest: number;
    damageDealtTotal: number;
  };
  options: GameOptions;
}

export interface FighterHudState {
  characterId: string;
  name: string;
  level: number;
  fightingStyle: FightingStyle;
  formIndex: number;
  formName: string;
  formShortName: string;
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  stamina: number;
  maxStamina: number;
  sparkingGauge: number;
  isSparking: boolean;
  zenkaiGauge: number;
  isZenkai: boolean;
  isParalyzed: boolean;
  isCharging: boolean;
  isGuarding: boolean;
  isDragonDashing: boolean;
  isFlying: boolean;
  speedKmh: number;
  altitude: number;
  comboCount: number;
  healCharges: number;
  forms: { id: string; shortName: string; kiCost: number; auraColor: string }[];
  superName: string;
  ultimateName: string;
  accentColor: string;
  primaryColor: string;
}

export interface BeamClashState {
  active: boolean;
  progress: number;
  playerBeamName: string;
  enemyBeamName: string;
  playerColor: string;
  enemyColor: string;
}

export interface VanishDefensePrompt {
  active: boolean;
  requiredAction: 'guard' | 'vanish' | 'dodge';
  keyLabel: string;
  timeLeftRatio: number;
}

export interface BattleAnnouncement {
  id: number;
  title: string;
  subtitle?: string;
  color: string;
}

export interface BattleHudSnapshot {
  mode: GameMode;
  phase: 'intro' | 'fighting' | 'paused' | 'ko';
  timerSeconds: number;
  winner: 'player' | 'enemy' | null;
  player: FighterHudState;
  enemy: FighterHudState;
  distance: number;
  cameraMode: 'lockon' | 'freefly';
  beamClash: BeamClashState;
  vanishDefensePrompt: VanishDefensePrompt;
  announcement: BattleAnnouncement | null;
  lastDamagePopup: { id: number; amount: number; crit: boolean; target: 'player' | 'enemy' } | null;
  playerHitsTaken: number;
  maxComboAchieved: number;
  damageDealt: number;
  transformationsUsed: number;
  trainingConfig?: {
    unlimitedKi: boolean;
    infiniteHp: boolean;
    cpuMode: 'idle' | 'guard' | 'spar';
  };
  gauntletWave?: number;
  gauntletTotal?: number;
}

export interface ActiveBattleConfig {
  mode: GameMode;
  playerCharId: string;
  playerStartFormIndex?: number;
  enemyCharId: string;
  enemyStartFormIndex?: number;
  enemyLevel?: number;
  enemyHpMult?: number;
  stageId: StageId;
  difficulty: Difficulty;
  storyMissionId?: string;
  storyRewardCoins?: number;
  storyRewardXp?: number;
  storyUnlockCharId?: string;
  teamQueue?: string[];
  enemyQueue?: string[];
  carryHpRatio?: number;
  gauntletWave?: number;
  gauntletTotal?: number;
}
