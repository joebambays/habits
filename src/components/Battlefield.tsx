import React, { useEffect, useRef, useState } from 'react';
import { CommanderState } from '../types';

interface BattlefieldProps {
  stats: CommanderState;
  onModifyCommander: (healthDiff: number, goldDiff: number, xpDiff: number, note: string, isSilent?: boolean) => void;
  triggerToast: (text: string, type: 'success' | 'warning' | 'info' | 'damage') => void;
  onToggleRaidActive?: () => void;
  skirmishState?: {
    active: boolean;
    duration: number; // in simulated seconds
    elapsed: number;  // in real seconds (0 to 15)
    simulatedLeft: number; // in simulated seconds
    isWin: boolean;
  } | null;
}

type StrategyType = 'phalanx' | 'salvo' | 'cavalry' | 'retreat';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface Unit {
  id: string;
  type: 'musketeer' | 'grenadier' | 'hussar' | 'cannon';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  facing: 'right' | 'left';
  attackCooldown: number;
  originalY: number;
  orbitAngle?: number;
  grenadeShotsCount?: number;
  recoilTimer?: number;
}

interface Enemy {
  id: string;
  type: 'nightcrawler' | 'scrap_pile' | 'scribe' | 'moder';
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  speed: number;
  attackCooldown: number;
  originalY: number;
  deathTimer?: number;
  maxDeathTimer?: number;
  formationRow?: number;
  formationCol?: number;
  formationOffsetX?: number;
  formationOffsetY?: number;
  hasTakenDamage?: boolean;
}

interface Projectile {
  id: string;
  type: 'bullet' | 'grenade' | 'cannonball';
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  targetEnemyId: string;
  speed: number;
  damage: number;
  isCrit: boolean;
  t: number; // travel ratio [0, 1]
  isAoe?: boolean;
}

interface CombatText {
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
}

