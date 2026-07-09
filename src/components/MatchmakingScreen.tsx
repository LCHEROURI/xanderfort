import React, { useEffect } from 'react';
import { useGameStore } from '../state/useGameStore';
import { ShieldAlert, Loader } from 'lucide-react';

export default function MatchmakingScreen() {
  const { matchmakingProgress, cancelMatchmaking, setScreen } = useGameStore();

  const handleCancel = () => {
    cancelMatchmaking();
    setScreen('lobby');
  };

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col justify-center items-center relative overflow-hidden select-none font-sans">
      {/* Background Graphic Elements - Editorial Wireframe Circles */}
      <div className="absolute top-0 right-0 w-2/3 h-full opacity-10 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] border border-[#F5F5F5] rounded-full"></div>
        <div className="absolute top-[10%] right-[10%] w-[600px] h-[600px] border border-[#F5F5F5] rounded-full"></div>
      </div>

      <div className="z-10 max-w-md w-full border border-white border-opacity-10 bg-white/[0.02] p-10 text-center relative rounded-none">
        {/* Minimal Progress Indicator */}
        <div className="relative w-28 h-28 mx-auto mb-10 flex items-center justify-center">
          <div className="absolute inset-0 border border-white/10 rounded-full" />
          <div className="absolute inset-0 border-2 border-white border-t-transparent rounded-full animate-spin" />
          <div className="font-serif italic text-2xl font-black text-white">
            {Math.round((matchmakingProgress / 24) * 100)}%
          </div>
        </div>

        <h2 className="text-sm italic font-serif tracking-widest text-white/60 mb-2 uppercase">
          Match Registration
        </h2>
        <h1 className="text-3xl font-black tracking-tighter text-white mb-2 uppercase font-sans">
          SEARCHING SECTOR
        </h1>
        <p className="text-[10px] text-white/40 mb-8 font-mono tracking-widest uppercase">
          connecting to sandbox registry...
        </p>

        {/* Counter UI */}
        <div className="border border-white/10 bg-white/[0.02] p-6 rounded-none mb-8">
          <div className="text-white/40 text-[9px] tracking-widest font-mono uppercase mb-2">PLAYERS ENROLLED</div>
          <div className="text-4xl font-black font-serif tracking-tight text-white flex items-center justify-center gap-3">
            <span className="text-white">{matchmakingProgress}</span>
            <span className="text-white/20 text-2xl">/</span>
            <span className="text-white/40 text-2xl font-sans">24</span>
          </div>
          <div className="mt-4 flex gap-1.5 justify-center">
            {Array.from({ length: 24 }).map((_, i) => (
              <div 
                key={i} 
                className={`h-2 w-2 rounded-none transition-all duration-300 ${
                  i < matchmakingProgress 
                    ? 'bg-white' 
                    : 'bg-white/10 border border-white/5'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Cancel option */}
        <button
          id="btn-cancel-matchmaking"
          onClick={handleCancel}
          className="w-full py-4 border border-white/20 text-white hover:bg-white hover:text-black transition-all text-xs tracking-widest uppercase font-serif font-bold cursor-pointer"
        >
          Cancel Search
        </button>
      </div>

      <div className="absolute bottom-6 text-[10px] text-white/30 font-mono tracking-[0.2em] uppercase">
        SECURE PROTOCOL CLOUD-LOCAL SANDBOX
      </div>
    </div>
  );
}

