import { AudioOptions } from './types';

export type SongTrack =
  | 'title_theme'
  | 'battle_rock'
  | 'boss_fury'
  | 'menu_chill'
  | 'saiyan_arrival'
  | 'kaioken_overdrive'
  | 'namek_horizon'
  | 'super_saiyan_legend'
  | 'ginyu_funk'
  | 'android_assault'
  | 'cell_games_tension'
  | 'ssj2_awakening'
  | 'majin_chaos'
  | 'vegeta_pride'
  | 'potara_fusion'
  | 'god_ritual'
  | 'beerus_judgment'
  | 'golden_emperor'
  | 'universe_six_clash'
  | 'hit_time_skip'
  | 'rose_divinity'
  | 'vegito_blue_surge'
  | 'tournament_void'
  | 'ultra_instinct_omen'
  | 'jiren_titan'
  | 'broly_rampage'
  | 'gogeta_stardust'
  | 'beast_roar'
  | 'gt_grand_tour'
  | 'ssj4_primal'
  | 'janemba_nether'
  | 'kame_sunset'
  | 'snake_way_run'
  | 'zeno_cosmos'
  | 'east_district_439'
  | 'bt2_crisis'
  | 'bt2_fly_high'
  | 'bt2_dark_half'
  | 'bt3_dynamite_battle'
  | 'bt3_edge_of_spirit'
  | 'bt3_power_scale';

export interface SongMeta {
  id: SongTrack;
  label: string;
  category:
    | 'Main'
    | 'Z Saga'
    | 'Super'
    | 'Movies & GT'
    | 'Exploration'
    | 'Legacy of Goku II'
    | 'Tenkaichi 2 & 3';
}

export const SONG_LIST: SongMeta[] = [
  { id: 'title_theme', label: '01 · Heroic Spirit (Title)', category: 'Main' },
  { id: 'battle_rock', label: '02 · Sparking Edge (Battle)', category: 'Main' },
  { id: 'boss_fury', label: '03 · God Clash (Boss)', category: 'Main' },
  { id: 'menu_chill', label: '04 · Capsule Lounge', category: 'Main' },
  { id: 'saiyan_arrival', label: '05 · Saiyan Pod Arrival', category: 'Z Saga' },
  { id: 'kaioken_overdrive', label: '06 · Kaioken x4 Overdrive', category: 'Z Saga' },
  { id: 'namek_horizon', label: '07 · Namek Emerald Horizon', category: 'Z Saga' },
  { id: 'super_saiyan_legend', label: '08 · Legend of Super Saiyan', category: 'Z Saga' },
  { id: 'ginyu_funk', label: '09 · Ginyu Force Funk', category: 'Z Saga' },
  { id: 'android_assault', label: '10 · Android Steel Assault', category: 'Z Saga' },
  { id: 'cell_games_tension', label: '11 · Cell Games Showdown', category: 'Z Saga' },
  { id: 'ssj2_awakening', label: '12 · SSJ2 Thunder Awakening', category: 'Z Saga' },
  { id: 'majin_chaos', label: '13 · Majin Chaos Unleashed', category: 'Z Saga' },
  { id: 'vegeta_pride', label: '14 · Royal Saiyan Pride', category: 'Z Saga' },
  { id: 'potara_fusion', label: '15 · Potara Fusion Miracle', category: 'Z Saga' },
  { id: 'god_ritual', label: '16 · Super Saiyan God Ritual', category: 'Super' },
  { id: 'beerus_judgment', label: '17 · Destroyer’s Judgment', category: 'Super' },
  { id: 'golden_emperor', label: '18 · Golden Emperor Frieza', category: 'Super' },
  { id: 'universe_six_clash', label: '19 · Universe 6 Clash', category: 'Super' },
  { id: 'hit_time_skip', label: '20 · Time-Skip Assassin', category: 'Super' },
  { id: 'rose_divinity', label: '21 · Crimson Rosé Divinity', category: 'Super' },
  { id: 'vegito_blue_surge', label: '22 · Final Kamehameha Surge', category: 'Super' },
  { id: 'tournament_void', label: '23 · Tournament of Power Void', category: 'Super' },
  { id: 'ultra_instinct_omen', label: '24 · Ultra Instinct Omen', category: 'Super' },
  { id: 'jiren_titan', label: '25 · Unstoppable Titan Jiren', category: 'Super' },
  { id: 'broly_rampage', label: '26 · Berserker Wrath Rampage', category: 'Movies & GT' },
  { id: 'gogeta_stardust', label: '27 · Stardust Breaker Blitz', category: 'Movies & GT' },
  { id: 'beast_roar', label: '28 · Beast Awakening Roar', category: 'Movies & GT' },
  { id: 'gt_grand_tour', label: '29 · GT Cosmic Grand Tour', category: 'Movies & GT' },
  { id: 'ssj4_primal', label: '30 · Primal Crimson SSJ4', category: 'Movies & GT' },
  { id: 'janemba_nether', label: '31 · Netherworld Phantasm', category: 'Movies & GT' },
  { id: 'kame_sunset', label: '32 · Kame House Sunset', category: 'Exploration' },
  { id: 'snake_way_run', label: '33 · Million-Mile Snake Way', category: 'Exploration' },
  { id: 'zeno_cosmos', label: '34 · Omni-King’s Cosmic Palace', category: 'Exploration' },
  {
    id: 'east_district_439',
    label: '35 · East District 439 (Legacy of Goku II)',
    category: 'Legacy of Goku II',
  },
  { id: 'bt2_crisis', label: '36 · Crisis (Budokai Tenkaichi 2)', category: 'Tenkaichi 2 & 3' },
  { id: 'bt2_fly_high', label: '37 · Fly High (Budokai Tenkaichi 2)', category: 'Tenkaichi 2 & 3' },
  { id: 'bt2_dark_half', label: '38 · Dark Half (Budokai Tenkaichi 2)', category: 'Tenkaichi 2 & 3' },
  {
    id: 'bt3_dynamite_battle',
    label: '39 · Dynamite Battle (Budokai Tenkaichi 3)',
    category: 'Tenkaichi 2 & 3',
  },
  {
    id: 'bt3_edge_of_spirit',
    label: '40 · Edge of Spirit (Budokai Tenkaichi 3)',
    category: 'Tenkaichi 2 & 3',
  },
  {
    id: 'bt3_power_scale',
    label: '41 · Power of Scale (Budokai Tenkaichi 3)',
    category: 'Tenkaichi 2 & 3',
  },
];

