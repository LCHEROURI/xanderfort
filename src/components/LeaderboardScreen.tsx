import React, { useEffect } from 'react';
import { useGameStore } from '../state/useGameStore';
import { ArrowLeft, Trophy, Medal } from 'lucide-react';

export default function LeaderboardScreen() {
  const { leaderboards, loadUserData, setScreen } = useGameStore();

  useEffect(() => {
    loadUserData();
  }, [loadUserData]);

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col justify-between relative overflow-hidden select-none font-sans">
      {/* Background Graphic Elements - Editorial Wireframe Circles */}
      <div className="absolute top-0 right-0 w-2/3 h-full opacity-10 pointer-events-none z-0">
        <div className="absolute top-[-10%] right-[-10%] w-[800px] h-[800px] border border-[#F5F5F5] rounded-full"></div>
        <div className="absolute top-[10%] right-[10%] w-[600px] h-[600px] border border-[#F5F5F5] rounded-full"></div>
      </div>

      {/* Header */}
      <header className="z-10 px-12 py-8 flex justify-between items-center border-b border-white border-opacity-10 backdrop-blur-md bg-black/20">
        <button 
          id="btn-back-from-leaderboard"
          onClick={() => setScreen('lobby')}
          className="flex items-center gap-2 px-5 py-2.5 border border-white/20 hover:bg-white hover:text-black transition text-xs tracking-widest uppercase font-serif font-bold cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Lobby
        </button>

        <div className="text-right">
          <h1 className="text-xl font-black italic uppercase font-serif tracking-tighter text-white">ARENA RATING</h1>
          <p className="text-[10px] font-mono tracking-widest text-white/40">SEASON 1 STANDINGS</p>
        </div>
      </header>

      {/* Main Container */}
      <main className="z-10 flex-1 max-w-7xl w-full mx-auto px-12 py-12">
        <div className="flex items-start gap-5 mb-10">
          <div className="w-14 h-14 bg-white/5 border border-white/10 flex items-center justify-center text-white">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm italic font-serif tracking-widest text-white/60 mb-1 uppercase">PILOT PERFORMANCE</h2>
            <h1 className="text-3xl font-black uppercase tracking-tight text-white leading-tight">GLOBAL LEADERBOARD</h1>
            <p className="text-xs text-white/50">Rankings updated automatically from match results stored in the sandbox registry.</p>
          </div>
        </div>

        {/* Leaderboard Table Grid */}
        <div className="border border-white/10 bg-white/[0.02] rounded-none overflow-hidden">
          <div className="grid grid-cols-12 gap-2 px-6 py-4 bg-white/[0.04] border-b border-white/10 text-[10px] font-mono tracking-[0.2em] text-white/50 uppercase font-bold">
            <div className="col-span-1">RANK</div>
            <div className="col-span-4">PILOT FIGHTER</div>
            <div className="col-span-2 text-center">MATCHES</div>
            <div className="col-span-1 text-center">WINS</div>
            <div className="col-span-2 text-center">ELIMINATIONS</div>
            <div className="col-span-2 text-center">AVG PLACE</div>
          </div>

          <div className="divide-y divide-white/10">
            {leaderboards.map((stat, idx) => {
              const isPlayer = stat.displayName.includes('(You)');
              const rank = idx + 1;

              return (
                <div 
                  key={idx}
                  className={`grid grid-cols-12 gap-2 px-6 py-4 items-center text-sm transition ${
                    isPlayer 
                      ? 'bg-white/10 hover:bg-white/15' 
                      : 'hover:bg-white/[0.03]'
                  }`}
                >
                  {/* Rank Position */}
                  <div className="col-span-1 flex items-center font-serif italic font-bold text-lg">
                    {rank === 1 ? (
                      <span className="text-white">01</span>
                    ) : rank === 2 ? (
                      <span className="text-white/70">02</span>
                    ) : rank === 3 ? (
                      <span className="text-white/50">03</span>
                    ) : (
                      <span className="text-white/30 font-sans text-xs">#{rank}</span>
                    )}
                  </div>

                  {/* Display Name */}
                  <div className="col-span-4 flex items-center gap-3">
                    <span className={`font-bold uppercase tracking-tight ${isPlayer ? 'text-white underline underline-offset-4' : 'text-white/80'}`}>
                      {stat.displayName}
                    </span>
                    {rank === 1 && (
                      <span className="text-[8px] bg-white text-black px-1.5 py-0.5 rounded-none font-mono font-bold uppercase tracking-widest">
                        CHAMPION
                      </span>
                    )}
                  </div>

                  {/* Matches count */}
                  <div className="col-span-2 text-center font-mono text-white/70">{stat.totalMatches}</div>

                  {/* Wins count */}
                  <div className="col-span-1 text-center font-mono text-white font-bold">{stat.totalWins}</div>

                  {/* Elims count */}
                  <div className="col-span-2 text-center font-mono text-white/95 font-bold">{stat.totalEliminations}</div>

                  {/* Avg Placement */}
                  <div className="col-span-2 text-center font-mono text-white/50">{stat.averagePlacement || '-'}</div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      {/* Footer info */}
      <footer className="z-10 px-12 py-6 border-t border-white border-opacity-10 bg-black/40 text-white/40 text-xs text-center font-mono tracking-[0.1em] uppercase">
        SANDBOX SEASON 1 RATING ACCUMULATION • MULTIPLAYER MATCH RECORDS WILL MERGE ON SERVER LAUNCH
      </footer>
    </div>
  );
}

