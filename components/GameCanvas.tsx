import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Entity, EntityType, Vector2, SlicePoint, Language, FoodItem } from '../types';
import { 
  GRAVITY, FOOD_ITEMS, CHOPSTICK_REACH,
  MAX_LIVES, TRANSLATIONS
} from '../constants';

interface GameCanvasProps {
  onGameOver: (score: number, collectedItems: string[]) => void;
  onScoreUpdate: (score: number) => void;
  onLivesUpdate: (lives: number) => void;
  onOrderComplete: () => void;
  onWrongHit: () => void;
  currentOrder: FoodItem | null;
  isPlaying: boolean;
  gameResetTrigger: number;
  language: Language;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  onGameOver, 
  onScoreUpdate, 
  onLivesUpdate, 
  onOrderComplete, 
  onWrongHit,
  currentOrder,
  isPlaying,
  gameResetTrigger,
  language
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Game State Refs
  const entitiesRef = useRef<Entity[]>([]);
  const chopstickPosRef = useRef<Vector2>({ x: -100, y: -100 }); 
  const scoreRef = useRef(0);
  const livesRef = useRef(MAX_LIVES);
  const gatheredRef = useRef<string[]>([]);
  const lastTimeRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const animationFrameRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const isAutoPlayRef = useRef(false);
  const currentOrderRef = useRef<FoodItem | null>(null);
  const isHoldingRef = useRef(false); // Visual state for chopsticks (open/closed)

  const t = TRANSLATIONS[language];

  // Sync prop to ref
  useEffect(() => {
    currentOrderRef.current = currentOrder;
  }, [currentOrder]);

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

