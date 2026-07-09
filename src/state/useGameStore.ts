import { create } from 'zustand';
import { 
  GameScreen, 
  Rarity, 
  Weapon, 
  ConsumableItem, 
  InventoryItem, 
  LootSpawn, 
  Bot, 
  Projectile, 
  CoverStructure, 
  StormPhase, 
  EliminationEvent,
  UserProfile,
  MatchHistoryEntry,
  LeaderboardStat,
  CosmeticItem,
  UpgradeBench
} from '../types/game';
import { ORIGINAL_WEAPONS, RARITY_MULTIPLIERS, CONSUMABLE_TEMPLATES, MAP_ZONES, STORM_PHASES } from '../data/gameData';
import { SupabaseMockService } from '../lib/supabaseClient';

// Helper to generate a random ID
const uuid = () => Math.random().toString(36).substring(2, 11);

interface GameStore {
  // Screens & Navigation
  currentScreen: GameScreen;
  setScreen: (screen: GameScreen) => void;
  
  // Player Stats & Auth (Mock Supabase synced)
  profile: UserProfile;
  cosmetics: CosmeticItem[];
  leaderboards: LeaderboardStat[];
  matchHistory: MatchHistoryEntry[];
  loadUserData: () => void;
  equipCosmetic: (id: string) => void;
  buyCosmetic: (id: string) => void;
  rotateDailyMissions: () => void;

  // Matchmaking State
  matchmakingProgress: number;
  isMatchmaking: boolean;
  startMatchmaking: () => void;
  cancelMatchmaking: () => void;

  // Active Match Context
  matchRemainingPlayers: number;
  matchEliminations: number;
  matchDamageDealt: number;
  matchDamageTaken: number;
  matchTimeSurvived: number;
  matchWon: boolean;
  matchStartTime: number;
  victoryDefeatStatus: 'victory' | 'defeat' | null;

  // Live Match Entities
  playerHealth: number;
  playerShield: number;
  playerPosition: [number, number, number];
  playerRotation: number; // yaw angle in radians
  playerGliding: boolean;
  playerDropped: boolean;
  playerIsSprinting: boolean;
  playerSpeedBoostTimer: number; // in seconds
  playerDamageReductionTimer: number; // in seconds
  playerMaterialEnergy: number;
  playerInventory: (InventoryItem | null)[];
  activeWeaponSlot: number;
  ammoPool: {
    light: number;
    medium: number;
    shotgun: number;
    heavy: number;
    energy: number;
  };
  
  // World lists
  bots: Bot[];
  chests: LootSpawn[];
  groundLoot: LootSpawn[];
  projectiles: Projectile[];
  covers: CoverStructure[];
  eliminationFeed: EliminationEvent[];
  upgradeBenches: UpgradeBench[];

  // Death Camera State
  deathCamActive: boolean;
  deathCamKillerId: string | 'storm' | null;
  deathCamKillerName: string | null;
  deathCamTimer: number;
  deathPosition: [number, number, number] | null;

  // Hit markers (directional damage indicators)
  hitMarkers: { id: string; angle: number; intensity: number; createdAt: number }[];

  // Match Summary Log / Events
  matchEvents: string[];

  // Storm State
  stormPhase: number;
  stormCenter: [number, number]; // [x, z]
  stormRadius: number;
  stormNextCenter: [number, number];
  stormNextRadius: number;
  stormTimer: number; // countdown
  stormState: 'waiting' | 'shrinking';
  stormLastDamageTime: number;

  // Match Actions
  startNewMatch: () => void;
  dropFromTransport: () => void;
  triggerShoot: () => void;
  triggerReload: () => void;
  switchActiveSlot: (slotIndex: number) => void;
  pickupGroundLoot: (lootId: string) => void;
  openChest: (chestId: string) => void;
  dropInventoryItem: (slotIndex: number) => void;
  useInventoryItem: (slotIndex: number) => void;
  placeCover: (type: 'wall' | 'ramp') => void;
  upgradeWeapon: (slotIndex: number, stat: 'damage' | 'reloadTime', cost: number) => void;
  
  // Game Loop Tick
  gameTick: (deltaTime: number, controls: { forward: boolean; backward: boolean; left: boolean; right: boolean; jump: boolean; sprint: boolean }) => void;
  registerHit: (projectileId: string, targetId: 'player' | string) => void;
}

// Generate randomized weapons for chests and ground drops
export function generateRandomWeapon(): Weapon {
  const base = ORIGINAL_WEAPONS[Math.floor(Math.random() * ORIGINAL_WEAPONS.length)];
  const rarities: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
  // weight the rarities (60% common, 20% uncommon, 12% rare, 6% epic, 2% legendary)
  const rand = Math.random();
  let rarity: Rarity = 'common';
  if (rand > 0.98) rarity = 'legendary';
  else if (rand > 0.92) rarity = 'epic';
  else if (rand > 0.80) rarity = 'rare';
  else if (rand > 0.60) rarity = 'uncommon';

  const mult = RARITY_MULTIPLIERS[rarity];
  return {
    id: uuid(),
    name: base.name,
    rarity,
    damage: Math.round(base.baseDamage * mult.damage),
    fireRate: base.fireRate,
    range: base.range,
    ammoType: base.ammoType,
    magazineSize: Math.round(base.magazineSize * mult.magazineSize),
    reloadTime: parseFloat((base.reloadTime * mult.reloadSpeed).toFixed(1)),
    color: mult.color
  };
}

export function generateRandomConsumable(): ConsumableItem {
  const base = CONSUMABLE_TEMPLATES[Math.floor(Math.random() * CONSUMABLE_TEMPLATES.length)];
  return {
    ...base,
    id: uuid()
  } as ConsumableItem;
}

