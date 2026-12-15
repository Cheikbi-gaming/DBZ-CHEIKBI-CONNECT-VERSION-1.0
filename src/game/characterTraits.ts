import { CharacterConfig, FormConfig } from './types';

export type GenderBody = 'male' | 'female';
export type AgeStature = 'mini' | 'kid' | 'teen' | 'adult' | 'giant';
export type FaceArchetype =
  | 'female_anime'
  | 'kid_round'
  | 'saiyan_sharp'
  | 'frieza_race'
  | 'namekian'
  | 'majin'
  | 'bio_android'
  | 'cat_destroyer'
  | 'alien_jiren'
  | 'moustache_sage';

export type FemaleHairVariant =
  | 'a18_bob'
  | 'videl_pigtails'
  | 'caulifla_spiky'
  | 'kale_ponytail'
  | 'kefla_ponytail'
  | 'pan_bandana'
  | 'ribrianne_buns'
  | 'kakunsa_wild'
  | 'rozie_braids'
  | 'panzy_mini'
  | 'fasha_bob'
  | 'chichi_bun'
  | 'cheelai_wave'
  | 'zangya_flow';

export interface CharacterTraits {
  gender: GenderBody;
  age: AgeStature;
  face: FaceArchetype;
  heightScale: number;
  headScale: number;
  shoulderScale: number;
  waistScale: number;
  chestBulk: number;
  hasEyelashes: boolean;
  hasPotara?: boolean;
  potaraColor?: string;
  hasMustache?: boolean;
  mustacheColor?: string;
  mustacheThick?: boolean;
  hasChubbyCheeks?: boolean;
  hasHeadband?: boolean;
  headbandColor?: string;
  hasThirdEye?: boolean;
  femaleHair?: FemaleHairVariant;
  isMecha?: boolean;
  isRoundBody?: boolean;
}

const FEMALE_IDS = new Set([
  'android_18',
  'caulifla',
  'kale',
  'shop_kefla',
  'sz_videl',
  'sz_ribrianne',
  'sz_kakunsa',
  'sz_rozie',
  'sz_pan_gt',
  'dlc_panzy',
  'dlc_fasha',
  'dlc_chichi',
  'dlc_cheelai',
  'dlc_zangya',
]);

const MINI_DAIMA_IDS = new Set([
  'sz_goku_mini',
  'sz_vegeta_mini',
  'dlc_piccolo_mini',
  'dlc_panzy',
]);

const KID_IDS = new Set([
  'goten',
  'kid_trunks',
  'gotenks',
  'sz_kid_goku',
  'sz_kid_gohan',
  'sz_pan_gt',
  'sz_chiaotzu',
  'sz_cell_jr',
  'sz_saibaman',
  'sz_babidi',
  'sz_guldo',
]);

const TEEN_IDS = new Set(['cabba', 'sz_uub', 'sz_tapion']);

const GIANT_IDS = new Set([
  'nappa',
  'shop_broly_fp',
  'shop_broly_lssj',
  'shop_jiren',
  'shop_jiren_fp',
  'toppo',
  'android_16',
  'bojack',
  'sz_recoome',
  'sz_dodoria',
  'sz_king_cold',
  'sz_bergamo',
  'sz_anilaza',
  'sz_dr_wheelo',
  'sz_lord_slug',
  'sz_hirudegarn',
  'sz_spopovich',
  'dlc_majin_duu',
  'dlc_tamagami_3',
  'dlc_tamagami_1',
  'dlc_cell_max',
]);

const POTARA_IDS = new Set([
  'vegito',
  'shop_vegito_blue',
  'shop_vegito_ssj4',
  'zamasu',
  'shop_goku_black',
  'shop_fused_zamasu',
  'shop_kefla',
  'sz_supreme_kai',
  'sz_kibito_kai',
]);

