import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Entity, EntityType, Vector2, SlicePoint, Language } from '../types';
import { 
  GRAVITY, BLADE_COLOR, BLADE_WIDTH, VEGETABLES, BOMB, RAINBOW_FRUIT,
  MIN_SWIPE_DISTANCE, MAX_LIVES, 
  BONUS_MULTIPLIER, BONUS_DURATION_MS, COMBO_THRESHOLD, COMBO_TIMEOUT_MS,
  TRANSLATIONS
} from '../constants';
import { Maximize, RotateCcw } from 'lucide-react';

interface GameCanvasProps {
  onGameOver: (score: number, collectedVeggies: string[]) => void;
  onScoreUpdate: (score: number) => void;
  onLivesUpdate: (lives: number) => void;
  onBonusChange: (isActive: boolean) => void;
  isPlaying: boolean;
  gameResetTrigger: number;
  language: Language;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  onGameOver, 
  onScoreUpdate, 
  onLivesUpdate,
  onBonusChange,
  isPlaying,
  gameResetTrigger,
  language
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Game State Refs (Mutable for performance)
  const entitiesRef = useRef<Entity[]>([]);
  const slicePointsRef = useRef<SlicePoint[]>([]);
  const scoreRef = useRef(0);
  const livesRef = useRef(MAX_LIVES);
  const gatheredRef = useRef<string[]>([]);
  const lastTimeRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const isMouseDownRef = useRef(false);
  const animationFrameRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isAutoPlayRef = useRef(false);

  // Bonus & Combo Refs
  const comboCountRef = useRef(0);
  const lastSliceTimeRef = useRef(0);
  const bonusEndTimeRef = useRef(0);

  const t = TRANSLATIONS[language];

