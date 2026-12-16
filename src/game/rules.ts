import {
  BIOME_ORDER,
  BOSS_ROSTER,
  BOSS_RUSH_BIOMES,
  DIFFICULTIES,
  ROGUELIKE_CARD_ORDER,
} from './config';
import type {
  BiomeId,
  BossArchetype,
  ConsumableType,
  DifficultyId,
  EnemyType,
  GameModeId,
  RoguelikeCardId,
  RunModifiers,
  WaveSpawnEntry,
  WeaponModeId,
} from './types';

export function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export function circlesOverlap(
  ax: number,
  ay: number,
  ar: number,
  bx: number,
  by: number,
  br: number,
): boolean {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy <= r * r;
}

export function getBiomeForWave(wave: number): BiomeId {
  const safeWave = Math.max(1, Math.floor(wave));
  const index = Math.floor((safeWave - 1) / 2) % BIOME_ORDER.length;
  return BIOME_ORDER[index];
}

export function isBossWave(wave: number): boolean {
  return wave > 0 && wave % 3 === 0;
}

export function getBossForWave(wave: number, difficultyId: DifficultyId): {
  archetype: BossArchetype;
  name: string;
  maxHp: number;
  accent: string;
  secondary: string;
  tier: number;
} {
  const bossIndex = Math.max(0, Math.floor(wave / 3) - 1);
  const template = BOSS_ROSTER[bossIndex % BOSS_ROSTER.length];
  const cycle = Math.floor(bossIndex / BOSS_ROSTER.length);
  const diff = DIFFICULTIES[difficultyId];
  const cycleMult = Math.pow(1.68, cycle);
  const maxHp = Math.round(template.baseHp * cycleMult * diff.enemyHpMult);

  return {
    archetype: template.archetype,
    name: cycle > 0 ? `${template.name} Mk-${cycle + 1}` : template.name,
    maxHp,
    accent: template.accent,
    secondary: template.secondary,
    tier: bossIndex,
  };
}

/**
 * Returns the exact sequential boss template for Boss Rush stages 1..3:
 * 1: Encouraçado Celeste -> 2: Nave Mãe Enxame -> 3: Fortaleza Orbital
 */
export function getBossForRushStage(stage: number, difficultyId: DifficultyId): {
  archetype: BossArchetype;
  name: string;
  maxHp: number;
  accent: string;
  secondary: string;
  tier: number;
  biome: BiomeId;
} {
  const idx = clamp(Math.floor(stage) - 1, 0, BOSS_ROSTER.length - 1);
  const template = BOSS_ROSTER[idx];
  const diff = DIFFICULTIES[difficultyId];
  const maxHp = Math.round(template.baseHp * diff.enemyHpMult);
  return {
    archetype: template.archetype,
    name: template.name,
    maxHp,
    accent: template.accent,
    secondary: template.secondary,
    tier: idx,
    biome: BOSS_RUSH_BIOMES[idx] ?? 'space',
  };
}

/**
 * Determines whether a Roguelike 3-Card choice should trigger after clearing a wave.
 * - Arcade: every 3 waves (after each boss)
 * - Pure Survival: every 2 waves (faster tactical adaptation)
 * - Boss Rush: offered before each boss stage (handled separately by bossRushStage)
 */
export function shouldOfferCardAfterWave(mode: GameModeId, wave: number): boolean {
  if (wave <= 0) return false;
  if (mode === 'pureSurvival') return wave % 2 === 0;
  if (mode === 'arcade') return isBossWave(wave);
  return false;
}

