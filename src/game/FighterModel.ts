import * as THREE from 'three';
import { CharacterTraits, getCharacterTraits } from './characterTraits';
import { CharacterConfig, FormConfig, HairStyle } from './types';

export type FighterPose =
  | 'idle'
  | 'fly'
  | 'dash'
  | 'charge'
  | 'attack1'
  | 'attack2'
  | 'attack3'
  | 'attack4'
  | 'heavy'
  | 'grab'
  | 'dodge'
  | 'guard'
  | 'beam_charge'
  | 'beam_fire'
  | 'kame_charge'
  | 'final_flash_charge'
  | 'masenko_charge'
  | 'galick_charge'
  | 'spirit_charge'
  | 'spirit_throw'
  | 'finger_charge'
  | 'finger_fire'
  | 'disc_charge'
  | 'disc_throw'
  | 'sphere_charge'
  | 'sphere_throw'
  | 'explosion_charge'
  | 'explosion_burst'
  | 'rush_windup'
  | 'hit'
  | 'ko';

const AURA_VERTEX = `
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float wave = sin(pos.y * 5.0 - uTime * 11.0 + pos.x * 3.0) * 0.08 * uIntensity;
    float wave2 = cos(pos.y * 8.0 - uTime * 15.0 + pos.z * 4.0) * 0.05 * uIntensity;
    pos += normal * (wave + wave2 + 0.06 * uIntensity);
    pos.y += max(0.0, pos.y) * 0.12 * uIntensity;
    vNormal = normalize(normalMatrix * normal);
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const AURA_FRAGMENT = `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float rim = 1.0 - abs(dot(viewDir, normalize(vNormal)));
    rim = pow(clamp(rim, 0.0, 1.0), 1.8);

    float flameNoise = noise(vec2(vUv.x * 8.0, vUv.y * 5.0 - uTime * 3.8));
    float flameNoise2 = noise(vec2(vUv.x * 14.0 + 2.1, vUv.y * 9.0 - uTime * 6.2));
    float flame = flameNoise * 0.65 + flameNoise2 * 0.35;

    float alpha = (rim * 0.85 + flame * 0.35) * clamp(uIntensity, 0.0, 1.8) * 0.62;
    alpha *= smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.65, vUv.y);

    vec3 col = mix(uColorB, uColorA, clamp(rim * 0.7 + flame * 0.5, 0.0, 1.0));
    gl_FragColor = vec4(col * 1.45, clamp(alpha, 0.0, 0.85));
  }
