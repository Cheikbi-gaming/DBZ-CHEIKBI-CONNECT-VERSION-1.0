import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getCharacterById } from './characters';
import { FighterModel } from './FighterModel';
import { getCharacterProg } from './saveSystem';
import { SHOP_ITEMS } from './shopCatalog';
import { soundEngine } from './SoundEngine';
import { CharacterConfig, FormConfig, SaveData, StageId } from './types';
import {
  DRAGON_BALL_NODES,
  UNIVERSE_LOCATIONS,
  UniverseLocation,
} from './universeMapData';

export interface UniverseHudSnapshot {
  charId: string;
  charName: string;
  formIndex: number;
  formName: string;
  formShortName: string;
  forms: { id: string; shortName: string; auraColor: string }[];
  speedKmh: number;
  altitude: number;
  isDashing: boolean;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  nearestLocation: UniverseLocation | null;
  nearestDistance: number;
  collectedDragonBalls: number[];
  zOrbsCollected: number;
  zOrbsTotal: number;
  announcement: { id: number; title: string; subtitle: string; color: string } | null;
}

interface PlanetMeshEntry {
  loc: UniverseLocation;
  group: THREE.Group;
  sphere: THREE.Mesh;
  beaconRing: THREE.Mesh;
  pos: THREE.Vector3;
}

interface OrbEntry {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  collected: boolean;
  baseY: number;
  phase: number;
}

interface DragonBallEntry {
  starCount: number;
  name: string;
  group: THREE.Group;
  pos: THREE.Vector3;
  collected: boolean;
}

interface SpaceBolt {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
}

export interface UniverseMapEngineOptions {
  container: HTMLElement;
  initialCharId: string;
  initialFormIndex?: number;
  saveData: SaveData;
  onHudUpdate: (snapshot: UniverseHudSnapshot) => void;
  onCollectOrb: (coins: number, xp: number) => void;
  onCollectDragonBall: (starCount: number) => void;
  onContextError?: () => void;
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _camOffset = new THREE.Vector3();

export class UniverseMapEngine {
  private container: HTMLElement;
  private saveData: SaveData;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private onHudUpdate: (snapshot: UniverseHudSnapshot) => void;
  private onCollectOrb: (coins: number, xp: number) => void;
  private onCollectDragonBall: (starCount: number) => void;

  private charConfig: CharacterConfig;
  private formIndex: number;
  private form: FormConfig;
  private model: FighterModel;
  private playerPos = new THREE.Vector3(0, 14, 52);
  private playerVel = new THREE.Vector3();
  private playerYaw = Math.PI;

  private planets: PlanetMeshEntry[] = [];
  private orbs: OrbEntry[] = [];
  private dragonBalls: DragonBallEntry[] = [];
  private bolts: SpaceBolt[] = [];
  private collectedDbSet = new Set<number>();
  private orbsCollected = 0;

  private shenronBeam: THREE.Mesh;
  private shenronTimer = 0;

  private keys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private camYaw = Math.PI;
  private camPitch = 0.24;
  private activePointerId: number | null = null;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private camPos = new THREE.Vector3(0, 22, 74);
  private camTarget = new THREE.Vector3(0, 14, 52);
  private elapsed = 0;
  private hudAccum = 0;
  private clock = new THREE.Clock();
  private frameId = 0;
  private disposed = false;

  private announcement: UniverseHudSnapshot['announcement'] = null;
  private announcementTimer = 0;
  private announcementSeq = 0;

  private boltGeo = new THREE.SphereGeometry(0.45, 10, 8);
  private disposables: { dispose: () => void }[] = [];

  constructor(opts: UniverseMapEngineOptions) {
    this.container = opts.container;
    this.saveData = opts.saveData;
    this.onHudUpdate = opts.onHudUpdate;
    this.onCollectOrb = opts.onCollectOrb;
    this.onCollectDragonBall = opts.onCollectDragonBall;

    this.charConfig = getCharacterById(opts.initialCharId);
    this.formIndex = Math.min(
      Math.max(0, opts.initialFormIndex ?? 0),
      this.charConfig.forms.length - 1
    );
    this.form = this.charConfig.forms[this.formIndex];

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#040712');
    this.scene.fog = new THREE.FogExp2('#070B1E', 0.0014);

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.3, 1400);