interface SongPattern {
  tempoMs: number;
  lead: number[];
  bass: number[];
  harmony: number[];
  arpeggio?: number[];
  subLead?: number[];
  wave: OscillatorType;
  chill?: boolean;
  cutoff?: number;
  style?: 'default' | 'gba_legacy' | 'tenkaichi_rock';
}

const SCALE_NOTES: Record<string, number[]> = {
  cMaj: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25],
  aMin: [220.0, 246.94, 261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
  dMin: [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25, 587.33, 659.25, 698.46],
  ePhr: [329.63, 349.23, 415.3, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99],
  fMin: [349.23, 392.0, 415.3, 466.16, 523.25, 554.37, 622.25, 698.46, 783.99, 830.61],
  gMix: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77],
};

function makePattern(
  scaleKey: keyof typeof SCALE_NOTES,
  tempoMs: number,
  seed: number,
  wave: OscillatorType,
  chill = false
): SongPattern {
  const s = SCALE_NOTES[scaleKey];
  const lead: number[] = [];
  for (let i = 0; i < 32; i++) {
    const rest = !chill && i % 8 === 7 && seed % 2 === 1;
    if (rest) {
      lead.push(0);
    } else {
      const idx = (i * (2 + (seed % 3)) + Math.floor(i / 4) * (seed % 5) + seed) % s.length;
      lead.push(s[idx]);
    }
  }
  const bass = [0, 0, 2, 2, 3, 3, 4, 2].map((off) => s[(off + seed) % 5] * 0.5);
  const harmony = [0, 3, 4, 2].map((off) => s[(off + seed) % 6]);
  return {
    tempoMs,
    lead,
    bass,
    harmony,
    wave,
    chill,
    cutoff: chill ? 1250 : 2250,
  };
}

