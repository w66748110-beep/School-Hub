import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Trophy, Heart, ArrowLeft, ArrowRight } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

interface Brick {
  x: number;
  y: number;
  width: number;
  height: number;
  points: number;
  color: string;
  alive: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
}

export default function BreakoutGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);

  // Mutable Game Loop State
  const gameStateRef = useRef({
    paddleX: 180,
    paddleWidth: 80,
    paddleHeight: 12,
    ballX: 220,
    ballY: 340,
    ballVx: 4,
    ballVy: -4,
    ballRadius: 6,
    ballLaunched: false,
    bricks: [] as Brick[],
    particles: [] as Particle[],
    isLeftPressed: false,
    isRightPressed: false,
    lives: 3,
    score: 0,
    isPlaying: false,
    isGameOver: false,
    hasWon: false,
  });

  // Load stats
  useEffect(() => {
    const stats = getGameStat('breakout');
    setHighScore(stats.highScore);
    initBricks();
  }, []);

  const initBricks = useCallback(() => {
    const rows = 5;
    const cols = 8;
    const brickWidth = 46;
    const brickHeight = 16;
    const padding = 6;
    const offsetTop = 45;
    const offsetLeft = 14;

    const colors = [
      { color: '#f43f5e', points: 50 }, // Rose
      { color: '#f97316', points: 40 }, // Orange
      { color: '#eab308', points: 30 }, // Amber
      { color: '#10b981', points: 20 }, // Emerald
      { color: '#06b6d4', points: 10 }, // Cyan
    ];

    const newBricks: Brick[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        newBricks.push({
          x: offsetLeft + c * (brickWidth + padding),
          y: offsetTop + r * (brickHeight + padding),
          width: brickWidth,
          height: brickHeight,
          points: colors[r].points,
          color: colors[r].color,
          alive: true,
        });
      }
    }

    gameStateRef.current.bricks = newBricks;
  }, []);

  const resetGame = useCallback(() => {
    initBricks();
    const st = gameStateRef.current;
    st.paddleX = 180;
    st.paddleWidth = 80;
    st.ballX = 220;
    st.ballY = 340;
    st.ballVx = (Math.random() > 0.5 ? 1 : -1) * 3.5;
    st.ballVy = -4;
    st.ballLaunched = false;
    st.particles = [];
    st.lives = 3;
    st.score = 0;
    st.isPlaying = true;
    st.isGameOver = false;
    st.hasWon = false;

    setScore(0);
    setLives(3);
    setIsGameOver(false);
    setHasWon(false);
    setIsNewHigh(false);
    setIsPlaying(true);
    sound.playClick();
  }, [initBricks]);

  const launchBall = () => {
    if (!gameStateRef.current.ballLaunched) {
      gameStateRef.current.ballLaunched = true;
      sound.playBounce();
    }
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        gameStateRef.current.isLeftPressed = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        gameStateRef.current.isRightPressed = true;
      }
      if (e.key === ' ' || e.code === 'Space') {
        if (!gameStateRef.current.isPlaying || gameStateRef.current.isGameOver) {
          resetGame();
        } else {
          launchBall();
        }
      }
      if (e.key === 'p' || e.key === 'P') {
        setIsPlaying((prev) => !prev);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        gameStateRef.current.isLeftPressed = false;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        gameStateRef.current.isRightPressed = false;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [resetGame]);

  // Touch and Mouse Movement on Canvas
  const handlePointerMove = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    const mouseX = (clientX - rect.left) * scale;
    const st = gameStateRef.current;
    st.paddleX = Math.max(0, Math.min(canvas.width - st.paddleWidth, mouseX - st.paddleWidth / 2));
    if (!st.ballLaunched) {
      st.ballX = st.paddleX + st.paddleWidth / 2;
    }
  };

  // Main 60fps Loop
  useEffect(() => {
    gameStateRef.current.isPlaying = isPlaying;
    if (!isPlaying) return;

    let animId: number;

    const gameLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const st = gameStateRef.current;

      // Update Paddle from keyboard
      const paddleSpeed = 6;
      if (st.isLeftPressed) {
        st.paddleX = Math.max(0, st.paddleX - paddleSpeed);
      }
      if (st.isRightPressed) {
        st.paddleX = Math.min(canvas.width - st.paddleWidth, st.paddleX + paddleSpeed);
      }

      // If ball not yet launched, track paddle center
      if (!st.ballLaunched) {
        st.ballX = st.paddleX + st.paddleWidth / 2;
        st.ballY = canvas.height - 40;
      } else {
        // Update Ball Position
        st.ballX += st.ballVx;
        st.ballY += st.ballVy;

        // Wall collisions
        if (st.ballX - st.ballRadius <= 0) {
          st.ballX = st.ballRadius;
          st.ballVx = -st.ballVx;
          sound.playBounce();
        } else if (st.ballX + st.ballRadius >= canvas.width) {
          st.ballX = canvas.width - st.ballRadius;
          st.ballVx = -st.ballVx;
          sound.playBounce();
        }

        if (st.ballY - st.ballRadius <= 0) {
          st.ballY = st.ballRadius;
          st.ballVy = -st.ballVy;
          sound.playBounce();
        }

        // Paddle collision
        const paddleY = canvas.height - 30;
        if (
          st.ballY + st.ballRadius >= paddleY &&
          st.ballY - st.ballRadius <= paddleY + st.paddleHeight &&
          st.ballX >= st.paddleX &&
          st.ballX <= st.paddleX + st.paddleWidth &&
          st.ballVy > 0
        ) {
          sound.playBounce();
          // Angle deflection based on hit position
          const hitOffset = (st.ballX - (st.paddleX + st.paddleWidth / 2)) / (st.paddleWidth / 2);
          const maxBounceAngle = Math.PI / 3; // 60 degrees
          const bounceAngle = hitOffset * maxBounceAngle;
          const currentSpeed = Math.sqrt(st.ballVx * st.ballVx + st.ballVy * st.ballVy);

          st.ballVx = currentSpeed * Math.sin(bounceAngle);
          st.ballVy = -Math.abs(currentSpeed * Math.cos(bounceAngle));
        }

        // Brick collision
        let remainingBricks = 0;
        for (const brick of st.bricks) {
          if (!brick.alive) continue;
          remainingBricks++;

          if (
            st.ballX + st.ballRadius >= brick.x &&
            st.ballX - st.ballRadius <= brick.x + brick.width &&
            st.ballY + st.ballRadius >= brick.y &&
            st.ballY - st.ballRadius <= brick.y + brick.height
          ) {
            brick.alive = false;
            st.ballVy = -st.ballVy;
            st.score += brick.points;
            setScore(st.score);
            sound.playBrick();

            // Spawn particles
            for (let p = 0; p < 8; p++) {
              st.particles.push({
                x: brick.x + brick.width / 2,
                y: brick.y + brick.height / 2,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                color: brick.color,
                alpha: 1,
              });
            }
            break;
          }
        }

        // Check Victory
        if (remainingBricks === 0 && !st.hasWon) {
          st.hasWon = true;
          st.isPlaying = false;
          setIsPlaying(false);
          setHasWon(true);
          sound.playWin();
          confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
          const { isNewHighScore, stats } = recordGameSession('breakout', st.score, true);
          setHighScore(stats.highScore);
          if (isNewHighScore) setIsNewHigh(true);
          return;
        }

        // Ball fell off bottom
        if (st.ballY - st.ballRadius > canvas.height) {
          st.lives -= 1;
          setLives(st.lives);
          sound.playLoseLife();

          if (st.lives <= 0) {
            // Game Over
            st.isGameOver = true;
            st.isPlaying = false;
            setIsPlaying(false);
            setIsGameOver(true);
            sound.playGameOver();
            const { isNewHighScore, stats } = recordGameSession('breakout', st.score, false);
            setHighScore(stats.highScore);
            if (isNewHighScore) setIsNewHigh(true);
            return;
          } else {
            // Reset ball onto paddle
            st.ballLaunched = false;
            st.ballVx = 3.5;
            st.ballVy = -4;
          }
        }
      }

      // Render Frame
      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw subtle top backdrop grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      for (let x = 0; x < canvas.width; x += 30) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }

      // Draw Bricks
      st.bricks.forEach((brick) => {
        if (!brick.alive) return;
        ctx.save();
        ctx.fillStyle = brick.color;
        ctx.shadowColor = brick.color;
        ctx.shadowBlur = 4;
        ctx.beginPath();
        ctx.roundRect(brick.x, brick.y, brick.width, brick.height, 3);
        ctx.fill();
        ctx.restore();
      });

      // Draw Particles
      st.particles.forEach((p, index) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.03;
        if (p.alpha <= 0) {
          st.particles.splice(index, 1);
        } else {
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, 3, 3);
          ctx.restore();
        }
      });

      // Draw Paddle
      const paddleY = canvas.height - 30;
      ctx.save();
      ctx.fillStyle = '#38bdf8'; // Sky 400
      ctx.shadowColor = 'rgba(56, 189, 248, 0.6)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(st.paddleX, paddleY, st.paddleWidth, st.paddleHeight, 6);
      ctx.fill();
      ctx.restore();

      // Draw Ball
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(st.ballX, st.ballY, st.ballRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto w-full">
      {/* Top HUD */}
      <div className="w-full flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 mb-4 shadow-sm">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-xs text-slate-400 font-medium">SCORE</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-white">{score}</div>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-xs text-slate-400 font-medium">BEST</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-amber-400">{highScore}</div>
            </div>
          </div>
        </div>

        {/* Lives Counter */}
        <div className="flex items-center gap-1.5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Heart
              key={i}
              className={`w-5 h-5 transition-colors ${
                i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-800 fill-slate-800/50'
              }`}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={resetGame}
            aria-label="Restart game"
            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              if (isGameOver || hasWon) {
                resetGame();
              } else {
                setIsPlaying(!isPlaying);
                sound.playClick();
              }
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg font-medium text-sm transition-colors shadow-sm"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" /> Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> {isGameOver || hasWon ? 'Play Again' : 'Start'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Breakout Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <canvas
          ref={canvasRef}
          width={440}
          height={400}
          onMouseMove={(e) => handlePointerMove(e.clientX)}
          onTouchMove={(e) => handlePointerMove(e.touches[0].clientX)}
          onClick={launchBall}
          className="block w-full max-w-[440px] h-auto aspect-[11/10] cursor-ew-resize"
        />

        {/* Start / Launch Notice */}
        {!isPlaying && !isGameOver && !hasWon && score === 0 && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <h3 className="text-xl font-bold text-white mb-2">Brick Breaker</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-5">
              Smash all bricks with the bouncing ball. Move your paddle with mouse, touch, or arrow keys.
            </p>
            <button
              onClick={() => {
                setIsPlaying(true);
                launchBall();
                sound.playClick();
              }}
              className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-cyan-900/30"
            >
              Launch Ball
            </button>
          </div>
        )}

        {/* Game Over */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-rose-500 text-xs font-semibold tracking-wider uppercase mb-1">Out of Lives</div>
            <h3 className="text-2xl font-bold text-white mb-2">Game Over</h3>
            <div className="text-sm font-mono tabular-nums text-slate-300 mb-4">Final Score: {score}</div>
            {isNewHigh && (
              <div className="text-xs text-amber-400 font-semibold mb-4 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> NEW HIGH SCORE!
              </div>
            )}
            <button
              onClick={resetGame}
              className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-cyan-900/30"
            >
              Play Again
            </button>
          </div>
        )}

        {/* Victory */}
        {hasWon && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-emerald-400 text-xs font-semibold tracking-wider uppercase mb-1">Clear!</div>
            <h3 className="text-2xl font-bold text-white mb-2">All Bricks Destroyed!</h3>
            <div className="text-sm font-mono tabular-nums text-slate-300 mb-4">Final Score: {score}</div>
            <button
              onClick={resetGame}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-emerald-900/30"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Mobile Paddle Touch Buttons */}
      <div className="mt-4 flex items-center gap-4 md:hidden">
        <button
          onMouseDown={() => (gameStateRef.current.isLeftPressed = true)}
          onMouseUp={() => (gameStateRef.current.isLeftPressed = false)}
          onTouchStart={() => (gameStateRef.current.isLeftPressed = true)}
          onTouchEnd={() => (gameStateRef.current.isLeftPressed = false)}
          aria-label="Paddle left"
          className="w-20 h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          onClick={launchBall}
          className="px-5 h-12 rounded-xl bg-cyan-600 active:bg-cyan-500 text-white font-medium text-xs border border-cyan-500 flex items-center justify-center"
        >
          Launch
        </button>
        <button
          onMouseDown={() => (gameStateRef.current.isRightPressed = true)}
          onMouseUp={() => (gameStateRef.current.isRightPressed = false)}
          onTouchStart={() => (gameStateRef.current.isRightPressed = true)}
          onTouchEnd={() => (gameStateRef.current.isRightPressed = false)}
          aria-label="Paddle right"
          className="w-20 h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Control hints */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 mt-4">
        <span>Mouse / Touch slide or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">← →</kbd> to move</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Space</kbd> Launch</span>
      </div>
    </div>
  );
}
