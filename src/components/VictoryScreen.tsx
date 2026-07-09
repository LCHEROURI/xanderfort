import React from 'react';
import { useGameStore } from '../state/useGameStore';
import { Trophy, RefreshCw } from 'lucide-react';
import AnimatedXPBar from './AnimatedXPBar';

interface CelebrationParticle {
  id: string;
  type: 'ray' | 'ring' | 'cross' | 'label';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  maxSize?: number;
  color: string;
  alpha: number;
  decay: number;
  rotation?: number;
  rotSpeed?: number;
  label?: string;
  dashed?: boolean;
}

function EditorialCelebrationCanvas() {
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let particles: CelebrationParticle[] = [];

    const resizeCanvas = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    const spawnBurst = (cx: number, cy: number) => {
      const colors = [
        '#FFFFFF', // Pure white
        '#DFB24F', // Minimal Gold
        '#8E9AA6', // Tech Slate Blue
        '#E15A5A', // High-end Crimson Alert
      ];

      const baseColor = colors[Math.floor(Math.random() * colors.length)];

      // 1. Ray Burst
      const numRays = 12 + Math.floor(Math.random() * 8);
      const baseSpeed = 1.8 + Math.random() * 3.5;
      for (let i = 0; i < numRays; i++) {
        const angle = (i / numRays) * Math.PI * 2 + (Math.random() * 0.15 - 0.075);
        const speed = baseSpeed * (0.75 + Math.random() * 0.5);
        particles.push({
          id: `${Date.now()}_ray_${i}_${Math.random()}`,
          type: 'ray',
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 1.2 + Math.random() * 1.8,
          color: baseColor,
          alpha: 1.0,
          decay: 0.012 + Math.random() * 0.015,
        });
      }

      // 2. Expanding Wireframe Rings
      const numRings = 1 + Math.floor(Math.random() * 2);
      for (let r = 0; r < numRings; r++) {
        particles.push({
          id: `${Date.now()}_ring_${r}_${Math.random()}`,
          type: 'ring',
          x: cx,
          y: cy,
          vx: 0,
          vy: 0,
          size: 1,
          maxSize: 50 + Math.random() * 70 + r * 25,
          color: baseColor,
          alpha: 0.85,
          decay: 0.011 + Math.random() * 0.007,
          dashed: Math.random() > 0.4,
        });
      }

      // 3. Typographical spinning crosshairs
      const numCrosses = 3 + Math.floor(Math.random() * 4);
      for (let c = 0; c < numCrosses; c++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.8 + Math.random() * 2.0;
        particles.push({
          id: `${Date.now()}_cross_${c}_${Math.random()}`,
          type: 'cross',
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.4,
          size: 5 + Math.random() * 5,
          color: baseColor,
          alpha: 0.8,
          decay: 0.009 + Math.random() * 0.009,
          rotation: Math.random() * Math.PI,
          rotSpeed: (Math.random() - 0.5) * 0.06,
        });
      }

      // 4. Decaying Editorial Telemetry Label
      const labelPool = [
        `[BURST.PRTC_01]`,
        `GRID.ELEV_01`,
        `CHAMBER.WINNER`,
        `X_POS: ${Math.floor(cx)} // Y_POS: ${Math.floor(cy)}`,
        `SYS.STATUS_ROYALE`,
        `FRAME.SYNCHRONIZED`,
        `SECTOR_1_SECURED`,
        `TELEMETRY: STABLE`,
      ];
      const selectedLabel = labelPool[Math.floor(Math.random() * labelPool.length)];
      particles.push({
        id: `${Date.now()}_label_${Math.random()}`,
        type: 'label',
        x: cx + (Math.random() * 20 - 10),
        y: cy - 20,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -0.5 - Math.random() * 0.3,
        size: 9,
        color: '#FFFFFF',
        alpha: 0.9,
        decay: 0.011,
        label: selectedLabel,
      });
    };

    // Auto-spawn fireworks
    let lastSpawnTime = 0;
    const spawnInterval = 1400; // milliseconds

    const handleCanvasClick = (e: MouseEvent) => {
      spawnBurst(e.clientX, e.clientY);
    };
    window.addEventListener('mousedown', handleCanvasClick);

    // Initial bursts
    const initTimer = setTimeout(() => {
      if (canvas) {
        spawnBurst(canvas.width * 0.25, canvas.height * 0.3);
        spawnBurst(canvas.width * 0.75, canvas.height * 0.25);
      }
    }, 300);

    const updateAndDraw = (timestamp: number) => {
      if (!ctx || !canvas) return;

      // Draw premium editorial dark canvas backing trail
      ctx.fillStyle = 'rgba(10, 10, 10, 0.2)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      if (timestamp - lastSpawnTime > spawnInterval) {
        const randomX = canvas.width * (0.15 + Math.random() * 0.7);
        const randomY = canvas.height * (0.15 + Math.random() * 0.5);
        spawnBurst(randomX, randomY);
        lastSpawnTime = timestamp;
      }

      particles = particles.filter(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;

        if (p.alpha <= 0) return false;

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.strokeStyle = p.color;
        ctx.fillStyle = p.color;
        ctx.lineWidth = 1;

        if (p.type === 'ray') {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 3);
          ctx.stroke();
        } else if (p.type === 'ring') {
          p.size += (p.maxSize! - p.size) * 0.12;
          if (p.dashed) {
            ctx.setLineDash([2, 4]);
          }
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.type === 'cross') {
          p.rotation = (p.rotation || 0) + (p.rotSpeed || 0.02);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.font = `${p.size}px monospace`;
          ctx.fillText('+', -p.size / 2, p.size / 2 - 1);
        } else if (p.type === 'label') {
          ctx.font = `8px monospace`;
          ctx.fillText(p.label || '', p.x, p.y);
          ctx.strokeStyle = 'rgba(255,255,255,0.12)';
          ctx.beginPath();
          ctx.moveTo(p.x - 3, p.y + 3);
          ctx.lineTo(p.x + 25, p.y + 3);
          ctx.stroke();
        }

        ctx.restore();
        return true;
      });

      animationFrameId = requestAnimationFrame(updateAndDraw);
    };

    animationFrameId = requestAnimationFrame(updateAndDraw);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousedown', handleCanvasClick);
      clearTimeout(initTimer);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 pointer-events-auto z-0 cursor-crosshair"
    />
  );
}

