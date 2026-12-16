import { soundEngine } from './audio';
import { BIOMES, BOSS_ROSTER, DIFFICULTIES, SHIPS, SPECIALS } from './config';
import { calculateXpReward, computePlayerStats } from './progression';
import { preloadSprites } from './svgSprites';
import {
  createBackdropLayers,
  renderFrame,
  type CloudSpec,
  type RenderBoss,
  type RenderBullet,
  type RenderEmpWave,
  type RenderEnemy,
  type RenderObstacle,
  type RenderOrb,
  type RenderParticle,
  type RenderPickup,
  type RenderPlayer,
  type StarSpec,
  type TerrainProp,
} from './renderer';
import {
  applyConsumableEffect,
  applyRoguelikeCard,
  checkBulletGraze,
  circlesOverlap,
  clamp,
  computeComboMultiplier,
  computeMagnetPull,
  createDefaultRunModifiers,
  generateWavePlan,
  getBiomeForWave,
  getBossForRushStage,
  getBossForWave,
  isBossWave,
  pickSafeObstacleX,
  rollRoguelikeCards,
  screenToWorld,
  shouldOfferCardAfterWave,
} from './rules';
import type {
  BiomeId,
  ComputedPlayerStats,
  ConsumableType,
  EnemyType,
  GameModeId,
  GameState,
  HudSnapshot,
  ObstacleKind,
  RoguelikeCardId,
  RunModifiers,
  RunSummary,
  SaveData,
  WaveSpawnEntry,
  WeaponModeId,
} from './types';

interface SimEnemy extends RenderEnemy {
  id: number;
  age: number;
  baseX: number;
  targetY: number;
  fireCooldown: number;
  windupTimer: number;
  windupDuration: number;
  lockTimer: number;
  stunTimer: number;
  xpBase: number;
  scoreValue: number;
  dashDone: boolean;
  burnDps: number;
}

interface SimBullet extends RenderBullet {
  damage: number;
  life: number;
  homing: boolean;
  turnRate: number;
  pierceLeft: number;
  bouncesLeft: number;
  heavy: boolean;
  lastHitId: number;
  grazed: boolean;
}

interface SimObstacle extends RenderObstacle {
  id: number;
  vx: number;
  vy: number;
  rotSpeed: number;
  isFragment: boolean;
}

interface SimPickup extends RenderPickup {
  vy: number;
  baseX: number;
}

interface SimBoss extends RenderBoss {
  targetY: number;
  age: number;
  attackTimer: number;
  patternIndex: number;
  spiralAngle: number;
  laserDuration: number;
  stunTimer: number;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onGameOver: (summary: RunSummary) => void;
  onStateRequest: (nextState: GameState) => void;
  onCardChoices: (cards: RoguelikeCardId[]) => void;
}

