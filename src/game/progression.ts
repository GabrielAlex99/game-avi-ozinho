import {
  DEFAULT_SAVE_DATA,
  DIFFICULTIES,
  GAME_MODES,
  SHIPS,
  SPECIALS,
  STORAGE_KEY,
  UPGRADES,
  WEAPON_MODES,
} from './config';
import type {
  ComputedPlayerStats,
  DifficultyId,
  GameModeId,
  RunSummary,
  SaveData,
  ShipId,
  SpecialId,
  UpgradeId,
  WeaponModeId,
} from './types';

export function getUpgradeCost(upgradeId: UpgradeId, currentLevel: number): number {
  const cfg = UPGRADES[upgradeId];
  return Math.round(cfg.baseCost * Math.pow(cfg.costGrowth, currentLevel));
}

/**
 * Computes effective combat stats for a run.
 * In 'pureSurvival' mode, permanent Hangar upgrades are ignored strictly in memory
 * so real purchased upgrades in SaveData / localStorage are NEVER overwritten or lost.
 */
export function computePlayerStats(save: SaveData, mode: GameModeId = 'arcade'): ComputedPlayerStats {
  const ship = SHIPS[save.selectedShip] ?? SHIPS.valkyrie;
  const ignoreUpgrades = mode === 'pureSurvival';
  const dmgLvl = ignoreUpgrades ? 0 : save.upgrades.damage ?? 0;
  const rateLvl = ignoreUpgrades ? 0 : save.upgrades.fireRate ?? 0;
  const armorLvl = ignoreUpgrades ? 0 : save.upgrades.armor ?? 0;
  const magnetLvl = ignoreUpgrades ? 0 : save.upgrades.magnet ?? 0;
  const speedLvl = ignoreUpgrades ? 0 : save.upgrades.speed ?? 0;

  return {
    damage: Math.round(ship.baseDamage * (1 + (dmgLvl * UPGRADES.damage.bonusPerLevel) / 100)),
    fireRate: Number(
      (ship.baseFireRate * (1 + (rateLvl * UPGRADES.fireRate.bonusPerLevel) / 100)).toFixed(2),
    ),
    maxHp: Math.round(ship.baseMaxHp + armorLvl * UPGRADES.armor.bonusPerLevel),
    magnetRadius: Math.round(118 + magnetLvl * UPGRADES.magnet.bonusPerLevel),
    speed: Math.round(ship.baseSpeed * (1 + (speedLvl * UPGRADES.speed.bonusPerLevel) / 100)),
    hitboxRadius: ship.hitboxRadius,
    weaponPattern: ship.weaponPattern,
  };
}

export function calculateXpReward(
  baseXp: number,
  difficultyId: DifficultyId,
  mode: GameModeId = 'arcade',
): number {
  const diffMult = DIFFICULTIES[difficultyId]?.xpMultiplier ?? 1;
  const modeMult = GAME_MODES[mode]?.xpBonusMult ?? 1;
  return Math.max(1, Math.round(baseXp * diffMult * modeMult));
}

