export type GameScreen = 'lobby' | 'matchmaking' | 'drop' | 'playing' | 'victory' | 'defeat' | 'leaderboard' | 'cosmetics';

export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface Weapon {
  id: string;
  name: string;
  rarity: Rarity;
  damage: number;
  fireRate: number; // shots per second
  range: number;
  ammoType: 'light' | 'medium' | 'shotgun' | 'heavy' | 'energy';
  magazineSize: number;
  reloadTime: number; // seconds
  color: string;
}

export interface ConsumableItem {
  id: string;
  name: string;
  type: 'health' | 'shield' | 'speed' | 'armor' | 'ammo';
  value: number; // healing amount or ammo amount
  quantity: number;
  rarity: Rarity;
  color: string;
}

export type InventoryItem = 
  | { type: 'weapon'; data: Weapon; ammoInMag: number }
  | { type: 'consumable'; data: ConsumableItem };

export interface LootSpawn {
  id: string;
  x: number;
  z: number;
  y: number;
  type: 'chest' | 'ground_loot';
  opened?: boolean;
  item?: InventoryItem;
}

export interface Bot {
  id: string;
  name: string;
  x: number;
  z: number;
  y: number;
  health: number;
  shield: number;
  state: 'wandering' | 'chasing' | 'shooting' | 'dead';
  targetX?: number;
  targetZ?: number;
  isFleeingStorm?: boolean;
  angle: number;
  lastShotTime: number;
  color: string;
}

export interface Projectile {
  id: string;
  ownerId: 'player' | string; // 'player' or botId
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  damage: number;
  createdAt: number;
}

export interface CoverStructure {
  id: string;
  type: 'wall' | 'ramp';
  x: number;
  y: number;
  z: number;
  angle: number;
  createdAt: number;
}

export interface StormPhase {
  phase: number;
  radius: number;
  damage: number;
  duration: number; // seconds to next phase
  shrinkDuration: number; // seconds spent shrinking
}

export interface EliminationEvent {
  id: string;
  killer: string;
  victim: string;
  isPlayerVictim: boolean;
  timestamp: number;
}

export interface PlayerMission {
  id: string;
  description: string;
  type: 'eliminate' | 'survive' | 'damage' | 'open_chests' | 'place_covers';
  progress: number;
  target: number;
  rewardXp: number;
  completed: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  level: number;
  xp: number;
  missions?: PlayerMission[];
}

export interface MatchHistoryEntry {
  id: string;
  mode: string;
  placement: number;
  eliminations: number;
  damageDealt: number;
  damageTaken: number;
  timeSurvived: number;
  won: boolean;
  createdAt: string;
}

export interface LeaderboardStat {
  displayName: string;
  totalMatches: number;
  totalWins: number;
  totalEliminations: number;
  averagePlacement: number;
  totalDamage: number;
}

export interface CosmeticItem {
  id: string;
  name: string;
  type: 'outfit' | 'glider' | 'wrap' | 'emote' | 'banner';
  rarity: Rarity;
  price: number;
  unlocked: boolean;
  equipped: boolean;
}

export interface UpgradeBench {
  id: string;
  name: string;
  x: number;
  z: number;
  y: number;
}