export default function Battlefield({ stats, onModifyCommander, triggerToast, onToggleRaidActive, skirmishState }: BattlefieldProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strategy, setStrategy] = useState<StrategyType>('phalanx');
  const [battleLogs, setBattleLogs] = useState<string[]>([
    "☀️ Peace Mode active: Troops are currently conducting peaceful training and reinforcing battlements.",
    "🛡️ Citadel perimeter established. Stand ready for deployment!"
  ]);
  const [isCastingPotion, setIsCastingPotion] = useState(false);
  const [potionsCount, setPotionsCount] = useState(3);
  const [enemiesDefeated, setEnemiesDefeated] = useState(0);
  const [garrisonPower, setGarrisonPower] = useState(0);

  // Parse inventory from stats to populate garrison troops & fortifications
  const inventory = stats.inventory || [];
  const hasPalisade = inventory.includes('stone_palisade') || stats.defenseRating && stats.defenseRating >= 50;
  const hasGate = inventory.includes('reinforced_gates') || stats.defenseRating && stats.defenseRating >= 200;

  // Declare image loader cache ref for preloading custom transparent 16-bit PNG assets
  const imagesRef = useRef<Record<string, HTMLImageElement>>({});

  useEffect(() => {
    const urls: Record<string, string> = {
      // Troops (Slot items)
      musketeer: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940915/Screenshot_2026-05-28_105517-removebg-preview_eqmbri.png",
      grenadier: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105521-removebg-preview_rtivze.png",
      hussar: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105528-removebg-preview_x92kqc.png",
      cannon: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940883/Screenshot_2026-05-28_105533-removebg-preview_n27je4.png",
      
      // Combat Troops (while active battle/skirmish is running)
      // Key descriptions are mapped here to enforce exact matches for brackets and fallback paths
      musketeer_battle: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940915/Screenshot_2026-05-28_105517-removebg-preview_eqmbri.png", // [URL for Musketeer Battle Sprite]
      grenadier_battle: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105521-removebg-preview_rtivze.png", // [URL for Grenadier Battle Sprite]
      mounted_hussar: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105528-removebg-preview_x92kqc.png", // [URL for Mounted Hussar]
      heavy_cannon: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940883/Screenshot_2026-05-28_105533-removebg-preview_n27je4.png", // [URL for Heavy Cannon]
      royal_archer: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779941081/Screenshot_2026-05-28_110315-removebg-preview_ko4tgj.png", // [URL for Royal Archer Combat Sprite]
      grenade_explosion: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940721/Screenshot_2026-05-28_105618-removebg-preview_bxuy4z.png", // [URL for Grenade Explosion]

      // Defenses
      palisade: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940720/Screenshot_2026-05-28_105608-removebg-preview_e4vpnx.png",
      gate: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779940721/Screenshot_2026-05-28_105614-removebg-preview_su5dz7.png",
      // Enemies
      scribe: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939609/smoothering_scribe_xl3xag.png",
      nightcrawler: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939617/midnight_nightcrawler_xh9w6p.png",
      golem: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939662/junkfood_golem_ezpspi.png",
      boss: "https://res.cloudinary.com/ddsx0bpcs/image/upload/v1779939685/governor_of_death_xv8li0.png",
    };
    Object.entries(urls).forEach(([key, url]) => {
      const img = new Image();
      img.src = url;
      imagesRef.current[key] = img;
    });
  }, []);

  // Level Tier Theme Detection
  const level = stats.level;
  let levelTitle = "Tier 1: Training Ground";
  let backgroundType: 'outpost' | 'fortress' | 'capital' = 'outpost';
  if (level >= 5 && level < 20) {
    levelTitle = "Tier 2: Jungle Borders";
    backgroundType = 'outpost';
  } else if (level >= 20 && level < 50) {
    levelTitle = "Tier 3: Mountain Fortress";
    backgroundType = 'fortress';
  } else if (level >= 50) {
    levelTitle = "Tier 4: Palace of Königsberg";
    backgroundType = 'capital';
  }

  // Strategic Buff Multipliers
  const accuracyMultiplier = stats.accuracy ? (stats.accuracy / 100) : 1;

  // Core Game loop states maintained inside Ref to avoid react re-renders lagging Canvas
  const stateRef = useRef({
    troops: [] as Unit[],
    enemies: [] as Enemy[],
    projectiles: [] as Projectile[],
    particles: [] as Particle[],
    combatTexts: [] as CombatText[],
    tickCount: 0,
    strategy: 'phalanx' as StrategyType,
    garrisonHp: 100,
    accuracyMultiplier: 1,
    hasPalisade: false,
    hasGate: false,
    enemiesDefeated: 0,
    skirmishInitialized: false,
    screenShake: 0,
    craters: [] as { x: number, y: number, size: number, tick: number }[],
    barrels: [] as { x: number, y: number, angle: number }[],
    clouds: [] as { x: number, y: number, speed: number, size: number }[],
    torches: [] as { x: number, y: number }[],
    formationX: 390,
    formationY: 120,
    breachTimer: 0,
    heartBreakTimer: 0,
    grassTufts: [] as { x: number, y: number, swayOffset: number }[],
    leafTufts: [] as { x: number, y: number }[],
    snowPatches: [] as { x: number, y: number, radius: number }[],
    mistParticles: [] as { x: number, y: number, vx: number, vy: number, life: number, maxLife: number }[],
    explosions: [] as { x: number, y: number, tick: number, maxTick: number }[],
  });

  // Sync ref variables
  useEffect(() => {
    stateRef.current.strategy = strategy;
    stateRef.current.accuracyMultiplier = accuracyMultiplier;
    stateRef.current.hasPalisade = !!hasPalisade;
    stateRef.current.hasGate = !!hasGate;
  }, [strategy, accuracyMultiplier, hasPalisade, hasGate]);

  // Handle building battle troops based on user items purchased
  useEffect(() => {
    const musketeerCount = inventory.filter(i => i === 'sentry_archer' || i === 'musketeer').length + 1; // 1 free
    const grenadierCount = inventory.filter(i => i === 'grenadier').length;
    const hussarCount = inventory.filter(i => i === 'hussar').length;
    const cannonCount = inventory.filter(i => i === 'cannon').length;

    // Distribute units vertically across front line
    const list: Unit[] = [];
    const height = 150;
    
    for (let i = 0; i < musketeerCount; i++) {
      const y = 80 + (height / (musketeerCount + 1)) * (i + 1);
      list.push({
        id: `musketeer-${i}`,
        type: 'musketeer',
        x: 80,
        y,
        hp: 120,
        maxHp: 120,
        facing: 'right',
        attackCooldown: Math.random() * 60,
        originalY: y
      });
    }

    for (let i = 0; i < grenadierCount; i++) {
      const y = 80 + (height / (grenadierCount + 1)) * (i + 1);
      list.push({
        id: `grenadier-${i}`,
        type: 'grenadier',
        x: 60,
        y: y + 10,
        hp: 150,
        maxHp: 150,
        facing: 'right',
        attackCooldown: Math.random() * 100,
        originalY: y + 10
      });
    }

    for (let i = 0; i < hussarCount; i++) {
      const y = 60 + (height / (hussarCount + 1)) * (i + 1);
      list.push({
        id: `hussar-${i}`,
        type: 'hussar',
        x: 100,
        y: y - 15,
        hp: 220,
        maxHp: 220,
        facing: 'right',
        attackCooldown: Math.random() * 40,
        originalY: y - 15
      });
    }

    for (let i = 0; i < cannonCount; i++) {
      const y = 90 + (height / (cannonCount + 1)) * (i + 1);
      list.push({
        id: `cannon-${i}`,
        type: 'cannon',
        x: 40,
        y: y - 5,
        hp: 300,
        maxHp: 300,
        facing: 'right',
        attackCooldown: Math.random() * 120,
        originalY: y - 5
      });
    }

    stateRef.current.troops = list;
    
    // Compute total garrison power stat
    const totalPower = (musketeerCount * 15) + (grenadierCount * 35) + (hussarCount * 100) + (cannonCount * 180);
    setGarrisonPower(totalPower);
  }, [inventory, stats.defenseRating]);

  // Spell click handler
  const castFocusPotion = () => {
    if (potionsCount <= 0) {
      triggerToast("Your Focus potions are empty. Brew more in the armory!", "warning");
      return;
    }
    setPotionsCount(p => p - 1);
    setIsCastingPotion(true);
    triggerToast("⚡ FOCUS POTION CAST! Firing rate and Accuracy boosted instantly!", "success");
    
    // Push particles explosion
    for (let i = 0; i < 60; i++) {
      stateRef.current.particles.push({
        x: 180 + Math.random() * 80,
        y: 120 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        color: '#38bdf8',
        size: 3 + Math.random() * 4,
        life: 0,
        maxLife: 30 + Math.random() * 20
      });
    }

    // Boost strategy metrics internally
    stateRef.current.troops.forEach(t => {
      t.attackCooldown = 0;
    });

    setTimeout(() => {
      setIsCastingPotion(false);
    }, 5000);
  };

  // Click canvas handles Garrison warning arrows
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (skirmishState && skirmishState.active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);

    // Target nearest enemy to deal damage with arrows
    let nearest: Enemy | null = null;
    let minDist = 9999;
    stateRef.current.enemies.forEach(en => {
      const dist = Math.hypot(en.x - x, en.y - y);
      if (dist < minDist) {
        minDist = dist;
        nearest = en;
      }
    });

    if (nearest) {
      const en = nearest as Enemy;
      en.hp = Math.max(0, en.hp - 25);
      
      // Floating text
      stateRef.current.combatTexts.push({
        text: `🎯 -25`,
        x: en.x,
        y: en.y - 12,
        color: '#fbbf24',
        life: 25
      });

      // Add puff particles
      for (let i = 0; i < 8; i++) {
        stateRef.current.particles.push({
          x: en.x,
          y: en.y,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3,
          color: '#fbbf24',
          size: 2,
          life: 0,
          maxLife: 15
        });
      }

      setBattleLogs(prev => [
        `🏹 Garrison high-angle warning arrows damage ${en.type.toUpperCase()} for 25 damage!`,
        ...prev.slice(0, 4)
      ]);
    }
  };

  // Game Loop logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const tick = () => {
      stateRef.current.tickCount++;
      const ticks = stateRef.current.tickCount;

      const inSkirmish = !!(skirmishState && skirmishState.active);
      const isWinSkirmish = inSkirmish && skirmishState.isWin;
      const isLossSkirmish = inSkirmish && !skirmishState.isWin;

      // 0. Procedural Static Clutter details initialization (Run once at mount or reset)
      if (ticks === 1 || stateRef.current.grassTufts.length === 0) {
        const grass: { x: number, y: number, swayOffset: number }[] = [];
        for (let i = 0; i < 35; i++) {
          grass.push({
            x: 135 + Math.random() * 250,
            y: 55 + Math.random() * 155,
            swayOffset: Math.random() * Math.PI * 2
          });
        }
        stateRef.current.grassTufts = grass;

        const leaves: { x: number, y: number }[] = [];
        for (let i = 0; i < 25; i++) {
          leaves.push({
            x: 135 + Math.random() * 250,
            y: 55 + Math.random() * 155
          });
        }
        stateRef.current.leafTufts = leaves;

        const snow: { x: number, y: number, radius: number }[] = [];
        for (let i = 0; i < 30; i++) {
          snow.push({
            x: 135 + Math.random() * 250,
            y: 55 + Math.random() * 155,
            radius: 2 + Math.random() * 4
          });
        }
        stateRef.current.snowPatches = snow;

        const clouds: { x: number, y: number, speed: number, size: number }[] = [];
        for (let i = 0; i < 3; i++) {
          clouds.push({
            x: Math.random() * 400,
            y: 15 + Math.random() * 25,
            speed: 0.12 + Math.random() * 0.1,
            size: 20 + Math.random() * 12
          });
        }
        stateRef.current.clouds = clouds;

        const barrels: { x: number, y: number, angle: number }[] = [];
        for (let i = 0; i < 4; i++) {
          barrels.push({
            x: 150 + Math.random() * 180,
            y: 70 + Math.random() * 120,
            angle: Math.random() * Math.PI
          });
        }
        stateRef.current.barrels = barrels;

        stateRef.current.torches = [
          { x: 110, y: 55 },
          { x: 110, y: 125 },
          { x: 110, y: 195 }
        ];
      }

      // Initialize skirmish battle if necessary
      if (inSkirmish) {
        if (!stateRef.current.skirmishInitialized) {
          stateRef.current.skirmishInitialized = true;
          // Clear ambient entities to make a focused tactical theater
          stateRef.current.enemies = [];
          stateRef.current.projectiles = [];
          stateRef.current.particles = [];
          stateRef.current.combatTexts = [];

          stateRef.current.formationX = 390;
          stateRef.current.formationY = 120;
          stateRef.current.breachTimer = 0;
          stateRef.current.heartBreakTimer = 0;

          // 3x3 COORDINATED MILITARY BLOCK HORDE
          const rows = 3;
          const cols = 3;

          for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
              const formationOffsetX = (col - 1) * 20;
              const formationOffsetY = (row - 1) * 22;

              let rolledType: 'nightcrawler' | 'scrap_pile' | 'scribe' | 'moder' = 'scribe';
              let enemyHp = 100;
              let baseSpeed = 0.50;

              if (level < 5) {
                rolledType = 'scribe';
                enemyHp = 70; // Easy to wipe in won level
                baseSpeed = 0.40;
              } else if (level >= 5 && level < 20) {
                rolledType = 'nightcrawler';
                enemyHp = 110;
                baseSpeed = 0.48;
              } else if (level >= 20 && level < 50) {
                // Tier 3: Slow Golems up front (col = 0), quick Nightcrawlers underguard
                if (col === 0) {
                  rolledType = 'scrap_pile';
                  enemyHp = 220;
                  baseSpeed = 0.35;
                } else {
                  rolledType = 'nightcrawler';
                  enemyHp = 100;
                  baseSpeed = 0.50;
                }
              } else {
                // Tier 4: Boss in center (1,1), surrounded by scrap guards
                if (row === 1 && col === 1) {
                  rolledType = 'moder';
                  enemyHp = 500;
                  baseSpeed = 0.32;
                } else {
                  rolledType = 'scrap_pile';
                  enemyHp = 180;
                  baseSpeed = 0.42;
                }
              }

              const startX = stateRef.current.formationX + formationOffsetX;
              const startY = stateRef.current.formationY + formationOffsetY;

              stateRef.current.enemies.push({
                id: `skirmish-grid-${row}-${col}`,
                type: rolledType,
                x: startX,
                y: startY,
                hp: enemyHp,
                maxHp: enemyHp,
                speed: baseSpeed,
                attackCooldown: 0,
                originalY: startY,
                formationRow: row,
                formationCol: col,
                formationOffsetX,
                formationOffsetY,
                hasTakenDamage: false
              });
            }
          }

          // Prime slow Field Cannons to fire exactly around simulated second 4 to 5 (approx 240 ticks)
          stateRef.current.troops.forEach(t => {
            if (t.type === 'cannon') {
              t.attackCooldown = 1160; // 1400 - 240 = 1160. Will fire in 240 ticks of simulation!
            } else {
              t.attackCooldown = Math.random() * 40;
            }
          });

          setBattleLogs(prev => [
            `⚔️ ORGANIZED HORDE: Enemies deployed in a 3x3 synchronized battalion grid block!`,
            `⚔️ BATTLE COMMAND: Engaging tactical defense lines. Observe troop formations.`,
            ...prev.slice(0, 3)
          ]);
        }
      } else {
        stateRef.current.skirmishInitialized = false;
      }

      // 1. Handlers for screen shake & drawing canvas background
      ctx.save();
      if (stateRef.current.screenShake > 0) {
        const shake = stateRef.current.screenShake;
        const dx = (Math.random() - 0.5) * shake;
        const dy = (Math.random() - 0.5) * shake;
        ctx.translate(dx, dy);
        stateRef.current.screenShake = Math.max(0, shake - 0.45); // Decay screen shake
      }

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw isometric floor tiles based on level
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.lineWidth = 1;
      const tileSize = 24;

      for (let i = -5; i < 15; i++) {
        for (let j = -2; j < 10; j++) {
          const screenX = (i - j) * tileSize * 1.4 + 180;
          const screenY = (i + j) * tileSize * 0.7 + 40;

          ctx.beginPath();
          ctx.moveTo(screenX, screenY);
          ctx.lineTo(screenX + tileSize * 1.4, screenY + tileSize * 0.7);
          ctx.lineTo(screenX, screenY + tileSize * 1.4);
          ctx.lineTo(screenX - tileSize * 1.4, screenY + tileSize * 0.7);
          ctx.closePath();

          // Region-Specific Ground Styling
          if (level < 5) {
            // Training Ground: Green meadows and dusty sands
            ctx.fillStyle = (i + j) % 2 === 0 ? '#16a34a' : '#15803d';
            // Scatter sandy spots procedurally
            if ((i * 7 + j * 13) % 5 === 0) ctx.fillStyle = '#bfae83'; 
          } else if (level >= 5 && level < 20) {
            // Jungle Borders: Thick wet mud & leaf mulch
            ctx.fillStyle = (i + j) % 2 === 0 ? '#452c1e' : '#3c2518';
          } else if (level >= 20 && level < 50) {
            // Mountain Fortress: volcanic dark ash stone
            ctx.fillStyle = (i + j) % 2 === 0 ? '#27272a' : '#1f1f22';
          } else {
            // Palace of Königsberg: Regal dark cobblestones
            ctx.fillStyle = (i + j) % 2 === 0 ? '#12102e' : '#0a091d';
          }
          ctx.fill();
          ctx.stroke();
        }
      }

      // Draw static environmental sways based on region
      if (level < 5) {
        // Training Ground waving grass
        stateRef.current.grassTufts.forEach(g => {
          const sway = Math.sin(ticks * 0.05 + g.swayOffset) * 2;
          ctx.strokeStyle = '#22c55e';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(g.x, g.y);
          ctx.lineTo(g.x + sway, g.y - 4);
          ctx.moveTo(g.x - 2, g.y);
          ctx.lineTo(g.x - 2 + sway * 0.7, g.y - 3);
          ctx.stroke();
        });
      } else if (level >= 5 && level < 20) {
        // Jungle Borders dark tropical leaves
        stateRef.current.leafTufts.forEach(l => {
          ctx.fillStyle = '#065f46';
          ctx.beginPath();
          ctx.ellipse(l.x, l.y, 4, 2, Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0f766e';
          ctx.beginPath();
          ctx.ellipse(l.x - 1, l.y - 1, 2.5, 1.2, Math.PI / 4, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (level >= 20 && level < 50) {
        // Mountain Fortress snow patches
        stateRef.current.snowPatches.forEach(s => {
          ctx.fillStyle = '#f1f5f9';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y, s.radius * 1.2, s.radius * 0.6, 0, 0, Math.PI * 2);
          ctx.fill();
        });
      } else {
        // Palace of Königsberg: Stormy coastal sea spray and cobble joints
        if (ticks % 3 === 0 && stateRef.current.mistParticles.length < 25) {
          stateRef.current.mistParticles.push({
            x: 350 + Math.random() * 80,
            y: 80 + Math.random() * 140,
            vx: -1.2 - Math.random() * 1.1,
            vy: -0.3 - Math.random() * 0.4,
            life: 0,
            maxLife: 40 + Math.random() * 30
          });
        }
        stateRef.current.mistParticles = stateRef.current.mistParticles.filter(m => {
          m.life++;
          m.x += m.vx;
          m.y += m.vy;
          ctx.fillStyle = `rgba(224, 242, 254, ${0.10 * (1.0 - m.life / m.maxLife)})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, 8 + Math.random() * 10, 0, Math.PI * 2);
          ctx.fill();
          return m.life < m.maxLife;
        });
      }

      // Draw Battle scarred Craters and Discarded Barrels if Raid is active
      const isRaidActiveNow = stats.raidTimer === "00:00:00" || stats.isRaidActive || inSkirmish;
      if (isRaidActiveNow) {
        // Render shell craters
        stateRef.current.craters.forEach(cr => {
          ctx.fillStyle = 'rgba(24, 24, 27, 0.65)'; // inner ash
          ctx.beginPath();
          ctx.ellipse(cr.x, cr.y, cr.size, cr.size * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = 'rgba(9, 9, 11, 0.85)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(cr.x, cr.y, cr.size * 0.7, cr.size * 0.35, 0, 0, Math.PI * 2);
          ctx.stroke();

          // Inner fire red ashes
          if ((ticks + cr.x) % 60 < 25) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.3)';
            ctx.beginPath();
            ctx.ellipse(cr.x, cr.y, cr.size * 0.3, cr.size * 0.15, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        });

        // Spawn slow rising smoke puffs from craters/barrels
        stateRef.current.craters.forEach(cr => {
          if (ticks % 30 === 0 && Math.random() < 0.25) {
            stateRef.current.particles.push({
              x: cr.x + (Math.random() - 0.5) * 6,
              y: cr.y - 1,
              vx: -0.15 + Math.random() * 0.3,
              vy: -0.5 - Math.random() * 0.4,
              color: 'rgba(156, 163, 175, 0.35)', // smoke
              size: 2.2 + Math.random() * 2.5,
              life: 0,
              maxLife: 35 + Math.random() * 20
            });
          }
        });

        // Render barrels
        stateRef.current.barrels.forEach(b => {
          ctx.fillStyle = '#7c2d12'; // barrel brown texture
          ctx.fillRect(b.x - 3, b.y - 5, 6, 10);
          
          // barrel dark bands
          ctx.fillStyle = '#27272a';
          ctx.fillRect(b.x - 3, b.y - 3, 6, 1.0);
          ctx.fillRect(b.x - 3, b.y + 2, 6, 1.0);

          // Wood lid highlight
          ctx.fillStyle = '#9a3412';
          ctx.beginPath();
          ctx.ellipse(b.x, b.y - 5, 3, 1.2, 0, 0, Math.PI * 2);
          ctx.fill();

          // Occasional leak smoke particle
          if (ticks % 50 === 0 && Math.random() < 0.15) {
            stateRef.current.particles.push({
              x: b.x,
              y: b.y - 5,
              vx: -0.1 + Math.random() * 0.2,
              vy: -0.3 - Math.random() * 0.3,
              color: 'rgba(224, 242, 254, 0.25)',
              size: 1.5,
              life: 0,
              maxLife: 20
            });
          }
        });
      }

      // Render moving clouds and cloud shadows on terrain
      stateRef.current.clouds.forEach(c => {
        c.x += c.speed;
        if (c.x > canvas.width + 60) {
          c.x = -c.size * 2;
        }

        // Cloud shadow on ground
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.beginPath();
        ctx.ellipse(c.x + 20, c.y + 115, c.size * 1.4, c.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();

        // 16-bit Cloud in atmosphere
        ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
        ctx.arc(c.x + c.size * 0.6, c.y - c.size * 0.2, c.size * 0.8, 0, Math.PI * 2);
        ctx.arc(c.x - c.size * 0.6, c.y + c.size * 0.1, c.size * 0.7, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw the Citadel Fortification Structures (Left Wall line at x=120)
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      const defenseYStart = 50;
      const defenseHeight = 160;

      // Palisade (Stone Wall block)
      if (stateRef.current.hasPalisade) {
        const palisadeImg = imagesRef.current['palisade'];
        if (palisadeImg && palisadeImg.complete) {
          ctx.drawImage(palisadeImg, 95, defenseYStart - 10, 50, defenseHeight + 20);
        } else {
          ctx.fillStyle = '#64748b';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(110, defenseYStart);
          ctx.lineTo(130, defenseYStart - 10);
          ctx.lineTo(130, defenseYStart + defenseHeight - 10);
          ctx.lineTo(110, defenseYStart + defenseHeight);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = '#cbd5e1';
        ctx.font = 'bold 7px sans-serif';
        ctx.fillText("STONE PALISADE", 100, 40);

        // EXTRA DISASTER FX: If loss skirmish and horde reaches wall (formationX <= 180)
        if (inSkirmish && !isWinSkirmish && stateRef.current.formationX <= 180) {
          // 1. Draw crumbling cracks on the stone palisade
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
          ctx.lineWidth = 2;
          
          // Crack 1
          ctx.beginPath();
          ctx.moveTo(110, defenseYStart + 35);
          ctx.lineTo(102, defenseYStart + 48);
          ctx.lineTo(116, defenseYStart + 60);
          ctx.stroke();

          // Crack 2
          ctx.beginPath();
          ctx.moveTo(118, defenseYStart + 115);
          ctx.lineTo(108, defenseYStart + 130);
          ctx.lineTo(115, defenseYStart + 145);
          ctx.stroke();

          // 2. Draw active fire / flames catching on the palisade
          const fireCount = 4;
          for (let f = 0; f < fireCount; f++) {
            const fireY = defenseYStart + 20 + f * 38 + Math.sin(ticks * 0.15 + f) * 5;
            const fireSize = 13 + Math.sin(ticks * 0.2 + f) * 3;
            const fireX = 108 + Math.sin(ticks * 0.1 + f) * 2;
            
            // Outer Flame (Red/Orange)
            ctx.fillStyle = '#ea580c';
            ctx.beginPath();
            ctx.moveTo(fireX - fireSize / 2, fireY);
            ctx.quadraticCurveTo(fireX, fireY - fireSize, fireX + fireSize / 2, fireY);
            ctx.quadraticCurveTo(fireX + fireSize / 4, fireY + fireSize / 2, fireX - fireSize / 2, fireY);
            ctx.fill();

            // Inner Flame (Yellow)
            ctx.fillStyle = '#eab308';
            ctx.beginPath();
            ctx.moveTo(fireX - fireSize / 3, fireY);
            ctx.quadraticCurveTo(fireX, fireY - fireSize * 0.65, fireX + fireSize / 3, fireY);
            ctx.quadraticCurveTo(fireX + fireSize / 6, fireY + fireSize / 3, fireX - fireSize / 3, fireY);
            ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = '#78350f';
        ctx.strokeStyle = '#451a03';
        ctx.beginPath();
        ctx.moveTo(115, defenseYStart);
        ctx.lineTo(125, defenseYStart + defenseHeight);
        ctx.lineWidth = 4;
        ctx.stroke();

        // If no palisade but horde reached walls, write catching fire or crumbling wood palisade here as well!
        if (inSkirmish && !isWinSkirmish && stateRef.current.formationX <= 180) {
          const fireCount = 3;
          for (let f = 0; f < fireCount; f++) {
            const fireY = defenseYStart + 30 + f * 45 + Math.sin(ticks * 0.15 + f) * 6;
            const fireSize = 14 + Math.sin(ticks * 0.2 + f) * 3;
            const fireX = 115 + Math.sin(ticks * 0.1 + f) * 2;
            
            ctx.fillStyle = '#dc2626';
            ctx.beginPath();
            ctx.moveTo(fireX - fireSize / 2, fireY);
            ctx.quadraticCurveTo(fireX, fireY - fireSize, fireX + fireSize / 2, fireY);
            ctx.quadraticCurveTo(fireX + fireSize / 4, fireY + fireSize / 2, fireX - fireSize / 2, fireY);
            ctx.fill();

            ctx.fillStyle = '#f97316';
            ctx.beginPath();
            ctx.moveTo(fireX - fireSize / 3, fireY);
            ctx.quadraticCurveTo(fireX, fireY - fireSize * 0.65, fireX + fireSize / 3, fireY);
            ctx.quadraticCurveTo(fireX + fireSize / 6, fireY + fireSize / 3, fireX - fireSize / 3, fireY);
            ctx.fill();
          }
        }
      }

      // Giant Gates (Center draw)
      let gateDrawn = false;
      if (stateRef.current.hasGate) {
        const gateImg = imagesRef.current['gate'];
        if (gateImg && gateImg.complete) {
          ctx.drawImage(gateImg, 100, 105, 45, 55);
          gateDrawn = true;
        }
      }
      if (!gateDrawn) {
        ctx.fillStyle = '#451a03';
        ctx.strokeStyle = '#d97706';
        ctx.lineWidth = 4;
        ctx.fillRect(115, 110, 16, 45);
        ctx.strokeRect(115, 110, 16, 45);
        ctx.fillStyle = '#d97706';
        ctx.font = 'bold 6.5px sans-serif';
        ctx.fillText("GATE SYSTEM", 110, 100);
      }
      ctx.shadowBlur = 0;

      ctx.shadowBlur = 0;

      // Dark violet-indigo Night Filter (Moody Moonlight Glow)
      if (isRaidActiveNow) {
        ctx.fillStyle = 'rgba(15, 10, 48, 0.48)'; // Deep purple-blue night glow overlay
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // 2. Render Atmospheric Torches & warm flickering light glows
      stateRef.current.torches.forEach(t => {
        // Draw wood torchpole
        ctx.fillStyle = '#451a03';
        ctx.fillRect(t.x - 1.5, t.y, 2.5, 12);
        
        // Flickering flame size
        const flicker = Math.sin(ticks * 0.18 + t.y) * 1.5;
        const outerGlowRad = 16 + Math.sin(ticks * 0.12) * 3;

        // Orange flame
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(t.x, t.y - flicker*0.2, 3.5 + flicker*0.3, 0, Math.PI * 2);
        ctx.fill();

        // Inner glowing yellow core
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(t.x, t.y - 1, 2.0 + flicker*0.2, 0, Math.PI * 2);
        ctx.fill();

        // Flickering orange fire sparks
        if (ticks % 15 === 0 && Math.random() < 0.45) {
          stateRef.current.particles.push({
            x: t.x + (Math.random() - 0.5) * 3,
            y: t.y,
            vx: -0.2 + Math.random() * 0.4,
            vy: -0.6 - Math.random() * 0.5,
            color: '#f97316',
            size: 1.5,
            life: 0,
            maxLife: 15
          });
        }

        // Draw radial warm lighting glow
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const grad = ctx.createRadialGradient(t.x, t.y, 1, t.x, t.y, outerGlowRad);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.35)'); // Amber center glow
        grad.addColorStop(0.3, 'rgba(249, 115, 22, 0.16)');
        grad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(t.x, t.y, outerGlowRad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // RED FLASH DAMAGE OVERLAY FILTER (For active Defeat skirmish wall hits)
      if (inSkirmish && !isWinSkirmish && stateRef.current.enemies.some(e => e.x <= 135)) {
        if (ticks % 30 < 12) {
          ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }

      // AMBIENT SPAWN IN STANDARD MODE ONLY (No random interventions during active Skirmish!)
      if (isRaidActiveNow && !inSkirmish && ticks % 120 === 0 && stateRef.current.enemies.length < 5) {
        let rolledType: 'nightcrawler' | 'scrap_pile' | 'scribe' | 'moder' | null = null;
        let enMaxHp = 100;
        let enSpeed = 0.55;

        if (level < 5) {
          rolledType = 'scribe'; enMaxHp = 120; enSpeed = 0.50;
        } else if (level >= 5 && level < 20) {
          rolledType = 'nightcrawler'; enMaxHp = 180; enSpeed = 0.55;
        } else if (level >= 20 && level < 50) {
          rolledType = 'scrap_pile'; enMaxHp = 280; enSpeed = 0.38;
        } else {
          rolledType = 'moder'; enMaxHp = 650; enSpeed = 0.22;
        }

        if (rolledType) {
          const spawnY = 60 + Math.random() * 140;
          stateRef.current.enemies.push({
            id: `enemy-${Date.now()}-${Math.random()}`,
            type: rolledType,
            x: canvas.width + 10,
            y: spawnY,
            hp: enMaxHp,
            maxHp: enMaxHp,
            speed: enSpeed,
            attackCooldown: 0,
            originalY: spawnY
          });
        }
      }

      // 2. TROOPS ATTACK & MOVEMENT SIMULATION ENGINE
      stateRef.current.troops.forEach((t) => {
        // God-mode: Troops do not die in reviews or won battles
        if (inSkirmish && isWinSkirmish) {
          t.hp = t.maxHp;
        }

        // Strategy speeds & damage tweaks
        let speedMult = 1;
        if (strategy === 'salvo' && (t.type === 'cannon' || t.type === 'musketeer')) speedMult = 1.6;
        if (strategy === 'cavalry' && t.type === 'hussar') speedMult = 2.0;

        // Attack Ticks update
        t.attackCooldown += speedMult;
        if (t.recoilTimer && t.recoilTimer > 0) {
          t.recoilTimer--;
        }

        // Hunt closest live target
        const activeTarget = stateRef.current.enemies.find(e => e.hp > 0 && (!e.deathTimer));

        if (activeTarget) {
          // A. Hussar Specific Mounted Pacing & Elliptical Orbit movement logic
          if (t.type === 'hussar') {
            if (t.orbitAngle === undefined) t.orbitAngle = Math.random() * Math.PI * 2;
            t.orbitAngle += 0.045; // continuously orbiting speed

            // Proximity oscillation: Hussar spirals close (into melee contact <32px) and sweeps back
            const rX = 35 + Math.sin(ticks * 0.04) * 22;
            const rY = rX * 0.45; // squished vertical axis for isometric depth

            // Orbit around active enemy target
            const orbitX = activeTarget.x + Math.cos(t.orbitAngle) * rX;
            const orbitY = activeTarget.y + Math.sin(t.orbitAngle) * rY;

            // Lerp towards the orbit coordinate
            t.x += (orbitX - t.x) * 0.15;
            t.y += (orbitY - t.y) * 0.15;
            t.facing = t.x < activeTarget.x ? 'right' : 'left';

            // Strike Melee attack (Cooldown limit: 55 ticks)
            if (t.attackCooldown >= 55) {
              const actualDistance = Math.hypot(t.x - activeTarget.x, t.y - activeTarget.y);
              const isMeleeContact = actualDistance <= 33;

              if (isMeleeContact) {
                t.attackCooldown = 0;
                // Melee deals 3x damage multiplier relative to standard range swipe
                const baseMelee = 75;
                const criticalStrike = (Math.random() < 0.20) || isWinSkirmish;
                const damageDealt = Math.floor(baseMelee * (criticalStrike ? 1.5 : 1.0));

                // Subtract damage frame-synced directly
                activeTarget.hasTakenDamage = true;
                if (inSkirmish && !isWinSkirmish) {
                  activeTarget.hp = Math.max(1, activeTarget.hp); // Do not kill standard enemies on failure
                } else {
                  activeTarget.hp = Math.max(0, activeTarget.hp - damageDealt);
                }

                // Create floating numbers
                stateRef.current.combatTexts.push({
                  text: `⚔️ MELEE CONTACT -${damageDealt}`,
                  x: activeTarget.x,
                  y: activeTarget.y - 12,
                  color: '#ef4444',
                  life: 30
                });

                // Swing blade blade sweeps particles
                for (let c = 0; c < 8; c++) {
                  stateRef.current.particles.push({
                    x: activeTarget.x + (Math.random() - 0.5) * 8,
                    y: activeTarget.y + (Math.random() - 0.5) * 8,
                    vx: (Math.random() - 0.5) * 3,
                    vy: (Math.random() - 0.5) * 3,
                    color: '#ef4444',
                    size: 2,
                    life: 0,
                    maxLife: 15
                  });
                }
              }
            }
          }

          // B. Ranged & Heavy Artillery attack triggers (Spawns flying projectiles)
          else if (t.type === 'musketeer' && t.attackCooldown >= 90) {
            t.attackCooldown = 0;
            // Spawn bullet projectile targeting enemy
            stateRef.current.projectiles.push({
              id: `bullet-${Date.now()}-${Math.random()}`,
              type: 'bullet',
              x: t.x + 10,
              y: t.y - 4,
              startX: t.x + 10,
              startY: t.y - 4,
              targetX: activeTarget.x,
              targetY: activeTarget.y + (Math.sin(ticks + t.y) * 2),
              targetEnemyId: activeTarget.id,
              speed: 9.5, // Pixels moved per tick
              damage: 25,
              isCrit: Math.random() < 0.15,
              t: 0
            });

            // Muzzle puff spark
            stateRef.current.particles.push({
              x: t.x + 12,
              y: t.y - 4,
              vx: 1 + Math.random(),
              vy: (Math.random() - 0.5) * 0.5,
              color: '#facc15',
              size: 2.5,
              life: 0,
              maxLife: 10
            });
          }

          else if (t.type === 'grenadier' && t.attackCooldown >= 200) {
            // Irregular firing delay multiplier (add random offset delay in ticks)
            t.attackCooldown = -Math.round(45 + Math.random() * 80); 

            t.grenadeShotsCount = (t.grenadeShotsCount || 0) + 1;
            const throwingGrenade = t.grenadeShotsCount >= 5;

            if (throwingGrenade) {
              t.grenadeShotsCount = 0;
              // Special capability: Throw heavy grenade with AOE damage
              stateRef.current.projectiles.push({
                id: `grenade-${Date.now()}-${Math.random()}`,
                type: 'grenade',
                x: t.x,
                y: t.y,
                startX: t.x,
                startY: t.y,
                targetX: activeTarget.x,
                targetY: activeTarget.y,
                targetEnemyId: activeTarget.id,
                speed: 3.5, // slower parabolic travel
                damage: 200,
                isCrit: true,
                t: 0,
                isAoe: true
              });

              stateRef.current.combatTexts.push({
                text: "💣 THROW GRENADE",
                x: t.x,
                y: t.y - 12,
                color: '#f97316',
                life: 35
              });
            } else {
              // Standard shot: Deals 3x Musketeer damage (75 damage)
              stateRef.current.projectiles.push({
                id: `bullet-${Date.now()}-${Math.random()}`,
                type: 'bullet',
                x: t.x + 8,
                y: t.y - 3,
                startX: t.x + 8,
                startY: t.y - 3,
                targetX: activeTarget.x,
                targetY: activeTarget.y,
                targetEnemyId: activeTarget.id,
                speed: 7.5,
                damage: 75,
                isCrit: false,
                t: 0
              });
            }
          }

          else if (t.type === 'cannon' && t.attackCooldown >= 1400) {
            // Fires VERY SLOWLY: once every 23 seconds (approx 1400 ticks)
            t.attackCooldown = 0;
            t.recoilTimer = 45; // trigger recoil animation
            stateRef.current.projectiles.push({
              id: `cannonball-${Date.now()}-${Math.random()}`,
              type: 'cannonball',
              x: t.x + 15,
              y: t.y - 4,
              startX: t.x + 15,
              startY: t.y - 4,
              targetX: activeTarget.x,
              targetY: activeTarget.y,
              targetEnemyId: activeTarget.id,
              speed: 5.5,
              damage: 480, // Absolute chunk damage
              isCrit: true,
              t: 0
            });

            // Giant barrel smoke blast cloud
            for (let b = 0; b < 12; b++) {
              stateRef.current.particles.push({
                x: t.x + 18,
                y: t.y - 4,
                vx: 3 + Math.random() * 4,
                vy: (Math.random() - 0.5) * 2.5,
                color: 'rgba(203, 213, 225, 0.65)',
                size: 4 + Math.random() * 4,
                life: 0,
                maxLife: 20
              });
            }
          }
        } else {
          // Return non-orbit idle Hussars back to their home base line when peace/combat is empty
          if (t.type === 'hussar') {
            const idleX = 100 + Math.sin(ticks * 0.03) * 12;
            const idleY = t.originalY + Math.cos(ticks * 0.03) * 3;
            t.x += (idleX - t.x) * 0.08;
            t.y += (idleY - t.y) * 0.08;
            t.facing = Math.sin(ticks * 0.03) > 0 ? 'right' : 'left';
          }
        }

        // Draw Soldier models (drawn using transparent Cloudinary PNG assets with visual fallbacks)
        let imgKey: string = t.type;
        if (inSkirmish) {
          if (t.type === 'musketeer') imgKey = 'musketeer_battle';
          else if (t.type === 'grenadier') imgKey = 'grenadier_battle';
          else if (t.type === 'hussar') imgKey = 'mounted_hussar';
          else if (t.type === 'cannon') imgKey = 'heavy_cannon';
        }

        const troopImg = imagesRef.current[imgKey];

        // Apply physical recoil offset calculations
        let drawX = t.x;
        let drawY = t.y;
        if (t.type === 'cannon' && t.recoilTimer && t.recoilTimer > 0) {
          const recoilRatio = t.recoilTimer / 45; // 1 to 0
          const shiftBack = Math.sin(recoilRatio * Math.PI) * 12; // bounce offset
          if (t.facing === 'left') {
            drawX += shiftBack;
          } else {
            drawX -= shiftBack;
          }
        }

        if (troopImg && troopImg.complete) {
          ctx.save();
          // Adjust vertical offset for shadow pairing
          ctx.fillStyle = 'rgba(0,0,0,0.22)';
          ctx.beginPath();
          ctx.ellipse(drawX, drawY + 12, 7, 3.5, 0, 0, Math.PI * 2);
          ctx.fill();

          // Flip on scale if facing left
          if (t.facing === 'left') {
            ctx.translate(drawX, drawY);
            ctx.scale(-1, 1);
            ctx.drawImage(troopImg, -14, -16, 28, 28);
          } else {
            ctx.drawImage(troopImg, drawX - 14, drawY - 16, 28, 28);
          }
          ctx.restore();
        } else {
          // Styled fallback rendering
          ctx.fillStyle = t.type === 'musketeer' ? '#3b82f6' : t.type === 'grenadier' ? '#991b1b' : '#14532d';
          ctx.fillRect(drawX - 4, drawY - 4, 8, 12);
          ctx.fillStyle = '#ffedd5';
          ctx.fillRect(drawX - 3, drawY - 10, 6, 6);
        }

        // Mini status health bar for soldiers
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(t.x - 7, t.y - 19, 14, 2.2);
        ctx.fillStyle = '#22c55e';
        ctx.fillRect(t.x - 7, t.y - 19, Math.ceil(14 * (t.hp / t.maxHp)), 2.2);
      });

      // 3. PROJECTILES FLYING MATHS & SYNCED COLLISION IMPACTS
      stateRef.current.projectiles = stateRef.current.projectiles.filter((proj) => {
        const dx = proj.targetX - proj.startX;
        const dy = proj.targetY - proj.startY;
        const distToTarget = Math.hypot(dx, dy);

        if (distToTarget === 0) return false;

        // Increment time-to-travel step
        const frameTravelStep = proj.speed / distToTarget;
        proj.t = Math.min(1.0, proj.t + frameTravelStep);

        // Core coordinates
        proj.x = proj.startX + dx * proj.t;
        proj.y = proj.startY + dy * proj.t;

        // Custom gravity parabolic curve offset for the Grenadier's Special grenade
        if (proj.type === 'grenade') {
          const maxGrenadeHeight = 35;
          const gravityArcHeight = -Math.sin(proj.t * Math.PI) * maxGrenadeHeight;
          proj.y += gravityArcHeight;
        }

        // Draw flying particle indicator
        ctx.fillStyle = proj.type === 'bullet' ? '#38bdf8' 
                      : proj.type === 'cannonball' ? '#1e293b' : '#475569';
        
        ctx.beginPath();
        const pSize = proj.type === 'cannonball' ? 5.5 : (proj.type === 'grenade' ? 4 : 2);
        ctx.arc(proj.x, proj.y, pSize, 0, Math.PI * 2);
        ctx.fill();

        if (proj.type === 'cannonball') {
          ctx.strokeStyle = '#f59e0b';
          ctx.lineWidth = 1;
          ctx.stroke();
        }

        // Synced collision impact triggers when t arrives at 100% complete
        if (proj.t >= 1.0) {
          const matchedEnemy = stateRef.current.enemies.find(e => e.id === proj.targetEnemyId && e.hp > 0);

          if (proj.isAoe) {
            // AOE Explosion: damage all units in close range limit of project target
            stateRef.current.enemies.forEach((e) => {
              if (e.hp > 0 && !e.deathTimer) {
                const rangeDistance = Math.hypot(e.x - proj.targetX, e.y - proj.targetY);
                if (rangeDistance <= 70) {
                  e.hasTakenDamage = true;
                  const finalDmg = isWinSkirmish ? proj.damage * 2.2 : (inSkirmish ? 0 : proj.damage);
                  
                  if (inSkirmish && !isWinSkirmish) {
                    e.hp = Math.max(1, e.hp); // Do not kill standard enemies on failure
                  } else {
                    e.hp = Math.max(0, e.hp - Math.floor(finalDmg));
                  }

                  stateRef.current.combatTexts.push({
                    text: `💥 AOE -${Math.floor(finalDmg)}`,
                    x: e.x,
                    y: e.y - 12,
                    color: '#f97316',
                    life: 25
                  });
                }
              }
            });

            // Pixels-art circular explosive particles cloud
            for (let g = 0; g < 22; g++) {
              stateRef.current.particles.push({
                x: proj.targetX + (Math.random() - 0.5) * 12,
                y: proj.targetY + (Math.random() - 0.5) * 12,
                vx: (Math.random() - 0.5) * 4.5,
                vy: (Math.random() - 0.5) * 4.5,
                color: g % 2 === 0 ? '#ea580c' : '#fb923c',
                size: 2.5 + Math.random() * 3,
                life: 0,
                maxLife: 20
              });
            }

            stateRef.current.screenShake = 11;

          } else {
            // Direct precise single-target subtraction synced
            if (matchedEnemy && !matchedEnemy.deathTimer) {
              matchedEnemy.hasTakenDamage = true;
              const critMult = proj.isCrit ? 1.75 : 1.0;
              const scalar = isWinSkirmish ? 2.5 : (inSkirmish ? 0.05 : 1.0); // Make them highly armored during loss simulation!
              const finalDmg = Math.floor(proj.damage * critMult * scalar);

              if (inSkirmish && !isWinSkirmish) {
                matchedEnemy.hp = Math.max(1, matchedEnemy.hp);
              } else {
                matchedEnemy.hp = Math.max(0, matchedEnemy.hp - finalDmg);
              }

              stateRef.current.combatTexts.push({
                text: `${proj.isCrit ? '💥 CRIT! ' : ''}-${finalDmg}`,
                x: matchedEnemy.x,
                y: matchedEnemy.y - 10,
                color: proj.type === 'cannonball' ? '#f59e0b' : '#38bdf8',
                life: 25
              });

              // Hit target splat particles
              const pCount = proj.type === 'cannonball' ? 24 : 6;
              const pColor = proj.type === 'cannonball' ? '#f97316' : '#60a5fa';
              for (let k = 0; k < pCount; k++) {
                stateRef.current.particles.push({
                  x: matchedEnemy.x,
                  y: matchedEnemy.y,
                  vx: (Math.random() - 0.5) * 3.5,
                  vy: (Math.random() - 0.5) * 3.5,
                  color: pColor,
                  size: proj.type === 'cannonball' ? 3 : 1.5,
                  life: 0,
                  maxLife: 14
                });
              }

              if (proj.type === 'cannonball') {
                stateRef.current.screenShake = 18; // Great physical screen shake for cannon blast!
              }
            }
          }

          return false; // Wipe projectile
        }

        return true;
      });

      // 4. ENEMIES MOVEMENT, SIEGE COLLISION, AND DEATH SEQUENCES
      if (inSkirmish) {
        const matchSpeedMultiplier = isLossSkirmish ? 1.30 : 0.42;
        stateRef.current.formationX = Math.max(120, stateRef.current.formationX - matchSpeedMultiplier);
      }

      stateRef.current.enemies.forEach((en) => {
        const isDead = en.hp <= 0;

        // A. Death Fade Animation & soul puff particles triggering
        if (isDead) {
          if (en.deathTimer === undefined) {
            en.deathTimer = 28;
            en.maxDeathTimer = 28;

            // Trigger log updates
            const displayName = en.type === 'nightcrawler' ? 'The Midnight Nightcrawler'
                              : en.type === 'scrap_pile' ? 'The Junkfood Golem'
                              : en.type === 'scribe' ? 'The Smothering Scribe'
                              : 'The Governor of Death';

            const rewardGold = en.type === 'moder' ? 200 : (en.type === 'scribe' ? 50 : en.type === 'scrap_pile' ? 35 : 15);
            const rewardXp = en.type === 'moder' ? 350 : (en.type === 'scribe' ? 70 : en.type === 'scrap_pile' ? 50 : 25);

            stateRef.current.enemiesDefeated++;
            setEnemiesDefeated(stateRef.current.enemiesDefeated);

            if (!inSkirmish) {
              onModifyCommander(0, rewardGold, rewardXp, `🛡️ Repelled ${en.type.toUpperCase()}!`, true);
            }

            setBattleLogs(prev => [
              `💀 REPELLED: ${displayName} defeated! Gained +${rewardGold} Gold, +${rewardXp} XP silently.`,
              ...prev.slice(0, 4)
            ]);
            
            // Add float text summary
            stateRef.current.combatTexts.push({
              text: `💀 +${rewardXp}XP +${rewardGold}G`,
              x: en.x,
              y: en.y - 12,
              color: '#4ade80',
              life: 40
            });
          }

          if (en.deathTimer > 0) {
            en.deathTimer--;
            ctx.save();
            ctx.globalAlpha = en.deathTimer / en.maxDeathTimer;

            // Death sparkle soul ring
            if (ticks % 3 === 0) {
              stateRef.current.particles.push({
                x: en.x + (Math.random() - 0.5) * 12,
                y: en.y + (Math.random() - 0.5) * 12,
                vx: (Math.random() - 0.5) * 1.5,
                vy: -0.8 - Math.random() * 1.2,
                color: '#cbd5e1', // silver soul smoke
                size: 2,
                life: 0,
                maxLife: 20
              });
            }
          }
        }

        // B. Active Alive Enemy Movement & Siege Assault triggers
        else {
          const wallBoundaryX = 132;
          
          // Check if this unit is still locked in the organized 3x3 horde block
          const isInFormation = inSkirmish && 
                                en.formationRow !== undefined && 
                                en.formationCol !== undefined && 
                                !en.hasTakenDamage && 
                                en.hp === en.maxHp;

          if (isInFormation) {
            en.x = stateRef.current.formationX + (en.formationOffsetX || 0);
            en.y = stateRef.current.formationY + (en.formationOffsetY || 0);
          } else {
            const currentSpeed = inSkirmish && !isWinSkirmish ? 1.45 : en.speed;
            if (en.x > wallBoundaryX) {
              en.x -= currentSpeed;
            }
          }

          if (en.x <= wallBoundaryX) {
            // Reached left walls: Initiate siege combat damage visual indicators
            en.attackCooldown++;
            if (en.attackCooldown >= 60) {
              en.attackCooldown = 0;

              // Shake the screen heavily representing wall assaults
              stateRef.current.screenShake = 11;

              // Emit heavy brick sparks
              for (let m = 0; m < 15; m++) {
                stateRef.current.particles.push({
                  x: 120,
                  y: en.y + (Math.random() - 0.5) * 10,
                  vx: -2 - Math.random() * 3,
                  vy: (Math.random() - 0.5) * 4,
                  color: '#ef4444', // Ruby impact sparkles
                  size: 2 + Math.random() * 1.5,
                  life: 0,
                  maxLife: 18
                });
              }

              const siegeDamageVal = en.type === 'moder' ? 2 : 1;

              // Apply actual castle HP hits in Standard play only
              if (!inSkirmish) {
                onModifyCommander(-siegeDamageVal, 0, 0, `💥 PERIMETER BREACH! ${en.type.toUpperCase()} damaged Citadel!`);
              }

              stateRef.current.combatTexts.push({
                text: `🚨 WALL IMPACT -${siegeDamageVal} HEART 🚨`,
                x: 140,
                y: en.y - 12,
                color: '#f87171',
                life: 35
              });
            }
          }
        }

        // C. Draw Enemy sprites
        const bob = Math.sin(ticks * 0.08 + en.x) * 2.2;
        const enemyImg = imagesRef.current[
          en.type === 'scrap_pile' ? 'golem' : 
          en.type === 'moder' ? 'boss' : en.type
        ];

        let hasDrawnEnemy = false;
        if (enemyImg && enemyImg.complete) {
          const size = en.type === 'moder' ? 44 : (en.type === 'scrap_pile' ? 36 : 28);
          ctx.drawImage(enemyImg, en.x - size / 2, en.y - size / 2 + bob, size, size);
          hasDrawnEnemy = true;
        }

        if (!hasDrawnEnemy) {
          // Fallback shapes representing isometric sprites
          ctx.fillStyle = '#09040e';
          ctx.fillRect(en.x - 4, en.y - 4 + bob, 8, 14);
        }

        // Reset opacity after death drawing complete
        if (isDead) {
          ctx.restore();
        } else {
          // Draw Active Enemy Health Bar
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillRect(en.x - 12, en.y - 23 + bob, 24, 3);
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(en.x - 12, en.y - 23 + bob, Math.ceil(24 * (en.hp / en.maxHp)), 3);
        }
      });

      // Filter dead and fully faded-out enemy entities
      stateRef.current.enemies = stateRef.current.enemies.filter((en) => {
        if (en.hp <= 0 && en.deathTimer !== undefined && en.deathTimer <= 0) {
          return false;
        }
        return true;
      });

      // DETECTIONS FOR VICTORY ASSIGNMENT IN WON SKIRMISHES:
      // If we are in won skirmish mode, and elapsed time has advanced, ensure we wipe remaining health smoothly so they die before second 14
      if (inSkirmish && isWinSkirmish && skirmishState.elapsed >= 11) {
        stateRef.current.enemies.forEach((e) => {
          if (e.hp > 0 && !e.deathTimer) {
            e.hp = 0; // Trigger death animations!
          }
        });
      }

      // UPDATE PARTICLES FLOW
      stateRef.current.particles = stateRef.current.particles.filter((p) => {
        p.life++;
        p.x += p.vx;
        p.y += p.vy;

        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.4, p.size * (1.0 - p.life / p.maxLife)), 0, Math.PI * 2);
        ctx.fill();

        return p.life < p.maxLife;
      });

      // UPDATE COMBAT FLOATING TEXTS
      stateRef.current.combatTexts = stateRef.current.combatTexts.filter((t) => {
        t.life--;
        t.y -= 0.55;

        ctx.fillStyle = t.color;
        ctx.font = 'bold 9px monospace';
        ctx.fillText(t.text, t.x - 6, t.y);

        return t.life > 0;
      });

      ctx.restore(); // Restore shake matrix

      animId = requestAnimationFrame(tick);
    };

    tick();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, [stats.level, stats.defenseRating, stats.xpNeeded, stats.inventory, skirmishState, strategy]);

  return (
    <div className="flex flex-col gap-4 animate-fade-in text-slate-100">
      
      {/* 18th-century Wood Cabin Border Container for Simulator */}
      <div className="relative border-4 border-amber-950 bg-[#1e293b] rounded-xl overflow-hidden shadow-2xl flex flex-col">
        
        {/* Title Cabin Strip */}
        <div className="bg-[#451a03] border-b border-[#D4AF37]/50 px-4 py-2 flex justify-between items-center z-10">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[#D4AF37] text-sm animate-pulse">sports_martial_arts</span>
            <span className="font-serif text-[12px] uppercase font-bold text-[#D4AF37] tracking-wider">
              Battlefield Sector: {levelTitle}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {onToggleRaidActive && (
              <button 
                onClick={(e) => {
                  e.preventDefault();
                  onToggleRaidActive();
                }}
                className={`border text-[9px] px-2 py-0.5 rounded transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 font-serif font-extrabold ${
                  stats.isRaidActive 
                    ? 'bg-amber-950/80 hover:bg-amber-900/90 border-amber-500 text-amber-200' 
                    : 'bg-indigo-950/80 hover:bg-indigo-900/90 border-indigo-500 text-indigo-200'
                }`}
                title="Manually override standard countdown cycle to test Day/Night states"
              >
                <span className="material-symbols-outlined text-[10px] select-none">
                  {stats.isRaidActive ? 'wb_sunny' : 'dark_mode'}
                </span>
                <span>{stats.isRaidActive ? 'DAYTIME' : 'NIGHT RAID'}</span>
              </button>
            )}
            <span className="bg-emerald-950 border border-emerald-500/40 text-emerald-400 font-mono text-[9px] px-2 py-0.5 rounded">
              Active Troops: {stateRef.current.troops.length}
            </span>
          </div>
        </div>

        {/* 16-BIT ISOMETRIC CLASSIC CANVAS AREA */}
        <div className="relative bg-slate-900 flex justify-center items-center overflow-hidden">
          <canvas 
            ref={canvasRef}
            width={400}
            height={240}
            onClick={handleCanvasClick}
            className="w-full h-auto bg-slate-950 aspect-[5/3] cursor-crosshair border-b border-amber-950/40"
            title="Click near enemies to fire Garrison Archery warnings!"
          />

          {skirmishState && skirmishState.active && (
            <div className="absolute top-2.5 right-2.5 bg-slate-950/90 border border-rose-500/50 rounded p-2 text-[8px] font-mono select-none pointer-events-none z-20 flex flex-col gap-1 shadow-lg max-w-[170px] backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-rose-400 font-extrabold uppercase tracking-widest text-[7.5px]">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                RAID ACTIVE
              </div>
              <div className="text-slate-200">
                Combat Time Left: {(() => {
                  const simLeft = skirmishState.simulatedLeft;
                  const mins = Math.floor(simLeft / 60);
                  const secs = Math.floor(simLeft % 60);
                  return `${mins}m ${secs.toString().padStart(2, '0')}s`;
                })()}
              </div>
              <div className="text-[7px] text-slate-400">
                Garrison Units: {stateRef.current.troops.length}
              </div>
              <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-0.5">
                <div 
                  className="h-full bg-rose-500 transition-all duration-1000 ease-linear" 
                  style={{ width: `${(skirmishState.elapsed / 15) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* TACTICAL RETREAT MSG OVERLAY */}
          {skirmishState && skirmishState.active && !skirmishState.isWin && skirmishState.elapsed >= 9 && (
            <div className="absolute inset-x-2 bottom-2 bg-black/90 border border-amber-600/60 rounded p-2 text-[9px] font-mono select-none pointer-events-none z-30 flex flex-col gap-1 shadow-lg backdrop-blur-sm transition-all animate-fade-in text-center items-center justify-center">
              <div className="flex items-center gap-1 text-amber-400 font-extrabold uppercase tracking-widest text-[9.5px]">
                <span className="material-symbols-outlined text-[11px] select-none animate-pulse">campaign</span>
                TACTICAL RETREAT ACTIVE
              </div>
              <p className="text-[8px] text-slate-300 max-w-[340px] leading-relaxed">
                "The Procrastination Horde has breached our stone palisades! Secure local garrison assets and establish secondary lines."
              </p>
              <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-1 max-w-[150px]">
                <div className="h-full bg-amber-500 animate-pulse w-full" />
              </div>
            </div>
          )}
          
          {/* Casting spell neon overlay tint */}
          {isCastingPotion && (
            <div className="absolute inset-0 bg-sky-500/10 pointer-events-none animate-pulse border-2 border-sky-400">
              <div className="absolute top-2 left-1/2 -translate-x-1/2 bg-sky-950 border border-sky-400 text-sky-300 font-serif font-bold text-[10px] uppercase py-0.5 px-3 rounded shadow animate-bounce">
                ⚡ Focus Potion Overdrive Activated! ⚡
              </div>
            </div>
          )}

          {/* Prompt instruction manual */}
          <div className="absolute bottom-1 right-2 bg-black/60 px-1.5 py-0.5 rounded text-[8px] font-mono text-slate-300 pointer-events-none">
            🖱️ Click near raiders to unleash Garrison Archery!
          </div>
        </div>

        {/* Strategies Mid-Battle Shifting Deck */}
        <div className="p-3 bg-amber-950/20 border-t border-[#D4AF37]/20 flex flex-col gap-2.5">
          <div className="flex justify-between items-center">
            <span className="font-serif text-[11px] uppercase tracking-wider text-amber-200 font-extrabold flex items-center gap-1">
              <span className="material-symbols-outlined text-[12px]">clinical_trial</span>
              Shift Battle Strategy Stance:
            </span>
            <span className="font-mono text-[10px] text-zinc-400">Stance: <span className="text-[#D4AF37] uppercase font-bold">{strategy}</span></span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => {
                setStrategy('phalanx');
                triggerToast("🛡️ Phalanx Stance selected. Raises defense absorb and tightens formations.", "info");
              }}
              className={`py-1.5 rounded text-[10px] font-serif font-bold uppercase tracking-tighter cursor-pointer border active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 ${
                strategy === 'phalanx'
                  ? 'bg-[#002366] text-[#D4AF37] border-[#D4AF37]'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-white/5'
              }`}
            >
              <span className="material-symbols-outlined text-sm">shield</span>
              <span>Phalanx</span>
            </button>

            <button
              onClick={() => {
                setStrategy('salvo');
                triggerToast("🔥 Gunpowder Salvo selected! Musketeers and Field Cannons gain +60% speed.", "info");
              }}
              className={`py-1.5 rounded text-[10px] font-serif font-bold uppercase tracking-tighter cursor-pointer border active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 ${
                strategy === 'salvo'
                  ? 'bg-[#4E0B0B] text-amber-200 border-[#D4AF37]'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-white/5'
              }`}
            >
              <span className="material-symbols-outlined text-sm">local_fire_department</span>
              <span>Salvo</span>
            </button>

            <button
              onClick={() => {
                setStrategy('cavalry');
                triggerToast("🐎 Cavalry Charge! Hussar horses gain +100% crit and sprint rates.", "info");
              }}
              className={`py-1.5 rounded text-[10px] font-serif font-bold uppercase tracking-tighter cursor-pointer border active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 ${
                strategy === 'cavalry'
                  ? 'bg-amber-950 text-amber-200 border-[#D4AF37]'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-white/5'
              }`}
            >
              <span className="material-symbols-outlined text-sm">star_rate</span>
              <span>Cavalry</span>
            </button>

            <button
              onClick={() => {
                setStrategy('retreat');
                triggerToast("💨 Strategic Pullback selected. Troops heal slowly, minimizing fatal wipes.", "info");
              }}
              className={`py-1.5 rounded text-[10px] font-serif font-bold uppercase tracking-tighter cursor-pointer border active:scale-95 transition-all flex flex-col items-center justify-center gap-0.5 ${
                strategy === 'retreat'
                  ? 'bg-emerald-950 text-emerald-300 border-[#D4AF37]'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-white/5'
              }`}
            >
              <span className="material-symbols-outlined text-sm">psychology</span>
              <span>Retreat</span>
            </button>
          </div>
        </div>
      </div>

      {/* Active Battle items / Spell triggers casting block */}
      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={castFocusPotion}
          disabled={potionsCount <= 0}
          className="bg-sky-950/80 border border-sky-400/40 rounded-xl p-3 flex flex-col justify-center items-center text-center active:scale-95 transition-transform cursor-pointer relative"
        >
          <div className="w-10 h-10 rounded-full bg-sky-900 flex items-center justify-center border border-sky-300 shadow">
            <span className="material-symbols-outlined text-sky-400 text-xl font-bold select-none animate-pulse">liquids</span>
          </div>
          <span className="font-serif text-[12px] font-bold text-sky-300 mt-2">Cast Focus Potion</span>
          <span className="font-mono text-[9px] text-sky-400 font-extrabold mt-0.5">{potionsCount} Potions Left</span>
        </button>

        <div className="bg-slate-950 border border-white/5 p-3 rounded-xl flex flex-col justify-center text-center">
          <span className="font-serif text-[10px] text-[#D4AF37]/80 uppercase tracking-widest font-extrabold pb-0.5">Citadel Stats</span>
          <span className="font-mono text-[14px] font-bold text-slate-200 mt-1">⚔️ Power Rating: {garrisonPower}</span>
          <span className="font-mono text-[10px] text-zinc-400 font-semibold mt-0.5">Enemies Repelled: {enemiesDefeated}</span>
        </div>
      </div>

      {/* Retro Ticker Terminal Logger Output lines */}
      <section className="bg-slate-950/90 border border-[#D4AF37]/35 p-3.5 rounded-xl font-mono text-[11px] leading-relaxed shadow-lg">
        <h4 className="font-serif font-bold text-[#D4AF37] uppercase text-xs tracking-wider mb-2 flex items-center gap-1.5 border-b border-[#D4AF37]/20 pb-1">
          <span className="material-symbols-outlined text-xs">gavel</span>
          Garrison Combat Records:
        </h4>
        <div className="flex flex-col gap-1.5 h-32 overflow-y-auto pr-1">
          {battleLogs.map((log, i) => (
            <div 
              key={i} 
              className={`pb-1 border-b border-white/5 last:border-0 ${
                log.includes('✅') ? 'text-green-400' :
                log.includes('⚠️') ? 'text-amber-400 font-bold' :
                log.includes('🛡️') ? 'text-sky-400' :
                log.includes('❌') || log.includes('🚨') ? 'text-red-400 font-bold' : 'text-slate-300'
              }`}
            >
              {log}
            </div>
          ))}
        </div>
      </section>

    </div>
  );
}
