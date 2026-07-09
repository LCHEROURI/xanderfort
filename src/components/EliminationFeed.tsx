import React, { useEffect, useState } from 'react';
import { useGameStore } from '../state/useGameStore';
import { motion, AnimatePresence } from 'motion/react';
import { Crosshair, Skull } from 'lucide-react';

interface EliminationEvent {
  id: string;
  killer: string;
  victim: string;
  isPlayerVictim: boolean;
  timestamp: number;
}

// A pool of elegant editorial verbs to describe the combat outcomes
const EDITORIAL_VERBS = [
  'neutralized',
  'deactivated',
  'terminated',
  'quenched',
  'displaced',
  'silenced',
  'subdued',
  'harvested'
];

// Helper to deterministically choose a verb for a given ID so it stays consistent
function getEditorialVerb(eventId: string): string {
  const sum = eventId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return EDITORIAL_VERBS[sum % EDITORIAL_VERBS.length];
}

export default function EliminationFeed() {
  const { eliminationFeed, profile } = useGameStore();
  const [visibleEvents, setVisibleEvents] = useState<EliminationEvent[]>([]);

  // Update visible events, keeping them limited to the 5 most recent
  useEffect(() => {
    // Only take the last 5 events
    const latest = eliminationFeed.slice(-5);
    setVisibleEvents(latest);
  }, [eliminationFeed]);

  return (
    <div className="w-72 bg-black/95 border border-white/10 p-4 font-sans flex flex-col pointer-events-auto relative shadow-2xl overflow-hidden">
      
      {/* Editorial Aesthetic Accent Borders */}
      <div className="absolute top-0 left-0 w-1.5 h-full bg-white" />
      <div className="absolute top-0 right-0 w-2 h-2 border-t border-r border-white/30" />
      <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/30" />

      {/* Header section with fine editorial details */}
      <div className="pl-2.5 mb-3 pb-2 border-b border-white/10 flex justify-between items-baseline">
        <div>
          <h3 className="text-[10px] font-mono tracking-[0.25em] text-white uppercase font-bold">
            COMBAT CHRONICLE
          </h3>
          <p className="text-[8px] font-serif italic text-white/40 mt-0.5 leading-none">
            Active telemetry of combatants
          </p>
        </div>
        <div className="text-right">
          <span className="text-[8px] font-mono text-white/30 tracking-widest uppercase">
            REGISTRAR
          </span>
        </div>
      </div>

      {/* Main logs stack */}
      <div className="pl-2.5 flex flex-col gap-2 min-h-[140px] justify-start">
        <AnimatePresence mode="popLayout">
          {visibleEvents.length === 0 ? (
            <motion.div 
              key="empty-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-[10px] font-serif italic text-white/30 py-4 flex flex-col items-center justify-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5 text-white/20 stroke-[1.5]" />
              No combat registries recorded.
            </motion.div>
          ) : (
            visibleEvents.map((event, index) => {
              const isPlayerKiller = event.killer === profile.displayName;
              const verb = getEditorialVerb(event.id);
              
              // Formatting serial number (e.g., #001)
              const serial = `#${String(index + 1).padStart(3, '0')}`;

              return (
                <motion.div
                  key={event.id}
                  initial={{ opacity: 0, x: 30, scale: 0.98 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -30, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 28 }}
                  className={`border p-2 rounded-none transition-all ${
                    isPlayerKiller 
                      ? 'bg-white text-black border-white' 
                      : 'bg-white/[0.02] text-white border-white/5 hover:border-white/15'
                  }`}
                >
                  <div className="flex justify-between items-baseline gap-2 mb-0.5">
                    <span className={`text-[8px] font-mono tracking-widest ${isPlayerKiller ? 'text-black/40' : 'text-white/30'}`}>
                      {serial}
                    </span>
                    <span className={`text-[7px] font-mono uppercase tracking-wider ${isPlayerKiller ? 'text-black/60' : 'text-white/40'}`}>
                      {new Date(event.timestamp).toLocaleTimeString([], { hour12: false, minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>

                  <div className="font-mono text-[10px] leading-tight tracking-tight flex flex-wrap items-center gap-x-1 gap-y-0.5">
                    <span className={`font-serif font-bold italic tracking-wide uppercase ${isPlayerKiller ? 'text-black' : 'text-white'}`}>
                      {event.killer}
                    </span>
                    <span className={`italic font-serif text-[9px] lowercase ${isPlayerKiller ? 'text-black/60' : 'text-white/40'}`}>
                      {verb}
                    </span>
                    <span className={`font-sans font-medium uppercase tracking-wider ${
                      isPlayerKiller 
                        ? 'text-black/80' 
                        : event.isPlayerVictim 
                          ? 'text-red-400 font-bold' 
                          : 'text-white/85'
                    }`}>
                      {event.victim}
                    </span>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Bottom accent stats */}
      <div className="pl-2.5 mt-3 pt-2 border-t border-white/5 flex justify-between items-center text-[8px] font-mono text-white/30 tracking-widest uppercase">
        <span>TELESYNC PROTOCOL</span>
        <span>SYS: ONLINE</span>
      </div>

    </div>
  );
}
