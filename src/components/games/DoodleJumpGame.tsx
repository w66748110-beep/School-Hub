import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, ArrowLeft, ArrowRight } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'green' | 'blue' | 'spring';
  dx?: number;
}

export default function DoodleJumpGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('doodle_jump_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');

  const doodlerRef = useRef({
    x: 180,
    y: 350,
    width: 32,
    height: 32,
    vx: 0,
    vy: -10,
    facingLeft: false,
  });

  const platformsRef = useRef<Platform[]>([]);
  const cameraYRef = useRef<number>(0);
  const animIdRef = useRef<number>(0);
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  const CANVAS_WIDTH = 380;
  const CANVAS_HEIGHT = 560;
  const GRAVITY = 0.38;
  const BOUNCE_VELOCITY = -11.5;
  const SUPER_BOUNCE = -18.0;

  const initPlatforms = () => {
    const plats: Platform[] = [
      { x: 150, y: 500, width: 70, height: 12, type: 'green' },
      { x: 80, y: 420, width: 70, height: 12, type: 'green' },
      { x: 230, y: 340, width: 70, height: 12, type: 'blue', dx: 1.5 },
      { x: 120, y: 260, width: 70, height: 12, type: 'spring' },
      { x: 250, y: 180, width: 70, height: 12, type: 'green' },
      { x: 100, y: 100, width: 70, height: 12, type: 'green' },
      { x: 200, y: 20, width: 70, height: 12, type: 'blue', dx: -1.5 },
    ];
    platformsRef.current = plats;
  };

  const startGame = () => {
    doodlerRef.current = {
      x: 180,
      y: 450,
      width: 32,
      height: 32,
      vx: 0,
      vy: BOUNCE_VELOCITY,
      facingLeft: false,
    };
    cameraYRef.current = 0;
    initPlatforms();
    setScore(0);
    setGameState('playing');
    sound.playClick();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
      }
      if (e.code === 'Space' && gameState === 'idle') {
        startGame();
      }
      if (e.code === 'KeyR' && gameState === 'gameover') {
        startGame();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = false;
      }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      // Background: Graph Paper Look
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Grid lines
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      const gridSize = 25;
      for (let x = 0; x < CANVAS_WIDTH; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }
      for (let y = 0; y < CANVAS_HEIGHT; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }

      if (gameState === 'playing') {
        const doodler = doodlerRef.current;

        // Horizontal movement
        if (keysRef.current.left) {
          doodler.vx = -4.5;
          doodler.facingLeft = true;
        } else if (keysRef.current.right) {
          doodler.vx = 4.5;
          doodler.facingLeft = false;
        } else {
          doodler.vx *= 0.85;
        }

        doodler.x += doodler.vx;

        // Screen wrap
        if (doodler.x > CANVAS_WIDTH) doodler.x = -doodler.width;
        if (doodler.x < -doodler.width) doodler.x = CANVAS_WIDTH;

        // Vertical physics
        doodler.vy += GRAVITY;
        doodler.y += doodler.vy;

        // Camera scroll up
        if (doodler.y < CANVAS_HEIGHT * 0.45) {
          const deltaY = CANVAS_HEIGHT * 0.45 - doodler.y;
          doodler.y = CANVAS_HEIGHT * 0.45;
          cameraYRef.current += deltaY;

          setScore((prev) => {
            const next = Math.floor(cameraYRef.current);
            if (next > highScore) {
              setHighScore(next);
              try {
                localStorage.setItem('doodle_jump_high', next.toString());
              } catch {}
            }
            return next;
          });

          // Shift platforms down
          platformsRef.current.forEach((p) => {
            p.y += deltaY;
          });
        }

        // Move moving platforms
        platformsRef.current.forEach((p) => {
          if (p.type === 'blue' && p.dx) {
            p.x += p.dx;
            if (p.x < 10 || p.x + p.width > CANVAS_WIDTH - 10) {
              p.dx = -p.dx;
            }
          }
        });

        // Platform recycling
        for (let i = platformsRef.current.length - 1; i >= 0; i--) {
          const p = platformsRef.current[i];
          if (p.y > CANVAS_HEIGHT) {
            platformsRef.current.splice(i, 1);
            // Spawn new platform near the top
            const highestY = Math.min(...platformsRef.current.map((plat) => plat.y));
            const newY = highestY - Math.floor(Math.random() * 45 + 55);
            const randType = Math.random();
            const type: Platform['type'] = randType > 0.8 ? 'spring' : randType > 0.5 ? 'blue' : 'green';

            platformsRef.current.push({
              x: Math.floor(Math.random() * (CANVAS_WIDTH - 80)),
              y: newY,
              width: 70,
              height: 12,
              type,
              dx: type === 'blue' ? (Math.random() > 0.5 ? 1.5 : -1.5) : undefined,
            });
          }
        }

        // Bouncing on platforms (only when falling downwards)
        if (doodler.vy > 0) {
          platformsRef.current.forEach((p) => {
            const feetX = doodler.x + doodler.width / 2;
            const feetY = doodler.y + doodler.height;

            if (
              feetX >= p.x &&
              feetX <= p.x + p.width &&
              feetY >= p.y &&
              feetY <= p.y + p.height + 8
            ) {
              if (p.type === 'spring') {
                doodler.vy = SUPER_BOUNCE;
                sound.playSecretUnlock();
              } else {
                doodler.vy = BOUNCE_VELOCITY;
                sound.playJump();
              }
            }
          });
        }

        // Fall out of screen = Game Over
        if (doodler.y > CANVAS_HEIGHT + 30) {
          handleGameOver();
        }
      }

      // Draw platforms
      platformsRef.current.forEach((p) => {
        if (p.type === 'spring') {
          ctx.fillStyle = '#22c55e';
          ctx.fillRect(p.x, p.y, p.width, p.height);
          // Spring coil on top
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(p.x + p.width / 2 - 6, p.y - 8, 12, 8);
        } else if (p.type === 'blue') {
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(p.x, p.y, p.width, p.height);
        } else {
          ctx.fillStyle = '#84cc16';
          ctx.fillRect(p.x, p.y, p.width, p.height);
        }
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x, p.y, p.width, p.height);
      });

      // Draw Doodler
      const doodler = doodlerRef.current;
      ctx.save();
      ctx.translate(doodler.x + doodler.width / 2, doodler.y + doodler.height / 2);
      if (doodler.facingLeft) {
        ctx.scale(-1, 1);
      }

      // Cute Green Alien body
      ctx.fillStyle = '#84cc16';
      ctx.beginPath();
      ctx.arc(0, -2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3f6212';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Snout / Nose
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(10, -4, 10, 6);
      ctx.strokeRect(10, -4, 10, 6);

      // Four little feet
      ctx.fillStyle = '#65a30d';
      ctx.fillRect(-10, 10, 5, 6);
      ctx.fillRect(-3, 10, 5, 6);
      ctx.fillRect(4, 10, 5, 6);

      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(5, -6, 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // Top Score HUD
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 22px monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`ALTITUDE: ${score}`, 20, 36);

      animIdRef.current = requestAnimationFrame(render);
    };

    const handleGameOver = () => {
      sound.playCrash();
      setGameState('gameover');
      updateGameStats('doodle_jump', score, false);
    };

    animIdRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animIdRef.current);
  }, [gameState, score, highScore]);

  return (
    <div className="flex flex-col items-center gap-4 max-w-sm mx-auto animate-fade-in">
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block"
        />

        {gameState === 'idle' && (
          <div
            onClick={startGame}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer p-6 text-center select-none"
          >
            <div className="text-4xl mb-2 animate-bounce">🦘</div>
            <h2 className="text-2xl font-black text-white font-mono uppercase mb-2">
              Doodle Jump
            </h2>
            <p className="text-xs text-emerald-300 font-mono mb-4">
              [A / D] or [Left / Right Arrow] to Steer
            </p>
            <button className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 shadow-lg">
              Click or Space to Jump
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl max-w-xs w-full">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase mb-1">
                Fell into the Abyss
              </div>
              <div className="text-2xl font-black text-white font-mono mb-1">
                Altitude: {score}
              </div>
              <div className="text-xs text-amber-400 font-mono mb-4">
                Record: {highScore}
              </div>

              <button
                onClick={startGame}
                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Jump Again (R)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between w-full text-xs text-slate-400 px-2 font-mono">
        <div>Steer: [A / D] or [← / →]</div>
        <div className="flex items-center gap-1 text-amber-400">
          <Trophy className="w-3.5 h-3.5" /> Best: {highScore}
        </div>
      </div>
    </div>
  );
}
