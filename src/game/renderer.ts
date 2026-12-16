import { BIOMES, SHIPS } from './config';
import { getCachedSprite, preloadSprites, type SpriteKey } from './svgSprites';
import type {
  BiomeId,
  BossArchetype,
  ConsumableType,
  EnemyType,
  ObstacleKind,
  ShipId,
  WeaponModeId,
} from './types';

preloadSprites();

export interface StarSpec {
  x: number;
  y: number;
  size: number;
  speed: number;
  alpha: number;
  tint: string;
}

export interface CloudSpec {
  x: number;
  y: number;
  radius: number;
  speed: number;
  alpha: number;
  puffs: Array<{ ox: number; oy: number; r: number }>;
}

export interface TerrainProp {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
  seed: number;
  variant: number;
}

export interface RenderPlayer {
  x: number;
  y: number;
  vx: number;
  shipId: ShipId;
  hitFlash: number;
  invulnTimer: number;
  shieldTimer: number;
  quickShield: boolean;
  overdriveTimer: number;
  laserTimer: number;
  shortLaserActive: boolean;
  shortLaserRange: number;
  recoil: number;
  grazeFlash: number;
  orbitalDrones: number;
  droneAngle: number;
}

export interface RenderEnemy {
  active: boolean;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  telegraph: number;
  aimAngle: number;
  dying: number;
  shielded: boolean;
  burnTimer: number;
  lockX: number | null;
  lockY: number | null;
  locked: boolean;
}

export interface BossTurret {
  ox: number;
  oy: number;
  angle: number;
  recoil: number;
  hp: number;
  maxHp: number;
  destructible: boolean;
  destroyed: boolean;
  hitFlash: number;
}

export interface RenderBoss {
  active: boolean;
  archetype: BossArchetype;
  name: string;
  tier: number;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  phase: number;
  accent: string;
  secondary: string;
  hitFlash: number;
  telegraph: number;
  laserAimX: number | null;
  laserAimX2: number | null;
  laserActive: boolean;
  overloadTimer: number;
  dying: number;
  turrets: BossTurret[];
}

export interface RenderBullet {
  active: boolean;
  fromPlayer: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  style: 'bolt' | 'heavy' | 'piercing' | 'orb' | 'needle' | 'missile' | 'sniper';
  angle: number;
}

export interface RenderObstacle {
  active: boolean;
  kind: ObstacleKind;
  destructible: boolean;
  x: number;
  y: number;
  radius: number;
  rotation: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  seed: number;
  vertices: Array<{ angle: number; dist: number }>;
  craters: Array<{ ox: number; oy: number; r: number }>;
}

export interface RenderPickup {
  active: boolean;
  type: ConsumableType;
  weaponGrant?: WeaponModeId;
  x: number;
  y: number;
  age: number;
}

export interface RenderOrb {
  active: boolean;
  x: number;
  y: number;
  value: number;
  pulled: boolean;
  age: number;
}

export interface RenderParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  kind: 'spark' | 'smoke' | 'ring' | 'trail' | 'shard';
  rot: number;
}

export interface RenderEmpWave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export interface RenderContextState {
  width: number;
  height: number;
  time: number;
  shakeX: number;
  shakeY: number;
  scrollOffset: number;
  biome: BiomeId;
  prevBiome: BiomeId;
  biomeBlend: number;
  stars: StarSpec[];
  props: TerrainProp[];
  clouds: CloudSpec[];
  player: RenderPlayer;
  enemies: RenderEnemy[];
  boss: RenderBoss;
  obstacles: RenderObstacle[];
  pickups: RenderPickup[];
  bullets: RenderBullet[];
  orbs: RenderOrb[];
  particles: RenderParticle[];
  empWave: RenderEmpWave;
  lowHpRatio: number;
}

export function createBackdropLayers(width: number, height: number) {
  const stars: StarSpec[] = [];
  const tints = ['#E0F2FE', '#BAE6FD', '#FDE68A', '#DDD6FE'];
  for (let i = 0; i < 68; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 0.9 + Math.random() * 1.9,
      speed: 20 + Math.random() * 62,
      alpha: 0.25 + Math.random() * 0.55,
      tint: tints[i % tints.length],
    });
  }

  const props: TerrainProp[] = [];
  const propCount = width < 640 ? 5 : 7;
  for (let i = 0; i < propCount; i++) {
    props.push({
      x: ((i + 0.2 + Math.random() * 0.6) / propCount) * width,
      y: Math.random() * height,
      w: 62 + Math.random() * 58,
      h: 120 + Math.random() * 110,
      speed: 32 + Math.random() * 18,
      seed: Math.random() * 100,
      variant: i % 3,
    });
  }

  const clouds: CloudSpec[] = [];
  const cloudCount = width < 640 ? 5 : 7;
  const maxR = width < 640 ? 40 : 58;
  for (let i = 0; i < cloudCount; i++) {
    const r = 30 + Math.random() * maxR;
    const puffs = [
      { ox: 0, oy: 0, r },
      { ox: -r * 0.55, oy: r * 0.16, r: r * 0.7 },
      { ox: r * 0.58, oy: r * 0.12, r: r * 0.65 },
      { ox: r * 0.14, oy: -r * 0.28, r: r * 0.56 },
    ];
    clouds.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: r,
      speed: 58 + Math.random() * 46,
      alpha: 0.06 + Math.random() * 0.055,
      puffs,
    });
  }

  return { stars, props, clouds };
}

// Per-biome offscreen static sky/nebula caches (rebuilt only on resize for 60 FPS)
const bgCacheMap = new Map<string, HTMLCanvasElement>();

function getBiomeBgCache(biome: BiomeId, width: number, height: number): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const key = `${biome}:${width}x${height}`;
  const existing = bgCacheMap.get(key);
  if (existing) return existing;

  // Keep map tiny on resize
  if (bgCacheMap.size >= 8) {
    bgCacheMap.clear();
  }

  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const octx = off.getContext('2d');
  if (!octx) return null;

  const cfg = BIOMES[biome];
  const bgGrad = octx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, cfg.skyTop);
  bgGrad.addColorStop(0.55, cfg.skyMid);
  bgGrad.addColorStop(1, cfg.skyBottom);
  octx.fillStyle = bgGrad;
  octx.fillRect(0, 0, width, height);

  // Biome atmospheric lighting / baked nebulae
  if (biome === 'space') {
    const neb1 = octx.createRadialGradient(width * 0.24, height * 0.3, 10, width * 0.24, height * 0.3, width * 0.52);
    neb1.addColorStop(0, 'rgba(99, 102, 241, 0.24)');
    neb1.addColorStop(0.5, 'rgba(56, 189, 248, 0.08)');
    neb1.addColorStop(1, 'rgba(3, 5, 15, 0)');
    octx.fillStyle = neb1;
    octx.fillRect(0, 0, width, height);

    const neb2 = octx.createRadialGradient(width * 0.78, height * 0.68, 12, width * 0.78, height * 0.68, width * 0.48);
    neb2.addColorStop(0, 'rgba(236, 72, 153, 0.16)');
    neb2.addColorStop(0.55, 'rgba(139, 92, 246, 0.08)');
    neb2.addColorStop(1, 'rgba(3, 5, 15, 0)');
    octx.fillStyle = neb2;
    octx.fillRect(0, 0, width, height);
  } else {
    const rim = octx.createRadialGradient(
      width * 0.5,
      -height * 0.1,
      20,
      width * 0.5,
      height * 0.15,
      Math.max(width, height) * 0.75,
    );
    rim.addColorStop(0, cfg.accentGlow);
    rim.addColorStop(1, 'rgba(0,0,0,0)');
    octx.fillStyle = rim;
    octx.fillRect(0, 0, width, height);
  }

  bgCacheMap.set(key, off);
  return off;
}

