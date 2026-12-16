import assert from 'node:assert/strict';
import test from 'node:test';
import { computeAcousticProfile } from './audio';
import { DEFAULT_SAVE_DATA, DIFFICULTIES, GAME_MODES, SHIPS, UPGRADES, WEAPON_MODES } from './config';
import {
  applyRunResultToSave,
  calculateXpReward,
  computePlayerStats,
  formatDurationMs,
  getUpgradeCost,
  purchaseUpgrade,
  resetSaveData,
  sanitizeSaveData,
  unlockOrSelectShip,
  unlockOrSelectSpecial,
  unlockOrSelectWeapon,
} from './progression';
import {
  applyConsumableEffect,
  applyRoguelikeCard,
  checkBulletGraze,
  circlesOverlap,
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
import { SVG_SPRITE_MARKUP, svgToDataUrl, type SpriteKey } from './svgSprites';
import type { RunSummary, SaveData } from './types';

test('difficulty XP multipliers & Impossible mode scaling match specification', () => {
  assert.equal(DIFFICULTIES.easy.xpMultiplier, 1.0);
  assert.equal(DIFFICULTIES.normal.xpMultiplier, 1.5);
  assert.equal(DIFFICULTIES.hard.xpMultiplier, 2.5);
  assert.equal(DIFFICULTIES.impossible.xpMultiplier, 4.0);

  assert.equal(calculateXpReward(10, 'easy'), 10);
  assert.equal(calculateXpReward(10, 'normal'), 15);
  assert.equal(calculateXpReward(10, 'hard'), 25);
  assert.equal(calculateXpReward(10, 'impossible'), 40);

  // Impossible mode has much steeper wave scaling and scarcer medkits
  assert.ok(DIFFICULTIES.impossible.waveHpGrowth > DIFFICULTIES.normal.waveHpGrowth * 1.5);
  assert.ok(DIFFICULTIES.impossible.medkitRateMult <= 0.4);
});

test('Hangar upgrade economy grows exponentially (~2x per level) and resetSaveData wipes cleanly', () => {
  const c0 = getUpgradeCost('damage', 0);
  const c1 = getUpgradeCost('damage', 1);
  const c2 = getUpgradeCost('damage', 2);
  const c4 = getUpgradeCost('damage', 4);
  assert.ok(c1 >= c0 * 1.9 && c1 <= c0 * 2.15);
  assert.ok(c2 >= c1 * 1.9 && c2 <= c1 * 2.15);
  assert.ok(c4 > c0 * 14);

  const fresh = resetSaveData(true, true);
  assert.equal(fresh.xp, 0);
  assert.equal(fresh.selectedShip, 'valkyrie');
  assert.deepEqual(fresh.unlockedShips, ['valkyrie']);
  assert.equal(fresh.upgrades.damage, 0);
  assert.equal(fresh.muted, true);
});

test('biomes transition cleanly every 2 waves across all 4 environments', () => {
  assert.equal(getBiomeForWave(1), 'ocean');
  assert.equal(getBiomeForWave(2), 'ocean');
  assert.equal(getBiomeForWave(3), 'canyon');
  assert.equal(getBiomeForWave(4), 'canyon');
  assert.equal(getBiomeForWave(5), 'city');
  assert.equal(getBiomeForWave(7), 'space');
  assert.equal(getBiomeForWave(9), 'ocean');
});

test('tactical waves include new enemy classes and bosses rotate across 3 distinct archetypes', () => {
  const w1 = generateWavePlan(1, 'normal');
  const w2 = generateWavePlan(2, 'normal');
  const types = new Set([...w1.map((e) => e.type), ...w2.map((e) => e.type)]);
  assert.ok(types.has('kamikaze'));
  assert.ok(types.has('support'));
  assert.ok(types.has('sniper'));
  assert.ok(types.has('cruiser'));

  const b3 = getBossForWave(3, 'normal');
  const b6 = getBossForWave(6, 'normal');
  const b9 = getBossForWave(9, 'normal');
  assert.equal(b3.archetype, 'dreadnought');
  assert.equal(b3.name, 'Encouraçado Celeste');
  assert.equal(b6.archetype, 'carrier');
  assert.equal(b6.name, 'Nave Mãe Enxame');
  assert.equal(b9.archetype, 'fortress');
  assert.equal(b9.name, 'Fortaleza Orbital');
  assert.ok(b9.maxHp > b6.maxHp && b6.maxHp > b3.maxHp);
});

test('Roguelike cards roll 3 distinct options and apply glassCannon, drones, ricochet, and incendiary', () => {
  const rolled = rollRoguelikeCards([]);
  assert.equal(rolled.length, 3);
  assert.equal(new Set(rolled).size, 3);

  let mods = createDefaultRunModifiers();
  mods = applyRoguelikeCard(mods, 'glassCannon');
  assert.equal(mods.damageMult, 1.5);
  assert.equal(mods.maxHpMult, 0.8);

  mods = applyRoguelikeCard(mods, 'ricochet');
  assert.equal(mods.ricochetBounces, 1);

  mods = applyRoguelikeCard(mods, 'orbitalDrones');
  assert.equal(mods.orbitalDrones, 2);

  mods = applyRoguelikeCard(mods, 'aggressiveRecharge');
  assert.equal(mods.killChargeBonus, 0.65);

  mods = applyRoguelikeCard(mods, 'incendiary');
  assert.equal(mods.incendiaryLevel, 1);
});

test('Graze detection triggers only on near-miss and combo multiplier scales cleanly up to 4x', () => {
  // Direct hit -> NOT graze
  assert.equal(checkBulletGraze(100, 100, 5, 105, 100, 14, 24), false);
  // Near miss within hitbox + 24 -> GRAZE!
  assert.equal(checkBulletGraze(100, 100, 5, 130, 100, 14, 24), true);
  // Far away -> NOT graze
  assert.equal(checkBulletGraze(100, 100, 5, 180, 100, 14, 24), false);

  assert.equal(computeComboMultiplier(0), 1.0);
  assert.equal(computeComboMultiplier(5), 1.5);
  assert.equal(computeComboMultiplier(15), 2.5);
  assert.equal(computeComboMultiplier(50), 4.0);
});

test('purchaseUpgrade, unlockOrSelectShip, unlockOrSelectSpecial, and unlockOrSelectWeapon respect exponential costs', () => {
  let save = { ...structuredClone(DEFAULT_SAVE_DATA), xp: 3000 };
  const cost0 = getUpgradeCost('damage', 0);

  const first = purchaseUpgrade(save, 'damage');
  assert.equal(first.ok, true);
  assert.equal(first.next.upgrades.damage, 1);
  assert.equal(first.next.xp, 3000 - cost0);

  const shipBuy = unlockOrSelectShip(first.next, 'blade');
  assert.equal(shipBuy.ok, true);
  assert.equal(shipBuy.next.selectedShip, 'blade');
  assert.equal(shipBuy.next.xp, first.next.xp - SHIPS.blade.cost);

  const weaponBuy = unlockOrSelectWeapon(shipBuy.next, 'spread');
  assert.equal(weaponBuy.ok, true);
  assert.equal(weaponBuy.next.selectedWeapon, 'spread');
  assert.equal(weaponBuy.next.xp, shipBuy.next.xp - WEAPON_MODES.spread.cost);

  const specialBuy = unlockOrSelectSpecial(weaponBuy.next, 'laser');
  assert.equal(specialBuy.ok, true);
  assert.equal(specialBuy.next.selectedSpecial, 'laser');

  const poorSave = { ...structuredClone(DEFAULT_SAVE_DATA), xp: 50 };
  assert.equal(purchaseUpgrade(poorSave, 'damage').ok, false);
  assert.equal(unlockOrSelectShip(poorSave, 'tempest').ok, false);
});

test('consumables, obstacle spacing, save sanitization, and global magnet pull work accurately', () => {
  const base = {
    hp: 60,
    maxHp: 120,
    quickShield: false,
    overdriveTimer: 0,
    magnetTimer: 0,
    tempWeaponMode: null,
    tempWeaponTimer: 0,
  };
  assert.equal(applyConsumableEffect(base, 'medkit').hp, 96);
  assert.equal(applyConsumableEffect(base, 'quickShield').quickShield, true);
  assert.equal(applyConsumableEffect(base, 'overdrive').overdriveTimer, 7.0);
  assert.equal(applyConsumableEffect(base, 'magnet').magnetTimer, 6.0);
  assert.equal(applyConsumableEffect(base, 'weaponMod', 'piercing').tempWeaponMode, 'piercing');

  const safeX = pickSafeObstacleX(400, 30, [200], 0.5);
  assert.ok(Math.abs(safeX - 200) >= 85);

  const sanitized = sanitizeSaveData({ xp: 500, selectedShip: 'unknown_ship' });
  assert.equal(sanitized.selectedShip, 'valkyrie');
  assert.equal(sanitized.selectedWeapon, 'standard');
  assert.ok(computePlayerStats(sanitized).maxHp === SHIPS.valkyrie.baseMaxHp);

  assert.equal(isBossWave(3), true);
  assert.equal(isBossWave(4), false);
  assert.equal(circlesOverlap(0, 0, 10, 15, 0, 10), true);
  assert.equal(computeMagnetPull(0, 0, 500, 0, 100, true).pulled, true);
  assert.equal(screenToWorld(250, 125, { left: 50, top: 25, width: 400, height: 200 }, 800, 400).x, 400);
});

test('preloaded SVG sprite cache defines all 25 aerospace entities with valid viewBox, gradients, and Data URLs', () => {
  const requiredKeys: SpriteKey[] = [
    'ship_valkyrie',
    'ship_blade',
    'ship_bastion',
    'ship_tempest',
    'enemy_scout',
    'enemy_striker',
    'enemy_kamikaze',
    'enemy_support',
    'enemy_sniper',
    'enemy_bomber',
    'enemy_cruiser',
    'boss_dreadnought',
    'boss_carrier',
    'boss_fortress',
    'boss_turret_destructible',
    'boss_turret_emitter',
    'boss_turret_crater',
    'obs_asteroid',
    'obs_rock',
    'obs_debris',
    'pickup_medkit',
    'pickup_quickShield',
    'pickup_overdrive',
    'pickup_magnet',
    'pickup_weaponMod',
  ];

  assert.equal(Object.keys(SVG_SPRITE_MARKUP).length, requiredKeys.length);
  for (const key of requiredKeys) {
    const svg = SVG_SPRITE_MARKUP[key];
    assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `Missing valid <svg> wrapper for ${key}`);
    assert.ok(svg.includes('viewBox='), `Missing viewBox on ${key}`);
    assert.ok(
      svg.includes('linearGradient') || svg.includes('radialGradient'),
      `Missing metallic/energy gradient on ${key}`,
    );
    const dataUrl = svgToDataUrl(svg);
    assert.ok(dataUrl.startsWith('data:image/svg+xml;'), `Invalid Data URL for ${key}`);
  }
});

