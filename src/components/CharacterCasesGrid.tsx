import React, { useMemo, useState } from 'react';
import { Layers, LayoutGrid, Search, X } from 'lucide-react';
import { getCharacterTraits } from '../game/characterTraits';
import { soundEngine } from '../game/SoundEngine';
import { CharacterConfig, FormConfig, HairStyle } from '../game/types';

export type RosterEraFilter =
  | 'all'
  | 'z_heroes'
  | 'super'
  | 'super_hero'
  | 'villains'
  | 'gt_movies'
  | 'daima';

export type CasesViewMode = 'grouped' | 'all_forms';

export interface CaseSlotMark {
  charId: string;
  formIndex?: number;
  label: string;
  ringClass: string;
  badgeBgClass: string;
}

const ERA_FILTERS: { id: RosterEraFilter; label: string }[] = [
  { id: 'all', label: 'All Fighters' },
  { id: 'z_heroes', label: 'Z Heroes' },
  { id: 'super', label: 'Super & Gods' },
  { id: 'super_hero', label: 'Super Hero' },
  { id: 'villains', label: 'Z Villains' },
  { id: 'gt_movies', label: 'GT & Movies' },
  { id: 'daima', label: 'DAIMA' },
];

const DAIMA_IDS = new Set([
  'sz_goku_mini',
  'sz_vegeta_mini',
  'sz_glorio',
  'dlc_gomah',
  'dlc_majin_kuu',
  'dlc_majin_duu',
  'dlc_tamagami_3',
  'dlc_tamagami_1',
  'dlc_panzy',
  'dlc_piccolo_mini',
  'dlc_goku_daima_adult',
  'dlc_vegeta_daima_adult',
]);

const GT_MOVIE_IDS = new Set([
  'gogeta',
  'shop_gogeta_blue',
  'shop_broly_fp',
  'shop_broly_lssj',
  'goku_gt',
  'vegeta_gt',
  'cooler',
  'janemba',
  'bojack',
  'shop_gogeta_ssj4',
  'shop_vegito_ssj4',
  'shop_goku_ssj4',
  'shop_omega_shenron',
  'shop_baby_vegeta',
  'sz_garlic_jr',
  'sz_dr_wheelo',
  'sz_turles',
  'sz_lord_slug',
  'sz_android_13',
  'sz_tapion',
  'sz_hirudegarn',
  'sz_pan_gt',
  'dlc_super_17',
  'dlc_nuova_shenron',
  'dlc_trunks_gt',
  'dlc_zangya',
  'dlc_pikkon',
  'dlc_chilled',
  'dlc_bardock_ssj',
]);

const SUPER_IDS = new Set([
  'beerus',
  'whis',
  'caulifla',
  'kale',
  'frost',
  'cabba',
  'zamasu',
  'dyspo',
  'toppo',
  'shop_goku_ui',
  'shop_goku_mui',
  'shop_jiren',
  'shop_jiren_fp',
  'shop_vegito_blue',
  'shop_beerus',
  'shop_whis',
  'shop_goku_black',
  'shop_fused_zamasu',
  'shop_kefla',
  'shop_hit',
  'shop_vegeta_ego',
  'shop_gohan_beast',
  'shop_black_frieza',
  'shop_orange_piccolo',
  'shop_moro',
  'sz_goku_super',
  'sz_vegeta_super',
  'sz_bergamo',
  'sz_ribrianne',
  'sz_kakunsa',
  'sz_rozie',
  'sz_anilaza',
  'sz_gamma_1',
  'sz_gamma_2',
  'dlc_gohan_super_hero',
  'dlc_piccolo_super_hero',
  'dlc_cell_max',
  'dlc_champa',
  'dlc_cheelai',
  'dlc_shallot',
]);

const SUPER_HERO_IDS = new Set([
  'sz_gamma_1',
  'sz_gamma_2',
  'dlc_gohan_super_hero',
  'dlc_piccolo_super_hero',
  'dlc_cell_max',
  'shop_gohan_beast',
  'shop_orange_piccolo',
  'sz_pan_gt',
  'gohan',
  'piccolo',
]);

const SCOUTER_IDS = new Set([
  'raditz',
  'nappa',
  'ginyu',
  'bardock',
  'sz_cui',
  'sz_dodoria',
  'sz_zarbon',
  'sz_turles',
  'dlc_fasha',
  'dlc_cheelai',
]);

export function matchesEraFilter(char: CharacterConfig, filter: RosterEraFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'daima') return DAIMA_IDS.has(char.id);
  if (filter === 'super_hero') return SUPER_HERO_IDS.has(char.id);
  if (filter === 'gt_movies') return GT_MOVIE_IDS.has(char.id);
  if (filter === 'super') return SUPER_IDS.has(char.id);
  if (filter === 'villains') {
    return (
      (char.rosterType === 'boss' &&
        !SUPER_IDS.has(char.id) &&
        !GT_MOVIE_IDS.has(char.id)) ||
      char.id === 'frieza' ||
      char.id === 'cell'
    );
  }
  return (
    char.rosterType === 'story' &&
    !SUPER_IDS.has(char.id) &&
    !GT_MOVIE_IDS.has(char.id) &&
    !DAIMA_IDS.has(char.id) &&
    char.id !== 'frieza' &&
    char.id !== 'cell'
  );
}

