import React, { useState } from 'react';
import { useGameStore } from '../state/useGameStore';
import { Heart, Shield, Users, Timer, ShieldAlert, Hammer, Zap, Crosshair } from 'lucide-react';
import { MAP_ZONES } from '../data/gameData';
import EliminationFeed from './EliminationFeed';
import MiniMapHUD from './MiniMapHUD';

export default function GameHUD() {
  const {
    playerHealth,
    playerShield,
    playerPosition,
    playerRotation,
    playerGliding,
    playerDropped,
    playerMaterialEnergy,
    playerInventory,
    activeWeaponSlot,
    ammoPool,
    matchRemainingPlayers,
    matchEliminations,
    stormPhase,
    stormRadius,
    stormCenter,
    stormNextRadius,
    stormNextCenter,
    stormTimer,
    stormState,
    bots,
    chests,
    eliminationFeed,
    dropFromTransport,
    placeCover,
    playerSpeedBoostTimer,
    playerDamageReductionTimer,
    deathCamActive,
    deathCamKillerId,
    deathCamKillerName,
    deathCamTimer,
    hitMarkers
  } = useGameStore();

  const [showBuildHelp, setShowBuildHelp] = useState(true);

  // Directional Hit Markers weights calculation (Editorial Aesthetic)
  let frontWeight = 0;
  let backWeight = 0;
  let leftWeight = 0;
  let rightWeight = 0;

  if (hitMarkers && hitMarkers.length > 0) {
    hitMarkers.forEach(marker => {
      const cosVal = Math.cos(marker.angle);
      const sinVal = Math.sin(marker.angle);
      const intensity = marker.intensity;

      if (cosVal > 0) {
        frontWeight = Math.max(frontWeight, Math.pow(cosVal, 2) * intensity);
      } else {
        backWeight = Math.max(backWeight, Math.pow(Math.abs(cosVal), 2) * intensity);
      }

      if (sinVal > 0) {
        rightWeight = Math.max(rightWeight, Math.pow(sinVal, 2) * intensity);
      } else {
        leftWeight = Math.max(leftWeight, Math.pow(Math.abs(sinVal), 2) * intensity);
      }
    });
  }

  // Determine current active weapon and its details
  const activeSlotItem = playerInventory[activeWeaponSlot];
  const activeWeapon = activeSlotItem && activeSlotItem.type === 'weapon' ? activeSlotItem.data : null;
  const currentMag = activeSlotItem && activeSlotItem.type === 'weapon' ? activeSlotItem.ammoInMag : 0;
  const activeAmmoType = activeWeapon ? activeWeapon.ammoType : null;
  const poolAmmo = activeAmmoType ? ammoPool[activeAmmoType] : 0;

  const [px, , pz] = playerPosition;

  // Calculate if player is outside storm
  const dx = px - stormCenter[0];
  const dz = pz - stormCenter[1];
  const isPlayerInStorm = Math.sqrt(dx*dx + dz*dz) > stormRadius;

  if (deathCamActive) {
    return (
      <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between z-30 font-mono">
        {/* Cinematic Vignette */}
        <div className="absolute inset-0 bg-radial from-transparent via-red-950/10 to-red-950/40 animate-[pulse_3s_infinite]" />

        {/* Top Cinematic Bar */}
        <div className="h-20 bg-black/95 border-b border-red-900/30 w-full flex items-center justify-between px-10 relative z-10 pointer-events-auto">
          <div className="text-[10px] tracking-[0.25em] text-red-500 font-bold uppercase flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-ping" />
            TACTICAL DEFEAT IN PROGRESS
          </div>
          <div className="text-[10px] tracking-[0.15em] text-white/40 uppercase">
            DEATH CAMERA FEED
          </div>
        </div>

        {/* Center Title Card */}
        <div className="flex flex-col items-center justify-center text-center gap-3 relative z-10 flex-1">
          <div className="bg-black/90 border border-red-900/30 px-12 py-8 backdrop-blur-md flex flex-col items-center gap-1.5 shadow-2xl max-w-lg pointer-events-auto">
            <div className="text-sm tracking-[0.4em] font-serif font-black text-red-500 uppercase leading-none mb-1">
              ELIMINATED
            </div>
            <div className="text-[11px] tracking-[0.15em] text-white/50 uppercase">
              KILLED BY
            </div>
            <div className="text-lg font-bold text-white tracking-[0.1em] border-y border-white/10 px-6 py-2.5 uppercase font-serif italic my-1.5">
              {deathCamKillerName || 'The Arena'}
            </div>
            <div className="text-[10px] text-red-400/80 uppercase tracking-widest mt-1">
              {deathCamKillerId === 'storm' ? 'CORRUPTED BY THE MAINFRAME STORM' : 'DECIMATED BY ENEMY DEFENSE UNIT'}
            </div>
          </div>
        </div>

        {/* Bottom Cinematic Bar */}
        <div className="h-20 bg-black/95 border-t border-red-900/30 w-full flex items-center justify-between px-10 relative z-10 pointer-events-auto">
          <div className="text-[10px] tracking-[0.15em] text-white/50 uppercase">
            REMAINING COMBATANTS: <strong className="text-white">{matchRemainingPlayers}</strong>
          </div>
          <div className="text-[11px] tracking-[0.2em] text-red-400 font-black uppercase">
            TRANSITION TO DEFEAT IN <span className="text-white text-sm font-bold bg-red-950 px-2 py-1 ml-1.5 border border-red-800/40">{Math.ceil(deathCamTimer)}S</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 pointer-events-none select-none flex flex-col justify-between p-6 z-20 font-sans">
      
      {/* Directional Hit Markers: TOP (Front) */}
      {frontWeight > 0 && (
        <div 
          className="absolute top-0 left-0 right-0 h-16 pointer-events-none transition-opacity duration-75 flex flex-col items-center justify-start pt-3 z-50"
          style={{ opacity: frontWeight }}
        >
          <div className="absolute top-0 left-0 right-0 h-[3px] bg-red-600/80 border-b border-red-500/50" />
          <div className="absolute top-1 left-4 right-4 h-[1px] bg-red-800/30" />
          <div className="bg-black/95 text-red-500 border border-red-900/60 font-mono text-[9px] tracking-[0.25em] px-3.5 py-1 uppercase flex items-center gap-2 shadow-lg">
            <span className="w-1.5 h-1.5 bg-red-600 rounded-none animate-pulse" />
            <span>PENETRATION DETECTED: FORE VECTOR</span>
          </div>
        </div>
      )}

      {/* Directional Hit Markers: BOTTOM (Back) */}
      {backWeight > 0 && (
        <div 
          className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none transition-opacity duration-75 flex flex-col items-center justify-end pb-3 z-50"
          style={{ opacity: backWeight }}
        >
          <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-red-600/80 border-t border-red-500/50" />
          <div className="absolute bottom-1 left-4 right-4 h-[1px] bg-red-800/30" />
          <div className="bg-black/95 text-red-500 border border-red-900/60 font-mono text-[9px] tracking-[0.25em] px-3.5 py-1 uppercase flex items-center gap-2 shadow-lg">
            <span className="w-1.5 h-1.5 bg-red-600 rounded-none animate-pulse" />
            <span>PENETRATION DETECTED: AFT VECTOR</span>
          </div>
        </div>
      )}

      {/* Directional Hit Markers: LEFT (Port) */}
      {leftWeight > 0 && (
        <div 
          className="absolute top-0 bottom-0 left-0 w-16 pointer-events-none transition-opacity duration-75 flex items-center justify-start pl-3 z-50"
          style={{ opacity: leftWeight }}
        >
          <div className="absolute top-0 bottom-0 left-0 w-[3px] bg-red-600/80 border-r border-red-500/50" />
          <div className="absolute top-4 bottom-4 left-1 w-[1px] bg-red-800/30" />
          <div className="bg-black/95 text-red-500 border border-red-900/60 font-mono text-[9px] tracking-[0.25em] px-3.5 py-1 uppercase flex items-center gap-2 shadow-lg origin-left rotate-90 whitespace-nowrap translate-x-4">
            <span className="w-1.5 h-1.5 bg-red-600 rounded-none animate-pulse" />
            <span>CONTACT PORT SIDE</span>
          </div>
        </div>
      )}

      {/* Directional Hit Markers: RIGHT (Starboard) */}
      {rightWeight > 0 && (
        <div 
          className="absolute top-0 bottom-0 right-0 w-16 pointer-events-none transition-opacity duration-75 flex items-center justify-end pr-3 z-50"
          style={{ opacity: rightWeight }}
        >
          <div className="absolute top-0 bottom-0 right-0 w-[3px] bg-red-600/80 border-l border-red-500/50" />
          <div className="absolute top-4 bottom-4 right-1 w-[1px] bg-red-800/30" />
          <div className="bg-black/95 text-red-500 border border-red-900/60 font-mono text-[9px] tracking-[0.25em] px-3.5 py-1 uppercase flex items-center gap-2 shadow-lg origin-right -rotate-90 whitespace-nowrap -translate-x-4">
            <span className="w-1.5 h-1.5 bg-red-600 rounded-none animate-pulse" />
            <span>CONTACT STARBOARD SIDE</span>
          </div>
        </div>
      )}

      {/* Dynamic Central Threat Indicator relative to camera facing angle */}
      {playerDropped && !playerGliding && playerHealth > 0 && hitMarkers && hitMarkers.length > 0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 pointer-events-none z-40 flex items-center justify-center">
          {hitMarkers.map((marker) => (
            <div 
              key={marker.id}
              className="absolute inset-0 flex items-center justify-center transition-opacity duration-75"
              style={{ 
                transform: `rotate(${marker.angle}rad)`,
                opacity: marker.intensity 
              }}
            >
              <div className="absolute top-2 w-[2px] h-6 bg-red-500" />
              <div className="absolute top-0 w-0 h-0 border-l-[4px] border-l-transparent border-r-[4px] border-r-transparent border-b-[6px] border-b-red-500" />
              <div className="absolute top-8 text-[8px] font-mono text-red-400/80 scale-75 tracking-tighter">
                DANGER
              </div>
            </div>
          ))}
          <div className="w-36 h-36 border border-red-500/10 rounded-full animate-ping absolute duration-1000" />
          <div className="w-36 h-36 border border-red-500/20 rounded-full absolute" />
        </div>
      )}
      
      {/* Top Bar: Live stats & Minimap */}
      <div className="flex justify-between items-start w-full">
        
        {/* Top Left: Match State & Timers */}
        <div className="flex gap-4 items-stretch pointer-events-auto">
          {/* Remaining Players Count */}
          <div className="bg-black/90 backdrop-blur-md border border-white/10 px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 bg-white/5 border border-white/10 text-white flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[9px] font-mono tracking-[0.15em] text-white/40 uppercase">REMAINING</div>
              <div className="text-lg font-black font-serif italic text-white leading-tight">
                {matchRemainingPlayers} <span className="text-xs text-white/35 font-sans font-normal">/ 24</span>
              </div>
            </div>
          </div>

          {/* Kills/Eliminations Count */}
          <div className="bg-black/90 backdrop-blur-md border border-white/10 px-4 py-3 flex items-center gap-3">
            <div className="w-8 h-8 bg-white/5 border border-white/10 text-white flex items-center justify-center">
              <Crosshair className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[9px] font-mono tracking-[0.15em] text-white/40 uppercase">ELIMINATIONS</div>
              <div className="text-lg font-black font-serif italic text-white leading-tight">{matchEliminations}</div>
            </div>
          </div>

          {/* Storm contraction warning / timer */}
          <div className="bg-black/90 backdrop-blur-md border border-white/10 px-4 py-3 flex items-center gap-3">
            <div className={`w-8 h-8 flex items-center justify-center border ${
              isPlayerInStorm 
                ? 'bg-red-500/10 text-red-400 border-red-500/30' 
                : 'bg-white/5 border-white/10 text-white'
            }`}>
              <Timer className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[9px] font-mono tracking-[0.15em] text-white/40 uppercase">
                PHASE {stormPhase} {stormState === 'shrinking' && '• CONTRACTION'}
              </div>
              <div className={`text-lg font-black font-serif italic leading-tight ${isPlayerInStorm ? 'text-red-400' : 'text-white'}`}>
                {Math.floor(stormTimer)}s
              </div>
            </div>
          </div>
        </div>

        {/* Drop Phase Button Overlay */}
        {!playerDropped && (
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-4 text-center pointer-events-auto">
            <div className="bg-black/95 border border-white/15 px-10 py-8 text-center flex flex-col items-center gap-3">
              <span className="text-xs font-mono tracking-[0.2em] uppercase text-white/50">ALTITUDE DROP PHASE</span>
              <button
                id="btn-space-drop"
                onClick={dropFromTransport}
                className="bg-white text-black px-8 py-3.5 font-serif font-black text-sm uppercase tracking-widest shadow-md hover:bg-white/95 transition cursor-pointer"
              >
                Launch Drop (Space)
              </button>
            </div>
            <p className="text-[10px] text-white/40 bg-black/90 px-4 py-2 border border-white/5 font-mono uppercase tracking-wider">
              WASD TO STEER GLIDE PATH • GLIDER AUTO-DEPLOY
            </p>
          </div>
        )}

        {/* Top Right: Real-time responsive interactive map & Elimination Feed */}
        <div className="flex flex-col items-end gap-4 pointer-events-auto w-64 md:w-72">
          {/* Responsive Mini-Map HUD */}
          <MiniMapHUD />
          
          {/* Real-time Elimination Feed with Editorial Aesthetic */}
          <EliminationFeed />
        </div>
      </div>

      {/* Middle: Active buffs, structures cost and build helper */}
      <div className="flex justify-between items-end w-full mb-2">
        {/* Left Side: Buffs and active status */}
        <div className="flex flex-col gap-2">
          {playerSpeedBoostTimer > 0 && (
            <div className="bg-white text-black font-bold text-[10px] tracking-widest px-3 py-1.5 rounded-none flex items-center gap-1.5 shadow uppercase font-mono border border-black/10">
              <Zap className="w-3.5 h-3.5 fill-current" />
              SPEED GRANTED: {Math.ceil(playerSpeedBoostTimer)}s
            </div>
          )}
          {playerDamageReductionTimer > 0 && (
            <div className="bg-white/95 text-black font-bold text-[10px] tracking-widest px-3 py-1.5 rounded-none flex items-center gap-1.5 shadow uppercase font-mono border border-black/10">
              <Shield className="w-3.5 h-3.5 fill-current" />
              ARMOR ADVANCED: {Math.ceil(playerDamageReductionTimer)}s
            </div>
          )}
        </div>

        {/* Right Side: Building materials and temporary cover blueprints */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          {showBuildHelp && (
            <div className="bg-black/95 border border-white/10 p-4 max-w-xs text-right rounded-none">
              <div className="text-[9px] font-mono text-white/40 tracking-[0.15em] font-bold mb-1.5 uppercase">DEFENSIVE BLUEPRINTS</div>
              <p className="text-[11px] text-white/60 leading-normal">
                Deploy dynamic covers to block incoming bot trajectories.
              </p>
              <div className="flex gap-2 justify-end mt-3 text-[9px] font-mono text-white">
                <button 
                  onClick={() => placeCover('wall')}
                  className="bg-white/5 border border-white/10 hover:bg-white/10 px-2.5 py-1.5 transition text-white font-bold cursor-pointer uppercase"
                >
                  [Q] WALL (25)
                </button>
                <button 
                  onClick={() => placeCover('ramp')}
                  className="bg-white/5 border border-white/10 hover:bg-white/10 px-2.5 py-1.5 transition text-white font-bold cursor-pointer uppercase"
                >
                  [R] RAMP (35)
                </button>
              </div>
            </div>
          )}

          {/* Material Energy bar */}
          <div className="bg-black/90 border border-white/10 px-4 py-3 flex items-center gap-3 w-48">
            <div className="w-8 h-8 bg-white/5 border border-white/10 text-white flex items-center justify-center">
              <Hammer className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-[8px] font-mono tracking-widest text-white/40 uppercase">
                <span>ENERGY</span>
                <span>{Math.round(playerMaterialEnergy)}/100</span>
              </div>
              <div className="w-full bg-white/5 border border-white/10 h-1.5 mt-1 overflow-hidden">
                <div 
                  className="bg-white h-full transition-all duration-100"
                  style={{ width: `${playerMaterialEnergy}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar: Health, Shields and Weapon inventory slots */}
      <div className="flex flex-col md:flex-row gap-6 justify-between items-end w-full pointer-events-auto">
        
        {/* Bottom Left: Vitals (Health and Shield stats) */}
        <div className="flex flex-col gap-3.5 min-w-[300px] bg-black/90 border border-white/10 p-5 rounded-none">
          {/* Shield Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold font-mono text-white/60 flex items-center gap-1.5 uppercase">
                <Shield className="w-3.5 h-3.5 text-white/40" /> SHIELD
              </span>
              <span className="text-xs font-black font-serif italic text-white">{Math.round(playerShield)} / 100</span>
            </div>
            <div className="w-full bg-white/5 border border-white/10 h-3 p-[1px]">
              <div 
                className="bg-white h-full transition-all duration-300"
                style={{ width: `${playerShield}%` }}
              />
            </div>
          </div>

          {/* Health Progress Bar */}
          <div className="space-y-1">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold font-mono text-white/60 flex items-center gap-1.5 uppercase">
                <Heart className="w-3.5 h-3.5 text-white/40" /> HEALTH
              </span>
              <span className="text-xs font-black font-serif italic text-white">{Math.round(playerHealth)} / 100</span>
            </div>
            <div className="w-full bg-white/5 border border-white/10 h-3 p-[1px]">
              <div 
                className="bg-white h-full transition-all duration-300"
                style={{ width: `${playerHealth}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom Center-Right: Inventory slots HUD */}
        <div className="flex gap-1.5 bg-black/95 border border-white/10 p-2.5 rounded-none">
          {playerInventory.map((item, index) => {
            const isActive = activeWeaponSlot === index;
            
            return (
              <div 
                key={index}
                className={`relative w-16 h-16 border flex flex-col justify-between p-2 transition-all duration-150 cursor-pointer ${
                  isActive 
                    ? 'bg-white/15 border-white scale-100' 
                    : item 
                      ? 'bg-white/[0.03] border-white/10 hover:border-white/30' 
                      : 'bg-transparent border-white/5 border-dashed'
                }`}
              >
                {/* Hotkey Number */}
                <span className="text-[8px] font-mono text-white/45 absolute top-1 left-1.5">{index + 1}</span>

                {/* Item Thumbnail / details */}
                {item ? (
                  item.type === 'weapon' ? (
                    <div className="flex flex-col justify-between h-full w-full pt-1">
                      <div className="text-[9px] font-serif font-black text-white italic truncate pr-1 leading-none pt-2 uppercase">
                        {item.data.name.split(' ')[0]}
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-[10px] font-mono font-bold text-white">
                          {item.ammoInMag}
                        </span>
                        <span className="text-[8px] font-mono text-white/40">
                          /{ammoPool[item.data.ammoType]}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col justify-between h-full w-full pt-1">
                      <div className="text-[9px] font-serif font-black text-white italic truncate pr-1 leading-none pt-2 uppercase">
                        {item.data.name}
                      </div>
                      <div className="text-[9px] font-mono text-right text-white font-bold">
                        x{item.data.quantity}
                      </div>
                    </div>
                  )
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-white/10 text-[10px] font-mono">
                    -
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Right: Tactical Controls Legend */}
        <div className="hidden lg:flex flex-col gap-2 max-w-sm w-80 bg-black/90 border border-white/10 p-4 h-28 overflow-hidden pointer-events-none rounded-none">
          <div className="text-[8px] font-mono text-white/40 border-b border-white/5 pb-1 uppercase tracking-[0.15em] font-bold">
            TACTICAL PROTOCOL
          </div>
          <div className="flex-1 flex flex-col justify-between font-mono text-[9px] text-white/60 leading-tight py-0.5">
            <div className="flex justify-between">
              <span>[L-CLICK] FIRE PRIMARY</span>
              <span className="text-white/30">[1-4] SLOTS</span>
            </div>
            <div className="flex justify-between">
              <span>[SPACE] LAUNCH DROP</span>
              <span className="text-white/30">[WASD] STEER</span>
            </div>
            <div className="flex justify-between">
              <span>[Q] WALL COVER (25)</span>
              <span className="text-white/30">[R] RAMP (35)</span>
            </div>
            <div className="border-t border-white/5 pt-1.5 flex justify-between text-[8px] text-white/30 tracking-widest uppercase">
              <span>SKYDROP ACTIVE</span>
              <span>GRID-SIGMA</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}