export function generateWavePlan(wave: number, difficultyId: DifficultyId): WaveSpawnEntry[] {
  const diff = DIFFICULTIES[difficultyId];
  const density = diff.spawnDensityMult;
  const entries: WaveSpawnEntry[] = [];

  if (isBossWave(wave)) {
    // Brief tactical vanguard before the boss arrives
    entries.push({
      type: 'kamikaze',
      count: Math.max(2, Math.round(3 * density)),
      formation: 'flank',
      delay: 0.6,
    });
    return entries;
  }

  if (wave === 1) {
    // Rich immediate introduction: scouts -> kamikaze -> support + striker -> sniper
    entries.push({ type: 'scout', count: Math.max(3, Math.round(4 * density)), formation: 'vee', delay: 0.65 });
    entries.push({ type: 'kamikaze', count: Math.max(2, Math.round(3 * density)), formation: 'flank', delay: 3.1 });
    entries.push({ type: 'support', count: 1, formation: 'line', delay: 5.8 });
    entries.push({ type: 'striker', count: Math.max(2, Math.round(2 * density)), formation: 'flank', delay: 6.1 });
    entries.push({ type: 'sniper', count: difficultyId === 'impossible' ? 2 : 1, formation: 'line', delay: 9.2 });
    return entries;
  }

  if (wave === 2) {
    entries.push({ type: 'kamikaze', count: Math.max(3, Math.round(3 * density)), formation: 'stagger', delay: 0.65 });
    entries.push({ type: 'support', count: 1, formation: 'line', delay: 3.1 });
    entries.push({ type: 'cruiser', count: 1, formation: 'line', delay: 3.4 });
    entries.push({ type: 'sniper', count: Math.max(1, Math.round(2 * density)), formation: 'flank', delay: 6.8 });
    entries.push({ type: 'bomber', count: 1, formation: 'line', delay: 9.8 });
    return entries;
  }

  const groupCount = Math.min(7, 4 + Math.floor(wave * 0.55));
  let cursorDelay = 0.65;

  // Deterministic tactical rotation ensuring zero repetitive spam
  const tacticalPool: EnemyType[] = [
    'kamikaze',
    'support',
    'sniper',
    'cruiser',
    'striker',
    'bomber',
    'scout',
  ];

  for (let g = 0; g < groupCount; g++) {
    const type = tacticalPool[(wave * 3 + g * 2) % tacticalPool.length];
    let baseCount = 2;
    let formation: WaveSpawnEntry['formation'] = 'vee';

    if (type === 'scout') {
      baseCount = 4 + Math.min(4, Math.floor(wave / 2));
      formation = 'vee';
    } else if (type === 'kamikaze') {
      baseCount = 3 + Math.min(4, Math.floor(wave / 2));
      formation = 'stagger';
    } else if (type === 'support') {
      baseCount = wave >= 7 && difficultyId === 'impossible' ? 2 : 1;
      formation = 'line';
    } else if (type === 'sniper') {
      baseCount = 1 + Math.min(2, Math.floor(wave / 3));
      formation = 'flank';
    } else if (type === 'cruiser') {
      baseCount = 1 + (wave >= 8 && difficultyId === 'impossible' ? 1 : 0);
      formation = 'line';
    } else if (type === 'bomber') {
      baseCount = 1 + Math.min(2, Math.floor(wave / 5));
      formation = 'line';
    } else {
      baseCount = 2 + Math.min(3, Math.floor(wave / 3));
      formation = 'flank';
    }

    entries.push({
      type,
      count: type === 'support' || type === 'cruiser' ? baseCount : Math.max(1, Math.round(baseCount * density)),
      formation,
      delay: Number(cursorDelay.toFixed(2)),
    });

    // When a Support ship spawns, pair it closely with an escort group so its shield aura matters immediately
    if (type === 'support') {
      entries.push({
        type: g % 2 === 0 ? 'striker' : 'cruiser',
        count: g % 2 === 0 ? Math.max(2, Math.round(2 * density)) : 1,
        formation: 'flank',
        delay: Number((cursorDelay + 0.35).toFixed(2)),
      });
    }

    const paceDiv = difficultyId === 'impossible' ? 1.25 : 1.0;
    cursorDelay += Math.max(1.6, (3.1 - wave * 0.1) / paceDiv);
  }

  return entries;
}

export function createDefaultRunModifiers(): RunModifiers {
  return {
    ricochetBounces: 0,
    orbitalDrones: 0,
    damageMult: 1,
    maxHpMult: 1,
    fireRateMult: 1,
    speedMult: 1,
    killChargeBonus: 0,
    incendiaryLevel: 0,
    reactiveShieldEachWave: false,
    pickedCards: [],
  };
}

export function rollRoguelikeCards(
  owned: RoguelikeCardId[],
  rng: () => number = Math.random,
): RoguelikeCardId[] {
  // Prioritize cards not yet owned, then allow stacking if pool shrinks
  const unowned = ROGUELIKE_CARD_ORDER.filter((id) => !owned.includes(id));
  const pool = unowned.length >= 3 ? [...unowned] : [...ROGUELIKE_CARD_ORDER];

  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(clamp(rng(), 0, 0.9999) * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 3);
}

