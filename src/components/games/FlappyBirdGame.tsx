import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, Volume2, VolumeX, Sparkles, Medal } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

interface Pipe {
  x: number;
  topHeight: number;
  bottomHeight: number;
  passed: boolean;
}

export default function FlappyBirdGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('flappy_bird_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [medal, setMedal] = useState<'none' | 'bronze' | 'silver' | 'gold' | 'platinum'>('none');

  // Bird physics
  const birdRef = useRef({
    x: 70,
    y: 200,
    velocity: 0,
    gravity: 0.38,
    jump: -6.8,
    radius: 14,
    rotation: 0,
  });

  const pipesRef = useRef<Pipe[]>([]);
  const frameCountRef = useRef<number>(0);
  const animIdRef = useRef<number>(0);

  // Constants
  const CANVAS_WIDTH = 360;
  const CANVAS_HEIGHT = 500;
  const PIPE_WIDTH = 52;
  const PIPE_GAP = 135;
  const PIPE_SPEED = 2.2;

  const resetGame = () => {
    birdRef.current = {
      x: 70,
      y: 200,
      velocity: 0,
      gravity: 0.38,
      jump: -6.8,
      radius: 14,
      rotation: 0,
    };
    pipesRef.current = [];
    frameCountRef.current = 0;
    setScore(0);
    setMedal('none');
    setGameState('playing');
    sound.playClick();
  };

  const flap = () => {
    if (gameState === 'idle') {
      resetGame();
      birdRef.current.velocity = birdRef.current.jump;
      sound.playJump();
      return;
    }
    if (gameState === 'gameover') {
      resetGame();
      return;
    }
    birdRef.current.velocity = birdRef.current.jump;
    sound.playJump();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        flap();
      }
      if (e.code === 'KeyR' && gameState === 'gameover') {
        resetGame();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  // Main animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      frameCountRef.current++;

      // Sky Background
      const isNight = Math.floor(score / 15) % 2 === 1;
      const skyGradient = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      if (isNight) {
        skyGradient.addColorStop(0, '#0f172a');
        skyGradient.addColorStop(1, '#1e293b');
      } else {
        skyGradient.addColorStop(0, '#38bdf8');
        skyGradient.addColorStop(1, '#bae6fd');
      }
      ctx.fillStyle = skyGradient;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Distant clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      const cloudOffset = (frameCountRef.current * 0.4) % (CANVAS_WIDTH + 80);
      ctx.beginPath();
      ctx.arc(CANVAS_WIDTH - cloudOffset, 80, 24, 0, Math.PI * 2);
      ctx.arc(CANVAS_WIDTH - cloudOffset + 25, 75, 30, 0, Math.PI * 2);
      ctx.arc(CANVAS_WIDTH - cloudOffset + 50, 80, 22, 0, Math.PI * 2);
      ctx.fill();

      // Ground
      const groundHeight = 70;
      ctx.fillStyle = '#84cc16';
      ctx.fillRect(0, CANVAS_HEIGHT - groundHeight, CANVAS_WIDTH, 14);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(0, CANVAS_HEIGHT - groundHeight + 14, CANVAS_WIDTH, groundHeight - 14);

      if (gameState === 'playing') {
        // Physics update
        const bird = birdRef.current;
        bird.velocity += bird.gravity;
        bird.y += bird.velocity;
        bird.rotation = Math.min(Math.PI / 4, Math.max(-Math.PI / 4, bird.velocity * 0.08));

        // Spawn pipes
        if (frameCountRef.current % 90 === 0) {
          const minHeight = 50;
          const maxHeight = CANVAS_HEIGHT - groundHeight - PIPE_GAP - minHeight;
          const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;
          const bottomHeight = CANVAS_HEIGHT - groundHeight - topHeight - PIPE_GAP;

          pipesRef.current.push({
            x: CANVAS_WIDTH,
            topHeight,
            bottomHeight,
            passed: false,
          });
        }

        // Update and draw pipes
        for (let i = pipesRef.current.length - 1; i >= 0; i--) {
          const pipe = pipesRef.current[i];
          pipe.x -= PIPE_SPEED;

          // Draw top pipe
          const pipeGrad = ctx.createLinearGradient(pipe.x, 0, pipe.x + PIPE_WIDTH, 0);
          pipeGrad.addColorStop(0, '#22c55e');
          pipeGrad.addColorStop(0.5, '#4ade80');
          pipeGrad.addColorStop(1, '#15803d');

          ctx.fillStyle = pipeGrad;
          ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
          // Top pipe lip
          ctx.fillRect(pipe.x - 3, pipe.topHeight - 20, PIPE_WIDTH + 6, 20);
          ctx.strokeStyle = '#14532d';
          ctx.lineWidth = 2;
          ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
          ctx.strokeRect(pipe.x - 3, pipe.topHeight - 20, PIPE_WIDTH + 6, 20);

          // Draw bottom pipe
          const bottomY = CANVAS_HEIGHT - groundHeight - pipe.bottomHeight;
          ctx.fillStyle = pipeGrad;
          ctx.fillRect(pipe.x, bottomY, PIPE_WIDTH, pipe.bottomHeight);
          // Bottom pipe lip
          ctx.fillRect(pipe.x - 3, bottomY, PIPE_WIDTH + 6, 20);
          ctx.strokeRect(pipe.x, bottomY, PIPE_WIDTH, pipe.bottomHeight);
          ctx.strokeRect(pipe.x - 3, bottomY, PIPE_WIDTH + 6, 20);

          // Scoring
          if (!pipe.passed && pipe.x + PIPE_WIDTH < bird.x) {
            pipe.passed = true;
            setScore((prev) => {
              const next = prev + 1;
              sound.playEat();
              if (next > highScore) {
                setHighScore(next);
                try {
                  localStorage.setItem('flappy_bird_high', next.toString());
                } catch {}
              }
              return next;
            });
          }

          // Collision detection
          const birdBox = {
            left: bird.x - bird.radius + 3,
            right: bird.x + bird.radius - 3,
            top: bird.y - bird.radius + 3,
            bottom: bird.y + bird.radius - 3,
          };

          const hitsTopPipe =
            birdBox.right > pipe.x &&
            birdBox.left < pipe.x + PIPE_WIDTH &&
            birdBox.top < pipe.topHeight;

          const hitsBottomPipe =
            birdBox.right > pipe.x &&
            birdBox.left < pipe.x + PIPE_WIDTH &&
            birdBox.bottom > bottomY;

          if (hitsTopPipe || hitsBottomPipe) {
            handleGameOver();
          }

          // Remove offscreen pipes
          if (pipe.x + PIPE_WIDTH < -20) {
            pipesRef.current.splice(i, 1);
          }
        }

        // Floor and ceiling collisions
        if (bird.y + bird.radius >= CANVAS_HEIGHT - groundHeight) {
          bird.y = CANVAS_HEIGHT - groundHeight - bird.radius;
          handleGameOver();
        }
        if (bird.y - bird.radius <= 0) {
          bird.y = bird.radius;
          bird.velocity = 0;
        }
      }

      // Draw Bird
      const bird = birdRef.current;
      ctx.save();
      ctx.translate(bird.x, bird.y);
      ctx.rotate(bird.rotation);

      // Yellow Bird Body
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#ca8a04';
      ctx.stroke();

      // Wing
      ctx.fillStyle = '#eab308';
      ctx.beginPath();
      ctx.ellipse(-4, 3, 7, 5, Math.PI / 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Big Cartoon Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(6, -4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(8, -4, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Orange Beak
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(19, 4);
      ctx.lineTo(10, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.restore();

      // Score HUD
      if (gameState === 'playing') {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 4;
        ctx.font = '900 36px monospace';
        ctx.textAlign = 'center';
        ctx.strokeText(score.toString(), CANVAS_WIDTH / 2, 60);
        ctx.fillText(score.toString(), CANVAS_WIDTH / 2, 60);
      }

      animIdRef.current = requestAnimationFrame(render);
    };

    const handleGameOver = () => {
      sound.playCrash();
      setGameState('gameover');
      updateGameStats('flappy_bird', score, false);

      // Medal awards
      if (score >= 40) setMedal('platinum');
      else if (score >= 25) setMedal('gold');
      else if (score >= 10) setMedal('silver');
      else if (score >= 5) setMedal('bronze');
      else setMedal('none');
    };

    animIdRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animIdRef.current);
  }, [gameState, score, highScore]);

  return (
    <div className="flex flex-col items-center gap-4 max-w-md mx-auto animate-fade-in">
      <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-slate-950">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onClick={flap}
          className="cursor-pointer block"
        />

        {/* Start Overlay */}
        {gameState === 'idle' && (
          <div
            onClick={flap}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer p-6 text-center select-none"
          >
            <div className="w-16 h-16 rounded-2xl bg-yellow-400 border-2 border-yellow-300 flex items-center justify-center text-slate-950 font-black text-2xl shadow-lg mb-3 animate-bounce">
              🐥
            </div>
            <h2 className="text-2xl font-black text-white tracking-wider uppercase mb-1">
              Flappy Bird
            </h2>
            <p className="text-xs text-yellow-300 font-mono mb-4">Click or Space to Flap</p>
            <div className="bg-slate-900/90 border border-slate-700 px-4 py-2 rounded-xl text-xs text-slate-300">
              Pass through green pipes · Medals at 5, 10, 25, 40 pts
            </div>
          </div>
        )}

        {/* Game Over Modal */}
        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in">
            <div className="bg-slate-900 border-2 border-slate-700 rounded-2xl p-6 w-72 shadow-2xl">
              <h3 className="text-xl font-extrabold text-rose-400 uppercase tracking-widest mb-4">
                Game Over
              </h3>

              <div className="grid grid-cols-2 gap-3 bg-slate-950 p-4 rounded-xl border border-slate-800 mb-4">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Score</div>
                  <div className="text-2xl font-black text-white">{score}</div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-mono">Best</div>
                  <div className="text-2xl font-black text-amber-400">{highScore}</div>
                </div>
              </div>

              {medal !== 'none' && (
                <div className="flex items-center justify-center gap-2 mb-4 py-1.5 px-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs font-bold text-amber-300">
                  <Medal className="w-4 h-4 text-amber-400" />
                  <span className="uppercase">{medal} Medal Awarded!</span>
                </div>
              )}

              <button
                onClick={resetGame}
                className="w-full py-3 bg-yellow-500 hover:bg-yellow-400 text-slate-950 font-black rounded-xl text-sm transition-transform active:scale-95 shadow-lg flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again (R)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between w-full max-w-[360px] text-xs text-slate-400 px-2 font-mono">
        <div>Control: [Space] or Click</div>
        <div className="flex items-center gap-1 text-amber-400">
          <Trophy className="w-3.5 h-3.5" /> High: {highScore}
        </div>
      </div>
    </div>
  );
}
