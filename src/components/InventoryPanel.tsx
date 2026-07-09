import React from 'react';
import { useGameStore } from '../state/useGameStore';
import { Trash2, Play, X, Shield, Heart, Activity, ShieldAlert } from 'lucide-react';
import { RARITY_MULTIPLIERS } from '../data/gameData';

interface InventoryPanelProps {
  onClose: () => void;
}

export default function InventoryPanel({ onClose }: InventoryPanelProps) {
  const {
    playerInventory,
    activeWeaponSlot,
    ammoPool,
    playerHealth,
    playerShield,
    playerMaterialEnergy,
    matchEliminations,
    matchDamageDealt,
    matchStartTime,
    dropInventoryItem,
    useInventoryItem,
    switchActiveSlot
  } = useGameStore();

  const handleDrop = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    dropInventoryItem(idx);
  };

  const handleUse = (idx: number, e: React.MouseEvent) => {
    e.stopPropagation();
    useInventoryItem(idx);
  };

  const elapsedSecs = Math.floor((Date.now() - matchStartTime) / 1000);
  const minutes = Math.floor(elapsedSecs / 60);
  const seconds = elapsedSecs % 60;

  return (
    <div className="absolute inset-0 bg-[#0A0A0A]/90 backdrop-blur-md z-30 flex items-center justify-center p-6 select-none font-sans pointer-events-auto">
      
      <div className="max-w-4xl w-full border border-white/15 bg-black text-[#F5F5F5] rounded-none shadow-2xl overflow-hidden flex flex-col md:flex-row h-[520px]">
        
        {/* Left Panel: Inventory Slots list */}
        <div className="flex-1 p-8 flex flex-col justify-between border-b md:border-b-0 md:border-r border-white/10">
          <div>
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-[10px] font-mono tracking-[0.2em] text-white/40 uppercase mb-1">SYSTEM CONTROLLER</h2>
                <h1 className="text-2xl font-black font-serif italic text-white uppercase tracking-tight">ARENA BACKPACK</h1>
                <p className="text-[9px] font-mono tracking-widest text-white/40 uppercase mt-0.5">SELECT AND MANAGE ACTIVE SLOTS [1 - 5]</p>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 border border-white/20 flex items-center justify-center hover:bg-white hover:text-black transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Inventory Slot list */}
            <div className="space-y-3">
              {playerInventory.map((item, idx) => {
                const isActive = activeWeaponSlot === idx;
                
                return (
                  <div 
                    key={idx}
                    onClick={() => switchActiveSlot(idx)}
                    className={`flex items-center justify-between p-4 border transition-all ${
                      isActive 
                        ? 'bg-white/10 border-white' 
                        : 'bg-white/[0.01] border-white/10 hover:border-white/20'
                    }`}
                  >
                    {/* Left side info */}
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-white/5 border border-white/10 flex items-center justify-center font-serif italic font-bold text-xs text-white/60">
                        {idx + 1}
                      </div>

                      <div>
                        {item ? (
                          item.type === 'weapon' ? (
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-white tracking-tight uppercase">{item.data.name}</span>
                                <span 
                                  className="text-[9px] font-mono px-2 py-0.5 border font-bold"
                                  style={{ borderColor: item.data.color + '40', color: item.data.color, backgroundColor: item.data.color + '10' }}
                                >
                                  {RARITY_MULTIPLIERS[item.data.rarity].label}
                                </span>
                              </div>
                              <p className="text-[10px] text-white/40 font-mono mt-1">
                                AMMO: {item.ammoInMag}/{item.data.magazineSize} • DMG: {item.data.damage} • TYPE: {item.data.ammoType.toUpperCase()}
                              </p>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-sm text-white tracking-tight uppercase">{item.data.name}</span>
                                <span className="text-[9px] font-mono px-2 py-0.5 border border-white/10 font-bold bg-white/5 text-white/80">
                                  Consumable
                                </span>
                              </div>
                              <p className="text-[10px] text-white/40 font-mono mt-1">
                                RESTORES {item.data.value} {item.data.type.toUpperCase()} • STACK: x{item.data.quantity}
                              </p>
                            </div>
                          )
                        ) : (
                          <span className="text-xs text-white/30 font-mono italic">Empty Inventory Slot</span>
                        )}
                      </div>
                    </div>

                    {/* Action buttons on hover/active */}
                    {item && (
                      <div className="flex gap-2">
                        {item.type === 'consumable' && (
                          <button
                            onClick={(e) => handleUse(idx, e)}
                            className="bg-white text-black hover:bg-white/95 px-3 py-1.5 text-xs font-serif font-black flex items-center gap-1 transition cursor-pointer"
                          >
                            <Play className="w-3 h-3 fill-current" /> Use
                          </button>
                        )}
                        <button
                          onClick={(e) => handleDrop(idx, e)}
                          className="border border-white/20 hover:border-red-500 hover:text-red-500 hover:bg-red-500/10 p-2.5 transition cursor-pointer"
                          title="Drop Item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-center text-[10px] text-white/30 font-mono tracking-widest uppercase">
            Press [TAB] or ESC to close and return to combat
          </div>
        </div>

        {/* Right Panel: Match statistics overview */}
        <div className="w-full md:w-80 bg-white/[0.02] p-8 flex flex-col justify-between">
          <div>
            <h4 className="text-[9px] font-mono tracking-[0.2em] text-white/40 uppercase mb-5 font-bold">TACTICAL REPORT</h4>
            
            <div className="space-y-3.5">
              {/* Health stats */}
              <div className="flex justify-between items-center bg-white/[0.01] border border-white/10 p-4">
                <span className="text-xs text-white/50 flex items-center gap-2 font-mono">
                  <Heart className="w-4 h-4 text-white/40" /> HEALTH
                </span>
                <span className="font-serif italic text-sm font-black text-white">{Math.round(playerHealth)}/100</span>
              </div>

              {/* Shield stats */}
              <div className="flex justify-between items-center bg-white/[0.01] border border-white/10 p-4">
                <span className="text-xs text-white/50 flex items-center gap-2 font-mono">
                  <Shield className="w-4 h-4 text-white/40" /> SHIELD
                </span>
                <span className="font-serif italic text-sm font-black text-white">{Math.round(playerShield)}/100</span>
              </div>

              {/* Material energy */}
              <div className="flex justify-between items-center bg-white/[0.01] border border-white/10 p-4">
                <span className="text-xs text-white/50 flex items-center gap-2 font-mono">
                  <Activity className="w-4 h-4 text-white/40" /> MAT ENERGY
                </span>
                <span className="font-serif italic text-sm font-black text-white">{Math.round(playerMaterialEnergy)}/100</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10 space-y-4 font-mono text-[11px] text-white/60">
              <div className="flex justify-between">
                <span>MATCH ELIMS:</span>
                <span className="text-white font-bold">{matchEliminations} Kills</span>
              </div>
              <div className="flex justify-between">
                <span>DAMAGE DEALT:</span>
                <span className="text-white font-bold">{matchDamageDealt} pts</span>
              </div>
              <div className="flex justify-between">
                <span>TIME SURVIVED:</span>
                <span className="text-white font-bold">
                  {minutes}:{seconds < 10 ? '0' : ''}{seconds}
                </span>
              </div>
            </div>
          </div>

          <div className="border border-white/10 bg-white/[0.01] p-4 flex items-start gap-3 mt-6">
            <ShieldAlert className="w-5 h-5 text-white/40 shrink-0 mt-0.5" />
            <div className="text-[10px] text-white/40 leading-relaxed uppercase tracking-normal">
              Dropped items float above ground. Pick up with <span className="text-white font-bold">[E]</span>.
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

