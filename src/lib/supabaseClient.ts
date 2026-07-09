import { UserProfile, MatchHistoryEntry, LeaderboardStat, CosmeticItem, PlayerMission } from '../types/game';

// Standard local storage keys for persistence
const PROFILE_KEY = 'skydrop_profile';
const MATCHES_KEY = 'skydrop_matches';
const COSMETICS_KEY = 'skydrop_cosmetics';

// Initial default profile
const defaultProfile: UserProfile = {
  id: 'player_id_1',
  username: 'SkyRider_01',
  displayName: 'SkyRider',
  avatarUrl: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&w=300&h=300&q=80',
  level: 1,
  xp: 0
};

// Initial cosmetics
const defaultCosmetics: CosmeticItem[] = [
  { id: 'outfit_classic', name: 'Vanguard Suit', type: 'outfit', rarity: 'common', price: 0, unlocked: true, equipped: true },
  { id: 'outfit_apex', name: 'Apex Predator', type: 'outfit', rarity: 'legendary', price: 1200, unlocked: false, equipped: false },
  { id: 'outfit_neon', name: 'Neon Glitcher', type: 'outfit', rarity: 'epic', price: 800, unlocked: false, equipped: false },
  { id: 'outfit_hazard', name: 'Hazard Specialist', type: 'outfit', rarity: 'rare', price: 400, unlocked: false, equipped: false },
  
  { id: 'glider_standard', name: 'Stealth Parachute', type: 'glider', rarity: 'common', price: 0, unlocked: true, equipped: true },
  { id: 'glider_laser', name: 'Laser Wing', type: 'glider', rarity: 'epic', price: 600, unlocked: false, equipped: false },
  { id: 'glider_phoenix', name: 'Phoenix Descent', type: 'glider', rarity: 'legendary', price: 1000, unlocked: false, equipped: false },
  
  { id: 'wrap_digital', name: 'Digital Camo', type: 'wrap', rarity: 'uncommon', price: 150, unlocked: false, equipped: false },
  { id: 'wrap_magma', name: 'Molten Core', type: 'wrap', rarity: 'epic', price: 500, unlocked: false, equipped: false },
  
  { id: 'emote_victory', name: 'Infinite Flex', type: 'emote', rarity: 'rare', price: 300, unlocked: false, equipped: false }
];

// Initial mock leaderboards
const initialLeaderboard: LeaderboardStat[] = [
  { displayName: 'NeoNinja', totalMatches: 42, totalWins: 12, totalEliminations: 168, averagePlacement: 4.2, totalDamage: 24200 },
  { displayName: 'SniperWolf', totalMatches: 35, totalWins: 8, totalEliminations: 105, averagePlacement: 6.8, totalDamage: 18900 },
  { displayName: 'StormChaser', totalMatches: 50, totalWins: 7, totalEliminations: 98, averagePlacement: 8.1, totalDamage: 15600 },
  { displayName: 'BushCamper', totalMatches: 20, totalWins: 1, totalEliminations: 12, averagePlacement: 12.4, totalDamage: 3400 },
  { displayName: 'LootGoblin', totalMatches: 28, totalWins: 3, totalEliminations: 44, averagePlacement: 9.3, totalDamage: 7200 }
];