export function getCharacterTraits(
  character: CharacterConfig,
  form?: FormConfig
): CharacterTraits {
  const id = character.id;
  const activeForm = form ?? character.forms[0];
  const formId = activeForm?.id ?? '';

  const isFemale = FEMALE_IDS.has(id);
  const isMini = MINI_DAIMA_IDS.has(id) || (id === 'dlc_gomah' && !formId.includes('giant'));
  const isKid = KID_IDS.has(id);
  const isTeen = TEEN_IDS.has(id);
  const isGreatApe =
    formId.includes('ozaru') || formId.includes('ape') || id === 'sz_hirudegarn';

  const isBerserkKale = id === 'kale' && formId.includes('berserk');
  const isGiant =
    isGreatApe ||
    GIANT_IDS.has(id) ||
    formId.includes('giant') ||
    formId.includes('grade3') ||
    (activeForm?.bulkScale ?? 1) >= 1.24;

  let age: AgeStature = 'adult';
  if (isGiant) age = 'giant';
  else if (isMini) age = 'mini';
  else if (isKid) age = 'kid';
  else if (isTeen) age = 'teen';

  let heightScale = 1.0;
  let headScale = 1.0;
  let shoulderScale = 1.0;
  let waistScale = 1.0;
  let chestBulk = 1.0;

  if (age === 'mini') {
    heightScale = id === 'dlc_gomah' ? 0.58 : 0.62;
    headScale = id === 'dlc_gomah' ? 1.38 : 1.32;
    shoulderScale = 0.84;
    waistScale = id === 'dlc_gomah' ? 1.15 : 0.94;
    chestBulk = id === 'dlc_gomah' ? 1.05 : 0.86;
  } else if (age === 'kid') {
    heightScale = id === 'gotenks' ? 0.72 : id === 'sz_pan_gt' ? 0.63 : 0.66;
    headScale = 1.24;
    shoulderScale = 0.85;
    waistScale = 0.92;
    chestBulk = 0.88;
  } else if (age === 'teen') {
    heightScale = 0.88;
    headScale = 1.06;
    shoulderScale = 0.92;
    waistScale = 0.92;
    chestBulk = 0.92;
  } else if (age === 'giant') {
    heightScale =
      isGreatApe || id === 'sz_anilaza' || id === 'sz_hirudegarn' || id === 'dlc_gomah'
        ? 1.4
        : 1.16;
    headScale = 0.94;
    shoulderScale = 1.22;
    waistScale = 1.14;
    chestBulk = 1.26;
  }

  if (isFemale && !isBerserkKale) {
    heightScale = age === 'mini' || age === 'kid' ? 0.62 : 0.94;
    shoulderScale = 0.78;
    waistScale = 0.72;
    chestBulk = 0.84;
    if (id === 'sz_ribrianne') {
      waistScale = 1.18;
      chestBulk = 1.15;
    }
  } else if (isFemale && isBerserkKale) {
    heightScale = 1.08;
    shoulderScale = 1.1;
    waistScale = 0.84;
    chestBulk = 1.12;
  }

  let face: FaceArchetype = 'saiyan_sharp';
  if (isFemale) {
    face = 'female_anime';
  } else if (
    id === 'piccolo' ||
    id === 'shop_orange_piccolo' ||
    id === 'dlc_piccolo_super_hero' ||
    id === 'sz_nail' ||
    id === 'sz_lord_slug' ||
    id === 'dlc_piccolo_mini' ||
    id === 'dlc_king_piccolo' ||
    id === 'dlc_pikkon'
  ) {
    face = 'namekian';
  } else if (
    id === 'majin_buu' ||
    id === 'super_buu' ||
    id === 'kid_buu' ||
    id === 'buu_ultimate' ||
    id === 'sz_evil_buu' ||
    id === 'sz_buutenks' ||
    id === 'dlc_majin_kuu' ||
    id === 'dlc_majin_duu'
  ) {
    face = 'majin';
  } else if (age === 'mini' || age === 'kid') {
    face = 'kid_round';
  } else if (
    id === 'frieza' ||
    id === 'shop_black_frieza' ||
    id === 'sz_mecha_frieza' ||
    id === 'sz_king_cold' ||
    id === 'cooler' ||
    id === 'frost' ||
    id === 'dlc_chilled'
  ) {
    face = 'frieza_race';
  } else if (
    id === 'imperfect_cell' ||
    id === 'perfect_cell' ||
    id === 'cell' ||
    id === 'sz_cell_jr' ||
    id === 'dlc_cell_max'
  ) {
    face = 'bio_android';
  } else if (id === 'beerus' || id === 'shop_beerus' || id === 'dyspo' || id === 'dlc_champa') {
    face = 'cat_destroyer';
  } else if (
    id === 'shop_jiren' ||
    id === 'shop_jiren_fp' ||
    id === 'shop_hit' ||
    id === 'sz_anilaza' ||
    id === 'sz_glorio' ||
    id === 'dlc_tamagami_3' ||
    id === 'dlc_tamagami_1'
  ) {
    face = 'alien_jiren';
  } else if (
    id === 'roshi' ||
    id === 'toppo' ||
    id === 'sz_hercule' ||
    id === 'sz_dr_gero' ||
    id === 'nappa' ||
    id === 'dlc_king_vegeta' ||
    id === 'dlc_grandpa_gohan' ||
    id === 'dlc_tao'
  ) {
    face = 'moustache_sage';
  }

  let femaleHair: FemaleHairVariant | undefined;
  if (id === 'android_18') femaleHair = 'a18_bob';
  else if (id === 'sz_videl') femaleHair = 'videl_pigtails';
  else if (id === 'caulifla') femaleHair = 'caulifla_spiky';
  else if (id === 'kale') femaleHair = 'kale_ponytail';
  else if (id === 'shop_kefla') femaleHair = 'kefla_ponytail';
  else if (id === 'sz_pan_gt') femaleHair = 'pan_bandana';
  else if (id === 'sz_ribrianne') femaleHair = 'ribrianne_buns';
  else if (id === 'sz_kakunsa') femaleHair = 'kakunsa_wild';
  else if (id === 'sz_rozie') femaleHair = 'rozie_braids';
  else if (id === 'dlc_panzy') femaleHair = 'panzy_mini';
  else if (id === 'dlc_fasha') femaleHair = 'fasha_bob';
  else if (id === 'dlc_chichi') femaleHair = 'chichi_bun';
  else if (id === 'dlc_cheelai') femaleHair = 'cheelai_wave';
  else if (id === 'dlc_zangya') femaleHair = 'zangya_flow';

  const hasPotara = POTARA_IDS.has(id);
  const potaraColor =
    id === 'shop_kefla' || id === 'zamasu' || id === 'shop_fused_zamasu' || id === 'sz_supreme_kai'
      ? '#4ADE80'
      : id === 'shop_goku_black'
      ? '#FACC15'
      : '#F59E0B';

  const hasMustache =
    id === 'toppo' ||
    id === 'roshi' ||
    id === 'sz_hercule' ||
    id === 'sz_dr_gero' ||
    id === 'nappa' ||
    id === 'sz_king_cold' ||
    id === 'sz_android_19' ||
    id === 'dlc_king_vegeta' ||
    id === 'dlc_grandpa_gohan' ||
    id === 'dlc_tao';

  const mustacheColor =
    id === 'toppo' || id === 'roshi' || id === 'sz_dr_gero' || id === 'dlc_grandpa_gohan'
      ? '#F8FAFC'
      : id === 'dlc_king_vegeta'
      ? '#451A03'
      : '#18181B';

  return {
    gender: isFemale ? 'female' : 'male',
    age,
    face,
    heightScale,
    headScale,
    shoulderScale,
    waistScale,
    chestBulk,
    hasEyelashes: isFemale,
    hasPotara,
    potaraColor,
    hasMustache,
    mustacheColor,
    mustacheThick: id === 'toppo' || id === 'roshi' || id === 'sz_dr_gero' || id === 'dlc_grandpa_gohan',
    hasChubbyCheeks:
      age === 'mini' ||
      age === 'kid' ||
      id === 'majin_buu' ||
      id === 'dlc_majin_duu' ||
      id === 'sz_android_19' ||
      id === 'sz_yajirobe' ||
      id === 'sz_dodoria' ||
      id === 'sz_ribrianne' ||
      id === 'dlc_champa',
    hasHeadband: id === 'sz_videl' || id === 'sz_pan_gt' || id === 'bardock' || id === 'dlc_bardock_ssj',
    headbandColor:
      id === 'sz_videl'
        ? '#F8FAFC'
        : id === 'sz_pan_gt'
        ? '#F97316'
        : '#DC2626',
    hasThirdEye: id === 'dlc_gomah' || id === 'tien',
    femaleHair,
    isMecha: id === 'sz_mecha_frieza' || id === 'sz_dr_wheelo' || id === 'sz_android_19',
    isRoundBody:
      id === 'majin_buu' ||
      id === 'dlc_majin_duu' ||
      id === 'dlc_champa' ||
      id === 'sz_dodoria' ||
      id === 'sz_yajirobe' ||
      id === 'sz_android_19' ||
      id === 'sz_ribrianne' ||
      id === 'sz_guldo',
  };
}