test('acoustic profile enables canyon/city tunnel echoes and expands spatial reverb for bosses', () => {
  const oceanCalm = computeAcousticProfile('ocean', false);
  const canyonTunnel = computeAcousticProfile('canyon', false);
  const cityTunnel = computeAcousticProfile('city', false);
  const bossSpace = computeAcousticProfile('space', true);

  assert.equal(oceanCalm.echoWet, 0);
  assert.ok(canyonTunnel.echoWet >= 0.25 && canyonTunnel.echoFeedback >= 0.35);
  assert.ok(cityTunnel.echoWet >= 0.15 && cityTunnel.echoDelaySec > 0.1);
  assert.ok(bossSpace.reverbWet >= 0.36);
  assert.ok(bossSpace.reverbWet > oceanCalm.reverbWet * 3);
});

test('Pure Survival disables Hangar upgrades strictly in memory, grants +50% XP, and offers cards every 2 waves', () => {
  const upgradedSave = {
    ...structuredClone(DEFAULT_SAVE_DATA),
    selectedShip: 'valkyrie' as const,
    upgrades: { damage: 5, fireRate: 5, armor: 5, magnet: 5, speed: 5 },
  };

  const arcadeStats = computePlayerStats(upgradedSave, 'arcade');
  const pureStats = computePlayerStats(upgradedSave, 'pureSurvival');

  assert.ok(arcadeStats.damage > pureStats.damage);
  assert.ok(arcadeStats.maxHp > pureStats.maxHp);
  assert.equal(pureStats.damage, SHIPS.valkyrie.baseDamage);
  assert.equal(pureStats.maxHp, SHIPS.valkyrie.baseMaxHp);
  assert.equal(pureStats.speed, SHIPS.valkyrie.baseSpeed);

  // XP bonus is +50% extra in Pure Survival
  assert.equal(GAME_MODES.pureSurvival.xpBonusMult, 1.5);
  assert.equal(calculateXpReward(100, 'normal', 'arcade'), 150);
  assert.equal(calculateXpReward(100, 'normal', 'pureSurvival'), 225);

  // Cards every 2 waves in Pure Survival vs boss waves in Arcade
  assert.equal(shouldOfferCardAfterWave('pureSurvival', 1), false);
  assert.equal(shouldOfferCardAfterWave('pureSurvival', 2), true);
  assert.equal(shouldOfferCardAfterWave('pureSurvival', 4), true);
  assert.equal(shouldOfferCardAfterWave('arcade', 2), false);
  assert.equal(shouldOfferCardAfterWave('arcade', 3), true);
});