export const useGameStore = create<GameStore>((set, get) => {
  let matchmakingTimer: NodeJS.Timeout | null = null;

  return {
    // --- Initial Screen ---
    currentScreen: 'lobby',
    setScreen: (screen) => set({ currentScreen: screen }),

    // --- Profile & Cosmetics (Local Storage backed) ---
    profile: defaultProfile_placeholder(),
    cosmetics: [],
    leaderboards: [],
    matchHistory: [],
    
    loadUserData: () => {
      set({
        profile: SupabaseMockService.getProfile(),
        cosmetics: SupabaseMockService.getCosmetics(),
        leaderboards: SupabaseMockService.getLeaderboards(),
        matchHistory: SupabaseMockService.getMatchHistory()
      });
    },

    equipCosmetic: (id) => {
      const updated = SupabaseMockService.equipCosmetic(id);
      set({ cosmetics: updated });
    },

    buyCosmetic: (id) => {
      const res = SupabaseMockService.buyCosmetic(id);
      if (res.success && res.cosmetics) {
        set({ cosmetics: res.cosmetics });
      }
    },

    rotateDailyMissions: () => {
      const updatedProfile = SupabaseMockService.rotateDailyMissions();
      set({ profile: updatedProfile });
    },

    // --- Matchmaking State ---
    matchmakingProgress: 1,
    isMatchmaking: false,

    startMatchmaking: () => {
      if (get().isMatchmaking) return;
      set({ isMatchmaking: true, matchmakingProgress: 1 });
      
      if (matchmakingTimer) clearInterval(matchmakingTimer);
      
      matchmakingTimer = setInterval(() => {
        const current = get().matchmakingProgress;
        if (current >= 24) {
          if (matchmakingTimer) clearInterval(matchmakingTimer);
          set({ isMatchmaking: false });
          get().startNewMatch();
        } else {
          // Accelerate fake matching
          const increment = Math.floor(Math.random() * 4) + 1;
          set({ matchmakingProgress: Math.min(24, current + increment) });
        }
      }, 400);
    },

    cancelMatchmaking: () => {
      if (matchmakingTimer) clearInterval(matchmakingTimer);
      set({ isMatchmaking: false, matchmakingProgress: 1 });
    },

    // --- Active Match context ---
    matchRemainingPlayers: 24,
    matchEliminations: 0,
    matchDamageDealt: 0,
    matchDamageTaken: 0,
    matchTimeSurvived: 0,
    matchWon: false,
    matchStartTime: 0,
    victoryDefeatStatus: null,

    // --- Live Match State ---
    playerHealth: 100,
    playerShield: 50,
    playerPosition: [0, 150, 0], // Spawn high in the transport glider altitude
    playerRotation: 0,
    playerGliding: false,
    playerDropped: false,
    playerIsSprinting: false,
    playerSpeedBoostTimer: 0,
    playerDamageReductionTimer: 0,
    playerMaterialEnergy: 100,
    playerInventory: [null, null, null, null, null],
    activeWeaponSlot: 0,
    ammoPool: {
      light: 60,
      medium: 40,
      shotgun: 12,
      heavy: 5,
      energy: 30
    },

    bots: [],
    chests: [],
    groundLoot: [],
    projectiles: [],
    covers: [],
    eliminationFeed: [],
    upgradeBenches: [],

    // --- Death Camera State ---
    deathCamActive: false,
    deathCamKillerId: null,
    deathCamKillerName: null,
    deathCamTimer: 0,
    deathPosition: null,

    hitMarkers: [],

    matchEvents: [],

    // --- Storm State ---
    stormPhase: 1,
    stormCenter: [0, 0],
    stormRadius: 200,
    stormNextCenter: [0, 0],
    stormNextRadius: 160,
    stormTimer: 60,
    stormState: 'waiting',
    stormLastDamageTime: 0,

    // --- Game Actions ---
    startNewMatch: () => {
      // 1. Reset metrics
      const randX = (Math.random() - 0.5) * 50;
      const randZ = (Math.random() - 0.5) * 50;

      // Initialize inventory with a basic Light Blaster weapon
      const starterWeapon = generateRandomWeapon();
      starterWeapon.name = "Starter Light Blaster";
      const initialInv: (InventoryItem | null)[] = [
        { type: 'weapon', data: starterWeapon, ammoInMag: starterWeapon.magazineSize },
        null,
        null,
        null,
        null
      ];

      // Generate chests and ground loot around the zones
      const chestSpawnList: LootSpawn[] = [];
      const groundLootList: LootSpawn[] = [];

      MAP_ZONES.forEach((zone) => {
        // Spawn 3 chests in each zone, scattered randomly within its radius
        for (let i = 0; i < 3; i++) {
          const theta = Math.random() * Math.PI * 2;
          const r = Math.random() * zone.radius * 0.8;
          chestSpawnList.push({
            id: `chest_${zone.name.replace(/\s+/g, '_')}_${i}`,
            x: zone.x + Math.cos(theta) * r,
            z: zone.z + Math.sin(theta) * r,
            y: 0.5, // slightly off ground
            type: 'chest',
            opened: false
          });
        }

        // Spawn 2 ground loot pieces per zone
        for (let i = 0; i < 2; i++) {
          const theta = Math.random() * Math.PI * 2;
          const r = Math.random() * zone.radius * 0.8;
          
          const isConsumable = Math.random() > 0.4;
          const item: InventoryItem = isConsumable 
            ? { type: 'consumable', data: generateRandomConsumable() }
            : { type: 'weapon', data: generateRandomWeapon(), ammoInMag: Math.floor(Math.random() * 8) + 1 };

          groundLootList.push({
            id: `loot_${zone.name.replace(/\s+/g, '_')}_${i}_${uuid()}`,
            x: zone.x + Math.cos(theta) * r,
            z: zone.z + Math.sin(theta) * r,
            y: 0.4,
            type: 'ground_loot',
            item
          });
        }
      });

      // Spawn bots (23 bots to make it 24 total players with the client)
      const botNames = [
        'VanguardBot', 'CyberStrike', 'DesertFox', 'GhostRider', 'AlphaOne',
        'Spectre', 'BulletStorm', 'RogueAgent', 'IronClad', 'MatrixRunner',
        'Zephyr', 'NovaGlider', 'ViperX', 'ApexPredator', 'ShadowWalker',
        'FrostByte', 'VoltSpike', 'BlazeRider', 'RustBucket', 'Tectonic',
        'NeonPulse', 'GrimReaper', 'Sentinel'
      ];

      const botList: Bot[] = botNames.map((name, idx) => {
        // Distribute them across various zones
        const zone = MAP_ZONES[idx % MAP_ZONES.length];
        const theta = Math.random() * Math.PI * 2;
        const r = Math.random() * zone.radius * 0.9;
        return {
          id: `bot_${idx}_${uuid()}`,
          name,
          x: zone.x + Math.cos(theta) * r,
          z: zone.z + Math.sin(theta) * r,
          y: 0,
          health: 100,
          shield: Math.random() > 0.5 ? 50 : 0,
          state: 'wandering',
          angle: Math.random() * Math.PI * 2,
          lastShotTime: 0,
          color: ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'][idx % 5]
        };
      });

      // Clear timers
      set({
        currentScreen: 'drop',
        matchRemainingPlayers: 24,
        matchEliminations: 0,
        matchDamageDealt: 0,
        matchDamageTaken: 0,
        matchTimeSurvived: 0,
        matchWon: false,
        matchStartTime: Date.now(),
        victoryDefeatStatus: null,

        playerHealth: 100,
        playerShield: 50,
        playerPosition: [randX, 150, randZ], // Glider altitude over island center
        playerRotation: 0,
        playerGliding: false,
        playerDropped: false,
        playerIsSprinting: false,
        playerSpeedBoostTimer: 0,
        playerDamageReductionTimer: 0,
        playerMaterialEnergy: 100,
        playerInventory: initialInv,
        activeWeaponSlot: 0,
        ammoPool: {
          light: 60,
          medium: 40,
          shotgun: 12,
          heavy: 5,
          energy: 30
        },

        bots: botList,
        chests: chestSpawnList,
        groundLoot: groundLootList,
        projectiles: [],
        covers: [],
        eliminationFeed: [],
        upgradeBenches: [
          { id: 'bench_forest', name: 'Forest Tech Station', x: -45, z: -45, y: 0 },
          { id: 'bench_city', name: 'City Calibration Grid', x: 75, z: 75, y: 0 },
          { id: 'bench_motel', name: 'Motel Workshop Depot', x: 15, z: -95, y: 0 },
          { id: 'bench_restaurant', name: 'District Energy Lab', x: -95, z: 45, y: 0 }
        ],

        // Reset Death Camera State
        deathCamActive: false,
        deathCamKillerId: null,
        deathCamKillerName: null,
        deathCamTimer: 0,
        deathPosition: null,

        hitMarkers: [],

        matchEvents: [],

        // Storm phase setup
        stormPhase: 1,
        stormCenter: [0, 0],
        stormRadius: 200, // covers the island
        stormNextCenter: [(Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60],
        stormNextRadius: 120,
        stormTimer: STORM_PHASES[0].duration,
        stormState: 'waiting',
        stormLastDamageTime: 0
      });
    },

    dropFromTransport: () => {
      const { playerDropped } = get();
      if (playerDropped) return;
      set({
        playerDropped: true,
        playerGliding: true
      });
      
      // Feed notification
      const feed = [...get().eliminationFeed];
      feed.push({
        id: uuid(),
        killer: get().profile.displayName,
        victim: 'dropped into the arena!',
        isPlayerVictim: false,
        timestamp: Date.now()
      });
      set({ eliminationFeed: feed });
    },

    triggerShoot: () => {
      const { playerDropped, playerGliding, playerHealth, activeWeaponSlot, playerInventory, ammoPool, playerPosition, playerRotation } = get();
      if (!playerDropped || playerGliding || playerHealth <= 0) return;

      const slotItem = playerInventory[activeWeaponSlot];
      if (!slotItem || slotItem.type !== 'weapon') return;

      const weapon = slotItem.data;
      if (slotItem.ammoInMag <= 0) {
        // Trigger auto-reload
        get().triggerReload();
        return;
      }

      // Deduct ammo from mag
      const updatedInventory = [...playerInventory];
      const invItem = { ...slotItem };
      invItem.ammoInMag -= 1;
      updatedInventory[activeWeaponSlot] = invItem;

      // Spawn projectile
      const [px, py, pz] = playerPosition;
      // Projectile vector based on rotation
      const speed = 150; // speed unit
      const vx = -Math.sin(playerRotation) * speed;
      const vy = -0.05 * speed; // slightly downward drop trajectory
      const vz = -Math.cos(playerRotation) * speed;

      const newProj: Projectile = {
        id: `proj_player_${uuid()}`,
        ownerId: 'player',
        x: px,
        y: py + 1.2, // camera height
        z: pz,
        vx,
        vy,
        vz,
        damage: weapon.damage,
        createdAt: Date.now()
      };

      set({
        playerInventory: updatedInventory,
        projectiles: [...get().projectiles, newProj]
      });
    },

    triggerReload: () => {
      const { activeWeaponSlot, playerInventory, ammoPool } = get();
      const slotItem = playerInventory[activeWeaponSlot];
      if (!slotItem || slotItem.type !== 'weapon') return;

      const weapon = slotItem.data;
      if (slotItem.ammoInMag === weapon.magazineSize) return; // Full already

      const ammoType = weapon.ammoType;
      const availableAmmo = ammoPool[ammoType];
      if (availableAmmo <= 0) return; // No ammo to reload

      const needed = weapon.magazineSize - slotItem.ammoInMag;
      const toLoad = Math.min(needed, availableAmmo);

      // Deduct from pool and add to mag
      const updatedPool = { ...ammoPool, [ammoType]: availableAmmo - toLoad };
      const updatedInventory = [...playerInventory];
      updatedInventory[activeWeaponSlot] = {
        ...slotItem,
        ammoInMag: slotItem.ammoInMag + toLoad
      };

      // Simple artificial delayed reload visual trigger
      set({
        ammoPool: updatedPool,
        playerInventory: updatedInventory
      });
    },

    switchActiveSlot: (slotIndex) => {
      if (slotIndex < 0 || slotIndex > 4) return;
      set({ activeWeaponSlot: slotIndex });
    },

    pickupGroundLoot: (lootId) => {
      const { groundLoot, playerInventory } = get();
      const lootIndex = groundLoot.findIndex(l => l.id === lootId);
      if (lootIndex === -1) return;

      const loot = groundLoot[lootIndex];
      if (!loot.item) return;

      // Look for an empty inventory slot
      let emptySlot = -1;
      for (let i = 0; i < 5; i++) {
        if (!playerInventory[i]) {
          emptySlot = i;
          break;
        }
      }

      const updatedInventory = [...playerInventory];
      const updatedGroundLoot = [...groundLoot];

      if (emptySlot !== -1) {
        // Put in empty slot
        updatedInventory[emptySlot] = loot.item;
        updatedGroundLoot.splice(lootIndex, 1);
      } else {
        // Swap with active weapon slot
        const activeSlot = get().activeWeaponSlot;
        const currentItem = playerInventory[activeSlot];

        // Put the ground loot in active slot
        updatedInventory[activeSlot] = loot.item;
        
        // Throw current item on the ground
        if (currentItem) {
          updatedGroundLoot[lootIndex] = {
            ...loot,
            item: currentItem,
            y: 0.4
          };
        } else {
          updatedGroundLoot.splice(lootIndex, 1);
        }
      }

      set({
        playerInventory: updatedInventory,
        groundLoot: updatedGroundLoot
      });
    },

    openChest: (chestId) => {
      const { chests, groundLoot } = get();
      const chestIndex = chests.findIndex(c => c.id === chestId);
      if (chestIndex === -1 || chests[chestIndex].opened) return;

      const chest = chests[chestIndex];
      const updatedChests = [...chests];
      updatedChests[chestIndex] = { ...chest, opened: true };

      // Spawn loot nearby
      const spawnedLoot: LootSpawn[] = [];
      const numDrops = Math.floor(Math.random() * 2) + 2; // 2 to 3 items per chest

      for (let i = 0; i < numDrops; i++) {
        const isWeapon = Math.random() > 0.5;
        let item: InventoryItem;

        if (isWeapon) {
          const w = generateRandomWeapon();
          item = { type: 'weapon', data: w, ammoInMag: w.magazineSize };
        } else {
          item = { type: 'consumable', data: generateRandomConsumable() };
        }

        const angle = (i * (Math.PI * 2)) / numDrops + Math.random() * 0.2;
        const dist = 2.0;

        spawnedLoot.push({
          id: `loot_chest_spawn_${uuid()}`,
          x: chest.x + Math.cos(angle) * dist,
          z: chest.z + Math.sin(angle) * dist,
          y: 0.4,
          type: 'ground_loot',
          item
        });
      }

      const updatedProfile = SupabaseMockService.updatePlayerProgress([{ type: 'open_chests', amount: 1 }]);
      const chestEvent = `Opened a supply chest`;
      set({
        chests: updatedChests,
        groundLoot: [...groundLoot, ...spawnedLoot],
        profile: updatedProfile,
        matchEvents: [...get().matchEvents, chestEvent]
      });
    },

    dropInventoryItem: (slotIndex) => {
      const { playerInventory, playerPosition, groundLoot } = get();
      const item = playerInventory[slotIndex];
      if (!item) return;

      const updatedInventory = [...playerInventory];
      updatedInventory[slotIndex] = null;

      const [px, , pz] = playerPosition;
      const angle = Math.random() * Math.PI * 2;
      const dist = 1.5;

      const newLoot: LootSpawn = {
        id: `loot_dropped_${uuid()}`,
        x: px + Math.cos(angle) * dist,
        z: pz + Math.sin(angle) * dist,
        y: 0.4,
        type: 'ground_loot',
        item
      };

      set({
        playerInventory: updatedInventory,
        groundLoot: [...groundLoot, newLoot]
      });
    },

    useInventoryItem: (slotIndex) => {
      const { playerInventory, playerHealth, playerShield, ammoPool } = get();
      const slotItem = playerInventory[slotIndex];
      if (!slotItem || slotItem.type !== 'consumable') return;

      const item = slotItem.data;
      let used = false;
      let nextHealth = playerHealth;
      let nextShield = playerShield;
      let nextAmmoPool = { ...ammoPool };
      let nextSpeedTimer = get().playerSpeedBoostTimer;
      let nextArmorTimer = get().playerDamageReductionTimer;

      if (item.type === 'health' && playerHealth < 100) {
        nextHealth = Math.min(100, playerHealth + item.value);
        used = true;
      } else if (item.type === 'shield' && playerShield < 100) {
        nextShield = Math.min(100, playerShield + item.value);
        used = true;
      } else if (item.type === 'speed') {
        nextSpeedTimer = 15; // 15 seconds of speed boost
        used = true;
      } else if (item.type === 'armor') {
        nextArmorTimer = 15; // 15 seconds of defense shield
        used = true;
      } else if (item.type === 'ammo') {
        // Grant ammo to multiple types
        nextAmmoPool.light += 30;
        nextAmmoPool.medium += 20;
        nextAmmoPool.shotgun += 8;
        used = true;
      }

      if (used) {
        const updatedInventory = [...playerInventory];
        if (item.quantity > 1) {
          updatedInventory[slotIndex] = {
            ...slotItem,
            data: { ...item, quantity: item.quantity - 1 }
          };
        } else {
          updatedInventory[slotIndex] = null;
        }

        set({
          playerHealth: nextHealth,
          playerShield: nextShield,
          ammoPool: nextAmmoPool,
          playerSpeedBoostTimer: nextSpeedTimer,
          playerDamageReductionTimer: nextArmorTimer,
          playerInventory: updatedInventory
        });
      }
    },

    placeCover: (type) => {
      const { playerDropped, playerGliding, playerHealth, playerMaterialEnergy, playerPosition, playerRotation, covers } = get();
      if (!playerDropped || playerGliding || playerHealth <= 0) return;

      const cost = type === 'wall' ? 25 : 35;
      if (playerMaterialEnergy < cost) return;

      const [px, py, pz] = playerPosition;
      // Spawn cover structure 3 units ahead of player orientation
      const dist = 3.5;
      const cx = px - Math.sin(playerRotation) * dist;
      const cz = pz - Math.cos(playerRotation) * dist;

      const newCover: CoverStructure = {
        id: `cover_${type}_${uuid()}`,
        type,
        x: cx,
        y: py - 0.2, // ground level alignment
        z: cz,
        angle: playerRotation,
        createdAt: Date.now()
      };

      const updatedProfile = SupabaseMockService.updatePlayerProgress([{ type: 'place_covers', amount: 1 }]);
      set({
        playerMaterialEnergy: playerMaterialEnergy - cost,
        covers: [...covers, newCover],
        profile: updatedProfile
      });
    },

    registerHit: (projectileId, targetId) => {
      const { projectiles, bots, playerHealth, playerShield, playerDamageReductionTimer } = get();
      const proj = projectiles.find(p => p.id === projectileId);
      if (!proj) return;

      // Filter out this projectile so it disappears
      const nextProjectiles = projectiles.filter(p => p.id !== projectileId);

      if (targetId === 'player') {
        if (playerHealth <= 0) return;
        
        // Calculate dynamic damage
        let baseDamage = proj.damage;
        if (playerDamageReductionTimer > 0) {
          baseDamage = Math.round(baseDamage * 0.75); // 25% defense reduction
        }

        let newShield = playerShield - baseDamage;
        let healthDeduction = 0;
        if (newShield < 0) {
          healthDeduction = Math.abs(newShield);
          newShield = 0;
        }

        const newHealth = Math.max(0, playerHealth - healthDeduction);

        // Calculate directional relative hit angle for the hit marker UI
        let tx = -proj.vx;
        let tz = -proj.vz;
        const bot = bots.find(b => b.id === proj.ownerId);
        if (bot) {
          tx = bot.x - get().playerPosition[0];
          tz = bot.z - get().playerPosition[2];
        }
        
        const rot = get().playerRotation;
        const dotForward = -tx * Math.sin(rot) - tz * Math.cos(rot);
        const dotRight = tx * Math.cos(rot) - tz * Math.sin(rot);
        const relativeAngle = Math.atan2(dotRight, dotForward);

        const newHitMarker = {
          id: `hit_${uuid()}`,
          angle: relativeAngle,
          intensity: 1.0,
          createdAt: Date.now()
        };

        set({
          playerShield: newShield,
          playerHealth: newHealth,
          matchDamageTaken: get().matchDamageTaken + baseDamage,
          projectiles: nextProjectiles,
          hitMarkers: [...get().hitMarkers, newHitMarker]
        });

        // Check if player died
        if (newHealth <= 0) {
          // Find bot name
          const botName = bots.find(b => b.id === proj.ownerId)?.name || 'Storm';
          const feed = [...get().eliminationFeed];
          feed.push({
            id: uuid(),
            killer: botName,
            victim: get().profile.displayName,
            isPlayerVictim: true,
            timestamp: Date.now()
          });

          const deathEvent = `Eliminated by ${botName}`;
          set({
            deathCamActive: true,
            deathCamKillerId: proj.ownerId,
            deathCamKillerName: botName,
            deathCamTimer: 5.0, // 5 seconds of dramatic camera tracking
            deathPosition: [...get().playerPosition],
            victoryDefeatStatus: 'defeat',
            eliminationFeed: feed,
            matchRemainingPlayers: bots.filter(b => b.health > 0).length + 1,
            matchEvents: [...get().matchEvents, deathEvent]
          });

          // Save match history
          const stats = {
            mode: 'Solo Match',
            placement: bots.filter(b => b.health > 0).length + 1,
            eliminations: get().matchEliminations,
            damageDealt: get().matchDamageDealt,
            damageTaken: get().matchDamageTaken + baseDamage,
            timeSurvived: Math.floor((Date.now() - get().matchStartTime) / 1000),
            won: false
          };
          SupabaseMockService.saveMatch(stats);
        }
      } else {
        // Hit on a Bot
        const botIndex = bots.findIndex(b => b.id === targetId);
        if (botIndex === -1 || bots[botIndex].health <= 0) return;

        const bot = bots[botIndex];
        const baseDamage = proj.damage;

        let newShield = bot.shield - baseDamage;
        let healthDeduction = 0;
        if (newShield < 0) {
          healthDeduction = Math.abs(newShield);
          newShield = 0;
        }

        const newHealth = Math.max(0, bot.health - healthDeduction);
        const updatedBots = [...bots];

        let wasEliminated = false;
        if (newHealth <= 0) {
          updatedBots[botIndex] = {
            ...bot,
            health: 0,
            shield: 0,
            state: 'dead'
          };
          wasEliminated = true;
        } else {
          updatedBots[botIndex] = {
            ...bot,
            health: newHealth,
            shield: newShield,
            // If shot, bot retaliates and enters chasing state!
            state: bot.state === 'dead' ? 'dead' : 'chasing',
            targetX: get().playerPosition[0],
            targetZ: get().playerPosition[2]
          };
        }

        // Stats updates
        const killIncrement = (wasEliminated && proj.ownerId === 'player') ? 1 : 0;
        const damageIncrement = proj.ownerId === 'player' ? baseDamage : 0;

        const activeRemaining = updatedBots.filter(b => b.health > 0).length + 1; // plus 1 for player

        const feed = [...get().eliminationFeed];
        let nextEvents = [...get().matchEvents];

        if (wasEliminated) {
          const killerName = proj.ownerId === 'player' ? get().profile.displayName : (bots.find(b => b.id === proj.ownerId)?.name || 'An enemy');
          feed.push({
            id: uuid(),
            killer: killerName,
            victim: bot.name,
            isPlayerVictim: false,
            timestamp: Date.now()
          });

          if (proj.ownerId === 'player') {
            nextEvents.push(`Eliminated ${bot.name}`);
          }
        }

        set({
          bots: updatedBots,
          projectiles: nextProjectiles,
          matchDamageDealt: get().matchDamageDealt + damageIncrement,
          matchEliminations: get().matchEliminations + killIncrement,
          matchRemainingPlayers: activeRemaining,
          eliminationFeed: feed,
          matchEvents: nextEvents
        });

        // Trigger victory check
        if (activeRemaining <= 1 && get().playerHealth > 0) {
          const finalVictoryEvents = [...nextEvents, 'Victory Royale!'];
          set({
            currentScreen: 'victory',
            victoryDefeatStatus: 'victory',
            matchEvents: finalVictoryEvents
          });

          const stats = {
            mode: 'Solo Match',
            placement: 1,
            eliminations: get().matchEliminations + killIncrement,
            damageDealt: get().matchDamageDealt + damageIncrement,
            damageTaken: get().matchDamageTaken,
            timeSurvived: Math.floor((Date.now() - get().matchStartTime) / 1000),
            won: true
          };
          SupabaseMockService.saveMatch(stats);
        }
      }
    },

    upgradeWeapon: (slotIndex, stat, cost) => {
      const { playerInventory, playerMaterialEnergy } = get();
      if (playerMaterialEnergy < cost) return;

      const slotItem = playerInventory[slotIndex];
      if (!slotItem || slotItem.type !== 'weapon') return;

      const updatedInventory = [...playerInventory];
      const weapon = { ...slotItem.data };

      if (stat === 'damage') {
        const bonus = Math.max(3, Math.round(weapon.damage * 0.15));
        weapon.damage += bonus;
      } else if (stat === 'reloadTime') {
        const currentReload = weapon.reloadTime;
        const newReload = parseFloat(Math.max(0.4, currentReload * 0.8).toFixed(1));
        if (newReload === currentReload) return; // already fully upgraded
        weapon.reloadTime = newReload;
      }

      // Add or increment the + suffix
      const plusMatch = weapon.name.match(/\+(\d+)$/);
      if (plusMatch) {
        const currentPlus = parseInt(plusMatch[1], 10);
        weapon.name = weapon.name.replace(/\+(\d+)$/, `+${currentPlus + 1}`);
      } else {
        weapon.name = `${weapon.name} +1`;
      }

      updatedInventory[slotIndex] = {
        ...slotItem,
        data: weapon
      };

      const statLabel = stat === 'damage' ? 'Damage' : 'Reload Speed';
      const upgradeEvent = `Upgraded ${weapon.name} (${statLabel})`;

      set({
        playerMaterialEnergy: playerMaterialEnergy - cost,
        playerInventory: updatedInventory,
        matchEvents: [...get().matchEvents, upgradeEvent]
      });
    },

    // --- Core Game Loop Engine Tick ---
    gameTick: (deltaTime, controls) => {
      const { playerDropped, playerGliding, playerPosition, playerRotation, bots, projectiles, covers, stormState, stormRadius, stormCenter, stormNextCenter, stormNextRadius, stormTimer, stormPhase, stormLastDamageTime, playerSpeedBoostTimer, playerDamageReductionTimer, playerMaterialEnergy, deathCamActive, deathCamTimer, hitMarkers } = get();
      if (!playerDropped) return;

      const elapsedSeconds = deltaTime;

      // Handle Death Camera countdown
      if (deathCamActive) {
        const nextDeathCamTimer = deathCamTimer - elapsedSeconds;
        if (nextDeathCamTimer <= 0) {
          set({
            deathCamActive: false,
            currentScreen: 'defeat'
          });
          return;
        } else {
          set({
            deathCamTimer: nextDeathCamTimer
          });
        }
      }

      // 1. Tick Timers
      let nextSpeedBoostTimer = Math.max(0, playerSpeedBoostTimer - elapsedSeconds);
      let nextDamageReductionTimer = Math.max(0, playerDamageReductionTimer - elapsedSeconds);
      // Material regenerates slowly up to 100
      let nextMaterialEnergy = Math.min(100, playerMaterialEnergy + elapsedSeconds * 5);

      // Decay Hit Markers
      const nextHitMarkers = hitMarkers
        .map(marker => ({
          ...marker,
          intensity: marker.intensity - elapsedSeconds * 1.5 // fades out in ~0.67s
        }))
        .filter(marker => marker.intensity > 0);

      // 2. Player Movement Physics (Simulated on Terrain)
      let [px, py, pz] = playerPosition;
      let nextGliding = playerGliding;
      let nextRotation = playerRotation;

      if (playerGliding) {
        // Slow falling speed, can glide WASD forward
        py = Math.max(0, py - elapsedSeconds * 12); // falls slower
        const glideSpeed = 35;
        if (controls.forward) {
          px -= Math.sin(playerRotation) * glideSpeed * elapsedSeconds;
          pz -= Math.cos(playerRotation) * glideSpeed * elapsedSeconds;
        }
        if (controls.backward) {
          px += Math.sin(playerRotation) * glideSpeed * elapsedSeconds;
          pz += Math.cos(playerRotation) * glideSpeed * elapsedSeconds;
        }
        if (controls.left) {
          nextRotation += elapsedSeconds * 2.5;
        }
        if (controls.right) {
          nextRotation -= elapsedSeconds * 2.5;
        }

        // Land on map check
        if (py <= 0.05) {
          py = 0;
          nextGliding = false;

          // Detect landing zone
          let nearestZone = 'the Wilds';
          let minDistance = 9999;
          MAP_ZONES.forEach(zone => {
            const dist = Math.sqrt((px - zone.x) ** 2 + (pz - zone.z) ** 2);
            if (dist < zone.radius && dist < minDistance) {
              minDistance = dist;
              nearestZone = zone.name;
            }
          });
          const landingEvent = `Landed in ${nearestZone}`;
          set({
            matchEvents: [...get().matchEvents, landingEvent]
          });
        }
      } else if (get().playerHealth > 0) {
        // Ground Movement
        let speed = nextSpeedBoostTimer > 0 ? 18 : 12;
        if (controls.sprint) {
          speed *= 1.5;
        }

        let dx = 0;
        let dz = 0;

        if (controls.forward) {
          dx -= Math.sin(playerRotation);
          dz -= Math.cos(playerRotation);
        }
        if (controls.backward) {
          dx += Math.sin(playerRotation);
          dz += Math.cos(playerRotation);
        }
        if (controls.left) {
          dx -= Math.cos(playerRotation);
          dz += Math.sin(playerRotation);
        }
        if (controls.right) {
          dx += Math.cos(playerRotation);
          dz -= Math.sin(playerRotation);
        }

        // Normalize direction
        if (dx !== 0 || dz !== 0) {
          const len = Math.sqrt(dx*dx + dz*dz);
          px += (dx / len) * speed * elapsedSeconds;
          pz += (dz / len) * speed * elapsedSeconds;
        }

        // Island boundaries (restrict from drowning/falling off into deep sea)
        const mapBound = 195;
        px = Math.max(-mapBound, Math.min(mapBound, px));
        pz = Math.max(-mapBound, Math.min(mapBound, pz));

        // Jump physics placeholder (keep player on flat y=0 terrain with simple jump arcs)
        if (controls.jump && py === 0) {
          py = 4; // pop up
        }
        if (py > 0) {
          py = Math.max(0, py - elapsedSeconds * 10); // simple gravity decay
        }
      }

      // 3. Projectile Propagation and Collision Checks
      const remainingProjectiles: Projectile[] = [];
      projectiles.forEach((proj) => {
        const npx = proj.x + proj.vx * elapsedSeconds;
        const npy = proj.y + proj.vy * elapsedSeconds;
        const npz = proj.z + proj.vz * elapsedSeconds;

        // Check if projectile timed out
        if (Date.now() - proj.createdAt > 3000) {
          return; // despawn
        }

        // Check if hit ground
        if (npy <= 0) {
          return; // despawn
        }

        // Check if hit structures/covers
        let hitStructure = false;
        covers.forEach((c) => {
          const distSq = (c.x - npx)*(c.x - npx) + (c.z - npz)*(c.z - npz);
          if (distSq < 4.0 && Math.abs(c.y - npy) < 3) {
            hitStructure = true;
          }
        });
        if (hitStructure) return; // destroy bullet

        // Check collision against targets
        let hitTarget = false;
        if (proj.ownerId !== 'player') {
          // Check collision with player
          const distSq = (px - npx)*(px - npx) + (pz - npz)*(pz - npz);
          if (distSq < 2.5 && Math.abs(npy - py) < 2) {
            get().registerHit(proj.id, 'player');
            hitTarget = true;
          }
        } else {
          // Player projectile - check collision with bots
          for (let i = 0; i < bots.length; i++) {
            const bot = bots[i];
            if (bot.health <= 0) continue;
            const distSq = (bot.x - npx)*(bot.x - npx) + (bot.z - npz)*(bot.z - npz);
            if (distSq < 2.5 && Math.abs(npy - bot.y) < 2) {
              get().registerHit(proj.id, bot.id);
              hitTarget = true;
              break;
            }
          }
        }

        if (!hitTarget) {
          remainingProjectiles.push({
            ...proj,
            x: npx,
            y: npy,
            z: npz
          });
        }
      });

      // 4. Bot AI Update Tick
      const updatedBots = bots.map((bot) => {
        if (bot.health <= 0) return bot;

        let bx = bot.x;
        let bz = bot.z;
        let by = bot.y;
        let bState = bot.state;
        let bTargetX = bot.targetX;
        let bTargetZ = bot.targetZ;
        let bAngle = bot.angle;
        let bLastShotTime = bot.lastShotTime;

        // Check if bot is outside storm safety zone
        const distFromStormSq = (bx - stormCenter[0])*(bx - stormCenter[0]) + (bz - stormCenter[1])*(bz - stormCenter[1]);
        const isOutsideStorm = distFromStormSq > stormRadius*stormRadius;

        if (isOutsideStorm) {
          // Force flee storm
          bState = 'chasing';
          bTargetX = stormCenter[0] + (Math.random() - 0.5) * (stormRadius * 0.4);
          bTargetZ = stormCenter[1] + (Math.random() - 0.5) * (stormRadius * 0.4);
        }

        // Distance to Player
        const distToPlayer = Math.sqrt((px - bx)*(px - bx) + (pz - bz)*(pz - bz));

        // Simple Detection logic: detect player if within 40 units and in state wandering, or 65 if chasing
        if (get().playerHealth > 0 && !nextGliding && distToPlayer < 45 && !isOutsideStorm) {
          bState = 'shooting';
          bTargetX = px;
          bTargetZ = pz;
        } else if (bState === 'shooting' && distToPlayer > 60) {
          bState = 'chasing';
        }

        // Execute behavior
        if (bState === 'wandering') {
          // Slow wander
          if (!bTargetX || !bTargetZ || Math.abs(bx - bTargetX) < 2) {
            // Pick new random spot in active storm
            const radiusFactor = Math.max(30, stormRadius * 0.7);
            bTargetX = stormCenter[0] + (Math.random() - 0.5) * radiusFactor * 2;
            bTargetZ = stormCenter[1] + (Math.random() - 0.5) * radiusFactor * 2;
          }
          
          // Move towards spot
          const angle = Math.atan2(bTargetX - bx, bTargetZ - bz);
          bAngle = angle;
          bx += Math.sin(angle) * 5 * elapsedSeconds;
          bz += Math.cos(angle) * 5 * elapsedSeconds;
        } else if (bState === 'chasing' || bState === 'shooting') {
          // Chase active target coordinate
          if (bTargetX !== undefined && bTargetZ !== undefined) {
            const angle = Math.atan2(bTargetX - bx, bTargetZ - bz);
            bAngle = angle;
            const chaseSpeed = bState === 'shooting' ? 3 : 9; // slower speed when firing
            
            if (distToPlayer > 5 || isOutsideStorm) {
              bx += Math.sin(angle) * chaseSpeed * elapsedSeconds;
              bz += Math.cos(angle) * chaseSpeed * elapsedSeconds;
            }
          }

          // Shoots player if in range
          if (bState === 'shooting' && get().playerHealth > 0) {
            const now = Date.now();
            if (now - bLastShotTime > 1500) {
              // Spawn projectile towards player
              const speed = 110;
              const angleErr = (Math.random() - 0.5) * 0.15; // inaccuracy
              const bulletAngle = bAngle + angleErr;
              const vx = Math.sin(bulletAngle) * speed;
              const vy = 0;
              const vz = Math.cos(bulletAngle) * speed;

              const botProj: Projectile = {
                id: `proj_bot_${bot.id}_${uuid()}`,
                ownerId: bot.id,
                x: bx,
                y: by + 1.0,
                z: bz,
                vx,
                vy,
                vz,
                damage: 10,
                createdAt: now
              };

              bLastShotTime = now;
              // Push projectile
              remainingProjectiles.push(botProj);
            }
          }
        }

        // Boundary clamping
        const mapBound = 190;
        bx = Math.max(-mapBound, Math.min(mapBound, bx));
        bz = Math.max(-mapBound, Math.min(mapBound, bz));

        return {
          ...bot,
          x: bx,
          z: bz,
          state: bState,
          targetX: bTargetX,
          targetZ: bTargetZ,
          angle: bAngle,
          lastShotTime: bLastShotTime
        };
      });

      // 5. Structures/Covers expiration (60 seconds lifespans)
      const nowTime = Date.now();
      const unexpiredCovers = covers.filter(c => nowTime - c.createdAt < 60000);

      // 6. Storm Loop & Shrinking Mechanics
      let nextStormRadius = stormRadius;
      let nextStormCenter = [...stormCenter] as [number, number];
      let nextStormTimer = stormTimer - elapsedSeconds;
      let nextStormState = stormState;
      let nextStormPhase = stormPhase;
      let nextStormNextRadius = stormNextRadius;
      let nextStormNextCenter = [...stormNextCenter] as [number, number];

      const currentPhaseRules = STORM_PHASES[nextStormPhase - 1] || STORM_PHASES[STORM_PHASES.length - 1];

      if (nextStormTimer <= 0) {
        if (nextStormState === 'waiting') {
          // Transition to shrinking
          nextStormState = 'shrinking';
          nextStormTimer = currentPhaseRules.shrinkDuration;
        } else {
          // Shrinking is completed! Pick next phase
          nextStormState = 'waiting';
          
          if (nextStormPhase < STORM_PHASES.length) {
            const completedPhase = nextStormPhase;
            nextStormPhase += 1;
            const nextRules = STORM_PHASES[nextStormPhase - 1];
            nextStormTimer = nextRules.duration;
            nextStormRadius = currentPhaseRules.radius; // snap to end of previous
            nextStormNextRadius = nextRules.radius;
            // Generate nested safe spot
            const rMax = Math.max(5, nextStormRadius - nextStormNextRadius);
            const theta = Math.random() * Math.PI * 2;
            const dist = Math.random() * rMax * 0.7;
            nextStormNextCenter = [
              nextStormCenter[0] + Math.cos(theta) * dist,
              nextStormCenter[1] + Math.sin(theta) * dist
            ];

            if (get().playerHealth > 0) {
              const survivalEvent = `Survived Storm Phase ${completedPhase}`;
              set({
                matchEvents: [...get().matchEvents, survivalEvent]
              });
            }
          } else {
            // Final phase keeps slowly shrinking to 0
            nextStormTimer = 30;
            nextStormNextRadius = Math.max(1, nextStormNextRadius - 5);
          }
        }
      }

      // Linear interpolation during shrink state
      if (nextStormState === 'shrinking') {
        const totalDuration = currentPhaseRules.shrinkDuration;
        const shrinkAmount = (currentPhaseRules.radius - currentPhaseRules.radius * 0.5) * (elapsedSeconds / totalDuration); // relative shrink rate
        
        // Progressively morph radius and center toward next values
        const t = elapsedSeconds / nextStormTimer; // fraction of remaining time
        nextStormRadius = nextStormRadius + (nextStormNextRadius - nextStormRadius) * Math.min(1.0, t);
        nextStormCenter[0] = nextStormCenter[0] + (nextStormNextCenter[0] - nextStormCenter[0]) * Math.min(1.0, t);
        nextStormCenter[1] = nextStormCenter[1] + (nextStormNextCenter[1] - nextStormCenter[1]) * Math.min(1.0, t);
      }

      // 7. Damage players/bots caught in storm zone (once per second)
      let nextPlayerHealth = get().playerHealth;
      let nextPlayerShield = get().playerShield;
      let nextStormLastDamageTime = stormLastDamageTime;
      const damageTickDelay = 1000; // ms

      if (nowTime - stormLastDamageTime > damageTickDelay) {
        nextStormLastDamageTime = nowTime;
        
        // Calculate storm damage for this phase
        const stormDmg = currentPhaseRules.damage;

        // Player check
        const distSq = (px - nextStormCenter[0])*(px - nextStormCenter[0]) + (pz - nextStormCenter[1])*(pz - nextStormCenter[1]);
        if (distSq > nextStormRadius*nextStormRadius && get().playerHealth > 0 && !nextGliding) {
          // Storm pierces shields directly!
          nextPlayerHealth = Math.max(0, nextPlayerHealth - stormDmg);
          
          if (nextPlayerHealth <= 0) {
            // Player eliminated by storm
            const feed = [...get().eliminationFeed];
            feed.push({
              id: uuid(),
              killer: 'The Storm',
              victim: get().profile.displayName,
              isPlayerVictim: true,
              timestamp: Date.now()
            });

            const stormDeathEvent = `Lost to the Storm`;
            set({
              deathCamActive: true,
              deathCamKillerId: 'storm',
              deathCamKillerName: 'The Storm',
              deathCamTimer: 5.0,
              deathPosition: [...get().playerPosition],
              victoryDefeatStatus: 'defeat',
              eliminationFeed: feed,
              matchRemainingPlayers: updatedBots.filter(b => b.health > 0).length + 1,
              matchEvents: [...get().matchEvents, stormDeathEvent]
            });

            // Save match history
            const stats = {
              mode: 'Solo Match',
              placement: updatedBots.filter(b => b.health > 0).length + 1,
              eliminations: get().matchEliminations,
              damageDealt: get().matchDamageDealt,
              damageTaken: get().matchDamageTaken + stormDmg,
              timeSurvived: Math.floor((Date.now() - get().matchStartTime) / 1000),
              won: false
            };
            SupabaseMockService.saveMatch(stats);
          }
        }

        // Bots checks
        for (let i = 0; i < updatedBots.length; i++) {
          const bot = updatedBots[i];
          if (bot.health <= 0) continue;

          const bDistSq = (bot.x - nextStormCenter[0])*(bot.x - nextStormCenter[0]) + (bot.z - nextStormCenter[1])*(bot.z - nextStormCenter[1]);
          if (bDistSq > nextStormRadius*nextStormRadius) {
            const bNextHealth = Math.max(0, bot.health - stormDmg);
            if (bNextHealth <= 0) {
              updatedBots[i] = { ...bot, health: 0, state: 'dead' };
              
              // Push storm elimination to feed
              const feed = [...get().eliminationFeed];
              feed.push({
                id: uuid(),
                killer: 'The Storm',
                victim: bot.name,
                isPlayerVictim: false,
                timestamp: Date.now()
              });

              set({
                eliminationFeed: feed,
                matchRemainingPlayers: updatedBots.filter(b => b.health > 0).length + 1
              });
            } else {
              updatedBots[i] = { ...bot, health: bNextHealth };
            }
          }
        }
      }

      set({
        playerPosition: [px, py, pz],
        playerRotation: nextRotation,
        playerGliding: nextGliding,
        playerHealth: nextPlayerHealth,
        playerShield: nextPlayerShield,
        projectiles: remainingProjectiles,
        bots: updatedBots,
        covers: unexpiredCovers,
        stormRadius: nextStormRadius,
        stormCenter: nextStormCenter,
        stormTimer: nextStormTimer,
        stormState: nextStormState,
        stormPhase: nextStormPhase,
        stormNextRadius: nextStormNextRadius,
        stormNextCenter: nextStormNextCenter,
        stormLastDamageTime: nextStormLastDamageTime,
        playerSpeedBoostTimer: nextSpeedBoostTimer,
        playerDamageReductionTimer: nextDamageReductionTimer,
        playerMaterialEnergy: nextMaterialEnergy,
        hitMarkers: nextHitMarkers
      });
    }
  };
});

function defaultProfile_placeholder(): UserProfile {
  return {
    id: 'player_id_1',
    username: 'SkyRider_01',
    displayName: 'SkyRider',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
    level: 1,
    xp: 0
  };
}