const ADVANCED_WEAPONS: WeaponModeId[] = ['spread', 'piercing', 'auxMissiles', 'shortLaser'];

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;

  private width = 900;
  private height = 700;
  private dpr = 1;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private lastTimestamp = 0;
  private time = 0;
  private nextEntityId = 1;

  private state: GameState = 'title';
  private save: SaveData;
  private stats: ComputedPlayerStats;

  // World, Biome & Camera juice
  private hitstop = 0;
  private trauma = 0;
  private scrollOffset = 0;
  private biome: BiomeId = 'ocean';
  private prevBiome: BiomeId = 'ocean';
  private biomeBlend = 1;
  private stars: StarSpec[] = [];
  private props: TerrainProp[] = [];
  private clouds: CloudSpec[] = [];

  // Run state
  private activeMode: GameModeId = 'arcade';
  private runElapsedMs = 0;
  private bossRushStage = 1;
  private cardOfferContext: string | null = null;
  private hp = 100;
  private maxHp = 100;
  private score = 0;
  private wave = 1;
  private runXp = 0;
  private enemiesDefeated = 0;
  private bossesDefeated = 0;
  private specialCharge = 45;
  private specialMaxCharge = 100;
  private specialActiveTimer = 0;
  private specialActiveMax = 1;
  private specialBuffer = 0;
  private fireCooldown = 0;
  private auxMissileCooldown = 0.6;
  private trailTimer = 0;
  private defeatTimer = -1;

  // Active temporary buffs & Roguelike run modifiers
  private quickShield = false;
  private overdriveTimer = 0;
  private magnetTimer = 0;
  private tempWeaponMode: WeaponModeId | null = null;
  private tempWeaponTimer = 0;
  private mods: RunModifiers = createDefaultRunModifiers();
  private pendingCardOffer = false;

  // Graze & Combo state
  private comboCount = 0;
  private maxCombo = 0;
  private grazeCount = 0;
  private comboDecayTimer = 0;

  // Wave & Obstacle director
  private waveQueue: WaveSpawnEntry[] = [];
  private waveTimer = 0;
  private obstacleCooldown = 3.2;
  private waveBannerTimer = 0;
  private waveBannerText: string | null = null;
  private bossWarningTimer = 0;
  private bossWarningText: string | null = null;
  private bossPending = false;
  private bossSpawnDelay = 0;

  // Input state
  private heldKeys = new Set<string>();
  private pointerActive = false;
  private pointerIsTouch = false;
  private pointerTargetX = 450;
  private pointerTargetY = 520;
  private usePointerGuidance = false;

  // Pre-allocated object pools
  private player: RenderPlayer;
  private enemies: SimEnemy[] = [];
  private obstacles: SimObstacle[] = [];
  private pickups: SimPickup[] = [];
  private bullets: SimBullet[] = [];
  private orbs: RenderOrb[] = [];
  private particles: RenderParticle[] = [];
  private boss: SimBoss;
  private empWave: RenderEmpWave = { active: false, x: 0, y: 0, radius: 0, maxRadius: 800, alpha: 0 };

  private hudAccumulator = 0;
  private lastHudKey = '';

  constructor(canvas: HTMLCanvasElement, initialSave: SaveData, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = ctx;
    preloadSprites();
    this.save = initialSave;
    this.stats = computePlayerStats(initialSave);
    this.callbacks = callbacks;

    this.player = {
      x: 450,
      y: 540,
      vx: 0,
      shipId: initialSave.selectedShip,
      hitFlash: 0,
      invulnTimer: 0,
      shieldTimer: 0,
      quickShield: false,
      overdriveTimer: 0,
      laserTimer: 0,
      shortLaserActive: false,
      shortLaserRange: 290,
      recoil: 0,
      grazeFlash: 0,
      orbitalDrones: 0,
      droneAngle: 0,
    };

    this.boss = {
      active: false,
      archetype: 'dreadnought',
      name: '',
      tier: 0,
      x: 450,
      y: -120,
      targetY: 130,
      width: 164,
      height: 82,
      hp: 1000,
      maxHp: 1000,
      phase: 1,
      accent: '#F43F5E',
      secondary: '#FB923C',
      hitFlash: 0,
      telegraph: 0,
      laserAimX: null,
      laserAimX2: null,
      laserActive: false,
      overloadTimer: 0,
      dying: 0,
      age: 0,
      attackTimer: 1.5,
      patternIndex: 0,
      spiralAngle: 0,
      laserDuration: 0,
      stunTimer: 0,
      turrets: [],
    };

    this.initPools();
    this.handleResize();
    const layers = createBackdropLayers(this.width, this.height);
    this.stars = layers.stars;
    this.props = layers.props;
    this.clouds = layers.clouds;

    this.bindEvents();
    this.startLoop();
  }

  private initPools(): void {
    for (let i = 0; i < 56; i++) {
      this.enemies.push({
        id: 0,
        active: false,
        type: 'scout',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 16,
        hp: 20,
        maxHp: 20,
        hitFlash: 0,
        telegraph: 0,
        aimAngle: Math.PI * 0.5,
        dying: 0,
        shielded: false,
        burnTimer: 0,
        lockX: null,
        lockY: null,
        locked: false,
        age: 0,
        baseX: 0,
        targetY: 160,
        fireCooldown: 1,
        windupTimer: 0,
        windupDuration: 0.45,
        lockTimer: 0,
        stunTimer: 0,
        xpBase: 4,
        scoreValue: 100,
        dashDone: false,
        burnDps: 0,
      });
    }

    for (let i = 0; i < 18; i++) {
      this.obstacles.push({
        id: 0,
        active: false,
        kind: 'asteroid',
        destructible: true,
        x: 0,
        y: 0,
        vx: 0,
        vy: 60,
        radius: 26,
        rotation: 0,
        rotSpeed: 0.6,
        hp: 60,
        maxHp: 60,
        hitFlash: 0,
        seed: i,
        isFragment: false,
        vertices: [],
        craters: [],
      });
    }

    for (let i = 0; i < 16; i++) {
      this.pickups.push({
        active: false,
        type: 'medkit',
        x: 0,
        y: 0,
        vy: 72,
        baseX: 0,
        age: 0,
      });
    }

    for (let i = 0; i < 380; i++) {
      this.bullets.push({
        active: false,
        fromPlayer: true,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        radius: 4,
        color: '#38BDF8',
        style: 'bolt',
        angle: -Math.PI * 0.5,
        damage: 10,
        life: 0,
        homing: false,
        turnRate: 0,
        pierceLeft: 0,
        bouncesLeft: 0,
        heavy: false,
        lastHitId: -1,
        grazed: false,
      });
    }

    for (let i = 0; i < 90; i++) {
      this.orbs.push({ active: false, x: 0, y: 0, value: 5, pulled: false, age: 0 });
    }

    for (let i = 0; i < 240; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        color: '#FFFFFF',
        alpha: 1,
        life: 0,
        maxLife: 0.4,
        kind: 'spark',
        rot: 0,
      });
    }
  }

  syncSave(save: SaveData): void {
    this.save = save;
    const effectiveMode =
      this.state === 'playing' || this.state === 'paused' || this.state === 'cardSelect'
        ? this.activeMode
        : save.selectedMode;
    this.stats = computePlayerStats(save, effectiveMode);
    this.player.shipId = save.selectedShip;
    this.specialMaxCharge = SPECIALS[save.selectedSpecial].chargeNeeded;
    soundEngine.setMuted(save.muted);
  }

  setState(next: GameState): void {
    this.state = next;
    if (next !== 'playing') {
      this.clearInputs();
      soundEngine.setAcousticContext({ biome: this.biome, bossActive: false, active: false });
    } else {
      soundEngine.setAcousticContext({
        biome: this.biome,
        bossActive: this.boss.active && this.boss.dying === 0,
        active: true,
      });
    }
  }

  startNewRun(save: SaveData): void {
    this.activeMode = save.selectedMode;
    this.save = save;
    // Pure Survival ignores Hangar upgrades strictly in memory — save.upgrades is never mutated!
    this.stats = computePlayerStats(save, this.activeMode);
    this.player.shipId = save.selectedShip;
    soundEngine.setMuted(save.muted);
    this.clearInputs();

    this.runElapsedMs = 0;
    this.bossRushStage = 1;
    this.cardOfferContext = null;

    this.maxHp = this.stats.maxHp;
    this.hp = this.maxHp;
    this.score = 0;
    this.wave = 1;
    this.runXp = 0;
    this.enemiesDefeated = 0;
    this.bossesDefeated = 0;
    this.specialMaxCharge = SPECIALS[save.selectedSpecial].chargeNeeded;
    this.specialCharge = this.specialMaxCharge * 0.45;
    this.specialActiveTimer = 0;
    this.specialBuffer = 0;
    this.fireCooldown = 0.08;
    this.auxMissileCooldown = 0.55;
    this.obstacleCooldown = 2.8;
    this.hitstop = 0;
    this.trauma = 0;
    this.defeatTimer = -1;

    this.quickShield = false;
    this.overdriveTimer = 0;
    this.magnetTimer = 0;
    this.tempWeaponMode = null;
    this.tempWeaponTimer = 0;
    this.mods = createDefaultRunModifiers();
    this.pendingCardOffer = false;

    this.comboCount = 0;
    this.maxCombo = 0;
    this.grazeCount = 0;
    this.comboDecayTimer = 0;

    this.biome =
      this.activeMode === 'bossRush'
        ? getBossForRushStage(1, save.selectedDifficulty).biome
        : getBiomeForWave(1);
    this.prevBiome = this.biome;
    this.biomeBlend = 1;

    this.player.x = this.width * 0.5;
    this.player.y = this.height * 0.78;
    this.player.vx = 0;
    this.player.hitFlash = 0;
    this.player.invulnTimer = 1.2;
    this.player.shieldTimer = 0;
    this.player.quickShield = false;
    this.player.overdriveTimer = 0;
    this.player.laserTimer = 0;
    this.player.shortLaserActive = false;
    this.player.recoil = 0;
    this.player.grazeFlash = 0;
    this.player.orbitalDrones = 0;
    this.player.droneAngle = 0;

    this.pointerTargetX = this.player.x;
    this.pointerTargetY = this.player.y;
    this.usePointerGuidance = false;

    for (const e of this.enemies) e.active = false;
    for (const o of this.obstacles) o.active = false;
    for (const p of this.pickups) p.active = false;
    for (const b of this.bullets) b.active = false;
    for (const o of this.orbs) o.active = false;
    for (const p of this.particles) p.active = false;
    this.boss.active = false;
    this.empWave.active = false;

    if (this.activeMode === 'bossRush') {
      // Boss Rush: offer a Roguelike tactical card right before Boss 1!
      const firstBoss = getBossForRushStage(1, save.selectedDifficulty);
      this.openCardSelect(`Boss Rush · Chefe 1/${BOSS_ROSTER.length} — ${firstBoss.name}`);
      return;
    }

    this.state = 'playing';
    this.beginWave(1);
    this.emitHud(true);
  }

  private openCardSelect(contextText: string): void {
    this.cardOfferContext = contextText;
    this.pendingCardOffer = false;
    this.state = 'cardSelect';
    this.clearInputs();
    soundEngine.setAcousticContext({ biome: this.biome, bossActive: false, active: false });
    this.callbacks.onStateRequest('cardSelect');
    this.callbacks.onCardChoices(rollRoguelikeCards(this.mods.pickedCards));
    this.emitHud(true);
  }

  selectRoguelikeCard(cardId: RoguelikeCardId): void {
    if (this.state !== 'cardSelect') return;
    this.mods = applyRoguelikeCard(this.mods, cardId);
    soundEngine.playCardSelect();

    // Apply immediate stat adjustments from run cards
    const newMaxHp = Math.max(40, Math.round(this.stats.maxHp * this.mods.maxHpMult));
    this.maxHp = newMaxHp;
    if (this.hp > this.maxHp) {
      this.hp = this.maxHp;
    }
    if (cardId === 'reactiveArmor') {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
      this.quickShield = true;
      this.player.quickShield = true;
    }
    this.player.orbitalDrones = this.mods.orbitalDrones;
    this.pendingCardOffer = false;
    this.cardOfferContext = null;

    this.state = 'playing';
    this.callbacks.onStateRequest('playing');

    if (this.activeMode === 'bossRush') {
      this.beginBossRushStage(this.bossRushStage);
    } else {
      this.beginWave(this.wave + 1);
    }
    this.emitHud(true);
  }

  triggerSpecial(): void {
    if (this.state !== 'playing' || this.defeatTimer >= 0) return;
    this.specialBuffer = 0.14;
  }

  getRunXp(): number {
    return this.runXp;
  }

  clearInputs(): void {
    this.heldKeys.clear();
    this.pointerActive = false;
    this.usePointerGuidance = false;
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
  }

  private getActiveWeaponMode(): WeaponModeId {
    return this.tempWeaponMode ?? this.save.selectedWeapon;
  }

  private bindEvents(): void {
    const parent = this.canvas.parentElement;
    if (parent && typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(parent);
    }
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
  }

  private handleResize(): void {
    const rect = this.canvas.parentElement?.getBoundingClientRect() ?? {
      width: window.innerWidth,
      height: window.innerHeight,
    };
    const nextW = Math.max(320, Math.floor(rect.width));
    const nextH = Math.max(480, Math.floor(rect.height));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    const prevW = this.width || nextW;
    const prevH = this.height || nextH;
    this.width = nextW;
    this.height = nextH;

    this.canvas.width = Math.floor(nextW * this.dpr);
    this.canvas.height = Math.floor(nextH * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (prevW > 0 && prevH > 0) {
      this.player.x = clamp((this.player.x / prevW) * nextW, 28, nextW - 28);
      this.player.y = clamp((this.player.y / prevH) * nextH, 40, nextH - 40);
    }
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space'
    ) {
      if (this.state === 'playing') e.preventDefault();
    }

    if (this.state === 'playing') {
      if (code === 'KeyP' || code === 'Escape') {
        if (!e.repeat) this.callbacks.onStateRequest('paused');
        return;
      }
      if (code === 'Space' && !e.repeat) {
        soundEngine.unlock();
        this.triggerSpecial();
        return;
      }
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        soundEngine.unlock();
        this.usePointerGuidance = false;
        this.heldKeys.add(code);
      }
    } else if (this.state === 'paused') {
      if ((code === 'KeyP' || code === 'Escape') && !e.repeat) {
        this.callbacks.onStateRequest('playing');
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.clearInputs();
  };

  private onVisibilityChange = (): void => {
    if (document.hidden) this.clearInputs();
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (this.state !== 'playing') return;
    soundEngine.unlock();
    this.pointerActive = true;
    this.pointerIsTouch = e.pointerType === 'touch';
    this.usePointerGuidance = true;
    this.updatePointerTarget(e.clientX, e.clientY, this.pointerIsTouch);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.state !== 'playing') return;
    const isTouch = e.pointerType === 'touch';
    if (isTouch) {
      if (!this.pointerActive) return;
      this.updatePointerTarget(e.clientX, e.clientY, true);
    } else if (this.heldKeys.size === 0 && (this.pointerActive || e.target === this.canvas)) {
      this.pointerIsTouch = false;
      this.usePointerGuidance = true;
      this.updatePointerTarget(e.clientX, e.clientY, false);
    }
  };

  private onPointerUp = (): void => {
    this.pointerActive = false;
  };

  private updatePointerTarget(clientX: number, clientY: number, isTouch: boolean): void {
    const rect = this.canvas.getBoundingClientRect();
    const pos = screenToWorld(clientX, clientY, rect, this.width, this.height);
    const verticalOffset = isTouch ? -62 : 0;
    this.pointerTargetX = clamp(pos.x, 26, this.width - 26);
    this.pointerTargetY = clamp(pos.y + verticalOffset, 54, this.height - 34);
  }

  private startLoop(): void {
    this.lastTimestamp = performance.now();
    let idleRenderAccum = 0;
    const tick = (now: number) => {
      const rawDt = Math.max(0, (now - this.lastTimestamp) / 1000);
      this.lastTimestamp = now;
      const dt = Math.min(rawDt, 0.05);

      if (this.state === 'hangar' || this.state === 'paused' || this.state === 'cardSelect') {
        idleRenderAccum += dt;
        if (idleRenderAccum >= 0.25) {
          idleRenderAccum = 0;
          if (this.state === 'hangar') {
            this.update(0.05);
          }
          this.render();
        }
      } else {
        idleRenderAccum = 0;
        this.update(dt);
        this.render();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private update(dt: number): void {
    this.time += dt;

    if (this.state !== 'paused' && this.state !== 'cardSelect') {
      const scrollMult = this.state === 'playing' ? 1.15 : 0.72;
      this.updateBackdrop(dt * scrollMult);
      if (this.biomeBlend < 1) {
        this.biomeBlend = Math.min(1, this.biomeBlend + dt * 0.45);
      }
    }

    if (this.state === 'title' || this.state === 'hangar') {
      this.updateTitleAutopilot(dt);
      this.updateParticles(dt);
      return;
    }

    if (this.state !== 'playing') {
      return;
    }

    // Visual-only timers always tick smoothly even during hitstop
    if (this.trauma > 0) this.trauma = Math.max(0, this.trauma - dt * 2.1);
    if (this.player.hitFlash > 0) this.player.hitFlash = Math.max(0, this.player.hitFlash - dt);
    if (this.boss.hitFlash > 0) this.boss.hitFlash = Math.max(0, this.boss.hitFlash - dt);
    for (const e of this.enemies) {
      if (e.active && e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
    }
    for (const o of this.obstacles) {
      if (o.active && o.hitFlash > 0) o.hitFlash = Math.max(0, o.hitFlash - dt);
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
      return;
    }

    if (this.defeatTimer >= 0) {
      this.defeatTimer -= dt;
      this.updateParticles(dt);
      if (this.defeatTimer <= 0) {
        this.finishRun(false);
      }
      return;
    }

    // Active combat stopwatch (only ticks while actively fighting)
    this.runElapsedMs += dt * 1000;

    this.updateWaveDirector(dt);
    this.updatePlayer(dt);
    this.updateSpecials(dt);
    this.updateObstacles(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateBullets(dt);
    this.updatePickups(dt);
    this.updateOrbs(dt);
    this.updateParticles(dt);

    this.hudAccumulator += dt;
    if (this.hudAccumulator >= 0.08) {
      this.hudAccumulator = 0;
      this.emitHud(false);
    }
  }

  private updateBackdrop(dt: number): void {
    this.scrollOffset += 72 * dt;
    for (const s of this.stars) {
      s.y += s.speed * dt;
      if (s.y > this.height + 14) {
        s.y = -14;
        s.x = Math.random() * this.width;
      }
    }
    for (const p of this.props) {
      p.y += p.speed * dt;
      if (p.y - p.h > this.height + 60) {
        p.y = -p.h - 60;
        p.x = 50 + Math.random() * Math.max(40, this.width - 100);
      }
    }
    for (const cl of this.clouds) {
      cl.y += cl.speed * dt;
      if (cl.y - cl.radius * 1.5 > this.height + 40) {
        cl.y = -cl.radius * 1.6;
        cl.x = Math.random() * this.width;
      }
    }
  }

  private updateTitleAutopilot(dt: number): void {
    const isWide = this.width >= 900;
    const anchorX = isWide ? this.width * 0.72 : this.width * 0.5;
    const anchorY = isWide ? this.height * 0.48 : Math.max(106, this.height * 0.145);
    const targetX = anchorX + Math.sin(this.time * 0.9) * (isWide ? 55 : 46);
    const targetY = anchorY + Math.cos(this.time * 1.35) * (isWide ? 16 : 9);

    const prevX = this.player.x;
    this.player.x += (targetX - this.player.x) * Math.min(1, dt * 4);
    this.player.y += (targetY - this.player.y) * Math.min(1, dt * 4);
    this.player.vx = (this.player.x - prevX) / Math.max(0.001, dt);
    this.player.invulnTimer = 0;
    this.player.shieldTimer = 0;
    this.player.quickShield = false;
    this.player.overdriveTimer = 0;
    this.player.laserTimer = 0;
    this.player.shortLaserActive = false;

    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = 0.045;
      const glow = SHIPS[this.player.shipId].glowColor;
      this.spawnParticle(this.player.x - 7, this.player.y + 20, (Math.random() - 0.5) * 16, 120, 2.6, glow, 0.35, 'trail');
      this.spawnParticle(this.player.x + 7, this.player.y + 20, (Math.random() - 0.5) * 16, 120, 2.6, glow, 0.35, 'trail');
    }
  }

  private beginBossRushStage(stage: number): void {
    this.bossRushStage = stage;
    this.wave = stage;
    this.waveTimer = 0;
    this.waveQueue = [];
    this.bossPending = true;
    this.bossSpawnDelay = 0;

    const info = getBossForRushStage(stage, this.save.selectedDifficulty);
    if (info.biome !== this.biome) {
      this.prevBiome = this.biome;
      this.biome = info.biome;
      this.biomeBlend = 0;
    }

    if (this.mods.reactiveShieldEachWave) {
      this.quickShield = true;
      this.player.quickShield = true;
    }

    // Clear residual enemy bullets between bosses
    for (const b of this.bullets) {
      if (b.active && !b.fromPlayer) b.active = false;
    }

    soundEngine.setAcousticContext({ biome: this.biome, bossActive: true, active: true });
    this.waveBannerText = `CHEFE ${stage}/${BOSS_ROSTER.length} · ${info.name.toUpperCase()}`;
    this.waveBannerTimer = 2.2;
    this.emitHud(true);
  }

  private beginWave(waveNum: number): void {
    this.wave = waveNum;
    this.waveTimer = 0;
    this.waveQueue = generateWavePlan(waveNum, this.save.selectedDifficulty);
    this.bossPending = isBossWave(waveNum);
    this.bossSpawnDelay = 0;

    // Trigger smooth biome transition whenever wave enters a new sector!
    const nextBiome = getBiomeForWave(waveNum);
    const biomeChanged = nextBiome !== this.biome;
    if (biomeChanged) {
      this.prevBiome = this.biome;
      this.biome = nextBiome;
      this.biomeBlend = 0;
    }

    if (this.mods.reactiveShieldEachWave) {
      this.quickShield = true;
      this.player.quickShield = true;
    }

    soundEngine.setAcousticContext({ biome: this.biome, bossActive: false, active: true });

    const sectorTag = BIOMES[this.biome].name.toUpperCase();
    this.waveBannerText = this.bossPending
      ? `ONDA ${waveNum} · ALERTA DE CHEFE`
      : `ONDA ${waveNum} · ${sectorTag}`;
    this.waveBannerTimer = 2.6;
    this.emitHud(true);
  }

  private updateWaveDirector(dt: number): void {
    this.waveTimer += dt;
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      if (this.waveBannerTimer === 0) this.waveBannerText = null;
    }
    if (this.bossWarningTimer > 0) {
      this.bossWarningTimer = Math.max(0, this.bossWarningTimer - dt);
      if (this.bossWarningTimer === 0) this.bossWarningText = null;
    }

    // Dedicated Boss Rush director: pure boss-to-boss sequence with pre-boss cards & small heal
    if (this.activeMode === 'bossRush') {
      if (this.bossPending && !this.boss.active) {
        if (this.bossSpawnDelay === 0) {
          const info = getBossForRushStage(this.bossRushStage, this.save.selectedDifficulty);
          this.bossWarningText = `CHEFE ${this.bossRushStage}/${BOSS_ROSTER.length} · ${info.name.toUpperCase()}`;
          this.bossWarningTimer = 2.0;
          soundEngine.playBossWarning();
          this.emitHud(true);
        }
        this.bossSpawnDelay += dt;
        if (this.bossSpawnDelay >= 1.35) {
          this.bossPending = false;
          this.spawnBoss();
        }
        return;
      }

      if (!this.bossPending && !this.boss.active && this.pendingCardOffer) {
        this.pendingCardOffer = false;
        // Clear lingering swarm drones from Carrier boss before next stage
        for (const e of this.enemies) e.active = false;
        for (const b of this.bullets) {
          if (b.active && !b.fromPlayer) b.active = false;
        }
        this.bossRushStage += 1;
        // Small health recovery before next boss!
        const healAmt = Math.round(this.maxHp * 0.22);
        this.hp = Math.min(this.maxHp, this.hp + healAmt);
        const nextInfo = getBossForRushStage(this.bossRushStage, this.save.selectedDifficulty);
        this.openCardSelect(
          `Boss Rush · Chefe ${this.bossRushStage}/${BOSS_ROSTER.length} — ${nextInfo.name} (+22% Vida)`,
        );
      }
      return;
    }

    // Periodic battlefield obstacle spawning (paused during boss battles)
    this.obstacleCooldown -= dt;
    if (this.obstacleCooldown <= 0 && !this.boss.active) {
      this.spawnBattleObstacle();
      this.obstacleCooldown = Math.max(2.4, 5.0 - this.wave * 0.18) + Math.random() * 1.4;
    }

    while (this.waveQueue.length > 0 && this.waveTimer >= this.waveQueue[0].delay) {
      const entry = this.waveQueue.shift()!;
      this.spawnFormation(entry);
    }

    const aliveEnemies = this.countAliveEnemies();

    if (this.bossPending && !this.boss.active && this.waveQueue.length === 0 && aliveEnemies === 0) {
      if (this.bossSpawnDelay === 0) {
        const info = getBossForWave(this.wave, this.save.selectedDifficulty);
        this.bossWarningText = `CHEFE DETECTADO · ${info.name.toUpperCase()}`;
        this.bossWarningTimer = 2.6;
        soundEngine.playBossWarning();
        this.emitHud(true);
      }
      this.bossSpawnDelay += dt;
      if (this.bossSpawnDelay >= 1.9) {
        this.bossPending = false;
        this.spawnBoss();
      }
      return;
    }

    if (!this.bossPending && !this.boss.active && this.waveQueue.length === 0 && aliveEnemies === 0) {
      // Offer Roguelike 3-Card Selection on mode cadence (Arcade: after boss / every 3 waves; Pure Survival: every 2 waves!)
      if (this.pendingCardOffer || shouldOfferCardAfterWave(this.activeMode, this.wave)) {
        const ctxLabel =
          this.activeMode === 'pureSurvival'
            ? `Onda ${this.wave} Concluída · Sobrevivência Pura`
            : `Chefe da Onda ${this.wave} Derrotado · Melhoria Temporária`;
        this.openCardSelect(ctxLabel);
        return;
      }

      const healFrac = this.save.selectedDifficulty === 'impossible' ? 0.03 : 0.1;
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * healFrac));
      this.beginWave(this.wave + 1);
    }
  }

  private spawnBattleObstacle(): void {
    const activeCount = this.obstacles.filter((o) => o.active && !o.isFragment).length;
    if (activeCount >= 3) return;

    const existingXs = this.obstacles.filter((o) => o.active).map((o) => o.x);
    const radius = 24 + Math.random() * 12;
    const x = pickSafeObstacleX(this.width, radius, existingXs, Math.random());

    // 72% destructible rocks/asteroids, 28% indestructible armored rotating debris
    const destructible = Math.random() < 0.72;
    const kind: ObstacleKind = !destructible
      ? 'debris'
      : this.biome === 'canyon'
        ? 'rock'
        : 'asteroid';

    this.createObstacle(kind, destructible, x, -radius - 20, (Math.random() - 0.5) * 26, 68 + Math.random() * 34, radius, false);
  }

  private createObstacle(
    kind: ObstacleKind,
    destructible: boolean,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    isFragment: boolean,
  ): void {
    const slot = this.obstacles.find((o) => !o.active);
    if (!slot) return;

    const diff = DIFFICULTIES[this.save.selectedDifficulty];
    const verts: Array<{ angle: number; dist: number }> = [];
    const sides = isFragment ? 7 : 9;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      verts.push({ angle: a, dist: radius * (0.78 + Math.random() * 0.28) });
    }
    const craters: Array<{ ox: number; oy: number; r: number }> = [];
    const craterCount = isFragment ? 1 : 3;
    for (let i = 0; i < craterCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = radius * (0.18 + Math.random() * 0.34);
      craters.push({ ox: Math.cos(a) * d, oy: Math.sin(a) * d, r: radius * (0.16 + Math.random() * 0.14) });
    }

    slot.id = this.nextEntityId++;
    slot.active = true;
    slot.kind = kind;
    slot.destructible = destructible;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.radius = radius;
    slot.rotation = Math.random() * Math.PI * 2;
    slot.rotSpeed = (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 1.15);
    slot.maxHp = isFragment ? Math.round(32 * diff.enemyHpMult) : Math.round(92 * diff.enemyHpMult);
    slot.hp = slot.maxHp;
    slot.hitFlash = 0;
    slot.seed = Math.random() * 100;
    slot.isFragment = isFragment;
    slot.vertices = verts;
    slot.craters = craters;
  }

  private updateObstacles(dt: number): void {
    const diff = DIFFICULTIES[this.save.selectedDifficulty];

    for (const obs of this.obstacles) {
      if (!obs.active) continue;
      obs.x += obs.vx * dt;
      obs.y += obs.vy * dt;
      obs.rotation += obs.rotSpeed * dt;

      if (obs.x < obs.radius && obs.vx < 0) obs.vx *= -1;
      if (obs.x > this.width - obs.radius && obs.vx > 0) obs.vx *= -1;
      if (obs.y > this.height + obs.radius + 45) {
        obs.active = false;
        continue;
      }

      // Collision with player aircraft
      if (circlesOverlap(obs.x, obs.y, obs.radius * 0.85, this.player.x, this.player.y, this.stats.hitboxRadius)) {
        if (this.player.shieldTimer > 0) {
          if (obs.destructible) {
            this.destroyObstacle(obs);
          } else {
            obs.vx = (obs.x >= this.player.x ? 1 : -1) * 140;
            soundEngine.playClang();
          }
        } else {
          this.damagePlayer(Math.round((obs.isFragment ? 16 : 24) * diff.enemyDamageMult));
          if (obs.destructible) {
            this.destroyObstacle(obs);
          }
        }
      }
    }
  }

  private damageObstacle(obs: SimObstacle, amount: number, isHeavy: boolean): void {
    if (!obs.active) return;
    if (!obs.destructible) {
      obs.hitFlash = 0.04;
      soundEngine.playClang();
      return;
    }
    // Heavy / piercing / special shots deal bonus structural damage to rocks/asteroids
    const eff = isHeavy ? amount * 1.55 : amount * 0.72;
    obs.hp -= eff;
    obs.hitFlash = 0.05;
    soundEngine.playHit();

    if (obs.hp <= 0) {
      this.destroyObstacle(obs);
    }
  }

  private destroyObstacle(obs: SimObstacle): void {
    obs.active = false;
    this.score += obs.isFragment ? 60 : 140;
    soundEngine.playExplosion(obs.isFragment ? 'light' : 'heavy');
    this.addTrauma(obs.isFragment ? 0.1 : 0.22);

    const shardCol = obs.kind === 'rock' ? '#A87654' : '#94A3B8';
    for (let i = 0; i < (obs.isFragment ? 8 : 14); i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      this.spawnParticle(obs.x, obs.y, Math.cos(a) * spd, Math.sin(a) * spd, 4 + Math.random() * 4, shardCol, 0.45 + Math.random() * 0.25, 'shard');
    }
    this.spawnRing(obs.x, obs.y, '#FDBA74', obs.radius * 1.2);

    // Larger rocks break into 2 smaller spinning fragments!
    if (!obs.isFragment && obs.radius >= 23) {
      const subR = Math.max(12, obs.radius * 0.52);
      this.createObstacle(obs.kind, true, obs.x - 12, obs.y, -55 - Math.random() * 35, obs.vy * 1.15, subR, true);
      this.createObstacle(obs.kind, true, obs.x + 12, obs.y, 55 + Math.random() * 35, obs.vy * 1.15, subR, true);
    }

    // Chance to drop XP or consumable capsule
    if (Math.random() < 0.34) {
      this.maybeSpawnPickup(obs.x, obs.y, 1.0);
    } else {
      this.spawnOrb(obs.x, obs.y, calculateXpReward(5, this.save.selectedDifficulty, this.activeMode));
    }
  }

  private spawnFormation(entry: WaveSpawnEntry): void {
    const margin = 52;
    const usableW = Math.max(120, this.width - margin * 2);

    for (let i = 0; i < entry.count; i++) {
      const frac = entry.count === 1 ? 0.5 : i / (entry.count - 1);
      let x = margin + frac * usableW;
      let y = -36 - i * 24;

      if (entry.formation === 'vee') {
        const centerDist = Math.abs(frac - 0.5) * 2;
        y = -32 - centerDist * 64;
      } else if (entry.formation === 'flank') {
        x = i % 2 === 0 ? margin + 20 + i * 22 : this.width - margin - 20 - i * 22;
        y = -36 - Math.floor(i / 2) * 44;
      } else if (entry.formation === 'stagger') {
        x = margin + ((i * 0.37 + 0.15) % 0.85) * usableW;
        y = -34 - i * 38;
      }

      this.spawnEnemy(entry.type, clamp(x, 36, this.width - 36), y);
    }
  }

  private spawnEnemy(type: EnemyType, x: number, y: number): void {
    const slot = this.enemies.find((e) => !e.active);
    if (!slot) return;

    const diff = DIFFICULTIES[this.save.selectedDifficulty];
    const waveHpScale = 1 + (this.wave - 1) * diff.waveHpGrowth;
    const waveSpdScale = 1 + (this.wave - 1) * diff.waveSpeedGrowth;

    // Reduced common XP slightly so upgrades require multiple strategic runs; bosses carry huge XP!
    const baseStats: Record<
      EnemyType,
      { hp: number; radius: number; vy: number; xp: number; score: number; cd: number }
    > = {
      scout: { hp: 26, radius: 16, vy: 132, xp: 4, score: 100, cd: 1.75 },
      striker: { hp: 54, radius: 19, vy: 95, xp: 7, score: 220, cd: 2.0 },
      kamikaze: { hp: 36, radius: 16, vy: 220, xp: 6, score: 240, cd: 99 },
      support: { hp: 92, radius: 22, vy: 76, xp: 11, score: 340, cd: 3.4 },
      sniper: { hp: 62, radius: 18, vy: 110, xp: 10, score: 320, cd: 2.2 },
      bomber: { hp: 145, radius: 28, vy: 58, xp: 14, score: 420, cd: 2.5 },
      cruiser: { hp: 235, radius: 30, vy: 46, xp: 18, score: 560, cd: 2.6 },
    };

    const spec = baseStats[type];
    slot.id = this.nextEntityId++;
    slot.active = true;
    slot.type = type;
    slot.x = x;
    slot.y = y;
    slot.baseX = x;
    slot.vx = 0;
    slot.vy = spec.vy * diff.enemySpeedMult * waveSpdScale;
    slot.radius = spec.radius;
    slot.maxHp = Math.round(spec.hp * waveHpScale * diff.enemyHpMult);
    slot.hp = slot.maxHp;
    slot.hitFlash = 0;
    slot.telegraph = 0;
    slot.aimAngle = Math.PI * 0.5;
    slot.dying = 0;
    slot.shielded = false;
    slot.burnTimer = 0;
    slot.burnDps = 0;
    slot.lockX = null;
    slot.lockY = null;
    slot.locked = false;
    slot.age = Math.random() * 2;
    slot.targetY =
      type === 'sniper'
        ? clamp(this.height * (0.11 + Math.random() * 0.08), 68, 128)
        : type === 'support' || type === 'cruiser'
          ? clamp(this.height * (0.2 + Math.random() * 0.14), 108, 220)
          : clamp(this.height * (0.16 + Math.random() * 0.18), 96, this.height * 0.36);
    slot.fireCooldown = (0.65 + Math.random() * 0.85) / diff.enemyFireRateMult;
    slot.windupTimer = 0;
    slot.windupDuration =
      type === 'sniper'
        ? 1.15
        : type === 'kamikaze'
          ? 0.65
          : type === 'cruiser' || type === 'bomber'
            ? 0.62
            : 0.42;
    slot.lockTimer = 0;
    slot.stunTimer = 0;
    slot.xpBase = spec.xp;
    slot.scoreValue = spec.score;
    slot.dashDone = false;
  }

  private spawnBoss(): void {
    const info =
      this.activeMode === 'bossRush'
        ? getBossForRushStage(this.bossRushStage, this.save.selectedDifficulty)
        : getBossForWave(this.wave, this.save.selectedDifficulty);
    const w = Math.min(212, this.width * 0.5);
    this.boss.active = true;
    this.boss.archetype = info.archetype;
    this.boss.name = info.name;
    this.boss.tier = info.tier;
    this.boss.x = this.width * 0.5;
    this.boss.y = -125;
    this.boss.targetY = clamp(this.height * 0.17, 102, 156);
    this.boss.width = w;
    this.boss.height = info.archetype === 'fortress' ? 96 : 86;
    this.boss.maxHp = info.maxHp;
    this.boss.hp = info.maxHp;
    this.boss.phase = 1;
    this.boss.accent = info.accent;
    this.boss.secondary = info.secondary;
    this.boss.hitFlash = 0;
    this.boss.telegraph = 0;
    this.boss.laserAimX = null;
    this.boss.laserAimX2 = null;
    this.boss.laserActive = false;
    this.boss.overloadTimer = 0;
    this.boss.dying = 0;
    this.boss.age = 0;
    this.boss.attackTimer = 1.25;
    this.boss.patternIndex = 0;
    this.boss.spiralAngle = 0;
    this.boss.laserDuration = 0;
    this.boss.stunTimer = 0;

    // 1. Encouraçado Celeste: 2 destructible lateral gun turrets!
    // 2. Nave Mãe Enxame: 2 twin wing emitters
    // 3. Fortaleza Orbital: 4 orbital defense turrets
    const turretHp = Math.round(info.maxHp * 0.24);
    if (info.archetype === 'dreadnought') {
      this.boss.turrets = [
        { ox: -w * 0.34, oy: 18, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: true, destroyed: false, hitFlash: 0 },
        { ox: w * 0.34, oy: 18, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: true, destroyed: false, hitFlash: 0 },
      ];
    } else if (info.archetype === 'carrier') {
      this.boss.turrets = [
        { ox: -w * 0.22, oy: 24, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: false, destroyed: false, hitFlash: 0 },
        { ox: w * 0.22, oy: 24, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: false, destroyed: false, hitFlash: 0 },
      ];
    } else {
      this.boss.turrets = [
        { ox: -w * 0.33, oy: -12, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: true, destroyed: false, hitFlash: 0 },
        { ox: w * 0.33, oy: -12, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: true, destroyed: false, hitFlash: 0 },
        { ox: -w * 0.24, oy: 24, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: false, destroyed: false, hitFlash: 0 },
        { ox: w * 0.24, oy: 24, angle: Math.PI * 0.5, recoil: 0, hp: turretHp, maxHp: turretHp, destructible: false, destroyed: false, hitFlash: 0 },
      ];
    }

    // Activate expansive spatial boss reverb in Web Audio
    soundEngine.setAcousticContext({ biome: this.biome, bossActive: true, active: true });
    this.emitHud(true);
  }

  private getEffectiveDamage(): number {
    return this.stats.damage * this.mods.damageMult;
  }

  private updatePlayer(dt: number): void {
    const prevX = this.player.x;

    // Tick active temporary buffs & Graze/Combo decay
    if (this.overdriveTimer > 0) this.overdriveTimer = Math.max(0, this.overdriveTimer - dt);
    if (this.magnetTimer > 0) this.magnetTimer = Math.max(0, this.magnetTimer - dt);
    if (this.tempWeaponTimer > 0) {
      this.tempWeaponTimer = Math.max(0, this.tempWeaponTimer - dt);
      if (this.tempWeaponTimer === 0) {
        this.tempWeaponMode = null;
      }
    }
    if (this.player.grazeFlash > 0) {
      this.player.grazeFlash = Math.max(0, this.player.grazeFlash - dt);
    }
    if (this.comboCount > 0) {
      this.comboDecayTimer -= dt;
      if (this.comboDecayTimer <= 0) {
        this.comboCount = 0;
        this.emitHud(false);
      }
    }

    this.player.quickShield = this.quickShield;
    this.player.overdriveTimer = this.overdriveTimer;
    this.player.orbitalDrones = this.mods.orbitalDrones;

    // Spin & collide Roguelike Orbital Drones!
    if (this.mods.orbitalDrones > 0) {
      this.player.droneAngle += dt * 3.1;
      this.updateOrbitalDrones(dt);
    }

    const effSpeed = this.stats.speed * this.mods.speedMult;
    let ix = 0;
    let iy = 0;
    if (this.heldKeys.has('KeyA') || this.heldKeys.has('ArrowLeft')) ix -= 1;
    if (this.heldKeys.has('KeyD') || this.heldKeys.has('ArrowRight')) ix += 1;
    if (this.heldKeys.has('KeyW') || this.heldKeys.has('ArrowUp')) iy -= 1;
    if (this.heldKeys.has('KeyS') || this.heldKeys.has('ArrowDown')) iy += 1;

    if (ix !== 0 || iy !== 0) {
      const len = Math.hypot(ix, iy);
      this.player.x += (ix / len) * effSpeed * dt;
      this.player.y += (iy / len) * effSpeed * dt;
    } else if (this.usePointerGuidance) {
      const followRate = this.pointerIsTouch ? 24 : 16;
      const alpha = 1 - Math.exp(-followRate * dt);
      this.player.x += (this.pointerTargetX - this.player.x) * alpha;
      this.player.y += (this.pointerTargetY - this.player.y) * alpha;
    }

    this.player.x = clamp(this.player.x, 24, this.width - 24);
    this.player.y = clamp(this.player.y, 48, this.height - 32);
    this.player.vx = (this.player.x - prevX) / Math.max(0.001, dt);

    if (this.player.invulnTimer > 0) {
      this.player.invulnTimer = Math.max(0, this.player.invulnTimer - dt);
    }
    if (this.player.recoil > 0) {
      this.player.recoil = Math.max(0, this.player.recoil - dt * 22);
    }

    // Engine contrail particles
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = 0.04;
      const glow = this.overdriveTimer > 0 ? '#FBBF24' : SHIPS[this.player.shipId].glowColor;
      this.spawnParticle(this.player.x - 7, this.player.y + 20, (Math.random() - 0.5) * 20, 145, 2.5, glow, 0.25, 'trail');
      this.spawnParticle(this.player.x + 7, this.player.y + 20, (Math.random() - 0.5) * 20, 145, 2.5, glow, 0.25, 'trail');
    }

    if (this.specialActiveTimer <= 0) {
      this.specialCharge = Math.min(this.specialMaxCharge, this.specialCharge + dt * 3.8);
    }

    // Primary Continuous Weapon Mode Logic
    const mode = this.getActiveWeaponMode();
    const rateMult = (this.overdriveTimer > 0 ? 1.75 : 1.0) * this.mods.fireRateMult;

    if (mode === 'shortLaser') {
      this.player.shortLaserActive = true;
      this.player.shortLaserRange = Math.min(310, this.height * 0.44);
      this.applyShortLaserDamage(dt, rateMult);
    } else {
      this.player.shortLaserActive = false;
      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        this.firePlayerWeapons(mode);
        const modeCdMult = mode === 'piercing' ? 1.25 : 1.0;
        this.fireCooldown = modeCdMult / Math.max(1, this.stats.fireRate * rateMult);
      }

      if (mode === 'auxMissiles') {
        this.auxMissileCooldown -= dt * rateMult;
        if (this.auxMissileCooldown <= 0) {
          this.auxMissileCooldown = 0.72;
          const dmg = this.getEffectiveDamage();
          for (const side of [-1, 1]) {
            this.spawnBullet(
              true,
              this.player.x + side * 18,
              this.player.y + 2,
              side * 150,
              -310,
              5.5,
              dmg * 1.15,
              '#F59E0B',
              'missile',
              true,
              0,
              true,
            );
          }
        }
      }
    }
  }

  private updateOrbitalDrones(dt: number): void {
    const orbitR = 46;
    const count = this.mods.orbitalDrones;
    const droneDps = this.getEffectiveDamage() * 7.5;

    for (let i = 0; i < count; i++) {
      const a = this.player.droneAngle + (i / count) * Math.PI * 2;
      const dx = this.player.x + Math.cos(a) * orbitR;
      const dy = this.player.y + Math.sin(a) * orbitR;

      // Block enemy bullets touching the drone
      for (const b of this.bullets) {
        if (!b.active || b.fromPlayer) continue;
        if (circlesOverlap(dx, dy, 13, b.x, b.y, b.radius)) {
          b.active = false;
          this.spawnBurst(b.x, b.y, '#2DD4BF', 4, 110);
          soundEngine.playClang();
        }
      }

      // Deal contact damage to nearby enemies
      for (const e of this.enemies) {
        if (!e.active || e.dying > 0) continue;
        if (circlesOverlap(dx, dy, 14, e.x, e.y, e.radius)) {
          this.damageEnemy(e, droneDps * dt, false);
        }
      }
    }
  }

  private applyShortLaserDamage(dt: number, rateMult: number): void {
    const beamHalfW = 16;
    const minY = this.player.y - 24 - this.player.shortLaserRange;
    const dps = this.getEffectiveDamage() * this.stats.fireRate * 1.22 * rateMult;

    for (const e of this.enemies) {
      if (!e.active || e.dying > 0) continue;
      if (e.y <= this.player.y && e.y >= minY && Math.abs(e.x - this.player.x) <= beamHalfW + e.radius) {
        this.damageEnemy(e, dps * dt, false, true);
        if (Math.random() < 0.35) {
          this.spawnParticle(e.x, e.y, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 2.8, '#5EEAD4', 0.2, 'spark');
        }
      }
    }
    for (const obs of this.obstacles) {
      if (!obs.active) continue;
      if (obs.y <= this.player.y && obs.y >= minY && Math.abs(obs.x - this.player.x) <= beamHalfW + obs.radius) {
        this.damageObstacle(obs, dps * dt, true);
      }
    }
    if (this.boss.active && this.boss.dying === 0) {
      if (
        this.boss.y <= this.player.y &&
        this.boss.y + this.boss.height * 0.5 >= minY &&
        Math.abs(this.boss.x - this.player.x) <= beamHalfW + this.boss.width * 0.45
      ) {
        this.damageBossAt(this.player.x, this.boss.y + 18, dps * 0.9 * dt);
      }
    }
  }

  private firePlayerWeapons(mode: WeaponModeId): void {
    const dmg = this.getEffectiveDamage();
    const px = this.player.x;
    const py = this.player.y - 20;

    if (mode === 'spread') {
      this.player.recoil = 2.0;
      soundEngine.playShot('spread');
      const angles = this.overdriveTimer > 0 ? [-0.34, -0.17, 0, 0.17, 0.34] : [-0.24, 0, 0.24];
      for (const a of angles) {
        const vx = Math.sin(a) * 840;
        const vy = -Math.cos(a) * 840;
        this.spawnBullet(true, px, py, vx, vy, 4.8, dmg * 0.72, '#38BDF8', 'bolt', false, 0, false);
      }
      return;
    }

    if (mode === 'piercing') {
      this.player.recoil = 3.0;
      soundEngine.playShot('heavy');
      this.spawnBullet(true, px, py - 6, 0, -1080, 6, dmg * 1.42, '#FB7185', 'piercing', false, 4, true);
      return;
    }

    if (mode === 'auxMissiles') {
      this.player.recoil = 1.6;
      soundEngine.playShot('twin');
      this.spawnBullet(true, px - 9, py + 4, 0, -850, 4.4, dmg * 0.62, '#FBBF24', 'bolt', false, 0, false);
      this.spawnBullet(true, px + 9, py + 4, 0, -850, 4.4, dmg * 0.62, '#FBBF24', 'bolt', false, 0, false);
      return;
    }

    const pattern = this.stats.weaponPattern;
    const color = this.overdriveTimer > 0 ? '#FBBF24' : SHIPS[this.player.shipId].glowColor;
    this.player.recoil = pattern === 'heavy' ? 3.2 : 1.6;
    soundEngine.playShot(pattern);

    if (pattern === 'twin') {
      this.spawnBullet(true, px - 10, py + 4, 0, -820, 4.5, dmg * 0.65, color, 'bolt', false, 0, false);
      this.spawnBullet(true, px + 10, py + 4, 0, -820, 4.5, dmg * 0.65, color, 'bolt', false, 0, false);
    } else if (pattern === 'rapid') {
      this.spawnBullet(true, px, py - 4, 0, -940, 4, dmg * 0.72, color, 'bolt', false, 0, false);
      this.spawnBullet(true, px - 12, py + 8, -28, -900, 3.5, dmg * 0.45, color, 'bolt', false, 0, false);
      this.spawnBullet(true, px + 12, py + 8, 28, -900, 3.5, dmg * 0.45, color, 'bolt', false, 0, false);
    } else if (pattern === 'heavy') {
      this.spawnBullet(true, px - 13, py + 2, 0, -730, 6.5, dmg * 0.85, color, 'heavy', false, 0, true);
      this.spawnBullet(true, px + 13, py + 2, 0, -730, 6.5, dmg * 0.85, color, 'heavy', false, 0, true);
    } else {
      this.spawnBullet(true, px, py - 4, 0, -860, 5, dmg * 0.75, color, 'bolt', false, 0, false);
      this.spawnBullet(true, px - 12, py + 4, -125, -830, 4.5, dmg * 0.6, color, 'bolt', false, 0, false);
      this.spawnBullet(true, px + 12, py + 4, 125, -830, 4.5, dmg * 0.6, color, 'bolt', false, 0, false);
    }
  }

  private updateSpecials(dt: number): void {
    if (this.specialBuffer > 0) {
      this.specialBuffer = Math.max(0, this.specialBuffer - dt);
      if (this.specialCharge >= this.specialMaxCharge && this.specialActiveTimer <= 0) {
        this.activateSpecial();
        this.specialBuffer = 0;
      }
    }

    if (this.specialActiveTimer > 0) {
      this.specialActiveTimer = Math.max(0, this.specialActiveTimer - dt);
    }

    const effDmg = this.getEffectiveDamage();

    if (this.player.shieldTimer > 0) {
      this.player.shieldTimer = Math.max(0, this.player.shieldTimer - dt);
      for (const b of this.bullets) {
        if (!b.active || b.fromPlayer) continue;
        if (circlesOverlap(this.player.x, this.player.y, 44, b.x, b.y, b.radius)) {
          b.active = false;
          this.spawnBurst(b.x, b.y, '#7DD3FC', 4, 110);
        }
      }
      for (const e of this.enemies) {
        if (!e.active || e.dying > 0) continue;
        if (circlesOverlap(this.player.x, this.player.y, 46, e.x, e.y, e.radius)) {
          this.damageEnemy(e, effDmg * 8 * dt, false, true, true);
        }
      }
    }

    if (this.player.laserTimer > 0) {
      this.player.laserTimer = Math.max(0, this.player.laserTimer - dt);
      const beamHalfW = 28;
      const dps = effDmg * 14;
      for (const e of this.enemies) {
        if (!e.active || e.dying > 0) continue;
        if (e.y < this.player.y && Math.abs(e.x - this.player.x) <= beamHalfW + e.radius) {
          this.damageEnemy(e, dps * dt, false, true, true);
          if (Math.random() < 0.35) {
            this.spawnParticle(e.x, e.y, (Math.random() - 0.5) * 140, (Math.random() - 0.5) * 140, 3, '#FDA4AF', 0.22, 'spark');
          }
        }
      }
      for (const obs of this.obstacles) {
        if (!obs.active || !obs.destructible) continue;
        if (obs.y < this.player.y && Math.abs(obs.x - this.player.x) <= beamHalfW + obs.radius) {
          this.damageObstacle(obs, dps * dt, true);
        }
      }
      if (this.boss.active && this.boss.dying === 0) {
        if (this.boss.y < this.player.y && Math.abs(this.boss.x - this.player.x) <= beamHalfW + this.boss.width * 0.45) {
          this.damageBossAt(this.player.x, this.boss.y + 18, dps * 0.85 * dt);
        }
      }
    }

    if (this.empWave.active) {
      this.empWave.radius += 1150 * dt;
      this.empWave.alpha = Math.max(0, 1 - this.empWave.radius / this.empWave.maxRadius);
      for (const b of this.bullets) {
        if (!b.active || b.fromPlayer) continue;
        if (circlesOverlap(this.empWave.x, this.empWave.y, this.empWave.radius, b.x, b.y, b.radius)) {
          b.active = false;
          this.spawnParticle(b.x, b.y, 0, 0, 5, '#C4B5FD', 0.25, 'spark');
          if (Math.random() < 0.22) this.spawnOrb(b.x, b.y, 2);
        }
      }
      if (this.empWave.radius >= this.empWave.maxRadius) {
        this.empWave.active = false;
      }
    }
  }

  private activateSpecial(): void {
    const id = this.save.selectedSpecial;
    const cfg = SPECIALS[id];
    const effDmg = this.getEffectiveDamage();
    this.specialCharge = 0;
    this.specialActiveMax = cfg.duration;
    this.specialActiveTimer = cfg.duration;
    soundEngine.playSpecial(id);
    this.addTrauma(0.32);

    if (id === 'shield') {
      this.player.shieldTimer = cfg.duration;
      this.spawnRing(this.player.x, this.player.y, '#38BDF8', 48);
    } else if (id === 'laser') {
      this.player.laserTimer = cfg.duration;
      this.addTrauma(0.42);
    } else if (id === 'missiles') {
      const count = 14;
      for (let i = 0; i < count; i++) {
        const spreadAngle = -Math.PI * 0.5 + (i / (count - 1) - 0.5) * 1.9;
        const speed = 360 + (i % 3) * 45;
        this.spawnBullet(
          true,
          this.player.x,
          this.player.y - 8,
          Math.cos(spreadAngle) * speed,
          Math.sin(spreadAngle) * speed,
          6,
          effDmg * 2.1,
          '#F59E0B',
          'missile',
          true,
          0,
          true,
        );
      }
      this.spawnRing(this.player.x, this.player.y, '#F59E0B', 38);
    } else if (id === 'emp') {
      this.empWave.active = true;
      this.empWave.x = this.player.x;
      this.empWave.y = this.player.y;
      this.empWave.radius = 24;
      this.empWave.maxRadius = Math.hypot(this.width, this.height) * 0.95;
      this.empWave.alpha = 1;
      this.hitstop = 0.04;

      for (const e of this.enemies) {
        if (!e.active || e.dying > 0) continue;
        e.stunTimer = 2.0;
        this.damageEnemy(e, effDmg * 3.2, true, true);
      }
      for (const obs of this.obstacles) {
        if (obs.active && obs.destructible) {
          this.destroyObstacle(obs);
        }
      }
      if (this.boss.active && this.boss.dying === 0) {
        this.boss.stunTimer = 1.2;
        this.damageBoss(effDmg * 4.5);
      }
    }

    this.emitHud(true);
  }

  private updateEnemies(dt: number): void {
    const diff = DIFFICULTIES[this.save.selectedDifficulty];
    const waveSpdScale = 1 + (this.wave - 1) * diff.waveSpeedGrowth;

    // Pass 1: Recompute Support Energy Shield Aura (165px radius protects non-support allies)
    for (const e of this.enemies) {
      e.shielded = false;
    }
    for (const sup of this.enemies) {
      if (!sup.active || sup.dying > 0 || sup.type !== 'support') continue;
      for (const ally of this.enemies) {
        if (!ally.active || ally.dying > 0 || ally === sup || ally.type === 'support') continue;
        const dx = ally.x - sup.x;
        const dy = ally.y - sup.y;
        if (dx * dx + dy * dy <= 165 * 165) {
          ally.shielded = true;
        }
      }
    }

    let activeAttackers = 0;
    for (const e of this.enemies) {
      if (e.active && e.dying === 0 && e.windupTimer > 0) activeAttackers++;
    }
    const maxConcurrentAttackers =
      this.save.selectedDifficulty === 'impossible'
        ? 7
        : this.save.selectedDifficulty === 'hard'
          ? 5
          : 3;

    for (const e of this.enemies) {
      if (!e.active) continue;

      if (e.dying > 0) {
        e.dying -= dt * 3.4;
        if (e.dying <= 0) e.active = false;
        continue;
      }

      // Incendiary DoT burn tick
      if (e.burnTimer > 0) {
        e.burnTimer = Math.max(0, e.burnTimer - dt);
        if (Math.random() < 0.28) {
          this.spawnParticle(
            e.x + (Math.random() - 0.5) * e.radius,
            e.y + (Math.random() - 0.5) * e.radius,
            (Math.random() - 0.5) * 40,
            -45,
            2.6,
            '#FB923C',
            0.22,
            'spark',
          );
        }
        this.damageEnemy(e, e.burnDps * dt, false, false, true);
        if (!e.active || e.dying > 0) continue;
      }

      // Low-HP damage feedback: trailing dark smoke plumes and flickering sparks
      if (e.hp > 0 && e.hp < e.maxHp * 0.42) {
        if (Math.random() < dt * 7.5) {
          this.spawnParticle(
            e.x + (Math.random() - 0.5) * e.radius * 0.9,
            e.y + (Math.random() - 0.5) * e.radius * 0.6,
            (Math.random() - 0.5) * 28,
            -38 - Math.random() * 24,
            4.5 + Math.random() * 3.5,
            Math.random() < 0.5 ? '#64748B' : '#334155',
            0.42,
            'smoke',
          );
        }
        if (Math.random() < dt * 4.5) {
          this.spawnParticle(
            e.x + (Math.random() - 0.5) * e.radius * 0.8,
            e.y + (Math.random() - 0.5) * e.radius * 0.6,
            (Math.random() - 0.5) * 110,
            (Math.random() - 0.5) * 90,
            2.4,
            Math.random() < 0.5 ? '#FB923C' : '#FDE047',
            0.22,
            'spark',
          );
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        continue;
      }

      e.age += dt;

      if (e.type === 'scout') {
        e.y += e.vy * dt;
        e.x = clamp(e.baseX + Math.sin(e.age * 3.1) * 44, 24, this.width - 24);
      } else if (e.type === 'striker') {
        if (e.y < e.targetY) {
          e.y += e.vy * dt;
        } else {
          e.x = clamp(e.baseX + Math.sin(e.age * 1.9) * 72, 30, this.width - 30);
          e.y += 16 * dt;
        }
      } else if (e.type === 'bomber') {
        e.y += e.vy * dt;
        e.x = clamp(e.baseX + Math.cos(e.age * 1.2) * 34, 36, this.width - 36);
      } else if (e.type === 'support') {
        if (e.y < e.targetY) {
          e.y += e.vy * dt;
        } else {
          e.x = clamp(e.baseX + Math.sin(e.age * 1.25) * 84, 38, this.width - 38);
          e.y += 10 * dt;
        }
      } else if (e.type === 'sniper') {
        if (e.y < e.targetY) {
          e.y += e.vy * 1.35 * dt;
        } else {
          e.x = clamp(e.baseX + Math.sin(e.age * 0.9) * 48, 32, this.width - 32);
          e.y += 5 * dt;
        }
      } else if (e.type === 'cruiser') {
        if (e.y < e.targetY) {
          e.y += e.vy * dt;
        } else {
          e.x = clamp(e.baseX + Math.cos(e.age * 0.75) * 62, 42, this.width - 42);
          e.y += 12 * dt;
        }
      } else if (e.type === 'kamikaze') {
        if (!e.dashDone) {
          if (e.lockTimer <= 0) {
            e.y += e.vy * dt;
            if (e.y >= Math.max(72, e.targetY * 0.72)) {
              e.lockTimer = e.windupDuration;
              e.lockX = this.player.x;
              e.lockY = this.player.y;
              e.locked = false;
              soundEngine.playSniperLock();
            }
          } else {
            e.lockTimer -= dt;
            e.telegraph = clamp(1 - e.lockTimer / e.windupDuration, 0, 1);
            e.y += 14 * dt;
            if (e.lockTimer > 0.22) {
              e.lockX = this.player.x;
              e.lockY = this.player.y;
            } else {
              e.locked = true;
            }
            const tx = e.lockX ?? this.player.x;
            const ty = e.lockY ?? this.player.y;
            e.aimAngle = Math.atan2(ty - e.y, tx - e.x);

            if (e.lockTimer <= 0) {
              e.dashDone = true;
              e.telegraph = 0;
              e.locked = false;
              const diveSpd = 430 * diff.enemySpeedMult * waveSpdScale;
              e.vx = Math.cos(e.aimAngle) * diveSpd;
              e.vy = Math.sin(e.aimAngle) * diveSpd;
              this.spawnRing(e.x, e.y, '#F43F5E', 24);
            }
          }
        } else {
          e.x += e.vx * dt;
          e.y += e.vy * dt;
          if (Math.random() < 0.55) {
            this.spawnParticle(e.x, e.y, -e.vx * 0.12, -e.vy * 0.12, 3, '#FB7185', 0.22, 'trail');
          }
        }
      }

      if (e.y > this.height + 70 || e.x < -70 || e.x > this.width + 70) {
        e.active = false;
        continue;
      }

      // Firing logic (Kamikaze dives instead of firing)
      if (e.type !== 'kamikaze' && e.y > 26 && e.y < this.height * 0.76) {
        if (e.windupTimer > 0) {
          e.windupTimer -= dt;
          e.telegraph = clamp(1 - Math.max(0, e.windupTimer / e.windupDuration), 0, 1);

          if (e.type === 'sniper') {
            // Track player during first phase, then lock laser sight for exact 0.5s warning!
            if (e.windupTimer > 0.5) {
              e.aimAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
              e.locked = false;
            } else if (!e.locked) {
              e.locked = true;
              soundEngine.playSniperLock();
            }
          } else {
            e.aimAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
          }

          if (e.windupTimer <= 0) {
            e.telegraph = 0;
            e.locked = false;
            this.fireEnemyWeapon(e);
            const baseCd =
              e.type === 'support'
                ? 3.4
                : e.type === 'sniper'
                  ? 2.55
                  : e.type === 'cruiser'
                    ? 2.65
                    : e.type === 'bomber'
                      ? 2.5
                      : 1.85;
            e.fireCooldown = baseCd / diff.enemyFireRateMult;
          }
        } else {
          e.fireCooldown -= dt;
          if (e.fireCooldown <= 0 && activeAttackers < maxConcurrentAttackers) {
            activeAttackers++;
            e.windupTimer = e.windupDuration;
            e.locked = false;
            e.aimAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
          }
        }
      }

      if (circlesOverlap(e.x, e.y, e.radius * 0.82, this.player.x, this.player.y, this.stats.hitboxRadius)) {
        if (this.player.shieldTimer <= 0) {
          const crashBase = e.type === 'kamikaze' ? 28 : e.type === 'cruiser' ? 30 : 22;
          this.damagePlayer(Math.round(crashBase * diff.enemyDamageMult));
        }
        this.damageEnemy(e, e.hp * 2, true);
      }
    }
  }

  private fireEnemyWeapon(e: SimEnemy): void {
    const diff = DIFFICULTIES[this.save.selectedDifficulty];
    const bSpeed = 278 * diff.enemyBulletSpeedMult;
    const dmg = Math.round(14 * diff.enemyDamageMult);
    const isImp = this.save.selectedDifficulty === 'impossible';
    const isHard = this.save.selectedDifficulty === 'hard';

    if (e.type === 'scout') {
      if (isImp) {
        for (const off of [-0.14, 0.14]) {
          const a = e.aimAngle + off;
          this.spawnBullet(false, e.x, e.y + 12, Math.cos(a) * bSpeed, Math.sin(a) * bSpeed, 5, dmg, '#FB7185', 'orb');
        }
      } else {
        this.spawnBullet(false, e.x, e.y + 12, Math.cos(e.aimAngle) * bSpeed, Math.sin(e.aimAngle) * bSpeed, 5, dmg, '#FB7185', 'orb');
      }
    } else if (e.type === 'striker') {
      const count = this.save.selectedDifficulty === 'easy' ? 1 : isImp ? 4 : isHard ? 3 : 2;
      for (let i = 0; i < count; i++) {
        const offset = count === 1 ? 0 : (i - (count - 1) * 0.5) * 0.2;
        const a = e.aimAngle + offset;
        this.spawnBullet(false, e.x, e.y + 12, Math.cos(a) * (bSpeed * 1.15), Math.sin(a) * (bSpeed * 1.15), 5.5, dmg, '#FB923C', 'needle');
      }
    } else if (e.type === 'support') {
      // Light defensive pulse
      this.spawnBullet(false, e.x, e.y + 14, Math.cos(e.aimAngle) * (bSpeed * 0.85), Math.sin(e.aimAngle) * (bSpeed * 0.85), 5, Math.round(dmg * 0.8), '#38BDF8', 'orb');
    } else if (e.type === 'sniper') {
      // Ultra-fast high-velocity rail beam bolt along locked sightline!
      const railSpd = 920 * diff.enemyBulletSpeedMult;
      const sx = e.x + Math.cos(e.aimAngle) * 18;
      const sy = e.y + Math.sin(e.aimAngle) * 18;
      this.spawnBullet(false, sx, sy, Math.cos(e.aimAngle) * railSpd, Math.sin(e.aimAngle) * railSpd, 5.5, Math.round(dmg * 1.45), '#F43F5E', 'sniper');
      this.spawnBurst(sx, sy, '#FDA4AF', 6, 130);
      soundEngine.playShot('heavy');
    } else if (e.type === 'bomber') {
      const ringCount = this.save.selectedDifficulty === 'easy' ? 6 : isImp ? 14 : isHard ? 10 : 8;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2 + e.age;
        this.spawnBullet(false, e.x, e.y + 4, Math.cos(a) * (bSpeed * 0.78), Math.sin(a) * (bSpeed * 0.78), 6, dmg + 3, '#F43F5E', 'orb');
      }
    } else if (e.type === 'cruiser') {
      // Dense radial bullet-hell rings!
      const ringCount = this.save.selectedDifficulty === 'easy' ? 10 : isImp ? 18 : isHard ? 14 : 12;
      for (let i = 0; i < ringCount; i++) {
        const a = (i / ringCount) * Math.PI * 2 + e.age * 0.7;
        this.spawnBullet(false, e.x, e.y + 8, Math.cos(a) * (bSpeed * 0.82), Math.sin(a) * (bSpeed * 0.82), 6, dmg + 4, '#A855F7', 'orb');
      }
      if (isImp) {
        // Staggered inner fast ring on Impossible!
        for (let i = 0; i < 9; i++) {
          const a = ((i + 0.5) / 9) * Math.PI * 2 + e.age * 0.7;
          this.spawnBullet(false, e.x, e.y + 8, Math.cos(a) * (bSpeed * 1.12), Math.sin(a) * (bSpeed * 1.12), 5, dmg + 2, '#E879F9', 'needle');
        }
      }
    }
  }

  private updateBoss(dt: number): void {
    const b = this.boss;
    if (!b.active) return;

    if (b.overloadTimer > 0) {
      b.overloadTimer = Math.max(0, b.overloadTimer - dt);
    }

    if (b.dying > 0) {
      b.dying -= dt * 1.15;
      if (Math.random() < 0.55) {
        this.spawnBurst(
          b.x + (Math.random() - 0.5) * b.width,
          b.y + (Math.random() - 0.5) * b.height,
          '#FB923C',
          9,
          210,
        );
      }
      if (b.dying <= 0) {
        b.active = false;
        soundEngine.setAcousticContext({ biome: this.biome, bossActive: false, active: true });
        if (this.activeMode === 'bossRush') {
          if (this.bossRushStage >= BOSS_ROSTER.length) {
            // Victory! All 3 Boss Rush bosses defeated!
            const bonusXp = calculateXpReward(900, this.save.selectedDifficulty, 'bossRush');
            this.runXp += bonusXp;
            this.score += 10000;
            soundEngine.playVictoryFanfare();
            this.finishRun(true, bonusXp);
            return;
          }
          this.pendingCardOffer = true;
        } else if (this.activeMode === 'arcade') {
          this.pendingCardOffer = true;
        }
        this.emitHud(true);
      }
      return;
    }

    // Smoothly rotate intact mounted boss turrets to track the player & smoke ruined craters
    for (const t of b.turrets) {
      if (t.hitFlash > 0) t.hitFlash = Math.max(0, t.hitFlash - dt);
      if (t.recoil > 0) t.recoil = Math.max(0, t.recoil - dt * 5);
      if (t.destroyed) {
        if (Math.random() < dt * 6.5) {
          this.spawnParticle(
            b.x + t.ox + (Math.random() - 0.5) * 10,
            b.y + t.oy + (Math.random() - 0.5) * 8,
            (Math.random() - 0.5) * 26,
            -42 - Math.random() * 25,
            5 + Math.random() * 4,
            '#475569',
            0.48,
            'smoke',
          );
        }
        if (Math.random() < dt * 4) {
          this.spawnParticle(
            b.x + t.ox,
            b.y + t.oy,
            (Math.random() - 0.5) * 100,
            (Math.random() - 0.5) * 90,
            2.4,
            '#FB923C',
            0.24,
            'spark',
          );
        }
        continue;
      }
      const worldTx = b.x + t.ox;
      const worldTy = b.y + t.oy;
      const desired = Math.atan2(this.player.y - worldTy, this.player.x - worldTx);
      let diffA = desired - t.angle;
      while (diffA > Math.PI) diffA -= Math.PI * 2;
      while (diffA < -Math.PI) diffA += Math.PI * 2;
      t.angle += clamp(diffA, -3.4 * dt, 3.4 * dt);
    }

    // Low-HP smoke & electrical sparks across heavily damaged Boss hull
    if (b.hp > 0 && b.hp < b.maxHp * 0.48) {
      const severity = 1 - b.hp / (b.maxHp * 0.48);
      if (Math.random() < dt * (8 + severity * 10)) {
        this.spawnParticle(
          b.x + (Math.random() - 0.5) * b.width * 0.78,
          b.y + (Math.random() - 0.5) * b.height * 0.65,
          (Math.random() - 0.5) * 34,
          -45 - Math.random() * 35,
          6 + Math.random() * 4.5,
          Math.random() < 0.55 ? '#475569' : '#1E293B',
          0.52,
          'smoke',
        );
      }
      if (Math.random() < dt * (5 + severity * 8)) {
        this.spawnParticle(
          b.x + (Math.random() - 0.5) * b.width * 0.75,
          b.y + (Math.random() - 0.5) * b.height * 0.6,
          (Math.random() - 0.5) * 140,
          (Math.random() - 0.5) * 120,
          2.8,
          Math.random() < 0.5 ? '#FB923C' : '#FDE047',
          0.26,
          'spark',
        );
      }
    }

    if (b.stunTimer > 0) {
      b.stunTimer = Math.max(0, b.stunTimer - dt);
      return;
    }

    const diff = DIFFICULTIES[this.save.selectedDifficulty];
    const isImp = this.save.selectedDifficulty === 'impossible';
    b.age += dt;

    if (b.y < b.targetY) {
      b.y += 108 * dt;
      return;
    }

    // Phase 2 Overload triggers cleanly at <= 50% HP!
    if (b.phase === 1 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      b.overloadTimer = 1.6;
      this.addTrauma(0.65);
      this.spawnRing(b.x, b.y, '#F43F5E', 115);
      this.spawnBurst(b.x, b.y, '#FB923C', 24, 240);
      soundEngine.playBossWarning();
      this.waveBannerText = 'SOBRECARGA · FASE 2';
      this.waveBannerTimer = 2.2;
      this.emitHud(true);
    }

    const roam = Math.max(32, this.width * 0.5 - b.width * 0.5 - 22);
    const roamSpeed = b.archetype === 'fortress' ? 0.55 + b.phase * 0.18 : 0.78 + b.phase * 0.28;
    b.x = this.width * 0.5 + Math.sin(b.age * roamSpeed) * roam;

    // Active Laser Beam(s) check
    if (b.laserActive) {
      b.laserDuration -= dt;
      const hitBeam1 = b.laserAimX !== null && Math.abs(this.player.x - b.laserAimX) <= 27 && this.player.y > b.y;
      const hitBeam2 = b.laserAimX2 !== null && Math.abs(this.player.x - b.laserAimX2) <= 27 && this.player.y > b.y;
      if (hitBeam1 || hitBeam2) {
        if (this.player.shieldTimer <= 0) {
          this.damagePlayer(Math.round(25 * diff.enemyDamageMult));
        }
      }
      if (b.laserDuration <= 0) {
        b.laserActive = false;
        b.laserAimX = null;
        b.laserAimX2 = null;
        b.telegraph = 0;
        b.attackTimer = (b.phase === 2 ? 0.92 : 1.18) / diff.bossAggression;
      }
      return;
    }

    if (b.laserAimX !== null) {
      b.telegraph = Math.min(1, b.telegraph + dt * (b.phase === 2 ? 1.55 : 1.32));
      if (b.telegraph >= 1) {
        b.laserActive = true;
        b.laserDuration = b.phase === 2 ? 0.95 : 0.82;
        this.addTrauma(0.42);
        soundEngine.playSpecial('laser');
      }
      return;
    }

    b.attackTimer -= dt;
    if (b.attackTimer <= 0) {
      const dmg = Math.round(16 * diff.enemyDamageMult);
      const speed = 272 * diff.enemyBulletSpeedMult;
      const pat = b.patternIndex % 3;
      b.patternIndex++;
      const p2Mult = b.phase === 2 ? 0.78 : 1.0;

      if (b.archetype === 'dreadnought') {
        // BOSS 1: ENCOURAÇADO CELESTE — Destructible lateral turrets + heavy central cannon
        if (pat === 0) {
          let firedFromTurret = false;
          for (const t of b.turrets) {
            if (t.destroyed) continue;
            firedFromTurret = true;
            t.recoil = 1;
            const mx = b.x + t.ox + Math.cos(t.angle) * 20;
            const my = b.y + t.oy + Math.sin(t.angle) * 20;
            const offsets =
              b.phase === 2 || isImp ? [-0.24, -0.12, 0, 0.12, 0.24] : [-0.14, 0, 0.14];
            for (const off of offsets) {
              const a = t.angle + off;
              this.spawnBullet(false, mx, my, Math.cos(a) * (speed * 1.08), Math.sin(a) * (speed * 1.08), 5.5, dmg, b.accent, 'needle');
            }
          }
          if (!firedFromTurret) {
            // Both lateral turrets destroyed — weak emergency hull vent shot
            const baseA = Math.atan2(this.player.y - b.y, this.player.x - b.x);
            for (const off of [-0.12, 0.12]) {
              const a = baseA + off;
              this.spawnBullet(false, b.x, b.y + 24, Math.cos(a) * speed, Math.sin(a) * speed, 5.5, dmg, b.secondary, 'orb');
            }
          }
          b.attackTimer = (1.28 * p2Mult) / diff.bossAggression;
        } else if (pat === 1) {
          // Heavy central cannon spread burst
          const baseA = Math.atan2(this.player.y - (b.y + 24), this.player.x - b.x);
          const count = b.phase === 2 ? (isImp ? 9 : 7) : isImp ? 7 : 5;
          for (let i = 0; i < count; i++) {
            const off = (i - (count - 1) * 0.5) * 0.17;
            const a = baseA + off;
            this.spawnBullet(false, b.x, b.y + 26, Math.cos(a) * (speed * 0.96), Math.sin(a) * (speed * 0.96), 6.5, dmg + 3, b.secondary, 'orb');
          }
          b.attackTimer = (1.15 * p2Mult) / diff.bossAggression;
        } else {
          // Telegraphed central rail beam
          b.laserAimX = clamp(this.player.x, 44, this.width - 44);
          b.laserAimX2 = null;
          b.telegraph = 0.05;
          soundEngine.playSniperLock();
        }
      } else if (b.archetype === 'carrier') {
        // BOSS 2: NAVE MÃE ENXAME — Invokes kamikaze drone swarms + sweeping energy fans
        if (pat === 0) {
          const alive = this.countAliveEnemies();
          const spawnCount = Math.min(Math.max(0, 8 - alive), b.phase === 2 || isImp ? 4 : 2);
          for (let i = 0; i < spawnCount; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const sx = clamp(b.x + side * (b.width * 0.36 + Math.floor(i / 2) * 18), 34, this.width - 34);
            this.spawnEnemy('kamikaze', sx, b.y + 18);
            this.spawnRing(sx, b.y + 18, '#A855F7', 22);
          }
          // Covering emitter volleys
          for (const t of b.turrets) {
            t.recoil = 1;
            const a = t.angle;
            this.spawnBullet(false, b.x + t.ox, b.y + t.oy, Math.cos(a) * speed, Math.sin(a) * speed, 5.5, dmg, b.secondary, 'needle');
          }
          b.attackTimer = (1.45 * p2Mult) / diff.bossAggression;
        } else if (pat === 1) {
          // Wide sweeping energy fan (Leques de Energia)
          const count = b.phase === 2 ? (isImp ? 13 : 11) : isImp ? 11 : 7;
          const baseA = Math.PI * 0.5 + Math.sin(b.age * 1.4) * 0.25;
          for (let i = 0; i < count; i++) {
            const a = baseA + (i - (count - 1) * 0.5) * 0.16;
            this.spawnBullet(false, b.x, b.y + 20, Math.cos(a) * (speed * 0.9), Math.sin(a) * (speed * 0.9), 6, dmg + 1, b.accent, 'orb');
          }
          b.attackTimer = (1.12 * p2Mult) / diff.bossAggression;
        } else {
          // Twin emitter cross-fan + bonus kamikaze in Phase 2
          for (const t of b.turrets) {
            t.recoil = 1;
            const offsets = b.phase === 2 ? [-0.22, -0.07, 0.07, 0.22] : [-0.14, 0, 0.14];
            for (const off of offsets) {
              const a = t.angle + off;
              this.spawnBullet(false, b.x + t.ox, b.y + t.oy, Math.cos(a) * (speed * 1.05), Math.sin(a) * (speed * 1.05), 5.5, dmg, b.secondary, 'needle');
            }
          }
          if (b.phase === 2 && this.countAliveEnemies() < 7) {
            this.spawnEnemy('kamikaze', clamp(b.x, 40, this.width - 40), b.y + 24);
          }
          b.attackTimer = (1.22 * p2Mult) / diff.bossAggression;
        }
      } else {
        // BOSS 3: FORTALEZA ORBITAL — Telegraphed dual lasers + spinning bullet-hell rings
        if (pat === 0) {
          const bolts = b.phase === 2 ? (isImp ? 22 : 16) : isImp ? 16 : 12;
          b.spiralAngle += 0.36;
          for (let i = 0; i < bolts; i++) {
            const a = (i / bolts) * Math.PI * 2 + b.spiralAngle;
            this.spawnBullet(false, b.x, b.y + 8, Math.cos(a) * (speed * 0.84), Math.sin(a) * (speed * 0.84), 6, dmg + 2, b.accent, 'orb');
          }
          // Intact orbital turrets fire aimed bolts alongside the ring
          for (const t of b.turrets) {
            if (t.destroyed || !t.destructible) continue;
            t.recoil = 1;
            this.spawnBullet(false, b.x + t.ox, b.y + t.oy, Math.cos(t.angle) * (speed * 1.25), Math.sin(t.angle) * (speed * 1.25), 5, dmg, b.secondary, 'needle');
          }
          b.attackTimer = (1.08 * p2Mult) / diff.bossAggression;
        } else if (pat === 1) {
          // Telegraphed orbital laser beam (DUAL beams in Phase 2!)
          if (b.phase === 2) {
            const cx = clamp(this.player.x, 96, this.width - 96);
            b.laserAimX = cx - 54;
            b.laserAimX2 = cx + 54;
          } else {
            b.laserAimX = clamp(this.player.x, 44, this.width - 44);
            b.laserAimX2 = null;
          }
          b.telegraph = 0.05;
          soundEngine.playSniperLock();
        } else {
          // Counter-rotating double spiral
          const bolts = b.phase === 2 ? (isImp ? 18 : 14) : 10;
          b.spiralAngle -= 0.52;
          for (let i = 0; i < bolts; i++) {
            const a = (i / bolts) * Math.PI * 2 + b.spiralAngle;
            this.spawnBullet(false, b.x, b.y + 12, Math.cos(a) * (speed * 0.94), Math.sin(a) * (speed * 0.94), 5.5, dmg + 1, b.secondary, 'orb');
            if (b.phase === 2) {
              const a2 = a + Math.PI / bolts;
              this.spawnBullet(false, b.x, b.y + 12, Math.cos(a2) * (speed * 0.68), Math.sin(a2) * (speed * 0.68), 5.5, dmg + 1, b.accent, 'orb');
            }
          }
          b.attackTimer = (1.12 * p2Mult) / diff.bossAggression;
        }
      }
    }
  }

  private updateBullets(dt: number): void {
    for (const b of this.bullets) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        continue;
      }

      if (b.homing && b.fromPlayer) {
        const target = this.findNearestTarget(b.x, b.y);
        if (target) {
          const desired = Math.atan2(target.y - b.y, target.x - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          let delta = desired - cur;
          while (delta > Math.PI) delta -= Math.PI * 2;
          while (delta < -Math.PI) delta += Math.PI * 2;
          const nextA = cur + clamp(delta, -b.turnRate * dt, b.turnRate * dt);
          const spd = Math.min(680, Math.hypot(b.vx, b.vy) + 320 * dt);
          b.vx = Math.cos(nextA) * spd;
          b.vy = Math.sin(nextA) * spd;
        }
        if (Math.random() < 0.45) {
          this.spawnParticle(b.x, b.y, 0, 20, 3.2, '#CBD5E1', 0.22, 'smoke');
        }
      }

      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Roguelike Ricochet card: bounce player shots off screen borders!
      if (b.fromPlayer && b.bouncesLeft > 0) {
        let bounced = false;
        if (b.x <= 6 && b.vx < 0) {
          b.x = 6;
          b.vx = -b.vx;
          bounced = true;
        } else if (b.x >= this.width - 6 && b.vx > 0) {
          b.x = this.width - 6;
          b.vx = -b.vx;
          bounced = true;
        }
        if (b.y <= 6 && b.vy < 0) {
          b.y = 6;
          b.vy = -b.vy;
          bounced = true;
        }
        if (bounced) {
          b.bouncesLeft--;
          b.lastHitId = -1;
          b.life = Math.min(b.life + 0.45, 3.4);
          this.spawnBurst(b.x, b.y, '#38BDF8', 4, 120);
        }
      }

      b.angle = Math.atan2(b.vy, b.vx);

      if (b.x < -40 || b.x > this.width + 40 || b.y < -50 || b.y > this.height + 50) {
        b.active = false;
        continue;
      }

      // Obstacles block common projectiles and react to heavy/piercing hits
      let blockedByObs = false;
      for (const obs of this.obstacles) {
        if (!obs.active) continue;
        if (circlesOverlap(b.x, b.y, b.radius, obs.x, obs.y, obs.radius)) {
          if (b.fromPlayer) {
            if (b.lastHitId !== obs.id) {
              b.lastHitId = obs.id;
              this.damageObstacle(obs, b.damage, b.heavy);
              this.spawnBurst(b.x, b.y, obs.destructible ? '#FDBA74' : '#E2E8F0', 4, 130);
              if (b.pierceLeft > 0 && obs.destructible) {
                b.pierceLeft--;
              } else {
                b.active = false;
                blockedByObs = true;
              }
            }
          } else {
            b.active = false;
            blockedByObs = true;
            this.spawnBurst(b.x, b.y, '#94A3B8', 3, 80);
          }
          break;
        }
      }
      if (blockedByObs || !b.active) continue;

      if (b.fromPlayer) {
        let consumed = false;
        for (const e of this.enemies) {
          if (!e.active || e.dying > 0 || b.lastHitId === e.id) continue;
          if (circlesOverlap(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
            b.lastHitId = e.id;
            this.damageEnemy(e, b.damage, b.heavy || b.style === 'missile', true);
            this.spawnBurst(b.x, b.y, b.color, 4, 120);
            if (b.pierceLeft > 0) {
              b.pierceLeft--;
            } else {
              b.active = false;
              consumed = true;
              break;
            }
          }
        }
        if (consumed) continue;

        if (this.boss.active && this.boss.dying === 0) {
          // Check intact destructible boss turrets first for precise part hits
          let hitBoss = false;
          for (const t of this.boss.turrets) {
            if (!t.destructible || t.destroyed) continue;
            if (circlesOverlap(b.x, b.y, b.radius + 4, this.boss.x + t.ox, this.boss.y + t.oy, 20)) {
              b.active = false;
              this.damageBossAt(b.x, b.y, b.damage);
              this.spawnBurst(b.x, b.y, '#FDE047', 5, 140);
              hitBoss = true;
              break;
            }
          }
          if (
            !hitBoss &&
            Math.abs(b.x - this.boss.x) <= this.boss.width * 0.46 + b.radius &&
            Math.abs(b.y - this.boss.y) <= this.boss.height * 0.46 + b.radius
          ) {
            b.active = false;
            this.damageBossAt(b.x, b.y, b.damage);
            this.spawnBurst(b.x, b.y, b.color, 4, 130);
          }
        }
      } else if (circlesOverlap(b.x, b.y, b.radius, this.player.x, this.player.y, this.stats.hitboxRadius)) {
        b.active = false;
        if (this.player.shieldTimer > 0) {
          this.spawnBurst(b.x, b.y, '#7DD3FC', 5, 130);
        } else {
          this.damagePlayer(b.damage);
        }
      } else if (
        !b.grazed &&
        this.player.invulnTimer <= 0 &&
        this.defeatTimer < 0 &&
        checkBulletGraze(b.x, b.y, b.radius, this.player.x, this.player.y, this.stats.hitboxRadius)
      ) {
        // GRAZE (Raspão)! Reward skilled near-misses with charge, score & combo
        b.grazed = true;
        this.grazeCount++;
        this.comboCount++;
        if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
        this.comboDecayTimer = 5.5;
        const mult = computeComboMultiplier(this.comboCount);
        this.score += Math.round(25 * mult);
        this.specialCharge = Math.min(
          this.specialMaxCharge,
          this.specialCharge + 2.8 * (1 + this.mods.killChargeBonus),
        );
        this.player.grazeFlash = 0.25;
        this.spawnBurst(
          this.player.x + (b.x - this.player.x) * 0.45,
          this.player.y + (b.y - this.player.y) * 0.45,
          '#FDE047',
          4,
          110,
        );
        soundEngine.playGraze(this.comboCount);
        this.emitHud(false);
      }
    }
  }

  private maybeSpawnPickup(x: number, y: number, chance: number): void {
    if (Math.random() > chance) return;
    const slot = this.pickups.find((p) => !p.active);
    if (!slot) return;

    const diff = DIFFICULTIES[this.save.selectedDifficulty];
    const needsHeal = this.hp < this.maxHp * 0.72;
    const medkitThreshold = (needsHeal ? 0.34 : 0.2) * diff.medkitRateMult;
    const r = Math.random();
    let type: ConsumableType;
    let weaponGrant: WeaponModeId | undefined;

    if (r < medkitThreshold) {
      type = 'medkit';
    } else if (r < medkitThreshold + 0.22) {
      type = 'quickShield';
    } else if (r < medkitThreshold + 0.46) {
      type = 'overdrive';
    } else if (r < medkitThreshold + 0.64) {
      type = 'magnet';
    } else {
      type = 'weaponMod';
      weaponGrant = ADVANCED_WEAPONS[Math.floor(Math.random() * ADVANCED_WEAPONS.length)];
    }

    slot.active = true;
    slot.type = type;
    slot.weaponGrant = weaponGrant;
    slot.x = clamp(x, 28, this.width - 28);
    slot.baseX = slot.x;
    slot.y = clamp(y, 28, this.height - 80);
    slot.vy = 68;
    slot.age = 0;
  }

  private updatePickups(dt: number): void {
    for (const p of this.pickups) {
      if (!p.active) continue;
      p.age += dt;
      p.y += p.vy * dt;
      p.x = clamp(p.baseX + Math.sin(p.age * 3) * 14, 24, this.width - 24);

      if (p.y > this.height + 36) {
        p.active = false;
        continue;
      }

      if (circlesOverlap(p.x, p.y, 20, this.player.x, this.player.y, this.stats.hitboxRadius + 14)) {
        p.active = false;
        const next = applyConsumableEffect(
          {
            hp: this.hp,
            maxHp: this.maxHp,
            quickShield: this.quickShield,
            overdriveTimer: this.overdriveTimer,
            magnetTimer: this.magnetTimer,
            tempWeaponMode: this.tempWeaponMode,
            tempWeaponTimer: this.tempWeaponTimer,
          },
          p.type,
          p.weaponGrant,
        );
        this.hp = next.hp;
        this.quickShield = next.quickShield;
        this.overdriveTimer = next.overdriveTimer;
        this.magnetTimer = next.magnetTimer;
        this.tempWeaponMode = next.tempWeaponMode;
        this.tempWeaponTimer = next.tempWeaponTimer;

        soundEngine.playPickup();
        const burstCol =
          p.type === 'medkit'
            ? '#34D399'
            : p.type === 'quickShield'
              ? '#38BDF8'
              : p.type === 'overdrive'
                ? '#FBBF24'
                : p.type === 'magnet'
                  ? '#A78BFA'
                  : '#2DD4BF';
        this.spawnRing(this.player.x, this.player.y, burstCol, 42);
        this.spawnBurst(p.x, p.y, burstCol, 10, 150);
        this.emitHud(true);
      }
    }
  }

  private updateOrbs(dt: number): void {
    const globalPull = this.magnetTimer > 0;
    for (const o of this.orbs) {
      if (!o.active) continue;
      o.age += dt;
      const pull = computeMagnetPull(
        o.x,
        o.y,
        this.player.x,
        this.player.y,
        this.stats.magnetRadius,
        globalPull,
      );
      o.pulled = pull.pulled;
      if (pull.pulled) {
        o.x += pull.vx * dt;
        o.y += pull.vy * dt;
      } else {
        o.y += 78 * dt;
      }

      if (o.y > this.height + 30) {
        o.active = false;
        continue;
      }

      if (circlesOverlap(o.x, o.y, 12, this.player.x, this.player.y, this.stats.hitboxRadius + 10)) {
        o.active = false;
        this.runXp += o.value;
        this.score += o.value * 5;
        soundEngine.playXpPickup();
        this.spawnBurst(o.x, o.y, '#FBBF24', 5, 100);
        this.emitHud(false);
      }
    }
  }

  private updateParticles(dt: number): void {
    for (const p of this.particles) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }
  }

  private damageEnemy(e: SimEnemy, amount: number, heavy: boolean, applyBurn = false, silent = false): void {
    // Support Aura reduces incoming damage to protected allies by 55%
    const effective = e.shielded ? amount * 0.45 : amount;
    e.hp -= effective;
    e.hitFlash = silent ? Math.max(e.hitFlash, 0.025) : 0.055;

    if (e.shielded && !silent && Math.random() < 0.35) {
      this.spawnParticle(e.x + (Math.random() - 0.5) * e.radius, e.y, 0, -35, 3, '#38BDF8', 0.18, 'spark');
    }

    if (applyBurn && this.mods.incendiaryLevel > 0) {
      e.burnTimer = 3.5;
      e.burnDps = this.getEffectiveDamage() * 0.55 * this.mods.incendiaryLevel;
    }

    if (!silent) {
      soundEngine.playHit();
    }

    if (e.hp <= 0 && e.dying === 0) {
      e.dying = 1;
      e.telegraph = 0;
      e.locked = false;
      this.enemiesDefeated++;
      this.comboCount++;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
      this.comboDecayTimer = 5.5;

      const mult = computeComboMultiplier(this.comboCount);
      this.score += Math.round(e.scoreValue * mult);

      const baseCharge = e.type === 'cruiser' ? 16 : e.type === 'bomber' ? 13 : e.type === 'support' ? 10 : 6.2;
      this.specialCharge = Math.min(
        this.specialMaxCharge,
        this.specialCharge + baseCharge * (1 + this.mods.killChargeBonus),
      );

      const isHeavyKill = heavy || e.type === 'bomber' || e.type === 'cruiser' || e.type === 'support';
      soundEngine.playExplosion(isHeavyKill ? 'heavy' : 'light');
      const burstCol =
        e.type === 'support'
          ? '#38BDF8'
          : e.type === 'cruiser'
            ? '#A855F7'
            : e.type === 'bomber'
              ? '#FB923C'
              : '#FB7185';
      this.spawnBurst(e.x, e.y, burstCol, isHeavyKill ? 20 : 12, isHeavyKill ? 230 : 170);
      this.spawnRing(e.x, e.y, '#FDE68A', isHeavyKill ? 36 : 22);

      if (isHeavyKill) {
        this.hitstop = 0.032;
        this.addTrauma(0.28);
      } else {
        this.addTrauma(0.11);
      }

      const xpTotal = calculateXpReward(e.xpBase, this.save.selectedDifficulty, this.activeMode);
      const orbCount = e.type === 'cruiser' || e.type === 'bomber' ? 3 : 2;
      const perOrb = Math.max(1, Math.round(xpTotal / orbCount));
      for (let i = 0; i < orbCount; i++) {
        this.spawnOrb(e.x + (Math.random() - 0.5) * 26, e.y + (Math.random() - 0.5) * 20, perOrb);
      }

      const dropRate =
        e.type === 'cruiser'
          ? 0.58
          : e.type === 'bomber' || e.type === 'support'
            ? 0.44
            : e.type === 'scout'
              ? 0.16
              : 0.26;
      this.maybeSpawnPickup(e.x, e.y, dropRate);
      this.emitHud(false);
    }
  }

  private damageBossAt(hitX: number, hitY: number, amount: number): void {
    const b = this.boss;
    if (!b.active || b.dying > 0) return;

    for (const t of b.turrets) {
      if (!t.destructible || t.destroyed) continue;
      const tx = b.x + t.ox;
      const ty = b.y + t.oy;
      if (circlesOverlap(hitX, hitY, 10, tx, ty, 24)) {
        t.hp -= amount;
        t.hitFlash = 0.06;
        // 60% passthrough damage to boss hull while destroying the turret
        this.damageBoss(amount * 0.6);

        if (t.hp <= 0) {
          t.hp = 0;
          t.destroyed = true;
          this.score += Math.round(500 * computeComboMultiplier(this.comboCount));
          this.addTrauma(0.42);
          this.hitstop = 0.04;
          soundEngine.playExplosion('heavy');
          this.spawnBurst(tx, ty, '#F59E0B', 22, 240);
          this.spawnRing(tx, ty, '#F43F5E', 46);
          for (let i = 0; i < 3; i++) {
            this.spawnOrb(
              tx + (Math.random() - 0.5) * 24,
              ty + (Math.random() - 0.5) * 20,
              calculateXpReward(18, this.save.selectedDifficulty, this.activeMode),
            );
          }
          this.emitHud(true);
        }
        return;
      }
    }

    this.damageBoss(amount);
  }

  private damageBoss(amount: number): void {
    const b = this.boss;
    if (!b.active || b.dying > 0) return;
    b.hp -= amount;
    b.hitFlash = 0.05;
    soundEngine.playHit();

    if (b.hp <= 0) {
      b.hp = 0;
      b.dying = 1;
      b.laserActive = false;
      b.laserAimX = null;
      b.laserAimX2 = null;
      this.bossesDefeated++;
      this.comboCount += 5;
      if (this.comboCount > this.maxCombo) this.maxCombo = this.comboCount;
      this.comboDecayTimer = 6.0;
      this.score += Math.round(3000 * (b.tier + 1) * computeComboMultiplier(this.comboCount));
      this.specialCharge = this.specialMaxCharge;
      this.hitstop = 0.07;
      this.addTrauma(0.8);
      soundEngine.playExplosion('boss');
      this.spawnBurst(b.x, b.y, '#F59E0B', 36, 310);
      this.spawnRing(b.x, b.y, '#F43F5E', 120);

      // Generous boss XP bounty so defeating bosses is the prime driver of exponential Hangar progression!
      const bossXp = calculateXpReward(240 + b.tier * 120, this.save.selectedDifficulty, this.activeMode);
      const orbCount = 14;
      const perOrb = Math.max(8, Math.round(bossXp / orbCount));
      for (let i = 0; i < orbCount; i++) {
        this.spawnOrb(
          b.x + (Math.random() - 0.5) * b.width * 0.85,
          b.y + (Math.random() - 0.5) * b.height * 0.85,
          perOrb,
        );
      }
      this.maybeSpawnPickup(b.x - 26, b.y, 1.0);
      this.maybeSpawnPickup(b.x + 26, b.y, 1.0);
      this.emitHud(true);
    }
  }

  private damagePlayer(amount: number): void {
    if (this.player.invulnTimer > 0 || this.defeatTimer >= 0) return;

    // Quick 1-Hit Shield absorbs the next impact completely (preserves Combo!)
    if (this.quickShield) {
      this.quickShield = false;
      this.player.quickShield = false;
      this.player.invulnTimer = 0.65;
      this.addTrauma(0.24);
      soundEngine.playSpecial('shield');
      this.spawnRing(this.player.x, this.player.y, '#38BDF8', 54);
      this.spawnBurst(this.player.x, this.player.y, '#7DD3FC', 12, 190);
      this.emitHud(true);
      return;
    }

    // Taking hull damage resets active Graze/Kill Combo!
    this.comboCount = 0;
    this.comboDecayTimer = 0;

    this.hp = Math.max(0, this.hp - amount);
    this.player.hitFlash = 0.08;
    this.player.invulnTimer = 0.72;
    this.hitstop = 0.048;
    this.addTrauma(0.55);
    soundEngine.playPlayerHurt();
    this.spawnBurst(this.player.x, this.player.y, '#F43F5E', 14, 200);
    this.emitHud(true);

    if (this.hp <= 0) {
      this.defeatTimer = 0.55;
      this.addTrauma(0.85);
      soundEngine.playExplosion('boss');
      this.spawnBurst(this.player.x, this.player.y, '#F59E0B', 30, 280);
      this.spawnRing(this.player.x, this.player.y, '#F43F5E', 70);
    }
  }

  private finishRun(victory = false, bossRushBonusXp = 0): void {
    const roundedScore = Math.round(this.score);
    const elapsedMs = Math.round(this.runElapsedMs);
    const prevArcade = this.save.modeRecords.arcadeBestScore;
    const prevTime = this.save.modeRecords.bossRushBestTimeMs;
    const prevSurvival = this.save.modeRecords.survivalBestWave;

    let isNewBest = false;
    if (this.activeMode === 'arcade') {
      isNewBest = roundedScore > prevArcade;
    } else if (this.activeMode === 'bossRush') {
      isNewBest = victory && (prevTime === null || elapsedMs < prevTime);
    } else {
      isNewBest = this.wave > prevSurvival;
    }

    const bestTimeMs =
      this.activeMode === 'bossRush' && victory
        ? prevTime === null
          ? elapsedMs
          : Math.min(prevTime, elapsedMs)
        : prevTime;

    const summary: RunSummary = {
      gameMode: this.activeMode,
      victory,
      elapsedMs,
      score: roundedScore,
      bestScore: Math.max(prevArcade, roundedScore),
      previousBestScore: prevArcade,
      bestTimeMs,
      previousBestTimeMs: prevTime,
      bestWave: Math.max(prevSurvival, this.wave),
      previousBestWave: prevSurvival,
      isNewBest,
      wave: this.wave,
      runXp: this.runXp,
      bossRushBonusXp,
      totalXp: this.save.xp + this.runXp,
      enemiesDefeated: this.enemiesDefeated,
      bossesDefeated: this.bossesDefeated,
      grazeCount: this.grazeCount,
      maxCombo: this.maxCombo,
      difficultyId: this.save.selectedDifficulty,
    };

    soundEngine.setAcousticContext({ biome: this.biome, bossActive: false, active: false });
    this.state = 'gameover';
    this.clearInputs();
    this.callbacks.onGameOver(summary);
  }

  private findNearestTarget(x: number, y: number): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestDistSq = Infinity;

    for (const e of this.enemies) {
      if (!e.active || e.dying > 0) continue;
      const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
      if (d < bestDistSq) {
        bestDistSq = d;
        best = e;
      }
    }
    if (this.boss.active && this.boss.dying === 0) {
      const d = (this.boss.x - x) * (this.boss.x - x) + (this.boss.y - y) * (this.boss.y - y);
      if (d < bestDistSq) {
        best = this.boss;
      }
    }
    return best;
  }

  private countAliveEnemies(): number {
    let n = 0;
    for (const e of this.enemies) {
      if (e.active && e.dying === 0) n++;
    }
    return n;
  }

  private addTrauma(amount: number): void {
    this.trauma = Math.min(1, this.trauma + amount);
  }

  private spawnBullet(
    fromPlayer: boolean,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    damage: number,
    color: string,
    style: RenderBullet['style'],
    homing = false,
    pierceLeft = 0,
    heavy = false,
  ): void {
    const slot = this.bullets.find((b) => !b.active);
    if (!slot) return;
    slot.active = true;
    slot.fromPlayer = fromPlayer;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.radius = radius;
    slot.damage = damage;
    slot.color = color;
    slot.style = style;
    slot.angle = Math.atan2(vy, vx);
    slot.life = homing ? 3.2 : 2.8;
    slot.homing = homing;
    slot.turnRate = homing ? 7.5 : 0;
    slot.pierceLeft = pierceLeft;
    slot.bouncesLeft = fromPlayer && !homing ? this.mods.ricochetBounces : 0;
    slot.heavy = heavy;
    slot.lastHitId = -1;
    slot.grazed = false;
  }

  private spawnOrb(x: number, y: number, value: number): void {
    const slot = this.orbs.find((o) => !o.active);
    if (!slot) return;
    slot.active = true;
    slot.x = clamp(x, 20, this.width - 20);
    slot.y = clamp(y, 20, this.height - 20);
    slot.value = value;
    slot.pulled = false;
    slot.age = 0;
  }

  private spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    color: string,
    maxLife: number,
    kind: RenderParticle['kind'],
  ): void {
    const slot = this.particles.find((p) => !p.active);
    if (!slot) return;
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.size = size;
    slot.color = color;
    slot.alpha = 1;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.kind = kind;
    slot.rot = Math.random() * Math.PI * 2;
  }

  private spawnBurst(x: number, y: number, color: string, count: number, maxSpeed: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * maxSpeed;
      const col = i % 3 === 0 ? '#FFFFFF' : color;
      this.spawnParticle(x, y, Math.cos(a) * spd, Math.sin(a) * spd, 2 + Math.random() * 3.5, col, 0.25 + Math.random() * 0.3, 'spark');
    }
  }

  private spawnRing(x: number, y: number, color: string, size: number): void {
    this.spawnParticle(x, y, 0, 0, size, color, 0.32, 'ring');
  }

  private emitHud(force: boolean): void {
    const intactTurrets = this.boss.turrets.filter((t) => t.destructible && !t.destroyed).length;
    const snap: HudSnapshot = {
      gameMode: this.activeMode,
      elapsedMs: Math.round(this.runElapsedMs),
      bossRushStage: this.bossRushStage,
      bossRushTotal: BOSS_ROSTER.length,
      upgradesDisabled: this.activeMode === 'pureSurvival',
      cardOfferContext: this.cardOfferContext,
      hp: Math.round(this.hp),
      maxHp: Math.round(this.maxHp),
      score: Math.round(this.score),
      wave: this.wave,
      biomeName: BIOMES[this.biome].name,
      runXp: this.runXp,
      totalXp: this.save.xp + this.runXp,
      specialCharge: Math.min(1, this.specialCharge / Math.max(1, this.specialMaxCharge)),
      specialActiveRemaining:
        this.specialActiveTimer > 0 ? this.specialActiveTimer / Math.max(0.1, this.specialActiveMax) : 0,
      specialId: this.save.selectedSpecial,
      activeWeapon: this.getActiveWeaponMode(),
      comboCount: this.comboCount,
      comboMultiplier: computeComboMultiplier(this.comboCount),
      grazeCount: this.grazeCount,
      buffs: {
        quickShield: this.quickShield,
        overdriveTimer: Number(this.overdriveTimer.toFixed(1)),
        magnetTimer: Number(this.magnetTimer.toFixed(1)),
        tempWeaponMode: this.tempWeaponMode,
        tempWeaponTimer: Number(this.tempWeaponTimer.toFixed(1)),
        activeCards: [...this.mods.pickedCards],
      },
      boss:
        this.boss.active && this.boss.dying === 0
          ? {
              archetype: this.boss.archetype,
              name: this.boss.name,
              hp: Math.round(this.boss.hp),
              maxHp: Math.round(this.boss.maxHp),
              phase: this.boss.phase,
              intactTurrets,
            }
          : null,
      bossWarning: this.bossWarningText,
      waveBanner: this.waveBannerText,
    };

    const tenths = Math.floor(snap.elapsedMs / 100);
    const key = `${snap.gameMode}|${snap.gameMode === 'bossRush' ? tenths : 0}|${snap.bossRushStage}|${snap.hp}|${snap.score}|${snap.wave}|${snap.biomeName}|${snap.runXp}|${Math.round(snap.specialCharge * 100)}|${Math.round(snap.specialActiveRemaining * 100)}|${snap.activeWeapon}|${snap.comboCount}|${snap.grazeCount}|${snap.buffs.quickShield}|${snap.buffs.overdriveTimer}|${snap.buffs.magnetTimer}|${snap.buffs.tempWeaponTimer}|${snap.buffs.activeCards.length}|${snap.boss?.hp ?? -1}|${snap.boss?.phase ?? 0}|${snap.boss?.intactTurrets ?? 0}|${snap.bossWarning ?? ''}|${snap.waveBanner ?? ''}|${snap.cardOfferContext ?? ''}`;
    if (!force && key === this.lastHudKey) return;
    this.lastHudKey = key;
    this.callbacks.onHudUpdate(snap);
  }

  private render(): void {
    const shakeMag = this.trauma * this.trauma * 13;
    const shakeX = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;
    const shakeY = shakeMag > 0.1 ? (Math.random() * 2 - 1) * shakeMag : 0;

    const hpFrac = this.maxHp > 0 ? this.hp / this.maxHp : 1;
    const lowHpRatio = this.state === 'playing' && hpFrac < 0.32 ? (0.32 - hpFrac) / 0.32 : 0;

    renderFrame(this.ctx, {
      width: this.width,
      height: this.height,
      time: this.time,
      shakeX,
      shakeY,
      scrollOffset: this.scrollOffset,
      biome: this.biome,
      prevBiome: this.prevBiome,
      biomeBlend: this.biomeBlend,
      stars: this.stars,
      props: this.props,
      clouds: this.clouds,
      player: this.player,
      enemies: this.enemies,
      boss: this.boss,
      obstacles: this.obstacles,
      pickups: this.pickups,
      bullets: this.bullets,
      orbs: this.orbs,
      particles: this.particles,
      empWave: this.empWave,
      lowHpRatio,
    });
  }
}
