import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, RotateCcw, Trophy, ArrowLeft, ArrowRight, ArrowUp, Sparkles, Zap } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

interface TunnelTile {
  z: number; // Distance ahead
  wall: number; // 0: bottom, 1: right, 2: top, 3: left
  hasGap: boolean;
  hasGem: boolean;
  color: string;
}

export default function RunGalaxyGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [character, setCharacter] = useState<'runner' | 'skater'>('runner');
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);

  // Mutable Game Loop State
  const stateRef = useRef({
    playerAngle: 0, // current rotational wall angle (0 = bottom, PI/2 = right, PI = top, 3PI/2 = left)
    targetAngle: 0,
    playerX: 0, // local horizontal position on the current floor (-50 to 50)
    playerY: 0, // vertical jump elevation (0 = grounded)
    jumpVelocity: 0,
    isJumping: false,
    speed: 3.8,
    distance: 0,
    tiles: [] as TunnelTile[],
    isLeftPressed: false,
    isRightPressed: false,
    isJumpPressed: false,
    fallIntoSpace: false,
    fallY: 0,
    fallRotate: 0,
    isPlaying: false,
    isGameOver: false,
  });

  useEffect(() => {
    const stats = getGameStat('run_galaxy');
    setHighScore(stats.highScore);
    initTunnel();
  }, []);

  const initTunnel = () => {
    const tiles: TunnelTile[] = [];
    const colors = ['#38bdf8', '#818cf8', '#a855f7', '#06b6d4'];

    for (let i = 0; i < 50; i++) {
      const z = i * 28 + 10;
      // First 8 tiles are solid so player starts safely
      const hasGap = i > 8 && Math.random() < 0.28;
      const hasGem = !hasGap && Math.random() < 0.2;
      const wall = Math.floor(Math.random() * 4);
      tiles.push({
        z,
        wall,
        hasGap,
        hasGem,
        color: colors[i % colors.length],
      });
    }

    stateRef.current.tiles = tiles;
  };

  const resetGame = useCallback(() => {
    initTunnel();
    const st = stateRef.current;
    st.playerAngle = 0;
    st.targetAngle = 0;
    st.playerX = 0;
    st.playerY = 0;
    st.jumpVelocity = 0;
    st.isJumping = false;
    st.speed = character === 'skater' ? 5.2 : 4.0;
    st.distance = 0;
    st.fallIntoSpace = false;
    st.fallY = 0;
    st.fallRotate = 0;
    st.isPlaying = true;
    st.isGameOver = false;

    setScore(0);
    setIsGameOver(false);
    setIsNewHigh(false);
    setIsPlaying(true);
    sound.playClick();
  }, [character]);

  const jump = useCallback(() => {
    const st = stateRef.current;
    if (!st.isPlaying || st.isGameOver || st.isJumping) return;

    st.isJumping = true;
    st.jumpVelocity = character === 'skater' ? 7.2 : 6.5;
    sound.playBounce();
  }, [character]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) {
        e.preventDefault();
      }

      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        st.isLeftPressed = true;
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        st.isRightPressed = true;
      }
      if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        if (!st.isPlaying || st.isGameOver) {
          resetGame();
        } else {
          jump();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') st.isLeftPressed = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') st.isRightPressed = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [resetGame, jump]);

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

      // 1. Player horizontal movement along current floor
      const steerSpeed = character === 'skater' ? 4.2 : 3.5;
      if (st.isLeftPressed) st.playerX -= steerSpeed;
      if (st.isRightPressed) st.playerX += steerSpeed;

      // Wall transition / gravity rotation: If player moves past side edges (-60 or +60), rotate gravity!
      const floorBoundary = 52;
      if (st.playerX > floorBoundary) {
        st.targetAngle += Math.PI / 2;
        st.playerX = -floorBoundary + 8;
        sound.playMove();
      } else if (st.playerX < -floorBoundary) {
        st.targetAngle -= Math.PI / 2;
        st.playerX = floorBoundary - 8;
        sound.playMove();
      }

      // Smoothly interpolate current tunnel angle to target angle
      st.playerAngle += (st.targetAngle - st.playerAngle) * 0.16;

      // 2. Jumping & Gravity
      if (st.isJumping) {
        st.playerY += st.jumpVelocity;
        st.jumpVelocity -= 0.38; // gravity

        if (st.playerY <= 0) {
          st.playerY = 0;
          st.isJumping = false;
          st.jumpVelocity = 0;
        }
      }

      // 3. Move tunnel tiles towards player
      st.distance += Math.floor(st.speed * 0.5);
      setScore(st.distance);

      for (let i = 0; i < st.tiles.length; i++) {
        const tile = st.tiles[i];
        tile.z -= st.speed;

        // Check if player is on this tile (z close to 0)
        if (tile.z < 18 && tile.z > 0 && !st.isJumping) {
          // If tile is a gap, player falls into space!
          if (tile.hasGap && Math.abs(st.playerX) < 35) {
            handleFall();
          }

          // Collect Gem
          if (tile.hasGem && Math.abs(st.playerX) < 28) {
            tile.hasGem = false;
            sound.playEat();
            st.distance += 50;
          }
        }

        // Recycle tile when it passes behind camera
        if (tile.z < -10) {
          const maxZ = Math.max(...st.tiles.map((t) => t.z));
          tile.z = maxZ + 28;
          tile.hasGap = Math.random() < 0.32;
          tile.hasGem = !tile.hasGap && Math.random() < 0.22;
        }
      }

      // 4. Render Frame (3D Depth Perspective)
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Distant cosmic galaxy stars
      ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
      for (let s = 0; s < 45; s++) {
        const sx = (s * 37) % canvas.width;
        const sy = (s * 67) % canvas.height;
        ctx.fillRect(sx, sy, 1.5, 1.5);
      }

      // Tunnel vanishing point
      const vX = canvas.width / 2;
      const vY = canvas.height / 2 - 20;

      ctx.save();
      ctx.translate(vX, vY);
      ctx.rotate(-st.playerAngle); // Rotate world inversely to player orientation

      // Draw Tunnel Tiles sorted from farthest to nearest (Painters algorithm)
      const sortedTiles = [...st.tiles].sort((a, b) => b.z - a.z);

      sortedTiles.forEach((tile) => {
        if (tile.z <= 0) return;

        // Perspective scale factor
        const fov = 260;
        const scale = fov / (tile.z + fov);

        const halfW = 120 * scale;
        const halfH = 120 * scale;
        const floorY = halfH;

        // Draw Tunnel Wireframe Cross-section Ring
        ctx.strokeStyle = `rgba(99, 102, 241, ${Math.max(0.08, 0.35 * scale)})`;
        ctx.lineWidth = 1;
        ctx.strokeRect(-halfW, -halfH, halfW * 2, halfH * 2);

        // Draw Floor Tile if not a gap
        if (!tile.hasGap) {
          ctx.fillStyle = tile.color;
          ctx.globalAlpha = Math.min(1, scale * 1.6);
          ctx.beginPath();
          ctx.roundRect(-halfW * 0.9, floorY - 6 * scale, halfW * 1.8, 12 * scale, 3 * scale);
          ctx.fill();
        } else {
          // Draw Gap Hazard Glow
          ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(-halfW * 0.85, floorY - 4 * scale, halfW * 1.7, 8 * scale);
        }

        // Draw Floating Gem Core
        if (tile.hasGem) {
          ctx.fillStyle = '#facc15';
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(0, floorY - 24 * scale, 4 * scale, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Draw Player Runner Avatar
      const playerScale = 1.1;
      const pScreenX = st.playerX;
      const pScreenY = 95 - st.playerY; // Resting on bottom floor minus jump

      if (st.fallIntoSpace) {
        st.fallY += 5;
        st.fallRotate += 0.08;
        ctx.translate(pScreenX, pScreenY + st.fallY);
        ctx.rotate(st.fallRotate);
      } else {
        ctx.translate(pScreenX, pScreenY);
      }

      // Coolmath Space Alien Runner Shape
      ctx.shadowColor = character === 'skater' ? '#a855f7' : '#38bdf8';
      ctx.shadowBlur = 10;
      ctx.fillStyle = character === 'skater' ? '#c084fc' : '#38bdf8';

      // Body (rounded futuristic runner alien)
      ctx.beginPath();
      ctx.arc(0, -14 * playerScale, 9 * playerScale, 0, Math.PI * 2);
      ctx.fill();

      // Eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(3 * playerScale, -15 * playerScale, 3.5 * playerScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4 * playerScale, -15 * playerScale, 1.8 * playerScale, 0, Math.PI * 2);
      ctx.fill();

      // Legs / Skates
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      if (character === 'skater') {
        // Skater board
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-12 * playerScale, -1, 24 * playerScale, 3.5 * playerScale);
      } else {
        // Animated running legs
        const legSwing = Math.sin(st.distance * 0.15) * 6;
        ctx.beginPath();
        ctx.moveTo(-4, -6);
        ctx.lineTo(-6 + legSwing, 4);
        ctx.moveTo(4, -6);
        ctx.lineTo(6 - legSwing, 4);
        ctx.stroke();
      }

      ctx.restore();

      animId = requestAnimationFrame(gameLoop);
    };

    const handleFall = () => {
      const st = stateRef.current;
      if (st.fallIntoSpace || st.isGameOver) return;

      st.fallIntoSpace = true;
      sound.playLoseLife();

      setTimeout(() => {
        st.isGameOver = true;
        st.isPlaying = false;
        setIsPlaying(false);
        setIsGameOver(true);
        sound.playGameOver();

        const { isNewHighScore, stats } = recordGameSession('run_galaxy', st.distance, st.distance > 400);
        setHighScore(stats.highScore);
        if (isNewHighScore) {
          setIsNewHigh(true);
          confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
        }
      }, 700);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, character]);

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto w-full">
      {/* HUD Header */}
      <div className="w-full bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 mb-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-[10px] text-slate-400 font-semibold tracking-wider">DISTANCE</div>
            <div className="text-xl font-extrabold font-mono tabular-nums text-white">
              {score} <span className="text-xs text-sky-400 font-sans">ly</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-400" />
            <div>
              <div className="text-[10px] text-slate-400 font-medium">BEST</div>
              <div className="text-xl font-bold font-mono tabular-nums text-amber-400">{highScore} ly</div>
            </div>
          </div>
        </div>

        {/* Character Selector */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          <button
            onClick={() => setCharacter('runner')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              character === 'runner'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Runner
          </button>
          <button
            onClick={() => setCharacter('skater')}
            className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
              character === 'skater'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Skater
          </button>
        </div>

        <button
          onClick={resetGame}
          aria-label="Restart"
          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Main Canvas */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <canvas
          ref={canvasRef}
          width={420}
          height={400}
          onClick={jump}
          className="block w-full max-w-[420px] h-auto aspect-[21/20] cursor-pointer select-none"
        />

        {/* Start Overlay */}
        {!isPlaying && !isGameOver && score === 0 && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <div className="w-14 h-14 rounded-2xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-400 mb-3 shadow-lg">
              <Zap className="w-7 h-7" />
            </div>
            <h3 className="text-2xl font-extrabold text-white mb-2">Run: Galaxy Tunnel</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-5 leading-relaxed">
              Coolmath Games classic! Sprint through the 3D space tunnel, leap over cosmic voids, and steer into walls to rotate gravity!
            </p>
            <button
              onClick={() => {
                setIsPlaying(true);
                sound.playClick();
              }}
              className="px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-sky-900/40"
            >
              Start Running (Space / Tap)
            </button>
          </div>
        )}

        {/* Game Over */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-rose-500 text-xs font-semibold tracking-wider uppercase mb-1">Lost in Space</div>
            <h3 className="text-2xl font-bold text-white mb-2">Fell into the Void</h3>
            <div className="text-sm font-mono tabular-nums text-slate-300 mb-4">
              Distance Traveled: {score} light-years
            </div>
            {isNewHigh && (
              <div className="text-xs text-amber-400 font-semibold mb-4 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> NEW RECORD DISTANCE!
              </div>
            )}
            <button
              onClick={resetGame}
              className="px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-sky-900/40"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch Steering on Mobile */}
      <div className="mt-4 flex items-center gap-3 md:hidden">
        <button
          onMouseDown={() => (stateRef.current.isLeftPressed = true)}
          onMouseUp={() => (stateRef.current.isLeftPressed = false)}
          onTouchStart={() => (stateRef.current.isLeftPressed = true)}
          onTouchEnd={() => (stateRef.current.isLeftPressed = false)}
          className="w-16 h-12 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          onClick={jump}
          className="px-8 h-12 rounded-xl bg-sky-600 text-white font-bold text-sm border border-sky-500 flex items-center justify-center shadow-md"
        >
          JUMP
        </button>
        <button
          onMouseDown={() => (stateRef.current.isRightPressed = true)}
          onMouseUp={() => (stateRef.current.isRightPressed = false)}
          onTouchStart={() => (stateRef.current.isRightPressed = true)}
          onTouchEnd={() => (stateRef.current.isRightPressed = false)}
          className="w-16 h-12 rounded-xl bg-slate-800 text-slate-200 border border-slate-700 flex items-center justify-center"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Control hints */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 mt-4">
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">A / D / ←→</kbd> Steer & Rotate Walls</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Space / ↑</kbd> Jump Voids</span>
      </div>
    </div>
  );
}
