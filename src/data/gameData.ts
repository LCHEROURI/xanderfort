import { Weapon, ConsumableItem, StormPhase, Rarity } from '../types/game';

export const ORIGINAL_WEAPONS: { name: string; type: string; baseDamage: number; fireRate: number; range: number; ammoType: 'light' | 'medium' | 'shotgun' | 'heavy' | 'energy'; magazineSize: number; reloadTime: number }[] = [
  {
    name: 'Light Blaster',
    type: 'pistol',
    baseDamage: 12,
    fireRate: 4, // 4 shots/sec
    range: 40,
    ammoType: 'light',
    magazineSize: 15,
    reloadTime: 1.2
  },
  {
    name: 'Burst Rifle',
    type: 'rifle',
    baseDamage: 22,
    fireRate: 2, // 2 burst bursts/sec
    range: 75,
    ammoType: 'medium',
    magazineSize: 24,
    reloadTime: 2.0
  },
  {
    name: 'Scatter Shotgun',
    type: 'shotgun',
    baseDamage: 45, // high damage pellet burst
    fireRate: 1, // 1 shot/sec
    range: 15,
    ammoType: 'shotgun',
    magazineSize: 5,
    reloadTime: 2.5
  },
  {
    name: 'Precision Rifle',
    type: 'sniper',
    baseDamage: 65,
    fireRate: 0.5, // 1 shot every 2 secs
    range: 150,
    ammoType: 'heavy',
    magazineSize: 4,
    reloadTime: 3.0
  },
  {
    name: 'Pulse SMG',
    type: 'smg',
    baseDamage: 10,
    fireRate: 8, // 8 shots/sec
    range: 30,
    ammoType: 'light',
    magazineSize: 30,
    reloadTime: 1.5
  },
  {
    name: 'Energy Bow',
    type: 'bow',
    baseDamage: 50,
    fireRate: 0.8,
    range: 100,
    ammoType: 'energy',
    magazineSize: 1,
    reloadTime: 1.8
  }
];

export const RARITY_MULTIPLIERS: Record<Rarity, { damage: number; magazineSize: number; reloadSpeed: number; color: string; label: string }> = {
  common: { damage: 1.0, magazineSize: 1.0, reloadSpeed: 1.0, color: '#9ca3af', label: 'Common' },
  uncommon: { damage: 1.15, magazineSize: 1.1, reloadSpeed: 0.9, color: '#22c55e', label: 'Uncommon' },
  rare: { damage: 1.3, magazineSize: 1.2, reloadSpeed: 0.8, color: '#3b82f6', label: 'Rare' },
  epic: { damage: 1.45, magazineSize: 1.3, reloadSpeed: 0.7, color: '#a855f7', label: 'Epic' },
  legendary: { damage: 1.6, magazineSize: 1.4, reloadSpeed: 0.6, color: '#eab308', label: 'Legendary' }
};

export const CONSUMABLE_TEMPLATES: Omit<ConsumableItem, 'id'>[] = [
  {
    name: 'Health Kit',
    type: 'health',
    value: 50,
    quantity: 1,
    rarity: 'common',
    color: '#ef4444'
  },
  {
    name: 'Shield Drink',
    type: 'shield',
    value: 25,
    quantity: 1,
    rarity: 'common',
    color: '#3b82f6'
  },
  {
    name: 'Speed Boost',
    type: 'speed',
    value: 1.5, // speed multiplier
    quantity: 1,
    rarity: 'uncommon',
    color: '#fbbf24'
  },
  {
    name: 'Armor Plate',
    type: 'armor',
    value: 0.25, // 25% damage reduction
    quantity: 1,
    rarity: 'rare',
    color: '#10b981'
  },
  {
    name: 'Ammo Box',
    type: 'ammo',
    value: 30, // adds 30 of random ammo
    quantity: 1,
    rarity: 'common',
    color: '#6b7280'
  }
];

export interface MapZone {
  name: string;
  x: number; // center coordinates on our 400x400 island
  z: number;
  radius: number;
  color: string;
  description: string;
}

export const MAP_ZONES: MapZone[] = [
  { name: 'Forest Area', x: -50, z: -50, radius: 45, color: '#15803d', description: 'A dense evergreen forest with high-altitude lookouts.' },
  { name: 'Restaurant District', x: -100, z: 50, radius: 40, color: '#e11d48', description: 'A commercial cluster of food joints and service structures.' },
  { name: 'Motel Area', x: 20, z: -100, radius: 35, color: '#7c3aed', description: 'Dilapidated rooms surrounding a central pool site.' },
  { name: 'Farm Zone', x: 90, z: -40, radius: 50, color: '#ca8a04', description: 'Wide open fields containing silos and haystacks.' },
  { name: 'Small City Block', x: 80, z: 80, radius: 40, color: '#4b5563', description: 'Paved sectors featuring multi-floor offices.' },
  { name: 'Beach Landing Area', x: -10, z: 120, radius: 45, color: '#eab308', description: 'Sandy dunes on the southern edge bordering open waters.' },
  { name: 'Mountain Lookout', x: -120, z: -110, radius: 40, color: '#0369a1', description: 'An elevated peak providing pristine vistas of the archipelago.' },
  { name: 'Hidden Bunker', x: -120, z: -110, radius: 10, color: '#1e293b', description: 'A steel subterranean compound carved below the Mountain Lookout.' }
];

export const STORM_PHASES: StormPhase[] = [
  { phase: 1, radius: 160, damage: 2, duration: 60, shrinkDuration: 25 },
  { phase: 2, radius: 90, damage: 5, duration: 45, shrinkDuration: 20 },
  { phase: 3, radius: 40, damage: 10, duration: 30, shrinkDuration: 15 },
  { phase: 4, radius: 10, damage: 20, duration: 20, shrinkDuration: 10 }
];