  const playSound = (type: 'catch' | 'wrong') => {
    if (!audioCtxRef.current) return;
    const ctx = audioCtxRef.current;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    
    if (type === 'catch') {
      osc.type = 'triangle'; // Crisper sound for chopstick click
      osc.frequency.setValueAtTime(1000, now);
      osc.frequency.exponentialRampToValueAtTime(1500, now + 0.05);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.linearRampToValueAtTime(50, now + 0.3);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.3);
    }
  };

  const spawnEntity = (canvasWidth: number, canvasHeight: number) => {
    let base: FoodItem;
    const required = currentOrderRef.current;

    if (required && Math.random() < 0.55) { 
      base = required;
    } else {
       const distractions = FOOD_ITEMS.filter(f => !required || f.name !== required.name);
       base = distractions[Math.floor(Math.random() * distractions.length)];
    }
    
    const x = Math.random() * (canvasWidth - 100) + 50;
    const y = canvasHeight + 50;
    const vx = (canvasWidth / 2 - x) * (Math.random() * 0.01 + 0.005);
    const vy = -(Math.random() * 4 + 11); 

    entitiesRef.current.push({
      id: Math.random().toString(36).substr(2, 9),
      type: EntityType.FOOD,
      x,
      y,
      vx,
      vy,
      rotation: 0,
      rotationSpeed: (Math.random() - 0.5) * 0.1,
      radius: 40,
      emoji: base.emoji,
      name: base.name,
      life: 100,
      scale: 1,
      color: base.color,
      isTarget: required ? base.name === required.name : false,
      isCaught: false,
      opacity: 1
    });
  };

  const createParticles = (entity: Entity, isCorrect: boolean) => {
    for (let i = 0; i < 6; i++) {
      const speed = Math.random() * 3 + 1;
      const angle = Math.random() * Math.PI * 2;
      
      entitiesRef.current.push({
        id: Math.random().toString(),
        type: EntityType.PARTICLE,
        x: entity.x,
        y: entity.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rotation: 0,
        rotationSpeed: 0.1,
        radius: isCorrect ? 4 : 3,
        emoji: '',
        name: 'part',
        life: 30,
        scale: Math.random() * 0.5 + 0.2,
        color: isCorrect ? '#fbbf24' : '#ef4444' 
      });
    }
  };

  const checkCollisions = () => {
    const pos = chopstickPosRef.current;
    let anyCaught = false;
    
    entitiesRef.current.forEach(entity => {
      if (entity.type === EntityType.PARTICLE || entity.life <= 0 || entity.isCaught) {
          if (entity.isCaught) anyCaught = true;
          return;
      }

      // Check distance to cursor
      const dx = entity.x - pos.x;
      const dy = entity.y - pos.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Hitbox logic
      if (dist < CHOPSTICK_REACH + (entity.radius * 0.5)) {
        const target = currentOrderRef.current;
        
        if (target && entity.name === target.name) {
            // Correct Pick: STICK AND FADE
            entity.isCaught = true;
            entity.vx = 0;
            entity.vy = 0;
            
            playSound('catch');
            scoreRef.current += 1;
            onScoreUpdate(scoreRef.current);
            gatheredRef.current.push(entity.name);
            createParticles(entity, true);
            onOrderComplete(); 
            anyCaught = true;
        } else {
            // Wrong Pick: Bounce away & Damage
            entity.vy = 10; // Knock down
            entity.vx = (Math.random() - 0.5) * 20;
            
            playSound('wrong');
            livesRef.current -= 1;
            onLivesUpdate(livesRef.current);
            onWrongHit(); 
            createParticles(entity, false);
            
            if (livesRef.current <= 0) {
                endGame();
            }
        }
      }
    });

    isHoldingRef.current = anyCaught;
  };

  const update = (dt: number) => {
    if (!canvasRef.current || !isPlaying) return;
    const canvas = canvasRef.current;
    const width = canvas.width;
    const height = canvas.height;

    // Auto Play Logic
    if (isAutoPlayRef.current) {
        // Only seek if not currently holding something
        if (!isHoldingRef.current) {
            const targetEntity = entitiesRef.current.find(e => 
                e.type === EntityType.FOOD && 
                e.life > 0 && 
                !e.isCaught &&
                currentOrderRef.current && 
                e.name === currentOrderRef.current.name &&
                e.y < height - 50 && e.y > 0
            );

            if (targetEntity) {
                const dx = targetEntity.x - chopstickPosRef.current.x;
                const dy = targetEntity.y - chopstickPosRef.current.y;
                chopstickPosRef.current.x += dx * 0.25; 
                chopstickPosRef.current.y += dy * 0.25;
            } else {
                // Idle center
                const dx = (width/2) - chopstickPosRef.current.x;
                const dy = (height - 200) - chopstickPosRef.current.y;
                chopstickPosRef.current.x += dx * 0.1;
                chopstickPosRef.current.y += dy * 0.1;
            }
        }
    }

    checkCollisions();

    // Spawning
    spawnTimerRef.current += dt;
    const spawnRate = Math.max(500, 1100 - Math.min(scoreRef.current * 15, 600));

    if (spawnTimerRef.current > spawnRate) {
      spawnEntity(width, height);
      spawnTimerRef.current = 0;
    }

    // Update Entities
    entitiesRef.current.forEach(entity => {
      if (entity.isCaught) {
          // --- STICKY LOGIC ---
          // Stick to chopstick position
          entity.x = chopstickPosRef.current.x;
          entity.y = chopstickPosRef.current.y + 20; // Slightly below tip
          
          // Fade and Shrink
          entity.opacity = (entity.opacity || 1) - 0.08;
          entity.scale = (entity.scale || 1) - 0.08;

          // Remove when invisible
          if ((entity.opacity || 0) <= 0 || (entity.scale || 0) <= 0) {
              entity.life = 0;
              isHoldingRef.current = false; // Release hold visual
          }
      } else {
          // --- NORMAL PHYSICS ---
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
            entity.life = 0;
          }
      }
    });

    entitiesRef.current = entitiesRef.current.filter(e => e.life > 0);
  };

  const render = () => {
    if (!canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    const width = canvasRef.current.width;
    const height = canvasRef.current.height;

    ctx.clearRect(0, 0, width, height);

    // Auto Play Indicator
    if (isAutoPlayRef.current) {
        ctx.save();
        ctx.font = 'bold 20px "Fredoka"';
        ctx.fillStyle = '#64748b';
        ctx.textAlign = 'center';
        ctx.fillText(t.autoPilotActive, width / 2, 100);
        ctx.restore();
    }

    // Draw Entities
    entitiesRef.current.forEach(entity => {
      ctx.save();
      ctx.translate(entity.x, entity.y);
      ctx.rotate(entity.rotation);
      ctx.globalAlpha = entity.opacity !== undefined ? entity.opacity : 1;
      
      const currentScale = entity.scale !== undefined ? entity.scale : 1;
      ctx.scale(currentScale, currentScale);

      if (entity.type === EntityType.PARTICLE) {
        ctx.fillStyle = entity.color;
        ctx.globalAlpha = (entity.life / 40) * (entity.opacity || 1);
        ctx.beginPath();
        ctx.arc(0, 0, entity.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Draw Food Emoji
        if (entity.isTarget && !entity.isCaught) {
            ctx.shadowColor = '#ffff00';
            ctx.shadowBlur = 25;
        }
        ctx.font = `${entity.radius * 2}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(entity.emoji, 0, 0);
        ctx.shadowBlur = 0;
      }
      ctx.restore();
    });

    // --- DRAW CHOPSTICKS (At Mouse Position) ---
    if (isPlaying) {
        const cx = chopstickPosRef.current.x;
        const cy = chopstickPosRef.current.y;
        
        ctx.save();
        ctx.translate(cx, cy);

        // Draw Chopsticks
        ctx.lineCap = 'round';
        ctx.strokeStyle = '#92400e'; // Brown-800
        
        // Shadow
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 5;

        const isOpen = !isHoldingRef.current;
        const angle = isOpen ? 15 : 5; // Degrees
        const length = 180;
        
        // Convert to radians
        const rad = (angle * Math.PI) / 180;

        // Stick 1 (Left) - angled out from bottom
        ctx.beginPath();
        ctx.lineWidth = 10;
        // Tip (0,0) -> Handle (-x, -y)
        ctx.moveTo(-5, 0); 
        ctx.lineTo(-Math.sin(rad) * length, -Math.cos(rad) * length);
        ctx.stroke();

        // Stick 2 (Right)
        ctx.beginPath();
        // Tip (0,0) -> Handle (x, -y)
        ctx.moveTo(5, 0); 
        ctx.lineTo(Math.sin(rad) * length, -Math.cos(rad) * length);
        ctx.stroke();

        // Decoration on Handle (Top)
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#fbbf24'; // Gold cap
        
        // Cap 1
        ctx.beginPath();
        ctx.arc(-Math.sin(rad) * length, -Math.cos(rad) * length, 6, 0, Math.PI * 2);
        ctx.fill();

        // Cap 2
        ctx.beginPath();
        ctx.arc(Math.sin(rad) * length, -Math.cos(rad) * length, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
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

  useEffect(() => {
    if (isPlaying) {
      entitiesRef.current = [];
      scoreRef.current = 0;
      livesRef.current = MAX_LIVES;
      gatheredRef.current = [];
      isAutoPlayRef.current = false;
      lastTimeRef.current = performance.now();
      isHoldingRef.current = false;
      
      if (canvasRef.current) {
          chopstickPosRef.current = { 
              x: canvasRef.current.width / 2, 
              y: canvasRef.current.height - 150 
          };
      }

      onScoreUpdate(0);
      onLivesUpdate(MAX_LIVES);
      
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(gameLoop);
    } else {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [isPlaying, gameResetTrigger]);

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
  const handleInputMove = (x: number, y: number) => {
      if (!isAutoPlayRef.current) {
          chopstickPosRef.current = { x, y };
      }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPlaying) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    handleInputMove(e.clientX - rect.left, e.clientY - rect.top);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isPlaying) return;
    const rect = canvasRef.current!.getBoundingClientRect();
    const touch = e.touches[0];
    handleInputMove(touch.clientX - rect.left, touch.clientY - rect.top);
  };

  return (
    <div ref={containerRef} className="w-full h-full relative overflow-hidden touch-none">
      <canvas
        ref={canvasRef}
        className={`block touch-none ${isAutoPlayRef.current ? 'cursor-default' : 'cursor-none'}`}
        onMouseMove={handleMouseMove}
        onTouchMove={handleTouchMove}
        onTouchStart={handleTouchMove}
      />
    </div>
  );
};

export default GameCanvas;