import React, { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SupabaseMockService } from '../lib/supabaseClient';
import { useGameStore } from '../state/useGameStore';
import { Award, ChevronUp, Zap } from 'lucide-react';

interface AnimatedXPBarProps {
  totalXpGained: number;
  placementXp?: number;
  elimsXp?: number;
  victoryXp?: number;
}

// Helper to map cumulative XP to level, current level XP, and XP needed for next level
function getLevelAndXpFromCumulative(cumulativeXp: number): { level: number; xp: number; xpNeeded: number } {
  let level = 1;
  let xp = cumulativeXp;
  while (true) {
    const xpNeeded = level * 1000;
    if (xp < xpNeeded) {
      return { level, xp, xpNeeded };
    }
    xp -= xpNeeded;
    level += 1;
  }
}

// Helper to get cumulative XP from level and current XP
function getCumulativeXp(level: number, xp: number): number {
  const levelSum = ((level - 1) * level) / 2;
  return levelSum * 1000 + xp;
}

export default function AnimatedXPBar({ 
  totalXpGained, 
  placementXp = 0, 
  elimsXp = 0, 
  victoryXp = 0 
}: AnimatedXPBarProps) {
  const { loadUserData } = useGameStore();

  // Retrieve the latest profile (which has already been updated by saveMatch)
  const profile = SupabaseMockService.getProfile();
  
  // Calculate cumulative XP points
  const newCumulative = getCumulativeXp(profile.level, profile.xp);
  const prevCumulative = Math.max(0, newCumulative - totalXpGained);

  // Retrieve start and end conditions
  const startState = getLevelAndXpFromCumulative(prevCumulative);
  const endState = getLevelAndXpFromCumulative(newCumulative);

  // Animation states
  const [currentCumulative, setCurrentCumulative] = useState(prevCumulative);
  const [levelUpEvents, setLevelUpEvents] = useState<number[]>([]);
  const [showLevelUpMessage, setShowLevelUpMessage] = useState(false);
  const [isDone, setIsDone] = useState(false);

  // Keep track of the highest level reached during interpolation to trigger level-up effects
  const lastLevelRef = useRef(startState.level);

  useEffect(() => {
    // Synchronize the main store user data so other screens have it
    loadUserData();

    // Start animating after a short delay
    const startDelay = setTimeout(() => {
      const duration = 2000; // 2 seconds total animation time
      const framesPerSec = 60;
      const totalFrames = (duration / 1000) * framesPerSec;
      let frame = 0;

      const timer = setInterval(() => {
        frame++;
        const progress = frame / totalFrames;
        
        // Easing out quadratic
        const easeProgress = 1 - (1 - progress) * (1 - progress);
        const interpolatedXp = Math.round(prevCumulative + (newCumulative - prevCumulative) * easeProgress);
        
        setCurrentCumulative(interpolatedXp);

        // Check if level-up boundary crossed
        const currentInfo = getLevelAndXpFromCumulative(interpolatedXp);
        if (currentInfo.level > lastLevelRef.current) {
          // Cross boundary! Trigger Level Up trigger
          setLevelUpEvents(prev => [...prev, currentInfo.level]);
          setShowLevelUpMessage(true);
          lastLevelRef.current = currentInfo.level;

          // Auto hide Level Up banner after 1.5 seconds
          setTimeout(() => {
            setShowLevelUpMessage(false);
          }, 1500);
        }

        if (frame >= totalFrames) {
          clearInterval(timer);
          setCurrentCumulative(newCumulative);
          setIsDone(true);
        }
      }, 1000 / framesPerSec);

      return () => clearInterval(timer);
    }, 800);

    return () => clearTimeout(startDelay);
  }, [prevCumulative, newCumulative, loadUserData]);

  // Compute instantaneous level info based on animated cumulative XP
  const { level, xp, xpNeeded } = getLevelAndXpFromCumulative(currentCumulative);
  const progressPercent = (xp / xpNeeded) * 100;

  return (
    <div className="w-full border border-white/10 bg-black/95 p-6 mb-8 text-left relative overflow-hidden">
      
      {/* Decorative Corner Lines */}
      <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-white/30" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-white/30" />
      <div className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-white/30" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/30" />

      {/* Grid: Left side details, Right side level & meter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        
        {/* Left Side: XP Breakdown sources */}
        <div className="flex-1 space-y-2.5">
          <div className="text-[10px] font-mono tracking-[0.25em] text-white/40 uppercase font-bold">
            EXPERIENCE AUDIT
          </div>
          
          <div className="space-y-1.5 font-mono text-xs">
            {victoryXp > 0 && (
              <div className="flex justify-between text-white/80">
                <span className="flex items-center gap-1.5 text-white/50">
                  <Award className="w-3.5 h-3.5 text-white/40" /> VICTORY BONUS
                </span>
                <span className="font-serif italic font-black text-white">+{victoryXp} XP</span>
              </div>
            )}
            
            {placementXp > 0 && (
              <div className="flex justify-between text-white/80">
                <span className="text-white/50">PLACEMENT REWARD</span>
                <span className="font-serif italic font-black text-white">+{placementXp} XP</span>
              </div>
            )}

            {elimsXp > 0 && (
              <div className="flex justify-between text-white/80">
                <span className="text-white/50">ELIMINATIONS CREDIT</span>
                <span className="font-serif italic font-black text-white">+{elimsXp} XP</span>
              </div>
            )}

            <div className="border-t border-white/10 pt-2 flex justify-between">
              <span className="text-white/40 uppercase tracking-widest text-[9px] font-bold">NET XP GAINED</span>
              <span className="font-serif italic font-black text-lg text-white">+{totalXpGained} XP</span>
            </div>
          </div>
        </div>

        {/* Right Side: Circular/Bar visual XP meter */}
        <div className="flex-1 flex flex-col justify-center">
          
          {/* Level indicators */}
          <div className="flex justify-between items-baseline mb-2">
            <div className="flex items-center gap-2">
              <span className="text-white/40 text-[9px] font-mono tracking-widest uppercase">RANK</span>
              <span className="text-2xl font-serif font-black italic text-white uppercase tracking-tight">
                LVL {level}
              </span>
            </div>
            
            <div className="text-right font-mono text-[10px] text-white/50">
              <span className="text-white font-bold">{xp.toLocaleString()}</span>
              <span className="text-white/30"> / </span>
              <span>{xpNeeded.toLocaleString()} XP</span>
            </div>
          </div>

          {/* Sleek Minimalist Progress Bar */}
          <div className="w-full bg-white/5 border border-white/10 h-3 p-[1px] relative overflow-hidden">
            <motion.div 
              className="bg-white h-full relative"
              style={{ width: `${progressPercent}%` }}
              layoutId="xpFill"
              transition={{ type: 'tween', ease: 'easeOut' }}
            >
              {/* Animated scanning glint line */}
              {!isDone && (
                <div className="absolute inset-y-0 right-0 w-8 bg-gradient-to-r from-transparent via-white/40 to-transparent animate-pulse" />
              )}
            </motion.div>
          </div>

          <div className="mt-1.5 flex justify-between text-[8px] font-mono tracking-widest text-white/30 uppercase">
            <span>PROGRESSION INDEX</span>
            <span>{Math.round(progressPercent)}%</span>
          </div>

        </div>
      </div>

      {/* Level Up Banner Overlay (AnimatePresence) */}
      <AnimatePresence>
        {showLevelUpMessage && (
          <motion.div 
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="absolute inset-0 bg-white text-black flex flex-col items-center justify-center text-center z-10 p-4"
          >
            <motion.div
              animate={{ rotate: [0, -5, 5, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 0.5, repeat: Infinity, repeatType: 'reverse' }}
              className="mb-1"
            >
              <Zap className="w-6 h-6 fill-black text-black" />
            </motion.div>
            <h2 className="text-2xl font-serif italic font-black uppercase tracking-tight leading-none">
              RANK PROMOTED!
            </h2>
            <p className="text-[10px] font-mono tracking-[0.2em] uppercase mt-1">
              YOU HAVE REACHED LEVEL {level}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
