import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { getCharacterById } from './characters';
import { FighterModel, FighterPose } from './FighterModel';
import { getCharacterProg } from './saveSystem';
import { SHOP_ITEMS } from './shopCatalog';
import { soundEngine } from './SoundEngine';
import { classifySpecialMove, SpecialMoveSpec } from './specialMoveStyles';
import { buildStageScene, BuiltStage } from './StageBuilder';
import { getStageById, getTerrainHeight } from './stages';
import {
  ActiveBattleConfig,
  BattleAnnouncement,
  BattleHudSnapshot,
  CharacterConfig,
  Difficulty,
  FormConfig,
  SaveData,
  StageId,
} from './types';

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface FighterRuntime {
  isPlayer: boolean;
  config: CharacterConfig;
  level: number;
  attackScale: number;
  defenseScale: number;
  speedScale: number;
  kiCostMult: number;
  lowHpSurge: boolean;
  formIndex: number;
  form: FormConfig;
  model: FighterModel;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  hp: number;
  maxHp: number;
  ki: number;
  maxKi: number;
  stamina: number;
  maxStamina: number;
  sparkingGauge: number;
  isSparking: boolean;
  sparkingTimer: number;
  zenkaiGauge: number;
  isZenkai: boolean;
  zenkaiTimer: number;
  paralyzedTimer: number;
  pose: FighterPose;
  poseTimer: number;
  comboStep: number;
  comboResetTimer: number;
  comboHitsLanded: number;
  hitstunTimer: number;
  invulnTimer: number;
  attackCooldown: number;
  blastCooldown: number;
  vanishCooldown: number;
  dodgeCooldown: number;
  grabCooldown: number;
  healCharges: number;
  guardStartTime: number;
  isGuarding: boolean;
  isCharging: boolean;
  isDragonDashing: boolean;
  auraBoost: number;
  aiThinkTimer: number;
  aiStrafeDir: number;
  pendingBeam?: {
    timer: number;
    maxTimer: number;
    ultimate: boolean;
    name: string;
    spec: SpecialMoveSpec;
    chargeGroup?: THREE.Group;
  };
}

interface KiProjectile {
  mesh: THREE.Mesh;
  ownerIsPlayer: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  color: string;
  life: number;
}

interface ActiveBeam {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  outerMesh: THREE.Mesh;
  tipSphere: THREE.Mesh;
  ringGroup: THREE.Group;
  light: THREE.PointLight;
  ownerIsPlayer: boolean;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  length: number;
  maxLength: number;
  damage: number;
  life: number;
  maxLife: number;
  ticksLeft: number;
  tickTimer: number;
  isClashBeam?: boolean;
  isSpiral?: boolean;
  spiralSpeed?: number;
  name: string;
  color: string;
}

interface ActiveSpecialAttack {
  kind: 'spirit_bomb' | 'energy_sphere' | 'disc' | 'blade' | 'scatter_orb' | 'explosion_dome' | 'dragon';
  group: THREE.Group;
  ownerIsPlayer: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  knockback: number;
  ignoreGuard: boolean;
  color: string;
  coreColor: string;
  life: number;
  maxLife: number;
  radius: number;
  maxRadius?: number;
  hoverDelay?: number;
  homingStrength: number;
  exploded?: boolean;
}

interface ShockwaveVfx {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  maxScale: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface GameEngineOptions {
  container: HTMLElement;
  battleConfig: ActiveBattleConfig;
  saveData: SaveData;
  onHudUpdate: (snapshot: BattleHudSnapshot) => void;
  onContextError?: () => void;
}

export class GameEngine {
  private container: HTMLElement;
  private battleConfig: ActiveBattleConfig;
  private saveData: SaveData;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private builtStage: BuiltStage;
  private stageId: StageId;
  private difficulty: Difficulty;
  private onHudUpdate: (snapshot: BattleHudSnapshot) => void;

  private player!: FighterRuntime;
  private enemy!: FighterRuntime;

  private projectiles: KiProjectile[] = [];
  private beams: ActiveBeam[] = [];
  private specialAttacks: ActiveSpecialAttack[] = [];
  private shockwaves: ShockwaveVfx[] = [];
  private particles: SparkParticle[] = [];

  private clashSphere: THREE.Mesh;
  private clashActive = false;
  private clashProgress = 0.5;
  private clashTimer = 0;
  private clashPlayerName = '';
  private clashEnemyName = '';
  private clashPlayerColor = '#38BDF8';
  private clashEnemyColor = '#FACC15';
  private clashPlayerBeam: ActiveBeam | null = null;
  private clashEnemyBeam: ActiveBeam | null = null;
  private clashSfxAccum = 0;

  private teleportRushQueue: {
    targetIsEnemy: boolean;
    hitsLeft: number;
    timer: number;
  } | null = null;

  private specialRushQueue: {
    attackerIsPlayer: boolean;
    hitsLeft: number;
    totalHits: number;
    timer: number;
    spec: SpecialMoveSpec;
    ultimate: boolean;
    name: string;
  } | null = null;

  private vanishBarrage: {
    attackerIsPlayer: boolean;
    strikesLeft: number;
    timer: number;
    requiredAction: 'guard' | 'vanish' | 'dodge';
    keyLabel: string;
    windowDur: number;
  } | null = null;

  private keys = new Set<string>();
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private cameraMode: 'lockon' | 'freefly';
  private freeYaw = 0;
  private freePitch = 0.12;
  private isDraggingPointer = false;
  private camPos = new THREE.Vector3(0, 12, 26);
  private camTarget = new THREE.Vector3(0, 6, 0);
  private screenShake = 0;
  private hitstopTimer = 0;

  private phase: 'intro' | 'fighting' | 'paused' | 'ko' = 'intro';
  private introTimer = 1.4;
  private matchTimer = 180;
  private winner: 'player' | 'enemy' | null = null;
  private announcement: BattleAnnouncement | null = null;
  private announcementTimer = 0;
  private announcementSeq = 0;
  private lastDamagePopup: BattleHudSnapshot['lastDamagePopup'] = null;
  private damagePopupTimer = 0;
  private damagePopupSeq = 0;

  private playerHitsTaken = 0;
  private maxComboAchieved = 0;
  private damageDealt = 0;
  private transformationsUsed = 0;

  // Training Mode live toggles
  private trainingUnlimitedKi = true;
  private trainingInfiniteHp = true;
  private trainingCpuMode: 'idle' | 'guard' | 'spar' = 'idle';

  private clock = new THREE.Clock();
  private elapsedTime = 0;
  private hudSyncAccum = 0;
  private frameId = 0;
  private disposed = false;

  private sphereGeo = new THREE.SphereGeometry(1, 14, 12);
  private ringGeo = new THREE.TorusGeometry(1, 0.08, 8, 28);
  private sparkGeo = new THREE.OctahedronGeometry(0.18, 0);

  constructor(opts: GameEngineOptions) {
    this.container = opts.container;
    this.battleConfig = opts.battleConfig;
    this.saveData = opts.saveData;
    this.stageId = opts.battleConfig.stageId;
    this.difficulty = opts.battleConfig.difficulty;
    this.cameraMode =
      opts.battleConfig.mode === 'explore'
        ? 'freefly'
        : opts.saveData.options.gameplay.cameraModeDefault;
    this.onHudUpdate = opts.onHudUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    this.scene = new THREE.Scene();
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(62, width / height, 0.25, 1100);

    const gfx = opts.saveData.options.graphics;
    const wantAntialias = !this.isSoftwareGl && gfx.antialias && gfx.quality !== 'low';
    const wantShadows = !this.isSoftwareGl && gfx.shadows && gfx.quality !== 'low';

    this.renderer = new THREE.WebGLRenderer({
      antialias: wantAntialias,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    const qualityCap = gfx.quality === 'low' ? 1 : gfx.quality === 'medium' ? 1.25 : 2;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, qualityCap) * gfx.resolutionScale
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = wantShadows;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.container.appendChild(canvas);

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      opts.onContextError?.();
    });

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const maxAniso =
      gfx.textures === 'crisp' ? this.renderer.capabilities.getMaxAnisotropy() : 1;
    this.builtStage = buildStageScene(this.stageId, this.scene, maxAniso, wantShadows);

