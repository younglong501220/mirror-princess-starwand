/**
 * Game Types & Interfaces for Zelda: Echoes of Wisdom
 */

export const TILE = {
  FLOOR: 0,
  WALL: 1,
  CHASM: 2,   // 無底深淵裂縫
  SWITCH: 3,  // 踩踏壓力開關
  DOOR: 4,    // 機關鐵柵門
  EXIT: 5,    // 裂縫核心 / 三角神力基座
  WATER: 6,   // 淺水區（減速）
  FIRE_TURRET: 7, // 噴火機關石雕
  CRACKED_WALL: 8, // 可破壞裂痕石壁（可用炸彈花炸碎）
  CRYSTAL_ORB: 9, // 力量結晶拾取物（用於升級）
} as const;

export type TileType = typeof TILE[keyof typeof TILE];

export interface EchoItem {
  id: string;
  name: string;
  subname: string;
  icon: string;
  cost: number;
  w: number;
  h: number;
  solid: boolean;
  bridge?: boolean;
  canPress?: boolean;
  monster?: boolean;
  ranged?: boolean;
  hp?: number;
  speed?: number;
  description: string;
  flavorText: string;
  category: 'object' | 'monster' | 'utility';
  isBomb?: boolean;
  isPlatform?: boolean;
  isWater?: boolean;
  isTorch?: boolean;
  isTrampoline?: boolean;
  isIceBlock?: boolean;
  isDecoy?: boolean;
  isCrackedRock?: boolean;
}

export interface ActiveEcho extends EchoItem {
  uid: string;
  x: number;
  y: number;
  attackCooldown: number;
  dir: 'left' | 'right' | 'up' | 'down';
  currentHp: number;
  spawnTime: number;
  animFrame: number;
  alpha?: number;
  fuseTimer?: number; // For bomb flower countdown
  platformVx?: number; // For moving platform
  platformVy?: number;
  platformMinX?: number;
  platformMaxX?: number;
  slideVx?: number; // For sliding ice block
  slideVy?: number;
  bounceCooldown?: number; // For trampoline
}

export interface Enemy {
  id: string;
  type: 'dark_zol' | 'dark_moblin' | 'dark_keese' | 'boss' | 'shadow_ganon';
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  speed: number;
  ranged?: boolean;
  boss?: boolean;
  attackCooldown: number;
  dir: 'left' | 'right' | 'up' | 'down';
  state?: 'idle' | 'chase' | 'charge' | 'cast';
  chargeTimer?: number;
  targetX?: number;
  targetY?: number;
}

export interface Projectile {
  id?: string;
  sourceUid?: string;
  x: number;
  y: number;
  prevX?: number;
  prevY?: number;
  vx: number;
  vy: number;
  isPlayer: boolean;
  type?: 'spear' | 'magic_orb' | 'fireball' | 'sword_beam';
  life: number;
  maxLife: number;
  damage: number;
  pierce?: number;
  spawnGraceTicks?: number; // Grace period so it doesn't self-collide on spawn
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  size: number;
  shape?: 'circle' | 'spark' | 'triangle' | 'ring' | 'water';
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  vy: number;
}

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  dir: 'left' | 'right' | 'up' | 'down';
  speed: number;
  invulnerable: number;
  isMoving: boolean;
  castAnim: number;
  // Swordfighter form
  isSwordfighter: boolean;
  swordfighterTimer: number; // in frames (e.g. 480 frames = 8 seconds)
  swordfighterEnergy: number; // 0 to 100
  swordCooldown: number;
  slashAnim: number;
}

export interface PlayerUpgrades {
  mightCrystals: number;
  maxTriEnergy: number; // Default 4, can upgrade to 5, 6
  bonusHearts: number; // Default 0 (3 hearts), can upgrade to +1, +2
  pegasusBoots: boolean; // Faster movement
  echoMastery: boolean; // Buffs allied summons (more HP and +1 dmg)
  swordfighterUnlocked: boolean; // Enables Link swordfighter mode
  bombMastery?: boolean; // Bomb flowers have +50% blast radius & +4 damage
  advancedEchoesUnlocked?: boolean; // Unlocks Spring Trampoline and Ancient Guardian Decoy
}

export interface TriPartner {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  pulse: number;
}

export interface MovingPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

export interface LevelData {
  id: number;
  title: string;
  subtitle: string;
  desc: string;
  hints: string[];
  map: number[][];
  playerStart: { x: number; y: number };
  enemies: Array<{
    type: 'dark_zol' | 'dark_moblin' | 'dark_keese' | 'boss' | 'shadow_ganon';
    x: number;
    y: number;
    hp: number;
    speed?: number;
    ranged?: boolean;
    boss?: boolean;
  }>;
  movingPlatforms?: MovingPlatform[];
  parTimeSeconds?: number;
}

export interface GameStats {
  echoesSummoned: number;
  damageTaken: number;
  enemiesDefeated: number;
  startTime: number;
  clearTime: number;
}
