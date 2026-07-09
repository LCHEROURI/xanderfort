import React from 'react';
import { useGameStore } from '../state/useGameStore';
import { ShieldAlert, RefreshCw } from 'lucide-react';
import AnimatedXPBar from './AnimatedXPBar';

export default function DefeatScreen() {
  const {
    matchRemainingPlayers,
    matchEliminations,
    matchDamageDealt,
    matchDamageTaken,
    matchTimeSurvived,
    matchEvents,
    setScreen
  } = useGameStore();

  const mins = Math.floor(matchTimeSurvived / 60);
  const secs = matchTimeSurvived % 60;

  // Placement calculated from remaining entities at time of death
  const finalPlacement = Math.max(2, matchRemainingPlayers);

  // XP calculation
  const placementXp = Math.max(0, (25 - finalPlacement) * 100);
  const elimsXp = matchEliminations * 150;
  const totalXpGained = placementXp + elimsXp;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col justify-center items-center relative overflow-hidden select-none font-sans">
      {/* Background Graphic Elements - Editorial Wireframe Circles */}
      <div className="absolute top-0 right-0 w-2/3 h-full opacity-10 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] border border-[#F5F5F5] rounded-full"></div>
        <div className="absolute top-[10%] right-[10%] w-[600px] h-[600px] border border-[#F5F5F5] rounded-full"></div>
      </div>

      <div className="z-10 max-w-xl w-full border border-white border-opacity-10 bg-white/[0.02] p-12 text-center relative rounded-none">
        
        {/* Minimal Shield Alert Badge */}
        <div className="w-16 h-16 mx-auto mb-8 bg-white/5 border border-white/10 flex items-center justify-center text-white/80">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h2 className="text-sm italic font-serif tracking-widest text-white/60 mb-2 uppercase">
          Encounter Concluded
        </h2>
        <h1 className="text-4xl font-black tracking-tighter text-white leading-none uppercase font-sans">
          ELIMINATED
        </h1>
        <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase mt-3 mb-10">
          PLACED OUTSIDE SURVIVOR SAFE ZONE
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="border border-white/10 bg-white/[0.01] p-5 rounded-none text-center">
            <div className="text-white/40 text-[9px] font-mono tracking-wider mb-2 uppercase">FINAL PLACEMENT</div>
            <div className="text-4xl font-black font-serif italic text-white">#{finalPlacement}</div>
          </div>

          <div className="border border-white/10 bg-white/[0.01] p-5 rounded-none text-center">
            <div className="text-white/40 text-[9px] font-mono tracking-wider mb-2 uppercase">ELIMINATIONS</div>
            <div className="text-4xl font-black font-serif italic text-white">{matchEliminations}</div>
          </div>

          <div className="border border-white/10 bg-white/[0.01] p-5 rounded-none text-center">
            <div className="text-white/40 text-[9px] font-mono tracking-wider mb-2 uppercase">DAMAGE DEALT</div>
            <div className="text-3xl font-black font-mono text-white/80">{matchDamageDealt}</div>
          </div>

          <div className="border border-white/10 bg-white/[0.01] p-5 rounded-none text-center">
            <div className="text-white/40 text-[9px] font-mono tracking-wider mb-2 uppercase">TIME SURVIVED</div>
            <div className="text-3xl font-black font-mono text-white/80">{mins}:{secs < 10 ? '0' : ''}{secs}</div>
          </div>
        </div>

        {/* Animated XP Progress Bar Component */}
        <AnimatedXPBar 
          totalXpGained={totalXpGained}
          placementXp={placementXp}
          elimsXp={elimsXp}
        />

        {/* Match Summary Log */}
        <div className="border border-white/10 bg-black/40 p-5 rounded-none text-left mb-6 max-h-40 overflow-y-auto select-text">
          <div className="text-white/40 text-[9px] font-mono tracking-wider mb-2.5 uppercase border-b border-white/10 pb-1.5 flex justify-between items-center">
            <span>MATCH HISTORIC PROTOCOL</span>
            <span className="text-[8px] opacity-75">{matchEvents?.length || 0} EVENTS</span>
          </div>
          {matchEvents && matchEvents.length > 0 ? (
            <div className="space-y-1.5">
              {matchEvents.map((event, index) => (
                <div key={index} className="flex items-start gap-2 text-[11px] text-white/80 font-mono leading-tight">
                  <span className="text-white/30 select-none">[{String(index + 1).padStart(2, '0')}]</span>
                  <span className="flex-1">{event}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-[11px] text-white/30 italic font-mono">No telemetry recorded during this session.</p>
          )}
        </div>

        {/* Return Button */}
        <button
          id="btn-defeat-return"
          onClick={() => setScreen('lobby')}
          className="w-full bg-white text-black hover:bg-opacity-90 font-serif font-black py-4 px-8 rounded-none transition flex items-center justify-center gap-3 cursor-pointer tracking-widest uppercase text-xs"
        >
          <RefreshCw className="w-4 h-4 text-black" />
          Return to Lobby
        </button>

      </div>
    </div>
  );
}