    this.clashSphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 24, 18),
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      })
    );
    this.clashSphere.visible = false;
    this.scene.add(this.clashSphere);

    const pConfig = getCharacterById(opts.battleConfig.playerCharId);
    const eConfig = getCharacterById(opts.battleConfig.enemyCharId);

    this.player = this.createFighter(
      pConfig,
      true,
      new THREE.Vector3(0, 6, 16),
      Math.PI,
      opts.battleConfig.playerStartFormIndex ?? 0
    );
    this.enemy = this.createFighter(
      eConfig,
      false,
      new THREE.Vector3(0, 6, -16),
      0,
      opts.battleConfig.enemyStartFormIndex ?? 0
    );

    if (opts.battleConfig.carryHpRatio !== undefined) {
      this.player.hp = Math.max(
        1000,
        Math.round(this.player.maxHp * opts.battleConfig.carryHpRatio)
      );
    }

    this.scene.add(this.player.model.root);
    this.scene.add(this.enemy.model.root);

    this.freeYaw = Math.PI;
    this.camPos.set(4, 9.5, 25);
    this.camTarget.copy(this.enemy.pos);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camTarget);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    const modeLabel =
      opts.battleConfig.mode === 'explore'
        ? `${getStageById(this.stageId).name.toUpperCase()}`
        : opts.battleConfig.mode === 'training'
        ? 'TRAINING CHAMBER'
        : opts.battleConfig.mode === 'boss_rush'
        ? `BOSS RUSH · WAVE ${opts.battleConfig.gauntletWave ?? 1}`
        : opts.battleConfig.mode === 'survival'
        ? `SURVIVAL · WAVE ${opts.battleConfig.gauntletWave ?? 1}`
        : 'READY...';

    const modeSub =
      opts.battleConfig.mode === 'explore'
        ? `Free Arena Exploration · Guardian: ${eConfig.name}`
        : `${pConfig.name} vs ${eConfig.name}`;

    this.pushAnnouncement(modeLabel, modeSub, '#F59E0B', 1.5);

    this.bindEvents();
    this.emitHud();
    this.clock.start();
    this.tick();
  }

  private createFighter(
    config: CharacterConfig,
    isPlayer: boolean,
    startPos: THREE.Vector3,
    yaw: number,
    startFormIdx: number
  ): FighterRuntime {
    const safeFormIdx = Math.min(Math.max(0, startFormIdx), config.forms.length - 1);
    const prog = isPlayer ? getCharacterProg(this.saveData, config.id) : null;

    let customAuraHex: string | undefined;
    let customCostumeId: string | undefined;
    let kiCostMult = 1.0;
    let lowHpSurge = false;

    if (isPlayer && prog) {
      if (prog.equippedAuraId) {
        const auraItem = SHOP_ITEMS.find((i) => i.id === prog.equippedAuraId);
        customAuraHex = auraItem?.colorHex;
      }
      customCostumeId = prog.equippedCostumeId;
      if (prog.equippedAbilityId === 'ability_ki_mastery') kiCostMult = 0.85;
      if (prog.equippedAbilityId === 'ability_zenkai_surge') lowHpSurge = true;
    }

    const level = isPlayer
      ? prog?.level ?? 1
      : this.battleConfig.enemyLevel ?? Math.max(1, (prog?.level ?? 1) + 1);

    const hpMult = isPlayer ? 1 : this.battleConfig.enemyHpMult ?? 1;
    const maxHp = Math.round(
      (config.maxHp + (prog ? prog.bonusHp * 1600 : 0) + (level - 1) * 550) * hpMult
    );

    const attackScale =
      (config.baseAttack / 100) *
      (1 + (level - 1) * 0.015 + (prog ? prog.bonusAttack * 0.04 : 0));
    const defenseScale =
      (config.baseDefense / 100) *
      (1 + (level - 1) * 0.012 + (prog ? prog.bonusDefense * 0.04 : 0));
    const speedScale = 1 + (prog ? prog.bonusSpeed * 0.035 : 0);

    const model = new FighterModel(config, safeFormIdx, customAuraHex, customCostumeId);
    const groundY = getTerrainHeight(this.stageId, startPos.x, startPos.z);
    startPos.y = Math.max(startPos.y, groundY + 0.5);
    model.root.position.copy(startPos);
    model.root.rotation.y = yaw;

    return {
      isPlayer,
      config,
      level,
      attackScale,
      defenseScale,
      speedScale,
      kiCostMult,
      lowHpSurge,
      formIndex: safeFormIdx,
      form: config.forms[safeFormIdx],
      model,
      pos: startPos.clone(),
      vel: new THREE.Vector3(),
      yaw,
      hp: maxHp,
      maxHp,
      ki: 240 + (prog ? prog.bonusKi * 18 : 0),
      maxKi: 500,
      stamina: 100,
      maxStamina: 100,
      sparkingGauge: 0,
      isSparking: false,
      sparkingTimer: 0,
      zenkaiGauge: 65,
      isZenkai: false,
      zenkaiTimer: 0,
      paralyzedTimer: 0,
      pose: 'idle',
      poseTimer: 0,
      comboStep: 0,
      comboResetTimer: 0,
      comboHitsLanded: 0,
      hitstunTimer: 0,
      invulnTimer: 0,
      attackCooldown: 0,
      blastCooldown: 0,
      vanishCooldown: 0,
      dodgeCooldown: 0,
      grabCooldown: 0,
      healCharges: 2,
      guardStartTime: 0,
      isGuarding: false,
      isCharging: false,
      isDragonDashing: false,
      auraBoost: 1,
      aiThinkTimer: 0.35,
      aiStrafeDir: 1,
    };
  }

  private lastTouchX = 0;
  private lastTouchY = 0;

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    const dom = this.renderer.domElement;
    dom.style.touchAction = 'none';
    dom.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    dom.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', this.handleTouchMove, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenu);
  }

  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextMenu = (e: MouseEvent) => e.preventDefault();

  private handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length > 0) {
      this.lastTouchX = e.touches[0].clientX;
      this.lastTouchY = e.touches[0].clientY;
    }
  };

  private handleTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 0) return;
    const tx = e.touches[0].clientX;
    const ty = e.touches[0].clientY;
    const dx = tx - this.lastTouchX;
    const dy = ty - this.lastTouchY;
    this.lastTouchX = tx;
    this.lastTouchY = ty;
    if (this.cameraMode === 'freefly') {
      e.preventDefault();
      const sens = this.saveData.options.controls.mobileSensitivity;
      this.freeYaw -= dx * 0.0055 * sens;
      this.freePitch = THREE.MathUtils.clamp(
        this.freePitch + dy * 0.004 * sens,
        -0.75,
        0.75
      );
    }
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.phase !== 'fighting') return;
    if (e.button === 0) {
      if (this.battleConfig.mode !== 'explore') {
        if (this.clashActive) this.mashClash(true);
        else this.triggerRushAttack();
      }
      this.isDraggingPointer = true;
    } else if (e.button === 2 && this.battleConfig.mode !== 'explore') {
      this.triggerVanish(this.player, this.enemy);
    }
  };

  private handleMouseUp = () => {
    this.isDraggingPointer = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isDraggingPointer || this.cameraMode !== 'freefly') return;
    const sens = this.saveData.options.controls.cameraSensitivity;
    this.freeYaw -= e.movementX * 0.0045 * sens;
    this.freePitch = THREE.MathUtils.clamp(
      this.freePitch + e.movementY * 0.0035 * sens,
      -0.75,
      0.75
    );
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (code === 'Escape') {
      this.togglePause();
      return;
    }
    if (this.phase !== 'fighting') return;

    const b = this.saveData.options.controls.bindings;

    if (!wasDown) {
      if (this.vanishBarrage && !this.vanishBarrage.attackerIsPlayer) {
        if (code === b.guard || code === 'KeyF') {
          this.actionDefendVanish('guard');
          return;
        }
        if (code === b.vanish) {
          this.actionDefendVanish('vanish');
          return;
        }
        if (code === b.dodge) {
          this.actionDefendVanish('dodge');
          return;
        }
      }

      if (this.clashActive && (code === 'Space' || code === b.rush)) {
        this.mashClash(true);
        return;
      }

      if (code === b.rush) this.triggerRushAttack();
      else if (code === b.heavy) this.triggerHeavyAttack();
      else if (code === b.kiBlast) this.triggerKiBlast(this.player, this.enemy);
      else if (code === b.vanish) this.triggerVanish(this.player, this.enemy);
      else if (code === b.dodge) this.triggerDodge(this.player);
      else if (code === b.grab) this.triggerGrab(this.player, this.enemy);
      else if (code === b.heal) this.triggerHeal(this.player);
      else if (code === b.transform) this.triggerTransform(this.player);
      else if (code === b.super1) this.triggerSuperBeam(this.player, this.enemy, false);
      else if (code === b.ultimate) this.triggerSuperBeam(this.player, this.enemy, true);
      else if (code === 'KeyH') this.actionTeleportRush();
      else if (code === 'KeyZ') this.actionZenkai();
      else if (code === 'KeyQ' || code === 'Tab') {
        e.preventDefault();
        this.toggleCameraMode();
      } else if (code === b.guard || code === 'KeyF') {
        this.player.guardStartTime = this.elapsedTime;
      } else if (code === 'ShiftLeft' || code === 'ShiftRight') {
        soundEngine.playDash();
        this.spawnShockwave(this.player.pos, this.player.form.auraColor, 5.5, 0.32);
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  // Public Controls
  public togglePause() {
    if (this.phase === 'fighting') {
      this.phase = 'paused';
      this.emitHud();
    } else if (this.phase === 'paused') {
      this.phase = 'fighting';
      this.clock.getDelta();
      this.emitHud();
    }
  }

  public toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'lockon' ? 'freefly' : 'lockon';
    if (this.cameraMode === 'freefly') {
      this.freeYaw = this.player.yaw;
      this.freePitch = 0.08;
    }
    this.pushAnnouncement(
      this.cameraMode === 'lockon' ? 'LOCK-ON CAM' : 'FREE FLIGHT CAM',
      this.cameraMode === 'lockon' ? 'Combat tracking active' : 'Open-sky flight active',
      '#38BDF8',
      1.2
    );
    this.emitHud();
  }

  public setTrainingConfig(next: {
    unlimitedKi?: boolean;
    infiniteHp?: boolean;
    cpuMode?: 'idle' | 'guard' | 'spar';
  }) {
    if (next.unlimitedKi !== undefined) this.trainingUnlimitedKi = next.unlimitedKi;
    if (next.infiniteHp !== undefined) this.trainingInfiniteHp = next.infiniteHp;
    if (next.cpuMode !== undefined) this.trainingCpuMode = next.cpuMode;
    this.emitHud();
  }

  public resetTrainingPositions() {
    this.player.pos.set(0, 6, 14);
    this.player.vel.set(0, 0, 0);
    this.player.hp = this.player.maxHp;
    this.player.ki = this.player.maxKi;
    this.player.stamina = 100;
    this.enemy.pos.set(0, 6, -14);
    this.enemy.vel.set(0, 0, 0);
    this.enemy.hp = this.enemy.maxHp;
    this.enemy.ki = this.enemy.maxKi;
    this.pushAnnouncement('POSITIONS RESET', 'Training Chamber Ready', '#38BDF8', 1.0);
    this.emitHud();
  }

  public setVirtualMove(x: number, y: number) {
    this.virtualMoveX = x;
    this.virtualMoveY = y;
  }

  public setVirtualKey(code: string, pressed: boolean) {
    if (pressed) this.keys.add(code);
    else this.keys.delete(code);
  }

  public actionRush() {
    if (this.phase !== 'fighting') return;
    if (this.clashActive) this.mashClash(true);
    else this.triggerRushAttack();
  }
  public actionHeavy() {
    if (this.phase === 'fighting') this.triggerHeavyAttack();
  }
  public actionKiBlast() {
    if (this.phase === 'fighting') this.triggerKiBlast(this.player, this.enemy);
  }
  public actionDodge() {
    if (this.phase === 'fighting') this.triggerDodge(this.player);
  }
  public actionGrab() {
    if (this.phase === 'fighting') this.triggerGrab(this.player, this.enemy);
  }
  public actionHeal() {
    if (this.phase === 'fighting') this.triggerHeal(this.player);
  }
  public actionSuper(ultimate = false) {
    if (this.phase === 'fighting') this.triggerSuperBeam(this.player, this.enemy, ultimate);
  }
  public actionVanish() {
    if (this.phase === 'fighting') this.triggerVanish(this.player, this.enemy);
  }
  public actionTransform(targetFormIndex?: number) {
    if (this.phase === 'fighting') this.triggerTransform(this.player, targetFormIndex);
  }
  public actionTeleportRush() {
    if (this.phase !== 'fighting') return;
    const f = this.player;
    if (f.paralyzedTimer > 0 || f.hitstunTimer > 0 || f.pendingBeam) return;
    const freeCost =
      this.battleConfig.mode === 'explore' ||
      (this.battleConfig.mode === 'training' && this.trainingUnlimitedKi);
    if (!freeCost && (f.ki < 30 || f.stamina < 15)) {
      this.pushAnnouncement('NEED KI / STAMINA', '30 Ki & 15 Stamina for Teleport Rush', '#F87171', 1.0);
      return;
    }
    if (!freeCost) {
      f.ki -= 30;
      f.stamina -= 15;
    }
    this.triggerVanish(f, this.enemy, true);
    this.teleportRushQueue = {
      targetIsEnemy: true,
      hitsLeft: 3,
      timer: 0.04,
    };
    this.pushAnnouncement('TELEPORT RUSH!', 'Instant Strike Combination', '#38BDF8', 1.1);
  }
  public actionZenkai() {
    if (this.phase !== 'fighting') return;
    const f = this.player;
    if (f.paralyzedTimer > 0 || f.pendingBeam) return;
    const freeCost =
      this.battleConfig.mode === 'explore' ||
      (this.battleConfig.mode === 'training' && this.trainingUnlimitedKi);
    if (!freeCost && f.zenkaiGauge < 25) {
      this.pushAnnouncement('ZENKAI CHARGING', 'Need 25% Zenkai Gauge (Hit or take damage)', '#F59E0B', 1.1);
      return;
    }
    if (!freeCost) f.zenkaiGauge = Math.max(0, f.zenkaiGauge - 25);
    f.isZenkai = true;
    f.zenkaiTimer = 14;
    f.auraBoost = 2.6;
    f.hitstunTimer = 0;
    f.ki = Math.min(f.maxKi, f.ki + 120);
    soundEngine.playZenkaiBurst();
    this.screenShake = Math.max(this.screenShake, 0.72);
    this.spawnShockwave(f.pos, '#FACC15', 15, 0.55);
    this.spawnShockwave(f.pos, '#EF4444', 10, 0.4);
    this.spawnSparks(f.pos, '#FACC15', 22);
    this.startVanishBarrage(f, this.enemy);
    this.emitHud();
  }
  public actionDefendVanish(action: 'guard' | 'vanish' | 'dodge') {
    if (this.phase !== 'fighting' || !this.vanishBarrage || this.vanishBarrage.attackerIsPlayer) {
      return;
    }
    if (action === this.vanishBarrage.requiredAction) {
      this.vanishBarrage = null;
      this.player.paralyzedTimer = 0;
      this.player.invulnTimer = 0.75;
      soundEngine.playGuardDeflect();
      soundEngine.playVanish();
      this.spawnShockwave(this.player.pos, '#38BDF8', 10, 0.4);
      this.applyMeleeHit(this.player, this.enemy, 1800, 34, true);
      this.pushAnnouncement('ZENKAI PARRY!', 'Paralysis Broken — Counter Strike!', '#22C55E', 1.4);
      this.emitHud();
    } else {
      this.vanishBarrage.timer = Math.min(this.vanishBarrage.timer, 0.08);
      this.pushAnnouncement('WRONG COUNTER!', `Press ${this.vanishBarrage.keyLabel}!`, '#EF4444', 0.8);
    }
  }

  private triggerRushAttack() {
    const f = this.player;
    if (f.hitstunTimer > 0 || f.attackCooldown > 0 || f.pendingBeam) return;

    const target = this.enemy;
    const dist = f.pos.distanceTo(target.pos);

    if (dist > 3.6 && dist < 17) {
      _v1.subVectors(target.pos, f.pos).normalize();
      f.vel.copy(_v1).multiplyScalar(48 * f.form.speedMult * f.speedScale);
      f.yaw = Math.atan2(_v1.x, _v1.z);
    }

    const step = (f.comboStep % 5) + 1;
    f.comboStep = step;
    f.comboResetTimer = 1.05;
    f.attackCooldown = f.isSparking ? 0.14 : 0.2;
    f.pose = step === 5 ? 'heavy' : (`attack${step}` as FighterPose);
    f.poseTimer = 0.24;

    if (dist <= 5.4) {
      const isFinisher = step === 5;
      const baseDmg = isFinisher ? 1850 : 800 + step * 120;
      this.applyMeleeHit(f, target, baseDmg, isFinisher ? 34 : 7);
    } else {
      soundEngine.playDash();
    }
  }

  private triggerHeavyAttack() {
    const f = this.player;
    if (f.hitstunTimer > 0 || f.attackCooldown > 0 || f.pendingBeam) return;
    const target = this.enemy;
    const dist = f.pos.distanceTo(target.pos);
    if (dist > 3.8 && dist < 14) {
      _v1.subVectors(target.pos, f.pos).normalize();
      f.vel.copy(_v1).multiplyScalar(42);
    }

    f.pose = 'heavy';
    f.poseTimer = 0.34;
    f.attackCooldown = 0.42;

    if (dist <= 5.6) {
      this.applyMeleeHit(f, target, 2550, 44);
    } else {
      soundEngine.playDash();
    }
  }

  private triggerDodge(actor: FighterRuntime) {
    if (actor.hitstunTimer > 0 || actor.dodgeCooldown > 0 || actor.stamina < 18) return;
    actor.stamina -= 18;
    actor.dodgeCooldown = 0.55;
    actor.invulnTimer = 0.35;
    actor.pose = 'dodge';
    actor.poseTimer = 0.26;
    soundEngine.playDodge();

    _v1.set(Math.cos(actor.yaw), 0, -Math.sin(actor.yaw)).normalize();
    const dirSign = Math.random() < 0.5 ? 1 : -1;
    actor.vel.copy(_v1).multiplyScalar(36 * dirSign);
    this.spawnShockwave(actor.pos, '#E2E8F0', 3.4, 0.22);
  }

  private triggerGrab(attacker: FighterRuntime, defender: FighterRuntime) {
    if (attacker.hitstunTimer > 0 || attacker.grabCooldown > 0 || attacker.pendingBeam) return;
    attacker.grabCooldown = 1.2;
    attacker.pose = 'grab';
    attacker.poseTimer = 0.35;
    soundEngine.playGrab();

    const dist = attacker.pos.distanceTo(defender.pos);
    if (dist <= 4.8) {
      // Grab breaks guard!
      defender.isGuarding = false;
      this.applyMeleeHit(attacker, defender, 2100, 38, true);
      if (attacker.isPlayer) {
        this.pushAnnouncement('GUARD BREAK THROW!', 'Direct Impact', '#F59E0B', 0.9);
      }
    }
  }

  private triggerHeal(actor: FighterRuntime) {
    if (actor.healCharges <= 0 || actor.hp >= actor.maxHp) return;
    actor.healCharges -= 1;
    const healAmt = Math.round(actor.maxHp * 0.25);
    actor.hp = Math.min(actor.maxHp, actor.hp + healAmt);
    soundEngine.playHeal();
    this.spawnShockwave(actor.pos, '#22C55E', 7.5, 0.4);
    if (actor.isPlayer) {
      this.pushAnnouncement('SENZU CAPSULE', `+${healAmt.toLocaleString()} Vitality Restored`, '#22C55E', 1.2);
    }
    this.emitHud();
  }

  private applyMeleeHit(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    rawDamage: number,
    knockbackSpeed: number,
    ignoreGuard = false
  ) {
    if (defender.invulnTimer > 0) return;

    if (defender.isGuarding && !ignoreGuard) {
      const guardWindow = this.elapsedTime - defender.guardStartTime;
      if (guardWindow < 0.24) {
        soundEngine.playGuardDeflect();
        this.spawnShockwave(defender.pos, '#38BDF8', 4.5, 0.25);
        attacker.attackCooldown = 0.45;
        if (defender.isPlayer) {
          this.pushAnnouncement('SONIC DEFLECT!', 'Perfect Guard Counter', '#38BDF8', 1.0);
        }
        return;
      }
      rawDamage *= 0.25;
      knockbackSpeed *= 0.3;
      soundEngine.playGuardDeflect();
    } else {
      soundEngine.playHit(knockbackSpeed > 20);
      defender.pose = 'hit';
      defender.poseTimer = 0.28;
      defender.hitstunTimer = knockbackSpeed > 20 ? 0.48 : 0.26;
      attacker.comboHitsLanded += 1;
      if (attacker.isPlayer && attacker.comboHitsLanded > this.maxComboAchieved) {
        this.maxComboAchieved = attacker.comboHitsLanded;
      }
    }

    const isCrit = Math.random() < 0.14;
    const lowHpMult =
      attacker.lowHpSurge && attacker.hp < attacker.maxHp * 0.35 ? 1.15 : 1.0;
    const mult =
      attacker.form.powerMult *
      attacker.attackScale *
      lowHpMult *
      (attacker.isSparking ? 1.25 : 1.0) *
      (attacker.isZenkai ? 1.32 : 1.0) *
      (isCrit ? 1.4 : 1.0);
    const dmg = Math.round((rawDamage * mult) / (defender.form.defenseMult * defender.defenseScale));
    this.dealDamage(attacker, defender, dmg, isCrit);

    _v1.subVectors(defender.pos, attacker.pos).normalize();
    defender.vel.copy(_v1).multiplyScalar(knockbackSpeed);
    if (knockbackSpeed > 20) {
      defender.vel.y += 8;
      this.screenShake = Math.max(this.screenShake, 0.5);
      this.hitstopTimer = 0.055;
      this.spawnShockwave(defender.pos, attacker.form.auraColor, 6.2, 0.35);
      this.damageDestructiblesNear(defender.pos, 6.5, attacker.form.auraColor);
    } else {
      this.screenShake = Math.max(this.screenShake, 0.16);
    }

    this.spawnSparks(defender.pos, attacker.form.auraColor, knockbackSpeed > 20 ? 14 : 6);
  }

  private damageDestructiblesNear(pos: THREE.Vector3, radius: number, sparkColor: string) {
    for (const prop of this.builtStage.destructibles) {
      if (!prop.destroyed && prop.pos.distanceTo(pos) <= radius + prop.radius) {
        prop.destroyed = true;
        prop.mesh.visible = false;
        this.spawnSparks(prop.pos, sparkColor, 10);
      }
    }
  }

  private triggerKiBlast(attacker: FighterRuntime, target: FighterRuntime) {
    if (attacker.hitstunTimer > 0 || attacker.blastCooldown > 0 || attacker.pendingBeam) return;
    const cost = Math.round(14 * attacker.kiCostMult);
    if (attacker.ki < cost) return;

    attacker.ki -= cost;
    attacker.blastCooldown = 0.18;
    attacker.pose = attacker.comboStep % 2 === 0 ? 'attack1' : 'attack2';
    attacker.comboStep += 1;
    attacker.poseTimer = 0.16;

    soundEngine.playKiBlast();

    const origin = new THREE.Vector3();
    attacker.model.muzzleAnchor.getWorldPosition(origin);
    const dir = new THREE.Vector3()
      .subVectors(target.pos, origin)
      .add(new THREE.Vector3(0, 1.0, 0))
      .normalize();

    const mesh = new THREE.Mesh(
      this.sphereGeo,
      new THREE.MeshBasicMaterial({ color: attacker.form.beamColor })
    );
    mesh.scale.setScalar(0.36);
    mesh.position.copy(origin);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      ownerIsPlayer: attacker.isPlayer,
      pos: origin,
      vel: dir.multiplyScalar(68),
      damage: Math.round(520 * attacker.form.powerMult * attacker.attackScale),
      color: attacker.form.beamColor,
      life: 2.0,
    });
  }

  private triggerVanish(actor: FighterRuntime, target: FighterRuntime, skipCost = false) {
    if (!skipCost && (actor.vanishCooldown > 0 || actor.ki < 35 || actor.stamina < 22)) return;

    if (!skipCost) {
      actor.ki -= 35;
      actor.stamina -= 22;
      actor.vanishCooldown = 0.8;
    }
    actor.hitstunTimer = 0;
    actor.invulnTimer = 0.45;
    soundEngine.playVanish();

    this.spawnShockwave(actor.pos, '#E2E8F0', 4.2, 0.25);

    _v1.set(Math.sin(target.yaw), 0, Math.cos(target.yaw)).normalize();
    actor.pos.copy(target.pos).addScaledVector(_v1, -3.4);
    const groundY = getTerrainHeight(this.stageId, actor.pos.x, actor.pos.z);
    actor.pos.y = Math.max(actor.pos.y, groundY + 0.5);

    _v2.subVectors(target.pos, actor.pos);
    actor.yaw = Math.atan2(_v2.x, _v2.z);
    actor.vel.set(0, 0, 0);

    this.spawnShockwave(actor.pos, actor.form.auraColor, 4.6, 0.28);
    if (actor.isPlayer && !skipCost) {
      this.pushAnnouncement('Z-VANISH!', 'Instant Transmission Counter', '#E2E8F0', 0.85);
    }
  }

  private triggerTransform(actor: FighterRuntime, specificIndex?: number) {
    const nextIdx = specificIndex !== undefined ? specificIndex : actor.formIndex + 1;
    if (nextIdx <= actor.formIndex || nextIdx >= actor.config.forms.length) return;

    const targetForm = actor.config.forms[nextIdx];
    const reqKi = Math.round(targetForm.kiCost * actor.kiCostMult);
    if (actor.ki < reqKi) {
      if (actor.isPlayer) {
        this.pushAnnouncement(
          'NEED MORE KI',
          `Hold E to charge (${reqKi} Ki required for ${targetForm.shortName})`,
          '#F87171',
          1.2
        );
      }
      return;
    }

    actor.ki -= reqKi;
    actor.formIndex = nextIdx;
    actor.form = targetForm;
    actor.model.applyForm(targetForm);
    actor.invulnTimer = 0.9;
    actor.hitstunTimer = 0;
    actor.auraBoost = 2.2;
    actor.pose = 'charge';
    actor.poseTimer = 0.75;
    actor.hp = Math.min(actor.maxHp, actor.hp + Math.round(actor.maxHp * 0.08));

    if (actor.isPlayer) this.transformationsUsed += 1;

    soundEngine.playTransform();
    this.screenShake = Math.max(this.screenShake, 0.65);
    this.spawnShockwave(actor.pos, targetForm.auraColor, 14, 0.55);
    this.spawnShockwave(actor.pos, targetForm.auraSecondary, 9.5, 0.42);
    this.spawnSparks(actor.pos, targetForm.auraColor, 20);

    this.pushAnnouncement(
      targetForm.name.toUpperCase(),
      `${actor.config.name} Ascended!`,
      targetForm.auraColor,
      1.9
    );
    this.emitHud();
  }

  private createChargeGroup(actor: FighterRuntime, spec: SpecialMoveSpec): THREE.Group {
    const grp = new THREE.Group();
    const color = spec.isHakai ? '#A855F7' : actor.form.beamColor;
    const coreColor = spec.isHakai ? '#1E1B4B' : actor.form.beamCoreColor;

    if (spec.archetype === 'disc_or_blade') {
      if (spec.isDisc) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95, 0.95, 0.07, 24),
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
          })
        );
        const rim = new THREE.Mesh(
          this.ringGeo,
          new THREE.MeshBasicMaterial({
            color: coreColor,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
          })
        );
        rim.rotation.x = Math.PI / 2;
        rim.scale.setScalar(1.0);
        grp.add(disc, rim);
      } else {
        const blade = new THREE.Mesh(
          new THREE.ConeGeometry(0.22, 2.2, 6),
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
          })
        );
        blade.position.y = 0.9;
        grp.add(blade);
      }
    } else {
      const core = new THREE.Mesh(
        this.sphereGeo,
        new THREE.MeshBasicMaterial({ color: coreColor })
      );
      core.scale.setScalar(0.55);
      const outer = new THREE.Mesh(
        this.sphereGeo,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      outer.scale.setScalar(0.92);
      const ring = new THREE.Mesh(
        this.ringGeo,
        new THREE.MeshBasicMaterial({
          color: coreColor,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      ring.scale.setScalar(1.15);
      grp.add(core, outer, ring);
    }

    grp.scale.setScalar(0.15);
    this.scene.add(grp);
    return grp;
  }

  private getChargeAnchorWorldPos(actor: FighterRuntime, spec: SpecialMoveSpec, out: THREE.Vector3) {
    if (spec.chargeAnchor === 'overhead') {
      actor.model.overheadAnchor.getWorldPosition(out);
    } else if (spec.chargeAnchor === 'hand') {
      actor.model.rightHandAnchor.getWorldPosition(out);
    } else if (spec.chargeAnchor === 'hip') {
      actor.model.hipAnchor.getWorldPosition(out);
    } else if (spec.chargeAnchor === 'body') {
      out.copy(actor.pos).add(_v4.set(0, 1.1, 0));
    } else {
      actor.model.muzzleAnchor.getWorldPosition(out);
    }
  }

  private disposeObjectGroup(group: THREE.Object3D) {
    this.scene.remove(group);
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (obj.geometry !== this.ringGeo && obj.geometry !== this.sphereGeo && obj.geometry !== this.sparkGeo) {
          obj.geometry.dispose();
        }
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else (obj.material as THREE.Material).dispose();
      }
    });
  }

  private triggerSuperBeam(actor: FighterRuntime, target: FighterRuntime, ultimate: boolean) {
    if (actor.hitstunTimer > 0 || actor.paralyzedTimer > 0 || actor.pendingBeam) return;

    const baseCost = ultimate ? (actor.isSparking ? 0 : 250) : 150;
    const cost = Math.round(baseCost * attackerKiMult(actor));
    if (actor.ki < cost) {
      if (actor.isPlayer) {
        this.pushAnnouncement(
          'INSUFFICIENT KI',
          `Need ${cost} Ki for ${ultimate ? actor.form.ultimateName : actor.form.superName}`,
          '#F87171',
          1.1
        );
      }
      return;
    }

    actor.ki -= cost;
    if (ultimate && actor.isSparking) {
      actor.isSparking = false;
      actor.sparkingGauge = 0;
    }

    const moveName = ultimate ? actor.form.ultimateName : actor.form.superName;
    const spec = classifySpecialMove(moveName, actor.config.id, ultimate);
    const chargeDur =
      spec.archetype === 'spirit_bomb'
        ? ultimate
          ? 1.05
          : 0.72
        : spec.archetype === 'rush_barrage'
        ? ultimate
          ? 0.42
          : 0.28
        : ultimate
        ? 0.68
        : 0.42;

    actor.pose = spec.chargePose;
    actor.poseTimer = chargeDur + 0.12;
    const chargeGroup =
      spec.archetype === 'rush_barrage' ? undefined : this.createChargeGroup(actor, spec);

    actor.pendingBeam = {
      timer: chargeDur,
      maxTimer: chargeDur,
      ultimate,
      name: moveName,
      spec,
      chargeGroup,
    };
    actor.vel.multiplyScalar(0.15);
    actor.auraBoost = 2.35;

    _v1.subVectors(target.pos, actor.pos);
    actor.yaw = Math.atan2(_v1.x, _v1.z);
    const burstColor = spec.isHakai ? '#A855F7' : actor.form.beamColor;
    this.spawnShockwave(actor.pos, burstColor, ultimate ? 11 : 6.5, 0.45);
    this.pushAnnouncement(moveName.toUpperCase(), actor.config.name, burstColor, 1.6);

    // Real Beam Struggle Counter-Reaction when player unleashes a Beam Clash-eligible attack!
    if (
      actor.isPlayer &&
      spec.isBeamClashEligible &&
      this.battleConfig.mode !== 'explore' &&
      !(this.battleConfig.mode === 'training' && this.trainingCpuMode !== 'spar') &&
      !target.pendingBeam &&
      target.hitstunTimer <= 0 &&
      target.paralyzedTimer <= 0 &&
      target.ki >= 90 &&
      Math.random() < (ultimate ? 0.48 : 0.28)
    ) {
      const counterUlt = target.ki >= 240 && ultimate;
      target.ki = Math.max(0, target.ki - (counterUlt ? 180 : 90));
      let enemyMove = counterUlt ? target.form.ultimateName : target.form.superName;
      let enemySpec = classifySpecialMove(enemyMove, target.config.id, counterUlt);
      if (!enemySpec.isBeamClashEligible) {
        enemyMove = target.form.superName;
        enemySpec = classifySpecialMove(enemyMove, target.config.id, false);
        if (!enemySpec.isBeamClashEligible) {
          enemySpec = {
            ...enemySpec,
            archetype: 'beam_galick',
            chargePose: 'galick_charge',
            firePose: 'beam_fire',
            chargeAnchor: 'hip',
            isBeamClashEligible: true,
          };
        }
      }
      const enemyDur = Math.max(0.32, chargeDur - 0.04);
      target.pose = enemySpec.chargePose;
      target.poseTimer = enemyDur + 0.1;
      target.pendingBeam = {
        timer: enemyDur,
        maxTimer: enemyDur,
        ultimate: counterUlt,
        name: enemyMove,
        spec: enemySpec,
        chargeGroup: this.createChargeGroup(target, enemySpec),
      };
      target.vel.multiplyScalar(0.15);
      target.auraBoost = 2.2;
      _v2.subVectors(actor.pos, target.pos);
      target.yaw = Math.atan2(_v2.x, _v2.z);
    }
  }

  private buildBeamEntity(
    actor: FighterRuntime,
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    ultimate: boolean,
    name: string,
    spec: SpecialMoveSpec
  ): ActiveBeam {
    const isSpiral = spec.archetype === 'spiral_beam';
    const radius = isSpiral ? (ultimate ? 0.65 : 0.42) : ultimate ? 1.9 : 1.08;
    const beamGroup = new THREE.Group();
    beamGroup.position.copy(origin);

    const outerGeo = new THREE.CylinderGeometry(radius, radius * 1.18, 1, 18, 1, true);
    outerGeo.translate(0, 0.5, 0);
    outerGeo.rotateX(Math.PI / 2);
    const outerMesh = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({
        color: actor.form.beamColor,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );

    const coreGeo = new THREE.CylinderGeometry(radius * 0.48, radius * 0.54, 1, 14);
    coreGeo.translate(0, 0.5, 0);
    coreGeo.rotateX(Math.PI / 2);
    const coreMesh = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: actor.form.beamCoreColor })
    );

    const tipSphere = new THREE.Mesh(
      this.sphereGeo,
      new THREE.MeshBasicMaterial({
        color: actor.form.beamCoreColor,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
      })
    );
    tipSphere.scale.setScalar(radius * 1.65);

    const ringGroup = new THREE.Group();
    if (isSpiral) {
      // Special Beam Cannon / Death Beam corkscrew helix around the beam!
      const pts: THREE.Vector3[] = [];
      const turns = 12;
      for (let s = 0; s <= 48; s++) {
        const t = s / 48;
        const ang = t * Math.PI * 2 * turns;
        const r = radius * 1.9;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, Math.sin(ang) * r, t * 48));
      }
      const helixGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, radius * 0.24, 6, false);
      const helixMesh = new THREE.Mesh(
        helixGeo,
        new THREE.MeshBasicMaterial({
          color: actor.form.beamCoreColor,
          transparent: true,
          opacity: 0.92,
          blending: THREE.AdditiveBlending,
        })
      );
      ringGroup.add(helixMesh);
    } else {
      const ringCount = ultimate ? 5 : 3;
      for (let i = 0; i < ringCount; i++) {
        const rMesh = new THREE.Mesh(
          this.ringGeo,
          new THREE.MeshBasicMaterial({
            color: actor.form.beamCoreColor,
            transparent: true,
            opacity: 0.75,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        rMesh.scale.setScalar(radius * (1.25 + i * 0.14));
        rMesh.position.z = 2 + i * 5.5;
        ringGroup.add(rMesh);
      }
    }

    const light = new THREE.PointLight(actor.form.beamColor, ultimate ? 4.5 : 2.8, 36);
    light.position.set(0, 0, 4);

    beamGroup.add(outerMesh, coreMesh, tipSphere, ringGroup, light);
    beamGroup.lookAt(_v1.copy(origin).add(dir));
    this.scene.add(beamGroup);

    const baseDmg = ultimate ? 12800 : 6600;
    const ticks = ultimate ? 5 : 3;
    return {
      group: beamGroup,
      coreMesh,
      outerMesh,
      tipSphere,
      ringGroup,
      light,
      ownerIsPlayer: actor.isPlayer,
      origin,
      dir,
      length: 5,
      maxLength: 145,
      damage: Math.round(baseDmg * actor.form.powerMult * actor.attackScale),
      life: ultimate ? 1.45 : 0.98,
      maxLife: ultimate ? 1.45 : 0.98,
      ticksLeft: ticks,
      tickTimer: 0,
      isSpiral,
      spiralSpeed: spec.speed,
      name,
      color: actor.form.beamColor,
    };
  }

  private fireSpecialAttack(
    actor: FighterRuntime,
    target: FighterRuntime,
    ultimate: boolean,
    name: string,
    spec: SpecialMoveSpec
  ) {
    const color = spec.isHakai ? '#A855F7' : actor.form.beamColor;
    const coreColor = spec.isHakai ? '#0F172A' : actor.form.beamCoreColor;

    // 1. Beams (Kamehameha, Final Flash, Masenko, Galick Gun, Special Beam Cannon / Death Beam)
    if (spec.isBeamClashEligible) {
      actor.pose = spec.firePose;
      actor.poseTimer = ultimate ? 1.15 : 0.8;
      soundEngine.playBeamFire(ultimate);
      this.screenShake = Math.max(this.screenShake, ultimate ? 0.9 : 0.48);

      const origin = new THREE.Vector3();
      if (spec.archetype === 'spiral_beam') actor.model.rightHandAnchor.getWorldPosition(origin);
      else actor.model.muzzleAnchor.getWorldPosition(origin);

      const dir = new THREE.Vector3()
        .subVectors(target.pos, origin)
        .add(new THREE.Vector3(0, 1.05, 0))
        .normalize();

      const newBeam = this.buildBeamEntity(actor, origin, dir, ultimate, name, spec);
      this.beams.push(newBeam);

      const opposingBeam = this.beams.find((b) => b.ownerIsPlayer !== actor.isPlayer && b.life > 0.15);
      if (opposingBeam && !this.clashActive) {
        this.startBeamClash(actor, newBeam, opposingBeam);
      }
      return;
    }

    // 2. Rush & Strike Ultimates (Dragon Fist, Time-Skip Molotov, Kaioken Attack, Wolf Fang, etc.)
    if (spec.archetype === 'rush_barrage') {
      soundEngine.playVanish();
      soundEngine.playVoiceShout(ultimate);
      if (spec.isTimeSkip) {
        target.paralyzedTimer = Math.max(target.paralyzedTimer, ultimate ? 1.85 : 1.15);
        soundEngine.playParalyzeZap();
        this.spawnShockwave(target.pos, '#22D3EE', 11, 0.5);
        this.pushAnnouncement('TIME-SKIP!', 'Target Frozen in Time!', '#22D3EE', 1.1);
      }
      const totalHits = ultimate ? 6 : 4;
      this.specialRushQueue = {
        attackerIsPlayer: actor.isPlayer,
        hitsLeft: totalHits,
        totalHits,
        timer: 0.04,
        spec,
        ultimate,
        name,
      };
      return;
    }

    // 3. Expanding Explosion Dome (Final Explosion, Angry Explosion, Majin Spirit Burst, Barrier)
    if (spec.archetype === 'explosion_dome') {
      actor.pose = 'explosion_burst';
      actor.poseTimer = 1.1;
      actor.invulnTimer = 0.85;
      soundEngine.playBeamFire(true);
      this.screenShake = Math.max(this.screenShake, 1.15);

      const grp = new THREE.Group();
      const domeCenter = actor.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
      grp.position.copy(domeCenter);

      const innerDome = new THREE.Mesh(
        this.sphereGeo,
        new THREE.MeshBasicMaterial({
          color: coreColor,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const outerDome = new THREE.Mesh(
        this.sphereGeo,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      outerDome.scale.setScalar(1.25);
      grp.add(innerDome, outerDome);
      this.scene.add(grp);

      const maxRad = ultimate ? 28 : 17;
      this.spawnShockwave(actor.pos, color, maxRad * 0.9, 0.7);
      this.spawnShockwave(actor.pos, coreColor, maxRad * 0.65, 0.55);

      this.specialAttacks.push({
        kind: 'explosion_dome',
        group: grp,
        ownerIsPlayer: actor.isPlayer,
        pos: domeCenter,
        vel: new THREE.Vector3(),
        damage: Math.round((ultimate ? 13600 : 7200) * actor.form.powerMult * actor.attackScale),
        knockback: 56,
        ignoreGuard: true,
        color,
        coreColor,
        life: 0.75,
        maxLife: 0.75,
        radius: 2,
        maxRadius: maxRad,
        homingStrength: 0,
      });
      return;
    }

    // 4. Scatter / Homing Multi-Orb Barrage (Hellzone Grenade, Super Ghost Kamikaze, Death Storm)
    if (spec.archetype === 'scatter_barrage') {
      actor.pose = 'beam_fire';
      actor.poseTimer = 0.75;
      soundEngine.playBeamFire(ultimate);
      this.screenShake = Math.max(this.screenShake, 0.45);

      const orbCount = ultimate ? 10 : 7;
      const dmgPerOrb = Math.round(((ultimate ? 12400 : 6400) / orbCount) * actor.form.powerMult * actor.attackScale * 1.25);
      const center = new THREE.Vector3();
      actor.model.muzzleAnchor.getWorldPosition(center);

      for (let k = 0; k < orbCount; k++) {
        const angle = (k / orbCount) * Math.PI * 2;
        const grp = new THREE.Group();
        const orbMesh = new THREE.Mesh(
          this.sphereGeo,
          new THREE.MeshBasicMaterial({ color })
        );
        const halo = new THREE.Mesh(
          this.sphereGeo,
          new THREE.MeshBasicMaterial({
            color: coreColor,
            transparent: true,
            opacity: 0.65,
            blending: THREE.AdditiveBlending,
          })
        );
        halo.scale.setScalar(1.45);
        grp.add(orbMesh, halo);
        grp.scale.setScalar(0.68);
        const spawnOffset = new THREE.Vector3(
          Math.cos(angle) * 2.8,
          Math.sin(angle) * 2.2 + 0.8,
          (Math.random() - 0.5) * 1.6
        );
        const pos = center.clone().add(spawnOffset);
        grp.position.copy(pos);
        this.scene.add(grp);

        const outVel = spawnOffset.clone().normalize().multiplyScalar(14);
        this.specialAttacks.push({
          kind: 'scatter_orb',
          group: grp,
          ownerIsPlayer: actor.isPlayer,
          pos,
          vel: outVel,
          damage: dmgPerOrb,
          knockback: k === orbCount - 1 ? 38 : 6,
          ignoreGuard: false,
          color,
          coreColor,
          life: 3.0,
          maxLife: 3.0,
          radius: 1.5,
          hoverDelay: 0.24 + k * 0.07,
          homingStrength: 7.5,
        });
      }
      return;
    }

    // 5. Spirit Bomb / Energy Sphere / Spinning Disc / Ki Blade
    actor.pose = spec.firePose;
    actor.poseTimer = ultimate ? 0.95 : 0.68;
    soundEngine.playBeamFire(ultimate);
    this.screenShake = Math.max(this.screenShake, ultimate ? 0.85 : 0.45);

    const origin = new THREE.Vector3();
    this.getChargeAnchorWorldPos(actor, spec, origin);
    const dir = new THREE.Vector3()
      .subVectors(target.pos, origin)
      .add(new THREE.Vector3(0, 1.0, 0))
      .normalize();

    const grp = new THREE.Group();
    grp.position.copy(origin);

    if (spec.archetype === 'disc_or_blade') {
      if (spec.isDisc) {
        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(spec.orbScale, spec.orbScale, 0.14, 28),
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.9,
            blending: THREE.AdditiveBlending,
          })
        );
        const edge = new THREE.Mesh(
          this.ringGeo,
          new THREE.MeshBasicMaterial({
            color: coreColor,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
          })
        );
        edge.rotation.x = Math.PI / 2;
        edge.scale.setScalar(spec.orbScale * 1.05);
        grp.add(disc, edge);
      } else {
        // Crescent Energy Slash / Spirit Sword Arc / Dark Ki Scythe Arc
        const slashGeo = new THREE.TorusGeometry(spec.orbScale * 1.15, 0.22, 8, 24, Math.PI * 1.15);
        const slashMesh = new THREE.Mesh(
          slashGeo,
          new THREE.MeshBasicMaterial({
            color,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            side: THREE.DoubleSide,
          })
        );
        slashMesh.rotation.z = -Math.PI * 0.55;
        const innerSlash = new THREE.Mesh(
          new THREE.TorusGeometry(spec.orbScale * 0.98, 0.1, 6, 20, Math.PI),
          new THREE.MeshBasicMaterial({ color: coreColor })
        );
        innerSlash.rotation.z = -Math.PI * 0.5;
        grp.add(slashMesh, innerSlash);
      }
      grp.lookAt(_v1.copy(origin).add(dir));
      this.scene.add(grp);
      this.specialAttacks.push({
        kind: spec.isDisc ? 'disc' : 'blade',
        group: grp,
        ownerIsPlayer: actor.isPlayer,
        pos: origin,
        vel: dir.multiplyScalar(spec.speed),
        damage: Math.round((ultimate ? 12400 : 6500) * actor.form.powerMult * actor.attackScale),
        knockback: 44,
        ignoreGuard: true,
        color,
        coreColor,
        life: 2.2,
        maxLife: 2.2,
        radius: spec.orbScale + 0.85,
        homingStrength: 3.4,
      });
      return;
    }

    // Spirit Bomb or Energy Sphere (Death Ball / Supernova / Hakai / Big Bang)
    const core = new THREE.Mesh(this.sphereGeo, new THREE.MeshBasicMaterial({ color: coreColor }));
    core.scale.setScalar(spec.orbScale * 0.62);
    const shell = new THREE.Mesh(
      this.sphereGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shell.scale.setScalar(spec.orbScale);
    const orbitRing = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({
        color: spec.isHakai ? '#F43F5E' : coreColor,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    orbitRing.scale.setScalar(spec.orbScale * 1.28);
    const light = new THREE.PointLight(color, ultimate ? 4.5 : 2.8, 32);
    grp.add(core, shell, orbitRing, light);
    this.scene.add(grp);

    const isSpirit = spec.archetype === 'spirit_bomb';
    this.specialAttacks.push({
      kind: isSpirit ? 'spirit_bomb' : 'energy_sphere',
      group: grp,
      ownerIsPlayer: actor.isPlayer,
      pos: origin,
      vel: dir.multiplyScalar(spec.speed),
      damage: Math.round((ultimate ? (isSpirit ? 14800 : 13000) : 6900) * actor.form.powerMult * actor.attackScale),
      knockback: isSpirit ? 58 : 46,
      ignoreGuard: isSpirit || Boolean(spec.isHakai),
      color,
      coreColor,
      life: 3.2,
      maxLife: 3.2,
      radius: spec.orbScale + 1.15,
      homingStrength: isSpirit ? 2.4 : 3.2,
    });
  }

  private startBeamClash(challenger: FighterRuntime, challengerBeam: ActiveBeam, existing: ActiveBeam) {
    this.clashActive = true;
    this.clashProgress = 0.5;
    this.clashTimer = 4.2;
    this.clashSfxAccum = 0;

    if (challenger.isPlayer) {
      this.clashPlayerName = challengerBeam.name;
      this.clashPlayerColor = challengerBeam.color;
      this.clashEnemyName = existing.name;
      this.clashEnemyColor = existing.color;
      this.clashPlayerBeam = challengerBeam;
      this.clashEnemyBeam = existing;
    } else {
      this.clashPlayerName = existing.name;
      this.clashPlayerColor = existing.color;
      this.clashEnemyName = challengerBeam.name;
      this.clashEnemyColor = challengerBeam.color;
      this.clashPlayerBeam = existing;
      this.clashEnemyBeam = challengerBeam;
    }

    challengerBeam.isClashBeam = true;
    challengerBeam.life = 4.4;
    challengerBeam.maxLife = 4.4;
    existing.isClashBeam = true;
    existing.life = 4.4;
    existing.maxLife = 4.4;

    this.clashSphere.visible = true;
    this.pushAnnouncement('BEAM STRUGGLE!', 'Mash SPACE / Rush / Click to overpower!', '#F59E0B', 2.4);
    this.emitHud();
  }

  private mashClash(byPlayer: boolean) {
    if (!this.clashActive) return;
    if (byPlayer) {
      this.clashProgress = Math.min(1, this.clashProgress + 0.068);
      soundEngine.playKiBlast();
      this.screenShake = Math.max(this.screenShake, 0.28);
    } else {
      const aiPush =
        this.difficulty === 'expert'
          ? 0.048
          : this.difficulty === 'hard'
          ? 0.036
          : this.difficulty === 'normal'
          ? 0.025
          : 0.016;
      this.clashProgress = Math.max(0, this.clashProgress - aiPush);
    }
  }

  private dealDamage(
    attacker: FighterRuntime,
    defender: FighterRuntime,
    amount: number,
    isCrit = false
  ) {
    if (
      (this.battleConfig.mode === 'training' && this.trainingInfiniteHp) ||
      this.battleConfig.mode === 'explore'
    ) {
      this.damagePopupSeq += 1;
      this.lastDamagePopup = {
        id: this.damagePopupSeq,
        amount,
        crit: isCrit,
        target: defender.isPlayer ? 'player' : 'enemy',
      };
      this.damagePopupTimer = 0.9;
      return;
    }

    defender.hp = Math.max(0, defender.hp - amount);
    if (attacker.isPlayer) {
      this.damageDealt += amount;
    } else {
      this.playerHitsTaken += 1;
      defender.comboHitsLanded = 0;
    }

    this.damagePopupSeq += 1;
    this.lastDamagePopup = {
      id: this.damagePopupSeq,
      amount,
      crit: isCrit,
      target: defender.isPlayer ? 'player' : 'enemy',
    };
    this.damagePopupTimer = 0.9;

    attacker.sparkingGauge = Math.min(100, attacker.sparkingGauge + 8);
    defender.sparkingGauge = Math.min(100, defender.sparkingGauge + 12);
    attacker.zenkaiGauge = Math.min(100, attacker.zenkaiGauge + 6);
    defender.zenkaiGauge = Math.min(100, defender.zenkaiGauge + 11);

    if (defender.hp <= 0 && this.phase !== 'ko') {
      this.phase = 'ko';
      defender.pose = 'ko';
      this.winner = attacker.isPlayer ? 'player' : 'enemy';
      this.screenShake = 0.9;
      this.spawnShockwave(defender.pos, attacker.form.auraColor, 18, 0.75);
      this.pushAnnouncement(
        this.winner === 'player' ? 'DRAMATIC FINISH!' : 'DEFEATED',
        `${attacker.config.name} Wins the Battle`,
        this.winner === 'player' ? '#FACC15' : '#EF4444',
        4.0
      );
      this.emitHud();
    }
  }

  private spawnShockwave(pos: THREE.Vector3, color: string, maxScale: number, maxLife: number) {
    const mesh = new THREE.Mesh(
      this.ringGeo,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    mesh.position.copy(pos).add(new THREE.Vector3(0, 1.0, 0));
    mesh.rotation.x = Math.PI / 2;
    mesh.scale.setScalar(0.5);
    this.scene.add(mesh);
    this.shockwaves.push({ mesh, life: maxLife, maxLife, maxScale });
  }

  private spawnSparks(pos: THREE.Vector3, color: string, count: number) {
    const effCount =
      this.saveData.options.graphics.effects === 'reduced' ? Math.max(2, Math.floor(count / 2)) : count;
    for (let i = 0; i < effCount; i++) {
      const mesh = new THREE.Mesh(
        this.sparkGeo,
        new THREE.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending,
        })
      );
      mesh.position.copy(pos).add(new THREE.Vector3(0, 1.0, 0));
      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 26,
        (Math.random() - 0.3) * 22,
        (Math.random() - 0.5) * 26
      );
      this.scene.add(mesh);
      this.particles.push({ mesh, vel, life: 0.42, maxLife: 0.42 });
    }
  }

  private pushAnnouncement(title: string, subtitle: string, color: string, duration: number) {
    this.announcementSeq += 1;
    this.announcement = { id: this.announcementSeq, title, subtitle, color };
    this.announcementTimer = duration;
  }

  private tick = () => {
    if (this.disposed) return;

    const rawDt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsedTime += rawDt;

    if (this.phase !== 'paused') {
      if (this.announcementTimer > 0) {
        this.announcementTimer -= rawDt;
        if (this.announcementTimer <= 0) this.announcement = null;
      }
      if (this.damagePopupTimer > 0) {
        this.damagePopupTimer -= rawDt;
        if (this.damagePopupTimer <= 0) this.lastDamagePopup = null;
      }

      if (this.phase === 'intro') {
        this.introTimer -= rawDt;
        if (this.introTimer <= 0) {
          this.phase = 'fighting';
          this.pushAnnouncement('FIGHT!', 'Fly, Transform & Unleash Ki', '#38BDF8', 1.0);
        }
      }

      const dt = this.hitstopTimer > 0 ? rawDt * 0.12 : rawDt;
      if (this.hitstopTimer > 0) this.hitstopTimer -= rawDt;

      if (this.phase === 'fighting') {
        if (this.battleConfig.mode !== 'training' && this.battleConfig.mode !== 'explore') {
          this.matchTimer = Math.max(0, this.matchTimer - rawDt);
          if (this.matchTimer <= 0) {
            this.phase = 'ko';
            this.winner = this.player.hp >= this.enemy.hp ? 'player' : 'enemy';
            this.pushAnnouncement('TIME OVER', 'Match Decided by Vitality', '#F59E0B', 4.0);
            this.emitHud();
          }
        }
        this.updatePlayerControls(dt);
        this.updateEnemyAI(dt);
        this.updateTeleportRushAndZenkai(dt);
      }

      this.updateFighterPhysics(this.player, this.enemy, dt);
      this.updateFighterPhysics(this.enemy, this.player, dt);
      this.updateProjectiles(dt);
      this.updateSpecialAttacks(dt);
      this.updateBeams(dt);
      this.updateBeamClash(dt);
      this.updateVfx(dt);
      this.updateCamera(rawDt);

      this.hudSyncAccum += rawDt;
      if (this.hudSyncAccum >= 0.05) {
        this.hudSyncAccum = 0;
        this.emitHud();
      }
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updatePlayerControls(dt: number) {
    const f = this.player;
    const b = this.saveData.options.controls.bindings;

    if (
      (this.battleConfig.mode === 'training' && this.trainingUnlimitedKi) ||
      this.battleConfig.mode === 'explore'
    ) {
      f.ki = f.maxKi;
      f.stamina = f.maxStamina;
    }

    if (f.paralyzedTimer > 0) {
      f.isCharging = false;
      f.isGuarding = false;
      f.pose = 'hit';
      f.vel.multiplyScalar(Math.max(0, 1 - 10 * dt));
      if (Math.random() < 0.35) this.spawnSparks(f.pos, '#FACC15', 1);
      return;
    }

    const isCharging = this.keys.has(b.charge);
    const isGuarding = (this.keys.has(b.guard) || this.keys.has('KeyF')) && !isCharging;
    const isDashKey =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.keys.has('MobileDash');

    f.isCharging = isCharging && f.hitstunTimer <= 0 && !f.pendingBeam;
    f.isGuarding = isGuarding && f.hitstunTimer <= 0 && !f.pendingBeam;

    if (f.isCharging) {
      f.ki = Math.min(f.maxKi, f.ki + 92 * dt);
      f.auraBoost = 2.0;
      f.pose = 'charge';
      if (f.ki >= f.maxKi && !f.isSparking) {
        f.isSparking = true;
        f.sparkingTimer = 14;
        f.sparkingGauge = 100;
        soundEngine.playTransform();
        this.spawnShockwave(f.pos, '#38BDF8', 11, 0.45);
        this.pushAnnouncement('SPARKING! MODE', 'Overdrive Active!', '#38BDF8', 1.6);
      }
      if (Math.random() < 0.25) this.spawnSparks(f.pos, f.form.auraColor, 1);
      return;
    }

    if (f.isGuarding) {
      f.pose = 'guard';
      f.vel.multiplyScalar(Math.max(0, 1 - 10 * dt));
      return;
    }

    if (f.hitstunTimer > 0 || f.pendingBeam) return;

    // Continuous Attacks while holding Rush or Ki Blast
    if ((this.keys.has(b.rush) || this.keys.has('MobileRush')) && f.attackCooldown <= 0 && !this.clashActive) {
      this.triggerRushAttack();
    }
    if ((this.keys.has(b.kiBlast) || this.keys.has('MobileKi')) && f.blastCooldown <= 0 && !this.clashActive) {
      this.triggerKiBlast(f, this.enemy);
    }

    let moveZ = this.virtualMoveY;
    let moveX = this.virtualMoveX;
    let moveY = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ -= 1;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;
    if (this.keys.has('ArrowLeft')) {
      if (this.cameraMode === 'freefly') this.freeYaw += 2.2 * dt;
      else moveX -= 1;
    }
    if (this.keys.has('ArrowRight')) {
      if (this.cameraMode === 'freefly') this.freeYaw -= 2.2 * dt;
      else moveX += 1;
    }
    if (this.keys.has('Space')) moveY += 1;
    if (this.keys.has('KeyC') || this.keys.has('ControlLeft')) moveY -= 1;

    const moving = Math.abs(moveX) > 0.05 || Math.abs(moveZ) > 0.05 || moveY !== 0;
    f.isDragonDashing =
      isDashKey && (moving || this.cameraMode === 'freefly') && f.stamina > 3;

    if (f.isDragonDashing) {
      f.stamina = Math.max(0, f.stamina - 16 * dt);
      f.auraBoost = 1.65;
      if (Math.random() < 0.35) this.spawnSparks(f.pos, f.form.auraColor, 1);
    }

    this.camera.getWorldDirection(_fwd);
    if (this.cameraMode === 'lockon') {
      _fwd.y = 0;
      _fwd.normalize();
    } else {
      _fwd.normalize();
    }
    _right.crossVectors(_fwd, _up).normalize();

    _v3.set(0, 0, 0);
    _v3.addScaledVector(_fwd, moveZ);
    _v3.addScaledVector(_right, moveX);
    _v3.y += moveY;

    if (f.isDragonDashing && _v3.lengthSq() < 0.01) {
      _v3.copy(_fwd);
    }

    if (_v3.lengthSq() > 0.01) {
      _v3.normalize();
      const baseSpd =
        f.config.baseSpeed * f.form.speedMult * f.speedScale * (f.isSparking ? 1.25 : 1.0);
      const speed = baseSpd * (f.isDragonDashing ? 2.25 : 1.0);
      _v4.copy(_v3).multiplyScalar(speed);
      f.vel.lerp(_v4, 1 - Math.exp(-11 * dt));

      if (this.cameraMode === 'freefly' || f.isDragonDashing) {
        f.yaw = lerpAngle(f.yaw, Math.atan2(_v3.x, _v3.z), 10 * dt);
      }
    } else {
      f.vel.lerp(_v4.set(0, 0, 0), 1 - Math.exp(-9 * dt));
    }

    if (this.cameraMode === 'lockon' && !f.isDragonDashing) {
      _v1.subVectors(this.enemy.pos, f.pos);
      f.yaw = lerpAngle(f.yaw, Math.atan2(_v1.x, _v1.z), 12 * dt);
    }
  }

  private updateEnemyAI(dt: number) {
    const ai = this.enemy;
    const target = this.player;

    if (this.battleConfig.mode === 'explore') {
      ai.isGuarding = false;
      ai.isCharging = false;
      ai.vel.multiplyScalar(0.85);
      _v1.subVectors(target.pos, ai.pos);
      ai.yaw = lerpAngle(ai.yaw, Math.atan2(_v1.x, _v1.z), 6 * dt);
      return;
    }

    if (this.battleConfig.mode === 'training') {
      if (this.trainingCpuMode === 'idle') {
        ai.isGuarding = false;
        ai.isCharging = false;
        ai.vel.multiplyScalar(0.85);
        _v1.subVectors(target.pos, ai.pos);
        ai.yaw = lerpAngle(ai.yaw, Math.atan2(_v1.x, _v1.z), 8 * dt);
        return;
      }
      if (this.trainingCpuMode === 'guard') {
        ai.isGuarding = true;
        ai.pose = 'guard';
        ai.vel.multiplyScalar(0.85);
        return;
      }
    }

    if (ai.paralyzedTimer > 0) {
      ai.isGuarding = false;
      ai.isCharging = false;
      ai.pose = 'hit';
      ai.vel.multiplyScalar(0.85);
      if (Math.random() < 0.35) this.spawnSparks(ai.pos, '#FACC15', 1);
      return;
    }

    if (ai.hitstunTimer > 0 || ai.pendingBeam) return;

    const dist = ai.pos.distanceTo(target.pos);
    ai.aiThinkTimer -= dt;

    const aggr =
      this.difficulty === 'expert'
        ? 1.32
        : this.difficulty === 'hard'
        ? 1.12
        : this.difficulty === 'normal'
        ? 0.88
        : 0.58;

    if (ai.formIndex < ai.config.forms.length - 1) {
      const nextForm = ai.config.forms[ai.formIndex + 1];
      const hpRatio = ai.hp / ai.maxHp;
      if (ai.ki >= nextForm.kiCost && hpRatio < 0.92 - ai.formIndex * 0.16) {
        this.triggerTransform(ai);
        return;
      }
    }

    if (ai.aiThinkTimer <= 0) {
      ai.aiThinkTimer = (0.28 + Math.random() * 0.35) / aggr;
      ai.aiStrafeDir = Math.random() < 0.5 ? -1 : 1;

      const roll = Math.random();
      ai.isCharging = false;
      ai.isGuarding = false;

      if (
        !this.vanishBarrage &&
        ai.zenkaiGauge >= 80 &&
        dist < 24 &&
        roll < 0.16 * aggr
      ) {
        ai.zenkaiGauge -= 45;
        ai.isZenkai = true;
        ai.zenkaiTimer = 11;
        soundEngine.playZenkaiBurst();
        this.startVanishBarrage(ai, target);
        return;
      } else if (ai.ki < 110 && dist > 16 && roll < 0.55) {
        ai.isCharging = true;
      } else if (dist > 14 && ai.ki >= 160 && roll < 0.28 * aggr) {
        this.triggerSuperBeam(ai, target, ai.ki >= 260 && Math.random() < 0.35);
        return;
      } else if (dist > 11 && roll < 0.55 * aggr) {
        this.triggerKiBlast(ai, target);
      } else if (dist < 4.8 && roll < 0.65 * aggr) {
        const step = (ai.comboStep % 4) + 1;
        ai.comboStep = step;
        ai.pose = `attack${step}` as FighterPose;
        ai.poseTimer = 0.25;
        ai.attackCooldown = 0.32 / aggr;
        this.applyMeleeHit(ai, target, 680 + step * 110, step === 4 ? 30 : 6);
      } else if (target.pose.startsWith('attack') && dist < 5 && roll < 0.38 * aggr) {
        ai.isGuarding = true;
        ai.guardStartTime = this.elapsedTime;
      } else if (ai.hitstunTimer > 0 && ai.ki > 60 && ai.stamina > 25 && roll < 0.22 * aggr) {
        this.triggerVanish(ai, target);
      }
    }

    if (ai.isCharging) {
      ai.ki = Math.min(ai.maxKi, ai.ki + 72 * dt);
      ai.pose = 'charge';
      ai.auraBoost = 1.9;
      ai.vel.multiplyScalar(0.85);
      return;
    }

    if (ai.isGuarding) {
      ai.pose = 'guard';
      ai.vel.multiplyScalar(0.85);
      return;
    }

    _v1.subVectors(target.pos, ai.pos);
    ai.yaw = lerpAngle(ai.yaw, Math.atan2(_v1.x, _v1.z), 9 * dt);
    _v1.normalize();
    _v2.crossVectors(_v1, _up).normalize();

    const desiredDist = 4.2;
    const forwardPush = dist > desiredDist + 2 ? 1 : dist < desiredDist - 1 ? -0.6 : 0;
    const speed = ai.config.baseSpeed * ai.form.speedMult * (dist > 22 ? 1.85 : 0.92) * aggr;
    ai.isDragonDashing = dist > 22;

    _v3
      .copy(_v1)
      .multiplyScalar(forwardPush)
      .addScaledVector(_v2, ai.aiStrafeDir * 0.55);
    _v3.y += Math.sin(this.elapsedTime * 1.6) * 0.2;
    if (_v3.lengthSq() > 0.01) _v3.normalize().multiplyScalar(speed);
    ai.vel.lerp(_v3, 1 - Math.exp(-7 * dt));
  }

  private updateFighterPhysics(f: FighterRuntime, other: FighterRuntime, dt: number) {
    const stage = getStageById(this.stageId);
    const autoCharge = f.isPlayer && this.saveData.options.gameplay.autoKiCharge ? 14 : 6.5;

    f.ki = Math.min(f.maxKi, f.ki + autoCharge * dt);
    if (f.form.kiDrainPerSec && f.formIndex > 0) {
      f.ki = Math.max(0, f.ki - f.form.kiDrainPerSec * dt);
    }
    if (!f.isDragonDashing) {
      f.stamina = Math.min(f.maxStamina, f.stamina + 16 * dt);
    }

    f.attackCooldown = Math.max(0, f.attackCooldown - dt);
    f.blastCooldown = Math.max(0, f.blastCooldown - dt);
    f.vanishCooldown = Math.max(0, f.vanishCooldown - dt);
    f.dodgeCooldown = Math.max(0, f.dodgeCooldown - dt);
    f.grabCooldown = Math.max(0, f.grabCooldown - dt);
    f.hitstunTimer = Math.max(0, f.hitstunTimer - dt);
    f.invulnTimer = Math.max(0, f.invulnTimer - dt);
    f.paralyzedTimer = Math.max(0, f.paralyzedTimer - dt);
    f.poseTimer = Math.max(0, f.poseTimer - dt);
    f.auraBoost = THREE.MathUtils.damp(f.auraBoost, 1.0, 5, dt);

    if (f.comboResetTimer > 0) {
      f.comboResetTimer -= dt;
      if (f.comboResetTimer <= 0) {
        f.comboStep = 0;
        f.comboHitsLanded = 0;
      }
    }

    if (f.isSparking) {
      f.sparkingTimer -= dt;
      f.sparkingGauge = Math.max(0, (f.sparkingTimer / 14) * 100);
      if (f.sparkingTimer <= 0) f.isSparking = false;
    }

    if (f.isZenkai) {
      f.zenkaiTimer -= dt;
      if (f.zenkaiTimer <= 0) f.isZenkai = false;
    }

    if (f.pendingBeam) {
      f.pendingBeam.timer -= dt;
      const progress = 1 - Math.max(0, f.pendingBeam.timer) / Math.max(0.01, f.pendingBeam.maxTimer);
      if (f.pendingBeam.chargeGroup) {
        this.getChargeAnchorWorldPos(f, f.pendingBeam.spec, _v1);
        f.pendingBeam.chargeGroup.position.copy(_v1);
        const s = f.pendingBeam.spec.orbScale * (0.2 + progress * 0.9);
        f.pendingBeam.chargeGroup.scale.setScalar(s);
        f.pendingBeam.chargeGroup.rotation.y += dt * 14;
        if (f.pendingBeam.spec.archetype === 'spirit_bomb') {
          f.pendingBeam.chargeGroup.rotation.z += dt * 3;
        }
      }
      if (Math.random() < 0.65) {
        this.getChargeAnchorWorldPos(f, f.pendingBeam.spec, _v1);
        if (f.pendingBeam.spec.archetype === 'spirit_bomb') {
          _v2.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 7, (Math.random() - 0.5) * 9);
          this.spawnSparks(_v1.clone().add(_v2), f.form.beamColor, 1);
        } else {
          this.spawnSparks(_v1, f.form.beamColor, 2);
        }
      }
      if (f.pendingBeam.timer <= 0) {
        const pb = f.pendingBeam;
        if (pb.chargeGroup) this.disposeObjectGroup(pb.chargeGroup);
        f.pendingBeam = undefined;
        this.fireSpecialAttack(f, other, pb.ultimate, pb.name, pb.spec);
      }
    }

    f.pos.addScaledVector(f.vel, dt);

    const radial = Math.hypot(f.pos.x, f.pos.z);
    if (radial > stage.ringRadius) {
      const ratio = stage.ringRadius / radial;
      f.pos.x *= ratio;
      f.pos.z *= ratio;
    }

    const groundY = getTerrainHeight(this.stageId, f.pos.x, f.pos.z);
    const minY = this.stageId === 'top_arena' && radial > 132 ? 2.5 : groundY + 0.12;
    if (f.pos.y < minY) {
      f.pos.y = minY;
      if (f.vel.y < 0) f.vel.y = 0;
    }
    if (f.pos.y > stage.maxAltitude) {
      f.pos.y = stage.maxAltitude;
      if (f.vel.y > 0) f.vel.y = 0;
    }

    _v1.subVectors(f.pos, other.pos);
    const d = _v1.length();
    if (d > 0.001 && d < 1.65) {
      _v1.normalize();
      f.pos.addScaledVector(_v1, (1.65 - d) * 0.5);
    }

    if (this.phase === 'ko' && f.hp <= 0) {
      f.pose = 'ko';
    } else if (f.poseTimer <= 0 && !f.isCharging && !f.isGuarding) {
      const speed = f.vel.length();
      if (f.isDragonDashing && speed > 22) f.pose = 'dash';
      else if (speed > 7) f.pose = 'fly';
      else f.pose = 'idle';
    }

    f.model.root.position.copy(f.pos);
    f.model.root.rotation.y = f.yaw;
    f.model.updatePose(f.pose, this.elapsedTime, dt, groundY, f.auraBoost, f.isSparking);
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const target = p.ownerIsPlayer ? this.enemy : this.player;
      const attacker = p.ownerIsPlayer ? this.player : this.enemy;

      _v1.subVectors(target.pos, p.pos).add(_v2.set(0, 1.0, 0)).normalize().multiplyScalar(68);
      p.vel.lerp(_v1, 3.5 * dt);
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);

      const hitDist = p.pos.distanceTo(_v2.copy(target.pos).add(_v3.set(0, 1.0, 0)));
      if (hitDist < 1.85) {
        this.applyMeleeHit(attacker, target, p.damage, 8);
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
        continue;
      }

      const groundY = getTerrainHeight(this.stageId, p.pos.x, p.pos.z);
      if (p.life <= 0 || p.pos.y <= groundY) {
        if (p.pos.y <= groundY) this.spawnSparks(p.pos, p.color, 4);
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.projectiles.splice(i, 1);
      }
    }
  }

  private spawnDragonEntity(attacker: FighterRuntime, target: FighterRuntime, color: string, coreColor: string) {
    const start = attacker.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
    const end = target.pos.clone().add(new THREE.Vector3(0, 1.5, 0));
    const dir = _v1.subVectors(end, start).normalize();
    const right = _v2.crossVectors(dir, _up).normalize();

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const spiralR = Math.sin(t * Math.PI) * 1.45;
      const ang = t * Math.PI * 5;
      const p = new THREE.Vector3()
        .lerpVectors(new THREE.Vector3(0, 0, -6), new THREE.Vector3(0, 0, 8), t)
        .addScaledVector(right, Math.cos(ang) * spiralR)
        .addScaledVector(_up, Math.sin(ang) * spiralR);
      pts.push(p);
    }

    const grp = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3(pts);
    const bodyMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 36, 0.52, 10, false),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
      })
    );
    const headMesh = new THREE.Mesh(
      new THREE.ConeGeometry(0.95, 2.4, 8),
      new THREE.MeshBasicMaterial({
        color: coreColor,
        transparent: true,
        opacity: 0.96,
        blending: THREE.AdditiveBlending,
      })
    );
    headMesh.rotation.x = Math.PI / 2;
    headMesh.position.set(0, 0, 9.0);
    grp.add(bodyMesh, headMesh);
    grp.position.copy(end);
    grp.lookAt(end.clone().add(dir));
    this.scene.add(grp);

    this.specialAttacks.push({
      kind: 'dragon',
      group: grp,
      ownerIsPlayer: attacker.isPlayer,
      pos: end.clone(),
      vel: dir.clone().multiplyScalar(28),
      damage: 0,
      knockback: 0,
      ignoreGuard: true,
      color,
      coreColor,
      life: 0.72,
      maxLife: 0.72,
      radius: 1,
      homingStrength: 0,
    });
  }

  private updateSpecialAttacks(dt: number) {
    for (let i = this.specialAttacks.length - 1; i >= 0; i--) {
      const sa = this.specialAttacks[i];
      sa.life -= dt;
      const attacker = sa.ownerIsPlayer ? this.player : this.enemy;
      const target = sa.ownerIsPlayer ? this.enemy : this.player;

      if (sa.kind === 'explosion_dome') {
        const t = 1 - Math.max(0, sa.life) / sa.maxLife;
        const r = 2 + t * ((sa.maxRadius ?? 24) - 2);
        sa.group.scale.setScalar(r);
        sa.group.rotation.y += dt * 4;
        sa.group.children.forEach((c) => {
          if (c instanceof THREE.Mesh) {
            (c.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.78;
          }
        });
        if (!sa.exploded) {
          const distToTarget = sa.pos.distanceTo(_v1.copy(target.pos).add(_v2.set(0, 1.0, 0)));
          if (distToTarget <= r + 1.4) {
            sa.exploded = true;
            this.applyMeleeHit(attacker, target, sa.damage, sa.knockback, sa.ignoreGuard);
            this.spawnSparks(target.pos, sa.color, 18);
          }
        }
        if (sa.life <= 0) {
          this.disposeObjectGroup(sa.group);
          this.specialAttacks.splice(i, 1);
        }
        continue;
      }

      if (sa.kind === 'dragon') {
        sa.pos.addScaledVector(sa.vel, dt);
        sa.group.position.copy(sa.pos);
        sa.group.rotation.z += dt * 9;
        const alpha = THREE.MathUtils.clamp(sa.life / sa.maxLife, 0, 1);
        sa.group.children.forEach((c) => {
          if (c instanceof THREE.Mesh) (c.material as THREE.MeshBasicMaterial).opacity = alpha;
        });
        if (sa.life <= 0) {
          this.disposeObjectGroup(sa.group);
          this.specialAttacks.splice(i, 1);
        }
        continue;
      }

      if (sa.hoverDelay && sa.hoverDelay > 0) {
        sa.hoverDelay -= dt;
        sa.pos.addScaledVector(sa.vel, dt * 0.45);
        sa.vel.multiplyScalar(0.92);
        sa.group.position.copy(sa.pos);
        if (sa.hoverDelay <= 0) {
          _v1.subVectors(target.pos, sa.pos).add(_v2.set(0, 1.0, 0)).normalize().multiplyScalar(68);
          sa.vel.copy(_v1);
        }
        continue;
      }

      if (sa.homingStrength > 0) {
        const spd = sa.vel.length() || 45;
        _v1.subVectors(target.pos, sa.pos).add(_v2.set(0, 1.0, 0)).normalize().multiplyScalar(spd);
        sa.vel.lerp(_v1, sa.homingStrength * dt);
      }
      sa.pos.addScaledVector(sa.vel, dt);
      sa.group.position.copy(sa.pos);

      if (sa.kind === 'disc') {
        sa.group.rotation.y += dt * 28;
      } else if (sa.kind === 'blade') {
        sa.group.rotation.z += dt * 16;
      } else {
        sa.group.rotation.y += dt * 6;
        sa.group.rotation.x += dt * 4;
      }

      const hitDist = sa.pos.distanceTo(_v1.copy(target.pos).add(_v2.set(0, 1.0, 0)));
      const groundY = getTerrainHeight(this.stageId, sa.pos.x, sa.pos.z);

      if (hitDist <= sa.radius + 1.15 || sa.pos.y <= groundY + 0.3 || sa.life <= 0) {
        if (hitDist <= sa.radius + 3.2) {
          this.applyMeleeHit(attacker, target, sa.damage, sa.knockback, sa.ignoreGuard);
        }
        if (sa.kind === 'spirit_bomb' || sa.kind === 'energy_sphere') {
          this.screenShake = Math.max(this.screenShake, sa.kind === 'spirit_bomb' ? 1.1 : 0.72);
          this.spawnShockwave(sa.pos, sa.color, sa.kind === 'spirit_bomb' ? 24 : 14, 0.58);
          this.spawnShockwave(sa.pos, sa.coreColor, sa.kind === 'spirit_bomb' ? 16 : 9, 0.42);
          this.spawnSparks(sa.pos, sa.color, sa.kind === 'spirit_bomb' ? 26 : 16);
          this.damageDestructiblesNear(sa.pos, sa.radius * 3, sa.color);
        } else {
          this.spawnShockwave(sa.pos, sa.color, 6.5, 0.3);
          this.spawnSparks(sa.pos, sa.color, 8);
        }
        this.disposeObjectGroup(sa.group);
        this.specialAttacks.splice(i, 1);
      }
    }
  }

  private startVanishBarrage(attacker: FighterRuntime, defender: FighterRuntime) {
    if (defender.pendingBeam?.chargeGroup) {
      this.disposeObjectGroup(defender.pendingBeam.chargeGroup);
    }
    defender.paralyzedTimer = 2.6;
    defender.isGuarding = false;
    defender.isCharging = false;
    defender.pendingBeam = undefined;
    soundEngine.playParalyzeZap();
    this.spawnShockwave(defender.pos, '#FACC15', 8, 0.45);
    this.spawnSparks(defender.pos, '#FACC15', 14);

    const b = this.saveData.options.controls.bindings;
    const actions: { act: 'guard' | 'vanish' | 'dodge'; label: string }[] = [
      { act: 'guard', label: `${b.guard.replace('Key', '')} (Guard)` },
      { act: 'vanish', label: `${b.vanish.replace('Key', '')} (Vanish)` },
      { act: 'dodge', label: `${b.dodge.replace('Key', '')} (Dodge)` },
    ];
    const pick = actions[Math.floor(Math.random() * actions.length)];

    this.vanishBarrage = {
      attackerIsPlayer: attacker.isPlayer,
      strikesLeft: 5,
      timer: 0.28,
      requiredAction: pick.act,
      keyLabel: pick.label,
      windowDur: 0.44,
    };

    this.pushAnnouncement(
      attacker.isPlayer ? 'ZENKAI VANISH BARRAGE!' : 'ENEMY ZENKAI RUSH!',
      attacker.isPlayer
        ? `${defender.config.name} Paralyzed!`
        : `Defend with ${pick.label}!`,
      '#FACC15',
      1.6
    );
  }

  private updateTeleportRushAndZenkai(dt: number) {
    if (this.teleportRushQueue) {
      this.teleportRushQueue.timer -= dt;
      if (this.teleportRushQueue.timer <= 0) {
        const attacker = this.teleportRushQueue.targetIsEnemy ? this.player : this.enemy;
        const defender = this.teleportRushQueue.targetIsEnemy ? this.enemy : this.player;
        const hitsLeft = this.teleportRushQueue.hitsLeft;
        const angle = hitsLeft * 2.1;
        attacker.pos.set(
          defender.pos.x + Math.sin(angle) * 2.8,
          defender.pos.y + 0.3,
          defender.pos.z + Math.cos(angle) * 2.8
        );
        _v1.subVectors(defender.pos, attacker.pos);
        attacker.yaw = Math.atan2(_v1.x, _v1.z);
        attacker.pose = hitsLeft === 1 ? 'heavy' : (`attack${4 - hitsLeft}` as FighterPose);
        attacker.poseTimer = 0.24;
        soundEngine.playVanish();
        this.spawnShockwave(attacker.pos, attacker.form.auraColor, 4.5, 0.25);
        this.applyMeleeHit(attacker, defender, hitsLeft === 1 ? 1950 : 950, hitsLeft === 1 ? 38 : 6);

        this.teleportRushQueue.hitsLeft -= 1;
        this.teleportRushQueue.timer = 0.14;
        if (this.teleportRushQueue.hitsLeft <= 0) {
          this.teleportRushQueue = null;
        }
      }
    }

    if (this.specialRushQueue) {
      const sr = this.specialRushQueue;
      sr.timer -= dt;
      if (sr.timer <= 0) {
        const attacker = sr.attackerIsPlayer ? this.player : this.enemy;
        const defender = sr.attackerIsPlayer ? this.enemy : this.player;
        const isFinal = sr.hitsLeft === 1;
        const angle = sr.hitsLeft * 2.15 + this.elapsedTime;
        attacker.pos.set(
          defender.pos.x + Math.sin(angle) * 2.6,
          defender.pos.y + (isFinal ? 0.15 : 0.35),
          defender.pos.z + Math.cos(angle) * 2.6
        );
        _v1.subVectors(defender.pos, attacker.pos);
        attacker.yaw = Math.atan2(_v1.x, _v1.z);
        attacker.pose = isFinal ? 'heavy' : (`attack${((sr.totalHits - sr.hitsLeft) % 4) + 1}` as FighterPose);
        attacker.poseTimer = isFinal ? 0.55 : 0.24;

        soundEngine.playVanish();
        const fxColor = sr.spec.isTimeSkip ? '#22D3EE' : attacker.form.beamColor;
        this.spawnShockwave(defender.pos, fxColor, isFinal ? 14 : 5.2, isFinal ? 0.45 : 0.25);

        const totalDmg = (sr.ultimate ? 12800 : 6600) * attacker.form.powerMult * attacker.attackScale;
        const hitDmg = Math.round(totalDmg / sr.totalHits);
        this.applyMeleeHit(attacker, defender, isFinal ? Math.round(hitDmg * 1.45) : hitDmg, isFinal ? 48 : 3, isFinal);

        if (isFinal && sr.spec.isDragonFist) {
          soundEngine.playBeamFire(true);
          this.spawnDragonEntity(attacker, defender, attacker.form.beamColor, attacker.form.beamCoreColor);
          this.screenShake = Math.max(this.screenShake, 0.95);
        }

        sr.hitsLeft -= 1;
        sr.timer = sr.spec.isTimeSkip ? 0.11 : 0.13;
        if (sr.hitsLeft <= 0) {
          this.specialRushQueue = null;
        }
      }
    }

    if (this.vanishBarrage) {
      const vb = this.vanishBarrage;
      const attacker = vb.attackerIsPlayer ? this.player : this.enemy;
      const defender = vb.attackerIsPlayer ? this.enemy : this.player;
      vb.timer -= dt;
      if (vb.timer <= 0) {
        // AI high-difficulty rare counter on final hit when player is attacking
        if (
          vb.attackerIsPlayer &&
          vb.strikesLeft === 1 &&
          this.battleConfig.mode !== 'explore' &&
          !(this.battleConfig.mode === 'training' && this.trainingCpuMode === 'idle') &&
          Math.random() < (this.difficulty === 'expert' ? 0.36 : this.difficulty === 'hard' ? 0.18 : 0.06)
        ) {
          defender.paralyzedTimer = 0;
          this.vanishBarrage = null;
          soundEngine.playGuardDeflect();
          this.spawnShockwave(defender.pos, '#38BDF8', 8, 0.35);
          this.pushAnnouncement(`${defender.config.name} PARRIED!`, 'Timed Counter Defense!', '#38BDF8', 1.1);
          return;
        }

        const theta = vb.strikesLeft * 1.9 + this.elapsedTime;
        attacker.pos.set(
          defender.pos.x + Math.sin(theta) * 2.9,
          defender.pos.y + 0.2,
          defender.pos.z + Math.cos(theta) * 2.9
        );
        _v1.subVectors(defender.pos, attacker.pos);
        attacker.yaw = Math.atan2(_v1.x, _v1.z);
        attacker.pose = vb.strikesLeft === 1 ? 'heavy' : (`attack${((5 - vb.strikesLeft) % 4) + 1}` as FighterPose);
        attacker.poseTimer = 0.26;
        defender.paralyzedTimer = Math.max(defender.paralyzedTimer, 0.55);

        soundEngine.playVanish();
        soundEngine.playParalyzeZap();
        this.spawnShockwave(defender.pos, '#FACC15', 5.8, 0.28);
        this.applyMeleeHit(attacker, defender, vb.strikesLeft === 1 ? 2250 : 920, vb.strikesLeft === 1 ? 42 : 4, true);

        vb.strikesLeft -= 1;
        vb.timer = vb.windowDur;
        if (vb.strikesLeft <= 0) {
          defender.paralyzedTimer = 0;
          this.vanishBarrage = null;
        }
      }
    }
  }

  private updateBeams(dt: number) {
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;

      if (b.isClashBeam && this.clashActive) {
        const caster = b.ownerIsPlayer ? this.player : this.enemy;
        caster.model.muzzleAnchor.getWorldPosition(b.origin);
        b.group.position.copy(b.origin);
        b.dir.subVectors(this.clashSphere.position, b.origin).normalize();
        b.group.lookAt(this.clashSphere.position);
        b.length = Math.max(2, b.origin.distanceTo(this.clashSphere.position));
      } else {
        b.length = Math.min(b.maxLength, b.length + 260 * dt);
      }

      b.outerMesh.scale.set(1, 1, b.length);
      b.coreMesh.scale.set(1, 1, b.length);
      b.tipSphere.position.set(0, 0, b.length);
      b.light.position.set(0, 0, Math.min(b.length, 24));

      if (b.isSpiral) {
        b.ringGroup.rotation.z += dt * 22;
        const zScale = Math.max(0.1, b.length / 48);
        b.ringGroup.scale.set(1, 1, zScale);
      } else {
        b.ringGroup.children.forEach((child, idx) => {
          const maxZ = Math.max(6, b.length);
          const offset = ((this.elapsedTime * 34 + idx * (maxZ / Math.max(1, b.ringGroup.children.length))) % maxZ);
          child.position.z = offset;
        });
      }

      const fade = THREE.MathUtils.clamp(b.life / 0.25, 0, 1);
      (b.outerMesh.material as THREE.MeshBasicMaterial).opacity = 0.78 * fade;

      const target = b.ownerIsPlayer ? this.enemy : this.player;
      const attacker = b.ownerIsPlayer ? this.player : this.enemy;

      if (!b.isClashBeam && !this.clashActive && b.ticksLeft > 0) {
        b.tickTimer -= dt;
        if (b.tickTimer <= 0) {
          _v1.copy(target.pos).add(_v2.set(0, 1.0, 0)).sub(b.origin);
          const proj = _v1.dot(b.dir);
          if (proj > 0 && proj <= b.length) {
            _v3.copy(b.origin).addScaledVector(b.dir, proj);
            const perpDist = _v3.distanceTo(_v4.copy(target.pos).add(_v2.set(0, 1.0, 0)));
            if (perpDist < 3.4) {
              const tickDmg = Math.round(b.damage / Math.max(1, b.ticksLeft === 1 ? 1.8 : 3.4));
              const isFinal = b.ticksLeft === 1;
              b.ticksLeft -= 1;
              b.tickTimer = 0.14;
              this.applyMeleeHit(attacker, target, tickDmg, isFinal ? 50 : 8);
              this.spawnShockwave(target.pos, b.color, isFinal ? 14 : 7.5, 0.42);
              this.spawnSparks(target.pos, b.color, 8);
            }
          }
        }
      }

      if (b.life <= 0) {
        this.scene.remove(b.group);
        b.group.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            if (obj.geometry !== this.ringGeo && obj.geometry !== this.sphereGeo) {
              obj.geometry.dispose();
            }
            (obj.material as THREE.Material).dispose();
          }
        });
        this.beams.splice(i, 1);
      }
    }
  }

  private updateBeamClash(dt: number) {
    if (!this.clashActive) return;

    this.clashTimer -= dt;
    this.clashSfxAccum += dt;
    if (this.clashSfxAccum >= 0.18) {
      this.clashSfxAccum = 0;
      soundEngine.playBeamClashPulse();
    }

    const rate =
      this.difficulty === 'expert'
        ? 9.5
        : this.difficulty === 'hard'
        ? 7.2
        : this.difficulty === 'normal'
        ? 5.5
        : 3.8;
    if (Math.random() < dt * rate) {
      this.mashClash(false);
    }

    _v1.lerpVectors(this.player.pos, this.enemy.pos, this.clashProgress);
    _v1.y += 1.2;
    this.clashSphere.position.copy(_v1);
    this.clashSphere.scale.setScalar(1.1 + Math.sin(this.elapsedTime * 30) * 0.25);
    if (Math.random() < 0.65) {
      this.spawnSparks(_v1, this.clashProgress >= 0.5 ? this.clashPlayerColor : this.clashEnemyColor, 2);
    }

    if (this.clashProgress >= 0.96 || this.clashProgress <= 0.04 || this.clashTimer <= 0) {
      const playerWon = this.clashProgress >= 0.5;
      const winner = playerWon ? this.player : this.enemy;
      const loser = playerWon ? this.enemy : this.player;
      const winBeam = playerWon ? this.clashPlayerBeam : this.clashEnemyBeam;
      const loseBeam = playerWon ? this.clashEnemyBeam : this.clashPlayerBeam;

      this.clashActive = false;
      this.clashSphere.visible = false;
      if (winBeam) {
        winBeam.isClashBeam = false;
        winBeam.life = 0.72;
        winBeam.ticksLeft = 2;
      }
      if (loseBeam) {
        loseBeam.life = 0.12;
      }
      this.clashPlayerBeam = null;
      this.clashEnemyBeam = null;

      this.applyMeleeHit(winner, loser, 12500, 58, true);
      this.spawnShockwave(loser.pos, winner.form.beamColor, 20, 0.75);
      this.pushAnnouncement(
        playerWon ? 'CLASH VICTORY!' : 'OVERPOWERED!',
        `${winner.config.name} Wins the Beam Struggle`,
        winner.form.beamColor,
        1.9
      );
      this.emitHud();
    }
  }

  private updateVfx(dt: number) {
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life -= dt;
      const t = 1 - s.life / s.maxLife;
      s.mesh.scale.setScalar(0.6 + t * s.maxScale);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, p.life / p.maxLife);
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
  }

  private updateCamera(dt: number) {
    const p = this.player;
    const e = this.enemy;

    const targetFov = p.pendingBeam ? 48 : p.isDragonDashing ? 78 : p.isCharging ? 54 : 62;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === 'lockon') {
      _v1.subVectors(e.pos, p.pos);
      if (_v1.lengthSq() < 0.01) _v1.set(0, 0, -1);
      _v1.normalize();
      _v2.crossVectors(_v1, _up).normalize();

      const desiredPos = _v3.copy(p.pos).addScaledVector(_v1, -8.8).addScaledVector(_v2, 2.35);
      desiredPos.y += 3.2;

      const groundAtCam = getTerrainHeight(this.stageId, desiredPos.x, desiredPos.z);
      desiredPos.y = Math.max(desiredPos.y, groundAtCam + 1.4);

      const desiredTarget = _v4.copy(e.pos).add(new THREE.Vector3(0, 1.3, 0));

      this.camPos.lerp(desiredPos, 1 - Math.exp(-8.5 * dt));
      this.camTarget.lerp(desiredTarget, 1 - Math.exp(-10 * dt));
    } else {
      const dist = 10.5;
      const offsetX = -Math.sin(this.freeYaw) * Math.cos(this.freePitch) * dist;
      const offsetZ = -Math.cos(this.freeYaw) * Math.cos(this.freePitch) * dist;
      const offsetY = Math.sin(this.freePitch) * dist + 2.8;

      const desiredPos = _v3.set(p.pos.x + offsetX, p.pos.y + offsetY, p.pos.z + offsetZ);
      const groundAtCam = getTerrainHeight(this.stageId, desiredPos.x, desiredPos.z);
      desiredPos.y = Math.max(desiredPos.y, groundAtCam + 1.4);

      const desiredTarget = _v4.set(
        p.pos.x + Math.sin(this.freeYaw) * 14,
        p.pos.y + 1.4,
        p.pos.z + Math.cos(this.freeYaw) * 14
      );

      this.camPos.lerp(desiredPos, 1 - Math.exp(-9 * dt));
      this.camTarget.lerp(desiredTarget, 1 - Math.exp(-11 * dt));
    }

    this.camera.position.copy(this.camPos);
    if (this.screenShake > 0.01) {
      this.camera.position.x += (Math.random() - 0.5) * this.screenShake;
      this.camera.position.y += (Math.random() - 0.5) * this.screenShake;
      this.screenShake = THREE.MathUtils.damp(this.screenShake, 0, 10, dt);
    }
    this.camera.lookAt(this.camTarget);
  }

  private buildFighterHud(f: FighterRuntime) {
    const groundY = getTerrainHeight(this.stageId, f.pos.x, f.pos.z);

    return {
      characterId: f.config.id,
      name: f.config.name,
      level: f.level,
      fightingStyle: f.config.fightingStyle,
      formIndex: f.formIndex,
      formName: f.form.name,
      formShortName: f.form.shortName,
      hp: f.hp,
      maxHp: f.maxHp,
      ki: Math.round(f.ki),
      maxKi: f.maxKi,
      stamina: Math.round(f.stamina),
      maxStamina: f.maxStamina,
      sparkingGauge: Math.round(f.sparkingGauge),
      isSparking: f.isSparking,
      zenkaiGauge: Math.round(f.zenkaiGauge),
      isZenkai: f.isZenkai,
      isParalyzed: f.paralyzedTimer > 0,
      isCharging: f.isCharging,
      isGuarding: f.isGuarding,
      isDragonDashing: f.isDragonDashing,
      isFlying: f.pos.y - groundY > 1.2,
      speedKmh: Math.round(f.vel.length() * 6.5),
      altitude: Math.max(0, Math.round(f.pos.y - groundY)),
      comboCount: f.comboHitsLanded,
      healCharges: f.healCharges,
      forms: f.config.forms.map((fm) => ({
        id: fm.id,
        shortName: fm.shortName,
        kiCost: Math.round(fm.kiCost * f.kiCostMult),
        auraColor: fm.auraColor,
      })),
      superName: f.form.superName,
      ultimateName: f.form.ultimateName,
      accentColor: f.form.auraColor,
      primaryColor: f.config.primaryColor,
    };
  }

  private emitHud() {
    this.onHudUpdate({
      mode: this.battleConfig.mode,
      phase: this.phase,
      timerSeconds: Math.ceil(this.matchTimer),
      winner: this.winner,
      player: this.buildFighterHud(this.player),
      enemy: this.buildFighterHud(this.enemy),
      distance: Math.round(this.player.pos.distanceTo(this.enemy.pos)),
      cameraMode: this.cameraMode,
      beamClash: {
        active: this.clashActive,
        progress: this.clashProgress,
        playerBeamName: this.clashPlayerName,
        enemyBeamName: this.clashEnemyName,
        playerColor: this.clashPlayerColor,
        enemyColor: this.clashEnemyColor,
      },
      vanishDefensePrompt:
        this.vanishBarrage && !this.vanishBarrage.attackerIsPlayer
          ? {
              active: true,
              requiredAction: this.vanishBarrage.requiredAction,
              keyLabel: this.vanishBarrage.keyLabel,
              timeLeftRatio: Math.max(
                0,
                Math.min(1, this.vanishBarrage.timer / this.vanishBarrage.windowDur)
              ),
            }
          : {
              active: false,
              requiredAction: 'guard',
              keyLabel: 'L',
              timeLeftRatio: 0,
            },
      announcement: this.announcement,
      lastDamagePopup: this.lastDamagePopup,
      playerHitsTaken: this.playerHitsTaken,
      maxComboAchieved: this.maxComboAchieved,
      damageDealt: this.damageDealt,
      transformationsUsed: this.transformationsUsed,
      trainingConfig:
        this.battleConfig.mode === 'training'
          ? {
              unlimitedKi: this.trainingUnlimitedKi,
              infiniteHp: this.trainingInfiniteHp,
              cpuMode: this.trainingCpuMode,
            }
          : undefined,
      gauntletWave: this.battleConfig.gauntletWave,
      gauntletTotal: this.battleConfig.gauntletTotal,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    this.renderer.domElement.removeEventListener('touchstart', this.handleTouchStart);
    this.renderer.domElement.removeEventListener('touchmove', this.handleTouchMove);
    this.renderer.domElement.removeEventListener('contextmenu', this.handleContextMenu);

    if (this.player.pendingBeam?.chargeGroup) {
      this.disposeObjectGroup(this.player.pendingBeam.chargeGroup);
    }
    if (this.enemy.pendingBeam?.chargeGroup) {
      this.disposeObjectGroup(this.enemy.pendingBeam.chargeGroup);
    }
    this.specialAttacks.forEach((sa) => this.disposeObjectGroup(sa.group));
    this.specialAttacks = [];
    this.beams.forEach((b) => this.disposeObjectGroup(b.group));
    this.beams = [];

    this.player.model.dispose();
    this.enemy.model.dispose();
    this.builtStage.dispose();
    this.sphereGeo.dispose();
    this.ringGeo.dispose();
    this.sparkGeo.dispose();
    this.clashSphere.geometry.dispose();
    (this.clashSphere.material as THREE.Material).dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode) {
      this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
    }
  }
}

function attackerKiMult(actor: FighterRuntime): number {
  return actor.kiCostMult;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}