export function formatDurationMs(ms: number): string {
  const clamped = Math.max(0, Math.floor(ms));
  const totalTenths = Math.floor(clamped / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const secs = totalSeconds % 60;
  const mins = Math.floor(totalSeconds / 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

/**
 * Persists XP and updates only the record corresponding to the played GameModeId.
 * Guarantees permanent upgrades, ships, weapons, and specials remain untouched.
 */
export function applyRunResultToSave(save: SaveData, summary: RunSummary): SaveData {
  const nextRecords = { ...save.modeRecords };
  let nextBestScore = save.bestScore;
  let nextBestWave = save.bestWave;

  if (summary.gameMode === 'arcade') {
    nextRecords.arcadeBestScore = Math.max(nextRecords.arcadeBestScore, summary.score);
    nextBestScore = Math.max(nextBestScore, summary.score);
    nextBestWave = Math.max(nextBestWave, summary.wave);
  } else if (summary.gameMode === 'bossRush') {
    if (summary.victory && summary.elapsedMs > 0) {
      if (
        nextRecords.bossRushBestTimeMs === null ||
        summary.elapsedMs < nextRecords.bossRushBestTimeMs
      ) {
        nextRecords.bossRushBestTimeMs = Math.round(summary.elapsedMs);
      }
    }
  } else if (summary.gameMode === 'pureSurvival') {
    nextRecords.survivalBestWave = Math.max(nextRecords.survivalBestWave, summary.wave);
  }

  return {
    ...save,
    xp: save.xp + summary.runXp,
    bestScore: nextBestScore,
    bestWave: nextBestWave,
    modeRecords: nextRecords,
  };
}

export function purchaseUpgrade(save: SaveData, upgradeId: UpgradeId): { next: SaveData; ok: boolean } {
  const cfg = UPGRADES[upgradeId];
  const level = save.upgrades[upgradeId] ?? 0;
  if (level >= cfg.maxLevel) {
    return { next: save, ok: false };
  }
  const cost = getUpgradeCost(upgradeId, level);
  if (save.xp < cost) {
    return { next: save, ok: false };
  }
  return {
    ok: true,
    next: {
      ...save,
      xp: save.xp - cost,
      upgrades: {
        ...save.upgrades,
        [upgradeId]: level + 1,
      },
    },
  };
}

export function unlockOrSelectShip(save: SaveData, shipId: ShipId): { next: SaveData; ok: boolean } {
  if (save.unlockedShips.includes(shipId)) {
    return {
      ok: true,
      next: { ...save, selectedShip: shipId },
    };
  }
  const ship = SHIPS[shipId];
  if (save.xp < ship.cost) {
    return { next: save, ok: false };
  }
  return {
    ok: true,
    next: {
      ...save,
      xp: save.xp - ship.cost,
      unlockedShips: [...save.unlockedShips, shipId],
      selectedShip: shipId,
    },
  };
}

export function unlockOrSelectSpecial(
  save: SaveData,
  specialId: SpecialId,
): { next: SaveData; ok: boolean } {
  if (save.unlockedSpecials.includes(specialId)) {
    return {
      ok: true,
      next: { ...save, selectedSpecial: specialId },
    };
  }
  const special = SPECIALS[specialId];
  if (save.xp < special.cost) {
    return { next: save, ok: false };
  }
  return {
    ok: true,
    next: {
      ...save,
      xp: save.xp - special.cost,
      unlockedSpecials: [...save.unlockedSpecials, specialId],
      selectedSpecial: specialId,
    },
  };
}

export function unlockOrSelectWeapon(
  save: SaveData,
  weaponId: WeaponModeId,
): { next: SaveData; ok: boolean } {
  if (save.unlockedWeapons.includes(weaponId)) {
    return {
      ok: true,
      next: { ...save, selectedWeapon: weaponId },
    };
  }
  const weapon = WEAPON_MODES[weaponId];
  if (save.xp < weapon.cost) {
    return { next: save, ok: false };
  }
  return {
    ok: true,
    next: {
      ...save,
      xp: save.xp - weapon.cost,
      unlockedWeapons: [...save.unlockedWeapons, weaponId],
      selectedWeapon: weaponId,
    },
  };
}

export function sanitizeSaveData(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
  const obj = raw as Partial<SaveData>;
  const validDifficulty: DifficultyId =
    obj.selectedDifficulty && obj.selectedDifficulty in DIFFICULTIES
      ? obj.selectedDifficulty
      : DEFAULT_SAVE_DATA.selectedDifficulty;

  const unlockedShips: ShipId[] = Array.isArray(obj.unlockedShips)
    ? Array.from(new Set(['valkyrie', ...obj.unlockedShips.filter((id): id is ShipId => id in SHIPS)]))
    : ['valkyrie'];

  const selectedShip: ShipId =
    obj.selectedShip && unlockedShips.includes(obj.selectedShip) ? obj.selectedShip : 'valkyrie';

  const unlockedSpecials: SpecialId[] = Array.isArray(obj.unlockedSpecials)
    ? Array.from(
        new Set(['shield', ...obj.unlockedSpecials.filter((id): id is SpecialId => id in SPECIALS)]),
      )
    : ['shield'];

  const selectedSpecial: SpecialId =
    obj.selectedSpecial && unlockedSpecials.includes(obj.selectedSpecial)
      ? obj.selectedSpecial
      : 'shield';

  const unlockedWeapons: WeaponModeId[] = Array.isArray(obj.unlockedWeapons)
    ? Array.from(
        new Set([
          'standard',
          ...obj.unlockedWeapons.filter((id): id is WeaponModeId => id in WEAPON_MODES),
        ]),
      )
    : ['standard'];

  const selectedWeapon: WeaponModeId =
    obj.selectedWeapon && unlockedWeapons.includes(obj.selectedWeapon)
      ? obj.selectedWeapon
      : 'standard';

  const upgrades = { ...DEFAULT_SAVE_DATA.upgrades };
  if (obj.upgrades && typeof obj.upgrades === 'object') {
    for (const key of Object.keys(UPGRADES) as UpgradeId[]) {
      const val = Number((obj.upgrades as Record<string, unknown>)[key] ?? 0);
      upgrades[key] = Number.isFinite(val)
        ? Math.max(0, Math.min(UPGRADES[key].maxLevel, Math.floor(val)))
        : 0;
    }
  }

  const validMode: GameModeId =
    obj.selectedMode && obj.selectedMode in GAME_MODES
      ? obj.selectedMode
      : DEFAULT_SAVE_DATA.selectedMode;

  const legacyBestScore = Math.max(0, Math.floor(Number(obj.bestScore) || 0));
  const rawRecords = obj.modeRecords;
  const rawBossTime = rawRecords?.bossRushBestTimeMs;
  const bossRushBestTimeMs =
    typeof rawBossTime === 'number' && Number.isFinite(rawBossTime) && rawBossTime > 0
      ? Math.round(rawBossTime)
      : null;

  const arcadeBestScore = Math.max(
    legacyBestScore,
    Math.max(0, Math.floor(Number(rawRecords?.arcadeBestScore) || 0)),
  );
  const survivalBestWave = Math.max(0, Math.floor(Number(rawRecords?.survivalBestWave) || 0));

  return {
    xp: Math.max(0, Math.floor(Number(obj.xp) || 0)),
    bestScore: arcadeBestScore,
    bestWave: Math.max(0, Math.floor(Number(obj.bestWave) || 0)),
    selectedMode: validMode,
    modeRecords: {
      arcadeBestScore,
      bossRushBestTimeMs,
      survivalBestWave,
    },
    selectedDifficulty: validDifficulty,
    selectedShip,
    unlockedShips,
    selectedSpecial,
    unlockedSpecials,
    selectedWeapon,
    unlockedWeapons,
    upgrades,
    muted: Boolean(obj.muted),
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE_DATA);
    return sanitizeSaveData(JSON.parse(raw));
  } catch {
    return structuredClone(DEFAULT_SAVE_DATA);
  }
}

export function persistSaveData(save: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota/storage errors in restricted sandboxes
  }
}

export function resetSaveData(preserveMuted = false, currentMuted = false): SaveData {
  const fresh: SaveData = {
    ...structuredClone(DEFAULT_SAVE_DATA),
    muted: preserveMuted ? currentMuted : false,
  };
  persistSaveData(fresh);
  return fresh;
}
