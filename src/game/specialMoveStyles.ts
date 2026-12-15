import type { FighterPose } from './FighterModel';

export type SpecialMoveArchetype =
  | 'spirit_bomb'
  | 'energy_sphere'
  | 'spiral_beam'
  | 'disc_or_blade'
  | 'rush_barrage'
  | 'scatter_barrage'
  | 'explosion_dome'
  | 'beam_kamehameha'
  | 'beam_final_flash'
  | 'beam_masenko'
  | 'beam_galick';

export interface SpecialMoveSpec {
  archetype: SpecialMoveArchetype;
  chargePose: FighterPose;
  firePose: FighterPose;
  chargeAnchor: 'hip' | 'overhead' | 'hand' | 'muzzle' | 'body';
  isBeamClashEligible: boolean;
  isDragonFist?: boolean;
  isTimeSkip?: boolean;
  isSwordOrScythe?: boolean;
  isDisc?: boolean;
  isHakai?: boolean;
  orbScale: number;
  speed: number;
}

export function classifySpecialMove(
  moveName: string,
  characterId: string,
  ultimate: boolean
): SpecialMoveSpec {
  const n = moveName.toLowerCase();

  // 1. Spirit Bomb / Genkidama / Planet Burst
  if (
    n.includes('spirit bomb') ||
    n.includes('genkidama') ||
    n.includes('planet burst') ||
    n.includes('vanishing ball')
  ) {
    return {
      archetype: 'spirit_bomb',
      chargePose: 'spirit_charge',
      firePose: 'spirit_throw',
      chargeAnchor: 'overhead',
      isBeamClashEligible: false,
      orbScale: ultimate ? 3.8 : 2.5,
      speed: 36,
    };
  }

  // 2. Final Explosion / Self-Destruct / Barrier Dome
  if (
    n.includes('final explosion') ||
    n.includes('final god explosion') ||
    n.includes('angry explosion') ||
    n.includes('grand explode') ||
    n.includes('explosive wave') ||
    n.includes('majin spirit burst') ||
    n.includes('saibaman bomb') ||
    n.includes('holy wrath') ||
    n.includes('divine wrath') ||
    n.includes('barrier') ||
    n.includes('galaxy dynamite') ||
    n.includes('sacred planet impact')
  ) {
    return {
      archetype: 'explosion_dome',
      chargePose: 'explosion_charge',
      firePose: 'explosion_burst',
      chargeAnchor: 'body',
      isBeamClashEligible: false,
      orbScale: ultimate ? 4.2 : 2.6,
      speed: 0,
    };
  }

  // 3. Piercing Spiral / Finger Beams (Special Beam Cannon, Death Beam, Dodon Ray, Eye Laser)
  if (
    n.includes('special beam cannon') ||
    n.includes('death beam') ||
    n.includes('finger beam') ||
    n.includes('dodon ray') ||
    n.includes('eye beam') ||
    n.includes('eye laser') ||
    n.includes('triangle danger beam') ||
    n.includes('chocolate beam') ||
    n.includes('disaster ray') ||
    n.includes('destructive ray')
  ) {
    return {
      archetype: 'spiral_beam',
      chargePose: 'finger_charge',
      firePose: 'finger_fire',
      chargeAnchor: 'hand',
      isBeamClashEligible: true,
      orbScale: 0.75,
      speed: 380,
    };
  }

  // 4. Spinning Ki Discs & Energy Blades / Scythe / Spirit Sword
  const isDisc =
    n.includes('destructo disc') ||
    n.includes('death saucer') ||
    n.includes('circle flash') ||
    n.includes('galactic donut');
  const isBlade =
    n.includes('spirit sword') ||
    n.includes('excalibur') ||
    n.includes('sword') ||
    n.includes('scythe') ||
    n.includes('lasso') ||
    n.includes('blades of judgment') ||
    n.includes('slash') ||
    n.includes('flash blade') ||
    n.includes('god splitter') ||
    n.includes('soul punisher') ||
    n.includes('stardust breaker') ||
    n.includes('rakshasa claw') ||
    n.includes('lightning of absolution');
  if (isDisc || isBlade) {
    return {
      archetype: 'disc_or_blade',
      chargePose: 'disc_charge',
      firePose: 'disc_throw',
      chargeAnchor: 'hand',
      isBeamClashEligible: false,
      isDisc,
      isSwordOrScythe: isBlade,
      orbScale: ultimate ? 2.4 : 1.65,
      speed: 86,
    };
  }

  // 5. Giant Energy Spheres (Death Ball, Supernova, Hakai, Sphere of Destruction, Big Bang Attack, Eraser Cannon, Gigantic Meteor)
  const isHakai = n.includes('hakai') || n.includes('destruction');
  if (
    n.includes('death ball') ||
    n.includes('supernova') ||
    n.includes('sphere of destruction') ||
    n.includes('hakai') ||
    n.includes('big bang attack') ||
    n.includes('black nova') ||
    n.includes('cataclysmic orb') ||
    n.includes('eraser cannon') ||
    n.includes('gigantic meteor') ||
    n.includes('gigantic eraser') ||
    n.includes('blaster ball') ||
    n.includes('blaster meteor') ||
    n.includes('omega blaster') ||
    n.includes('omegaheat') ||
    n.includes('heatwave magnetron') ||
    n.includes('deadly bomber') ||
    n.includes('crusher ball') ||
    n.includes('spirit ball') ||
    n.includes('chaos ball') ||
    n.includes('power ball') ||
    n.includes('energy sphere') ||
    n.includes('explosion sphere') ||
    n.includes('chou makouhou') ||
    n.includes('evil impulse') ||
    n.includes('innocence cannon') ||
    n.includes('guilty flash') ||
    n.includes('dead zone') ||
    n.includes('demon destroyer') ||
    n.includes('core breaker')
  ) {
    return {
      archetype: 'energy_sphere',
      chargePose: 'sphere_charge',
      firePose: 'sphere_throw',
      chargeAnchor: 'hand',
      isBeamClashEligible: false,
      isHakai,
      orbScale: ultimate ? 2.85 : 1.75,
      speed: 58,
    };
  }

  // 6. Scatter / Homing Multi-Orb Barrages (Hellzone Grenade, Super Ghost Kamikaze, Death Storm, Arrows, Pillars)
  if (
    n.includes('hellzone') ||
    n.includes('ghost kamikaze') ||
    n.includes('super ghost') ||
    n.includes('death storm') ||
    n.includes('hail frieza') ||
    n.includes('death barrage') ||
    n.includes('missile') ||
    n.includes('assault rain') ||
    n.includes('extinction') ||
    n.includes('shower rain') ||
    n.includes('arrow') ||
    n.includes('trap shooter') ||
    n.includes('barrage') ||
    n.includes('scatter') ||
    n.includes('stardust fall') ||
    n.includes('planet geyser') ||
    n.includes('magma pillar') ||
    n.includes('heat dome') ||
    n.includes('lightning arrow') ||
    n.includes('darkness twin star') ||
    n.includes('four witches')
  ) {
    return {
      archetype: 'scatter_barrage',
      chargePose: 'masenko_charge',
      firePose: 'beam_fire',
      chargeAnchor: 'muzzle',
      isBeamClashEligible: false,
      orbScale: ultimate ? 1.3 : 0.95,
      speed: 62,
    };
  }

  // 7. Rush & Strike Ultimates (Dragon Fist, Time-Skip, Kaioken Attack, Wolf Fang, Gigantic Roar/Crash, Justice Rush)
  const isDragonFist =
    n.includes('dragon fist') ||
    n.includes('dragon flash') ||
    n.includes('dragon blast') ||
    n.includes('dragon hammer') ||
    n.includes('dragon thunder');
  const isTimeSkip = n.includes('time-skip') || n.includes('temporal strike') || n.includes('god bind') || n.includes('paralysis');
  if (
    isDragonFist ||
    isTimeSkip ||
    n.includes('kaioken attack') ||
    n.includes('wolf fang') ||
    n.includes('rush') ||
    n.includes('combo') ||
    n.includes('combination') ||
    n.includes('kick') ||
    n.includes('punch') ||
    n.includes('fist') ||
    n.includes('roar') ||
    n.includes('dance') ||
    n.includes('strike') ||
    n.includes('crusher') ||
    n.includes('crash') ||
    n.includes('impact') ||
    n.includes('penetrate') ||
    n.includes('spear') ||
    n.includes('lancer') ||
    n.includes('trigger') ||
    n.includes('assault') ||
    n.includes('claw') ||
    n.includes('rampage') ||
    n.includes('hurricane') ||
    n.includes('volleyball') ||
    n.includes('flute') ||
    n.includes('present for you') ||
    n.includes('see ya') ||
    n.includes('unforgivable') ||
    n.includes('no hard feelings') ||
    n.includes('ah! lord frieza') ||
    n.includes('containment') ||
    n.includes('drain') ||
    n.includes('magic') ||
    n.includes('shockwave') ||
    n.includes('instinct') ||
    n.includes('charge!') ||
    n.includes('wild') ||
    n.includes('bomber') ||
    n.includes('hammer')
  ) {
    return {
      archetype: 'rush_barrage',
      chargePose: 'rush_windup',
      firePose: 'heavy',
      chargeAnchor: 'body',
      isBeamClashEligible: false,
      isDragonFist,
      isTimeSkip,
      orbScale: ultimate ? 2.0 : 1.4,
      speed: 90,
    };
  }

  // 8. Classic Beam Stances (All eligible for 3D Beam Struggles!)
  if (n.includes('kamehameha') || n.includes('kamekameha')) {
    return {
      archetype: 'beam_kamehameha',
      chargePose: 'kame_charge',
      firePose: 'beam_fire',
      chargeAnchor: 'hip',
      isBeamClashEligible: true,
      orbScale: ultimate ? 1.7 : 1.05,
      speed: 260,
    };
  }

  if (
    n.includes('final flash') ||
    n.includes('gamma burst') ||
    n.includes('prominence flash') ||
    n.includes('final shine') ||
    n.includes('pride flash') ||
    n.includes('atomic blast') ||
    n.includes('final attack')
  ) {
    return {
      archetype: 'beam_final_flash',
      chargePose: 'final_flash_charge',
      firePose: 'beam_fire',
      chargeAnchor: 'muzzle',
      isBeamClashEligible: true,
      orbScale: ultimate ? 1.85 : 1.15,
      speed: 260,
    };
  }

  if (
    n.includes('masenko') ||
    n.includes('tri-beam') ||
    n.includes('light grenade') ||
    n.includes('burning attack') ||
    n.includes('double sunday') ||
    n.includes('saturday crush') ||
    n.includes('break cannon') ||
    n.includes('eraser gun') ||
    n.includes('heat cannon') ||
    n.includes('flame breath') ||
    n.includes('flame shower') ||
    n.includes('flame cannon') ||
    n.includes('mystic breath')
  ) {
    return {
      archetype: 'beam_masenko',
      chargePose: 'masenko_charge',
      firePose: 'beam_fire',
      chargeAnchor: 'overhead',
      isBeamClashEligible: true,
      orbScale: ultimate ? 1.65 : 1.05,
      speed: 260,
    };
  }

  // Default Beam (Galick Gun, Buster Cannon, Photon Flash, Power Impact, etc.)
  const galickCharacter =
    characterId.includes('vegeta') ||
    characterId.includes('trunks') ||
    characterId.includes('cabba') ||
    characterId.includes('gogeta') ||
    characterId.includes('vegito');

  return {
    archetype: 'beam_galick',
    chargePose: galickCharacter ? 'galick_charge' : 'kame_charge',
    firePose: 'beam_fire',
    chargeAnchor: galickCharacter ? 'hip' : 'muzzle',
    isBeamClashEligible: true,
    orbScale: ultimate ? 1.65 : 1.05,
    speed: 260,
  };
}