const SONGS: Record<SongTrack, SongPattern> = {
  title_theme: {
    tempoMs: 165,
    wave: 'sawtooth',
    lead: [
      392.0, 440.0, 493.88, 523.25, 493.88, 440.0, 392.0, 329.63,
      349.23, 392.0, 440.0, 523.25, 587.33, 523.25, 493.88, 440.0,
      392.0, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0, 392.0,
      440.0, 493.88, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88,
    ],
    bass: [130.81, 130.81, 146.83, 146.83, 164.81, 164.81, 146.83, 130.81],
    harmony: [261.63, 293.66, 329.63, 349.23],
  },
  battle_rock: {
    tempoMs: 132,
    wave: 'sawtooth',
    lead: [
      329.63, 0, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63,
      293.66, 329.63, 392.0, 523.25, 493.88, 440.0, 392.0, 329.63,
      440.0, 493.88, 523.25, 659.25, 587.33, 523.25, 493.88, 440.0,
      392.0, 440.0, 493.88, 587.33, 659.25, 783.99, 659.25, 587.33,
    ],
    bass: [110.0, 110.0, 130.81, 130.81, 146.83, 146.83, 164.81, 146.83],
    harmony: [220.0, 261.63, 293.66, 329.63],
  },
  boss_fury: {
    tempoMs: 120,
    wave: 'sawtooth',
    lead: [
      293.66, 349.23, 440.0, 415.3, 392.0, 349.23, 329.63, 293.66,
      293.66, 440.0, 523.25, 493.88, 440.0, 392.0, 349.23, 329.63,
      440.0, 523.25, 587.33, 698.46, 659.25, 587.33, 523.25, 493.88,
      587.33, 659.25, 698.46, 783.99, 698.46, 659.25, 587.33, 523.25,
    ],
    bass: [73.42, 73.42, 87.31, 87.31, 98.0, 98.0, 110.0, 98.0],
    harmony: [146.83, 174.61, 196.0, 220.0],
  },
  menu_chill: {
    tempoMs: 240,
    wave: 'triangle',
    chill: true,
    lead: [
      261.63, 329.63, 392.0, 493.88, 440.0, 392.0, 329.63, 293.66,
      261.63, 293.66, 329.63, 392.0, 523.25, 493.88, 440.0, 392.0,
    ],
    bass: [130.81, 164.81, 196.0, 146.83],
    harmony: [261.63, 329.63, 392.0, 293.66],
  },
  // 30 SAGA & BATTLE SONGS
  saiyan_arrival: makePattern('dMin', 134, 1, 'sawtooth'),
  kaioken_overdrive: makePattern('ePhr', 116, 2, 'sawtooth'),
  namek_horizon: makePattern('aMin', 155, 3, 'triangle'),
  super_saiyan_legend: makePattern('gMix', 126, 4, 'sawtooth'),
  ginyu_funk: makePattern('gMix', 130, 5, 'square'),
  android_assault: makePattern('fMin', 124, 6, 'square'),
  cell_games_tension: makePattern('dMin', 136, 7, 'sawtooth'),
  ssj2_awakening: makePattern('aMin', 118, 8, 'sawtooth'),
  majin_chaos: makePattern('ePhr', 122, 9, 'square'),
  vegeta_pride: makePattern('cMaj', 128, 10, 'sawtooth'),
  potara_fusion: makePattern('gMix', 125, 11, 'sawtooth'),
  god_ritual: makePattern('aMin', 144, 12, 'triangle'),
  beerus_judgment: makePattern('fMin', 138, 13, 'sawtooth'),
  golden_emperor: makePattern('ePhr', 124, 14, 'square'),
  universe_six_clash: makePattern('cMaj', 130, 15, 'sawtooth'),
  hit_time_skip: makePattern('fMin', 142, 16, 'triangle'),
  rose_divinity: makePattern('dMin', 128, 17, 'sawtooth'),
  vegito_blue_surge: makePattern('gMix', 118, 18, 'sawtooth'),
  tournament_void: makePattern('ePhr', 120, 19, 'sawtooth'),
  ultra_instinct_omen: makePattern('aMin', 114, 20, 'sawtooth'),
  jiren_titan: makePattern('fMin', 122, 21, 'square'),
  broly_rampage: makePattern('ePhr', 112, 22, 'sawtooth'),
  gogeta_stardust: makePattern('gMix', 116, 23, 'sawtooth'),
  beast_roar: makePattern('dMin', 118, 24, 'sawtooth'),
  gt_grand_tour: makePattern('cMaj', 148, 25, 'triangle'),
  ssj4_primal: makePattern('aMin', 126, 26, 'sawtooth'),
  janemba_nether: makePattern('ePhr', 134, 27, 'square'),
  kame_sunset: makePattern('cMaj', 215, 28, 'triangle', true),
  snake_way_run: makePattern('gMix', 152, 29, 'triangle'),
  zeno_cosmos: makePattern('aMin', 195, 30, 'sine', true),

  // EAST DISTRICT 439 (Dragon Ball Z: The Legacy of Goku II - GBA Synth Arrangement)
  east_district_439: {
    tempoMs: 162,
    wave: 'square',
    style: 'gba_legacy',
    cutoff: 1950,
    lead: [
      // Intro shimmer arpeggio + atmospheric opening
      0, 0, 0, 0, 0, 0, 0, 0,
      440.0, -1, 392.0, 349.23, 329.63, -1, 293.66, -1,
      // Nostalgic Legacy of Goku II East District theme (Dm -> Bb -> F -> C -> Gm -> A)
      349.23, 392.0, 440.0, 523.25, 440.0, -1, -1, 0,
      587.33, -1, 523.25, 466.16, 440.0, -1, 392.0, 349.23,
      392.0, 440.0, 349.23, 329.63, 293.66, -1, -1, 0,
      // Bridge climbing into hopeful high register (F -> C -> Gm -> A7)
      698.46, -1, 659.25, 587.33, 523.25, -1, 440.0, -1,
      466.16, 523.25, 587.33, 698.46, 659.25, -1, 554.37, 440.0,
      587.33, -1, 440.0, 349.23, 392.0, -1, 349.23, 329.63,
      293.66, -1, 329.63, 349.23, 440.0, -1, -1, 0,
    ],
    arpeggio: [
      // Dm9 -> Bbmaj7 -> Gm7 -> A7 -> F -> C -> Gm -> A7 cycling shimmer
      293.66, 349.23, 440.0, 659.25, 440.0, 349.23, 293.66, 440.0,
      233.08, 293.66, 349.23, 440.0, 349.23, 293.66, 233.08, 349.23,
      196.0, 233.08, 293.66, 349.23, 293.66, 233.08, 196.0, 293.66,
      220.0, 277.18, 329.63, 440.0, 329.63, 277.18, 220.0, 329.63,
      174.61, 220.0, 261.63, 349.23, 261.63, 220.0, 174.61, 261.63,
      261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 261.63, 392.0,
      196.0, 233.08, 293.66, 392.0, 293.66, 233.08, 196.0, 293.66,
      220.0, 277.18, 329.63, 440.0, 329.63, 277.18, 220.0, 277.18,
    ],
    bass: [
      146.83, 146.83, 220.0, 146.83,
      116.54, 116.54, 174.61, 116.54,
      98.0, 98.0, 146.83, 98.0,
      110.0, 110.0, 164.81, 110.0,
      87.31, 87.31, 130.81, 87.31,
      130.81, 130.81, 196.0, 130.81,
      98.0, 98.0, 146.83, 98.0,
      110.0, 110.0, 164.81, 110.0,
    ],
    harmony: [293.66, 233.08, 196.0, 220.0, 174.61, 261.63, 196.0, 220.0],
  },

  // 6 BUDOKAI TENKAICHI 2 & 3 ICONIC TRACKS
  bt2_crisis: {
    tempoMs: 122,
    wave: 'sawtooth',
    style: 'tenkaichi_rock',
    cutoff: 2700,
    lead: [
      587.33, -1, 698.46, 659.25, 587.33, -1, 523.25, 587.33,
      466.16, -1, 587.33, 523.25, 440.0, -1, -1, 0,
      698.46, -1, 659.25, 587.33, 523.25, 587.33, 659.25, -1,
      783.99, -1, 698.46, 659.25, 554.37, -1, 440.0, -1,
      587.33, 659.25, 698.46, 880.0, 783.99, -1, 698.46, 659.25,
      587.33, -1, 523.25, 466.16, 440.0, -1, 523.25, 587.33,
      698.46, 783.99, 880.0, -1, 783.99, 698.46, 659.25, 587.33,
      659.25, -1, 554.37, -1, 587.33, -1, -1, 0,
    ],
    subLead: [
      293.66, 293.66, 349.23, 349.23, 233.08, 233.08, 261.63, 220.0,
      293.66, 293.66, 392.0, 392.0, 220.0, 220.0, 277.18, 220.0,
    ],
    bass: [
      146.83, 146.83, 146.83, 146.83, 116.54, 116.54, 130.81, 110.0,
      146.83, 146.83, 174.61, 174.61, 196.0, 196.0, 110.0, 110.0,
    ],
    harmony: [293.66, 233.08, 261.63, 220.0],
  },
  bt2_fly_high: {
    tempoMs: 126,
    wave: 'sawtooth',
    style: 'tenkaichi_rock',
    cutoff: 2800,
    lead: [
      493.88, -1, 659.25, 739.99, 783.99, -1, 739.99, 659.25,
      587.33, -1, 493.88, 392.0, 440.0, -1, 493.88, -1,
      523.25, -1, 587.33, 659.25, 739.99, -1, 783.99, 880.0,
      987.77, -1, -1, 783.99, 739.99, -1, 587.33, -1,
      659.25, 739.99, 783.99, -1, 880.0, 783.99, 739.99, 659.25,
      587.33, -1, 659.25, 739.99, 659.25, -1, 493.88, -1,
      523.25, 587.33, 659.25, 783.99, 739.99, -1, 659.25, 587.33,
      659.25, -1, -1, 493.88, 659.25, -1, -1, 0,
    ],
    arpeggio: [
      329.63, 392.0, 493.88, 659.25, 261.63, 329.63, 392.0, 523.25,
      293.66, 369.99, 440.0, 587.33, 246.94, 369.99, 493.88, 587.33,
    ],
    bass: [
      164.81, 164.81, 130.81, 130.81, 146.83, 146.83, 123.47, 123.47,
      164.81, 164.81, 196.0, 196.0, 130.81, 146.83, 164.81, 164.81,
    ],
    harmony: [329.63, 261.63, 293.66, 246.94],
  },
  bt2_dark_half: {
    tempoMs: 132,
    wave: 'square',
    style: 'tenkaichi_rock',
    cutoff: 2450,
    lead: [
      277.18, 329.63, 415.3, 554.37, 493.88, 440.0, 415.3, -1,
      369.99, 440.0, 554.37, 493.88, 440.0, 415.3, 369.99, -1,
      554.37, -1, 587.33, 554.37, 493.88, 440.0, 415.3, 369.99,
      415.3, -1, 523.25, -1, 554.37, -1, -1, 0,
      659.25, -1, 622.25, 554.37, 493.88, -1, 440.0, 415.3,
      369.99, 415.3, 440.0, 554.37, 493.88, -1, 415.3, -1,
      554.37, 493.88, 440.0, 415.3, 369.99, 415.3, 440.0, 523.25,
      554.37, -1, 415.3, -1, 277.18, -1, -1, 0,
    ],
    subLead: [
      277.18, 0, 277.18, 0, 220.0, 0, 246.94, 0,
      185.0, 0, 185.0, 0, 207.65, 0, 261.63, 0,
    ],
    bass: [
      138.59, 138.59, 110.0, 123.47, 92.5, 92.5, 103.83, 130.81,
      138.59, 138.59, 164.81, 146.83, 103.83, 103.83, 130.81, 138.59,
    ],
    harmony: [277.18, 220.0, 185.0, 207.65],
  },
  bt3_dynamite_battle: {
    tempoMs: 112,
    wave: 'sawtooth',
    style: 'tenkaichi_rock',
    cutoff: 2950,
    lead: [
      659.25, 0, 659.25, 783.99, 739.99, 659.25, 587.33, 493.88,
      659.25, 0, 783.99, 880.0, 987.77, -1, 783.99, 739.99,
      523.25, -1, 587.33, 659.25, 587.33, -1, 493.88, 440.0,
      493.88, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, -1,
      659.25, 783.99, 987.77, 880.0, 783.99, 739.99, 659.25, 587.33,
      523.25, 659.25, 783.99, 880.0, 783.99, -1, 659.25, -1,
      783.99, 739.99, 659.25, 587.33, 659.25, 739.99, 783.99, 880.0,
      987.77, -1, 739.99, 587.33, 659.25, -1, -1, 0,
    ],
    arpeggio: [
      329.63, 493.88, 659.25, 493.88, 293.66, 440.0, 587.33, 440.0,
      261.63, 392.0, 523.25, 392.0, 293.66, 440.0, 587.33, 440.0,
    ],
    bass: [
      164.81, 164.81, 146.83, 146.83, 130.81, 130.81, 146.83, 123.47,
      164.81, 164.81, 196.0, 196.0, 130.81, 146.83, 164.81, 164.81,
    ],
    harmony: [329.63, 293.66, 261.63, 293.66],
  },
  bt3_edge_of_spirit: {
    tempoMs: 114,
    wave: 'sawtooth',
    style: 'tenkaichi_rock',
    cutoff: 2850,
    lead: [
      440.0, 493.88, 523.25, -1, 659.25, -1, 587.33, 523.25,
      493.88, -1, 392.0, 493.88, 440.0, -1, 329.63, -1,
      698.46, -1, 659.25, 587.33, 523.25, 587.33, 659.25, -1,
      587.33, 523.25, 493.88, 440.0, 415.3, -1, 493.88, 659.25,
      880.0, -1, 783.99, 698.46, 659.25, -1, 587.33, 523.25,
      698.46, 659.25, 587.33, 523.25, 493.88, -1, 392.0, -1,
      523.25, 587.33, 659.25, 783.99, 880.0, -1, 783.99, 659.25,
      587.33, -1, 659.25, 493.88, 440.0, -1, -1, 0,
    ],
    subLead: [
      220.0, 220.0, 174.61, 174.61, 196.0, 196.0, 164.81, 164.81,
      220.0, 220.0, 261.63, 261.63, 196.0, 196.0, 207.65, 220.0,
    ],
    bass: [
      110.0, 110.0, 87.31, 87.31, 98.0, 98.0, 82.41, 82.41,
      110.0, 110.0, 130.81, 130.81, 146.83, 146.83, 164.81, 110.0,
    ],
    harmony: [220.0, 174.61, 196.0, 164.81],
  },
  bt3_power_scale: {
    tempoMs: 118,
    wave: 'sawtooth',
    style: 'tenkaichi_rock',
    cutoff: 2750,
    lead: [
      392.0, 0, 466.16, 523.25, 587.33, -1, 523.25, 466.16,
      349.23, 0, 440.0, 466.16, 523.25, -1, 466.16, 440.0,
      622.25, -1, 587.33, 523.25, 466.16, 523.25, 587.33, -1,
      698.46, -1, 587.33, 523.25, 587.33, -1, 783.99, -1,
      783.99, 0, 698.46, 622.25, 587.33, -1, 523.25, 466.16,
      622.25, 587.33, 523.25, 466.16, 440.0, -1, 349.23, -1,
      392.0, 466.16, 587.33, 622.25, 698.46, -1, 622.25, 587.33,
      698.46, -1, 659.25, 587.33, 783.99, -1, -1, 0,
    ],
    subLead: [
      196.0, 0, 196.0, 0, 174.61, 0, 174.61, 0,
      155.56, 0, 155.56, 0, 146.83, 0, 146.83, 0,
    ],
    bass: [
      98.0, 98.0, 87.31, 87.31, 77.78, 77.78, 73.42, 73.42,
      98.0, 98.0, 116.54, 116.54, 130.81, 130.81, 146.83, 98.0,
    ],
    harmony: [196.0, 174.61, 155.56, 146.83],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private audioOptions: AudioOptions = {
    masterVolume: 0.75,
    musicVolume: 0.55,
    sfxVolume: 0.85,
    voiceVolume: 0.8,
    muted: false,
  };
  private musicTimer: number | null = null;
  private currentTrack: SongTrack | null = null;
  private manualTrack: SongTrack | null = null;
  private stepIdx = 0;

  public applyOptions(opts: AudioOptions) {
    this.audioOptions = { ...opts };
    if (opts.muted || opts.musicVolume <= 0.01) {
      this.stopMusic();
    }
  }

  public setMuted(muted: boolean) {
    this.audioOptions.muted = muted;
    if (muted) this.stopMusic();
  }

  public isMuted() {
    return this.audioOptions.muted;
  }

  public getCurrentTrack(): SongTrack | null {
    return this.currentTrack;
  }

  public hasManualTrack(): boolean {
    return this.manualTrack !== null;
  }

  public clearManualTrack() {
    this.manualTrack = null;
  }

  public selectUserTrack(track: SongTrack) {
    this.manualTrack = track;
    this.startMusic(track);
  }

  public nextTrack(): SongTrack {
    const idx = this.currentTrack
      ? SONG_LIST.findIndex((s) => s.id === this.currentTrack)
      : 0;
    const next = SONG_LIST[(idx + 1) % SONG_LIST.length].id;
    this.manualTrack = next;
    this.startMusic(next);
    return next;
  }

  private getSfxVol(mult = 1) {
    if (this.audioOptions.muted) return 0;
    return this.audioOptions.masterVolume * this.audioOptions.sfxVolume * mult;
  }

  private getMusicVol(mult = 1) {
    if (this.audioOptions.muted) return 0;
    return this.audioOptions.masterVolume * this.audioOptions.musicVolume * mult;
  }

  private getVoiceVol(mult = 1) {
    if (this.audioOptions.muted) return 0;
    return this.audioOptions.masterVolume * this.audioOptions.voiceVolume * mult;
  }

  private ensureContext(): AudioContext | null {
    if (this.audioOptions.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public startMusic(track: 'menu' | 'battle' | SongTrack) {
    const resolved: SongTrack =
      track === 'menu' ? 'title_theme' : track === 'battle' ? 'battle_rock' : track;

    if (this.audioOptions.muted || this.audioOptions.musicVolume <= 0.01) {
      this.stopMusic();
      return;
    }
    if (this.currentTrack === resolved && this.musicTimer !== null) return;
    this.stopMusic();
    this.currentTrack = resolved;
    this.stepIdx = 0;

    const song = SONGS[resolved] ?? SONGS.title_theme;
    this.musicTimer = window.setInterval(() => {
      const ctx = this.ensureContext();
      const vol = this.getMusicVol(0.085);
      if (!ctx || vol <= 0.001) return;

      const now = ctx.currentTime;
      const step = this.stepIdx++;
      const dur = song.tempoMs / 1000;
      const leadIdx = step % song.lead.length;
      const leadFreq = song.lead[leadIdx];

      // 1. Lead Synth / Guitar / GBA Pulse (supports -1 sustain notes!)
      if (leadFreq > 0) {
        let holdSteps = 1;
        while (
          holdSteps < 8 &&
          song.lead[(leadIdx + holdSteps) % song.lead.length] === -1
        ) {
          holdSteps++;
        }
        const noteDur = dur * holdSteps * 0.94;

        const lead = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const leadGain = ctx.createGain();
        lead.type = song.wave;
        lead.frequency.setValueAtTime(leadFreq, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(song.cutoff ?? 2100, now);
        leadGain.gain.setValueAtTime(0.0005, now);
        leadGain.gain.linearRampToValueAtTime(vol * 0.68, now + 0.012);
        leadGain.gain.exponentialRampToValueAtTime(0.0005, now + noteDur);
        lead.connect(filter);
        filter.connect(leadGain);
        leadGain.connect(ctx.destination);
        lead.start(now);
        lead.stop(now + noteDur + 0.02);

        // Rich second voice: detuned rock guitar double or warm GBA echo tail
        if (song.style === 'tenkaichi_rock') {
          const lead2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          lead2.type = 'square';
          lead2.frequency.setValueAtTime(leadFreq * 0.996, now);
          gain2.gain.setValueAtTime(0.36, now);
          lead2.connect(gain2);
          gain2.connect(filter);
          lead2.start(now);
          lead2.stop(now + noteDur + 0.02);
        } else if (song.style === 'gba_legacy') {
          const echo = ctx.createOscillator();
          const echoGain = ctx.createGain();
          echo.type = 'triangle';
          echo.frequency.setValueAtTime(leadFreq, now + 0.14);
          echoGain.gain.setValueAtTime(vol * 0.22, now + 0.14);
          echoGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.14 + noteDur * 0.85);
          echo.connect(echoGain);
          echoGain.connect(ctx.destination);
          echo.start(now + 0.14);
          echo.stop(now + 0.14 + noteDur * 0.9);
        }
      }

      // 1b. Optional Shimmering Arpeggio (East District 439 GBA & Fly High / Dynamite Battle)
      if (song.arpeggio && song.arpeggio.length > 0) {
        const arpFreq = song.arpeggio[step % song.arpeggio.length];
        if (arpFreq > 0) {
          const arp = ctx.createOscillator();
          const arpGain = ctx.createGain();
          arp.type = song.style === 'gba_legacy' ? 'triangle' : 'sine';
          arp.frequency.setValueAtTime(arpFreq, now);
          arpGain.gain.setValueAtTime(vol * (song.style === 'gba_legacy' ? 0.34 : 0.24), now);
          arpGain.gain.exponentialRampToValueAtTime(0.0005, now + dur * 0.9);
          arp.connect(arpGain);
          arpGain.connect(ctx.destination);
          arp.start(now);
          arp.stop(now + dur * 0.95);
        }
      }

      // 1c. Optional Power-Chord SubLead (Budokai Tenkaichi rock stabs)
      if (song.subLead && song.subLead.length > 0) {
        const subFreq = song.subLead[step % song.subLead.length];
        if (subFreq > 0) {
          const sub = ctx.createOscillator();
          const subGain = ctx.createGain();
          sub.type = 'sawtooth';
          sub.frequency.setValueAtTime(subFreq, now);
          subGain.gain.setValueAtTime(vol * 0.32, now);
          subGain.gain.exponentialRampToValueAtTime(0.0005, now + dur * 1.4);
          sub.connect(subGain);
          subGain.connect(ctx.destination);
          sub.start(now);
          sub.stop(now + dur * 1.45);
        }
      }

      // 2. Driving Bassline
      if (step % 2 === 0) {
        const bassFreq = song.bass[Math.floor(step / 2) % song.bass.length];
        const bass = ctx.createOscillator();
        const bFilter = ctx.createBiquadFilter();
        const bassGain = ctx.createGain();
        bass.type = song.chill || song.style === 'gba_legacy' ? 'triangle' : 'square';
        bass.frequency.setValueAtTime(bassFreq, now);
        bFilter.type = 'lowpass';
        bFilter.frequency.setValueAtTime(song.style === 'tenkaichi_rock' ? 540 : 420, now);
        bassGain.gain.setValueAtTime(vol * 0.72, now);
        bassGain.gain.exponentialRampToValueAtTime(0.0005, now + dur * 1.8);
        bass.connect(bFilter);
        bFilter.connect(bassGain);
        bassGain.connect(ctx.destination);
        bass.start(now);
        bass.stop(now + dur * 1.85);
      }

      // 3. Chord Pad on bar start
      if (step % 8 === 0) {
        const padFreq = song.harmony[Math.floor(step / 8) % song.harmony.length];
        const pad = ctx.createOscillator();
        const padGain = ctx.createGain();
        pad.type = 'sine';
        pad.frequency.setValueAtTime(padFreq, now);
        padGain.gain.setValueAtTime(vol * 0.38, now);
        padGain.gain.exponentialRampToValueAtTime(0.0005, now + dur * 7.5);
        pad.connect(padGain);
        padGain.connect(ctx.destination);
        pad.start(now);
        pad.stop(now + dur * 7.6);
      }

      // 4. Drum Groove
      if (!song.chill) {
        if (song.style === 'gba_legacy') {
          if (step % 4 === 0) {
            const kick = ctx.createOscillator();
            const kGain = ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(105, now);
            kick.frequency.exponentialRampToValueAtTime(45, now + 0.07);
            kGain.gain.setValueAtTime(vol * 0.45, now);
            kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            kick.connect(kGain);
            kGain.connect(ctx.destination);
            kick.start(now);
            kick.stop(now + 0.09);
          } else if (step % 2 === 1) {
            this.playNoiseBurst(0.035, 3600, vol * 0.16);
          }
        } else {
          if (step % 4 === 0 || (song.style === 'tenkaichi_rock' && step % 8 === 6)) {
            const kick = ctx.createOscillator();
            const kGain = ctx.createGain();
            kick.type = 'sine';
            kick.frequency.setValueAtTime(125, now);
            kick.frequency.exponentialRampToValueAtTime(42, now + 0.09);
            kGain.gain.setValueAtTime(vol * 0.88, now);
            kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            kick.connect(kGain);
            kGain.connect(ctx.destination);
            kick.start(now);
            kick.stop(now + 0.11);
          } else if (step % 4 === 2) {
            this.playNoiseBurst(0.06, 1800, vol * 0.36);
          } else if (song.style === 'tenkaichi_rock' && step % 2 === 1) {
            this.playNoiseBurst(0.03, 4200, vol * 0.15);
          }
        }
      }
    }, song.tempoMs);
  }

  public playVictoryFanfare() {
    const ctx = this.ensureContext();
    const vol = this.getMusicVol(0.14);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.11);
      gain.gain.setValueAtTime(vol, now + i * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + (i === 3 ? 0.65 : 0.18));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.11);
      osc.stop(now + i * 0.11 + 0.7);
    });
  }

  public stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.currentTrack = null;
  }

  public playMenuClick() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.14);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.05);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public playVoiceShout(high = false) {
    const ctx = this.ensureContext();
    const vol = this.getVoiceVol(0.18);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(high ? 240 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(high ? 330 : 210, now + 0.22);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(850, now);
    filter.Q.setValueAtTime(3.2, now);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playHit(heavy = false) {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(heavy ? 0.34 : 0.24);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = heavy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(heavy ? 160 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 36 : 55, now + (heavy ? 0.22 : 0.12));
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.24 : 0.13));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + (heavy ? 0.25 : 0.14));
    if (heavy) this.playNoiseBurst(0.18, 900, this.getSfxVol(0.24));
  }

  public playKiBlast() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.18);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playVanish() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.2);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.11);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playParalyzeZap() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.22);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(1240, now);
    osc.frequency.linearRampToValueAtTime(620, now + 0.08);
    osc.frequency.linearRampToValueAtTime(1380, now + 0.16);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playZenkaiBurst() {
    this.playTransform();
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.26);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    [440, 659.25, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(vol * 0.45, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.26);
    });
  }

  public playBeamClashPulse() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.16);
    if (!ctx || vol <= 0) return;
    this.playNoiseBurst(0.09, 2600, vol);
  }

  public playDodge() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.16);
    if (!ctx || vol <= 0) return;
    this.playNoiseBurst(0.11, 2200, vol);
  }

  public playGrab() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.22);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.18);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playHeal() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.2);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(vol, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.23);
    });
  }

  public playDash() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.16);
    if (!ctx || vol <= 0) return;
    this.playNoiseBurst(0.2, 1400, vol);
  }

  public playTransform() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.3);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;

    this.playVoiceShout(true);

    const bass = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bass.type = 'sawtooth';
    bass.frequency.setValueAtTime(75, now);
    bass.frequency.exponentialRampToValueAtTime(185, now + 0.45);
    bassGain.gain.setValueAtTime(vol, now);
    bassGain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, now);
    filter.frequency.exponentialRampToValueAtTime(2600, now + 0.4);

    bass.connect(filter);
    filter.connect(bassGain);
    bassGain.connect(ctx.destination);
    bass.start(now);
    bass.stop(now + 0.66);

    const high = ctx.createOscillator();
    const highGain = ctx.createGain();
    high.type = 'sine';
    high.frequency.setValueAtTime(520, now + 0.05);
    high.frequency.exponentialRampToValueAtTime(1040, now + 0.5);
    highGain.gain.setValueAtTime(vol * 0.55, now + 0.05);
    highGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    high.connect(highGain);
    highGain.connect(ctx.destination);
    high.start(now + 0.05);
    high.stop(now + 0.56);

    this.playNoiseBurst(0.45, 1800, this.getSfxVol(0.22));
  }

  public playBeamFire(ultimate = false) {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.3);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const dur = ultimate ? 0.95 : 0.52;
    this.playVoiceShout(ultimate);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(ultimate ? 140 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(58, now + dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1900, now);

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    this.playNoiseBurst(dur, 2200, this.getSfxVol(0.24));
  }

  public playGuardDeflect() {
    const ctx = this.ensureContext();
    const vol = this.getSfxVol(0.18);
    if (!ctx || vol <= 0) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.1);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  private playNoiseBurst(duration: number, cutoff: number, volume: number) {
    const ctx = this.ctx;
    if (!ctx || this.audioOptions.muted || volume <= 0) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(cutoff, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }
}

export const soundEngine = new SoundEngine();
