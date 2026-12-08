import React, { useState, useEffect, useRef, useCallback } from 'react';
import { RotateCcw, Trophy, Heart, ArrowUp, ArrowLeft, ArrowRight, Zap, Compass } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

interface Asteroid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  points: number[];
  sizeType: 'large' | 'medium' | 'small';
}

interface Torpedo {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
}

export default function AsteroidHunterGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [lives, setLives] = useState<number>(3);
  const [wave, setWave] = useState<number>(1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);

  // Mutable Game Loop State
  const stateRef = useRef({
    shipX: 200,
    shipY: 220,
    shipVx: 0,
    shipVy: 0,
    shipAngle: -Math.PI / 2, // facing up
    rotationSpeed: 0.08,
    thrustPower: 0.18,
    friction: 0.985,
    isRotatingLeft: false,
    isRotatingRight: false,
    isThrusting: false,
    invulnerableTimer: 90,
    asteroids: [] as Asteroid[],
    torpedoes: [] as Torpedo[],
    particles: [] as Particle[],
    lives: 3,
    score: 0,
    wave: 1,
    isPlaying: false,
    isGameOver: false,
  });

  useEffect(() => {
    const stats = getGameStat('asteroidhunter');
    setHighScore(stats.highScore);
    initWave(1);
  }, []);

  const createAsteroid = (x: number, y: number, sizeType: 'large' | 'medium' | 'small'): Asteroid => {
    const radius = sizeType === 'large' ? 32 : sizeType === 'medium' ? 18 : 10;
    const speed = sizeType === 'large' ? 1.2 : sizeType === 'medium' ? 1.8 : 2.5;
    const angle = Math.random() * Math.PI * 2;

    // Irregular asteroid polygon vertices
    const vertexCount = 8 + Math.floor(Math.random() * 4);
    const points: number[] = [];
    for (let i = 0; i < vertexCount; i++) {
      points.push(0.75 + Math.random() * 0.5);
    }

    return {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius,
      points,
      sizeType,
    };
  };

  const initWave = (currentWave: number) => {
    const asteroids: Asteroid[] = [];
    const count = 3 + currentWave;
    for (let i = 0; i < count; i++) {
      // Spawn away from center
      let ax = Math.random() * 400;
      let ay = Math.random() * 440;
      while (Math.hypot(ax - 200, ay - 220) < 100) {
        ax = Math.random() * 400;
        ay = Math.random() * 440;
      }
      asteroids.push(createAsteroid(ax, ay, 'large'));
    }
    stateRef.current.asteroids = asteroids;
  };

  const resetGame = useCallback(() => {
    const st = stateRef.current;
    st.shipX = 200;
    st.shipY = 220;
    st.shipVx = 0;
    st.shipVy = 0;
    st.shipAngle = -Math.PI / 2;
    st.lives = 3;
    st.score = 0;
    st.wave = 1;
    st.torpedoes = [];
    st.particles = [];
    st.invulnerableTimer = 100;
    st.isPlaying = true;
    st.isGameOver = false;

    setScore(0);
    setLives(3);
    setWave(1);
    setIsGameOver(false);
    setIsNewHigh(false);
    setIsPlaying(true);
    initWave(1);
    sound.playClick();
  }, []);

  const fireTorpedo = () => {
    const st = stateRef.current;
    if (!st.isPlaying || st.isGameOver) return;
    if (st.torpedoes.length >= 6) return;

    const speed = 7.5;
    const noseX = st.shipX + Math.cos(st.shipAngle) * 16;
    const noseY = st.shipY + Math.sin(st.shipAngle) * 16;

    st.torpedoes.push({
      x: noseX,
      y: noseY,
      vx: st.shipVx + Math.cos(st.shipAngle) * speed,
      vy: st.shipVy + Math.sin(st.shipAngle) * speed,
      life: 55, // lifespan in frames
    });

    sound.playLaser();
  };

  const hyperspaceJump = () => {
    const st = stateRef.current;
    if (!st.isPlaying || st.isGameOver) return;

    sound.playPowerup();
    st.shipX = 40 + Math.random() * 320;
    st.shipY = 40 + Math.random() * 360;
    st.shipVx = 0;
    st.shipVy = 0;
    st.invulnerableTimer = 60;

    for (let p = 0; p < 20; p++) {
      st.particles.push({
        x: st.shipX,
        y: st.shipY,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        color: '#38bdf8',
        alpha: 1,
      });
    }
  };

  // Keyboard
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') st.isRotatingLeft = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') st.isRotatingRight = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') st.isThrusting = true;
      if (e.key === ' ' || e.code === 'Space') {
        if (!st.isPlaying || st.isGameOver) {
          resetGame();
        } else {
          fireTorpedo();
        }
      }
      if (e.key === 'h' || e.key === 'H') hyperspaceJump();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') st.isRotatingLeft = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') st.isRotatingRight = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') st.isThrusting = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [resetGame]);

  // Main 60fps Loop
  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    if (!isPlaying) return;

    let animId: number;

    const gameLoop = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const st = stateRef.current;

      // 1. Ship Rotation
      if (st.isRotatingLeft) st.shipAngle -= st.rotationSpeed;
      if (st.isRotatingRight) st.shipAngle += st.rotationSpeed;

      // 2. Ship Thrust
      if (st.isThrusting) {
        st.shipVx += Math.cos(st.shipAngle) * st.thrustPower;
        st.shipVy += Math.sin(st.shipAngle) * st.thrustPower;

        // Exhaust flame particle
        const exhaustX = st.shipX - Math.cos(st.shipAngle) * 12;
        const exhaustY = st.shipY - Math.sin(st.shipAngle) * 12;
        st.particles.push({
          x: exhaustX,
          y: exhaustY,
          vx: -Math.cos(st.shipAngle) * 3 + (Math.random() - 0.5) * 1.5,
          vy: -Math.sin(st.shipAngle) * 3 + (Math.random() - 0.5) * 1.5,
          color: Math.random() < 0.6 ? '#06b6d4' : '#38bdf8',
          alpha: 0.9,
        });
      }

      // Apply Friction & Update Pos
      st.shipVx *= st.friction;
      st.shipVy *= st.friction;
      st.shipX += st.shipVx;
      st.shipY += st.shipVy;

      // Screen Torus Wrap for Ship
      if (st.shipX < 0) st.shipX = canvas.width;
      if (st.shipX > canvas.width) st.shipX = 0;
      if (st.shipY < 0) st.shipY = canvas.height;
      if (st.shipY > canvas.height) st.shipY = 0;

      if (st.invulnerableTimer > 0) st.invulnerableTimer--;

      // 3. Update Torpedoes
      for (let i = st.torpedoes.length - 1; i >= 0; i--) {
        const torp = st.torpedoes[i];
        torp.x += torp.vx;
        torp.y += torp.vy;
        torp.life--;

        // Torus wrap for torpedoes
        if (torp.x < 0) torp.x = canvas.width;
        if (torp.x > canvas.width) torp.x = 0;
        if (torp.y < 0) torp.y = canvas.height;
        if (torp.y > canvas.height) torp.y = 0;

        if (torp.life <= 0) {
          st.torpedoes.splice(i, 1);
          continue;
        }

        // Torpedo hits Asteroid
        for (let j = st.asteroids.length - 1; j >= 0; j--) {
          const ast = st.asteroids[j];
          const dist = Math.hypot(torp.x - ast.x, torp.y - ast.y);
          if (dist < ast.radius) {
            st.torpedoes.splice(i, 1);
            sound.playExplosion();

            // Destroy / Split Asteroid
            const pts = ast.sizeType === 'large' ? 25 : ast.sizeType === 'medium' ? 50 : 100;
            st.score += pts;
            setScore(st.score);

            // Particles
            for (let p = 0; p < 8; p++) {
              st.particles.push({
                x: ast.x,
                y: ast.y,
                vx: (Math.random() - 0.5) * 5,
                vy: (Math.random() - 0.5) * 5,
                color: '#94a3b8',
                alpha: 1,
              });
            }

            if (ast.sizeType === 'large') {
              st.asteroids.push(createAsteroid(ast.x, ast.y, 'medium'));
              st.asteroids.push(createAsteroid(ast.x, ast.y, 'medium'));
            } else if (ast.sizeType === 'medium') {
              st.asteroids.push(createAsteroid(ast.x, ast.y, 'small'));
              st.asteroids.push(createAsteroid(ast.x, ast.y, 'small'));
            }

            st.asteroids.splice(j, 1);
            break;
          }
        }
      }

      // 4. Update Asteroids
      for (let i = 0; i < st.asteroids.length; i++) {
        const ast = st.asteroids[i];
        ast.x += ast.vx;
        ast.y += ast.vy;

        if (ast.x < -ast.radius) ast.x = canvas.width + ast.radius;
        if (ast.x > canvas.width + ast.radius) ast.x = -ast.radius;
        if (ast.y < -ast.radius) ast.y = canvas.height + ast.radius;
        if (ast.y > canvas.height + ast.radius) ast.y = -ast.radius;

        // Collision with Ship
        if (st.invulnerableTimer <= 0) {
          const dist = Math.hypot(st.shipX - ast.x, st.shipY - ast.y);
          if (dist < ast.radius + 10) {
            handleShipCrash();
            break;
          }
        }
      }

      // Check Next Wave
      if (st.asteroids.length === 0) {
        sound.playWin();
        st.wave += 1;
        setWave(st.wave);
        st.invulnerableTimer = 90;
        initWave(st.wave);
      }

      // 5. Update Particles
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.03;
        if (p.alpha <= 0) {
          st.particles.splice(i, 1);
        }
      }

      // ================= DRAW FRAME =================
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Star Dust
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let s = 0; s < 40; s++) {
        const sx = (s * 47) % canvas.width;
        const sy = (s * 83) % canvas.height;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Draw Asteroids
      st.asteroids.forEach((ast) => {
        ctx.save();
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        const vCount = ast.points.length;
        for (let i = 0; i < vCount; i++) {
          const a = (i / vCount) * Math.PI * 2;
          const r = ast.radius * ast.points[i];
          const px = ast.x + Math.cos(a) * r;
          const py = ast.y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      });

      // Draw Torpedoes
      st.torpedoes.forEach((t) => {
        ctx.save();
        ctx.fillStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Particles
      st.particles.forEach((p) => {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 2, 2);
        ctx.restore();
      });

      // Draw Ship
      ctx.save();
      ctx.translate(st.shipX, st.shipY);
      ctx.rotate(st.shipAngle);

      // Flashing invulnerability aura
      if (st.invulnerableTimer > 0 && Math.floor(st.invulnerableTimer / 6) % 2 === 0) {
        ctx.strokeStyle = '#38bdf8';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Ship geometry (triangular arrowhead)
      ctx.strokeStyle = '#f8fafc';
      ctx.fillStyle = '#0f172a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0); // Nose
      ctx.lineTo(-10, -9); // Left fin
      ctx.lineTo(-6, 0); // Indent
      ctx.lineTo(-10, 9); // Right fin
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Thruster flame when active
      if (st.isThrusting) {
        ctx.fillStyle = '#06b6d4';
        ctx.beginPath();
        ctx.moveTo(-7, -4);
        ctx.lineTo(-16 - Math.random() * 5, 0);
        ctx.lineTo(-7, 4);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      animId = requestAnimationFrame(gameLoop);
    };

    const handleShipCrash = () => {
      const st = stateRef.current;
      st.lives -= 1;
      setLives(st.lives);
      sound.playLoseLife();

      for (let p = 0; p < 20; p++) {
        st.particles.push({
          x: st.shipX,
          y: st.shipY,
          vx: (Math.random() - 0.5) * 7,
          vy: (Math.random() - 0.5) * 7,
          color: '#f43f5e',
          alpha: 1,
        });
      }

      if (st.lives <= 0) {
        st.isGameOver = true;
        st.isPlaying = false;
        setIsPlaying(false);
        setIsGameOver(true);
        sound.playGameOver();

        const { isNewHighScore, stats } = recordGameSession('asteroidhunter', st.score, st.score > 800);
        setHighScore(stats.highScore);
        if (isNewHighScore) {
          setIsNewHigh(true);
          confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        }
      } else {
        // Safe respawn
        st.shipX = 200;
        st.shipY = 220;
        st.shipVx = 0;
        st.shipVy = 0;
        st.invulnerableTimer = 90;
      }
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying]);

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto w-full">
      {/* HUD Header */}
      <div className="w-full bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 mb-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[10px] text-slate-400 font-semibold tracking-wider">WAVE {wave}</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-white">{score}</div>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-[10px] text-slate-400 font-medium">BEST</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-400">{highScore}</div>
            </div>
          </div>
        </div>

        {/* Lives */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1">
            {Array.from({ length: 3 }).map((_, i) => (
              <Heart
                key={i}
                className={`w-4 h-4 ${
                  i < lives ? 'text-rose-500 fill-rose-500' : 'text-slate-800 fill-slate-800'
                }`}
              />
            ))}
          </div>

          <button
            onClick={hyperspaceJump}
            title="Hyperspace Jump (H)"
            className="px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 text-xs font-semibold hover:bg-cyan-900/60 transition-colors"
          >
            Hyperspace
          </button>

          <button
            onClick={resetGame}
            aria-label="Restart"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <canvas
          ref={canvasRef}
          width={400}
          height={440}
          className="block w-full max-w-[400px] h-auto aspect-[10/11] cursor-crosshair select-none"
        />

        {/* Start Overlay */}
        {!isPlaying && !isGameOver && score === 0 && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mb-3 shadow-lg">
              <Compass className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-extrabold text-white mb-2">Asteroid Void Hunter</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-5 leading-relaxed">
              Experience authentic 360° inertia flight. Rotate, thrust, and disintegrate drifting asteroid hazards.
            </p>
            <button
              onClick={() => {
                setIsPlaying(true);
                sound.playClick();
              }}
              className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-cyan-900/40"
            >
              Start Mission
            </button>
          </div>
        )}

        {/* Game Over */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-rose-500 text-xs font-semibold tracking-wider uppercase mb-1">Destroyed</div>
            <h3 className="text-2xl font-bold text-white mb-2">Hull Crushed</h3>
            <div className="text-sm font-mono tabular-nums text-slate-300 mb-4">
              Wave {wave} · Final Score: {score}
            </div>
            <button
              onClick={resetGame}
              className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-cyan-900/40"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Mobile Touch Controls */}
      <div className="mt-4 flex flex-col items-center gap-2 md:hidden">
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (stateRef.current.isThrusting = true)}
            onMouseUp={() => (stateRef.current.isThrusting = false)}
            onTouchStart={() => (stateRef.current.isThrusting = true)}
            onTouchEnd={() => (stateRef.current.isThrusting = false)}
            className="w-14 h-11 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center"
          >
            <ArrowUp className="w-5 h-5" />
          </button>
          <button
            onClick={fireTorpedo}
            className="px-6 h-11 rounded-xl bg-cyan-600 text-white font-semibold text-xs border border-cyan-500 flex items-center justify-center shadow-sm"
          >
            FIRE
          </button>
        </div>
        <div className="flex items-center gap-2">
          <button
            onMouseDown={() => (stateRef.current.isRotatingLeft = true)}
            onMouseUp={() => (stateRef.current.isRotatingLeft = false)}
            onTouchStart={() => (stateRef.current.isRotatingLeft = true)}
            onTouchEnd={() => (stateRef.current.isRotatingLeft = false)}
            className="w-14 h-11 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onMouseDown={() => (stateRef.current.isRotatingRight = true)}
            onMouseUp={() => (stateRef.current.isRotatingRight = false)}
            onTouchStart={() => (stateRef.current.isRotatingRight = true)}
            onTouchEnd={() => (stateRef.current.isRotatingRight = false)}
            className="w-14 h-11 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Control hints */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 mt-4">
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">A / D / ←→</kbd> Rotate</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">W / ↑</kbd> Thrust</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Space</kbd> Torpedo</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">H</kbd> Hyperspace</span>
      </div>
    </div>
  );
}