/**
 * Computes Sparking! ZERO Destruction Points (1-10 DP) for a fighter form.
 */
export function getFormDP(char: CharacterConfig, form: FormConfig): number {
  const score =
    (char.baseAttack * 0.65 + char.baseKiPower * 0.35) * form.powerMult +
    char.maxHp / 4200;
  if (score < 92) return 1;
  if (score < 104) return 2;
  if (score < 114) return 3;
  if (score < 126) return 4;
  if (score < 142) return 5;
  if (score < 162) return 6;
  if (score < 185) return 7;
  if (score < 208) return 8;
  if (score < 228) return 9;
  return 10;
}

interface FighterCaseEmblemProps {
  character: CharacterConfig;
  form?: FormConfig;
  sizeClass?: string;
  closeup?: boolean;
}

const INK = '#070B14';

const renderHairPath = (
  style: HairStyle,
  hairColor: string,
  accentColor: string,
  skinColor: string
) => {
  switch (style) {
    case 'goku_base':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M21 28 L10 21 L19 17 L12 9 L25 13 L30 5 L35 13 L48 9 L42 17 L52 21 L41 28 Z" />
          <path d="M23 20 L27 29 L31 22 L35 29 L39 20 Z" />
        </g>
      );
    case 'goku_ssj':
    case 'gohan_sharp':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M18 28 L10 15 L22 15 L23 4 L31 12 L39 3 L41 14 L52 14 L44 28 Z" />
          <path d="M26 20 L31 30 L36 20 Z" />
          <path d="M26 11 L30 16 L34 10" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.55" />
        </g>
      );
    case 'goku_ssj3':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M15 52 L11 24 L19 8 L31 4 L43 8 L51 24 L47 52 L39 43 L31 48 L23 43 Z" />
        </g>
      );
    case 'vegeta_flame':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M20 27 L17 12 L26 5 L31 2 L36 5 L45 12 L42 27 L31 29 Z" />
          <path d="M25 14 L31 7 L37 14" fill="none" stroke="#FFFFFF" strokeWidth="0.9" opacity="0.4" />
        </g>
      );
    case 'gohan_beast':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M17 28 L11 14 L22 11 L26 1 L32 9 L42 1 L44 13 L51 15 L43 28 Z" />
          <path d="M31 18 L34 33 L39 20 Z" />
        </g>
      );
    case 'trunks_sword':
    case 'android_17':
    case 'android_18':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M17 34 L17 17 Q31 7 45 17 L45 34 L39 27 L35 22 L31 27 L27 22 L23 27 Z" />
        </g>
      );
    case 'broly_wild':
    case 'kefla_wild':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M14 31 L8 16 L19 12 L17 3 L28 10 L34 2 L40 10 L51 4 L48 15 L55 20 L46 31 Z" />
        </g>
      );
    case 'ssj4_mane':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M13 46 L12 20 L20 7 L31 11 L42 7 L50 20 L49 46 L41 38 L31 41 L21 38 Z" />
        </g>
      );
    case 'gotenks_v':
      return (
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M17 28 L14 11 L26 6 L31 15 L36 6 L48 11 L45 28 Z" fill={hairColor} />
          <path d="M20 25 L20 14 L26 10 L28 21 Z" fill={accentColor} />
          <path d="M42 25 L42 14 L36 10 L34 21 Z" fill={accentColor} />
        </g>
      );
    case 'piccolo_turban':
      return (
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M16 25 Q31 6 46 25 Z" fill="#F8FAFC" />
          <path d="M19 25 L43 25" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="31" cy="17" r="3.2" fill={accentColor} />
        </g>
      );
    case 'piccolo_unleashed':
      return (
        <g stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M24 20 L20 9" stroke={skinColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M38 20 L42 9" stroke={skinColor} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M18 28 L11 21 L20 22 Z" fill={skinColor} />
          <path d="M44 28 L51 21 L42 22 Z" fill={skinColor} />
        </g>
      );
    case 'frieza_first':
      return (
        <g stroke={INK} strokeWidth="1.4">
          <path d="M22 22 L9 10 L15 24 Z" fill="#1E293B" />
          <path d="M40 22 L53 10 L47 24 Z" fill="#1E293B" />
          <ellipse cx="31" cy="19" rx="8" ry="4.5" fill={hairColor} />
        </g>
      );
    case 'frieza_second':
    case 'janemba_horns':
    case 'shenron_horns':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M22 23 L14 4 L26 18 Z" />
          <path d="M40 23 L48 4 L36 18 Z" />
        </g>
      );
    case 'frieza_dome':
      return (
        <g stroke={INK} strokeWidth="1.4">
          <ellipse cx="31" cy="19" rx="10" ry="5.5" fill={hairColor} />
          <circle cx="20" cy="30" r="2.6" fill={hairColor} />
          <circle cx="42" cy="30" r="2.6" fill={hairColor} />
        </g>
      );
    case 'cell_crown':
      return (
        <g stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M22 24 L15 7 L28 16 Z" fill={hairColor} />
          <path d="M40 24 L47 7 L34 16 Z" fill={hairColor} />
          <rect x="26" y="16" width="10" height="4.5" rx="1" fill={accentColor} />
        </g>
      );
    case 'cooler_crown':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M20 23 L12 8 L25 17 Z" />
          <path d="M42 23 L50 8 L37 17 Z" />
          <path d="M26 19 L31 6 L36 19 Z" />
        </g>
      );
    case 'buu_antenna':
      return (
        <path
          d="M31 19 Q34 6 44 12"
          fill="none"
          stroke={hairColor}
          strokeWidth="5"
          strokeLinecap="round"
        />
      );
    case 'beerus_ears':
      return (
        <g fill={hairColor} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M22 22 L15 3 L27 17 Z" />
          <path d="M40 22 L47 3 L35 17 Z" />
        </g>
      );
    case 'baby_crest':
      return (
        <g stroke={INK} strokeWidth="1.4">
          <path d="M24 22 L31 6 L38 22 Z" fill={hairColor} />
          <rect x="21" y="25.5" width="20" height="4.5" rx="1" fill={accentColor} />
        </g>
      );
    case 'roshi_beard':
      return (
        <g stroke={INK} strokeWidth="1.4">
          <rect x="20" y="25" width="22" height="5.5" rx="1.5" fill="#18181B" />
          <path d="M22 33 L31 45 L40 33 Z" fill={hairColor} />
        </g>
      );
    case 'gamma_fin_1':
      return (
        <g stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M19 23 Q31 15 43 23 L41 25 Q31 20 21 25 Z" fill="#1E293B" />
          <path d="M27.5 22 L28.5 3 L33.5 3 L34.5 22 Z" fill={hairColor} />
          <rect x="17" y="27" width="3.5" height="6" rx="1" fill="#1E293B" />
          <rect x="41.5" y="27" width="3.5" height="6" rx="1" fill="#1E293B" />
        </g>
      );
    case 'gamma_fin_2':
      return (
        <g stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M19 23 Q31 15 43 23 L41 25 Q31 20 21 25 Z" fill="#1E293B" />
          <path d="M26 22 L19 4 L25 4 L30 20 Z" fill={hairColor} />
          <path d="M36 22 L43 4 L37 4 L32 20 Z" fill={hairColor} />
          <rect x="17" y="27" width="3.5" height="6" rx="1" fill="#1E293B" />
          <rect x="41.5" y="27" width="3.5" height="6" rx="1" fill="#1E293B" />
        </g>
      );
    case 'hit_hood':
    case 'jiren_alien':
    case 'bald_monk':
    default:
      return null;
  }
};

