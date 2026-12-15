import { SHOP_EXCLUSIVE_CHARACTERS } from './characters';
import { ShopItem } from './types';

export const SHOP_ITEMS: ShopItem[] = [
  // Exclusive Characters (automatically mapped from SHOP_EXCLUSIVE_CHARACTERS - FREE!)
  ...SHOP_EXCLUSIVE_CHARACTERS.map((char) => ({
    id: `char_${char.id}`,
    category: 'character' as const,
    name: char.name,
    description: `${char.title} · ${char.fightingStyle} · ${char.forms.length} Form${
      char.forms.length > 1 ? 's' : ''
    }`,
    price: 0,
    charId: char.id,
    colorHex: char.forms[0].auraColor,
    statTag: `ATK ${char.baseAttack} · SPD ${char.baseSpeed}`,
  })),

  // Custom Auras
  {
    id: 'aura_god_crimson',
    category: 'aura',
    name: 'Divine Crimson Aura',
    description: 'Swirling crimson-gold godly flame aura equippable on any fighter.',
    price: 750,
    colorHex: '#EF4444',
    statTag: '+8% Ki Charge Speed',
  },
  {
    id: 'aura_cosmic_nebula',
    category: 'aura',
    name: 'Cosmic Nebula Aura',
    description: 'Deep astral violet & cyan stardust energy shroud.',
    price: 900,
    colorHex: '#8B5CF6',
    statTag: '+10% Beam Clarity',
  },
  {
    id: 'aura_emerald_berserk',
    category: 'aura',
    name: 'Emerald Berserker Aura',
    description: 'High-voltage lime & emerald legendary Saiyan sparks.',
    price: 950,
    colorHex: '#10B981',
    statTag: '+8% Heavy Smash',
  },

  // Costumes / Color Variants
  {
    id: 'costume_xeno_dark',
    category: 'costume',
    name: 'Time Patroller Dark Armor',
    description: 'Obsidian & gold Time Patrol tactical attire overlay.',
    price: 850,
    colorHex: '#F59E0B',
    statTag: '+5% Defense',
  },
  {
    id: 'costume_royal_platinum',
    category: 'costume',
    name: 'Royal Platinum Gi / Plate',
    description: 'Sleek silver-trimmed championship attire.',
    price: 1100,
    colorHex: '#E2E8F0',
    statTag: '+5% Speed',
  },

  // Special Ability Scrolls
  {
    id: 'ability_zenkai_surge',
    category: 'ability',
    name: 'Zenkai Surge Scroll',
    description: 'Boosts attack power when HP falls below 35%.',
    price: 1200,
    colorHex: '#F97316',
    statTag: '+15% Low-HP ATK',
  },
  {
    id: 'ability_ki_mastery',
    category: 'ability',
    name: 'Divine Ki Mastery Scroll',
    description: 'Reduces Super & Ultimate Ki consumption by 15%.',
    price: 1400,
    colorHex: '#38BDF8',
    statTag: '-15% Ki Cost',
  },

  // Victory Animations
  {
    id: 'victory_ascended_pose',
    category: 'victory',
    name: 'Ascended Sky Pose',
    description: 'Victory aura burst and golden shockwave pose on KO.',
    price: 650,
    colorHex: '#FACC15',
    statTag: 'Victory FX',
  },
  {
    id: 'victory_hakai_flare',
    category: 'victory',
    name: 'Destroyer Flare Finale',
    description: 'Purple Hakai ring finisher banner upon victory.',
    price: 800,
    colorHex: '#A855F7',
    statTag: 'Victory FX',
  },
];