  // Initialize Audio
  useEffect(() => {
    try {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (e) {
      console.warn("Audio context failed to initialize");
    }
  }, []);

  // Keyboard Listeners (Auto Play)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F4') {
        isAutoPlayRef.current = !isAutoPlayRef.current;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const playSound = (type: 'slice' | 'bomb' | 'throw' | 'bonus') => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    
    if (type === 'slice') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800, now);
      osc.frequency.exponentialRampToValueAtTime(100, now + 0.1);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === 'bomb') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(100, now);
      osc.frequency.exponentialRampToValueAtTime(10, now + 0.5);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    } else if (type === 'bonus') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.linearRampToValueAtTime(880, now + 0.1);
      osc.frequency.linearRampToValueAtTime(1760, now + 0.3);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.5);
      osc.start(now);
      osc.stop(now + 0.5);
    }
  };

  const spawnEntity = (canvasWidth: number, canvasHeight: number, forceEntity?: typeof RAINBOW_FRUIT) => {
    let base;
    let type = EntityType.VEGETABLE;

    if (forceEntity) {
      base = forceEntity;
    } else {
      const isBomb = Math.random() < 0.15; // 15% chance for bomb
      if (isBomb) {
        base = BOMB;
        type = EntityType.BOMB;
      } else {
        base = VEGETABLES[Math.floor(Math.random() * VEGETABLES.length)];
      }
    }
    
    const x = Math.random() * (canvasWidth - 100) + 50;
    const y = canvasHeight + 50;
    
    // Calculate velocity to land somewhat in the middle
    const vx = (canvasWidth / 2 - x) * (Math.random() * 0.01 + 0.005);
    const vy = -(Math.random() * 5 + 12); // Upward force

    entitiesRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      type: type,
      x,
      y,
      vx,
      vy,
      rotation: 0,
      rotationSpeed: (Math.random() - 0.5) * 0.2,
      radius: 40,
      emoji: base.emoji,
      name: base.name,
      life: 100,
      scale: 1,
      color: base.color,
      isBonus: (base as any).isBonus
    });
  };

  const createParticles = (entity: Entity) => {
    for (let i = 0; i < 8; i++) {
      const speed = Math.random() * 5 + 2;
      const angle = Math.random() * Math.PI * 2;
      // If bonus fruit, use random rainbow colors for particles
      const color = entity.isBonus 
        ? `hsl(${Math.random() * 360}, 100%, 50%)` 
        : entity.color;

      entitiesRef.current.push({
        id: Math.random().toString(),
        type: EntityType.PARTICLE,
        x: entity.x,
        y: entity.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rotation: 0,
        rotationSpeed: 0.1,
        radius: 5,
        emoji: '',
        name: 'part',
        life: 30, // Frames
        scale: Math.random() * 0.5 + 0.2,
        color: color
      });
    }
  };

  const checkCollisions = (p1: Vector2, p2: Vector2) => {
    let hitSomething = false;

    // Line segment vs Circle collision
    entitiesRef.current.forEach(entity => {
      if (entity.type === EntityType.PARTICLE || entity.life <= 0) return;

      // Simple distance check to segment
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const l2 = dx * dx + dy * dy;
      
      let t = ((entity.x - p1.x) * dx + (entity.y - p1.y) * dy) / l2;
      t = Math.max(0, Math.min(1, t));
      
      const px = p1.x + t * dx;
      const py = p1.y + t * dy;
      
      const dist = Math.sqrt((entity.x - px) ** 2 + (entity.y - py) ** 2);

      if (dist < entity.radius) {
        // Hit!
        hitSomething = true;
        entity.life = 0; // Mark for removal

        if (entity.type === EntityType.BOMB) {
          playSound('bomb');
          livesRef.current = 0;
          onLivesUpdate(0);
          endGame();
        } else {
          // It's a vegetable or bonus
          const now = performance.now();
          const isBonusActive = now < bonusEndTimeRef.current;
          const points = 1 * (isBonusActive ? BONUS_MULTIPLIER : 1);
          
          scoreRef.current += points;
          onScoreUpdate(scoreRef.current);
          
          if (entity.isBonus) {
             playSound('bonus');
             bonusEndTimeRef.current = now + BONUS_DURATION_MS;
             onBonusChange(true);
          } else {
             playSound('slice');
             gatheredRef.current.push(entity.name);
             
             // Logic for Combo / Rapid cuts
             if (now - lastSliceTimeRef.current < COMBO_TIMEOUT_MS) {
                comboCountRef.current += 1;
             } else {
                comboCountRef.current = 1;
             }
             lastSliceTimeRef.current = now;

             // Spawn Rainbow Fruit on Combo Threshold
             if (comboCountRef.current >= COMBO_THRESHOLD) {
                comboCountRef.current = 0; // Reset combo
                if (canvasRef.current) {
                   spawnEntity(canvasRef.current.width, canvasRef.current.height, RAINBOW_FRUIT);
                }
             }
          }

          createParticles(entity);
        }
      }
    });

    return hitSomething;
  };

  const update = (dt: number) => {
    if (!canvasRef.current || !isPlaying) return;
    const canvas = canvasRef.current;
    const width = canvas.width;
    const height = canvas.height;

    // Check Bonus Expiration
    if (bonusEndTimeRef.current > 0 && performance.now() > bonusEndTimeRef.current) {
        bonusEndTimeRef.current = 0;
        onBonusChange(false);
    }

    // Auto Play Logic
    if (isAutoPlayRef.current) {
      entitiesRef.current.forEach(entity => {
         // Target vegetables and bonuses that are alive and on screen
         if (entity.life > 0 && entity.y < height && (entity.type === EntityType.VEGETABLE || entity.isBonus)) {
            // Check bomb proximity (Safety buffer)
            const bombNearby = entitiesRef.current.some(b => 
               b.type === EntityType.BOMB && 
               b.life > 0 &&
               Math.hypot(b.x - entity.x, b.y - entity.y) < 140
            );

            if (!bombNearby) {
               // Perform slice through the entity
               const angle = Math.random() * Math.PI;
               const len = 60;
               const p1 = { x: entity.x - Math.cos(angle) * len, y: entity.y - Math.sin(angle) * len, life: 5 };
               const p2 = { x: entity.x + Math.cos(angle) * len, y: entity.y + Math.sin(angle) * len, life: 5 };
               
               // Add visual trail
               slicePointsRef.current.push(p1, p2);
               // Perform cut
               checkCollisions(p1, p2);
            }
         }
      });
    }

    // Spawning
    spawnTimerRef.current += dt;
    // Spawn rate logic (faster as score increases)
    const spawnRate = Math.max(400, 1000 - Math.min(scoreRef.current * 10, 600));
    
    // Increase spawn rate significantly during bonus mode
    const effectiveSpawnRate = (performance.now() < bonusEndTimeRef.current) ? spawnRate / 1.5 : spawnRate;

    if (spawnTimerRef.current > effectiveSpawnRate) {
      spawnEntity(width, height);
      spawnTimerRef.current = 0;
    }

    // Update Entities
    entitiesRef.current.forEach(entity => {
      if (entity.type !== EntityType.PARTICLE) {
        entity.vy += GRAVITY;
      }
      
      entity.x += entity.vx;
      entity.y += entity.vy;
      entity.rotation += entity.rotationSpeed;

      if (entity.type === EntityType.PARTICLE) {
        entity.life--;
        entity.vy += GRAVITY * 0.5;
      } else if (entity.y > height + 60 && entity.life > 0) {
        // Fell off screen
        entity.life = 0;
        // Losing life only if it's a regular vegetable (not bonus, not bomb)
        if (entity.type === EntityType.VEGETABLE && !entity.isBonus) {
           livesRef.current--;
           onLivesUpdate(livesRef.current);
           if (livesRef.current <= 0) {
             endGame();
           }
        }
      }
    });

    // Remove dead entities
    entitiesRef.current = entitiesRef.current.filter(e => e.life > 0);

    // Update Blade Trail
    slicePointsRef.current = slicePointsRef.current
      .map(p => ({ ...p, life: p.life - 1 }))
      .filter(p => p.life > 0);
  };

  const render = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const width = canvasRef.current.width;
    const height = canvasRef.current.height;

    ctx.clearRect(0, 0, width, height);

    // Render Auto Play Indicator
    if (isAutoPlayRef.current) {
        ctx.save();
        ctx.font = 'bold 24px "Cinzel", "Prompt", serif';
        ctx.fillStyle = '#facc15'; // Yellow-400
        ctx.textAlign = 'center';
        ctx.shadowColor = 'rgba(0,0,0,0.8)';
        ctx.shadowBlur = 10;
        ctx.fillText(t.autoPilotActive, width / 2, 100);
        ctx.restore();
    }

    // Render Entities
    entitiesRef.current.forEach(entity => {
      ctx.save();
      ctx.translate(entity.x, entity.y);
      ctx.rotate(entity.rotation);

      if (entity.type === EntityType.PARTICLE) {
        ctx.fillStyle = entity.color;
        ctx.globalAlpha = entity.life / 30;
        ctx.beginPath();
        ctx.arc(0, 0, entity.radius * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.font = `${entity.radius * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Glow effect for Bonus Fruit
        if (entity.isBonus) {
            ctx.shadowColor = `hsl(${Date.now() / 5 % 360}, 100%, 50%)`;
            ctx.shadowBlur = 30;
        } else {
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 15;
        }
        
        ctx.fillText(entity.emoji, 0, 0);
      }

      ctx.restore();
    });

    // Render Blade
    if (slicePointsRef.current.length > 1) {
      ctx.beginPath();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      
      const isBonus = performance.now() < bonusEndTimeRef.current;

      for (let i = 1; i < slicePointsRef.current.length; i++) {
        const p1 = slicePointsRef.current[i - 1];
        const p2 = slicePointsRef.current[i];
        
        // Skip rendering if distance is too large (prevents jumping lines from auto slice)
        const dist = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        if (dist > 100) {
            ctx.beginPath();
            continue;
        }
        
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        
        // Gradient stroke based on life
        ctx.lineWidth = BLADE_WIDTH * (p2.life / 15);
        
        // Rainbow blade during bonus
        if (isBonus) {
             const hue = (Date.now() / 2 + i * 20) % 360;
             ctx.strokeStyle = `hsl(${hue}, 100%, 60%)`;
             ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
             ctx.shadowBlur = 10;
        } else {
             ctx.strokeStyle = BLADE_COLOR;
             ctx.shadowColor = '#d4af37';
             ctx.shadowBlur = 10;
        }

        ctx.stroke();
        ctx.beginPath(); // Reset path
      }
    }
  };

  const gameLoop = (time: number) => {
    if (!isPlaying) return;
    const dt = time - lastTimeRef.current;
    lastTimeRef.current = time;

    update(dt);
    render();
    animationFrameRef.current = requestAnimationFrame(gameLoop);
  };

  const endGame = () => {
    onGameOver(scoreRef.current, gatheredRef.current);
  };

  // Reset Game Logic
  useEffect(() => {
    if (isPlaying) {
      entitiesRef.current = [];
      slicePointsRef.current = [];
      scoreRef.current = 0;
      livesRef.current = MAX_LIVES;
      gatheredRef.current = [];
      comboCountRef.current = 0;
      bonusEndTimeRef.current = 0;
      isAutoPlayRef.current = false; // Reset auto play on new game
      lastTimeRef.current = performance.now();
      onScoreUpdate(0);
      onLivesUpdate(MAX_LIVES);
      onBonusChange(false);
      
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } else {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    return () => cancelAnimationFrame(animationFrameRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPlaying, gameResetTrigger]); // Re-run when play starts or reset trigger changes

  // Resize Handler
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current && canvasRef.current) {
        canvasRef.current.width = containerRef.current.clientWidth;
        canvasRef.current.height = containerRef.current.clientHeight;
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Input Handlers
  const addSlicePoint = (x: number, y: number) => {
    const newPoint = { x, y, life: 10 };
    
    if (slicePointsRef.current.length > 0) {
      const lastPoint = slicePointsRef.current[slicePointsRef.current.length - 1];
      const dist = Math.hypot(newPoint.x - lastPoint.x, newPoint.y - lastPoint.y);

      // Only register a cut (and add the point) if the movement is significant (swipe vs click)
      if (dist > MIN_SWIPE_DISTANCE) {
         checkCollisions(lastPoint, newPoint);
         slicePointsRef.current.push(newPoint);
         
         if (slicePointsRef.current.length > 10) {
           slicePointsRef.current.shift();
         }
      }
    } else {
      // Always add the first point of a stroke
      slicePointsRef.current.push(newPoint);
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isMouseDownRef.current || !isPlaying) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    addSlicePoint(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPlaying) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const touch = e.touches[0];
    addSlicePoint(touch.clientX - rect.left, touch.clientY - rect.top);
  };

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden touch-none">
      <canvas
        ref={canvasRef}
        className="block touch-none cursor-crosshair"
        onMouseDown={(e) => {
           isMouseDownRef.current = true;
           // Reset trail on new stroke to prevent teleport cuts
           slicePointsRef.current = []; 
           handleMouseMove(e);
        }}
        onMouseUp={() => isMouseDownRef.current = false}
        onMouseLeave={() => isMouseDownRef.current = false}
        onMouseMove={handleMouseMove}
        onTouchStart={(e) => {
           // Reset trail on new stroke to prevent teleport cuts
           slicePointsRef.current = []; 
           const rect = canvasRef.current!.getBoundingClientRect();
           const touch = e.touches[0];
           addSlicePoint(touch.clientX - rect.left, touch.clientY - rect.top);
        }}
        onTouchMove={handleTouchMove}
      />
      {!isPlaying && scoreRef.current === 0 && (
         <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
             <span className="text-white/30 text-xl animate-pulse font-cinzel">{t.swipeToSlice}</span>
         </div>
      )}
    </div>
  );
};

export default GameCanvas;