export function renderFrame(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { width, height, time, shakeX, shakeY, biome, prevBiome, biomeBlend } = state;

  // 1. Cached Dynamic Biome Backdrop with smooth crossfade
  const currCache = getBiomeBgCache(biome, width, height);
  if (biomeBlend < 0.999 && prevBiome !== biome) {
    const prevCache = getBiomeBgCache(prevBiome, width, height);
    if (prevCache) ctx.drawImage(prevCache, 0, 0, width, height);
    if (currCache) {
      ctx.save();
      ctx.globalAlpha = biomeBlend;
      ctx.drawImage(currCache, 0, 0, width, height);
      ctx.restore();
    }
  } else if (currCache) {
    ctx.drawImage(currCache, 0, 0, width, height);
  } else {
    ctx.fillStyle = '#071830';
    ctx.fillRect(0, 0, width, height);
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 2. Biome-Specific Terrain & Ambient Parallax Layers
  if (biomeBlend < 0.999 && prevBiome !== biome) {
    ctx.save();
    ctx.globalAlpha = 1 - biomeBlend;
    drawBiomeEnvironment(ctx, prevBiome, state);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = biomeBlend;
    drawBiomeEnvironment(ctx, biome, state);
    ctx.restore();
  } else {
    drawBiomeEnvironment(ctx, biome, state);
  }

  // 3. Atmospheric Clouds / Dust / Space Streaks
  drawBiomeAtmosphere(ctx, biome, state);

  // 4. Physical Battlefield Obstacles (behind aircraft, cast altitude shadows)
  for (const obs of state.obstacles) {
    if (!obs.active) continue;
    drawObstacle(ctx, obs);
  }

  // 5. XP Orbs (faceted golden crystals with magnetic tether)
  for (const orb of state.orbs) {
    if (!orb.active) continue;
    drawXpOrb(ctx, orb, state.player.x, state.player.y, time);
  }

  // 6. Consumable Capsules (unmistakable floating supply pods)
  for (const p of state.pickups) {
    if (!p.active) continue;
    drawPickupCapsule(ctx, p, time);
  }

  // 7. Continuous Short-Range Laser Weapon & Special Piercing Laser
  if (state.player.shortLaserActive && state.player.laserTimer <= 0) {
    drawShortContinuousLaser(
      ctx,
      state.player.x,
      state.player.y - 24,
      state.player.shortLaserRange,
      time,
    );
  }
  if (state.player.laserTimer > 0) {
    drawPlayerLaser(ctx, state.player.x, state.player.y - 24, time, state.player.laserTimer);
  }

  // 8. Support Ship Shield Auras & Tethers (drawn beneath enemy hulls)
  drawSupportAuras(ctx, state.enemies, time);

  // 9. Enemies (with cast shadows, metallic gradients, panel seams, propellers, sights)
  for (const enemy of state.enemies) {
    if (!enemy.active) continue;
    drawEnemy(ctx, enemy, width, height, time);
  }

  // 10. Boss (3 unique archetypes, destructible turrets, Phase 2 overload glow)
  if (state.boss.active) {
    drawBoss(ctx, state.boss, height, time);
  }

  // 11. Player Aircraft (detailed layered vector jet, orbital drones, graze shimmer)
  drawPlayerShip(ctx, state.player, time);

  // 11. Projectiles
  for (const b of state.bullets) {
    if (!b.active) continue;
    drawBullet(ctx, b);
  }

  // 12. EMP Expanding Shockwave
  if (state.empWave.active) {
    ctx.save();
    ctx.strokeStyle = `rgba(167, 139, 250, ${state.empWave.alpha})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(state.empWave.x, state.empWave.y, state.empWave.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(56, 189, 248, ${state.empWave.alpha * 0.85})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(state.empWave.x, state.empWave.y, Math.max(0, state.empWave.radius - 14), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 13. Pooled Particles & Rock/Metal Shards
  for (const p of state.particles) {
    if (!p.active) continue;
    const t = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = p.alpha * t;
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = Math.max(1, 3.5 * t);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.85 - t * 0.9), 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === 'smoke') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.5 - t * 0.45), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'shard') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot + (1 - t) * 5);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(-p.size, -p.size * 0.5);
      ctx.lineTo(p.size * 0.9, -p.size * 0.2);
      ctx.lineTo(p.size * 0.3, p.size * 0.8);
      ctx.lineTo(-p.size * 0.7, p.size * 0.5);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.8, p.size * t), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.restore();

  // 14. Peripheral critical-HP warning vignette
  if (state.lowHpRatio > 0) {
    const pulse = 0.55 + 0.45 * Math.sin(time * 7);
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.34,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72,
    );
    vig.addColorStop(0, 'rgba(244, 63, 94, 0)');
    vig.addColorStop(1, `rgba(244, 63, 94, ${state.lowHpRatio * 0.28 * pulse})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);
  }
}

