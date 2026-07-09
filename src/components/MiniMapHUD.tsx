import React, { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../state/useGameStore';
import { MAP_ZONES } from '../data/gameData';
import { Compass, ShieldAlert, Navigation, ArrowUpRight } from 'lucide-react';

export default function MiniMapHUD() {
  const {
    playerPosition,
    playerRotation,
    playerGliding,
    stormPhase,
    stormRadius,
    stormCenter,
    stormNextRadius,
    stormNextCenter,
    stormTimer,
    stormState,
    bots,
    chests,
    upgradeBenches
  } = useGameStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(170); // Default fallback size in pixels

  // 1. Maintain responsiveness through ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    
    const observer = new ResizeObserver((entries) => {
      for (let entry of entries) {
        // Use the width of the container to define a square map aspect ratio
        const width = entry.contentRect.width;
        if (width > 0) {
          setSize(width);
        }
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const mapExtent = 200; // boundary coordinates range from -200 to +200

  // Coordinate projection helper
  const toMinimapCoords = (x: number, z: number): [number, number] => {
    const padding = 10;
    const innerSize = size - padding * 2;
    const mx = ((x + mapExtent) / (mapExtent * 2)) * innerSize + padding;
    const mz = ((z + mapExtent) / (mapExtent * 2)) * innerSize + padding;
    return [mx, mz];
  };

  const [px, , pz] = playerPosition;
  const [pmx, pmz] = toMinimapCoords(px, pz);

  // Storm calculations
  const [smx, smz] = toMinimapCoords(stormCenter[0], stormCenter[1]);
  const sRadiusScale = (stormRadius / (mapExtent * 2)) * (size - 20);

  const [snmx, snmz] = toMinimapCoords(stormNextCenter[0], stormNextCenter[1]);
  const snRadiusScale = (stormNextRadius / (mapExtent * 2)) * (size - 20);

  // Distance from player to the edge of the safe zone
  const dx = px - stormCenter[0];
  const dz = pz - stormCenter[1];
  const distToCenter = Math.sqrt(dx * dx + dz * dz);
  const isPlayerInStorm = distToCenter > stormRadius;
  const distanceToSafeZone = Math.max(0, distToCenter - stormRadius);

  // Dynamically find closest named island zone
  const closestZone = MAP_ZONES.reduce((prev, curr) => {
    const distPrev = Math.sqrt((px - prev.x) ** 2 + (pz - prev.z) ** 2);
    const distCurr = Math.sqrt((px - curr.x) ** 2 + (pz - curr.z) ** 2);
    return distCurr < distPrev ? curr : prev;
  });

  // Convert radians to degrees for rotation display
  const rotDegrees = Math.round(((playerRotation * 180) / Math.PI + 360) % 360);

  // Fake Latitude/Longitude mapping for editorial flavor
  const fakeLat = (54.1284 + pz * 0.0005).toFixed(4);
  const fakeLng = (12.3129 + px * 0.0005).toFixed(4);

  return (
    <div className="w-full flex flex-col gap-2.5 font-sans pointer-events-auto">
      {/* Editorial Header Details */}
      <div className="flex justify-between items-baseline border-b border-white/10 pb-1.5">
        <div>
          <span className="text-[10px] font-mono tracking-[0.2em] text-white uppercase font-bold">
            CARTOGRAPHIC SENSORS
          </span>
          <p className="text-[8px] font-serif italic text-white/40 mt-0.5 leading-none">
            Active navigation & containment monitoring
          </p>
        </div>
        <div className="text-right">
          <span className="text-[9px] font-mono text-white/50 bg-white/5 px-2 py-0.5 border border-white/5">
            {rotDegrees}° {rotDegrees >= 337 || rotDegrees < 22 ? 'N' : rotDegrees >= 22 && rotDegrees < 67 ? 'NE' : rotDegrees >= 67 && rotDegrees < 112 ? 'E' : rotDegrees >= 112 && rotDegrees < 157 ? 'SE' : rotDegrees >= 157 && rotDegrees < 202 ? 'S' : rotDegrees >= 202 && rotDegrees < 247 ? 'SW' : rotDegrees >= 247 && rotDegrees < 292 ? 'W' : 'NW'}
          </span>
        </div>
      </div>

      {/* Main Square Map Frame with CSS Positioning and SVG overlays */}
      <div 
        ref={containerRef}
        className="relative w-full aspect-square bg-[#050505] border border-white/10 select-none overflow-hidden group shadow-2xl"
      >
        {/* Hairline Grid Accents & Margins */}
        <div className="absolute inset-0 border border-white/5 pointer-events-none" />
        <div className="absolute top-2 left-2 right-2 bottom-2 border border-dashed border-white/[0.03] pointer-events-none" />
        
        {/* Crosshair intersecting at player position */}
        <div 
          className="absolute h-full w-[1px] bg-white/[0.04] pointer-events-none transition-all duration-75"
          style={{ left: `${pmx}px` }}
        />
        <div 
          className="absolute w-full h-[1px] bg-white/[0.04] pointer-events-none transition-all duration-75"
          style={{ top: `${pmz}px` }}
        />

        {/* SVG Core Map Layer */}
        <svg 
          width={size} 
          height={size} 
          className="absolute inset-0 z-0"
        >
          {/* Island outline representation */}
          <circle 
            cx={size / 2} 
            cy={size / 2} 
            r={(180 / (mapExtent * 2)) * (size - 20)} 
            fill="#090909" 
            stroke="rgba(255, 255, 255, 0.05)" 
            strokeWidth="1" 
            strokeDasharray="4,4"
          />

          {/* Named Zones underlay indicators */}
          {MAP_ZONES.map((zone, idx) => {
            const [zmx, zmz] = toMinimapCoords(zone.x, zone.z);
            const zRadius = (zone.radius / (mapExtent * 2)) * (size - 20);
            const isClosest = zone.name === closestZone.name;

            return (
              <g key={idx}>
                {/* Zone Area Circle */}
                <circle 
                  cx={zmx} 
                  cy={zmz} 
                  r={zRadius} 
                  fill={isClosest ? "rgba(255, 255, 255, 0.02)" : "transparent"} 
                  stroke={isClosest ? "rgba(255, 255, 255, 0.12)" : "rgba(255, 255, 255, 0.03)"} 
                  strokeWidth="0.75" 
                />
                {/* Anchor Node */}
                <circle 
                  cx={zmx} 
                  cy={zmz} 
                  r="1.5" 
                  fill={isClosest ? "#ffffff" : "rgba(255,255,255,0.2)"} 
                />
                {/* Microscopic Zone Abbreviation Label */}
                {zRadius > 18 && (
                  <text 
                    x={zmx} 
                    y={zmz - 6} 
                    textAnchor="middle" 
                    fill="rgba(255, 255, 255, 0.25)" 
                    className="text-[6px] font-mono uppercase tracking-widest font-semibold"
                  >
                    {zone.name.split(' ')[0]}
                  </text>
                )}
              </g>
            );
          })}

          {/* Loot Chests (Yellow Pins) */}
          {chests.map((chest) => {
            if (chest.opened) return null;
            const [cmx, cmz] = toMinimapCoords(chest.x, chest.z);
            return (
              <circle 
                key={chest.id} 
                cx={cmx} 
                cy={cmz} 
                r="1.2" 
                fill="#eab308" 
                className="animate-pulse"
              />
            );
          })}

          {/* Upgrade Benches (Purple Tech Diamonds) */}
          {(upgradeBenches || []).map((bench) => {
            const [bmx, bmz] = toMinimapCoords(bench.x, bench.z);
            return (
              <g key={bench.id}>
                <circle
                  cx={bmx}
                  cy={bmz}
                  r="4"
                  fill="none"
                  stroke="rgba(168, 85, 247, 0.45)"
                  strokeWidth="0.5"
                  className="animate-pulse"
                />
                <rect
                  x={bmx - 1.5}
                  y={bmz - 1.5}
                  width="3"
                  height="3"
                  transform={`rotate(45, ${bmx}, ${bmz})`}
                  fill="#c084fc"
                  stroke="#ffffff"
                  strokeWidth="0.3"
                />
              </g>
            );
          })}

          {/* Hostile Bots (Crimson Targets) */}
          {bots.map((bot) => {
            if (bot.health <= 0) return null;
            const [bmx, bmz] = toMinimapCoords(bot.x, bot.z);
            return (
              <g key={bot.id}>
                <circle 
                  cx={bmx} 
                  cy={bmz} 
                  r="3.5" 
                  fill="none" 
                  stroke="rgba(239, 68, 68, 0.3)" 
                  strokeWidth="0.5" 
                />
                <circle 
                  cx={bmx} 
                  cy={bmz} 
                  r="1.8" 
                  fill="#ef4444" 
                />
              </g>
            );
          })}

          {/* NEXT SAFE ZONE (Dashed white boundary) */}
          <circle 
            cx={snmx} 
            cy={snmz} 
            r={snRadiusScale} 
            fill="none" 
            stroke="#ffffff" 
            strokeWidth="1" 
            strokeDasharray="2,2" 
            opacity="0.45" 
          />

          {/* ACTIVE STORM RING (Vibrant Crimson circle) */}
          <circle 
            cx={smx} 
            cy={smz} 
            r={sRadiusScale} 
            fill="none" 
            stroke="#ef4444" 
            strokeWidth="1.5" 
            opacity="0.9" 
          />

          {/* Vector connection from player to nearest safe storm boundary edge */}
          {!isPlayerInStorm && (
            <line 
              x1={pmx} 
              y1={pmz} 
              x2={smx} 
              y2={smz} 
              stroke="rgba(255, 255, 255, 0.2)" 
              strokeWidth="0.75" 
              strokeDasharray="2,1"
            />
          )}

          {/* Player Directional Indicator */}
          <g transform={`translate(${pmx}, ${pmz}) rotate(${(playerRotation * 180) / Math.PI + 180})`}>
            {/* Range sweep light cone */}
            <path 
              d={`M0,0 L-10,-24 A26,26 0 0,1 10,-24 Z`} 
              fill="url(#radar-sweep)" 
              opacity="0.35"
            />
            {/* Sleek triangle arrow */}
            <polygon 
              points="0,-4.5 -3.5,3.5 0,1.5 3.5,3.5" 
              fill="#ffffff" 
              stroke="#000000" 
              strokeWidth="0.5" 
            />
            
            {/* Gradients */}
            <defs>
              <linearGradient id="radar-sweep" x1="0%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stopColor="rgba(255, 255, 255, 0)" />
                <stop offset="100%" stopColor="rgba(255, 255, 255, 0.15)" />
              </linearGradient>
            </defs>
          </g>
        </svg>

        {/* CSS Positioning Absolute Overlays */}
        
        {/* Top-Left: Sector Designation */}
        <div className="absolute top-2.5 left-2.5 flex flex-col gap-0.5 pointer-events-none bg-black/75 px-1.5 py-1 border border-white/5">
          <span className="text-[7px] font-mono text-white/40 tracking-wider uppercase leading-none">
            CURRENT SECTOR
          </span>
          <span className="text-[10px] font-serif font-bold italic text-white uppercase leading-none tracking-tight">
            {closestZone.name}
          </span>
        </div>

        {/* Top-Right: Telemetry Status */}
        <div className="absolute top-2.5 right-2.5 flex flex-col items-end gap-0.5 pointer-events-none bg-black/75 px-1.5 py-1 border border-white/5">
          <span className="text-[7px] font-mono text-white/40 tracking-wider uppercase leading-none">
            GPS LOCK
          </span>
          <span className="text-[8px] font-mono text-white/80 leading-none">
            {fakeLat}°N {fakeLng}°W
          </span>
        </div>

        {/* Bottom-Left: Distance to Safe Circle / Storm Threat Indicator */}
        <div className="absolute bottom-2.5 left-2.5 flex flex-col gap-0.5 pointer-events-none bg-black/75 px-1.5 py-1 border border-white/5">
          <span className="text-[7px] font-mono text-white/40 tracking-wider uppercase leading-none">
            STORM PROXIMITY
          </span>
          {isPlayerInStorm ? (
            <div className="flex items-center gap-1">
              <span className="text-[9px] font-mono text-red-400 font-bold tracking-tight animate-pulse flex items-center gap-0.5">
                IN STORM ({Math.round(distanceToSafeZone)}m)
              </span>
            </div>
          ) : (
            <span className="text-[9px] font-mono text-emerald-400 tracking-tight">
              SAFE ({(distanceToSafeZone).toFixed(0)}m)
            </span>
          )}
        </div>

        {/* Bottom-Right: Exact coordinates */}
        <div className="absolute bottom-2.5 right-2.5 bg-black/75 px-1.5 py-1 border border-white/5 text-[8px] font-mono text-white/80 pointer-events-none">
          X:{Math.round(px)} Z:{Math.round(pz)}
        </div>

        {/* Center compass direction ticks overlay on outer margins */}
        <div className="absolute top-0.5 left-1/2 -translate-x-1/2 text-[7px] font-mono font-bold text-white/30 pointer-events-none">N</div>
        <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 text-[7px] font-mono font-bold text-white/30 pointer-events-none">S</div>
        <div className="absolute left-1 top-1/2 -translate-y-1/2 text-[7px] font-mono font-bold text-white/30 pointer-events-none">W</div>
        <div className="absolute right-1 top-1/2 -translate-y-1/2 text-[7px] font-mono font-bold text-white/30 pointer-events-none">E</div>
      </div>

      {/* Warning ribbon if player is inside storm */}
      {isPlayerInStorm && !playerGliding && (
        <div className="bg-red-950/90 border border-red-500/40 text-red-400 font-bold text-[9px] tracking-widest p-1.5 rounded-none flex items-center justify-center gap-1.5 uppercase font-mono animate-pulse">
          <ShieldAlert className="w-3.5 h-3.5 text-red-400" />
          TAKING RADIATION DAMAGE
        </div>
      )}
    </div>
  );
}