    const gfx = opts.saveData.options.graphics;
    this.renderer = new THREE.WebGLRenderer({
      antialias: gfx.antialias && gfx.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75) * gfx.resolutionScale);
    this.renderer.setSize(w, h);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    this.container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      opts.onContextError?.();
    });

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting
    const hemi = new THREE.HemisphereLight('#BAE6FD', '#1E1B4B', 1.15);
    const sun = new THREE.DirectionalLight('#FFFBEB', 1.9);
    sun.position.set(120, 220, 140);
    this.scene.add(hemi, sun);

    this.buildCosmosBackground();
    this.buildCosmicHighways();
    this.buildPlanets();
    this.buildZOrbs();
    this.buildDragonBalls();

    // Shenron Golden Sky Pillar
    const shenGeo = new THREE.CylinderGeometry(3.2, 6.5, 220, 20, 1, true);
    const shenMat = new THREE.MeshBasicMaterial({
      color: '#FACC15',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.shenronBeam = new THREE.Mesh(shenGeo, shenMat);
    this.shenronBeam.visible = false;
    this.scene.add(this.shenronBeam);
    this.disposables.push(shenGeo, shenMat);

    const prog = getCharacterProg(this.saveData, this.charConfig.id);
    const auraHex = prog.equippedAuraId
      ? SHOP_ITEMS.find((i) => i.id === prog.equippedAuraId)?.colorHex
      : undefined;
    this.model = new FighterModel(
      this.charConfig,
      this.formIndex,
      auraHex,
      prog.equippedCostumeId
    );
    this.model.root.position.copy(this.playerPos);
    this.model.root.rotation.y = this.playerYaw;
    this.scene.add(this.model.root);

    this.pushAnnouncement(
      'UNIVERSE EXPLORATION',
      'Fly across 24 Worlds · Gather the 7 Dragon Balls!',
      '#38BDF8',
      2.6
    );

    this.bindEvents();
    this.emitHud();
    this.clock.start();
    this.tick();
  }

  private buildCosmosBackground() {
    // Multi-color Starfield
    const count = 2400;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const palette = [
      new THREE.Color('#FFFFFF'),
      new THREE.Color('#BAE6FD'),
      new THREE.Color('#FDE68A'),
      new THREE.Color('#E9D5FF'),
    ];
    for (let i = 0; i < count; i++) {
      const r = 340 + Math.random() * 480;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi) * 0.65 + 40;
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const starMat = new THREE.PointsMaterial({
      size: 2.1,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
    });
    const stars = new THREE.Points(starGeo, starMat);
    this.scene.add(stars);
    this.disposables.push(starGeo, starMat);

    // Nebula Glowing Disks
    const nebColors = ['#1E3A8A', '#7E22CE', '#0F766E', '#9D174D'];
    nebColors.forEach((hex, idx) => {
      const geo = new THREE.CircleGeometry(140, 24);
      const mat = new THREE.MeshBasicMaterial({
        color: hex,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const ang = (idx / nebColors.length) * Math.PI * 2;
      mesh.position.set(Math.cos(ang) * 280, 60 + idx * 18, Math.sin(ang) * 280 - 90);
      mesh.lookAt(0, 20, -60);
      this.scene.add(mesh);
      this.disposables.push(geo, mat);
    });
  }

  private buildCosmicHighways() {
    // Subtle golden & cyan cosmic guide lines linking Earth -> Namek -> Other World -> Zeno Palace
    const chains: { ids: StageId[]; color: string }[] = [
      { ids: ['kame_house', 'earth', 'kami_lookout', 'beerus_planet', 'top_arena', 'zeno_palace'], color: '#38BDF8' },
      { ids: ['earth', 'capsule_corp', 'namek', 'namek_dying', 'planet_vegeta'], color: '#22C55E' },
      { ids: ['earth', 'rocky_mountains', 'snake_way', 'king_kai_planet', 'supreme_kai_world'], color: '#FACC15' },
    ];
    for (const chain of chains) {
      const pts: THREE.Vector3[] = [];
      for (const id of chain.ids) {
        const loc = UNIVERSE_LOCATIONS.find((l) => l.stageId === id);
        if (loc) pts.push(new THREE.Vector3(...loc.position));
      }
      if (pts.length >= 2) {
        const curve = new THREE.CatmullRomCurve3(pts);
        const tubeGeo = new THREE.TubeGeometry(curve, 64, 0.35, 6, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: chain.color,
          transparent: true,
          opacity: 0.28,
          blending: THREE.AdditiveBlending,
        });
        const tube = new THREE.Mesh(tubeGeo, tubeMat);
        this.scene.add(tube);
        this.disposables.push(tubeGeo, tubeMat);
      }
    }
  }

  private buildPlanets() {
    for (const loc of UNIVERSE_LOCATIONS) {
      const group = new THREE.Group();
      const pos = new THREE.Vector3(...loc.position);
      group.position.copy(pos);

      const sphereGeo = new THREE.SphereGeometry(loc.radius, 24, 20);
      const sphereMat = new THREE.MeshStandardMaterial({
        color: loc.planetColor,
        roughness: 0.45,
        metalness: 0.15,
        emissive: loc.accentColor,
        emissiveIntensity: 0.14,
      });
      const sphere = new THREE.Mesh(sphereGeo, sphereMat);
      group.add(sphere);
      this.disposables.push(sphereGeo, sphereMat);

      // Atmospheric Glow Shell
      const atmoGeo = new THREE.SphereGeometry(loc.radius * 1.14, 20, 16);
      const atmoMat = new THREE.MeshBasicMaterial({
        color: loc.accentColor,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        side: THREE.BackSide,
      });
      group.add(new THREE.Mesh(atmoGeo, atmoMat));
      this.disposables.push(atmoGeo, atmoMat);

      // Optional Planetary Ring
      if (loc.ringColor) {
        const pRingGeo = new THREE.RingGeometry(loc.radius * 1.35, loc.radius * 1.85, 36);
        const pRingMat = new THREE.MeshBasicMaterial({
          color: loc.ringColor,
          transparent: true,
          opacity: 0.48,
          side: THREE.DoubleSide,
        });
        const pRing = new THREE.Mesh(pRingGeo, pRingMat);
        pRing.rotation.x = Math.PI / 2.4;
        pRing.rotation.y = 0.25;
        group.add(pRing);
        this.disposables.push(pRingGeo, pRingMat);
      }

      // Portal Beacon Ring around planet
      const beaconGeo = new THREE.TorusGeometry(loc.radius + 3.2, 0.28, 10, 36);
      const beaconMat = new THREE.MeshBasicMaterial({
        color: loc.accentColor,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
      });
      const beaconRing = new THREE.Mesh(beaconGeo, beaconMat);
      beaconRing.rotation.x = Math.PI / 2;
      group.add(beaconRing);
      this.disposables.push(beaconGeo, beaconMat);

      // Vertical Marker Spire
      const spireGeo = new THREE.CylinderGeometry(0.18, 0.9, 14, 8);
      const spireMat = new THREE.MeshBasicMaterial({
        color: loc.accentColor,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
      });
      const spire = new THREE.Mesh(spireGeo, spireMat);
      spire.position.y = loc.radius + 7;
      group.add(spire);
      this.disposables.push(spireGeo, spireMat);

      this.scene.add(group);
      this.planets.push({ loc, group, sphere, beaconRing, pos });
    }
  }

  private buildZOrbs() {
    const orbGeo = new THREE.OctahedronGeometry(1.1, 1);
    const orbPalette = ['#38BDF8', '#FACC15', '#F472B6', '#34D399'];
    this.disposables.push(orbGeo);

    for (let i = 0; i < 48; i++) {
      const loc = UNIVERSE_LOCATIONS[i % UNIVERSE_LOCATIONS.length];
      const nextLoc = UNIVERSE_LOCATIONS[(i + 1) % UNIVERSE_LOCATIONS.length];
      const t = (i % 3) * 0.28 + 0.22;
      const pos = new THREE.Vector3(
        THREE.MathUtils.lerp(loc.position[0], nextLoc.position[0], t) + Math.sin(i * 1.7) * 9,
        THREE.MathUtils.lerp(loc.position[1], nextLoc.position[1], t) + Math.cos(i * 1.3) * 5 + 3,
        THREE.MathUtils.lerp(loc.position[2], nextLoc.position[2], t) + Math.cos(i * 2.1) * 9
      );
      const mat = new THREE.MeshBasicMaterial({
        color: orbPalette[i % orbPalette.length],
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(orbGeo, mat);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.disposables.push(mat);
      this.orbs.push({ mesh, pos, collected: false, baseY: pos.y, phase: i * 0.7 });
    }
  }

  private buildDragonBalls() {
    const dbGeo = new THREE.SphereGeometry(2.1, 18, 16);
    const haloGeo = new THREE.TorusGeometry(3.1, 0.18, 8, 28);
    const pillarGeo = new THREE.CylinderGeometry(0.4, 1.4, 24, 10, 1, true);
    this.disposables.push(dbGeo, haloGeo, pillarGeo);

    for (const node of DRAGON_BALL_NODES) {
      const group = new THREE.Group();
      const pos = new THREE.Vector3(...node.position);
      group.position.copy(pos);

      const dbMat = new THREE.MeshStandardMaterial({
        color: '#F97316',
        emissive: '#EA580C',
        emissiveIntensity: 0.85,
        roughness: 0.15,
        metalness: 0.25,
      });
      const dbMesh = new THREE.Mesh(dbGeo, dbMat);
      group.add(dbMesh);

      const haloMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      });
      const halo = new THREE.Mesh(haloGeo, haloMat);
      halo.rotation.x = Math.PI / 2;
      group.add(halo);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.y = 12;
      group.add(pillar);

      this.scene.add(group);
      this.disposables.push(dbMat, haloMat, pillarMat);
      this.dragonBalls.push({
        starCount: node.starCount,
        name: node.name,
        group,
        pos,
        collected: false,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handlePointerDown = (e: PointerEvent) => {
    this.activePointerId = e.pointerId;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (this.activePointerId !== e.pointerId) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    const sens = this.saveData.options.controls.cameraSensitivity;
    this.camYaw -= dx * 0.0055 * sens;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.004 * sens, -0.7, 0.85);
  };

  private handlePointerUp = (e: PointerEvent) => {
    if (this.activePointerId === e.pointerId) {
      this.activePointerId = null;
    }
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const wasDown = this.keys.has(e.code);
    this.keys.add(e.code);
    if (!wasDown) {
      const b = this.saveData.options.controls.bindings;
      if (e.code === b.transform) this.transformNext();
      else if (e.code === b.kiBlast) this.fireSpaceBolt();
      else if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        soundEngine.playDash();
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // Public Controls
  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  public setVirtualKey(code: string, pressed: boolean) {
    if (pressed) this.keys.add(code);
    else this.keys.delete(code);
  }

  public setCharacter(charId: string, formIdx = 0) {
    const nextCfg = getCharacterById(charId);
    const safeIdx = Math.min(Math.max(0, formIdx), nextCfg.forms.length - 1);
    this.scene.remove(this.model.root);
    this.model.dispose();

    this.charConfig = nextCfg;
    this.formIndex = safeIdx;
    this.form = nextCfg.forms[safeIdx];

    const prog = getCharacterProg(this.saveData, nextCfg.id);
    const auraHex = prog.equippedAuraId
      ? SHOP_ITEMS.find((i) => i.id === prog.equippedAuraId)?.colorHex
      : undefined;
    this.model = new FighterModel(nextCfg, safeIdx, auraHex, prog.equippedCostumeId);
    this.model.root.position.copy(this.playerPos);
    this.model.root.rotation.y = this.playerYaw;
    this.scene.add(this.model.root);
    soundEngine.playTransform();
    this.pushAnnouncement(
      nextCfg.name.toUpperCase(),
      `Exploring as ${this.form.name}`,
      this.form.auraColor,
      1.6
    );
    this.emitHud();
  }

  public transformNext(targetIdx?: number) {
    if (this.charConfig.forms.length <= 1) return;
    const nextIdx =
      targetIdx !== undefined
        ? Math.min(Math.max(0, targetIdx), this.charConfig.forms.length - 1)
        : (this.formIndex + 1) % this.charConfig.forms.length;
    this.formIndex = nextIdx;
    this.form = this.charConfig.forms[nextIdx];
    this.model.applyForm(this.form);
    soundEngine.playTransform();
    this.pushAnnouncement(
      this.form.name.toUpperCase(),
      `${this.charConfig.name} Transformed!`,
      this.form.auraColor,
      1.6
    );
    this.emitHud();
  }

  public fireSpaceBolt() {
    const mat = new THREE.MeshBasicMaterial({
      color: this.form.beamColor,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(this.boltGeo, mat);
    const dir = new THREE.Vector3(Math.sin(this.playerYaw), 0, Math.cos(this.playerYaw)).normalize();
    mesh.position.copy(this.playerPos).add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(dir, 2.2);
    this.scene.add(mesh);
    this.bolts.push({ mesh, vel: dir.multiplyScalar(140), life: 1.4 });
    soundEngine.playKiBlast();
  }

  public warpToLocation(stageId: StageId) {
    const entry = this.planets.find((p) => p.loc.stageId === stageId);
    if (!entry) return;
    const offset = entry.loc.radius + 11;
    this.playerPos.set(entry.pos.x, entry.pos.y + 3, entry.pos.z + offset);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = Math.PI;
    this.camYaw = Math.PI;
    soundEngine.playVanish();
    this.pushAnnouncement(
      entry.loc.name.toUpperCase(),
      entry.loc.sectorLabel,
      entry.loc.accentColor,
      1.8
    );
    this.emitHud();
  }

  public triggerShenronWish() {
    if (this.collectedDbSet.size < 7) return;
    this.collectedDbSet.clear();
    for (const db of this.dragonBalls) {
      db.collected = false;
      db.group.visible = true;
    }
    this.shenronBeam.position.set(this.playerPos.x, this.playerPos.y + 80, this.playerPos.z - 22);
    this.shenronBeam.visible = true;
    this.shenronTimer = 4.2;
    soundEngine.playVictoryFanfare();
    this.pushAnnouncement(
      'SHENRON SUMMONED!',
      'Your wish is granted: +2,500 Zeni & +1,000 XP!',
      '#FACC15',
      4.0
    );
    this.emitHud();
  }

  private pushAnnouncement(title: string, subtitle: string, color: string, duration: number) {
    this.announcementSeq += 1;
    this.announcement = { id: this.announcementSeq, title, subtitle, color };
    this.announcementTimer = duration;
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    if (this.announcementTimer > 0) {
      this.announcementTimer -= dt;
      if (this.announcementTimer <= 0) this.announcement = null;
    }

    if (this.shenronTimer > 0) {
      this.shenronTimer -= dt;
      this.shenronBeam.rotation.y += dt * 1.8;
      if (this.shenronTimer <= 0) this.shenronBeam.visible = false;
    }

    // Flight Movement
    let inX = this.virtualMoveX;
    let inZ = this.virtualMoveY;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) inX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) inX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) inZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) inZ -= 1;

    let inY = 0;
    if (this.keys.has('Space')) inY += 1;
    if (this.keys.has('KeyC')) inY -= 1;

    const isDashing =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('MobileDash');

    _fwd.set(-Math.sin(this.camYaw), 0, -Math.cos(this.camYaw)).normalize();
    _right.set(Math.cos(this.camYaw), 0, -Math.sin(this.camYaw)).normalize();
    _move.set(0, 0, 0).addScaledVector(_fwd, inZ).addScaledVector(_right, inX);
    _move.y += inY * 0.85;

    const baseSpeed = this.charConfig.baseSpeed * this.form.speedMult * 1.45;
    const targetSpeed = isDashing ? baseSpeed * 1.95 : baseSpeed;

    if (_move.lengthSq() > 0.01) {
      _move.normalize();
      this.playerVel.lerp(_move.multiplyScalar(targetSpeed), Math.min(1, dt * 7));
      const desiredYaw = Math.atan2(this.playerVel.x, this.playerVel.z);
      this.playerYaw = lerpAngle(this.playerYaw, desiredYaw, dt * 9);
    } else {
      this.playerVel.lerp(new THREE.Vector3(0, 0, 0), Math.min(1, dt * 6));
    }

    this.playerPos.addScaledVector(this.playerVel, dt);
    this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x, -310, 310);
    this.playerPos.y = THREE.MathUtils.clamp(this.playerPos.y, -40, 185);
    this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z, -350, 140);

    // Animate FighterModel
    this.model.root.position.copy(this.playerPos);
    this.model.root.rotation.y = this.playerYaw;
    const speedMag = this.playerVel.length();
    this.model.updatePose(
      isDashing ? 'dash' : speedMag > 2 ? 'fly' : 'idle',
      this.elapsed,
      dt,
      this.playerPos.y - 12,
      isDashing ? 1.55 : speedMag > 3 ? 1.15 : 0.85,
      isDashing
    );

    // Animate Planets + Check Proximity
    for (const p of this.planets) {
      p.sphere.rotation.y += dt * 0.22;
      p.beaconRing.rotation.z += dt * 0.55;
    }

    // Animate & Collect Z-Orbs
    for (const o of this.orbs) {
      if (o.collected) continue;
      o.mesh.rotation.y += dt * 2.2;
      o.mesh.position.y = o.baseY + Math.sin(this.elapsed * 2.4 + o.phase) * 0.9;
      if (this.playerPos.distanceTo(o.pos) < 6.5) {
        o.collected = true;
        o.mesh.visible = false;
        this.orbsCollected += 1;
        soundEngine.playMenuClick();
        this.onCollectOrb(40, 25);
      }
    }

    // Animate & Collect Dragon Balls
    for (const db of this.dragonBalls) {
      if (db.collected) continue;
      db.group.rotation.y += dt * 1.2;
      if (this.playerPos.distanceTo(db.pos) < 8.5) {
        db.collected = true;
        db.group.visible = false;
        this.collectedDbSet.add(db.starCount);
        soundEngine.playTransform();
        this.onCollectDragonBall(db.starCount);
        this.pushAnnouncement(
          `${db.name.toUpperCase()} FOUND!`,
          `${this.collectedDbSet.size}/7 Dragon Balls Collected`,
          '#FACC15',
          2.2
        );
      }
    }

    // Update Ki Bolts
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        (b.mesh.material as THREE.Material).dispose();
        this.bolts.splice(i, 1);
      }
    }

    // Smooth Chase Camera
    const camDist = isDashing ? 16.5 : 13.5;
    _camOffset.set(
      Math.sin(this.camYaw) * Math.cos(this.camPitch) * camDist,
      Math.sin(this.camPitch) * camDist + 3.2,
      Math.cos(this.camYaw) * Math.cos(this.camPitch) * camDist
    );
    const desiredCamPos = _fwd.copy(this.playerPos).add(_camOffset);
    this.camPos.lerp(desiredCamPos, Math.min(1, dt * 8));
    this.camTarget.lerp(
      _right.copy(this.playerPos).add(new THREE.Vector3(0, 1.8, 0)),
      Math.min(1, dt * 10)
    );
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    this.renderer.render(this.scene, this.camera);

    this.hudAccum += dt;
    if (this.hudAccum >= 0.08) {
      this.hudAccum = 0;
      this.emitHud();
    }

    this.frameId = requestAnimationFrame(this.tick);
  };

  private emitHud() {
    let nearest: UniverseLocation | null = null;
    let nearestDist = Infinity;
    for (const p of this.planets) {
      const d = this.playerPos.distanceTo(p.pos) - p.loc.radius;
      if (d < nearestDist) {
        nearestDist = d;
        nearest = p.loc;
      }
    }

    this.onHudUpdate({
      charId: this.charConfig.id,
      charName: this.charConfig.name,
      formIndex: this.formIndex,
      formName: this.form.name,
      formShortName: this.form.shortName,
      forms: this.charConfig.forms.map((f) => ({
        id: f.id,
        shortName: f.shortName,
        auraColor: f.auraColor,
      })),
      speedKmh: Math.round(this.playerVel.length() * 8.5),
      altitude: Math.round(this.playerPos.y),
      isDashing:
        this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('MobileDash'),
      playerX: this.playerPos.x,
      playerY: this.playerPos.y,
      playerZ: this.playerPos.z,
      playerYaw: this.playerYaw,
      nearestLocation: nearestDist < 28 ? nearest : null,
      nearestDistance: Math.max(0, Math.round(nearestDist)),
      collectedDragonBalls: Array.from(this.collectedDbSet).sort((a, b) => a - b),
      zOrbsCollected: this.orbsCollected,
      zOrbsTotal: this.orbs.length,
      announcement: this.announcement,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);

    this.model.dispose();
    this.boltGeo.dispose();
    for (const b of this.bolts) {
      (b.mesh.material as THREE.Material).dispose();
    }
    for (const d of this.disposables) {
      d.dispose();
    }
    this.renderer.dispose();
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