function traceOrganicPoly(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  seed: number,
  sides = 11,
  jag = 0.24,
  ox = 0,
  oy = 0,
): void {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + seed * 0.37;
    const wave =
      Math.sin(i * 2.3 + seed * 1.9) * jag +
      Math.cos(i * 3.7 - seed * 0.8) * (jag * 0.45);
    const px = ox + Math.cos(a) * rx * (1 + wave);
    const py = oy + Math.sin(a) * ry * (1 + wave);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawBiomeEnvironment(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  state: RenderContextState,
): void {
  const { width, height, time, scrollOffset, props, stars } = state;

  if (biome === 'ocean') {
    // Organic staggered sunlit ocean wave glints (fast & non-repeating)
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const glintCount = width < 640 ? 16 : 26;
    for (let i = 0; i < glintCount; i++) {
      const gx = ((i * 197.3 + 43) % (width + 80)) - 40;
      const gy = ((i * 131.7 + scrollOffset * 0.58) % (height + 70)) - 35;
      const sway = Math.sin(time * 1.7 + i * 1.4) * 6;
      const len = 18 + (i % 4) * 8;
      ctx.moveTo(gx + sway, gy);
      ctx.lineTo(gx + sway + len * 0.5, gy - 2.5);
      ctx.lineTo(gx + sway + len, gy);
    }
    ctx.stroke();

    // Organic archipelago islands & detailed naval aircraft carriers
    for (const p of props) {
      ctx.save();
      ctx.translate(p.x, p.y);
      if (p.variant === 0) {
        // Detailed aircraft carrier with wake, angled flight deck, parked jets & beacon
        const w = p.w * 0.78;
        const h = p.h * 1.16;

        // Frothy water wake behind stern + bow V-spray
        ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
        ctx.beginPath();
        ctx.moveTo(-w * 0.24, h * 0.48);
        ctx.lineTo(w * 0.24, h * 0.48);
        ctx.lineTo(w * 0.46, h * 1.02);
        ctx.lineTo(-w * 0.46, h * 1.02);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-w * 0.34, -h * 0.38);
        ctx.lineTo(0, -h * 0.56);
        ctx.lineTo(w * 0.34, -h * 0.38);
        ctx.stroke();

        // Hull shadow in water
        ctx.fillStyle = 'rgba(2, 12, 27, 0.48)';
        ctx.fillRect(-w * 0.44 + 7, -h * 0.48 + 7, w * 0.88, h * 0.96);

        // Steel flight deck
        ctx.fillStyle = '#1D3048';
        ctx.beginPath();
        ctx.moveTo(-w * 0.26, -h * 0.5);
        ctx.lineTo(w * 0.28, -h * 0.5);
        ctx.lineTo(w * 0.48, -h * 0.16);
        ctx.lineTo(w * 0.42, h * 0.5);
        ctx.lineTo(-w * 0.34, h * 0.5);
        ctx.lineTo(-w * 0.48, -h * 0.08);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.38)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Angled runway markings & deck yellow foul line
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.34)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-w * 0.32, -h * 0.14);
        ctx.lineTo(w * 0.12, h * 0.45);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(226, 232, 240, 0.38)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([7, 8]);
        ctx.beginPath();
        ctx.moveTo(-w * 0.06, -h * 0.44);
        ctx.lineTo(-w * 0.06, h * 0.42);
        ctx.stroke();
        ctx.setLineDash([]);

        // Tiny parked deck fighter silhouettes
        ctx.fillStyle = '#64748B';
        for (let j = 0; j < 2; j++) {
          const jy = -h * 0.28 + j * 18;
          ctx.beginPath();
          ctx.moveTo(w * 0.18, jy - 5);
          ctx.lineTo(w * 0.24, jy + 3);
          ctx.lineTo(w * 0.12, jy + 3);
          ctx.closePath();
          ctx.fill();
        }

        // Control tower island + amber nav beacon
        ctx.fillStyle = '#334155';
        ctx.fillRect(w * 0.2, -h * 0.12, w * 0.18, h * 0.24);
        ctx.fillStyle = '#475569';
        ctx.fillRect(w * 0.22, -h * 0.09, w * 0.1, h * 0.12);
        const pulse = 0.4 + 0.6 * Math.abs(Math.sin(time * 3 + p.seed));
        ctx.fillStyle = `rgba(251, 191, 36, ${pulse * 0.85})`;
        ctx.beginPath();
        ctx.arc(w * 0.29, -h * 0.02, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Organic jagged tropical/volcanic archipelago island
        const rx = p.w * 0.68;
        const ry = p.h * 0.42;

        // Shallow turquoise reef + foam edge
        ctx.fillStyle = 'rgba(20, 184, 166, 0.18)';
        traceOrganicPoly(ctx, rx * 1.24, ry * 1.22, p.seed, 12, 0.22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.14)';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        // Warm sandy beach
        ctx.fillStyle = '#9C865A';
        traceOrganicPoly(ctx, rx * 0.94, ry * 0.9, p.seed, 12, 0.24);
        ctx.fill();

        // Deep emerald jungle interior
        ctx.fillStyle = '#14533C';
        traceOrganicPoly(ctx, rx * 0.74, ry * 0.7, p.seed + 0.3, 11, 0.25, -rx * 0.04, -ry * 0.05);
        ctx.fill();

        // Sunlit volcanic highland ridge
        ctx.fillStyle = '#1F7353';
        traceOrganicPoly(ctx, rx * 0.42, ry * 0.38, p.seed + 1.1, 9, 0.28, -rx * 0.12, -ry * 0.1);
        ctx.fill();

        // Companion rocky islet off the coast
        if (p.variant === 2) {
          ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
          traceOrganicPoly(ctx, rx * 0.34, ry * 0.3, p.seed + 3.2, 8, 0.22, rx * 1.15, ry * 0.62);
          ctx.fill();
          ctx.fillStyle = '#8C7A56';
          traceOrganicPoly(ctx, rx * 0.22, ry * 0.2, p.seed + 3.2, 8, 0.25, rx * 1.15, ry * 0.62);
          ctx.fill();
        }
      }
      ctx.restore();
    }
  } else if (biome === 'canyon') {
    // Winding dry riverbed carved down the canyon floor
    ctx.strokeStyle = 'rgba(28, 13, 8, 0.48)';
    ctx.lineWidth = 32;
    ctx.lineCap = 'round';
    const riverShift = scrollOffset * 0.45;
    ctx.beginPath();
    for (let y = -60; y <= height + 60; y += 44) {
      const rx = width * 0.5 + Math.sin((y - riverShift) * 0.0065) * (width * 0.24);
      if (y === -60) ctx.moveTo(rx, y);
      else ctx.lineTo(rx, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(180, 112, 68, 0.16)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Jagged stepped rocky mesas/plateaus with dark escarpment shadows
    for (const p of props) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const rx = p.w * 0.54;
      const ry = p.h * 0.38;

      // Cliff drop shadow
      ctx.fillStyle = 'rgba(18, 8, 4, 0.48)';
      traceOrganicPoly(ctx, rx * 1.02, ry * 1.02, p.seed, 9, 0.2, 14, 16);
      ctx.fill();

      // Lower canyon terrace
      ctx.fillStyle = '#6B3820';
      traceOrganicPoly(ctx, rx, ry, p.seed, 9, 0.2);
      ctx.fill();

      // Upper sun-baked mesa cap
      ctx.fillStyle = '#8C4E2E';
      traceOrganicPoly(ctx, rx * 0.72, ry * 0.7, p.seed + 0.5, 8, 0.18, -rx * 0.06, -ry * 0.06);
      ctx.fill();

      // Lit ridge highlight
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }
  } else if (biome === 'city') {
    // Illuminated futuristic night city block grid & glowing arteries
    const grid = 88;
    const gy0 = (scrollOffset * 0.7) % grid;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let y = gy0 - grid; y < height + grid; y += grid) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    for (let x = grid * 0.5; x < width; x += grid) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    ctx.stroke();

    // Skyscraper blocks & industrial bases
    for (const p of props) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const bw = p.w * 0.92;
      const bh = p.h * 0.75;

      // Tower shadow
      ctx.fillStyle = 'rgba(2, 5, 14, 0.65)';
      ctx.fillRect(-bw * 0.5 + 10, -bh * 0.5 + 12, bw, bh);

      // Rooftop body
      ctx.fillStyle = '#111F38';
      ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.lineWidth = 1;
      ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);

      // Illuminated window rows & helipad
      ctx.fillStyle = p.variant === 0 ? 'rgba(251, 191, 36, 0.45)' : 'rgba(56, 189, 248, 0.42)';
      for (let wy = -bh * 0.36; wy < bh * 0.36; wy += 16) {
        for (let wx = -bw * 0.34; wx < bw * 0.34; wx += 14) {
          if (((Math.floor(wx + wy + p.seed) % 3) + 3) % 3 !== 0) {
            ctx.fillRect(wx, wy, 6, 4);
          }
        }
      }
      if (p.variant === 2) {
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.4)';
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(bw, bh) * 0.22, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sweeping nocturnal searchlights (holofotes)
    for (let i = 0; i < 2; i++) {
      const originX = i === 0 ? width * 0.16 : width * 0.84;
      const originY = height + 20;
      const sweep = -Math.PI * 0.5 + Math.sin(time * (0.65 + i * 0.22) + i * 2) * 0.42;
      const len = height * 0.95;
      ctx.save();
      ctx.translate(originX, originY);
      ctx.rotate(sweep);
      const cone = ctx.createLinearGradient(0, 0, len, 0);
      cone.addColorStop(0, 'rgba(125, 211, 252, 0.18)');
      cone.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(len, -58);
      ctx.lineTo(len, 58);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Deep Space: crisp multi-depth starfield + distant orbital stations
    for (const s of stars) {
      const twinkle = 0.72 + 0.28 * Math.sin(time * 3.5 + s.x);
      ctx.globalAlpha = s.alpha * twinkle;
      ctx.fillStyle = s.tint;
      ctx.fillRect(s.x, s.y, s.size, s.size * (s.speed > 56 ? 3.5 : 1.2));
    }
    ctx.globalAlpha = 1;

    // Distant orbital ring structures
    for (const p of props) {
      if (p.variant !== 0) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, p.w * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-p.w * 0.7, 0);
      ctx.lineTo(p.w * 0.7, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawBiomeAtmosphere(
  ctx: CanvasRenderingContext2D,
  biome: BiomeId,
  state: RenderContextState,
): void {
  const { clouds, stars } = state;

  // High-speed altitude wind streaks (non-space biomes)
  if (biome !== 'space') {
    ctx.fillStyle = biome === 'canyon' ? 'rgba(253, 186, 116, 0.28)' : 'rgba(224, 242, 254, 0.26)';
    for (const s of stars) {
      if (s.speed < 48) continue;
      ctx.globalAlpha = s.alpha * 0.55;
      ctx.fillRect(s.x, s.y, 1.2, 10);
    }
    ctx.globalAlpha = 1;

    // Layered volumetric clouds or canyon dust wisps
    ctx.fillStyle =
      biome === 'canyon'
        ? '#FDBA74'
        : biome === 'city'
          ? '#64748B'
          : '#E0F2FE';
    for (const cl of clouds) {
      ctx.globalAlpha = biome === 'ocean' ? cl.alpha * 1.45 : cl.alpha * 0.9;
      ctx.beginPath();
      for (const p of cl.puffs) {
        ctx.moveTo(cl.x + p.ox + p.r, cl.y + p.oy);
        ctx.arc(cl.x + p.ox, cl.y + p.oy, p.r, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawObstacle(ctx: CanvasRenderingContext2D, obs: RenderObstacle): void {
  const spriteKey: SpriteKey = `obs_${obs.kind}`;
  const sprite = getCachedSprite(spriteKey);
  const drawSize = obs.radius * 2.24;
  const half = drawSize * 0.5;
  const flash = obs.hitFlash > 0;

  // Altitude cast shadow
  ctx.save();
  ctx.translate(obs.x + 12, obs.y + 16);
  ctx.rotate(obs.rotation);
  if (sprite?.shadowCanvas) {
    ctx.drawImage(sprite.shadowCanvas, -half, -half, drawSize, drawSize);
  } else {
    ctx.fillStyle = 'rgba(2, 6, 16, 0.34)';
    traceObstaclePath(ctx, obs);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.translate(obs.x, obs.y);
  ctx.rotate(obs.rotation);

  if (sprite) {
    ctx.drawImage(sprite.img, -half, -half, drawSize, drawSize);
    if (flash && sprite.flashCanvas) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(sprite.flashCanvas, -half, -half, drawSize, drawSize);
      ctx.restore();
    }
  } else {
    traceObstaclePath(ctx, obs);
    ctx.fillStyle = flash ? '#FFFFFF' : obs.destructible ? '#64748B' : '#334155';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#0B1120';
    ctx.stroke();
  }

  // Glowing fracture lines when destructible rock/asteroid is damaged
  if (obs.destructible) {
    const dmgRatio = 1 - obs.hp / Math.max(1, obs.maxHp);
    if (dmgRatio > 0.25) {
      ctx.strokeStyle = dmgRatio > 0.6 ? '#F59E0B' : 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-obs.radius * 0.45, -obs.radius * 0.2);
      ctx.lineTo(0, obs.radius * 0.1);
      ctx.lineTo(obs.radius * 0.48, -obs.radius * 0.35);
      ctx.moveTo(0, obs.radius * 0.1);
      ctx.lineTo(obs.radius * 0.15, obs.radius * 0.55);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function traceObstaclePath(ctx: CanvasRenderingContext2D, obs: RenderObstacle): void {
  if (!obs.destructible) {
    const r = obs.radius;
    ctx.beginPath();
    ctx.roundRect(-r * 0.92, -r * 0.72, r * 1.84, r * 1.44, 6);
    return;
  }
  ctx.beginPath();
  obs.vertices.forEach((v, i) => {
    const px = Math.cos(v.angle) * v.dist;
    const py = Math.sin(v.angle) * v.dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function drawXpOrb(
  ctx: CanvasRenderingContext2D,
  orb: RenderOrb,
  playerX: number,
  playerY: number,
  time: number,
): void {
  if (orb.pulled) {
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(orb.x, orb.y);
    ctx.lineTo(playerX, playerY);
    ctx.stroke();
  }
  const pulse = 1 + Math.sin(time * 9 + orb.age * 4) * 0.15;
  const r = (orb.value >= 12 ? 7.5 : 5.5) * pulse;
  ctx.save();
  ctx.translate(orb.x, orb.y);

  ctx.fillStyle = 'rgba(245, 158, 11, 0.26)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.78, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.78, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FEF3C7';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.48);
  ctx.lineTo(r * 0.36, 0);
  ctx.lineTo(0, r * 0.48);
  ctx.lineTo(-r * 0.36, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPickupCapsule(ctx: CanvasRenderingContext2D, p: RenderPickup, time: number): void {
  const pulse = 1 + Math.sin(time * 6.5 + p.age * 2) * 0.1;
  const colorMap: Record<ConsumableType, { bg: string; glow: string; ring: string }> = {
    medkit: { bg: '#059669', glow: 'rgba(16, 185, 129, 0.3)', ring: '#6EE7B7' },
    quickShield: { bg: '#0284C7', glow: 'rgba(56, 189, 248, 0.32)', ring: '#7DD3FC' },
    overdrive: { bg: '#D97706', glow: 'rgba(245, 158, 11, 0.34)', ring: '#FDE68A' },
    magnet: { bg: '#7C3AED', glow: 'rgba(167, 139, 250, 0.34)', ring: '#DDD6FE' },
    weaponMod: { bg: '#0F766E', glow: 'rgba(45, 212, 191, 0.34)', ring: '#99F6E4' },
  };
  const palette = colorMap[p.type];
  const r = 15;
  const sprite = getCachedSprite(`pickup_${p.type}`);

  ctx.save();
  ctx.translate(p.x, p.y);

  // Pulsing beacon halo (makes pickups unmistakably distinct from enemy shots)
  ctx.fillStyle = palette.glow;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.65 * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = palette.ring;
  ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.32, time * 2, time * 2 + Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  if (sprite) {
    if (sprite.shadowCanvas) {
      ctx.drawImage(sprite.shadowCanvas, -14, -12, 36, 36);
    }
    ctx.drawImage(sprite.img, -18, -18, 36, 36);
  } else {
    ctx.fillStyle = palette.bg;
    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Crisp weapon-type tag for temporary weapon capsules
  if (p.type === 'weaponMod') {
    const shortTag =
      p.weaponGrant === 'spread'
        ? '3X'
        : p.weaponGrant === 'piercing'
          ? 'PR'
          : p.weaponGrant === 'auxMissiles'
            ? 'MS'
            : 'LS';
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)';
    ctx.fillRect(-10, 8, 20, 11);
    ctx.fillStyle = '#99F6E4';
    ctx.font = '700 9px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(shortTag, 0, 14);
  }

  ctx.restore();
}

function drawShortContinuousLaser(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  range: number,
  time: number,
): void {
  const flicker = 1 + Math.sin(time * 60) * 0.12;
  const topY = Math.max(0, y - range);
  const h = y - topY;
  const outerW = 14 * flicker;
  const coreW = 5 * flicker;

  ctx.save();
  const grad = ctx.createLinearGradient(x - outerW, 0, x + outerW, 0);
  grad.addColorStop(0, 'rgba(45, 212, 191, 0)');
  grad.addColorStop(0.3, 'rgba(45, 212, 191, 0.55)');
  grad.addColorStop(0.5, 'rgba(240, 253, 250, 0.96)');
  grad.addColorStop(0.7, 'rgba(45, 212, 191, 0.55)');
  grad.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - outerW, topY, outerW * 2, h);

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(x - coreW * 0.5, topY, coreW, h);

  // Focusing tip flare
  ctx.fillStyle = 'rgba(94, 234, 212, 0.78)';
  ctx.beginPath();
  ctx.arc(x, topY, 9 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 10 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayerLaser(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  remaining: number,
): void {
  const flicker = 1 + Math.sin(time * 52) * 0.14;
  const fade = Math.min(1, remaining * 4);
  const outerW = 34 * flicker * fade;
  const coreW = 12 * flicker * fade;

  ctx.save();
  const grad = ctx.createLinearGradient(x - outerW, 0, x + outerW, 0);
  grad.addColorStop(0, 'rgba(244, 63, 94, 0)');
  grad.addColorStop(0.28, 'rgba(244, 63, 94, 0.45)');
  grad.addColorStop(0.5, 'rgba(255, 228, 230, 0.95)');
  grad.addColorStop(0.72, 'rgba(244, 63, 94, 0.45)');
  grad.addColorStop(1, 'rgba(244, 63, 94, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(x - outerW, 0, outerW * 2, y);

  ctx.fillStyle = `rgba(255, 255, 255, ${0.92 * fade})`;
  ctx.fillRect(x - coreW * 0.5, 0, coreW, y);

  ctx.fillStyle = `rgba(251, 113, 133, ${0.75 * fade})`;
  ctx.beginPath();
  ctx.arc(x, y, 18 * flicker, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayerShip(ctx: CanvasRenderingContext2D, player: RenderPlayer, time: number): void {
  const cfg = SHIPS[player.shipId];
  const sprite = getCachedSprite(`ship_${player.shipId}`);
  const blinkOff = player.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0;
  const bank = Math.max(-0.22, Math.min(0.22, player.vx / 1300));
  const drawSize = 66;
  const half = drawSize * 0.5;

  // 1. Altitude cast shadow displaced below-right (exact aircraft silhouette)
  ctx.save();
  ctx.translate(player.x + 14, player.y + 20 + player.recoil);
  ctx.scale((1 - Math.abs(bank) * 0.35) * 0.92, 0.92);
  ctx.rotate(bank * 0.45);
  if (sprite?.shadowCanvas) {
    ctx.drawImage(sprite.shadowCanvas, -half, -half, drawSize, drawSize);
  } else {
    ctx.fillStyle = 'rgba(2, 6, 16, 0.36)';
    tracePlayerSilhouette(ctx, player.shipId);
    ctx.fill();
  }
  ctx.restore();

  // 2. Main preloaded SVG aircraft sprite + dynamic animated thruster flames
  ctx.save();
  ctx.translate(player.x, player.y + player.recoil);
  ctx.scale(1 - Math.abs(bank) * 0.35, 1);
  ctx.rotate(bank * 0.45);

  if (blinkOff) {
    ctx.globalAlpha = 0.48;
  }

  // Dynamic multi-stage thruster flames emerging cleanly from SVG exhaust nozzles
  const overdriveBoost = player.overdriveTimer > 0 ? 1.48 : 1;
  const flameLen = (17 + Math.sin(time * 48) * 4.8) * overdriveBoost;
  const flameTint = player.overdriveTimer > 0 ? '#FBBF24' : cfg.glowColor;
  const engines =
    player.shipId === 'bastion'
      ? [-14.5, 14.5]
      : player.shipId === 'tempest'
        ? [-11.5, 0, 11.5]
        : player.shipId === 'blade'
          ? [-6.2, 6.2]
          : [-7.0, 7.0];
  const ey = player.shipId === 'blade' ? 21 : 19.5;

  for (const ex of engines) {
    // Soft afterburner bloom
    ctx.fillStyle = player.overdriveTimer > 0 ? 'rgba(251, 191, 36, 0.24)' : 'rgba(56, 189, 248, 0.2)';
    ctx.beginPath();
    ctx.ellipse(ex, ey + flameLen * 0.32, 6.2, flameLen * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    // Outer jet cone
    const fGrad = ctx.createLinearGradient(ex, ey, ex, ey + flameLen);
    fGrad.addColorStop(0, '#FFFFFF');
    fGrad.addColorStop(0.32, flameTint);
    fGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(ex - 4.0, ey);
    ctx.lineTo(ex + 4.0, ey);
    ctx.lineTo(ex, ey + flameLen);
    ctx.closePath();
    ctx.fill();

    // Inner white-hot shock diamond
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(ex - 1.8, ey);
    ctx.lineTo(ex + 1.8, ey);
    ctx.lineTo(ex, ey + flameLen * 0.46);
    ctx.closePath();
    ctx.fill();
  }

  // Draw crisp preloaded SVG ship centered on hitbox
  if (sprite) {
    ctx.drawImage(sprite.img, -half, -half, drawSize, drawSize);
    if (player.hitFlash > 0 && sprite.flashCanvas) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, player.hitFlash * 8 + 0.35);
      ctx.drawImage(sprite.flashCanvas, -half, -half, drawSize, drawSize);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = player.hitFlash > 0 ? '#FFFFFF' : cfg.primaryColor;
    tracePlayerSilhouette(ctx, player.shipId);
    ctx.fill();
  }

  ctx.restore();

  // Quick 1-hit reactive shield ring (from Blue Consumable Drop)
  if (player.quickShield && player.shieldTimer <= 0) {
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 33 + Math.sin(time * 8) * 1.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.fill();
    ctx.restore();
  }

  // Subtle Graze electric halo flash on close dodge
  if (player.grazeFlash > 0) {
    const gf = Math.min(1, player.grazeFlash * 3.5);
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = `rgba(250, 204, 21, ${0.72 * gf})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 36 + (1 - gf) * 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Roguelike Orbital Drones (spin around aircraft blocking enemy bullets & damaging foes)
  if (player.orbitalDrones > 0) {
    const orbitR = 46;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, orbitR, 0, Math.PI * 2);
    ctx.stroke();

    for (let i = 0; i < player.orbitalDrones; i++) {
      const a = player.droneAngle + (i / player.orbitalDrones) * Math.PI * 2;
      const dx = Math.cos(a) * orbitR;
      const dy = Math.sin(a) * orbitR;

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(a + Math.PI * 0.5);

      ctx.fillStyle = 'rgba(45, 212, 191, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0F172A';
      ctx.strokeStyle = '#2DD4BF';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 4);
      ctx.lineTo(0, 7);
      ctx.lineTo(-7, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.arc(0, -1, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  // Energy Shield Special Hexagonal Barrier
  if (player.shieldTimer > 0) {
    const fade = Math.min(1, player.shieldTimer * 2.5);
    const pulse = 1 + Math.sin(time * 12) * 0.04;
    const sr = 40 * pulse;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(time * 0.9);
    ctx.fillStyle = `rgba(56, 189, 248, ${0.15 * fade})`;
    ctx.strokeStyle = `rgba(125, 211, 252, ${0.9 * fade})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const px = Math.cos(a) * sr;
      const py = Math.sin(a) * sr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function tracePlayerSilhouette(ctx: CanvasRenderingContext2D, shipId: ShipId): void {
  ctx.beginPath();
  if (shipId === 'blade') {
    ctx.moveTo(0, -30);
    ctx.lineTo(28, -8);
    ctx.lineTo(10, 20);
    ctx.lineTo(-10, 20);
    ctx.lineTo(-28, -8);
  } else if (shipId === 'bastion') {
    ctx.moveTo(0, -25);
    ctx.lineTo(27, -4);
    ctx.lineTo(27, 14);
    ctx.lineTo(21, 19);
    ctx.lineTo(-21, 19);
    ctx.lineTo(-27, 14);
    ctx.lineTo(-27, -4);
  } else {
    const w = shipId === 'tempest' ? 31 : 27;
    ctx.moveTo(0, -28);
    ctx.lineTo(w, 11);
    ctx.lineTo(w - 4, 17);
    ctx.lineTo(0, 20);
    ctx.lineTo(-(w - 4), 17);
    ctx.lineTo(-w, 11);
  }
  ctx.closePath();
}

function drawSupportAuras(
  ctx: CanvasRenderingContext2D,
  enemies: RenderEnemy[],
  time: number,
): void {
  const auraR = 165;
  for (const sup of enemies) {
    if (!sup.active || sup.dying > 0 || sup.type !== 'support') continue;

    ctx.save();
    ctx.translate(sup.x, sup.y);
    const pulse = 0.85 + Math.sin(time * 4.5) * 0.15;

    ctx.fillStyle = `rgba(56, 189, 248, ${0.075 * pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(56, 189, 248, ${0.38 * pulse})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([8, 7]);
    ctx.rotate(time * 0.4);
    ctx.beginPath();
    ctx.arc(0, 0, auraR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Energy shield tether beams to nearby shielded allies
    ctx.save();
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 1.8;
    for (const ally of enemies) {
      if (!ally.active || ally.dying > 0 || ally === sup) continue;
      const dx = ally.x - sup.x;
      const dy = ally.y - sup.y;
      if (dx * dx + dy * dy <= auraR * auraR) {
        ctx.beginPath();
        ctx.moveTo(sup.x, sup.y);
        ctx.lineTo(ally.x, ally.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}

function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: RenderEnemy,
  viewWidth: number,
  viewHeight: number,
  time: number,
): void {
  const isHeavy = e.type === 'bomber' || e.type === 'cruiser';
  const shadowOffX = isHeavy ? 18 : 11;
  const shadowOffY = isHeavy ? 24 : 15;

  // World-space Kamikaze lock reticle & trajectory alert
  if (e.type === 'kamikaze' && e.telegraph > 0 && e.dying === 0 && e.lockX !== null && e.lockY !== null) {
    ctx.save();
    const blink = 0.45 + 0.55 * Math.abs(Math.sin(time * 24));
    ctx.strokeStyle = `rgba(244, 63, 94, ${0.55 * blink})`;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.lockX, e.lockY);
    ctx.stroke();
    ctx.setLineDash([]);

    const r = 18 - e.telegraph * 5;
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.85 * blink})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.lockX, e.lockY, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(e.lockX - r - 4, e.lockY);
    ctx.lineTo(e.lockX + r + 4, e.lockY);
    ctx.moveTo(e.lockX, e.lockY - r - 4);
    ctx.lineTo(e.lockX, e.lockY + r + 4);
    ctx.stroke();
    ctx.restore();
  }

  // World-space Sniper thin red laser sight warning line (tracks then locks bright for 0.5s!)
  if (e.type === 'sniper' && e.telegraph > 0 && e.dying === 0) {
    ctx.save();
    const dist = Math.hypot(viewWidth, viewHeight);
    const tx = e.x + Math.cos(e.aimAngle) * dist;
    const ty = e.y + Math.sin(e.aimAngle) * dist;
    const lockFlash = e.locked ? 0.5 + 0.5 * Math.sin(time * 50) : 0;

    ctx.strokeStyle = e.locked
      ? `rgba(255, 110, 130, ${0.8 + lockFlash * 0.2})`
      : `rgba(244, 63, 94, ${0.42 + e.telegraph * 0.45})`;
    ctx.lineWidth = e.locked ? 2.4 : 1.2;
    if (!e.locked) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(e.x, e.y + 12);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.setLineDash([]);

    if (e.locked) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(e.x, e.y + 12);
      ctx.lineTo(tx, ty);
      ctx.stroke();
    }
    ctx.restore();
  }

  const sprite = getCachedSprite(`enemy_${e.type}`);
  const sizeMap: Record<EnemyType, number> = {
    scout: 48,
    striker: 56,
    kamikaze: 52,
    support: 64,
    sniper: 60,
    bomber: 78,
    cruiser: 80,
  };
  const drawSize = sizeMap[e.type];
  const half = drawSize * 0.5;
  const rotAngle = e.type === 'kamikaze' || e.type === 'sniper' ? e.aimAngle - Math.PI * 0.5 : 0;

  // 1. Altitude cast shadow using exact pre-baked SVG silhouette (skip when dissolving)
  if (e.dying === 0) {
    ctx.save();
    ctx.translate(e.x + shadowOffX, e.y + shadowOffY);
    if (rotAngle !== 0) ctx.rotate(rotAngle);
    ctx.scale(0.92, 0.92);
    if (sprite?.shadowCanvas) {
      ctx.drawImage(sprite.shadowCanvas, -half, -half, drawSize, drawSize);
    } else {
      ctx.fillStyle = 'rgba(2, 6, 16, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 0, e.radius * 0.95, e.radius * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.dying > 0) {
    const s = 1 + (1 - e.dying) * 0.45;
    ctx.scale(s, s);
    ctx.globalAlpha = Math.max(0, e.dying);
  }

  // Subtle telegraph on Striker / Bomber / Cruiser
  if (e.telegraph > 0 && e.dying === 0) {
    if (e.type === 'striker') {
      ctx.save();
      ctx.strokeStyle = `rgba(244, 63, 94, ${0.24 + e.telegraph * 0.58})`;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(e.aimAngle) * 220, Math.sin(e.aimAngle) * 220);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (e.type === 'bomber' || e.type === 'cruiser') {
      ctx.strokeStyle = `rgba(251, 146, 60, ${0.35 + e.telegraph * 0.6})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, e.radius * (1.5 - e.telegraph * 0.38), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  const flash = e.hitFlash > 0;

  ctx.save();
  if (rotAngle !== 0) {
    ctx.rotate(rotAngle);
  }

  // Dynamic rear thruster flames positioned behind SVG exhausts
  if (e.dying === 0) {
    if (e.type === 'scout') {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.8)';
      ctx.beginPath();
      ctx.moveTo(-3.5, -16);
      ctx.lineTo(3.5, -16);
      ctx.lineTo(0, -25 - Math.sin(time * 38) * 3.5);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'striker') {
      for (const tx of [-7, 7]) {
        ctx.fillStyle = 'rgba(251, 146, 60, 0.78)';
        ctx.beginPath();
        ctx.moveTo(tx - 3, -18);
        ctx.lineTo(tx + 3, -18);
        ctx.lineTo(tx, -27 - Math.sin(time * 40 + tx) * 3);
        ctx.closePath();
        ctx.fill();
      }
    } else if (e.type === 'kamikaze') {
      ctx.fillStyle = e.locked ? '#FDE047' : '#FB923C';
      ctx.beginPath();
      ctx.moveTo(-5, -15);
      ctx.lineTo(5, -15);
      ctx.lineTo(0, -31 - Math.sin(time * 54) * 5.5);
      ctx.closePath();
      ctx.fill();
    } else if (e.type === 'cruiser') {
      for (const tx of [-19, -8, 8, 19]) {
        ctx.fillStyle = 'rgba(244, 63, 94, 0.76)';
        ctx.beginPath();
        ctx.ellipse(tx, -25, 3.8, 8.5 + Math.sin(time * 34 + tx) * 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Draw crisp preloaded SVG enemy sprite centered on hitbox
  if (sprite) {
    ctx.drawImage(sprite.img, -half, -half, drawSize, drawSize);
    if (flash && sprite.flashCanvas) {
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.drawImage(sprite.flashCanvas, -half, -half, drawSize, drawSize);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = flash ? '#FFFFFF' : '#E11D48';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Class-specific dynamic animated details layered cleanly over the SVG sprite
  if (!flash && e.dying === 0) {
    if (e.type === 'support') {
      ctx.save();
      ctx.rotate(time * 2.4);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    } else if (e.type === 'sniper') {
      ctx.fillStyle = e.locked ? '#FFFFFF' : 'rgba(244, 63, 94, 0.92)';
      ctx.beginPath();
      ctx.arc(0, 6, e.locked ? 4.4 : 3.0, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'bomber') {
      // 4 animated spinning propeller blurs aligned with the bomber SVG nacelles
      for (const px of [-24, -12.5, 12.5, 24]) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.25)';
        ctx.beginPath();
        ctx.ellipse(px, 12.5, 6.2, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
        const bladeSpan = Math.cos(time * 34 + px) * 6;
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px - bladeSpan, 12.5);
        ctx.lineTo(px + bladeSpan, 12.5);
        ctx.stroke();
      }
      const pulse = 0.72 + Math.sin(time * 10) * 0.24;
      ctx.fillStyle = `rgba(244, 63, 94, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 2, 5.5 + e.telegraph * 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'cruiser' && e.telegraph > 0) {
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 2, 10 + e.telegraph * 4, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();

  // Cyan shield ring when protected by a Support vessel!
  if (e.shielded && e.dying === 0) {
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Incendiary DoT flames when burning!
  if (e.burnTimer > 0 && e.dying === 0) {
    for (let f = 0; f < 3; f++) {
      const fx = Math.sin(time * 16 + f * 2.1) * (e.radius * 0.55);
      const fy = Math.cos(time * 14 + f * 1.7) * (e.radius * 0.4) - 4;
      ctx.fillStyle = f % 2 === 0 ? 'rgba(251, 146, 60, 0.85)' : 'rgba(250, 204, 21, 0.9)';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Damage bar when injured
  if (e.dying === 0 && e.hp < e.maxHp && e.hp > 0) {
    const bw = e.radius * 1.9;
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(2, 6, 23, 0.8)';
    ctx.fillRect(-bw * 0.5, -e.radius - 12, bw, 4);
    ctx.fillStyle = e.shielded ? '#38BDF8' : '#F43F5E';
    ctx.fillRect(-bw * 0.5, -e.radius - 12, bw * ratio, 4);
  }

  ctx.restore();
}

function drawBoss(
  ctx: CanvasRenderingContext2D,
  boss: RenderBoss,
  viewHeight: number,
  time: number,
): void {
  const hw = boss.width * 0.5;
  const hh = boss.height * 0.5;
  const drawW = boss.width * 1.12;
  const drawH = boss.height * 1.24;
  const isPhase2 = boss.phase >= 2;
  const overloadBlink = isPhase2 ? 0.55 + 0.45 * Math.sin(time * 14) : 0;
  const bossSprite = getCachedSprite(`boss_${boss.archetype}`);
  const destructibleTurretSprite = getCachedSprite('boss_turret_destructible');
  const emitterTurretSprite = getCachedSprite('boss_turret_emitter');
  const craterSprite = getCachedSprite('boss_turret_crater');

  // 1. Wide Altitude Cast Shadow from exact pre-baked SVG boss silhouette
  if (boss.dying === 0) {
    ctx.save();
    ctx.translate(boss.x + 22, boss.y + 30);
    if (bossSprite?.shadowCanvas) {
      ctx.drawImage(bossSprite.shadowCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    } else {
      ctx.fillStyle = 'rgba(2, 6, 16, 0.36)';
      ctx.beginPath();
      ctx.ellipse(0, 0, hw * 0.95, hh * 0.95, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.save();
  ctx.translate(boss.x, boss.y);

  if (boss.dying > 0) {
    ctx.globalAlpha = Math.max(0, boss.dying);
  }

  // Phase 2 Red Overload Aura pulsing beneath hull
  if (isPhase2 && boss.dying === 0) {
    ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + overloadBlink * 0.14})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, hw * 1.22, hh * 1.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Boss telegraphed heavy plasma beams (single or dual in Fortress Phase 2)
  const beams = [boss.laserAimX, boss.laserAimX2].filter((x): x is number => x !== null);
  if (beams.length > 0 && boss.dying === 0) {
    for (const aimX of beams) {
      const localAimX = aimX - boss.x;
      if (boss.laserActive) {
        const beamW = 26 + Math.sin(time * 48) * 5;
        const g = ctx.createLinearGradient(localAimX - beamW, 0, localAimX + beamW, 0);
        g.addColorStop(0, 'rgba(244, 63, 94, 0)');
        g.addColorStop(0.3, 'rgba(244, 63, 94, 0.72)');
        g.addColorStop(0.5, '#FFFFFF');
        g.addColorStop(0.7, 'rgba(244, 63, 94, 0.72)');
        g.addColorStop(1, 'rgba(244, 63, 94, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(localAimX - beamW, 24, beamW * 2, viewHeight);
      } else if (boss.telegraph > 0) {
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.35 + boss.telegraph * 0.62})`;
        ctx.lineWidth = 2 + boss.telegraph * 2.5;
        ctx.setLineDash([10, 8]);
        ctx.beginPath();
        ctx.moveTo(localAimX, 24);
        ctx.lineTo(localAimX, viewHeight);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
  }

  // Animated main engine thrusters behind Dreadnought & Carrier hulls
  if (boss.dying === 0) {
    if (boss.archetype === 'dreadnought') {
      for (const tx of [-hw * 0.62, -hw * 0.25, hw * 0.25, hw * 0.62]) {
        ctx.fillStyle = isPhase2 ? 'rgba(244, 63, 94, 0.82)' : 'rgba(251, 146, 60, 0.72)';
        ctx.beginPath();
        ctx.ellipse(tx, -hh - 6, 8, 15 + Math.sin(time * 32 + tx) * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (boss.archetype === 'carrier') {
      for (const tx of [-hw * 0.54, 0, hw * 0.54]) {
        ctx.fillStyle = isPhase2 ? 'rgba(244, 63, 94, 0.82)' : 'rgba(245, 158, 11, 0.78)';
        ctx.beginPath();
        ctx.ellipse(tx, -hh - 6, 9, 16 + Math.sin(time * 32 + tx) * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const flash = boss.hitFlash > 0;

  // Draw imposing preloaded SVG boss hull
  if (bossSprite) {
    ctx.drawImage(bossSprite.img, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
    if (flash && bossSprite.flashCanvas) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.drawImage(bossSprite.flashCanvas, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }
  } else {
    ctx.fillStyle = flash ? '#FFFFFF' : '#334155';
    ctx.beginPath();
    ctx.roundRect(-hw, -hh, boss.width, boss.height, 14);
    ctx.fill();
  }

  // Dynamic archetype overlays (Fortress rotating energy rings, Carrier hangar glow, pulsing core)
  if (!flash && boss.dying === 0) {
    if (boss.archetype === 'fortress') {
      ctx.save();
      ctx.rotate(time * (isPhase2 ? 1.8 : 0.9));
      ctx.strokeStyle = isPhase2 ? '#F43F5E' : boss.secondary;
      ctx.lineWidth = 3.2;
      for (let i = 0; i < 4; i++) {
        const a0 = (i * Math.PI) / 2 + 0.15;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(hw * 0.65, hh * 0.82), a0, a0 + 0.95);
        ctx.stroke();
      }
      ctx.restore();
    } else if (boss.archetype === 'carrier') {
      const bayPulse = 0.35 + 0.35 * Math.sin(time * 12);
      ctx.fillStyle = `rgba(245, 158, 11, ${bayPulse})`;
      ctx.fillRect(-hw * 0.56, -8, 18, 22);
      ctx.fillRect(hw * 0.56 - 18, -8, 18, 22);
    }

    // Pulsing central reactor glow over SVG core
    const corePulse = 1 + Math.sin(time * (isPhase2 ? 18 : 7)) * 0.18;
    ctx.fillStyle = isPhase2 ? 'rgba(244, 63, 94, 0.55)' : 'rgba(255, 241, 242, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 2, 13 * corePulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF1F2';
    ctx.beginPath();
    ctx.arc(0, 2, 5.5 * corePulse, 0, Math.PI * 2);
    ctx.fill();
  }

  // Separate Rotating Gun Turret SVG Sprites mounted onto the Boss hull!
  for (const t of boss.turrets) {
    ctx.save();
    ctx.translate(t.ox, t.oy);

    if (t.destroyed) {
      if (craterSprite) {
        ctx.drawImage(craterSprite.img, -17, -17, 34, 34);
      } else {
        ctx.fillStyle = '#090D16';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = `rgba(251, 146, 60, ${0.35 + 0.38 * Math.sin(time * 16 + t.ox)})`;
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      continue;
    }

    const tFlash = flash || t.hitFlash > 0;
    const tSprite = t.destructible ? destructibleTurretSprite : emitterTurretSprite;
    ctx.save();
    ctx.rotate(t.angle);
    const rx = -t.recoil * 4.5;

    if (tSprite) {
      if (tSprite.shadowCanvas) {
        ctx.drawImage(tSprite.shadowCanvas, rx - 17, -16, 38, 38);
      }
      ctx.drawImage(tSprite.img, rx - 19, -19, 38, 38);
      if (tFlash && tSprite.flashCanvas) {
        ctx.save();
        ctx.globalAlpha = 0.88;
        ctx.drawImage(tSprite.flashCanvas, rx - 19, -19, 38, 38);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = tFlash ? '#FFFFFF' : '#1E293B';
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Individual HP bar above destructible lateral turrets!
    if (t.destructible && boss.dying === 0) {
      const ratio = Math.max(0, t.hp / Math.max(1, t.maxHp));
      ctx.fillStyle = 'rgba(2, 6, 23, 0.85)';
      ctx.fillRect(-16, -22, 32, 4);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-16, -22, 32 * ratio, 4);
    }

    ctx.restore();
  }

  ctx.restore();
}

function drawBullet(ctx: CanvasRenderingContext2D, b: RenderBullet): void {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);

  if (b.style === 'missile') {
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(-6, -3.8);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-6, 3.8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(4.5, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.style === 'sniper') {
    // Ultra-fast high-energy red sniper rail bolt
    ctx.fillStyle = 'rgba(244, 63, 94, 0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 28, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F43F5E';
    ctx.fillRect(-22, -2.8, 44, 5.6);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-16, -1.3, 34, 2.6);
  } else if (b.style === 'piercing') {
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-14, -3.4);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, 3.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-8, -1.3, 21, 2.6);
  } else if (b.fromPlayer) {
    const len = b.style === 'heavy' ? 18 : 14;
    const thick = b.style === 'heavy' ? 5.2 : 3.2;

    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.34;
    ctx.beginPath();
    ctx.ellipse(0, 0, len * 0.85, thick * 1.45, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.roundRect(-len * 0.5, -thick * 0.5, len, thick, thick * 0.5);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-len * 0.32, -thick * 0.24, len * 0.64, thick * 0.48, 2);
    ctx.fill();
  } else {
    if (b.style === 'needle') {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -4);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(2, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = b.color;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFF1F2';
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}