export class SupabaseMockService {
  // --- Mission Generation ---
  static generateDailyMissions(): PlayerMission[] {
    const pool = [
      { id: 'm1', description: 'Eliminate 5 bots in matches', type: 'eliminate', target: 5, rewardXp: 800 },
      { id: 'm2', description: 'Survive for a total of 5 minutes (300s)', type: 'survive', target: 300, rewardXp: 1000 },
      { id: 'm3', description: 'Deal 1,500 damage to bots', type: 'damage', target: 1500, rewardXp: 600 },
      { id: 'm4', description: 'Search 4 chests in the arena', type: 'open_chests', target: 4, rewardXp: 500 },
      { id: 'm5', description: 'Deploy 5 defensive covers (wall/ramp)', type: 'place_covers', target: 5, rewardXp: 400 }
    ] as const;

    // Shuffle and pick 3
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, 3).map(m => ({
      ...m,
      progress: 0,
      completed: false
    }));
  }

  // --- Profile Management ---
  static getProfile(): UserProfile {
    const saved = localStorage.getItem(PROFILE_KEY);
    let profile: UserProfile;
    if (saved) {
      try { 
        profile = JSON.parse(saved); 
      } catch { 
        profile = defaultProfile; 
      }
    } else {
      profile = defaultProfile;
    }

    // Migrate old avatars (man or fennec foxes) to the new boy avatar
    if (
      profile.avatarUrl === 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80' ||
      profile.avatarUrl === 'https://images.unsplash.com/photo-1519098901909-b1553a1190af?auto=format&fit=crop&w=300&h=300&q=80'
    ) {
      profile.avatarUrl = defaultProfile.avatarUrl;
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }

    // Ensure missions exist
    if (!profile.missions || profile.missions.length === 0) {
      profile.missions = this.generateDailyMissions();
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    }

    return profile;
  }

  static updateProfile(profile: Partial<UserProfile>): UserProfile {
    const current = this.getProfile();
    const updated = { ...current, ...profile };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    return updated;
  }

  static rotateDailyMissions(): UserProfile {
    const profile = this.getProfile();
    profile.missions = this.generateDailyMissions();
    this.updateProfile(profile);
    return profile;
  }

  static updatePlayerProgress(actions: { type: string; amount: number }[]): UserProfile {
    const profile = this.getProfile();
    if (!profile.missions) {
      profile.missions = this.generateDailyMissions();
    }

    let xpEarnedTotal = 0;
    const updatedMissions = profile.missions.map(mission => {
      if (mission.completed) return mission;

      const matchingAction = actions.find(a => a.type === mission.type);
      if (matchingAction) {
        const nextProgress = Math.min(mission.target, mission.progress + matchingAction.amount);
        const justCompleted = nextProgress >= mission.target && !mission.completed;
        
        let completed = mission.completed;
        let xpReward = 0;
        if (justCompleted) {
          completed = true;
          xpReward = mission.rewardXp;
          xpEarnedTotal += xpReward;
        }

        return {
          ...mission,
          progress: nextProgress,
          completed
        };
      }
      return mission;
    });

    profile.missions = updatedMissions;

    if (xpEarnedTotal > 0) {
      let newXp = profile.xp + xpEarnedTotal;
      let newLevel = profile.level;
      while (true) {
        const xpNeeded = newLevel * 1000;
        if (newXp < xpNeeded) break;
        newXp -= xpNeeded;
        newLevel += 1;
      }
      profile.level = newLevel;
      profile.xp = newXp;
    }

    this.updateProfile(profile);
    return profile;
  }

  // --- Match History ---
  static getMatchHistory(): MatchHistoryEntry[] {
    const saved = localStorage.getItem(MATCHES_KEY);
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    return [];
  }

  static saveMatch(entry: Omit<MatchHistoryEntry, 'id' | 'createdAt'>): MatchHistoryEntry {
    const history = this.getMatchHistory();
    const newEntry: MatchHistoryEntry = {
      ...entry,
      id: 'match_' + Date.now(),
      createdAt: new Date().toISOString()
    };
    history.unshift(newEntry);
    localStorage.setItem(MATCHES_KEY, JSON.stringify(history));

    // Update player progress on missions from match stats
    this.updatePlayerProgress([
      { type: 'eliminate', amount: entry.eliminations },
      { type: 'survive', amount: entry.timeSurvived },
      { type: 'damage', amount: entry.damageDealt }
    ]);

    // Update player profile level and xp
    const profile = this.getProfile();
    const xpGained = (25 - entry.placement) * 100 + entry.eliminations * 150 + (entry.won ? 1000 : 0);
    let newXp = profile.xp + xpGained;
    let newLevel = profile.level;
    const xpNeeded = newLevel * 1000;
    if (newXp >= xpNeeded) {
      newXp -= xpNeeded;
      newLevel += 1;
    }
    this.updateProfile({ level: newLevel, xp: newXp });

    return newEntry;
  }

  // --- Cosmetics Store ---
  static getCosmetics(): CosmeticItem[] {
    const saved = localStorage.getItem(COSMETICS_KEY);
    if (saved) {
      try { return JSON.parse(saved); } catch { /* ignore */ }
    }
    localStorage.setItem(COSMETICS_KEY, JSON.stringify(defaultCosmetics));
    return defaultCosmetics;
  }

  static buyCosmetic(id: string): { success: boolean; error?: string; cosmetics?: CosmeticItem[] } {
    const cosmetics = this.getCosmetics();
    const item = cosmetics.find(c => c.id === id);
    if (!item) return { success: false, error: 'Cosmetic item not found' };
    if (item.unlocked) return { success: false, error: 'Item already unlocked' };

    // Fake currency check: level-based or simple allowance
    // For simplicity, unlocking is always successful
    item.unlocked = true;
    localStorage.setItem(COSMETICS_KEY, JSON.stringify(cosmetics));
    return { success: true, cosmetics };
  }

  static equipCosmetic(id: string): CosmeticItem[] {
    const cosmetics = this.getCosmetics();
    const targetItem = cosmetics.find(c => c.id === id);
    if (!targetItem || !targetItem.unlocked) return cosmetics;

    // Unequip items of same type
    cosmetics.forEach(c => {
      if (c.type === targetItem.type) {
        c.equipped = (c.id === id);
      }
    });

    localStorage.setItem(COSMETICS_KEY, JSON.stringify(cosmetics));
    return cosmetics;
  }

  // --- Leaderboards ---
  static getLeaderboards(): LeaderboardStat[] {
    const playerHistory = this.getMatchHistory();
    const currentProfile = this.getProfile();

    const stats: LeaderboardStat[] = [...initialLeaderboard];

    if (playerHistory.length > 0) {
      const totalMatches = playerHistory.length;
      const totalWins = playerHistory.filter(m => m.won).length;
      const totalEliminations = playerHistory.reduce((sum, m) => sum + m.eliminations, 0);
      const totalDamage = playerHistory.reduce((sum, m) => sum + m.damageDealt, 0);
      const averagePlacement = parseFloat((playerHistory.reduce((sum, m) => sum + m.placement, 0) / totalMatches).toFixed(1));

      stats.push({
        displayName: currentProfile.displayName + ' (You)',
        totalMatches,
        totalWins,
        totalEliminations,
        averagePlacement,
        totalDamage
      });
    } else {
      stats.push({
        displayName: currentProfile.displayName + ' (You)',
        totalMatches: 0,
        totalWins: 0,
        totalEliminations: 0,
        averagePlacement: 0,
        totalDamage: 0
      });
    }

    // Sort by wins desc, then elims desc
    return stats.sort((a, b) => {
      if (b.totalWins !== a.totalWins) return b.totalWins - a.totalWins;
      return b.totalEliminations - a.totalEliminations;
    });
  }
}
export const supabase = {
  auth: {
    getUser: () => ({ data: { user: { id: 'player_id_1', email: 'cherouri@gmail.com' } } })
  }
};
