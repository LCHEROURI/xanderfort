import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../state/useGameStore';
import { MAP_ZONES, STORM_PHASES } from '../data/gameData';
import { ArrowUp, Keyboard, MousePointer, Info } from 'lucide-react';
import InventoryPanel from '../components/InventoryPanel';

export default function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Zustand States
  const {
    playerHealth,
    playerPosition,
    playerRotation,
    playerGliding,
    playerDropped,
    playerIsSprinting,
    bots,
    chests,
    groundLoot,
    projectiles,
    covers,
    stormRadius,
    stormCenter,
    stormPhase,
    activeWeaponSlot,
    playerInventory,
    gameTick,
    triggerShoot,
    triggerReload,
    pickupGroundLoot,
    openChest,
    placeCover,
    switchActiveSlot,
    playerMaterialEnergy,
    upgradeWeapon
  } = useGameStore();

  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [nearestInteraction, setNearestInteraction] = useState<{ id: string; type: 'chest' | 'ground_loot'; label: string } | null>(null);
  const [nearestBench, setNearestBench] = useState<any | null>(null);

  // Keep control keys tracked locally
  const controlsRef = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
    jump: false,
    sprint: false
  });

  // Keep mouse rotation tracked
  const mouseRotationRef = useRef(0); // yaw angle
  const shootThrottleRef = useRef<number>(0);

  // Initialize Three.js scene elements
  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // 1. Create Scene & Renderer
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#030712'); // matching slate-950 background
    scene.fog = new THREE.FogExp2('#030712', 0.0035);

    const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: false
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = false; // keep clean fast low-poly look without shadow heavy math

    // Post-processing setup for Storm Edge Distortion Shader
    const renderTarget = new THREE.WebGLRenderTarget(width, height);
    const postScene = new THREE.Scene();
    const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quadGeo = new THREE.PlaneGeometry(2, 2);

    const postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: renderTarget.texture },
        uTime: { value: 0 },
        uStormIntensity: { value: 0 }
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uTime;
        uniform float uStormIntensity;
        varying vec2 vUv;

        void main() {
          vec2 uv = vUv;
          
          // Calculate distance from center of the screen
          float distFromCenter = distance(uv, vec2(0.5));
          
          // Edge mask (vignette shape)
          float vignette = smoothstep(0.25, 0.65, distFromCenter);
          
          // Wave distortion at screen edges, scaling with storm intensity and vignette
          // Ripples travel in sine waves over time
          float waveX = sin(uv.y * 15.0 + uTime * 6.0) * 0.015 * uStormIntensity * vignette;
          float waveY = cos(uv.x * 15.0 + uTime * 6.0) * 0.015 * uStormIntensity * vignette;
          vec2 distortedUv = uv + vec2(waveX, waveY);
          
          // Ensure UVs are clamped to valid range [0, 1] to avoid sampling edge artifacts
          distortedUv = clamp(distortedUv, vec2(0.001), vec2(0.999));

          // Chromatic Aberration offset
          vec2 redOffset = vec2(0.008, 0.0) * uStormIntensity * vignette;
          vec2 blueOffset = vec2(-0.008, 0.0) * uStormIntensity * vignette;
          
          vec2 redUv = clamp(distortedUv + redOffset, vec2(0.001), vec2(0.999));
          vec2 blueUv = clamp(distortedUv + blueOffset, vec2(0.001), vec2(0.999));

          float r = texture2D(tDiffuse, redUv).r;
          float g = texture2D(tDiffuse, distortedUv).g;
          float b = texture2D(tDiffuse, blueUv).b;
          vec3 texColor = vec3(r, g, b);

          // Neon purple / pink plasma glow at the screen edges
          vec3 stormColor = vec3(0.388, 0.400, 0.945); // #6366f1 (Indigo/Violet)
          vec3 plasmaColor = vec3(0.85, 0.15, 0.65); // Hot Pink plasma highlight
          
          float pulse = 1.0 + 0.2 * sin(uTime * 10.0);
          float glowFactor = vignette * uStormIntensity * pulse;
          
          // Pulse between indigo and hot pink
          vec3 activePlasma = mix(stormColor, plasmaColor, 0.5 + 0.5 * sin(uTime * 4.0));
          
          // Mix core scene color with storm edge glow
          vec3 finalColor = mix(texColor, activePlasma, glowFactor * 0.75);
          
          // Microscopic radiation fuzz static crackle
          float noise = fract(sin(dot(uv * uTime, vec2(12.9898, 78.233))) * 43758.5453);
          finalColor += vec3(noise * 0.035 * uStormIntensity * vignette);

          // Subtle contrast / saturation punch when in the storm
          if (uStormIntensity > 0.0) {
            // Desaturate slightly inside intense storm for cinematic tension
            float luma = dot(finalColor, vec3(0.299, 0.587, 0.114));
            finalColor = mix(finalColor, vec3(luma), uStormIntensity * 0.15);
          }

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
      depthWrite: false,
      depthTest: false
    });

    const quad = new THREE.Mesh(quadGeo, postMaterial);
    postScene.add(quad);

    let currentStormIntensity = 0;

    // 2. Add Lighting
    const ambientLight = new THREE.AmbientLight('#ffffff', 0.5);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight('#3b82f6', 1.2); // sky light
    sunLight.position.set(100, 150, 50);
    scene.add(sunLight);

    const warmLight = new THREE.DirectionalLight('#ca8a04', 0.4); // island ground glow
    warmLight.position.set(-80, 50, -80);
    scene.add(warmLight);

    // 3. Create Island Terrain plane
    const mapExtent = 200;
    const islandGeo = new THREE.CylinderGeometry(mapExtent, mapExtent, 2, 64);
    const islandMat = new THREE.MeshLambertMaterial({ color: '#14532d' }); // rich deep forest green
    const island = new THREE.Mesh(islandGeo, islandMat);
    island.position.y = -1; // sit under y=0 plane
    scene.add(island);

    // Deep ocean plane surrounding island
    const oceanGeo = new THREE.PlaneGeometry(3000, 3000);
    const oceanMat = new THREE.MeshLambertMaterial({ color: '#020617' });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -1.2;
    scene.add(ocean);

    // 4. Spawn Zone Landmark Visualizer Meshes
    const landmarkGroup = new THREE.Group();
    scene.add(landmarkGroup);

    MAP_ZONES.forEach((zone) => {
      // Draw colored marker for zone center
      const zoneGeo = new THREE.CylinderGeometry(zone.radius, zone.radius, 0.1, 32);
      const zoneMat = new THREE.MeshBasicMaterial({ 
        color: zone.color, 
        transparent: true, 
        opacity: 0.1,
        depthWrite: false
      });
      const zonePlane = new THREE.Mesh(zoneGeo, zoneMat);
      zonePlane.position.set(zone.x, 0.02, zone.z);
      landmarkGroup.add(zonePlane);

      // Custom themed Landmark buildings/shapes
      if (zone.name === 'Forest Area') {
        // Render 15 simple low-poly cone trees
        for (let i = 0; i < 15; i++) {
          const treeGroup = new THREE.Group();
          const trunkGeo = new THREE.CylinderGeometry(0.4, 0.5, 3, 5);
          const trunkMat = new THREE.MeshLambertMaterial({ color: '#78350f' });
          const trunk = new THREE.Mesh(trunkGeo, trunkMat);
          trunk.position.y = 1.5;
          treeGroup.add(trunk);

          const leavesGeo = new THREE.ConeGeometry(2, 5, 5);
          const leavesMat = new THREE.MeshLambertMaterial({ color: '#166534' });
          const leaves = new THREE.Mesh(leavesGeo, leavesMat);
          leaves.position.y = 4.5;
          treeGroup.add(leaves);

          const angle = Math.random() * Math.PI * 2;
          const dist = Math.random() * zone.radius * 0.75;
          treeGroup.position.set(zone.x + Math.cos(angle) * dist, 0, zone.z + Math.sin(angle) * dist);
          landmarkGroup.add(treeGroup);
        }
      } else if (zone.name === 'Restaurant District') {
        // Render blocky diners and umbrellas
        for (let i = 0; i < 4; i++) {
          const dinerGroup = new THREE.Group();
          const baseGeo = new THREE.BoxGeometry(7, 4, 7);
          const baseMat = new THREE.MeshLambertMaterial({ color: '#ef4444' }); // Red panels
          const base = new THREE.Mesh(baseGeo, baseMat);
          base.position.y = 2;
          dinerGroup.add(base);

          const roofGeo = new THREE.BoxGeometry(8.5, 1, 8.5);
          const roofMat = new THREE.MeshLambertMaterial({ color: '#ffffff' }); // white roof
          const roof = new THREE.Mesh(roofGeo, roofMat);
          roof.position.y = 4.5;
          dinerGroup.add(roof);

          const angle = (i * Math.PI) / 2 + Math.random() * 0.4;
          const dist = 14 + Math.random() * 6;
          dinerGroup.position.set(zone.x + Math.cos(angle) * dist, 0, zone.z + Math.sin(angle) * dist);
          landmarkGroup.add(dinerGroup);
        }
      } else if (zone.name === 'Motel Area') {
        // Central Motel Pool
        const poolGeo = new THREE.BoxGeometry(16, 0.1, 10);
        const poolMat = new THREE.MeshLambertMaterial({ color: '#06b6d4' }); // beautiful pool blue
        const pool = new THREE.Mesh(poolGeo, poolMat);
        pool.position.set(zone.x, 0.05, zone.z);
        landmarkGroup.add(pool);

        // Simple cabins around pool
        for (let i = 0; i < 6; i++) {
          const cabinGeo = new THREE.BoxGeometry(4, 3.5, 4);
          const cabinMat = new THREE.MeshLambertMaterial({ color: '#7c3aed' }); // Purple theme
          const cabin = new THREE.Mesh(cabinGeo, cabinMat);
          
          const angle = (i * Math.PI * 2) / 6;
          cabin.position.set(zone.x + Math.cos(angle) * 14, 1.75, zone.z + Math.sin(angle) * 14);
          landmarkGroup.add(cabin);
        }
      } else if (zone.name === 'Farm Zone') {
        // Silo tower cylinder
        const siloGeo = new THREE.CylinderGeometry(4, 4, 14, 8);
        const siloMat = new THREE.MeshLambertMaterial({ color: '#ca8a04' });
        const silo = new THREE.Mesh(siloGeo, siloMat);
        silo.position.set(zone.x, 7, zone.z);
        landmarkGroup.add(silo);

        const capGeo = new THREE.SphereGeometry(4, 8, 8, 0, Math.PI*2, 0, Math.PI/2);
        const capMat = new THREE.MeshLambertMaterial({ color: '#b45309' });
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(zone.x, 14, zone.z);
        landmarkGroup.add(cap);

        // Scattered haystacks
        for (let i = 0; i < 10; i++) {
          const hayGeo = new THREE.CylinderGeometry(1.5, 1.8, 1.8, 5);
          const hayMat = new THREE.MeshLambertMaterial({ color: '#fbbf24' }); // hay gold
          const hay = new THREE.Mesh(hayGeo, hayMat);
          const angle = Math.random() * Math.PI * 2;
          const dist = 12 + Math.random() * 20;
          hay.position.set(zone.x + Math.cos(angle) * dist, 0.9, zone.z + Math.sin(angle) * dist);
          landmarkGroup.add(hay);
        }
      } else if (zone.name === 'Small City Block') {
        // 5 Grey Office Buildings
        const buildColors = ['#475569', '#334155', '#1e293b', '#64748b'];
        for (let i = 0; i < 5; i++) {
          const bH = 12 + i * 4;
          const bGeo = new THREE.BoxGeometry(6, bH, 6);
          const bMat = new THREE.MeshLambertMaterial({ color: buildColors[i % buildColors.length] });
          const building = new THREE.Mesh(bGeo, bMat);
          
          const angle = (i * Math.PI * 2) / 5;
          const dist = 12;
          building.position.set(zone.x + Math.cos(angle) * dist, bH / 2, zone.z + Math.sin(angle) * dist);
          landmarkGroup.add(building);
        }
      } else if (zone.name === 'Beach Landing Area') {
        // Golden beach planes and simple palm tree stems
        for (let i = 0; i < 6; i++) {
          const tree = new THREE.Group();
          const stemGeo = new THREE.CylinderGeometry(0.2, 0.35, 5, 4);
          const stemMat = new THREE.MeshLambertMaterial({ color: '#d97706' });
          const stem = new THREE.Mesh(stemGeo, stemMat);
          stem.rotation.z = 0.15; // bent slightly
          stem.position.y = 2.5;
          tree.add(stem);

          // palm top
          const topGeo = new THREE.SphereGeometry(1.5, 4, 4);
          const topMat = new THREE.MeshLambertMaterial({ color: '#047857' });
          const top = new THREE.Mesh(topGeo, topMat);
          top.position.set(-0.4, 5, 0);
          tree.add(top);

          const angle = (i * Math.PI * 2) / 6 + Math.random() * 0.2;
          tree.position.set(zone.x + Math.cos(angle) * 15, 0, zone.z + Math.sin(angle) * 15);
          landmarkGroup.add(tree);
        }
      } else if (zone.name === 'Mountain Lookout') {
        // High grey mountain cone
        const peakGeo = new THREE.ConeGeometry(24, 35, 8);
        const peakMat = new THREE.MeshLambertMaterial({ color: '#374151' });
        const peak = new THREE.Mesh(peakGeo, peakMat);
        peak.position.set(zone.x, 17, zone.z);
        landmarkGroup.add(peak);

        // Snow top
        const snowGeo = new THREE.ConeGeometry(8, 12, 8);
        const snowMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
        const snow = new THREE.Mesh(snowGeo, snowMat);
        snow.position.set(zone.x, 28.5, zone.z);
        landmarkGroup.add(snow);
      } else if (zone.name === 'Hidden Bunker') {
        // Subterranean steel base structure dome
        const baseGeo = new THREE.SphereGeometry(6, 8, 8, 0, Math.PI*2, 0, Math.PI/2);
        const baseMat = new THREE.MeshLambertMaterial({ color: '#0f172a' }); // dark steel
        const bunker = new THREE.Mesh(baseGeo, baseMat);
        bunker.position.set(zone.x, 0, zone.z);
        landmarkGroup.add(bunker);

        // hatch hatch
        const hatchGeo = new THREE.CylinderGeometry(2, 2, 0.4, 8);
        const hatchMat = new THREE.MeshLambertMaterial({ color: '#ef4444' }); // bright red lock hatch
        const hatch = new THREE.Mesh(hatchGeo, hatchMat);
        hatch.position.set(zone.x, 2.5, zone.z);
        landmarkGroup.add(hatch);
      }
    });

    // 5. Build Glowing Storm wall representation
    const stormGeo = new THREE.CylinderGeometry(1, 1, 300, 48, 1, true);
    const stormMat = new THREE.MeshBasicMaterial({
      color: '#6366f1', // glowing neon violet
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const stormMesh = new THREE.Mesh(stormGeo, stormMat);
    scene.add(stormMesh);

    // 5b. Spawn Upgrade Benches in the World
    const benchesGroup = new THREE.Group();
    scene.add(benchesGroup);

    const activeBenches = [
      { id: 'bench_forest', name: 'Forest Tech Station', x: -45, z: -45 },
      { id: 'bench_city', name: 'City Calibration Grid', x: 75, z: 75 },
      { id: 'bench_motel', name: 'Motel Workshop Depot', x: 15, z: -95 },
      { id: 'bench_restaurant', name: 'District Energy Lab', x: -95, z: 45 }
    ];

    activeBenches.forEach(bench => {
      const benchGroup = new THREE.Group();
      benchGroup.position.set(bench.x, 0, bench.z);

      // Heavy rectangular metal stand base
      const baseGeo = new THREE.BoxGeometry(2.4, 0.5, 1.4);
      const baseMat = new THREE.MeshLambertMaterial({ color: '#334155' }); // slate metal
      const baseMesh = new THREE.Mesh(baseGeo, baseMat);
      baseMesh.position.y = 0.25;
      benchGroup.add(baseMesh);

      // Diagnostic screen backing plate (upright, tilted slightly)
      const plateGeo = new THREE.BoxGeometry(2.0, 1.4, 0.25);
      const plateMat = new THREE.MeshLambertMaterial({ color: '#1e293b' }); // dark slate plate
      const plateMesh = new THREE.Mesh(plateGeo, plateMat);
      plateMesh.position.set(0, 1.1, -0.4);
      plateMesh.rotation.x = -0.15; // tilt back
      benchGroup.add(plateMesh);

      // Glowing hologram projector/display screen
      const screenGeo = new THREE.BoxGeometry(1.6, 1.0, 0.05);
      const screenMat = new THREE.MeshBasicMaterial({ color: '#a855f7' }); // neon purple glow screen
      const screenMesh = new THREE.Mesh(screenGeo, screenMat);
      screenMesh.position.set(0, 1.1, -0.27);
      screenMesh.rotation.x = -0.15;
      benchGroup.add(screenMesh);

      // Floating holographic upgrade energy core above the bench!
      const coreGeo = new THREE.OctahedronGeometry(0.3, 0);
      const coreMat = new THREE.MeshBasicMaterial({ color: '#c084fc' }); // glowing purple crystal
      const coreMesh = new THREE.Mesh(coreGeo, coreMat);
      coreMesh.position.set(0, 2.2, 0);
      coreMesh.name = 'energyCore';
      benchGroup.add(coreMesh);

      // Add a cool circular landing pad glow ring on the floor
      const ringGeo = new THREE.RingGeometry(1.5, 1.6, 16);
      const ringMat = new THREE.MeshBasicMaterial({ color: '#a855f7', side: THREE.DoubleSide });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.02;
      benchGroup.add(ringMesh);

      benchesGroup.add(benchGroup);
    });

    // 6. Dynamic entities cache
    const botMeshesMap = new Map<string, THREE.Mesh>();
    const chestMeshesMap = new Map<string, THREE.Group>();
    const lootMeshesMap = new Map<string, THREE.Group>();
    const projectileMeshesMap = new Map<string, THREE.Mesh>();
    const coverMeshesMap = new Map<string, THREE.Mesh>();

    // 7. Render Player Capsule Mesh
    const playerGroup = new THREE.Group();
    scene.add(playerGroup);

    // Player capsule
    const capsuleGeo = new THREE.CapsuleGeometry(0.6, 1.4, 4, 8);
    // Custom suit color based on active store outfit
    const playerSuitColor = '#10b981'; // Vanguard default emerald
    const capsuleMat = new THREE.MeshLambertMaterial({ color: playerSuitColor });
    const capsuleMesh = new THREE.Mesh(capsuleGeo, capsuleMat);
    capsuleMesh.position.y = 1.1; // stand up
    playerGroup.add(capsuleMesh);

    // Visor details
    const visorGeo = new THREE.BoxGeometry(0.8, 0.25, 0.5);
    const visorMat = new THREE.MeshBasicMaterial({ color: '#38bdf8' }); // glowing visor sky blue
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 1.6, -0.45);
    playerGroup.add(visor);

    // Glider Wings mesh (only visible during gliding drops!)
    const gliderGroup = new THREE.Group();
    const wingGeo = new THREE.BoxGeometry(5.5, 0.08, 1.5);
    const wingMat = new THREE.MeshLambertMaterial({ color: '#4f46e5' }); // dark indigo glider
    const wing = new THREE.Mesh(wingGeo, wingMat);
    gliderGroup.add(wing);
    // struts
    const strutGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.8);
    const strutMat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    const strut1 = new THREE.Mesh(strutGeo, strutMat);
    strut1.position.set(-1.2, -0.9, 0);
    strut1.rotation.z = -0.3;
    gliderGroup.add(strut1);

    const strut2 = new THREE.Mesh(strutGeo, strutMat);
    strut2.position.set(1.2, -0.9, 0);
    strut2.rotation.z = 0.3;
    gliderGroup.add(strut2);

    gliderGroup.position.set(0, 2.8, 0);
    playerGroup.add(gliderGroup);

    // 8. Dynamic Animation Render loop
    let lastTime = performance.now();
    let animationFrameId: number;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000); // delta in secs capped to 50ms
      lastTime = now;

      // Deduct shooter recharge throttle
      if (shootThrottleRef.current > 0) {
        shootThrottleRef.current -= dt;
      }

      // Execute Central Zustand State engine Tick
      gameTick(dt, controlsRef.current);

      // Read current state values after tick calculation
      const state = useGameStore.getState();

      if (state.currentScreen !== 'drop' && state.currentScreen !== 'playing') {
        // Exit game loop if game ended/returned to lobby
        return;
      }

      // Sync Player mesh position and yaw angle rotation
      const [px, py, pz] = state.playerPosition;
      playerGroup.position.set(px, py, pz);
      playerGroup.rotation.y = state.playerRotation;

      // Glider visibility toggle
      gliderGroup.visible = state.playerGliding;

      // Sync Storm Wall Cylinder dimensions
      stormMesh.position.set(state.stormCenter[0], 0, state.stormCenter[1]);
      stormMesh.scale.set(state.stormRadius, 1, state.stormRadius);

      // Render & Sync Bots
      state.bots.forEach((bot) => {
        let bMesh = botMeshesMap.get(bot.id);
        if (!bMesh) {
          // Create new visual bot capsule mesh
          const bGeo = new THREE.CapsuleGeometry(0.55, 1.3, 4, 8);
          const bMat = new THREE.MeshLambertMaterial({ color: bot.color });
          bMesh = new THREE.Mesh(bGeo, bMat);
          scene.add(bMesh);
          botMeshesMap.set(bot.id, bMesh);

          // Give bots small laser visors
          const bVisGeo = new THREE.BoxGeometry(0.7, 0.2, 0.4);
          const bVisMat = new THREE.MeshBasicMaterial({ color: '#ef4444' }); // red visor
          const bVisor = new THREE.Mesh(bVisGeo, bVisMat);
          bVisor.position.set(0, 0.6, -0.35);
          bVisor.name = 'visor';
          bMesh.add(bVisor);
        }

        // Apply position
        bMesh.position.set(bot.x, bot.y + 0.95, bot.z);
        bMesh.rotation.y = bot.angle;

        // Visual death representation (capsule flat on ground)
        if (bot.state === 'dead') {
          bMesh.rotation.x = Math.PI / 2;
          bMesh.position.y = 0.2;
          // semi-transparent
          if (Array.isArray(bMesh.material)) {
            bMesh.material.forEach(m => { m.transparent = true; m.opacity = 0.35; });
          } else {
            bMesh.material.transparent = true;
            bMesh.material.opacity = 0.35;
          }
        } else {
          bMesh.rotation.x = 0;
          if (!Array.isArray(bMesh.material)) {
            bMesh.material.transparent = false;
            bMesh.material.opacity = 1.0;
          }
        }
      });

      // Remove meshes for non-existent bots (clean cache)
      const stateBotIds = new Set(state.bots.map(b => b.id));
      botMeshesMap.forEach((mesh, id) => {
        if (!stateBotIds.has(id)) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach(m => m.dispose());
          else mesh.material.dispose();
          botMeshesMap.delete(id);
        }
      });

      // Render & Sync Chest Boxes
      state.chests.forEach((chest) => {
        let chestGroup = chestMeshesMap.get(chest.id);
        if (!chestGroup) {
          chestGroup = new THREE.Group();
          
          // bottom container cube
          const boxGeo = new THREE.BoxGeometry(1.6, 0.8, 1.2);
          const boxMat = new THREE.MeshLambertMaterial({ color: '#ea580c' }); // glowing golden orange chest
          const box = new THREE.Mesh(boxGeo, boxMat);
          box.position.y = 0.4;
          chestGroup.add(box);

          // lock gold cube
          const lockGeo = new THREE.BoxGeometry(0.3, 0.3, 0.1);
          const lockMat = new THREE.MeshLambertMaterial({ color: '#eab308' });
          const lock = new THREE.Mesh(lockGeo, lockMat);
          lock.position.set(0, 0.4, -0.61);
          chestGroup.add(lock);

          // rotating lid group
          const lidGroup = new THREE.Group();
          const lidGeo = new THREE.BoxGeometry(1.6, 0.3, 1.2);
          const lidMat = new THREE.MeshLambertMaterial({ color: '#ca8a04' });
          const lid = new THREE.Mesh(lidGeo, lidMat);
          lid.position.set(0, 0.15, 0); // offset center
          lidGroup.add(lid);
          lidGroup.name = 'lid';
          lidGroup.position.set(0, 0.8, 0);
          chestGroup.add(lidGroup);

          chestGroup.position.set(chest.x, chest.y, chest.z);
          scene.add(chestGroup);
          chestMeshesMap.set(chest.id, chestGroup);
        }

        // Animate lid rotating open if chest was clicked
        const lid = chestGroup.getObjectByName('lid');
        if (lid) {
          if (chest.opened) {
            // rotate lid backward along X-axis
            lid.rotation.x = Math.min(Math.PI / 2.2, lid.rotation.x + dt * 4);
          } else {
            lid.rotation.x = 0;
          }
        }
      });

      // Render & Sync Ground Loot
      state.groundLoot.forEach((loot) => {
        let lootGroup = lootMeshesMap.get(loot.id);
        if (!lootGroup && loot.item) {
          lootGroup = new THREE.Group();
          
          // Color code floating shape by item rarity or consumable status
          const isWeapon = loot.item.type === 'weapon';
          const rarityColor = isWeapon ? loot.item.data.color : '#10b981';

          let itemMesh: THREE.Mesh;
          if (isWeapon) {
            // Weapon shape: simple rifle bar
            const bodyGeo = new THREE.BoxGeometry(1.1, 0.12, 0.25);
            const bodyMat = new THREE.MeshLambertMaterial({ color: rarityColor });
            itemMesh = new THREE.Mesh(bodyGeo, bodyMat);
          } else {
            // Consumable shape: small health/shield bottle cylinder
            const botGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.6, 6);
            const botMat = new THREE.MeshLambertMaterial({ color: loot.item.data.color });
            itemMesh = new THREE.Mesh(botGeo, botMat);
          }
          itemMesh.name = 'item';
          lootGroup.add(itemMesh);

          // Add a soft halo indicator on ground
          const haloGeo = new THREE.RingGeometry(0.6, 0.7, 8);
          const haloMat = new THREE.MeshBasicMaterial({ color: rarityColor, side: THREE.DoubleSide });
          const halo = new THREE.Mesh(haloGeo, haloMat);
          halo.rotation.x = -Math.PI / 2;
          halo.position.y = -0.38;
          lootGroup.add(halo);

          lootGroup.position.set(loot.x, loot.y + 0.3, loot.z);
          scene.add(lootGroup);
          lootMeshesMap.set(loot.id, lootGroup);
        }

        // Hover and spin visual logic
        if (lootGroup) {
          const itemMesh = lootGroup.getObjectByName('item');
          if (itemMesh) {
            itemMesh.rotation.y += dt * 1.5;
            itemMesh.position.y = Math.sin(now * 0.0035) * 0.12; // slow hovering bounce
          }
        }
      });

      // Despawn loot mesh if picked up
      const stateLootIds = new Set(state.groundLoot.map(l => l.id));
      lootMeshesMap.forEach((group, id) => {
        if (!stateLootIds.has(id)) {
          scene.remove(group);
          // recursive dispose geometry/materials
          group.traverse((node) => {
            if (node instanceof THREE.Mesh) {
              node.geometry.dispose();
              if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
              else node.material.dispose();
            }
          });
          lootMeshesMap.delete(id);
        }
      });

      // Render & Sync Temporary Covers/Structures (Wood walls and ramps)
      state.covers.forEach((c) => {
        let covMesh = coverMeshesMap.get(c.id);
        if (!covMesh) {
          if (c.type === 'wall') {
            const wGeo = new THREE.BoxGeometry(6.5, 4.5, 0.45);
            const wMat = new THREE.MeshLambertMaterial({ color: '#b45309' }); // rustic wooden brown
            covMesh = new THREE.Mesh(wGeo, wMat);
          } else {
            // ramp incline board
            const rGeo = new THREE.BoxGeometry(6.5, 0.25, 7.5);
            const rMat = new THREE.MeshLambertMaterial({ color: '#a1a1aa' }); // galvanized steel ramp
            covMesh = new THREE.Mesh(rGeo, rMat);
            // tilt ramp upwards
            covMesh.rotation.x = 0.55; // incline slope
          }

          covMesh.position.set(c.x, c.y + 2.0, c.z);
          covMesh.rotation.y = c.angle;
          scene.add(covMesh);
          coverMeshesMap.set(c.id, covMesh);
        }
      });

      // Clear expired structural covers
      const stateCoverIds = new Set(state.covers.map(c => c.id));
      coverMeshesMap.forEach((mesh, id) => {
        if (!stateCoverIds.has(id)) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach(m => m.dispose());
          else mesh.material.dispose();
          coverMeshesMap.delete(id);
        }
      });

      // Render Satisfying Laser Projectile Tracers
      state.projectiles.forEach((proj) => {
        let pMesh = projectileMeshesMap.get(proj.id);
        if (!pMesh) {
          // Yellow tracer for player, Red tracer for bots
          const color = proj.ownerId === 'player' ? '#eab308' : '#ef4444';
          const pGeo = new THREE.CylinderGeometry(0.08, 0.08, 2.8, 4);
          const pMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
          pMesh = new THREE.Mesh(pGeo, pMat);
          scene.add(pMesh);
          projectileMeshesMap.set(proj.id, pMesh);
        }

        // Position projectile tracer aligned to velocity vectors
        pMesh.position.set(proj.x, proj.y, proj.z);
        // Align tracer orientation to its velocity vector
        const velVec = new THREE.Vector3(proj.vx, proj.vy, proj.vz).normalize();
        pMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), velVec);
      });

      // Dispose expired projectiles
      const stateProjIds = new Set(state.projectiles.map(p => p.id));
      projectileMeshesMap.forEach((mesh, id) => {
        if (!stateProjIds.has(id)) {
          scene.remove(mesh);
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) mesh.material.forEach(m => m.dispose());
          else mesh.material.dispose();
          projectileMeshesMap.delete(id);
        }
      });

      // Camera position & orientation calculations
      if (state.deathCamActive) {
        // Find killer bot if alive
        const killerBot = state.deathCamKillerId ? state.bots.find(b => b.id === state.deathCamKillerId) : null;
        
        let lookTarget: THREE.Vector3;
        let targetCamX: number;
        let targetCamY: number;
        let targetCamZ: number;

        if (killerBot && killerBot.health > 0) {
          // Camera slowly orbits or chases the killer bot from a dramatic angle!
          const orbitAngle = now * 0.001; // slow rotation
          const orbitDist = 12;
          const orbitHeight = 5.5;

          targetCamX = killerBot.x + Math.sin(orbitAngle) * orbitDist;
          targetCamZ = killerBot.z + Math.cos(orbitAngle) * orbitDist;
          targetCamY = killerBot.y + orbitHeight;

          lookTarget = new THREE.Vector3(killerBot.x, killerBot.y + 1.2, killerBot.z);
        } else {
          // Killer is the Storm or is dead. Orbit around the player's final moments (deathPosition)
          const deathPos = state.deathPosition || [px, py, pz];
          const orbitAngle = now * 0.0015; // slow cinematic rotation
          const orbitDist = 8;
          const orbitHeight = 4.2;

          targetCamX = deathPos[0] + Math.sin(orbitAngle) * orbitDist;
          targetCamZ = deathPos[2] + Math.cos(orbitAngle) * orbitDist;
          targetCamY = deathPos[1] + orbitHeight;

          lookTarget = new THREE.Vector3(deathPos[0], deathPos[1] + 0.5, deathPos[2]);
        }

        // Interpolate camera position slowly for cinematic feel
        camera.position.x += (targetCamX - camera.position.x) * 0.08;
        camera.position.y += (targetCamY - camera.position.y) * 0.08;
        camera.position.z += (targetCamZ - camera.position.z) * 0.08;

        camera.lookAt(lookTarget);
      } else {
        // 3rd Person Over-shoulder Chase Camera Calculations
        const yaw = mouseRotationRef.current;
        // Camera distance from target
        const camDist = state.playerGliding ? 25 : 10;
        const camHeight = state.playerGliding ? 14 : 3.8;
        
        const targetCamX = px + Math.sin(yaw) * camDist;
        const targetCamZ = pz + Math.cos(yaw) * camDist;
        const targetCamY = py + camHeight;

        // Smooth camera interpolation (slerp)
        camera.position.x += (targetCamX - camera.position.x) * 0.15;
        camera.position.y += (targetCamY - camera.position.y) * 0.15;
        camera.position.z += (targetCamZ - camera.position.z) * 0.15;

        // Look slightly ahead over player shoulder
        const lookOffset = new THREE.Vector3(
          px - Math.sin(yaw) * 4,
          py + 1.2,
          pz - Math.cos(yaw) * 4
        );
        camera.lookAt(lookOffset);
      }

      // Calculate storm intensity based on active storm phase damage
      const currentPhaseRules = STORM_PHASES[state.stormPhase - 1] || STORM_PHASES[STORM_PHASES.length - 1];
      const stormDmg = currentPhaseRules ? currentPhaseRules.damage : 2;

      const playerDistSq = (px - state.stormCenter[0]) * (px - state.stormCenter[0]) + 
                            (pz - state.stormCenter[1]) * (pz - state.stormCenter[1]);
      const isOutsideStorm = playerDistSq > state.stormRadius * state.stormRadius;
      
      const inStorm = isOutsideStorm && state.playerDropped && !state.playerGliding && state.playerHealth > 0;
      
      const targetIntensity = inStorm ? Math.min(1.0, 0.25 + (stormDmg / 20.0) * 0.75) : 0.0;
      
      // Smooth interpolation over time (approx. 0.5s fade-in/fade-out)
      currentStormIntensity += (targetIntensity - currentStormIntensity) * Math.min(1.0, dt * 4.0);

      // Render Scene with custom post-processing shader path if active, or directly to screen if safe
      if (currentStormIntensity > 0.001) {
        renderer.setRenderTarget(renderTarget);
        renderer.render(scene, camera);
        renderer.setRenderTarget(null);

        // Update post-processing shader uniforms
        postMaterial.uniforms.uTime.value = now * 0.001;
        postMaterial.uniforms.uStormIntensity.value = currentStormIntensity;

        renderer.render(postScene, postCamera);
      } else {
        renderer.render(scene, camera);
      }

      // Animate upgrade bench energy cores
      if (benchesGroup) {
        benchesGroup.children.forEach(benchGroup => {
          const core = benchGroup.getObjectByName('energyCore');
          if (core) {
            core.rotation.y += dt * 2.0;
            core.rotation.x += dt * 1.0;
            core.position.y = 2.1 + Math.sin(now * 0.004) * 0.15;
          }
        });
      }

      // Compute nearest interaction (chests and ground loot in range)
      let nearestItem: { id: string; type: 'chest' | 'ground_loot'; label: string } | null = null;
      let minDist = 4.5; // interaction threshold distance units

      // Check chests
      state.chests.forEach((chest) => {
        if (chest.opened) return;
        const dist = Math.sqrt((chest.x - px)*(chest.x - px) + (chest.z - pz)*(chest.z - pz));
        if (dist < minDist) {
          minDist = dist;
          nearestItem = { id: chest.id, type: 'chest', label: 'Loot Chest' };
        }
      });

      // Check ground loot
      state.groundLoot.forEach((loot) => {
        const dist = Math.sqrt((loot.x - px)*(loot.x - px) + (loot.z - pz)*(loot.z - pz));
        if (dist < minDist && loot.item) {
          minDist = dist;
          nearestItem = { 
            id: loot.id, 
            type: 'ground_loot', 
            label: `${loot.item.data.name} (${loot.item.type.toUpperCase()})` 
          };
        }
      });

      setNearestInteraction(nearestItem);

      // Check upgrade bench proximity
      let nearBenchItem: any = null;
      let minBenchDist = 4.5;
      (state.upgradeBenches || []).forEach((bench) => {
        const dist = Math.sqrt((bench.x - px)*(bench.x - px) + (bench.z - pz)*(bench.z - pz));
        if (dist < minBenchDist) {
          minBenchDist = dist;
          nearBenchItem = bench;
        }
      });
      setNearestBench(nearBenchItem);

      // Loop
      animationFrameId = requestAnimationFrame(tick);
    };

    // Begin Loop
    tick();

    // Resize Callback
    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderTarget.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(containerRef.current);

    // Cleanup functions
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      renderer.dispose();
      islandMat.dispose();
      islandGeo.dispose();
      oceanMat.dispose();
      oceanGeo.dispose();
      stormMat.dispose();
      stormGeo.dispose();
      capsuleMat.dispose();
      capsuleGeo.dispose();
      visorMat.dispose();
      visorGeo.dispose();
      wingMat.dispose();
      wingGeo.dispose();
      strutMat.dispose();
      strutGeo.dispose();

      // Clean post-processing shader items
      renderTarget.dispose();
      quadGeo.dispose();
      postMaterial.dispose();
      
      // Clean dynamic lists
      botMeshesMap.forEach(m => scene.remove(m));
      chestMeshesMap.forEach(m => scene.remove(m));
      lootMeshesMap.forEach(m => scene.remove(m));
      projectileMeshesMap.forEach(m => scene.remove(m));
      coverMeshesMap.forEach(m => scene.remove(m));

      scene.remove(benchesGroup);
      benchesGroup.traverse((node) => {
        if (node instanceof THREE.Mesh) {
          node.geometry.dispose();
          if (Array.isArray(node.material)) node.material.forEach(m => m.dispose());
          else node.material.dispose();
        }
      });
    };
  }, [playerGliding, playerDropped]);

  // Handle Keyboard Controllers
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { key } = e;
      const lower = key.toLowerCase();

      // Check if typing in text inputs (none in match, but safe precaution)
      if (document.activeElement?.tagName === 'INPUT') return;

      if (lower === 'w') controlsRef.current.forward = true;
      if (lower === 's') controlsRef.current.backward = true;
      if (lower === 'a') controlsRef.current.left = true;
      if (lower === 'd') controlsRef.current.right = true;
      if (key === ' ') {
        e.preventDefault();
        // If not dropped yet, triggers drop!
        const state = useGameStore.getState();
        if (!state.playerDropped) {
          state.dropFromTransport();
        } else {
          controlsRef.current.jump = true;
        }
      }
      if (key === 'Shift') controlsRef.current.sprint = true;

      // Interaction trigger
      if (lower === 'e') {
        const state = useGameStore.getState();
        if (nearestInteraction) {
          if (nearestInteraction.type === 'chest') {
            openChest(nearestInteraction.id);
          } else if (nearestInteraction.type === 'ground_loot') {
            pickupGroundLoot(nearestInteraction.id);
          }
        }
      }

      // Hotkey slot selectors
      if (key === '1') switchActiveSlot(0);
      if (key === '2') switchActiveSlot(1);
      if (key === '3') switchActiveSlot(2);
      if (key === '4') switchActiveSlot(3);
      if (key === '5') switchActiveSlot(4);

      // Building Wall / Ramp
      if (lower === 'q') placeCover('wall');
      if (lower === 'r') placeCover('ramp');

      // Reloading manual trigger
      if (lower === 'e' && !nearestInteraction) {
        // e can also double tap or use R for building / reloading
      }
      if (lower === 'l') { // let l reload
        triggerReload();
      }

      // Inventory Panel toggle with TAB
      if (key === 'Tab') {
        e.preventDefault();
        setInventoryOpen(prev => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const { key } = e;
      const lower = key.toLowerCase();

      if (lower === 'w') controlsRef.current.forward = false;
      if (lower === 's') controlsRef.current.backward = false;
      if (lower === 'a') controlsRef.current.left = false;
      if (lower === 'd') controlsRef.current.right = false;
      if (key === ' ') controlsRef.current.jump = false;
      if (key === 'Shift') controlsRef.current.sprint = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [nearestInteraction, openChest, pickupGroundLoot, switchActiveSlot, placeCover, triggerReload]);

  // Handle Mouse look controls rotation & Shooting Triggers
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Rotate camera yaw based on horizontal screen drag movement
      // Sensitivity factor
      const sensitivity = 0.005;
      mouseRotationRef.current += e.movementX * sensitivity;
      
      // Update state rotation Yaw so movement vectors align correctly with mouse look direction
      useGameStore.setState({ playerRotation: mouseRotationRef.current });
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (e.button === 0) { // Left-click fires!
        const state = useGameStore.getState();
        if (shootThrottleRef.current <= 0 && state.playerDropped && !state.playerGliding) {
          triggerShoot();
          // Reset throttle according to weapon stats
          const activeItem = state.playerInventory[state.activeWeaponSlot];
          if (activeItem && activeItem.type === 'weapon') {
            shootThrottleRef.current = 1 / activeItem.data.fireRate;
          }
        }
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('mousemove', handleMouseMove);
      container.addEventListener('mousedown', handleMouseDown);
    }

    return () => {
      if (container) {
        container.removeEventListener('mousemove', handleMouseMove);
        container.removeEventListener('mousedown', handleMouseDown);
      }
    };
  }, [triggerShoot]);

  // Glider path drop shortcut click
  const handleOverlayDropClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const state = useGameStore.getState();
    if (!state.playerDropped) {
      state.dropFromTransport();
    }
  };

  return (
    <div 
      ref={containerRef} 
      className="relative w-full h-full bg-slate-950 overflow-hidden cursor-crosshair select-none flex items-center justify-center font-sans"
    >
      <canvas ref={canvasRef} className="absolute inset-0 outline-none block" />

      {/* Crosshair Dot (Centered in 3D Arena) */}
      {playerDropped && !playerGliding && playerHealth > 0 && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none flex flex-col items-center">
          {/* Custom tactical ring crosshair */}
          <div className="w-5 h-5 border border-indigo-400/40 rounded-full flex items-center justify-center relative scale-90">
            <div className="w-1 h-1 bg-indigo-400 rounded-full" />
            <div className="absolute top-0 w-0.5 h-1 bg-indigo-400" />
            <div className="absolute bottom-0 w-0.5 h-1 bg-indigo-400" />
            <div className="absolute left-0 w-1 h-0.5 bg-indigo-400" />
            <div className="absolute right-0 w-1 h-0.5 bg-indigo-400" />
          </div>
        </div>
      )}

      {/* Altitude Drop Guide overlay */}
      {!playerDropped && (
        <div 
          onClick={handleOverlayDropClick}
          className="absolute inset-0 bg-slate-950/20 backdrop-blur-[1px] hover:bg-slate-950/10 transition duration-150 flex items-center justify-center cursor-pointer pointer-events-auto"
        >
          <div className="text-center space-y-4 animate-pulse max-w-sm px-6 py-4 bg-slate-950/80 border border-slate-800 rounded-2xl">
            <ArrowUp className="w-8 h-8 text-indigo-400 mx-auto animate-bounce" />
            <div className="text-sm font-bold tracking-wider text-white uppercase font-mono">DEPLOYMENT GLIDER CABIN ACTIVE</div>
            <p className="text-[11px] text-slate-400 leading-normal">
              Click anywhere on the map screen or press <span className="text-white font-bold">[SPACE]</span> to launch glider jump over the zones.
            </p>
          </div>
        </div>
      )}

      {/* Prompt Interaction Banner (Floating near feet) */}
      {nearestInteraction && (
        <div className="absolute bottom-36 left-1/2 -translate-x-1/2 bg-slate-900/95 border-2 border-indigo-500/50 p-3 rounded-2xl flex items-center gap-3 shadow-xl backdrop-blur-md pointer-events-none">
          <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-sm font-mono">
            E
          </div>
          <div>
            <div className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-wider leading-none">INTERACT</div>
            <div className="text-xs font-bold text-slate-100 mt-0.5">{nearestInteraction.label}</div>
          </div>
        </div>
      )}

      {/* Quick Action Overlay Controls Helper */}
      <div className="absolute top-24 left-6 pointer-events-auto flex flex-col gap-2">
        <div className="bg-slate-900/80 backdrop-blur-md border border-slate-800 p-2.5 rounded-xl text-[10px] text-slate-400 max-w-xs leading-normal space-y-1 font-mono">
          <div className="text-indigo-400 font-bold text-xs flex items-center gap-1">
            <Keyboard className="w-3.5 h-3.5" /> CONTROLS MANUAL
          </div>
          <div className="grid grid-cols-2 gap-1 mt-1 text-[10px]">
            <div>WASD: Move</div>
            <div>Mouse: Look</div>
            <div>Click: Fire</div>
            <div>Shift: Sprint</div>
            <div>Space: Jump</div>
            <div>Tab: Backpack</div>
            <div>Q: Wood Wall</div>
            <div>R: Metal Ramp</div>
            <div>L: Reload Mag</div>
            <div>1-5: Slot switch</div>
          </div>
        </div>
      </div>

      {/* Inventory Panel Tab modal overlay */}
      {inventoryOpen && (
        <InventoryPanel onClose={() => setInventoryOpen(false)} />
      )}

      {/* Modular Weapon Upgrade Bench Overlay */}
      {nearestBench && (
        <div className="absolute right-6 top-24 w-80 bg-slate-950/95 border border-purple-500/40 rounded-2xl p-4 shadow-2xl backdrop-blur-md pointer-events-auto flex flex-col gap-3 font-mono text-xs text-white">
          {/* Header */}
          <div className="border-b border-slate-800 pb-2.5">
            <div className="text-purple-400 font-bold tracking-wider uppercase flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse" />
              UPGRADE BENCH DETECTED
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5 uppercase">
              {nearestBench.name}
            </div>
          </div>

          {/* Material Energy Tracker */}
          <div className="bg-slate-900/60 p-2 rounded-xl border border-slate-800">
            <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1">
              <span>MATERIAL ENERGY</span>
              <span className="font-bold text-purple-400">{Math.floor(playerMaterialEnergy)} / 100</span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-purple-500 transition-all duration-300" 
                style={{ width: `${playerMaterialEnergy}%` }}
              />
            </div>
          </div>

          {/* Currently Held Weapon Section */}
          {(() => {
            const activeItem = playerInventory[activeWeaponSlot];
            if (!activeItem || activeItem.type !== 'weapon') {
              return (
                <div className="text-center py-4 text-slate-400 text-[10px] leading-normal bg-slate-900/40 rounded-xl border border-dashed border-slate-800 p-3">
                  ⚠️ NO WEAPON ACTIVE IN HAND<br />
                  <span className="text-[9px] text-slate-500 mt-1 block">Equip a weapon (1-5 key) to proceed with custom upgrades.</span>
                </div>
              );
            }

            const weapon = activeItem.data;
            const nextDamage = weapon.damage + Math.max(3, Math.round(weapon.damage * 0.15));
            const nextReload = parseFloat(Math.max(0.4, weapon.reloadTime * 0.8).toFixed(1));
            const isReloadMaxed = nextReload === weapon.reloadTime;

            return (
              <div className="flex flex-col gap-3">
                {/* Weapon Banner */}
                <div className="p-2.5 rounded-xl bg-slate-900/40 border border-slate-800">
                  <div className="flex justify-between items-start">
                    <div>
                      <span 
                        className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded mr-1.5"
                        style={{ backgroundColor: `${weapon.color}20`, color: weapon.color, border: `1px solid ${weapon.color}40` }}
                      >
                        {weapon.rarity}
                      </span>
                      <span className="font-bold text-white text-xs">{weapon.name}</span>
                    </div>
                  </div>
                  {/* Core Stats Grid */}
                  <div className="grid grid-cols-2 gap-2 mt-2 pt-2 border-t border-slate-900 text-[10px] text-slate-400">
                    <div>DAMAGE: <span className="text-white font-bold">{weapon.damage}</span></div>
                    <div>RELOAD: <span className="text-white font-bold">{weapon.reloadTime}s</span></div>
                  </div>
                </div>

                {/* Upgrade 1: Damage */}
                <div className="flex flex-col gap-1.5 p-2 bg-slate-900/30 rounded-xl border border-slate-800">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>KINETIC MUZZLE (+15% DMG)</span>
                    <span>Cost: <strong className="text-purple-400">45 Energy</strong></span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-900/60 px-2 py-1.5 rounded-lg border border-slate-900 text-[10px]">
                    <div>Damage: <span className="text-slate-400 line-through">{weapon.damage}</span> → <span className="text-green-400 font-bold">{nextDamage}</span></div>
                    <button
                      disabled={playerMaterialEnergy < 45}
                      onClick={(e) => {
                        e.stopPropagation();
                        upgradeWeapon(activeWeaponSlot, 'damage', 45);
                      }}
                      className={`px-2 py-1 rounded text-[9px] font-bold uppercase transition ${
                        playerMaterialEnergy >= 45 
                          ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md active:scale-95 cursor-pointer' 
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {playerMaterialEnergy >= 45 ? 'Upgrade' : 'Locked'}
                    </button>
                  </div>
                </div>

                {/* Upgrade 2: Reload Time */}
                <div className="flex flex-col gap-1.5 p-2 bg-slate-900/30 rounded-xl border border-slate-800">
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>RAPID FEED CHAMBER (-20% TIME)</span>
                    <span>Cost: <strong className="text-purple-400">40 Energy</strong></span>
                  </div>
                  <div className="flex justify-between items-center bg-slate-900/60 px-2 py-1.5 rounded-lg border border-slate-900 text-[10px]">
                    <div>
                      Reload: {isReloadMaxed ? (
                        <span className="text-purple-400 font-bold">MAXED ({weapon.reloadTime}s)</span>
                      ) : (
                        <>
                          <span className="text-slate-400 line-through">{weapon.reloadTime}s</span> → <span className="text-green-400 font-bold">{nextReload}s</span>
                        </>
                      )}
                    </div>
                    <button
                      disabled={playerMaterialEnergy < 40 || isReloadMaxed}
                      onClick={(e) => {
                        e.stopPropagation();
                        upgradeWeapon(activeWeaponSlot, 'reloadTime', 40);
                      }}
                      className={`px-2 py-1 rounded text-[9px] font-bold uppercase transition ${
                        playerMaterialEnergy >= 40 && !isReloadMaxed
                          ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md active:scale-95 cursor-pointer' 
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isReloadMaxed ? 'Max' : playerMaterialEnergy >= 40 ? 'Upgrade' : 'Locked'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}
          
          <div className="text-[9px] text-slate-500 text-center border-t border-slate-800/60 pt-1.5">
            TIP: Energy regenerates rapidly. Calibrate wisely.
          </div>
        </div>
      )}
    </div>
  );
}