`;

export class FighterModel {
  public readonly root = new THREE.Group();
  public readonly bodyPivot = new THREE.Group();
  public readonly torso = new THREE.Group();
  public readonly headGroup = new THREE.Group();
  public readonly hairGroup = new THREE.Group();

  public readonly leftArmPivot = new THREE.Group();
  public readonly leftForearmPivot = new THREE.Group();
  public readonly rightArmPivot = new THREE.Group();
  public readonly rightForearmPivot = new THREE.Group();

  public readonly leftLegPivot = new THREE.Group();
  public readonly rightLegPivot = new THREE.Group();
  public readonly capeGroup = new THREE.Group();
  public readonly tailGroup = new THREE.Group();

  public readonly auraMesh: THREE.Mesh;
  public readonly auraMaterial: THREE.ShaderMaterial;
  public readonly guardSphere: THREE.Mesh;
  public readonly contactShadow: THREE.Mesh;
  public readonly kiLight: THREE.PointLight;
  public readonly muzzleAnchor = new THREE.Object3D();
  public readonly overheadAnchor = new THREE.Object3D();
  public readonly rightHandAnchor = new THREE.Object3D();
  public readonly hipAnchor = new THREE.Object3D();

  private skinMat: THREE.MeshStandardMaterial;
  private primaryMat: THREE.MeshStandardMaterial;
  private secondaryMat: THREE.MeshStandardMaterial;
  private accentMat: THREE.MeshStandardMaterial;
  private hairMat: THREE.MeshStandardMaterial;
  private eyeMat: THREE.MeshStandardMaterial;

  private config: CharacterConfig;
  private currentForm: FormConfig;
  private traits: CharacterTraits;
  private currentHairStyle: HairStyle | null = null;
  private lightningLines: THREE.LineSegments;
  private baseShadowTex: THREE.CanvasTexture;
  private customAuraHex?: string;

  constructor(
    config: CharacterConfig,
    formIndex = 0,
    customAuraHex?: string,
    customCostumeId?: string
  ) {
    this.config = config;
    this.customAuraHex = customAuraHex;
    this.currentForm = config.forms[formIndex] ?? config.forms[0];
    this.traits = getCharacterTraits(config, this.currentForm);

    let pCol = config.primaryColor;
    let sCol = config.secondaryColor;
    let aCol = config.accentColor;
    if (customCostumeId === 'costume_xeno_dark') {
      pCol = '#18181B';
      sCol = '#991B1B';
      aCol = '#F59E0B';
    } else if (customCostumeId === 'costume_royal_platinum') {
      pCol = '#E2E8F0';
      sCol = '#1E293B';
      aCol = '#38BDF8';
    }

    this.skinMat = new THREE.MeshStandardMaterial({
      color: this.currentForm.skinTint ?? config.skinColor,
      roughness: 0.68,
      metalness: 0.04,
    });
    this.primaryMat = new THREE.MeshStandardMaterial({
      color: pCol,
      roughness: 0.62,
      metalness: config.outfitStyle === 'bio_armor' ? 0.45 : 0.1,
    });
    this.secondaryMat = new THREE.MeshStandardMaterial({
      color: sCol,
      roughness: 0.35,
      metalness: config.outfitStyle === 'saiyan_armor' || config.outfitStyle === 'bio_armor' ? 0.35 : 0.12,
    });
    this.accentMat = new THREE.MeshStandardMaterial({
      color: aCol,
      roughness: 0.42,
      metalness: 0.25,
    });
    this.hairMat = new THREE.MeshStandardMaterial({
      color: this.currentForm.hairColor,
      roughness: 0.35,
      metalness: 0.2,
    });
    this.eyeMat = new THREE.MeshStandardMaterial({
      color: this.currentForm.eyeColor,
      emissive: this.currentForm.eyeColor,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    });

    this.baseShadowTex = this.createRadialShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(2.4, 2.4);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.baseShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.03;
    this.root.add(this.contactShadow);

    this.bodyPivot.position.set(0, 1.05, 0);
    this.root.add(this.bodyPivot);

    this.buildRig();

    const auraGeo = new THREE.CapsuleGeometry(0.95, 1.45, 12, 24);
    this.auraMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: this.currentForm.auraIntensity },
        uColorA: { value: new THREE.Color(customAuraHex ?? this.currentForm.auraColor) },
        uColorB: { value: new THREE.Color(this.currentForm.auraSecondary) },
      },
      vertexShader: AURA_VERTEX,
      fragmentShader: AURA_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    this.auraMesh = new THREE.Mesh(auraGeo, this.auraMaterial);
    this.auraMesh.position.set(0, 0.25, 0);
    this.bodyPivot.add(this.auraMesh);

    this.lightningLines = this.buildLightningArcs();
    this.bodyPivot.add(this.lightningLines);

    const guardGeo = new THREE.IcosahedronGeometry(1.45, 2);
    const guardMat = new THREE.MeshStandardMaterial({
      color: '#38BDF8',
      emissive: '#0EA5E9',
      emissiveIntensity: 0.9,
      transparent: true,
      opacity: 0.32,
      wireframe: true,
      depthWrite: false,
    });
    this.guardSphere = new THREE.Mesh(guardGeo, guardMat);
    this.guardSphere.position.set(0, 0.15, 0);
    this.guardSphere.visible = false;
    this.bodyPivot.add(this.guardSphere);

    this.kiLight = new THREE.PointLight(customAuraHex ?? this.currentForm.auraColor, 1.2, 12, 2);
    this.kiLight.position.set(0, 0.4, 0.4);
    this.bodyPivot.add(this.kiLight);

    this.muzzleAnchor.position.set(0, 0.28, 0.85);
    this.torso.add(this.muzzleAnchor);

    this.overheadAnchor.position.set(0, 3.8, 0.1);
    this.root.add(this.overheadAnchor);

    this.hipAnchor.position.set(0.5, 0.1, -0.15);
    this.torso.add(this.hipAnchor);

    this.applyForm(this.currentForm);
  }

  private buildRig() {
    const style = this.config.outfitStyle;
    const t = this.traits;
    const isFemale = t.gender === 'female';
    const isKidOrMini = t.age === 'mini' || t.age === 'kid';
    const inkMat = new THREE.MeshBasicMaterial({ color: '#0F172A' });
    const whiteMat = new THREE.MeshBasicMaterial({ color: '#F8FAFC' });

    const pelvis = new THREE.Mesh(
      new THREE.CylinderGeometry(
        (isFemale ? 0.19 : 0.24) * t.waistScale,
        (isFemale ? 0.25 : 0.26) * t.waistScale,
        0.28,
        12
      ),
      this.primaryMat
    );
    pelvis.castShadow = true;
    this.bodyPivot.add(pelvis);

    const belt = new THREE.Mesh(
      new THREE.CylinderGeometry(
        (isFemale ? 0.2 : 0.265) * t.waistScale,
        (isFemale ? 0.21 : 0.265) * t.waistScale,
        0.11,
        14
      ),
      style === 'gi' ? this.secondaryMat : this.accentMat
    );
    belt.position.y = 0.08;
    this.bodyPivot.add(belt);

    this.torso.position.y = 0.14;
    this.bodyPivot.add(this.torso);

    const chest = new THREE.Mesh(
      new THREE.CylinderGeometry(
        (isFemale ? 0.26 : 0.35) * t.shoulderScale,
        (isFemale ? 0.18 : 0.25) * t.waistScale,
        0.62,
        14
      ),
      style === 'saiyan_armor' || style === 'bio_armor' ? this.secondaryMat : this.primaryMat
    );
    chest.position.y = 0.31;
    chest.scale.set((isFemale ? 1.0 : 1.12) * t.chestBulk, 1, isFemale ? 0.72 : 0.78);
    chest.castShadow = true;
    this.torso.add(chest);

    if (isFemale && t.age !== 'kid' && t.age !== 'mini') {
      const bustMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 12, 10),
        style === 'saiyan_armor' ? this.secondaryMat : this.primaryMat
      );
      bustMesh.scale.set(1.25, 0.75, 0.78);
      bustMesh.position.set(0, 0.42, 0.11);
      this.torso.add(bustMesh);
    }

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(
        (isFemale ? 0.24 : 0.32) * t.chestBulk,
        0.4,
        (isFemale ? 0.22 : 0.32) * (t.isRoundBody ? 1.35 : 1.0)
      ),
      style === 'saiyan_armor'
        ? this.primaryMat
        : style === 'wrath_pelt'
        ? this.skinMat
        : this.secondaryMat
    );
    core.position.set(0, 0.36, 0.05);
    core.castShadow = true;
    this.torso.add(core);

    if (style === 'saiyan_armor' || style === 'namekian') {
      const padGeo = new THREE.BoxGeometry(0.24 * t.shoulderScale, 0.09, 0.32);
      const padMat = style === 'saiyan_armor' ? this.accentMat : this.secondaryMat;
      const leftPad = new THREE.Mesh(padGeo, padMat);
      leftPad.position.set(-0.4 * t.shoulderScale, 0.56, 0);
      leftPad.rotation.z = 0.2;
      const rightPad = new THREE.Mesh(padGeo, padMat);
      rightPad.position.set(0.4 * t.shoulderScale, 0.56, 0);
      rightPad.rotation.z = -0.2;
      this.torso.add(leftPad, rightPad);
    }

    if (style === 'wrath_pelt' || style === 'coat' || style === 'kai_robe') {
      const coatSkirt = new THREE.Mesh(
        new THREE.ConeGeometry(0.4 * t.waistScale, 0.52, 10, 1, true),
        style === 'wrath_pelt' ? this.secondaryMat : this.primaryMat
      );
      coatSkirt.position.y = -0.06;
      this.bodyPivot.add(coatSkirt);
    }

    if (this.config.hasSword) {
      const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.18, 0.07), this.accentMat);
      scabbard.position.set(0.06, 0.36, -0.26);
      scabbard.rotation.z = -0.52;
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), this.secondaryMat);
      hilt.position.set(0.42, 0.88, -0.26);
      hilt.rotation.z = -0.52;
      this.torso.add(scabbard, hilt);
    }

    if (this.config.hasHalo) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.44, 0.035, 8, 28),
        new THREE.MeshBasicMaterial({ color: '#FDE047' })
      );
      halo.position.set(0, 0.72, -0.05);
      halo.rotation.x = Math.PI / 2 - 0.15;
      this.torso.add(halo);
    }

    if (this.config.hasCape) {
      this.capeGroup.position.set(0, 0.58, -0.2);
      const capeGeo = new THREE.PlaneGeometry(0.95, 1.35, 4, 6);
      capeGeo.translate(0, -0.68, 0);
      const isGamma = this.config.id === 'sz_gamma_1' || this.config.id === 'sz_gamma_2';
      const capeMesh = new THREE.Mesh(
        capeGeo,
        new THREE.MeshStandardMaterial({
          color: isGamma ? '#DC2626' : '#F8FAFC',
          roughness: 0.75,
          side: THREE.DoubleSide,
        })
      );
      capeMesh.castShadow = true;
      this.capeGroup.add(capeMesh);
      this.torso.add(this.capeGroup);
    }

    if (this.config.hasTail) {
      this.tailGroup.position.set(0, -0.04, -0.24);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.2, -0.1, -0.45),
        new THREE.Vector3(-0.1, 0.15, -0.85),
        new THREE.Vector3(0.15, 0.4, -1.1),
      ]);
      this.tailGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.065, 8, false), this.skinMat)
      );
      this.bodyPivot.add(this.tailGroup);
    }

    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(isFemale ? 0.072 : 0.1, isFemale ? 0.085 : 0.12, 0.16, 10),
      this.skinMat
    );
    neck.position.y = 0.66;
    this.torso.add(neck);

    this.headGroup.position.set(0, 0.84 + (t.headScale - 1) * 0.14, 0.02);
    this.headGroup.scale.setScalar(t.headScale);
    this.torso.add(this.headGroup);

    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.23, 18, 16), this.skinMat);
    skull.scale.set(
      isFemale ? 0.91 : isKidOrMini ? 1.02 : 0.96,
      isFemale ? 1.04 : isKidOrMini ? 0.98 : 1.08,
      isFemale ? 0.94 : 0.98
    );
    skull.castShadow = true;
    this.headGroup.add(skull);

    // Distinct jawline: soft rounded chin for women & DAIMA/Kid characters, sharp angular jaw for adult men
    if (isFemale || isKidOrMini) {
      const softChin = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), this.skinMat);
      softChin.scale.set(0.95, 0.72, 0.85);
      softChin.position.set(0, -0.14, 0.07);
      this.headGroup.add(softChin);
    } else {
      const jaw = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 6), this.skinMat);
      jaw.rotation.x = Math.PI;
      jaw.position.set(0, -0.14, 0.05);
      this.headGroup.add(jaw);
    }

    // Soft puffy cheeks for Kid / DAIMA Mini / Majin Buu
    if (t.hasChubbyCheeks) {
      const cheekGeo = new THREE.SphereGeometry(0.068, 10, 10);
      const cL = new THREE.Mesh(cheekGeo, this.skinMat);
      cL.position.set(-0.125, -0.06, 0.145);
      const cR = new THREE.Mesh(cheekGeo, this.skinMat);
      cR.position.set(0.125, -0.06, 0.145);
      this.headGroup.add(cL, cR);
    }

    // Ears & Potara Earrings
    const earGeo =
      t.face === 'namekian'
        ? new THREE.ConeGeometry(0.05, 0.16, 5)
        : new THREE.SphereGeometry(0.045, 8, 8);
    const earL = new THREE.Mesh(earGeo, this.skinMat);
    earL.position.set(-0.22, -0.01, -0.01);
    if (t.face === 'namekian') earL.rotation.z = 1.2;
    const earR = new THREE.Mesh(earGeo, this.skinMat);
    earR.position.set(0.22, -0.01, -0.01);
    if (t.face === 'namekian') earR.rotation.z = -1.2;
    this.headGroup.add(earL, earR);

    if (t.hasPotara) {
      const potaraMat = new THREE.MeshBasicMaterial({ color: t.potaraColor ?? '#F59E0B' });
      const pL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), potaraMat);
      pL.position.set(-0.23, -0.07, 0);
      const pR = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), potaraMat);
      pR.position.set(0.23, -0.07, 0);
      this.headGroup.add(pL, pR);
    }

    // Cat / Destroyer muzzle for Beerus, Champa, Dyspo
    if (t.face === 'cat_destroyer') {
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 8), this.skinMat);
      snout.rotation.x = Math.PI / 2;
      snout.position.set(0, -0.05, 0.24);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), inkMat);
      nose.position.set(0, -0.04, 0.31);
      this.headGroup.add(snout, nose);
    }

    // Iconic Dragon Ball Eyes (Female tall + eyelashes, Kid/DAIMA huge rounded, Male sharp angular)
    const eyeW = isFemale ? 0.068 : isKidOrMini ? 0.074 : 0.065;
    const eyeH = isFemale ? 0.056 : isKidOrMini ? 0.066 : 0.036;
    const scleraGeo = new THREE.BoxGeometry(eyeW * 1.18, eyeH * 1.1, 0.025);
    const irisGeo = new THREE.BoxGeometry(eyeW * 0.62, eyeH * 0.88, 0.032);

    const sL = new THREE.Mesh(scleraGeo, t.face === 'majin' ? inkMat : whiteMat);
    sL.position.set(-0.082, 0.015, 0.205);
    const sR = new THREE.Mesh(scleraGeo, t.face === 'majin' ? inkMat : whiteMat);
    sR.position.set(0.082, 0.015, 0.205);

    const leftEye = new THREE.Mesh(irisGeo, this.eyeMat);
    leftEye.position.set(-0.078, 0.015, 0.212);
    const rightEye = new THREE.Mesh(irisGeo, this.eyeMat);
    rightEye.position.set(0.078, 0.015, 0.212);

    if (!isFemale && !isKidOrMini) {
      sL.rotation.z = -0.14;
      sR.rotation.z = 0.14;
      leftEye.rotation.z = -0.14;
      rightEye.rotation.z = 0.14;
    } else if (isFemale) {
      sL.rotation.z = -0.06;
      sR.rotation.z = 0.06;
      // Curved upper eyelashes on female characters
      const lashGeo = new THREE.BoxGeometry(eyeW * 1.32, 0.016, 0.032);
      const lashL = new THREE.Mesh(lashGeo, inkMat);
      lashL.position.set(-0.085, 0.045, 0.212);
      lashL.rotation.z = -0.12;
      const lashR = new THREE.Mesh(lashGeo, inkMat);
      lashR.position.set(0.085, 0.045, 0.212);
      lashR.rotation.z = 0.12;
      this.headGroup.add(lashL, lashR);
    }

    // Subtle delicate lips for female characters
    if (isFemale) {
      const lips = new THREE.Mesh(
        new THREE.BoxGeometry(0.058, 0.014, 0.02),
        new THREE.MeshBasicMaterial({ color: '#FB7185' })
      );
      lips.position.set(0, -0.1, 0.21);
      this.headGroup.add(lips);
    }

    // Third Eye (King Gomah's Evil Third Eye or Tien's mystic Third Eye)
    if (t.hasThirdEye) {
      const thirdEyeMat = new THREE.MeshBasicMaterial({
        color: this.config.id === 'dlc_gomah' ? '#EF4444' : '#FEF08A',
      });
      const thirdEye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), thirdEyeMat);
      thirdEye.scale.set(0.85, 1.3, 0.5);
      thirdEye.position.set(0, 0.115, 0.215);
      this.headGroup.add(thirdEye);
    }

    // Mustache (Toppo, Roshi, Hercule, Nappa, King Vegeta, Grandpa Gohan)
    if (t.hasMustache) {
      const stacheMat = new THREE.MeshStandardMaterial({
        color: t.mustacheColor ?? '#F8FAFC',
        roughness: 0.7,
      });
      const stache = new THREE.Mesh(
        new THREE.BoxGeometry(t.mustacheThick ? 0.22 : 0.15, t.mustacheThick ? 0.065 : 0.035, 0.05),
        stacheMat
      );
      stache.position.set(0, -0.075, 0.225);
      this.headGroup.add(stache);
    }

    // Headband (Videl, Pan, Bardock)
    if (t.hasHeadband) {
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.226, 0.022, 6, 20),
        new THREE.MeshBasicMaterial({ color: t.headbandColor ?? '#F8FAFC' })
      );
      band.rotation.x = Math.PI / 2 - 0.1;
      band.position.set(0, 0.095, 0);
      this.headGroup.add(band);
    }

    this.headGroup.add(sL, sR, leftEye, rightEye);
    this.headGroup.add(this.hairGroup);

    this.buildArm(this.leftArmPivot, this.leftForearmPivot, -1);
    this.buildArm(this.rightArmPivot, this.rightForearmPivot, 1);
    this.buildLeg(this.leftLegPivot, -1);
    this.buildLeg(this.rightLegPivot, 1);
  }

  private buildArm(shoulderPivot: THREE.Group, forearmPivot: THREE.Group, side: -1 | 1) {
    const t = this.traits;
    const isFemale = t.gender === 'female';
    const rUpper = isFemale ? 0.072 : 0.1;
    const rFore = isFemale ? 0.065 : 0.09;

    shoulderPivot.position.set(side * (isFemale ? 0.34 : 0.43) * t.shoulderScale, 0.52, 0);
    this.torso.add(shoulderPivot);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(rUpper, 0.28, 6, 10), this.skinMat);
    upperArm.position.y = -0.16;
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    forearmPivot.position.set(0, -0.34, 0);
    shoulderPivot.add(forearmPivot);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(rFore, 0.26, 6, 10), this.skinMat);
    forearm.position.y = -0.15;
    forearm.castShadow = true;
    forearmPivot.add(forearm);

    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(rFore * 1.08, rFore * 1.08, 0.11, 10),
      this.secondaryMat
    );
    wrist.position.y = -0.26;
    forearmPivot.add(wrist);

    const fist = new THREE.Mesh(new THREE.SphereGeometry(rFore * 1.15, 10, 10), this.skinMat);
    fist.position.y = -0.36;
    fist.castShadow = true;
    forearmPivot.add(fist);

    if (side === 1) {
      this.rightHandAnchor.position.set(0, -0.58, 0);
      forearmPivot.add(this.rightHandAnchor);
    }
  }

  private buildLeg(hipPivot: THREE.Group, side: -1 | 1) {
    const isFemale = this.traits.gender === 'female';
    hipPivot.position.set(side * (isFemale ? 0.135 : 0.17) * this.traits.waistScale, -0.06, 0);
    this.bodyPivot.add(hipPivot);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.098 : 0.125, 0.34, 6, 10),
      this.primaryMat
    );
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(isFemale ? 0.082 : 0.105, 0.34, 6, 10),
      this.primaryMat
    );
    shin.position.y = -0.58;
    shin.castShadow = true;
    hipPivot.add(shin);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.16 : 0.2, 0.28, isFemale ? 0.26 : 0.3),
      this.secondaryMat
    );
    boot.position.set(0, -0.82, 0.05);
    boot.castShadow = true;
    hipPivot.add(boot);

    const bootTrim = new THREE.Mesh(
      new THREE.BoxGeometry(isFemale ? 0.17 : 0.21, 0.06, 0.24),
      this.accentMat
    );
    bootTrim.position.set(0, -0.68, 0.02);
    hipPivot.add(bootTrim);
  }

  private rebuildHair(style: HairStyle) {
    if (this.currentHairStyle === style) return;
    this.currentHairStyle = style;

    while (this.hairGroup.children.length > 0) {
      const child = this.hairGroup.children.pop();
      if (child && child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
      if (child) this.hairGroup.remove(child);
    }

    const addSpike = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number,
      r: number,
      h: number,
      mat: THREE.Material = this.hairMat
    ) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
      cone.position.set(x, y, z);
      cone.rotation.set(rx, ry, rz);
      cone.castShadow = true;
      this.hairGroup.add(cone);
    };

    const noCapStyles: HairStyle[] = [
      'frieza_dome',
      'frieza_first',
      'frieza_second',
      'piccolo_unleashed',
      'bald_monk',
      'jiren_alien',
      'buu_antenna',
      'beerus_ears',
      'cell_crown',
      'janemba_horns',
      'cooler_crown',
      'roshi_beard',
      'shenron_horns',
      'gamma_fin_1',
      'gamma_fin_2',
    ];

    if (!noCapStyles.includes(style)) {
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(0.245, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
        style === 'piccolo_turban' ? this.secondaryMat : this.hairMat
      );
      cap.position.set(0, 0.04, -0.02);
      cap.rotation.x = -0.25;
      this.hairGroup.add(cap);
    }

    if (style === 'goku_base') {
      addSpike(-0.22, 0.14, -0.02, 0.2, 0, 1.05, 0.11, 0.42);
      addSpike(-0.24, 0.02, 0.02, 0.1, 0, 1.35, 0.1, 0.38);
      addSpike(0.22, 0.16, -0.03, 0.15, 0, -1.0, 0.11, 0.4);
      addSpike(0.24, 0.04, 0.02, 0.1, 0, -1.35, 0.1, 0.36);
      addSpike(0.0, 0.28, -0.1, -0.45, 0, 0.15, 0.12, 0.45);
      addSpike(-0.1, 0.26, -0.15, -0.6, 0, 0.45, 0.11, 0.42);
      addSpike(0.12, 0.25, -0.14, -0.55, 0, -0.4, 0.11, 0.42);
      addSpike(-0.07, 0.14, 0.18, 2.35, 0, 0.2, 0.06, 0.24);
      addSpike(0.08, 0.15, 0.17, 2.4, 0, -0.22, 0.06, 0.23);
    } else if (style === 'goku_ssj' || style === 'gohan_sharp' || style === 'kefla_wild') {
      const tall = style === 'gohan_sharp' ? 1.15 : 1.05;
      addSpike(0, 0.36 * tall, 0, -0.1, 0, 0, 0.12, 0.56 * tall);
      addSpike(-0.15, 0.32 * tall, 0.02, 0.08, 0, 0.48, 0.11, 0.5 * tall);
      addSpike(0.15, 0.32 * tall, 0.02, 0.08, 0, -0.48, 0.11, 0.5 * tall);
      addSpike(-0.21, 0.22, -0.08, -0.25, 0, 0.85, 0.1, 0.44);
      addSpike(0.21, 0.22, -0.08, -0.25, 0, -0.85, 0.1, 0.44);
      addSpike(0, 0.24, -0.18, -0.75, 0, 0, 0.12, 0.48);
      addSpike(-0.05, 0.16, 0.2, 2.45, 0, 0.15, 0.055, 0.25);
      addSpike(0.07, 0.16, 0.19, 2.45, 0, -0.2, 0.05, 0.22);
    } else if (style === 'goku_ssj3') {
      addSpike(0, 0.38, 0.04, 0.1, 0, 0, 0.12, 0.48);
      addSpike(-0.16, 0.3, -0.02, -0.1, 0, 0.55, 0.11, 0.46);
      addSpike(0.16, 0.3, -0.02, -0.1, 0, -0.55, 0.11, 0.46);
      addSpike(0, -0.15, -0.32, -2.75, 0, 0, 0.22, 1.05);
      addSpike(-0.18, -0.12, -0.28, -2.7, 0, 0.22, 0.16, 0.95);
      addSpike(0.18, -0.12, -0.28, -2.7, 0, -0.22, 0.16, 0.95);
      addSpike(0, 0.18, 0.21, 2.5, 0, 0, 0.055, 0.24);
    } else if (style === 'vegeta_flame') {
      addSpike(0, 0.42, -0.04, -0.15, 0, 0, 0.15, 0.62);
      addSpike(-0.14, 0.34, -0.04, -0.12, 0, 0.32, 0.13, 0.52);
      addSpike(0.14, 0.34, -0.04, -0.12, 0, -0.32, 0.13, 0.52);
      addSpike(-0.18, 0.2, -0.1, -0.35, 0, 0.55, 0.11, 0.42);
      addSpike(0.18, 0.2, -0.1, -0.35, 0, -0.55, 0.11, 0.42);
      addSpike(0, 0.22, -0.18, -0.65, 0, 0, 0.13, 0.44);
    } else if (style === 'gohan_beast') {
      addSpike(0, 0.55, -0.08, -0.22, 0, 0, 0.16, 0.92);
      addSpike(-0.18, 0.44, -0.06, -0.15, 0, 0.42, 0.13, 0.76);
      addSpike(0.18, 0.44, -0.06, -0.15, 0, -0.42, 0.13, 0.76);
      addSpike(-0.24, 0.26, -0.12, -0.4, 0, 0.75, 0.12, 0.58);
      addSpike(0.24, 0.26, -0.12, -0.4, 0, -0.75, 0.12, 0.58);
      addSpike(0.06, 0.15, 0.22, 2.55, 0, -0.12, 0.075, 0.44);
    } else if (style === 'trunks_sword' || style === 'android_17' || style === 'android_18') {
      const fh = this.traits.femaleHair;
      if (fh === 'videl_pigtails' || fh === 'kale_ponytail' || fh === 'kefla_ponytail' || fh === 'chichi_bun') {
        // High ponytail or twin pigtails for Videl, Kale, Kefla, Chi-Chi
        if (fh === 'videl_pigtails') {
          addSpike(-0.26, 0.16, -0.14, -2.55, 0, 0.45, 0.085, 0.42);
          addSpike(0.26, 0.16, -0.14, -2.55, 0, -0.45, 0.085, 0.42);
        } else {
          addSpike(0, 0.18, -0.28, -2.35, 0, 0, 0.13, 0.56);
        }
        addSpike(-0.14, 0.06, 0.12, 2.5, 0, 0.2, 0.065, 0.26);
        addSpike(0.14, 0.06, 0.12, 2.5, 0, -0.2, 0.065, 0.26);
      } else if (fh === 'ribrianne_buns') {
        const bunL = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), this.hairMat);
        bunL.position.set(-0.24, 0.22, -0.02);
        const bunR = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), this.hairMat);
        bunR.position.set(0.24, 0.22, -0.02);
        this.hairGroup.add(bunL, bunR);
      } else {
        const len = this.traits.gender === 'female' ? 0.44 : 0.3;
        addSpike(-0.18, 0.04, 0.04, 2.55, 0, 0.22, 0.095, len);
        addSpike(0.18, 0.04, 0.04, 2.55, 0, -0.22, 0.095, len);
        addSpike(0, 0.08, -0.15, -2.5, 0, 0, 0.17, len * 1.15);
      }
    } else if (style === 'piccolo_turban' || style === 'piccolo_unleashed') {
      addSpike(-0.1, 0.2, 0.16, 1.0, 0, 0.25, 0.025, 0.22, this.skinMat);
      addSpike(0.1, 0.2, 0.16, 1.0, 0, -0.25, 0.025, 0.22, this.skinMat);
      if (style === 'piccolo_turban') {
        const turban = new THREE.Mesh(
          new THREE.TorusGeometry(0.23, 0.085, 10, 18),
          this.secondaryMat
        );
        turban.rotation.x = Math.PI / 2 - 0.18;
        turban.position.set(0, 0.14, 0);
        this.hairGroup.add(turban);
      }
    } else if (style === 'frieza_first' || style === 'frieza_second') {
      const hornH = style === 'frieza_second' ? 0.55 : 0.34;
      addSpike(-0.26, 0.18, 0.02, 0.1, 0, 0.85, 0.055, hornH, this.secondaryMat);
      addSpike(0.26, 0.18, 0.02, 0.1, 0, -0.85, 0.055, hornH, this.secondaryMat);
    } else if (style === 'frieza_dome') {
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), this.hairMat);
      dome.scale.set(0.95, 0.55, 1.05);
      dome.position.set(0, 0.18, -0.02);
      this.hairGroup.add(dome);
    } else if (style === 'cell_crown') {
      addSpike(-0.15, 0.34, -0.02, -0.1, 0, 0.35, 0.09, 0.46);
      addSpike(0.15, 0.34, -0.02, -0.1, 0, -0.35, 0.09, 0.46);
    } else if (style === 'buu_antenna') {
      addSpike(0, 0.32, -0.12, -0.75, 0, 0, 0.06, 0.42, this.skinMat);
    } else if (style === 'beerus_ears') {
      addSpike(-0.14, 0.32, 0, 0, 0, 0.35, 0.065, 0.38, this.skinMat);
      addSpike(0.14, 0.32, 0, 0, 0, -0.35, 0.065, 0.38, this.skinMat);
    } else if (style === 'broly_wild') {
      addSpike(0, 0.36, -0.02, -0.15, 0, 0, 0.15, 0.58);
      addSpike(-0.22, 0.28, -0.02, -0.1, 0, 0.72, 0.14, 0.56);
      addSpike(0.22, 0.28, -0.02, -0.1, 0, -0.72, 0.14, 0.56);
      addSpike(-0.26, 0.12, -0.08, -0.35, 0, 1.15, 0.13, 0.5);
      addSpike(0.26, 0.12, -0.08, -0.35, 0, -1.15, 0.13, 0.5);
      addSpike(0, 0.12, -0.26, -1.1, 0, 0, 0.16, 0.58);
      addSpike(-0.08, 0.16, 0.21, 2.45, 0, 0.22, 0.06, 0.28);
    } else if (style === 'ssj4_mane') {
      addSpike(0, 0.34, -0.02, -0.12, 0, 0, 0.14, 0.52);
      addSpike(-0.2, 0.24, -0.02, -0.1, 0, 0.8, 0.13, 0.5);
      addSpike(0.2, 0.24, -0.02, -0.1, 0, -0.8, 0.13, 0.5);
      addSpike(-0.18, -0.05, -0.22, -2.55, 0, 0.35, 0.15, 0.65);
      addSpike(0.18, -0.05, -0.22, -2.55, 0, -0.35, 0.15, 0.65);
      addSpike(0, -0.08, -0.26, -2.7, 0, 0, 0.18, 0.7);
      addSpike(-0.07, 0.16, 0.19, 2.4, 0, 0.18, 0.06, 0.25);
      addSpike(0.07, 0.16, 0.19, 2.4, 0, -0.18, 0.06, 0.25);
    } else if (style === 'janemba_horns') {
      addSpike(-0.14, 0.34, 0, 0.1, 0, 0.48, 0.07, 0.44, this.secondaryMat);
      addSpike(0.14, 0.34, 0, 0.1, 0, -0.48, 0.07, 0.44, this.secondaryMat);
      addSpike(0, 0.2, -0.16, -0.8, 0, 0, 0.08, 0.32, this.accentMat);
    } else if (style === 'cooler_crown') {
      addSpike(-0.22, 0.26, 0, 0, 0, 0.85, 0.065, 0.42, this.secondaryMat);
      addSpike(0.22, 0.26, 0, 0, 0, -0.85, 0.065, 0.42, this.secondaryMat);
      addSpike(-0.1, 0.34, 0.04, 0.2, 0, 0.25, 0.06, 0.35, this.secondaryMat);
      addSpike(0.1, 0.34, 0.04, 0.2, 0, -0.25, 0.06, 0.35, this.secondaryMat);
    } else if (style === 'roshi_beard') {
      addSpike(0, -0.18, 0.22, 2.9, 0, 0, 0.12, 0.38, this.hairMat);
      const glasses = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.07, 0.06),
        this.secondaryMat
      );
      glasses.position.set(0, 0.02, 0.22);
      this.hairGroup.add(glasses);
    } else if (style === 'gotenks_v') {
      addSpike(-0.18, 0.36, -0.02, -0.1, 0, 0.42, 0.13, 0.56);
      addSpike(0.18, 0.36, -0.02, -0.1, 0, -0.42, 0.13, 0.56);
      addSpike(-0.26, 0.2, -0.08, -0.25, 0, 0.88, 0.11, 0.44);
      addSpike(0.26, 0.2, -0.08, -0.25, 0, -0.88, 0.11, 0.44);
      addSpike(0, 0.24, -0.16, -0.6, 0, 0, 0.12, 0.42, this.accentMat);
    } else if (style === 'baby_crest') {
      addSpike(-0.2, 0.28, -0.05, -0.2, 0, 0.65, 0.12, 0.48, this.secondaryMat);
      addSpike(0.2, 0.28, -0.05, -0.2, 0, -0.65, 0.12, 0.48, this.secondaryMat);
      addSpike(0, 0.34, 0.04, 0.25, 0, 0, 0.1, 0.42);
    } else if (style === 'shenron_horns') {
      addSpike(-0.16, 0.38, -0.04, -0.25, 0, 0.55, 0.06, 0.55, this.secondaryMat);
      addSpike(0.16, 0.38, -0.04, -0.25, 0, -0.55, 0.06, 0.55, this.secondaryMat);
      addSpike(-0.24, 0.48, -0.1, -0.35, 0, 0.85, 0.04, 0.32, this.accentMat);
      addSpike(0.24, 0.48, -0.1, -0.35, 0, -0.85, 0.04, 0.32, this.accentMat);
    } else if (style === 'gamma_fin_1' || style === 'gamma_fin_2') {
      const helmetRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.23, 0.032, 8, 20),
        this.primaryMat
      );
      helmetRim.rotation.x = Math.PI / 2 - 0.12;
      helmetRim.position.set(0, 0.11, 0);
      const earCapL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), this.primaryMat);
      earCapL.rotation.z = Math.PI / 2;
      earCapL.position.set(-0.24, 0.01, 0);
      const earCapR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 10), this.primaryMat);
      earCapR.rotation.z = Math.PI / 2;
      earCapR.position.set(0.24, 0.01, 0);
      this.hairGroup.add(helmetRim, earCapL, earCapR);

      if (style === 'gamma_fin_1') {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.34, 0.32), this.hairMat);
        fin.position.set(0, 0.32, -0.04);
        fin.rotation.x = -0.22;
        this.hairGroup.add(fin);
        addSpike(0, 0.45, -0.1, -0.35, 0, 0, 0.04, 0.24, this.hairMat);
      } else {
        const finL = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.32, 0.28), this.hairMat);
        finL.position.set(-0.09, 0.31, -0.04);
        finL.rotation.set(-0.22, 0, 0.3);
        const finR = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.32, 0.28), this.hairMat);
        finR.position.set(0.09, 0.31, -0.04);
        finR.rotation.set(-0.22, 0, -0.3);
        this.hairGroup.add(finL, finR);
      }
    }
  }

  private buildLightningArcs(): THREE.LineSegments {
    const positions = new Float32Array(24 * 6);
    for (let i = 0; i < 24; i++) {
      const a1 = (i / 24) * Math.PI * 2;
      const y1 = (Math.random() - 0.5) * 1.8;
      const r1 = 0.75 + Math.random() * 0.45;
      positions[i * 6 + 0] = Math.cos(a1) * r1;
      positions[i * 6 + 1] = y1;
      positions[i * 6 + 2] = Math.sin(a1) * r1;
      positions[i * 6 + 3] = Math.cos(a1 + 0.3) * (r1 + 0.22);
      positions[i * 6 + 4] = y1 + (Math.random() - 0.5) * 0.55;
      positions[i * 6 + 5] = Math.sin(a1 + 0.3) * (r1 + 0.22);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: '#FEF08A',
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.visible = false;
    return lines;
  }

  public applyForm(form: FormConfig) {
    this.currentForm = form;
    this.traits = getCharacterTraits(this.config, form);
    this.rebuildHair(form.hairStyle);
    this.hairMat.color.set(form.hairColor);
    this.eyeMat.color.set(form.eyeColor);
    this.eyeMat.emissive.set(form.eyeColor);
    this.skinMat.color.set(form.skinTint ?? this.config.skinColor);

    const auraA = this.customAuraHex ?? form.auraColor;
    this.auraMaterial.uniforms.uColorA.value.set(auraA);
    this.auraMaterial.uniforms.uColorB.value.set(form.auraSecondary);
    this.auraMaterial.uniforms.uIntensity.value = form.auraIntensity;

    this.kiLight.color.set(auraA);
    this.kiLight.intensity = 0.9 + form.auraIntensity * 1.1;

    const bulk = form.bulkScale ?? 1.0;
    const hScale = this.traits.heightScale;
    const wScale = hScale * (bulk > 1.0 ? Math.min(1.3, bulk) : 1.0);
    this.root.scale.set(wScale, hScale, wScale);
    this.headGroup.scale.setScalar(this.traits.headScale);

    if (form.lightningColor) {
      this.lightningLines.visible = true;
      (this.lightningLines.material as THREE.LineBasicMaterial).color.set(form.lightningColor);
    } else {
      this.lightningLines.visible = false;
    }
  }

  public updatePose(
    pose: FighterPose,
    time: number,
    dt: number,
    groundY: number,
    auraBoost = 1.0,
    isSparking = false
  ) {
    this.auraMaterial.uniforms.uTime.value = time;
    const targetAura = this.currentForm.auraIntensity * auraBoost * (isSparking ? 1.45 : 1.0);
    this.auraMaterial.uniforms.uIntensity.value = THREE.MathUtils.damp(
      this.auraMaterial.uniforms.uIntensity.value,
      targetAura,
      8,
      dt
    );
    this.kiLight.intensity = 0.8 + this.auraMaterial.uniforms.uIntensity.value * 1.3;

    if (this.lightningLines.visible || isSparking) {
      this.lightningLines.visible = true;
      this.lightningLines.rotation.y += dt * 7.5;
      this.lightningLines.scale.setScalar(0.95 + Math.sin(time * 28) * 0.14);
    } else {
      this.lightningLines.visible = false;
    }

    const heightAboveGround = Math.max(0, this.root.position.y - groundY);
    this.contactShadow.position.y = -heightAboveGround + 0.04;
    const shadowAlpha = THREE.MathUtils.clamp(0.5 - heightAboveGround * 0.015, 0.06, 0.5);
    (this.contactShadow.material as THREE.MeshBasicMaterial).opacity = shadowAlpha;
    this.contactShadow.scale.setScalar(Math.min(1 + heightAboveGround * 0.025, 2.2));

    this.guardSphere.visible = pose === 'guard';
    if (pose === 'guard') this.guardSphere.rotation.y += dt * 2.5;

    let bodyRx = 0;
    let bodyRy = 0;
    let bodyY = 1.05 + Math.sin(time * 3.2) * 0.04;
    let lArmX = -0.35;
    let lArmZ = 0.28;
    let lForeX = -0.85;
    let rArmX = -0.4;
    let rArmZ = -0.28;
    let rForeX = -0.95;
    let lLegX = 0.12;
    let rLegX = -0.16;

    switch (pose) {
      case 'fly':
        bodyRx = 0.55;
        lArmX = 0.45;
        lArmZ = 0.35;
        lForeX = -0.2;
        rArmX = 0.45;
        rArmZ = -0.35;
        rForeX = -0.2;
        lLegX = 0.35;
        rLegX = 0.18;
        break;
      case 'dash':
        bodyRx = 1.05;
        lArmX = 0.75;
        lArmZ = 0.25;
        lForeX = -0.15;
        rArmX = 0.75;
        rArmZ = -0.25;
        rForeX = -0.15;
        lLegX = 0.28;
        rLegX = 0.12;
        break;
      case 'dodge':
        bodyRx = 0.35;
        bodyRy = 0.75;
        lArmZ = 0.5;
        rArmZ = -0.5;
        break;
      case 'grab':
        bodyRx = 0.28;
        lArmX = -1.45;
        rArmX = -1.45;
        lForeX = -0.15;
        rForeX = -0.15;
        break;
      case 'charge':
        bodyY = 0.94 + Math.sin(time * 36) * 0.02;
        bodyRx = 0.16;
        lArmX = 0.25;
        lArmZ = 0.65;
        lForeX = -1.25;
        rArmX = 0.25;
        rArmZ = -0.65;
        rForeX = -1.25;
        lLegX = -0.25;
        rLegX = 0.28;
        break;
      case 'attack1':
        bodyRy = 0.55;
        lArmX = -1.55;
        lForeX = -0.15;
        rArmX = 0.25;
        rForeX = -1.1;
        break;
      case 'attack2':
        bodyRy = -0.6;
        rArmX = -1.6;
        rForeX = -0.1;
        lArmX = 0.25;
        lForeX = -1.1;
        break;
      case 'attack3':
        bodyRy = 0.85;
        bodyRx = -0.25;
        rLegX = -1.55;
        lLegX = 0.3;
        lArmX = -0.7;
        rArmX = 0.4;
        break;
      case 'attack4':
        bodyRx = -0.22;
        lArmX = -2.3;
        rArmX = -2.1;
        lForeX = -0.4;
        rForeX = -0.4;
        break;
      case 'heavy':
        bodyRx = 0.42;
        bodyRy = -0.35;
        rArmX = -1.7;
        lArmX = -1.4;
        rForeX = -0.2;
        lForeX = -0.2;
        break;
      case 'guard':
        lArmX = -1.25;
        lArmZ = -0.4;
        lForeX = -1.2;
        rArmX = -1.25;
        rArmZ = 0.4;
        rForeX = -1.2;
        break;
      case 'beam_charge':
      case 'kame_charge':
        // Classic Kamehameha hip-cupped stance
        bodyRy = -0.78;
        bodyRx = 0.18;
        lArmX = -0.62;
        lArmZ = -0.42;
        lForeX = -1.15;
        rArmX = 0.35;
        rArmZ = 0.22;
        rForeX = -1.35;
        lLegX = -0.22;
        rLegX = 0.28;
        break;
      case 'galick_charge':
        // Vegeta angled side-lean Galick Gun stance
        bodyRy = -0.95;
        bodyRx = -0.18;
        lArmX = -0.95;
        lArmZ = -0.5;
        lForeX = -1.25;
        rArmX = -0.8;
        rArmZ = -0.15;
        rForeX = -1.35;
        lLegX = -0.25;
        rLegX = 0.25;
        break;
      case 'final_flash_charge':
        // Vegeta wide-open Final Flash arms gathering lightning
        bodyRx = 0.14;
        lArmX = -0.45;
        lArmZ = 1.42;
        lForeX = -0.25;
        rArmX = -0.45;
        rArmZ = -1.42;
        rForeX = -0.25;
        lLegX = -0.28;
        rLegX = 0.28;
        break;
      case 'masenko_charge':
        // Gohan / Tien overhead hands triangle pose
        bodyRx = -0.12;
        lArmX = -2.75;
        lArmZ = -0.28;
        lForeX = -0.45;
        rArmX = -2.75;
        rArmZ = 0.28;
        rForeX = -0.45;
        break;
      case 'spirit_charge':
        // Arms straight up to the heavens gathering the Spirit Bomb!
        bodyRx = -0.14;
        lArmX = -3.05;
        lArmZ = 0.22;
        lForeX = -0.05;
        rArmX = -3.05;
        rArmZ = -0.22;
        rForeX = -0.05;
        lLegX = -0.15;
        rLegX = 0.15;
        break;
      case 'spirit_throw':
        // Hurling the giant Spirit Bomb forward with both hands
        bodyRx = 0.45;
        lArmX = -1.35;
        lArmZ = 0.15;
        lForeX = -0.1;
        rArmX = -1.35;
        rArmZ = -0.15;
        rForeX = -0.1;
        break;
      case 'finger_charge':
        // Piccolo Special Beam Cannon / Frieza Death Beam: right fingers to forehead, left bracing chest
        bodyRy = -0.28;
        rArmX = -1.55;
        rArmZ = 0.18;
        rForeX = -1.75;
        lArmX = -0.95;
        lArmZ = -0.35;
        lForeX = -0.75;
        break;
      case 'finger_fire':
        // Piercing two-finger thrust forward
        bodyRx = 0.18;
        bodyRy = -0.2;
        rArmX = -1.58;
        rArmZ = 0.05;
        rForeX = -0.04;
        lArmX = 0.35;
        lArmZ = 0.35;
        lForeX = -0.9;
        break;
      case 'disc_charge':
        // Krillin Destructo Disc / Spirit Sword raised right hand flat overhead-side
        bodyRy = 0.25;
        rArmX = -2.85;
        rArmZ = -0.45;
        rForeX = -0.15;
        lArmX = -0.65;
        lArmZ = 0.45;
        lForeX = -0.8;
        break;
      case 'disc_throw':
        // Sweeping horizontal slash / disc throw
        bodyRy = 0.85;
        bodyRx = 0.24;
        rArmX = -1.52;
        rArmZ = -0.55;
        rForeX = -0.06;
        lArmX = 0.4;
        lArmZ = 0.4;
        break;
      case 'sphere_charge':
        // Frieza Death Ball / Beerus Sphere of Destruction / Cooler Supernova: one arm raised skyward
        bodyRy = 0.22;
        bodyRx = -0.1;
        rArmX = -2.95;
        rArmZ = -0.18;
        rForeX = -0.08;
        lArmX = -0.55;
        lArmZ = 0.45;
        lForeX = -0.75;
        break;
      case 'sphere_throw':
        // Slashing downward throw of the giant Death Ball / Supernova
        bodyRx = 0.42;
        bodyRy = 0.38;
        rArmX = -1.25;
        rArmZ = -0.1;
        rForeX = -0.06;
        lArmX = 0.45;
        lArmZ = 0.5;
        break;
      case 'explosion_charge':
        // Majin Vegeta Final Explosion coiled cross-arm charge
        bodyY = 0.9;
        bodyRx = 0.22;
        lArmX = -1.15;
        lArmZ = -0.55;
        lForeX = -1.25;
        rArmX = -1.15;
        rArmZ = 0.55;
        rForeX = -1.25;
        break;
      case 'explosion_burst':
        // Arms thrown wide open unleashing an explosion dome
        bodyRx = -0.35;
        lArmX = -0.9;
        lArmZ = 1.45;
        lForeX = -0.1;
        rArmX = -0.9;
        rArmZ = -1.45;
        rForeX = -0.1;
        break;
      case 'rush_windup':
        // Low coiled Dragon Fist / Time-Skip sprinter crouch
        bodyY = 0.88;
        bodyRx = 0.58;
        lArmX = 0.75;
        lArmZ = 0.4;
        rArmX = 0.9;
        rArmZ = -0.35;
        rForeX = -1.1;
        lLegX = -0.45;
        rLegX = 0.45;
        break;
      case 'beam_fire':
        bodyRx = 0.22;
        lArmX = -1.55;
        lArmZ = -0.22;
        lForeX = -0.08;
        rArmX = -1.55;
        rArmZ = 0.22;
        rForeX = -0.08;
        break;
      case 'hit':
        bodyRx = -0.45;
        lArmX = -0.4;
        lArmZ = 0.7;
        rArmX = -0.4;
        rArmZ = -0.7;
        break;
      case 'ko':
        bodyRx = -1.45;
        bodyY = 0.42;
        lArmZ = 0.8;
        rArmZ = -0.8;
        break;
    }

    const s = 18;
    this.bodyPivot.position.y = THREE.MathUtils.damp(this.bodyPivot.position.y, bodyY, s, dt);
    this.bodyPivot.rotation.x = THREE.MathUtils.damp(this.bodyPivot.rotation.x, bodyRx, s, dt);
    this.torso.rotation.y = THREE.MathUtils.damp(this.torso.rotation.y, bodyRy, s, dt);

    this.leftArmPivot.rotation.x = THREE.MathUtils.damp(this.leftArmPivot.rotation.x, lArmX, s, dt);
    this.leftArmPivot.rotation.z = THREE.MathUtils.damp(this.leftArmPivot.rotation.z, lArmZ, s, dt);
    this.leftForearmPivot.rotation.x = THREE.MathUtils.damp(this.leftForearmPivot.rotation.x, lForeX, s, dt);

    this.rightArmPivot.rotation.x = THREE.MathUtils.damp(this.rightArmPivot.rotation.x, rArmX, s, dt);
    this.rightArmPivot.rotation.z = THREE.MathUtils.damp(this.rightArmPivot.rotation.z, rArmZ, s, dt);
    this.rightForearmPivot.rotation.x = THREE.MathUtils.damp(this.rightForearmPivot.rotation.x, rForeX, s, dt);

    this.leftLegPivot.rotation.x = THREE.MathUtils.damp(this.leftLegPivot.rotation.x, lLegX, s, dt);
    this.rightLegPivot.rotation.x = THREE.MathUtils.damp(this.rightLegPivot.rotation.x, rLegX, s, dt);

    if (this.config.hasCape) {
      const capeWave = (pose === 'fly' || pose === 'dash' ? 0.65 : 0.14) + Math.sin(time * 9) * 0.08;
      this.capeGroup.rotation.x = THREE.MathUtils.damp(this.capeGroup.rotation.x, capeWave, 10, dt);
    }
    if (this.config.hasTail) {
      this.tailGroup.rotation.y = Math.sin(time * 4.5) * 0.25;
    }
  }

  private createRadialShadowTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.8)');
    grad.addColorStop(0.6, 'rgba(0,0,0,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  public dispose() {
    this.baseShadowTex.dispose();
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
