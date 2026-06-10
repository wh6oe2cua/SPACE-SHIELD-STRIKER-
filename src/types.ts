export type ShipClass = 'Vanguard' | 'Aegis' | 'Phantom';

export interface ShipSpecs {
  name: string;
  className: ShipClass;
  description: string;
  maxHp: number;
  maxShield: number;
  speed: number;
  baseFireRate: number; // in ms
  weaponName: string;
  color: string;
  glowColor: string;
}

export const SHIP_CLASSES: Record<ShipClass, ShipSpecs> = {
  Vanguard: {
    name: 'ヴァンガード (Vanguard)',
    className: 'Vanguard',
    description: '標準的な機体。前方にバランス良く弾を連射する。扱いやすさに優れる。',
    maxHp: 100,
    maxShield: 100,
    speed: 5.5,
    baseFireRate: 150,
    weaponName: 'マルチレーザー',
    color: '#00f0ff', // cyan
    glowColor: 'rgba(0, 240, 255, 0.5)',
  },
  Aegis: {
    name: 'イージス (Aegis)',
    className: 'Aegis',
    description: '重装甲機体。シールドが非常に頑丈で、広範囲に広がる拡散弾を発射する。',
    maxHp: 150,
    maxShield: 200,
    speed: 4.0,
    baseFireRate: 220,
    weaponName: '拡散重粒子砲',
    color: '#ffcc00', // gold
    glowColor: 'rgba(255, 204, 0, 0.5)',
  },
  Phantom: {
    name: 'ファントム (Phantom)',
    className: 'Phantom',
    description: '超高速機体。火力が高く、追尾性能のあるプラズマ弾を発射するが、耐久力が低い。',
    maxHp: 80,
    maxShield: 60,
    speed: 7.0,
    baseFireRate: 110,
    weaponName: '追尾プラズマ',
    color: '#ff007f', // hot pink
    glowColor: 'rgba(255, 0, 127, 0.5)',
  },
};

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  speed: number;
  score: number;
  bombs: number;
  weaponLevel: number; // 1 to 5
  baseWeaponLevel: number; // Permanent base weapon level that persists across stages (starts at 1)
  shipClass: ShipClass;
  shieldRechargeCooldown: number;
}

export type EnemyType = 'Drone' | 'Scout' | 'Striker' | 'Cruiser' | 'Elite' | 'Boss';

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  speedX: number;
  speedY: number;
  scoreValue: number;
  shootCooldown: number;
  patternTimer: number;
  color: string;
  isBossPart?: boolean;
}

export interface Boss {
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  state: 'entering' | 'fight' | 'dying';
  phase: number;
  attackTimer: number;
  movementTimer: number;
}

export interface Bullet {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  isPlayer: boolean;
  damage: number;
  color: string;
  isHoming?: boolean;
  angle?: number;
}

export type PowerUpType = 'Shield' | 'Power' | 'Bomb' | 'Magnet' | 'Crystal';

export interface PowerUp {
  id: string;
  type: PowerUpType;
  x: number;
  y: number;
  vy: number;
  width: number;
  height: number;
  color: string;
  isBossReward?: boolean; // Label for items dropped directly by the Boss
}

export interface GameParticle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  alpha: number;
  decay: number;
  shape?: 'circle' | 'square' | 'line';
}

export interface HighScore {
  name: string;
  score: number;
  shipClass: ShipClass;
  date: string;
  wave: number;
}