export default function VictoryScreen() {
  const {
    matchEliminations,
    matchDamageDealt,
    matchDamageTaken,
    matchTimeSurvived,
    matchEvents,
    setScreen
  } = useGameStore();

  const mins = Math.floor(matchTimeSurvived / 60);
  const secs = matchTimeSurvived % 60;

  // XP calculation (fully aligned with SupabaseMockService.saveMatch)
  const placementXp = 2400; // (25 - 1) * 100
  const victoryXp = 1000;
  const elimsXp = matchEliminations * 150;
  const totalXpGained = placementXp + victoryXp + elimsXp;

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#F5F5F5] flex flex-col justify-center items-center relative overflow-hidden select-none font-sans">
      <style>{`
        @keyframes editorialSlowPan {
          0% { transform: scale(1.06) translate(-20px, -15px) rotate(-1deg); }
          50% { transform: scale(1.01) translate(20px, 15px) rotate(1deg); }
          100% { transform: scale(1.06) translate(-20px, -15px) rotate(-1deg); }
        }
        .editorial-pan {
          animation: editorialSlowPan 24s infinite ease-in-out;
        }
      `}</style>

      {/* Celebratory Firework Interactive Vector Canvas */}
      <EditorialCelebrationCanvas />

      {/* Background Graphic Elements - Editorial Wireframe Circles with slow pan animation */}
      <div className="absolute top-0 right-0 w-2/3 h-full opacity-10 pointer-events-none z-0 overflow-hidden">
        <div className="editorial-pan w-full h-full relative">
          <div className="absolute top-[-15%] right-[-15%] w-[900px] h-[900px] border border-[#F5F5F5] rounded-full"></div>
          <div className="absolute top-[5%] right-[5%] w-[700px] h-[700px] border border-[#F5F5F5] rounded-full"></div>
          <div className="absolute top-[25%] right-[25%] w-[500px] h-[500px] border border-dashed border-[#F5F5F5]/60 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#F5F5F5]/30 to-transparent"></div>
        </div>
      </div>

      <div className="z-10 max-w-xl w-full border border-white border-opacity-10 bg-white/[0.02] p-12 text-center relative rounded-none backdrop-blur-md">

        
        {/* Minimal Trophy Icon Badge */}
        <div className="w-16 h-16 mx-auto mb-8 bg-white flex items-center justify-center text-black">
          <Trophy className="w-8 h-8" />
        </div>

        <h2 className="text-sm italic font-serif tracking-widest text-white/60 mb-2 uppercase">
          Mission Accomplished
        </h2>
        <h1 className="text-4xl font-black tracking-tighter text-white leading-none uppercase font-sans">
          VICTORY ROYALE
        </h1>
        <p className="text-[10px] text-white/40 font-mono tracking-widest uppercase mt-3 mb-10">
          LAST STANDING SURVIVOR ELIGIBLE
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div className="border border-white/10 bg-white/[0.01] p-5 rounded-none text-center">
            <div className="text-white/40 text-[9px] font-mono tracking-wider mb-2 uppercase">PLACEMENT</div>
            <div className="text-4xl font-black font-serif italic text-white">01</div>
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
          victoryXp={victoryXp}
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
          id="btn-victory-return"
          onClick={() => setScreen('lobby')}
          className="w-full bg-white text-black hover:bg-opacity-90 font-serif font-black py-4 px-8 rounded-none transition flex items-center justify-center gap-3 cursor-pointer tracking-widest uppercase text-xs"
        >
          <RefreshCw className="w-4 h-4 text-black animate-spin" style={{ animationDuration: '6s' }} />
          Return to Lobby
        </button>

      </div>
    </div>
  );
}

