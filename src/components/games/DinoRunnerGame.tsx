import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, ArrowUp, ArrowDown } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

interface Cactus {
  x: number;
  width: number;
  height: number;
  type: 'small' | 'large' | 'cluster';
}

interface BirdHazard {
  x: number;
  y: number;
  wingUp: boolean;
}

export default function DinoRunnerGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('dino_runner_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');

  // Dino state
  const dinoRef = useRef({
    x: 50,
    y: 190,
    baseY: 190,
    width: 44,
    height: 48,
    velocityY: 0,
    isJumping: false,
    isDucking: false,
    gravity: 0.85,
    jumpVelocity: -14.5,
    legStep: 0,
  });

  const speedRef = useRef<number>(6.5);
  const obstaclesRef = useRef<Cactus[]>([]);
  const birdsRef = useRef<BirdHazard[]>([]);
  const frameCountRef = useRef<number>(0);
  const animIdRef = useRef<number>(0);

  const CANVAS_WIDTH = 640;
  const CANVAS_HEIGHT = 260;
  const GROUND_Y = 220;

  const jump = () => {
    if (gameState === 'idle') {
      startGame();
      return;
    }
    if (gameState === 'gameover') {
      startGame();
      return;
    }
    const dino = dinoRef.current;
    if (!dino.isJumping) {
      dino.isJumping = true;
      dino.velocityY = dino.jumpVelocity;
      sound.playJump();
    }
  };

  const duck = (isDown: boolean) => {
    dinoRef.current.isDucking = isDown;
  };

  const startGame = () => {
    dinoRef.current = {
      x: 50,
      y: 190,
      baseY: 190,
      width: 44,
      height: 48,
      velocityY: 0,
      isJumping: false,
      isDucking: false,
      gravity: 0.85,
      jumpVelocity: -14.5,
      legStep: 0,
    };
    speedRef.current = 6.5;
    obstaclesRef.current = [];
    birdsRef.current = [];
    frameCountRef.current = 0;
    setScore(0);
    setGameState('playing');
    sound.playClick();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        jump();
      }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        duck(true);
      }
      if (e.code === 'KeyR' && gameState === 'gameover') {
        startGame();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        duck(false);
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
      frameCountRef.current++;

      // Theme invert (Night mode at 700+ points)
      const isNight = Math.floor(score / 700) % 2 === 1;
      const bgColor = isNight ? '#0f172a' : '#f8fafc';
      const fgColor = isNight ? '#f8fafc' : '#1e293b';

      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Ground horizon line with bumpy texture dots
      ctx.strokeStyle = fgColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
      ctx.stroke();

      // Ground pebble specks moving with speed
      ctx.fillStyle = isNight ? '#475569' : '#cbd5e1';
      for (let i = 0; i < 12; i++) {
        const speckX = (i * 65 - ((frameCountRef.current * speedRef.current * 0.7) % 65) + CANVAS_WIDTH) % CANVAS_WIDTH;
        ctx.fillRect(speckX, GROUND_Y + 8 + (i % 3) * 6, 4, 2);
      }

      if (gameState === 'playing') {
        // Speed up slightly as score rises
        speedRef.current = Math.min(13.5, 6.5 + Math.floor(score / 100) * 0.4);

        // Score tick
        if (frameCountRef.current % 5 === 0) {
          setScore((prev) => {
            const next = prev + 1;
            if (next % 100 === 0) {
              sound.playSecretUnlock();
            }
            if (next > highScore) {
              setHighScore(next);
              try {
                localStorage.setItem('dino_runner_high', next.toString());
              } catch {}
            }
            return next;
          });
        }

        // Dino physics
        const dino = dinoRef.current;
        if (dino.isJumping) {
          dino.velocityY += dino.gravity;
          dino.y += dino.velocityY;

          if (dino.y >= dino.baseY) {
            dino.y = dino.baseY;
            dino.velocityY = 0;
            dino.isJumping = false;
          }
        }

        // Spawn obstacles (Cacti)
        if (frameCountRef.current % Math.floor(100 - speedRef.current * 3) === 0 && Math.random() > 0.3) {
          const rand = Math.random();
          if (rand > 0.6) {
            obstaclesRef.current.push({
              x: CANVAS_WIDTH,
              width: 32,
              height: 48,
              type: 'cluster',
            });
          } else {
            obstaclesRef.current.push({
              x: CANVAS_WIDTH,
              width: 20,
              height: 42,
              type: 'small',
            });
          }
        }

        // Spawn Pterodactyl Birds (after 300 pts)
        if (score > 300 && frameCountRef.current % 180 === 0 && Math.random() > 0.45) {
          const birdHeights = [GROUND_Y - 55, GROUND_Y - 32];
          const y = birdHeights[Math.floor(Math.random() * birdHeights.length)];
          birdsRef.current.push({
            x: CANVAS_WIDTH,
            y,
            wingUp: false,
          });
        }

        // Update and draw cacti
        for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
          const cactus = obstaclesRef.current[i];
          cactus.x -= speedRef.current;

          ctx.fillStyle = fgColor;
          const cactusY = GROUND_Y - cactus.height;

          // Pixel cactus shape
          if (cactus.type === 'cluster') {
            ctx.fillRect(cactus.x + 8, cactusY, 14, cactus.height);
            ctx.fillRect(cactus.x, cactusY + 12, 8, 18);
            ctx.fillRect(cactus.x + 22, cactusY + 16, 10, 14);
          } else {
            ctx.fillRect(cactus.x + 4, cactusY, 12, cactus.height);
            ctx.fillRect(cactus.x, cactusY + 10, 6, 16);
            ctx.fillRect(cactus.x + 14, cactusY + 14, 6, 12);
          }

          // Collision test
          const dinoBox = {
            left: dino.x + 6,
            right: dino.x + (dino.isDucking ? 54 : dino.width) - 6,
            top: dino.y + (dino.isDucking ? 22 : 0) + 4,
            bottom: dino.y + dino.height,
          };

          const cactusBox = {
            left: cactus.x + 2,
            right: cactus.x + cactus.width - 2,
            top: cactusY + 4,
            bottom: GROUND_Y,
          };

          if (
            dinoBox.right > cactusBox.left &&
            dinoBox.left < cactusBox.right &&
            dinoBox.bottom > cactusBox.top &&
            dinoBox.top < cactusBox.bottom
          ) {
            handleGameOver();
          }

          if (cactus.x + cactus.width < -10) {
            obstaclesRef.current.splice(i, 1);
          }
        }

        // Update and draw Birds
        for (let i = birdsRef.current.length - 1; i >= 0; i--) {
          const bird = birdsRef.current[i];
          bird.x -= speedRef.current + 1.2;

          if (frameCountRef.current % 12 === 0) {
            bird.wingUp = !bird.wingUp;
          }

          ctx.fillStyle = fgColor;
          // Pterodactyl body & beak
          ctx.fillRect(bird.x, bird.y, 28, 12);
          ctx.fillRect(bird.x - 6, bird.y + 4, 8, 4); // beak

          // Wing animation
          if (bird.wingUp) {
            ctx.fillRect(bird.x + 10, bird.y - 12, 10, 14);
          } else {
            ctx.fillRect(bird.x + 10, bird.y + 10, 10, 14);
          }

          // Bird collision test
          const dinoBox = {
            left: dino.x + 6,
            right: dino.x + (dino.isDucking ? 54 : dino.width) - 6,
            top: dino.y + (dino.isDucking ? 22 : 0) + 4,
            bottom: dino.y + dino.height,
          };

          if (
            dinoBox.right > bird.x &&
            dinoBox.left < bird.x + 28 &&
            dinoBox.bottom > bird.y - 10 &&
            dinoBox.top < bird.y + 20
          ) {
            handleGameOver();
          }

          if (bird.x < -30) {
            birdsRef.current.splice(i, 1);
          }
        }
      }

      // Draw Dino
      const dino = dinoRef.current;
      ctx.fillStyle = fgColor;

      if (dino.isDucking) {
        // Ducking posture (wide & low)
        ctx.fillRect(dino.x, dino.y + 22, 54, 26);
        ctx.fillRect(dino.x + 50, dino.y + 24, 10, 14); // head snout
        // Eyes
        ctx.fillStyle = bgColor;
        ctx.fillRect(dino.x + 52, dino.y + 26, 3, 3);
      } else {
        // Standing / Running T-Rex
        // Torso
        ctx.fillRect(dino.x + 10, dino.y + 14, 24, 24);
        // Head and snout
        ctx.fillRect(dino.x + 22, dino.y, 22, 16);
        // Little arms
        ctx.fillRect(dino.x + 32, dino.y + 22, 8, 4);
        // Eye
        ctx.fillStyle = bgColor;
        ctx.fillRect(dino.x + 26, dino.y + 4, 4, 4);
        ctx.fillStyle = fgColor;
        // Tail
        ctx.fillRect(dino.x, dino.y + 20, 10, 12);
        ctx.fillRect(dino.x - 6, dino.y + 16, 8, 8);

        // Running Legs animation
        if (!dino.isJumping && gameState === 'playing') {
          if (Math.floor(frameCountRef.current / 6) % 2 === 0) {
            ctx.fillRect(dino.x + 14, dino.y + 38, 6, 12); // left leg down
            ctx.fillRect(dino.x + 24, dino.y + 38, 6, 6); // right leg up
          } else {
            ctx.fillRect(dino.x + 14, dino.y + 38, 6, 6);
            ctx.fillRect(dino.x + 24, dino.y + 38, 6, 12);
          }
        } else {
          // Jumping legs
          ctx.fillRect(dino.x + 14, dino.y + 38, 6, 10);
          ctx.fillRect(dino.x + 24, dino.y + 38, 6, 10);
        }
      }

      // HUD Score display
      ctx.fillStyle = fgColor;
      ctx.font = '700 18px monospace';
      ctx.textAlign = 'right';
      const formattedScore = score.toString().padStart(5, '0');
      const formattedHigh = highScore.toString().padStart(5, '0');
      ctx.fillText(`HI ${formattedHigh}  ${formattedScore}`, CANVAS_WIDTH - 20, 35);

      animIdRef.current = requestAnimationFrame(render);
    };

    const handleGameOver = () => {
      sound.playCrash();
      setGameState('gameover');
      updateGameStats('dino_runner', score, false);
    };

    animIdRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animIdRef.current);
  }, [gameState, score, highScore]);

  return (
    <div className="flex flex-col items-center gap-4 max-w-2xl mx-auto animate-fade-in">
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-slate-900 w-full">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={jump}
          className="w-full h-auto cursor-pointer block"
        />

        {gameState === 'idle' && (
          <div
            onClick={jump}
            className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer p-6 text-center select-none"
          >
            <div className="text-4xl mb-2">🦖</div>
            <h2 className="text-2xl font-black text-white tracking-widest font-mono uppercase mb-2">
              T-Rex Dino Runner
            </h2>
            <p className="text-xs text-slate-300 font-mono mb-4">
              Press [Space] / [Up Arrow] to Jump · [Down Arrow] to Duck
            </p>
            <button className="px-5 py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-bold rounded-xl text-xs font-mono transition-transform active:scale-95">
              Press Space to Run
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl max-w-xs w-full">
              <div className="text-xs font-mono font-bold tracking-widest text-slate-400 uppercase mb-1">
                G A M E  O V E R
              </div>
              <div className="text-2xl font-black text-white font-mono mb-4">
                Score: {score}
              </div>

              <button
                onClick={startGame}
                className="w-full py-2.5 bg-slate-100 hover:bg-white text-slate-950 font-bold rounded-xl text-xs font-mono transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart (R)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between w-full text-xs text-slate-400 px-2 font-mono gap-2">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-slate-800 text-white rounded">Space / ↑</kbd> Jump
          </span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 bg-slate-800 text-white rounded">↓</kbd> Duck Pterodactyls
          </span>
        </div>
        <div className="flex items-center gap-1 text-amber-400">
          <Trophy className="w-3.5 h-3.5" /> High Score: {highScore}
        </div>
      </div>
    </div>
  );
}