export const FighterCaseEmblem: React.FC<FighterCaseEmblemProps> = ({
  character,
  form,
  sizeClass = 'w-full h-full',
  closeup = false,
}) => {
  const activeForm = form ?? character.forms[0];
  const traits = getCharacterTraits(character, activeForm);
  const skin = activeForm.skinTint ?? character.skinColor;
  const hair = activeForm.hairColor;
  const eyes = activeForm.eyeColor;
  const aura = activeForm.auraColor;
  const uid = `${character.id}-${activeForm.id}`;

  const isFemale = traits.gender === 'female';
  const isMiniOrKid = traits.age === 'mini' || traits.age === 'kid';
  const isMajin =
    activeForm.id.includes('majin') ||
    character.id === 'sz_spopovich' ||
    character.id === 'sz_dabura';
  const hasScouter = SCOUTER_IDS.has(character.id) && activeForm.kiCost === 0;
  const isKrillin = character.id === 'krillin';
  const isTien = character.id === 'tien';
  const isYamcha = character.id === 'yamcha';

  const renderFemaleHair = () => {
    const fh = traits.femaleHair;
    if (fh === 'a18_bob') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M18 37 L17 18 Q31 9 45 18 L44 37 L39 30 L38 22 L31 25 L23 23 L22 31 Z" />
          <path d="M29 14 Q36 18 41 29" fill="none" stroke={INK} strokeWidth="1" />
        </g>
      );
    }
    if (fh === 'videl_pigtails') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M20 27 L10 15 L14 34 L21 28 Z" />
          <path d="M42 27 L52 15 L48 34 L41 28 Z" />
          <path d="M19 25 Q31 10 43 25 L39 22 L31 26 L23 22 Z" />
          <rect x="21" y="18" width="20" height="3.2" rx="1.5" fill="#F8FAFC" />
        </g>
      );
    }
    if (fh === 'kale_ponytail' || fh === 'kefla_ponytail') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M35 15 L50 7 L54 27 L42 25 Z" />
          <path d="M18 29 Q20 11 31 11 Q42 11 44 29 L38 23 L34 29 L31 21 L27 29 L24 22 Z" />
          {fh === 'kefla_ponytail' && (
            <>
              <path d="M17 24 L9 14 L22 14 Z" />
              <path d="M45 24 L53 14 L40 14 Z" />
            </>
          )}
        </g>
      );
    }
    if (fh === 'caulifla_spiky') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M15 32 L10 17 L20 14 L19 5 L29 11 L35 4 L41 12 L52 14 L46 32 L40 24 L36 28 L31 20 L26 28 L22 24 Z" />
        </g>
      );
    }
    if (fh === 'ribrianne_buns') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4">
          <circle cx="17" cy="17" r="6" />
          <circle cx="45" cy="17" r="6" />
          <path d="M20 25 Q31 12 42 25 L31 22 Z" />
          <path d="M27 14 L31 10 L35 14 L31 18 Z" fill="#EC4899" />
        </g>
      );
    }
    if (fh === 'pan_bandana' || fh === 'panzy_mini') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M18 33 L18 17 Q31 9 44 17 L44 33 L39 24 L31 22 L23 24 Z" />
          <rect
            x="19.5"
            y="14"
            width="23"
            height="6.2"
            rx="2.5"
            fill={fh === 'pan_bandana' ? '#F97316' : '#7C3AED'}
          />
        </g>
      );
    }
    if (fh === 'chichi_bun') {
      return (
        <g fill={hair} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <circle cx="31" cy="10" r="6.5" />
          <path d="M19 36 L19 18 Q31 11 43 18 L43 36 L39 24 L31 22 L23 24 Z" />
        </g>
      );
    }
    return renderHairPath(activeForm.hairStyle, hair, character.accentColor, skin);
  };

  return (
    <svg
      viewBox={closeup ? '4 2 54 54' : '0 0 62 62'}
      className={sizeClass}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`poster-bg-${uid}`} cx="50%" cy="46%" r="58%">
          <stop offset="0%" stopColor={aura} stopOpacity="0.88" />
          <stop offset="55%" stopColor={activeForm.auraSecondary} stopOpacity="0.42" />
          <stop offset="100%" stopColor="#070B14" stopOpacity="0.95" />
        </radialGradient>
        <linearGradient id={`skin-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={skin} />
          <stop offset="100%" stopColor={skin} stopOpacity="0.84" />
        </linearGradient>
      </defs>

      {/* Poster Background Wash */}
      <rect x="0" y="0" width="62" height="62" fill={`url(#poster-bg-${uid})`} />

      {/* Manga Speedlines */}
      <g stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1">
        <line x1="31" y1="30" x2="2" y2="6" />
        <line x1="31" y1="30" x2="60" y2="6" />
        <line x1="31" y1="30" x2="1" y2="30" />
        <line x1="31" y1="30" x2="61" y2="30" />
        <line x1="31" y1="30" x2="8" y2="56" />
        <line x1="31" y1="30" x2="54" y2="56" />
      </g>

      {/* Cape */}
      {character.hasCape && (
        <path
          d="M8 62 L14 39 L48 39 L54 62 Z"
          fill={
            character.id === 'sz_gamma_1' || character.id === 'sz_gamma_2'
              ? '#DC2626'
              : '#F8FAFC'
          }
          stroke={INK}
          strokeWidth="1.6"
        />
      )}

      {/* Halo */}
      {character.hasHalo && (
        <ellipse cx="31" cy="7.5" rx="11" ry="3" fill="none" stroke="#FDE047" strokeWidth="2.2" />
      )}

      {/* Sword */}
      {character.hasSword && (
        <path d="M44 9 L52 13 L39 39 L34 36 Z" fill="#CBD5E1" stroke={INK} strokeWidth="1.4" />
      )}

      {/* Torso / Shoulders (Slimmer for Female & Mini/Kid!) */}
      <path
        d={
          isFemale
            ? 'M14 62 Q17 44 31 43 Q45 44 48 62 Z'
            : isMiniOrKid
            ? 'M15 62 Q18 45 31 44 Q44 45 47 62 Z'
            : 'M9 62 Q13 42 31 41 Q49 42 53 62 Z'
        }
        fill={character.primaryColor}
        stroke={INK}
        strokeWidth="1.8"
      />

      {character.outfitStyle === 'saiyan_armor' && !isFemale && (
        <g stroke={INK} strokeWidth="1.4">
          <path d="M9 48 L21 41 L21 53 L10 56 Z" fill={character.secondaryColor} />
          <path d="M53 48 L41 41 L41 53 L52 56 Z" fill={character.secondaryColor} />
        </g>
      )}
      {character.outfitStyle === 'wrath_pelt' && (
        <path
          d="M17 44 Q31 53 45 44 L41 55 Q31 58 21 55 Z"
          fill={character.secondaryColor}
          stroke={INK}
          strokeWidth="1.4"
        />
      )}

      {/* Inner Shirt / Female Crop Collar */}
      <path
        d={
          isFemale
            ? 'M23 44 L31 52 L39 44 L35 43 L27 43 Z'
            : 'M21 43 L31 55 L41 43 L35 41 L27 41 Z'
        }
        fill={character.secondaryColor}
        stroke={INK}
        strokeWidth="1.3"
      />

      {/* Neck (Slender for Female & Mini/Kid) */}
      <rect
        x={isFemale || isMiniOrKid ? '27.2' : '26'}
        y={isMiniOrKid ? '38' : '35.5'}
        width={isFemale || isMiniOrKid ? '7.6' : '10'}
        height="8.5"
        rx="2"
        fill={`url(#skin-grad-${uid})`}
        stroke={INK}
        strokeWidth="1.4"
      />

      {/* Head Group (Enlarged chibi ratio for DAIMA Mini & Kids!) */}
      <g transform={isMiniOrKid ? 'translate(0, 1.5) scale(1.06)' : undefined} style={{ transformOrigin: '31px 30px' }}>
        {/* Ears (Pointed for Namekian/Gomah, Round otherwise) */}
        {traits.face === 'namekian' || character.id === 'dlc_gomah' ? (
          <>
            <path d="M20 29 L13 24 L19 33 Z" fill={skin} stroke={INK} strokeWidth="1.3" />
            <path d="M42 29 L49 24 L43 33 Z" fill={skin} stroke={INK} strokeWidth="1.3" />
          </>
        ) : (
          <>
            <ellipse cx="20.2" cy="30" rx="2.1" ry="3.1" fill={skin} stroke={INK} strokeWidth="1.3" />
            <ellipse cx="41.8" cy="30" rx="2.1" ry="3.1" fill={skin} stroke={INK} strokeWidth="1.3" />
          </>
        )}

        {/* Potara / Gold Earrings */}
        {(traits.hasPotara || character.id === 'kale' || character.id === 'android_18') && (
          <>
            <circle cx="19.6" cy="34" r="1.7" fill={traits.potaraColor ?? '#FACC15'} stroke={INK} strokeWidth="0.8" />
            <circle cx="42.4" cy="34" r="1.7" fill={traits.potaraColor ?? '#FACC15'} stroke={INK} strokeWidth="0.8" />
          </>
        )}

        {/* Face & Jawline: Soft Heart Chin for Female, Round Chibi Cheeks for Mini/Kid, Sharp Jaw for Adult Male */}
        <path
          d={
            isFemale
              ? 'M21 25 Q21 16.5 31 16.5 Q41 16.5 41 25 L39.5 33.5 Q36 39.5 31 40.5 Q26 39.5 22.5 33.5 Z'
              : isMiniOrKid
              ? 'M19.5 27 Q19.5 16 31 16 Q42.5 16 42.5 27 Q42.5 39.5 31 40.5 Q19.5 39.5 19.5 27 Z'
              : 'M20.5 25 Q20.5 16.5 31 16.5 Q41.5 16.5 41.5 25 L40.5 34 Q37 40.5 31 41.5 Q25 40.5 21.5 34 Z'
          }
          fill={`url(#skin-grad-${uid})`}
          stroke={INK}
          strokeWidth="1.7"
        />

        {/* Hair / Horns / Crown */}
        {isFemale ? renderFemaleHair() : renderHairPath(activeForm.hairStyle, hair, character.accentColor, skin)}

        {/* Iconic Face Markings */}
        {isKrillin && (
          <g fill="#7C2D12">
            <circle cx="29" cy="22" r="0.9" />
            <circle cx="33" cy="22" r="0.9" />
            <circle cx="29" cy="24.5" r="0.9" />
            <circle cx="33" cy="24.5" r="0.9" />
          </g>
        )}
        {(isTien || character.id === 'dlc_gomah') && (
          <ellipse
            cx="31"
            cy="22.8"
            rx="1.8"
            ry="2.5"
            fill={character.id === 'dlc_gomah' ? '#EF4444' : '#FEF08A'}
            stroke={INK}
            strokeWidth="1.0"
          />
        )}
        {isMajin && (
          <path d="M28 24 L29.2 21 L31 23.5 L32.8 21 L34 24" fill="none" stroke={INK} strokeWidth="1.3" />
        )}
        {isYamcha && <path d="M23 32 L26 35" stroke="#B45309" strokeWidth="1.2" strokeLinecap="round" />}
        {traits.face === 'frieza_race' && (
          <g stroke="#6B21A8" strokeWidth="1" opacity="0.75">
            <line x1="23" y1="32" x2="25" y2="37" />
            <line x1="39" y1="32" x2="37" y2="37" />
          </g>
        )}

        {/* Rosy Blush for Girls & Chibi Kids */}
        {(isFemale || isMiniOrKid) && (
          <>
            <ellipse cx="24" cy="32.5" rx="2.1" ry="1.0" fill="#FB7185" opacity="0.32" />
            <ellipse cx="38" cy="32.5" rx="2.1" ry="1.0" fill="#FB7185" opacity="0.32" />
          </>
        )}

        {/* Anime Eyes (Female: Large + Eyelashes + Sparkle, Mini/Kid: Big Shiny Chibi, Majin: Black Sclera, Male: Sharp Fierce) */}
        {isFemale ? (
          <g>
            <ellipse cx="26.3" cy="29" rx="3.1" ry="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.0" />
            <ellipse cx="35.7" cy="29" rx="3.1" ry="2.6" fill="#FFFFFF" stroke={INK} strokeWidth="1.0" />
            <circle cx="26.6" cy="29.2" r="1.8" fill={eyes} />
            <circle cx="35.4" cy="29.2" r="1.8" fill={eyes} />
            <circle cx="27.2" cy="28.3" r="0.65" fill="#FFFFFF" />
            <circle cx="36.0" cy="28.3" r="0.65" fill="#FFFFFF" />
            {/* Curved Upper Eyelashes */}
            <path d="M22.2 27.6 Q26.3 25.4 29.4 27.4" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
            <path d="M39.8 27.6 Q35.7 25.4 32.6 27.4" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
            <path d="M23.5 25.2 Q26.5 24.1 29.2 25.6" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
            <path d="M38.5 25.2 Q35.5 24.1 32.8 25.6" fill="none" stroke={INK} strokeWidth="1.1" strokeLinecap="round" />
          </g>
        ) : isMiniOrKid ? (
          <g>
            <ellipse cx="26.1" cy="29" rx="3.4" ry="3.2" fill="#FFFFFF" stroke={INK} strokeWidth="1.1" />
            <ellipse cx="35.9" cy="29" rx="3.4" ry="3.2" fill="#FFFFFF" stroke={INK} strokeWidth="1.1" />
            <circle cx="26.5" cy="29.2" r="2.0" fill={eyes} />
            <circle cx="35.5" cy="29.2" r="2.0" fill={eyes} />
            <circle cx="27.2" cy="28.2" r="0.8" fill="#FFFFFF" />
            <circle cx="36.2" cy="28.2" r="0.8" fill="#FFFFFF" />
            <path d="M23 25.3 Q26.2 24 29.3 25.7" fill="none" stroke={INK} strokeWidth="1.35" strokeLinecap="round" />
            <path d="M39 25.3 Q35.8 24 32.7 25.7" fill="none" stroke={INK} strokeWidth="1.35" strokeLinecap="round" />
          </g>
        ) : (
          <g>
            <path
              d="M23.5 27.5 L29 29 L24 30.5 Z"
              fill={traits.face === 'majin' ? '#090D16' : '#FFFFFF'}
              stroke={INK}
              strokeWidth="0.9"
            />
            <path
              d="M38.5 27.5 L33 29 L38 30.5 Z"
              fill={traits.face === 'majin' ? '#090D16' : '#FFFFFF'}
              stroke={INK}
              strokeWidth="0.9"
            />
            <circle cx="26.8" cy="29" r="1.35" fill={eyes} />
            <circle cx="35.2" cy="29" r="1.35" fill={eyes} />
            <path d="M23 26.2 L29.2 28" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M39 26.2 L32.8 28" stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
          </g>
        )}

        {/* Cat Destroyer Muzzle Nose */}
        {traits.face === 'cat_destroyer' ? (
          <ellipse cx="31" cy="32.8" rx="1.6" ry="1.1" fill={INK} />
        ) : (
          !isKrillin && <path d="M31 30.6 L30.3 32.8 L31.5 33.1" stroke={INK} strokeWidth="0.95" fill="none" />
        )}

        {/* Mustache for Toppo, Roshi, Hercule, Nappa, King Vegeta, Grandpa Gohan */}
        {traits.hasMustache && (
          <path
            d={
              traits.mustacheThick
                ? 'M23.5 34.5 Q31 32 38.5 34.5 L37.5 38 Q31 36 24.5 38 Z'
                : 'M25.5 34.5 Q31 33 36.5 34.5 L36 36.2 Q31 35 26 36.2 Z'
            }
            fill={traits.mustacheColor ?? '#F8FAFC'}
            stroke={INK}
            strokeWidth="1.0"
          />
        )}

        {/* Mouth / Lips */}
        {isFemale ? (
          <path d="M28.8 36.1 Q31 37.3 33.2 36.1" stroke="#E11D48" strokeWidth="1.35" strokeLinecap="round" fill="none" />
        ) : isMiniOrKid ? (
          <path d="M28 35.8 Q31 37.9 34 35.8" stroke={INK} strokeWidth="1.25" strokeLinecap="round" fill="none" />
        ) : (
          <path d="M27.5 36.2 Q31 37.6 34.5 36.2" stroke={INK} strokeWidth="1.2" fill="none" />
        )}

        {/* Saiyan Scouter */}
        {hasScouter && (
          <rect
            x="32.5"
            y="26.5"
            width="9"
            height="5.2"
            rx="1"
            fill="#22C55E"
            fillOpacity="0.65"
            stroke="#15803D"
            strokeWidth="1.1"
          />
        )}
      </g>
    </svg>
  );
};