export function applyRoguelikeCard(
  mods: RunModifiers,
  cardId: RoguelikeCardId,
): RunModifiers {
  const next: RunModifiers = {
    ...mods,
    pickedCards: [...mods.pickedCards, cardId],
  };

  if (cardId === 'ricochet') {
    next.ricochetBounces += 1;
  } else if (cardId === 'orbitalDrones') {
    next.orbitalDrones = Math.min(4, next.orbitalDrones + 2);
  } else if (cardId === 'glassCannon') {
    next.damageMult = Number((next.damageMult * 1.5).toFixed(3));
    next.maxHpMult = Number(Math.max(0.4, next.maxHpMult * 0.8).toFixed(3));
  } else if (cardId === 'aggressiveRecharge') {
    next.killChargeBonus = Number((next.killChargeBonus + 0.65).toFixed(2));
  } else if (cardId === 'incendiary') {
    next.incendiaryLevel += 1;
  } else if (cardId === 'afterburner') {
    next.fireRateMult = Number((next.fireRateMult * 1.22).toFixed(3));
    next.speedMult = Number((next.speedMult * 1.15).toFixed(3));
  } else if (cardId === 'reactiveArmor') {
    next.reactiveShieldEachWave = true;
  }

  return next;
}

export function computeComboMultiplier(comboCount: number): number {
  const safe = Math.max(0, Math.floor(comboCount));
  return Number(Math.min(4.0, 1 + safe * 0.1).toFixed(1));
}

export function checkBulletGraze(
  bulletX: number,
  bulletY: number,
  bulletRadius: number,
  playerX: number,
  playerY: number,
  hitboxRadius: number,
  grazePadding = 24,
): boolean {
  const hit = circlesOverlap(bulletX, bulletY, bulletRadius, playerX, playerY, hitboxRadius);
  if (hit) return false;
  return circlesOverlap(bulletX, bulletY, bulletRadius, playerX, playerY, hitboxRadius + grazePadding);
}

export function pickSafeObstacleX(
  worldWidth: number,
  obstacleRadius: number,
  existingXs: number[],
  randomUnit: number,
): number {
  const margin = Math.max(46, obstacleRadius + 24);
  const usable = Math.max(40, worldWidth - margin * 2);
  const candidate = margin + clamp(randomUnit, 0, 1) * usable;
  const minSeparation = Math.max(obstacleRadius * 3.4, worldWidth * 0.28);
  for (const ox of existingXs) {
    if (Math.abs(candidate - ox) < minSeparation) {
      const alt = ox > worldWidth * 0.5 ? margin + usable * 0.2 : margin + usable * 0.8;
      return clamp(alt, margin, worldWidth - margin);
    }
  }
  return candidate;
}

export interface ConsumableState {
  hp: number;
  maxHp: number;
  quickShield: boolean;
  overdriveTimer: number;
  magnetTimer: number;
  tempWeaponMode: WeaponModeId | null;
  tempWeaponTimer: number;
}

export function applyConsumableEffect(
  state: ConsumableState,
  type: ConsumableType,
  weaponGrant?: WeaponModeId,
): ConsumableState {
  if (type === 'medkit') {
    const heal = Math.max(20, Math.round(state.maxHp * 0.3));
    return { ...state, hp: Math.min(state.maxHp, state.hp + heal) };
  }
  if (type === 'quickShield') {
    return { ...state, quickShield: true };
  }
  if (type === 'overdrive') {
    return { ...state, overdriveTimer: Math.max(state.overdriveTimer, 7.0) };
  }
  if (type === 'magnet') {
    return { ...state, magnetTimer: Math.max(state.magnetTimer, 6.0) };
  }
  const granted: WeaponModeId =
    weaponGrant && weaponGrant !== 'standard' ? weaponGrant : 'spread';
  return {
    ...state,
    tempWeaponMode: granted,
    tempWeaponTimer: 10.0,
  };
}

export function computeMagnetPull(
  orbX: number,
  orbY: number,
  playerX: number,
  playerY: number,
  magnetRadius: number,
  globalPull = false,
): { vx: number; vy: number; pulled: boolean } {
  const dx = playerX - orbX;
  const dy = playerY - orbY;
  const distSq = dx * dx + dy * dy;
  if (distSq <= 0.001) {
    return { vx: 0, vy: 0, pulled: false };
  }
  if (!globalPull && distSq > magnetRadius * magnetRadius) {
    return { vx: 0, vy: 0, pulled: false };
  }
  const dist = Math.sqrt(distSq);
  const strength = globalPull ? 680 : 260 + (1 - dist / magnetRadius) * 440;
  return {
    vx: (dx / dist) * strength,
    vy: (dy / dist) * strength,
    pulled: true,
  };
}

export function screenToWorld(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
  worldWidth: number,
  worldHeight: number,
): { x: number; y: number } {
  const safeW = Math.max(1, rect.width);
  const safeH = Math.max(1, rect.height);
  return {
    x: clamp(((clientX - rect.left) / safeW) * worldWidth, 0, worldWidth),
    y: clamp(((clientY - rect.top) / safeH) * worldHeight, 0, worldHeight),
  };
}