test('Boss Rush sequences all 3 bosses and separate per-mode records never overwrite Hangar upgrades', () => {
  const b1 = getBossForRushStage(1, 'normal');
  const b2 = getBossForRushStage(2, 'normal');
  const b3 = getBossForRushStage(3, 'normal');
  assert.equal(b1.archetype, 'dreadnought');
  assert.equal(b2.archetype, 'carrier');
  assert.equal(b3.archetype, 'fortress');

  assert.equal(formatDurationMs(0), '00:00.0');
  assert.equal(formatDurationMs(65432), '01:05.4');

  const initialSave = {
    ...structuredClone(DEFAULT_SAVE_DATA),
    xp: 200,
    upgrades: { damage: 3, fireRate: 2, armor: 4, magnet: 1, speed: 2 },
    unlockedShips: ['valkyrie', 'blade'] as SaveData['unlockedShips'],
  };

  const baseSummary: RunSummary = {
    gameMode: 'pureSurvival',
    victory: false,
    elapsedMs: 45000,
    score: 4200,
    bestScore: 4200,
    previousBestScore: 0,
    bestTimeMs: null,
    previousBestTimeMs: null,
    bestWave: 6,
    previousBestWave: 0,
    isNewBest: true,
    wave: 6,
    runXp: 300,
    bossRushBonusXp: 0,
    totalXp: 500,
    enemiesDefeated: 44,
    bossesDefeated: 1,
    grazeCount: 12,
    maxCombo: 9,
    difficultyId: 'normal',
  };

  const afterPure = applyRunResultToSave(initialSave, baseSummary);
  // Real Hangar upgrades MUST remain completely intact!
  assert.deepEqual(afterPure.upgrades, initialSave.upgrades);
  assert.deepEqual(afterPure.unlockedShips, initialSave.unlockedShips);
  assert.equal(afterPure.xp, 500);
  assert.equal(afterPure.modeRecords.survivalBestWave, 6);
  assert.equal(afterPure.modeRecords.arcadeBestScore, 0);
  assert.equal(afterPure.modeRecords.bossRushBestTimeMs, null);

  // Boss Rush defeat must NOT save a completion time record
  const afterBossDefeat = applyRunResultToSave(afterPure, {
    ...baseSummary,
    gameMode: 'bossRush',
    victory: false,
    elapsedMs: 32000,
    runXp: 150,
  });
  assert.equal(afterBossDefeat.modeRecords.bossRushBestTimeMs, null);

  // Boss Rush victory saves fastest time only
  const afterBossWin1 = applyRunResultToSave(afterBossDefeat, {
    ...baseSummary,
    gameMode: 'bossRush',
    victory: true,
    elapsedMs: 92400,
    runXp: 1500,
    bossRushBonusXp: 1350,
    bossesDefeated: 3,
  });
  assert.equal(afterBossWin1.modeRecords.bossRushBestTimeMs, 92400);

  const afterBossWinSlower = applyRunResultToSave(afterBossWin1, {
    ...baseSummary,
    gameMode: 'bossRush',
    victory: true,
    elapsedMs: 110000,
    runXp: 1500,
  });
  assert.equal(afterBossWinSlower.modeRecords.bossRushBestTimeMs, 92400);

  const afterBossWinFaster = applyRunResultToSave(afterBossWinSlower, {
    ...baseSummary,
    gameMode: 'bossRush',
    victory: true,
    elapsedMs: 78200,
    runXp: 1500,
  });
  assert.equal(afterBossWinFaster.modeRecords.bossRushBestTimeMs, 78200);
  assert.equal(afterBossWinFaster.modeRecords.survivalBestWave, 6);

  // Legacy migration into modeRecords
  const migrated = sanitizeSaveData({ bestScore: 12345, bestWave: 8 });
  assert.equal(migrated.modeRecords.arcadeBestScore, 12345);
  assert.equal(migrated.selectedMode, 'arcade');
});
