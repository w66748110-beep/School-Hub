import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

interface BlockObstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SmokeParticle {
  x: number;
  y: number;
  size: number;
  opacity: number;
}

export default function HelicopterGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [distance, setDistance] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('helicopter_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');

  const heliRef = useRef({
    x: 80,
    y: 180,
    vy: 0,
    lift: -0.42,
    gravity: 0.32,
    width: 38,
    height: 22,
    rotorAngle: 0,
  });

  const isHoldingRef = useRef<boolean>(false);
  const smokeParticlesRef = useRef<SmokeParticle[]>([]);
  const terrainTopRef = useRef<number[]>([]);
  const terrainBottomRef = useRef<number[]>([]);
  const obstaclesRef = useRef<BlockObstacle[]>([]);
  const frameCountRef = useRef<number>(0);
  const animIdRef = useRef<number>(0);

  const CANVAS_WIDTH = 580;
  const CANVAS_HEIGHT = 380;
  const CAVE_SEGMENT_WIDTH = 10;
  const NUM_SEGMENTS = Math.ceil(CANVAS_WIDTH / CAVE_SEGMENT_WIDTH) + 2;

  const initCave = () => {
    terrainTopRef.current = [];
    terrainBottomRef.current = [];
    for (let i = 0; i < NUM_SEGMENTS; i++) {
      terrainTopRef.current.push(50);
      terrainBottomRef.current.push(CANVAS_HEIGHT - 50);
    }
    obstaclesRef.current = [];
    smokeParticlesRef.current = [];
  };

  const startGame = () => {
    heliRef.current = {
      x: 80,
      y: 180,
      vy: 0,
      lift: -0.42,
      gravity: 0.32,
      width: 38,
      height: 22,
      rotorAngle: 0,
    };
    initCave();
    setDistance(0);
    frameCountRef.current = 0;
    setGameState('playing');
    sound.playClick();
  };

  const handlePointerDown = () => {
    isHoldingRef.current = true;
    if (gameState === 'idle') {
      startGame();
    }
  };

  const handlePointerUp = () => {
    isHoldingRef.current = false;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        isHoldingRef.current = true;
        if (gameState === 'idle') {
          startGame();
        }
      }
      if (e.code === 'KeyR' && gameState === 'gameover') {
        startGame();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        isHoldingRef.current = false;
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

      // Retro green cave background
      ctx.fillStyle = '#022c22';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      if (gameState === 'playing') {
        const heli = heliRef.current;

        // Thrust physics
        if (isHoldingRef.current) {
          heli.vy += heli.lift;
        } else {
          heli.vy += heli.gravity;
        }
        heli.vy = Math.max(-5.5, Math.min(5.5, heli.vy));
        heli.y += heli.vy;
        heli.rotorAngle += 0.8;

        // Distance score
        setDistance((prev) => {
          const next = prev + 1;
          if (next > highScore) {
            setHighScore(next);
            try {
              localStorage.setItem('helicopter_high', next.toString());
            } catch {}
          }
          return next;
        });

        // Smoke particles from tail
        if (frameCountRef.current % 3 === 0) {
          smokeParticlesRef.current.push({
            x: heli.x - 6,
            y: heli.y + 10,
            size: 4,
            opacity: 0.7,
          });
        }

        // Advance cave terrain
        const lastTop = terrainTopRef.current[terrainTopRef.current.length - 1] || 50;
        const lastBottom = terrainBottomRef.current[terrainBottomRef.current.length - 1] || CANVAS_HEIGHT - 50;

        const maxVariation = 8;
        const targetTop = Math.max(30, Math.min(130, lastTop + (Math.random() * maxVariation * 2 - maxVariation)));
        const targetBottom = Math.min(
          CANVAS_HEIGHT - 30,
          Math.max(lastTop + 140, lastBottom + (Math.random() * maxVariation * 2 - maxVariation))
        );

        terrainTopRef.current.push(targetTop);
        terrainBottomRef.current.push(targetBottom);
        terrainTopRef.current.shift();
        terrainBottomRef.current.shift();

        // Spawn barrier obstacle blocks (every 120 frames)
        if (frameCountRef.current % 90 === 0 && Math.random() > 0.3) {
          const caveGapTop = terrainTopRef.current[terrainTopRef.current.length - 1];
          const caveGapBottom = terrainBottomRef.current[terrainBottomRef.current.length - 1];
          const blockHeight = Math.floor(Math.random() * 55 + 40);
          const blockY = Math.floor(Math.random() * (caveGapBottom - caveGapTop - blockHeight - 40) + caveGapTop + 20);

          obstaclesRef.current.push({
            x: CANVAS_WIDTH,
            y: blockY,
            width: 24,
            height: blockHeight,
          });
        }

        // Move obstacle blocks
        for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
          const obs = obstaclesRef.current[i];
          obs.x -= 3.5;

          // Collision test with obstacle
          const heliBox = {
            left: heli.x + 4,
            right: heli.x + heli.width - 4,
            top: heli.y + 2,
            bottom: heli.y + heli.height - 2,
          };

          if (
            heliBox.right > obs.x &&
            heliBox.left < obs.x + obs.width &&
            heliBox.bottom > obs.y &&
            heliBox.top < obs.y + obs.height
          ) {
            handleGameOver();
          }

          if (obs.x + obs.width < -10) {
            obstaclesRef.current.splice(i, 1);
          }
        }

        // Collision test with Cave Walls (at helicopter X coordinate)
        const heliIndex = Math.floor(heli.x / CAVE_SEGMENT_WIDTH);
        const topWallY = terrainTopRef.current[heliIndex] || 40;
        const bottomWallY = terrainBottomRef.current[heliIndex] || CANVAS_HEIGHT - 40;

        if (heli.y <= topWallY || heli.y + heli.height >= bottomWallY) {
          handleGameOver();
        }
      }

      // Draw Top Cave Wall
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let i = 0; i < terrainTopRef.current.length; i++) {
        ctx.lineTo(i * CAVE_SEGMENT_WIDTH, terrainTopRef.current[i]);
      }
      ctx.lineTo(CANVAS_WIDTH, 0);
      ctx.closePath();
      ctx.fill();

      // Draw Bottom Cave Wall
      ctx.beginPath();
      ctx.moveTo(0, CANVAS_HEIGHT);
      for (let i = 0; i < terrainBottomRef.current.length; i++) {
        ctx.lineTo(i * CAVE_SEGMENT_WIDTH, terrainBottomRef.current[i]);
      }
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.closePath();
      ctx.fill();

      // Draw obstacle blocks
      ctx.fillStyle = '#059669';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      obstaclesRef.current.forEach((obs) => {
        ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
        ctx.strokeRect(obs.x, obs.y, obs.width, obs.height);
      });

      // Update and draw smoke
      for (let i = smokeParticlesRef.current.length - 1; i >= 0; i--) {
        const p = smokeParticlesRef.current[i];
        p.x -= 2.8;
        p.size += 0.25;
        p.opacity -= 0.025;

        if (p.opacity <= 0) {
          smokeParticlesRef.current.splice(i, 1);
          continue;
        }

        ctx.fillStyle = `rgba(209, 250, 229, ${p.opacity})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Classic Green Helicopter
      const heli = heliRef.current;
      ctx.save();
      ctx.translate(heli.x, heli.y);

      // Main Cockpit body
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(6, 4, 22, 14);

      // Tail Boom
      ctx.fillRect(-8, 8, 14, 4);
      // Tail Fin
      ctx.fillRect(-8, 3, 3, 10);

      // Cockpit Windshield (tinted dark green)
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(20, 6, 8, 8);

      // Landing skids
      ctx.fillStyle = '#34d399';
      ctx.fillRect(4, 20, 26, 2);
      ctx.fillRect(8, 17, 2, 4);
      ctx.fillRect(22, 17, 2, 4);

      // Top Spinning Rotor
      ctx.fillStyle = '#6ee7b7';
      const rotorSpan = Math.cos(heli.rotorAngle) * 20;
      ctx.fillRect(16 - rotorSpan, 0, rotorSpan * 2, 2);
      // Rotor mast
      ctx.fillRect(16, 2, 2, 3);

      ctx.restore();

      // Distance HUD
      ctx.fillStyle = '#ecfdf5';
      ctx.font = '700 18px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`DISTANCE: ${distance} m`, CANVAS_WIDTH - 20, 30);

      animIdRef.current = requestAnimationFrame(render);
    };

    const handleGameOver = () => {
      sound.playCrash();
      setGameState('gameover');
      updateGameStats('helicopter_game', distance, false);
    };

    animIdRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animIdRef.current);
  }, [gameState, distance, highScore]);

  return (
    <div className="flex flex-col items-center gap-4 max-w-xl mx-auto animate-fade-in">
      <div
        onMouseDown={handlePointerDown}
        onMouseUp={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchEnd={handlePointerUp}
        className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-slate-950 w-full cursor-pointer select-none"
      >
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full h-auto block"
        />

        {gameState === 'idle' && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none">
            <div className="text-4xl mb-2">🚁</div>
            <h2 className="text-2xl font-black text-white font-mono uppercase mb-2">
              The Helicopter Game (2002)
            </h2>
            <p className="text-xs text-emerald-300 font-mono mb-4">
              Hold [Mouse Click] or [Space] to Fly Up · Release to Fall
            </p>
            <button className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 shadow-lg">
              Hold to Fly
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl max-w-xs w-full">
              <div className="text-xs font-mono font-bold text-slate-400 uppercase mb-1">
                Helicopter Crashed
              </div>
              <div className="text-2xl font-black text-white font-mono mb-1">
                {distance} meters
              </div>
              <div className="text-xs text-amber-400 font-mono mb-4">
                Record: {highScore} meters
              </div>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  startGame();
                }}
                className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again (R)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between w-full text-xs text-slate-400 px-2 font-mono">
        <div>Control: Hold [Left Click] or [Spacebar]</div>
        <div className="flex items-center gap-1 text-amber-400">
          <Trophy className="w-3.5 h-3.5" /> High: {highScore} m
        </div>
      </div>
    </div>
  );
}
