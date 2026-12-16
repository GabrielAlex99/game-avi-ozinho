export type GameModeId = 'arcade' | 'bossRush' | 'pureSurvival';
export type DifficultyId = 'easy' | 'normal' | 'hard' | 'impossible';
export type ShipId = 'valkyrie' | 'blade' | 'bastion' | 'tempest';
export type SpecialId = 'shield' | 'laser' | 'missiles' | 'emp';
export type UpgradeId = 'damage' | 'fireRate' | 'armor' | 'magnet' | 'speed';
export type WeaponModeId = 'standard' | 'spread' | 'piercing' | 'auxMissiles' | 'shortLaser';
export type BiomeId = 'ocean' | 'canyon' | 'city' | 'space';
export type ConsumableType = 'medkit' | 'quickShield' | 'overdrive' | 'magnet' | 'weaponMod';
export type ObstacleKind = 'asteroid' | 'rock' | 'debris';

export type GameState = 'title' | 'hangar' | 'playing' | 'paused' | 'cardSelect' | 'gameover';

export interface GameModeConfig {
  id: GameModeId;
  name: string;
  shortName: string;
  description: string;
  xpBonusMult: number;
  accentColor: string;
}

export interface ModeRecords {
  arcadeBestScore: number;
  bossRushBestTimeMs: number | null;
  survivalBestWave: number;
}

export type EnemyType =
  | 'scout'
  | 'striker'
  | 'bomber'
  | 'kamikaze'
  | 'support'
  | 'sniper'
  | 'cruiser';

export type BossArchetype = 'dreadnought' | 'carrier' | 'fortress';

export type RoguelikeCardId =
  | 'ricochet'
  | 'orbitalDrones'
  | 'glassCannon'
  | 'aggressiveRecharge'
  | 'incendiary'
  | 'afterburner'
  | 'reactiveArmor';

export interface RoguelikeCardConfig {
  id: RoguelikeCardId;
  name: string;
  tag: string;
  description: string;
  tradeoff?: string;
  accentColor: string;
}

export interface RunModifiers {
  ricochetBounces: number;
  orbitalDrones: number;
  damageMult: number;
  maxHpMult: number;
  fireRateMult: number;
  speedMult: number;
  killChargeBonus: number;
  incendiaryLevel: number;
  reactiveShieldEachWave: boolean;
  pickedCards: RoguelikeCardId[];
}

export interface DifficultyConfig {
  id: DifficultyId;
  name: string;
  xpMultiplier: number;
  summary: string;
  enemyHpMult: number;
  enemySpeedMult: number;
  enemyFireRateMult: number;
  enemyBulletSpeedMult: number;
  enemyDamageMult: number;
  spawnDensityMult: number;
  bossAggression: number;
  waveHpGrowth: number;
  waveSpeedGrowth: number;
  medkitRateMult: number;
  accentColor: string;
}

export interface ShipConfig {
  id: ShipId;
  name: string;
  role: string;
  description: string;
  cost: number;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  glowColor: string;
  baseDamage: number;
  baseFireRate: number;
  baseMaxHp: number;
  baseSpeed: number;
  hitboxRadius: number;
  weaponPattern: 'twin' | 'rapid' | 'heavy' | 'spread';
  ratingStats: {
    firepower: number;
    speed: number;
    armor: number;
    rate: number;
  };
}

export interface UpgradeConfig {
  id: UpgradeId;
  name: string;
  shortLabel: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
  bonusPerLevel: number;
  unit: string;
}

export interface SpecialConfig {
  id: SpecialId;
  name: string;
  role: string;
  description: string;
  cost: number;
  duration: number;
  chargeNeeded: number;
  accentColor: string;
}

export interface WeaponModeConfig {
  id: WeaponModeId;
  name: string;
  role: string;
  description: string;
  cost: number;
  accentColor: string;
}

export interface BiomeConfig {
  id: BiomeId;
  name: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  accentGlow: string;
}

export interface SaveData {
  xp: number;
  bestScore: number;
  bestWave: number;
  selectedMode: GameModeId;
  modeRecords: ModeRecords;
  selectedDifficulty: DifficultyId;
  selectedShip: ShipId;
  unlockedShips: ShipId[];
  selectedSpecial: SpecialId;
  unlockedSpecials: SpecialId[];
  selectedWeapon: WeaponModeId;
  unlockedWeapons: WeaponModeId[];
  upgrades: Record<UpgradeId, number>;
  muted: boolean;
}

export interface ComputedPlayerStats {
  damage: number;
  fireRate: number;
  maxHp: number;
  magnetRadius: number;
  speed: number;
  hitboxRadius: number;
  weaponPattern: ShipConfig['weaponPattern'];
}

export interface BossHudInfo {
  name: string;
  archetype: BossArchetype;
  hp: number;
  maxHp: number;
  phase: number;
  intactTurrets: number;
}

export interface ActiveBuffInfo {
  quickShield: boolean;
  overdriveTimer: number;
  magnetTimer: number;
  tempWeaponMode: WeaponModeId | null;
  tempWeaponTimer: number;
  activeCards: RoguelikeCardId[];
}

export interface HudSnapshot {
  gameMode: GameModeId;
  elapsedMs: number;
  bossRushStage: number;
  bossRushTotal: number;
  upgradesDisabled: boolean;
  cardOfferContext: string | null;
  hp: number;
  maxHp: number;
  score: number;
  wave: number;
  biomeName: string;
  runXp: number;
  totalXp: number;
  specialCharge: number;
  specialActiveRemaining: number;
  specialId: SpecialId;
  activeWeapon: WeaponModeId;
  comboCount: number;
  comboMultiplier: number;
  grazeCount: number;
  buffs: ActiveBuffInfo;
  boss: BossHudInfo | null;
  bossWarning: string | null;
  waveBanner: string | null;
}

export interface RunSummary {
  gameMode: GameModeId;
  victory: boolean;
  elapsedMs: number;
  score: number;
  bestScore: number;
  previousBestScore: number;
  bestTimeMs: number | null;
  previousBestTimeMs: number | null;
  bestWave: number;
  previousBestWave: number;
  isNewBest: boolean;
  wave: number;
  runXp: number;
  bossRushBonusXp: number;
  totalXp: number;
  enemiesDefeated: number;
  bossesDefeated: number;
  grazeCount: number;
  maxCombo: number;
  difficultyId: DifficultyId;
}

export interface WaveSpawnEntry {
  type: EnemyType;
  count: number;
  formation: 'line' | 'vee' | 'flank' | 'stagger';
  delay: number;
}