interface CharacterPosterCaseProps {
  character: CharacterConfig;
  form?: FormConfig;
  displayName?: string;
  selected?: boolean;
  slotMarks?: CaseSlotMark[];
  onClick: () => void;
  showDp?: boolean;
  footerLabel?: string;
}

export const CharacterPosterCase: React.FC<CharacterPosterCaseProps> = ({
  character,
  form,
  displayName,
  selected = false,
  slotMarks = [],
  onClick,
  showDp = true,
  footerLabel,
}) => {
  const activeForm = form ?? character.forms[0];
  const dp = getFormDP(character, activeForm);
  const primaryMark = slotMarks[0];
  const label = displayName ?? character.name;

  return (
    <button
      type="button"
      onClick={() => {
        soundEngine.playMenuClick();
        onClick();
      }}
      title={`${label} — ${activeForm.name}`}
      className={`group relative aspect-[4/4.7] rounded-lg border-2 overflow-hidden flex flex-col text-left transition-all active:scale-95 bg-[#0A1120] ${
        primaryMark
          ? `${primaryMark.ringClass} z-10 scale-[1.02]`
          : selected
            ? 'border-amber-400 ring-2 ring-amber-400/50 z-10'
            : 'border-slate-600/60 hover:border-amber-300 hover:-translate-y-0.5'
      }`}
    >
      {/* Top Poster Art Area */}
      <div className="relative flex-1 w-full overflow-hidden">
        <FighterCaseEmblem character={character} form={activeForm} closeup />

        {/* Top-Left DP Cost */}
        {showDp && (
          <span className="absolute top-1 left-1 px-1 py-0.5 rounded bg-black/75 border border-amber-400/40 font-mono-num text-[10px] font-black text-amber-300 leading-none">
            DP{dp}
          </span>
        )}

        {/* Top-Right Slot Marker or Forms Count */}
        <div className="absolute top-1 right-1 flex items-center gap-0.5">
          {slotMarks.length > 0 ? (
            slotMarks.map((mark) => (
              <span
                key={mark.label}
                className={`px-1.5 py-0.5 rounded text-[9px] font-display font-extrabold leading-none shadow ${mark.badgeBgClass}`}
              >
                {mark.label}
              </span>
            ))
          ) : character.forms.length > 1 && !displayName?.includes('(') ? (
            <span className="px-1 py-0.5 rounded bg-black/75 font-mono-num text-[9px] font-bold text-sky-200 leading-none">
              {character.forms.length}F
            </span>
          ) : null}
        </div>
      </div>

      {/* Bottom Solid Nameplate Bar */}
      <div className="w-full bg-[#060913] border-t border-white/15 px-1.5 py-1.5 shrink-0">
        <div className="font-display text-[11px] sm:text-xs font-bold text-white leading-tight truncate text-center">
          {label}
        </div>
        {footerLabel && (
          <div className="text-[9px] text-amber-300 font-semibold leading-tight truncate text-center">
            {footerLabel}
          </div>
        )}
      </div>
    </button>
  );
};

