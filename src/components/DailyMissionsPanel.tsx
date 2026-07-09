import React from 'react';
import { useGameStore } from '../state/useGameStore';
import { RefreshCw, CheckCircle, Target } from 'lucide-react';

export default function DailyMissionsPanel() {
  const { profile, rotateDailyMissions } = useGameStore();
  const missions = profile.missions || [];

  return (
    <div className="border border-white/10 bg-white/[0.02] p-6 relative flex flex-col justify-between overflow-hidden">
      {/* Corner Lines for aesthetic */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-white/20" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-white/20" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-white/20" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/20" />

      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xs italic font-serif tracking-widest text-white/60 uppercase">DAILY PROTOCOLS</h2>
          <span className="text-[9px] font-mono tracking-widest text-white/30 uppercase">3 ROTATING</span>
        </div>

        <div className="space-y-4">
          {missions.map((mission) => {
            const pct = Math.min(100, (mission.progress / mission.target) * 100);
            return (
              <div 
                key={mission.id} 
                className={`p-3 border transition-colors ${
                  mission.completed 
                    ? 'border-white/20 bg-white/[0.04]' 
                    : 'border-white/5 bg-transparent'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="flex items-start gap-2.5">
                    {mission.completed ? (
                      <CheckCircle className="w-4 h-4 text-white mt-0.5 shrink-0" />
                    ) : (
                      <Target className="w-4 h-4 text-white/30 mt-0.5 shrink-0" />
                    )}
                    <div>
                      <p className={`text-xs uppercase font-mono tracking-tight ${mission.completed ? 'text-white/40 line-through' : 'text-white'}`}>
                        {mission.description}
                      </p>
                      <span className="text-[9px] font-mono text-white/40 tracking-wider">
                        REWARD: <span className="text-white">+{mission.rewardXp} XP</span>
                      </span>
                    </div>
                  </div>
                  <span className="text-xs font-serif font-black italic shrink-0 text-white/70">
                    {mission.progress}/{mission.target}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-white/5 h-1.5 overflow-hidden p-[1px] relative">
                  <div 
                    className={`h-full transition-all duration-500 ease-out ${mission.completed ? 'bg-white/40' : 'bg-white'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-5 pt-4 border-t border-white/5 flex justify-between items-center">
        <div className="text-[8px] font-mono tracking-wider text-white/30 uppercase">
          RESETS DAILY OR ROTATE MANUALLY
        </div>
        <button
          onClick={rotateDailyMissions}
          className="flex items-center gap-1.5 px-3 py-1.5 border border-white/10 hover:border-white/30 hover:bg-white/5 text-white/70 hover:text-white transition-all text-[9px] font-mono uppercase tracking-widest cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          Reroll
        </button>
      </div>
    </div>
  );
}
