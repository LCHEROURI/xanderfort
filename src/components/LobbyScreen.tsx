import React, { useEffect } from 'react';
import { useGameStore } from '../state/useGameStore';
import { Trophy, Sparkles, Settings, User, Play, Lock, Eye } from 'lucide-react';
import DailyMissionsPanel from './DailyMissionsPanel';

export default function LobbyScreen() {
  const { profile, loadUserData, startMatchmaking, setScreen } = useGameStore();

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  const xpProgress = (profile.xp / (profile.level * 1000)) * 100;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col justify-between relative overflow-hidden select-none font-sans">
      {/* Background Graphic Elements - Editorial Wireframe Circles */}
      <div className="absolute top-0 right-0 w-2/3 h-full opacity-10 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] border border-[#F5F5F5] rounded-full"></div>
        <div className="absolute top-[10%] right-[10%] w-[600px] h-[600px] border border-[#F5F5F5] rounded-full"></div>
      </div>

      {/* Header */}
      <header className="z-10 px-12 py-8 flex justify-between items-center border-b border-white border-opacity-10 backdrop-blur-md bg-black/20">
        <div className="flex items-baseline gap-12">
          <div className="text-xs tracking-[0.3em] uppercase font-bold opacity-40 font-mono">Version 0.4.2-Alpha</div>
          <div className="flex gap-8">
            <button 
              id="btn-lobby"
              className="text-xs tracking-widest uppercase border-b border-white pb-1 font-bold text-white cursor-pointer font-sans"
            >
              Lobby
            </button>
            <button 
              id="btn-cosmetics"
              onClick={() => setScreen('cosmetics')}
              className="text-xs tracking-widest uppercase opacity-40 hover:opacity-100 transition-opacity pb-1 cursor-pointer font-sans"
            >
              Cosmetics
            </button>
            <button 
              id="btn-leaderboards"
              onClick={() => setScreen('leaderboard')}
              className="text-xs tracking-widest uppercase opacity-40 hover:opacity-100 transition-opacity pb-1 cursor-pointer font-sans"
            >
              Leaderboard
            </button>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-widest opacity-40 font-mono">Ranked Elite</div>
            <div className="text-sm font-bold uppercase tracking-tight">{profile.displayName}</div>
          </div>
          <div className="w-12 h-12 bg-white flex items-center justify-center text-black font-black text-xl italic font-serif">
            {profile.level}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="z-10 flex-1 max-w-7xl w-full mx-auto px-12 py-12 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        
        {/* Left Column: Operator Profile & Daily Protocols */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          {/* Operator Profile Card */}
          <div className="border border-white border-opacity-10 bg-white/[0.02] p-8 flex flex-col justify-between relative min-h-[380px]">
            <div>
              <h2 className="text-xs italic font-serif tracking-widest text-white/60 mb-6 uppercase">OPERATOR FILE</h2>
              <div className="flex items-center gap-6 mb-8">
                <img 
                  src={profile.avatarUrl} 
                  alt={profile.displayName} 
                  className="w-20 h-20 rounded-none border border-white/20 object-cover filter grayscale hover:grayscale-0 transition duration-300"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/40 font-mono">Identity</div>
                  <div className="text-xl font-bold uppercase tracking-tight text-white mt-1">{profile.displayName}</div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-white text-black font-bold uppercase tracking-widest">
                      LVL {profile.level}
                    </span>
                    <span className="text-[9px] uppercase tracking-widest text-white/50 ml-1 font-mono">Fighter Rank</span>
                  </div>
                </div>
              </div>

              {/* XP Progress Bar */}
              <div className="space-y-3">
                <div className="flex justify-between text-[10px] font-mono tracking-widest text-white/40">
                  <span>XP PROGRESS</span>
                  <span>{profile.xp} / {profile.level * 1000}</span>
                </div>
                <div className="w-full bg-white/5 h-2 overflow-hidden border border-white/10 p-[1px]">
                  <div 
                    className="bg-white h-full transition-all duration-500 ease-out"
                    style={{ width: `${xpProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 space-y-4">
              <div className="flex justify-between text-[10px] uppercase tracking-widest text-white/40 font-mono">
                <span>Platform</span>
                <span className="text-white">React Web Sandbox</span>
              </div>
              <div className="flex justify-between text-[10px] uppercase tracking-widest text-white/40 font-mono">
                <span>Default Glider</span>
                <span className="text-white flex items-center gap-1">
                  Stealth Parachute
                </span>
              </div>
            </div>
          </div>

          {/* Daily Missions Panel */}
          <DailyMissionsPanel />
        </div>

        {/* Right Column: Title and Select Mode */}
        <div className="lg:col-span-8 flex flex-col justify-end gap-10">
          <div>
            <h2 className="text-sm italic font-serif tracking-widest text-white/60 mb-2">The Next Evolution of</h2>
            <h1 className="text-[80px] xl:text-[100px] leading-[0.85] font-black uppercase italic tracking-tighter font-sans">
              SKYDROP<br/>
              <span className="text-outline-white opacity-90">ARENA</span>
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Solo Card - Active */}
            <div className="relative group cursor-pointer border-l-4 border-white bg-white/[0.03] p-6 flex flex-col justify-between h-44 transition-all hover:bg-white/[0.06]">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/50 mb-1 font-mono">Available Now</div>
                  <h3 className="text-xl font-black italic uppercase font-serif text-white">Solo Incursion</h3>
                </div>
                <div className="text-3xl font-serif italic opacity-20 group-hover:opacity-100 transition-opacity font-bold">01</div>
              </div>
              <p className="text-[11px] text-white/60 uppercase tracking-tighter leading-normal">
                24 Players • Last Stand Protocol • Smart AI
              </p>
            </div>

            {/* Duo Card - Locked */}
            <div className="relative opacity-30 border-l border-white/20 bg-transparent p-6 flex flex-col justify-between h-44">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/50 mb-1 font-mono font-bold">Coming Soon</div>
                  <h3 className="text-xl font-black italic uppercase font-serif text-white">Tactical Duos</h3>
                </div>
                <Lock className="w-4 h-4 text-white opacity-55" />
              </div>
              <p className="text-[11px] text-white/40 uppercase tracking-tighter leading-normal">
                12 Squads • Synergized Combat • Linked Drop
              </p>
            </div>

            {/* Squad Card - Locked */}
            <div className="relative opacity-30 border-l border-white/20 bg-transparent p-6 flex flex-col justify-between h-44">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-[9px] uppercase tracking-widest text-white/50 mb-1 font-mono font-bold">Locked</div>
                  <h3 className="text-xl font-black italic uppercase font-serif text-white">Full Squads</h3>
                </div>
                <Lock className="w-4 h-4 text-white opacity-55" />
              </div>
              <p className="text-[11px] text-white/40 uppercase tracking-tighter leading-normal">
                6 Groups • Global Domination • Air Cabin
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6 mt-4">
            <button
              id="btn-start-match"
              onClick={startMatchmaking}
              className="w-full sm:w-auto bg-white text-black px-12 py-5 text-lg font-black uppercase italic tracking-widest hover:bg-opacity-90 transition-all cursor-pointer shadow-2xl flex items-center justify-center gap-3 rounded-none font-serif"
            >
              <Play className="w-5 h-5 fill-current" />
              Start Solo Match
            </button>
            <div className="text-[10px] text-white/40 max-w-sm leading-normal font-mono uppercase tracking-wider text-center sm:text-left">
              * Launches instantaneous match search inside the sandbox server, populating the drop ship with local AI combatants.
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="z-10 px-12 py-6 border-t border-white border-opacity-10 flex justify-between items-center bg-black/40">
        <div className="flex gap-8 text-[10px] uppercase tracking-[0.2em] opacity-40 font-mono">
          <span className="hover:opacity-100 cursor-pointer">System Settings</span>
          <span className="hover:opacity-100 cursor-pointer">Legal & Privacy</span>
          <span className="hover:opacity-100 cursor-pointer">Credits</span>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
          <div className="text-[10px] uppercase tracking-[0.2em] opacity-40 font-mono">Datacenter: US-East [Stable]</div>
        </div>
      </footer>
    </div>
  );
}