interface FormCasesStripProps {
  character: CharacterConfig;
  selectedFormIndex: number;
  onSelectForm: (index: number) => void;
  accentTone?: 'sky' | 'rose' | 'amber';
}

export const FormCasesStrip: React.FC<FormCasesStripProps> = ({
  character,
  selectedFormIndex,
  onSelectForm,
  accentTone = 'amber',
}) => {
  const safeIdx = Math.min(selectedFormIndex, character.forms.length - 1);
  const ringMap = {
    sky: 'border-sky-400 bg-sky-500/25 text-white shadow-[0_0_12px_rgba(56,189,248,0.35)]',
    rose: 'border-rose-400 bg-rose-500/25 text-white shadow-[0_0_12px_rgba(244,63,94,0.35)]',
    amber: 'border-amber-400 bg-amber-500/25 text-white shadow-[0_0_12px_rgba(251,191,36,0.35)]',
  };

  return (
    <div className="flex flex-wrap gap-1.5">
      {character.forms.map((form, idx) => {
        const active = idx === safeIdx;
        const dp = getFormDP(character, form);
        return (
          <button
            key={form.id}
            type="button"
            onClick={() => {
              soundEngine.playTransform();
              onSelectForm(idx);
            }}
            className={`group flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-all ${
              active
                ? ringMap[accentTone]
                : 'border-white/15 bg-slate-950/90 text-slate-300 hover:border-white/35 hover:text-white'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-xs shrink-0 border border-white/30"
              style={{
                background: `linear-gradient(135deg, ${form.hairColor}, ${form.auraColor})`,
              }}
            />
            <span className="text-[11px] font-bold leading-none whitespace-nowrap">
              {form.shortName}
            </span>
            <span className="font-mono-num text-[9px] text-amber-300 leading-none">
              DP{dp}
            </span>
          </button>
        );
      })}
    </div>
  );
};

interface CaseEntry {
  key: string;
  char: CharacterConfig;
  form: FormConfig;
  formIndex: number;
  displayName: string;
}

interface CharacterCasesGridProps {
  characters: CharacterConfig[];
  onSelectCharacter: (charId: string) => void;
  onSelectFormCase?: (charId: string, formIndex: number) => void;
  slotMarks?: CaseSlotMark[];
  activeTargetLabel?: string;
  maxHeightClass?: string;
  columnsClass?: string;
  compact?: boolean;
  defaultEra?: RosterEraFilter;
  defaultViewMode?: CasesViewMode;
}

export const CharacterCasesGrid: React.FC<CharacterCasesGridProps> = ({
  characters,
  onSelectCharacter,
  onSelectFormCase,
  slotMarks = [],
  activeTargetLabel,
  maxHeightClass = 'max-h-[500px]',
  columnsClass,
  compact = false,
  defaultEra = 'all',
  defaultViewMode = 'grouped',
}) => {
  const [eraFilter, setEraFilter] = useState<RosterEraFilter>(defaultEra);
  const [viewMode, setViewMode] = useState<CasesViewMode>(defaultViewMode);
  const [searchQuery, setSearchQuery] = useState('');
  const totalFormsCount = useMemo(
    () => characters.reduce((sum, c) => sum + c.forms.length, 0),
    [characters]
  );

  const caseEntries = useMemo<CaseEntry[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const entries: CaseEntry[] = [];

    for (const c of characters) {
      if (!matchesEraFilter(c, eraFilter)) continue;

      if (viewMode === 'grouped') {
        if (
          q &&
          !c.name.toLowerCase().includes(q) &&
          !c.race.toLowerCase().includes(q) &&
          !c.title.toLowerCase().includes(q) &&
          !c.forms.some(
            (f) => f.name.toLowerCase().includes(q) || f.shortName.toLowerCase().includes(q)
          )
        ) {
          continue;
        }
        entries.push({
          key: c.id,
          char: c,
          form: c.forms[0],
          formIndex: 0,
          displayName: c.name,
        });
      } else {
        c.forms.forEach((f, idx) => {
          const label =
            c.forms.length === 1 || idx === 0 ? c.name : `${c.name} (${f.shortName})`;
          if (
            q &&
            !label.toLowerCase().includes(q) &&
            !f.name.toLowerCase().includes(q) &&
            !c.race.toLowerCase().includes(q) &&
            !c.title.toLowerCase().includes(q)
          ) {
            return;
          }
          entries.push({
            key: `${c.id}__${f.id}`,
            char: c,
            form: f,
            formIndex: idx,
            displayName: label,
          });
        });
      }
    }

    return entries;
  }, [characters, eraFilter, viewMode, searchQuery]);

  const gridColsClass =
    columnsClass ??
    (compact
      ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2.5'
      : 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-2.5');

  return (
    <div className="flex flex-col gap-2.5 min-h-0 flex-1">
      {/* Filter Controls Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Grouped vs All 234 Forms Toggle */}
          <div className="flex rounded-lg border border-white/15 bg-slate-950 p-0.5 mr-1">
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setViewMode('grouped');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                viewMode === 'grouped'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Layers className="w-3 h-3" />
              Fighters ({characters.length})
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playMenuClick();
                setViewMode('all_forms');
              }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold transition-colors ${
                viewMode === 'all_forms'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              All Forms ({totalFormsCount})
            </button>
          </div>

          {ERA_FILTERS.map((f) => {
            const active = eraFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => {
                  soundEngine.playMenuClick();
                  setEraFilter(f.id);
                }}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-950/90 border border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          {activeTargetLabel && (
            <span className="text-[11px] font-semibold text-sky-300 whitespace-nowrap">
              {activeTargetLabel}
            </span>
          )}
          <span className="font-mono-num text-[11px] text-slate-400 whitespace-nowrap">
            {caseEntries.length} Cases
          </span>

          <div className="relative w-full sm:w-44">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search character..."
              className="w-full bg-slate-950 border border-white/15 rounded-lg pl-8 pr-7 py-1 text-xs text-white focus:outline-none focus:border-amber-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Scrollable Cases Poster Grid */}
      <div className={`${maxHeightClass} overflow-y-auto pr-1 py-1`}>
        {caseEntries.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-white/10 rounded-xl">
            No cases match &ldquo;{searchQuery}&rdquo; in this filter.
          </div>
        ) : (
          <div className={`grid ${gridColsClass}`}>
            {caseEntries.map((entry) => {
              const matchedMarks = slotMarks.filter((m) =>
                viewMode === 'grouped' || m.formIndex === undefined
                  ? m.charId === entry.char.id
                  : m.charId === entry.char.id && m.formIndex === entry.formIndex
              );

              return (
                <CharacterPosterCase
                  key={entry.key}
                  character={entry.char}
                  form={entry.form}
                  displayName={entry.displayName}
                  slotMarks={matchedMarks}
                  onClick={() => {
                    if (onSelectFormCase) {
                      onSelectFormCase(entry.char.id, entry.formIndex);
                    } else {
                      onSelectCharacter(entry.char.id);
                    }
                  }}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
