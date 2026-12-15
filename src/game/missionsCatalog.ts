import { AchievementDef, MissionChallenge, SaveData } from './types';

export const CHALLENGE_MISSIONS: MissionChallenge[] = [
  {
    id: 'mission_first_win',
    title: 'First Z-Victory',
    description: 'Win 1 battle in any mode.',
    target: 1,
    coinReward: 300,
    xpReward: 150,
    metric: 'wins',
  },
  {
    id: 'mission_5_wins',
    title: 'Seasoned Fighter',
    description: 'Win 5 total battles across any mode.',
    target: 5,
    coinReward: 700,
    xpReward: 350,
    metric: 'wins',
  },
  {
    id: 'mission_combo_12',
    title: 'Sonic Rush Chain',
    description: 'Achieve a 12-hit Rush Combo in battle.',
    target: 12,
    coinReward: 600,
    xpReward: 260,
    metric: 'maxCombo',
  },
  {
    id: 'mission_transform_5',
    title: 'Ascended Warrior',
    description: 'Trigger 5 mid-battle transformations.',
    target: 5,
    coinReward: 550,
    xpReward: 250,
    metric: 'transformations',
  },
  {
    id: 'mission_story_3',
    title: 'Saiyan Saga Cleared',
    description: 'Complete 3 Story Mode missions.',
    target: 3,
    coinReward: 850,
    xpReward: 400,
    metric: 'storyMissions',
  },
  {
    id: 'mission_story_10',
    title: 'Defender of Earth',
    description: 'Complete 10 Story Mode missions.',
    target: 10,
    coinReward: 1600,
    xpReward: 800,
    metric: 'storyMissions',
  },
  {
    id: 'mission_boss_rush',
    title: 'Boss Rush Challenger',
    description: 'Defeat at least 3 bosses in a Boss Rush run.',
    target: 3,
    coinReward: 1200,
    xpReward: 550,
    metric: 'bossRushBest',
  },
  {
    id: 'mission_survival_4',
    title: 'Endurance Instinct',
    description: 'Reach Wave 4 in Survival Mode.',
    target: 4,
    coinReward: 1300,
    xpReward: 600,
    metric: 'survivalBest',
  },
];

export function getMissionProgress(mission: MissionChallenge, data: SaveData): number {
  switch (mission.metric) {
    case 'wins':
      return data.stats.totalWins;
    case 'storyMissions':
      return data.completedStoryMissions.length;
    case 'transformations':
      return data.stats.totalTransformations;
    case 'maxCombo':
      return data.stats.highestCombo;
    case 'shopOwned':
      return data.purchasedShopCharacters.length;
    case 'bossRushBest':
      return data.stats.bossRushBest;
    case 'survivalBest':
      return data.stats.survivalBest;
  }
}

export const ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'ach_saiyan_saga',
    title: 'Guardian of Earth',
    description: 'Complete all Saiyan Saga missions.',
    coinReward: 600,
    titleReward: 'Earth Guardian',
    check: (d) =>
      ['saiyan_1_raditz', 'saiyan_2_nappa', 'saiyan_3_vegeta'].every((id) =>
        d.completedStoryMissions.includes(id)
      ),
  },
  {
    id: 'ach_frieza_saga',
    title: 'Legend of Super Saiyan',
    description: 'Complete all Namek & Frieza Saga missions.',
    coinReward: 900,
    titleReward: 'Legendary Super Saiyan',
    check: (d) =>
      ['namek_1_ginyu', 'namek_2_frieza', 'namek_3_ssj_goku'].every((id) =>
        d.completedStoryMissions.includes(id)
      ),
  },
  {
    id: 'ach_cell_saga',
    title: 'Beyond Super Saiyan',
    description: 'Defeat Perfect Cell with Super Saiyan 2 Gohan.',
    coinReward: 1200,
    titleReward: 'Cell Games Champion',
    check: (d) => d.completedStoryMissions.includes('cell_5_ssj2_gohan'),
  },
  {
    id: 'ach_buu_saga',
    title: 'Spirit of the Universe',
    description: 'Complete the Majin Buu Saga.',
    coinReward: 1500,
    titleReward: 'Potara Champion',
    check: (d) => d.completedStoryMissions.includes('buu_5_kid_buu'),
  },
  {
    id: 'ach_top_saga',
    title: 'Mortal Beyond Gods',
    description: 'Clear the Tournament of Power finale against Jiren.',
    coinReward: 2500,
    titleReward: 'Ultra Instinct Master',
    check: (d) => d.completedStoryMissions.includes('top_3_jiren'),
  },
  {
    id: 'ach_combo_20',
    title: 'Lightning Martial Artist',
    description: 'Land a 20-hit combo in battle.',
    coinReward: 800,
    titleReward: 'Z-Combo Legend',
    check: (d) => d.stats.highestCombo >= 20,
  },
  {
    id: 'ach_shop_collector',
    title: 'Capsule Corp VIP',
    description: 'Purchase at least 5 Shop-exclusive characters.',
    coinReward: 1400,
    titleReward: 'Ultimate Collector',
    check: (d) => d.purchasedShopCharacters.length >= 5,
  },
  {
    id: 'ach_all_shop',
    title: 'Multiverse Roster Master',
    description: 'Unlock 14 or more Shop-exclusive characters.',
    coinReward: 5000,
    titleReward: 'Omniverse Sovereign',
    check: (d) => d.purchasedShopCharacters.length >= 14,
  },
];
