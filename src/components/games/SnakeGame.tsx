import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, RotateCcw, Trophy, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Settings } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

interface Point {
  x: number;
  y: number;
}

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type SpeedMode = 'chill' | 'normal' | 'turbo';

const GRID_SIZE = 20;

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [snake, setSnake] = useState<Point[]>([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ]);
  const [food, setFood] = useState<Point>({ x: 10, y: 5 });
  const [direction, setDirection] = useState<Direction>('UP');
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);
  const [speed, setSpeed] = useState<SpeedMode>('normal');
  const [wrapWalls, setWrapWalls] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Direction queue to prevent instant 180° turns on rapid key presses
  const directionQueue = useRef<Direction[]>([]);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const snakeRef = useRef<Point[]>(snake);
  const foodRef = useRef<Point>(food);
  const directionRef = useRef<Direction>(direction);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
    snakeRef.current = snake;
    foodRef.current = food;
    directionRef.current = direction;
  }, [isPlaying, snake, food, direction]);

  // Load high score
  useEffect(() => {
    const stats = getGameStat('snake');
    setHighScore(stats.highScore);
  }, []);

  const getSpeedInterval = useCallback((): number => {
    switch (speed) {
      case 'chill':
        return 140;
      case 'turbo':
        return 70;
      case 'normal':
      default:
        return 105;
    }
  }, [speed]);

  const spawnFood = useCallback((currentSnake: Point[]): Point => {
    while (true) {
      const rx = Math.floor(Math.random() * GRID_SIZE);
      const ry = Math.floor(Math.random() * GRID_SIZE);
      const collision = currentSnake.some((part) => part.x === rx && part.y === ry);
      if (!collision) {
        return { x: rx, y: ry };
      }
    }
  }, []);

  const resetGame = useCallback(() => {
    const initSnake: Point[] = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ];
    setSnake(initSnake);
    const newFood = spawnFood(initSnake);
    setFood(newFood);
    setDirection('UP');
    directionQueue.current = [];
    setScore(0);
    setIsGameOver(false);
    setIsNewHigh(false);
    setIsPlaying(true);
    sound.playClick();
  }, [spawnFood]);

  const changeDirection = useCallback((newDir: Direction) => {
    const lastDir = directionQueue.current.length > 0
      ? directionQueue.current[directionQueue.current.length - 1]
      : directionRef.current;

    const opposites: Record<Direction, Direction> = {
      UP: 'DOWN',
      DOWN: 'UP',
      LEFT: 'RIGHT',
      RIGHT: 'LEFT',
    };

    if (newDir !== opposites[lastDir] && newDir !== lastDir) {
      directionQueue.current.push(newDir);
      sound.playMove();
    }
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ' || e.code === 'Space') {
        if (isGameOver) {
          resetGame();
        } else {
          setIsPlaying((prev) => !prev);
          sound.playClick();
        }
        return;
      }

      if (e.key === 'r' || e.key === 'R') {
        resetGame();
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          changeDirection('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          changeDirection('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          changeDirection('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          changeDirection('RIGHT');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [changeDirection, isGameOver, resetGame]);

  // Main game loop
  useEffect(() => {
    if (!isPlaying || isGameOver) return;

    const timer = setInterval(() => {
      // Dequeue next direction
      if (directionQueue.current.length > 0) {
        const nextDir = directionQueue.current.shift()!;
        setDirection(nextDir);
        directionRef.current = nextDir;
      }

      const curSnake = [...snakeRef.current];
      const head = { ...curSnake[0] };
      const curDir = directionRef.current;

      switch (curDir) {
        case 'UP':
          head.y -= 1;
          break;
        case 'DOWN':
          head.y += 1;
          break;
        case 'LEFT':
          head.x -= 1;
          break;
        case 'RIGHT':
          head.x += 1;
          break;
      }

      // Check wall collision
      if (wrapWalls) {
        if (head.x < 0) head.x = GRID_SIZE - 1;
        if (head.x >= GRID_SIZE) head.x = 0;
        if (head.y < 0) head.y = GRID_SIZE - 1;
        if (head.y >= GRID_SIZE) head.y = 0;
      } else {
        if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
          handleGameOver();
          return;
        }
      }

      // Check self collision
      const hitSelf = curSnake.some((part) => part.x === head.x && part.y === head.y);
      if (hitSelf) {
        handleGameOver();
        return;
      }

      // Move snake
      curSnake.unshift(head);

      // Check if ate food
      if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
        sound.playEat();
        const nextScore = score + 10;
        setScore(nextScore);
        const newFood = spawnFood(curSnake);
        setFood(newFood);
      } else {
        curSnake.pop();
      }

      setSnake(curSnake);
    }, getSpeedInterval());

    return () => clearInterval(timer);
  }, [isPlaying, isGameOver, wrapWalls, score, spawnFood, getSpeedInterval]);

  const handleGameOver = () => {
    setIsPlaying(false);
    setIsGameOver(true);
    sound.playGameOver();

    const { isNewHighScore, stats } = recordGameSession('snake', score, score > 50);
    setHighScore(stats.highScore);
    if (isNewHighScore && score > 0) {
      setIsNewHigh(true);
      sound.playWin();
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
    }
  };

  // Canvas drawing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cellSize = canvas.width / GRID_SIZE;

    // Clear background
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= GRID_SIZE; i++) {
      ctx.beginPath();
      ctx.moveTo(i * cellSize, 0);
      ctx.lineTo(i * cellSize, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, i * cellSize);
      ctx.lineTo(canvas.width, i * cellSize);
      ctx.stroke();
    }

    // Draw Food (Apple)
    const foodX = food.x * cellSize;
    const foodY = food.y * cellSize;
    ctx.save();
    ctx.shadowColor = 'rgba(239, 68, 68, 0.6)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(foodX + cellSize / 2, foodY + cellSize / 2, cellSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();

    // Apple leaf
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(foodX + cellSize / 2 + 3, foodY + 3, 2, 4, Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw Snake
    snake.forEach((part, index) => {
      const isHead = index === 0;
      const px = part.x * cellSize;
      const py = part.y * cellSize;

      ctx.save();
      if (isHead) {
        ctx.fillStyle = '#10b981'; // Emerald 500
        ctx.shadowColor = 'rgba(16, 185, 129, 0.5)';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.roundRect(px + 1, py + 1, cellSize - 2, cellSize - 2, 6);
        ctx.fill();

        // Eyes based on direction
        ctx.fillStyle = '#0f172a';
        let eye1X = px + cellSize * 0.3;
        let eye1Y = py + cellSize * 0.3;
        let eye2X = px + cellSize * 0.7;
        let eye2Y = py + cellSize * 0.3;

        if (direction === 'DOWN') {
          eye1Y = py + cellSize * 0.7;
          eye2Y = py + cellSize * 0.7;
        } else if (direction === 'LEFT') {
          eye1X = px + cellSize * 0.3;
          eye1Y = py + cellSize * 0.3;
          eye2X = px + cellSize * 0.3;
          eye2Y = py + cellSize * 0.7;
        } else if (direction === 'RIGHT') {
          eye1X = px + cellSize * 0.7;
          eye1Y = py + cellSize * 0.3;
          eye2X = px + cellSize * 0.7;
          eye2Y = py + cellSize * 0.7;
        }

        ctx.beginPath();
        ctx.arc(eye1X, eye1Y, 2, 0, Math.PI * 2);
        ctx.arc(eye2X, eye2Y, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Gradient fade towards tail
        const progress = index / snake.length;
        ctx.fillStyle = `rgb(${Math.floor(16 + progress * 10)}, ${Math.floor(185 - progress * 40)}, ${Math.floor(129 - progress * 20)})`;
        ctx.beginPath();
        ctx.roundRect(px + 1.5, py + 1.5, cellSize - 3, cellSize - 3, 4);
        ctx.fill();
      }
      ctx.restore();
    });
  }, [snake, food, direction]);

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

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowSettings(!showSettings)}
            aria-label="Settings"
            className={`p-2 rounded-lg border transition-colors ${
              showSettings ? 'bg-slate-800 text-white border-slate-700' : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>

          <button
            onClick={resetGame}
            aria-label="Restart game"
            className="p-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white border border-slate-700 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => {
              if (isGameOver) {
                resetGame();
              } else {
                setIsPlaying(!isPlaying);
                sound.playClick();
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium text-sm transition-colors shadow-sm"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" /> Pause
              </>
            ) : (
              <>
                <Play className="w-4 h-4" /> {isGameOver ? 'Play Again' : 'Start'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Settings Drawer */}
      {showSettings && (
        <div className="w-full bg-slate-900/90 border border-slate-800 rounded-xl p-4 mb-4 text-xs flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Speed:</span>
            {(['chill', 'normal', 'turbo'] as SpeedMode[]).map((m) => (
              <button
                key={m}
                onClick={() => setSpeed(m)}
                className={`px-2.5 py-1 rounded-md font-medium capitalize transition-colors ${
                  speed === m ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-slate-400">Walls:</span>
            <button
              onClick={() => setWrapWalls(false)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                !wrapWalls ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Solid
            </button>
            <button
              onClick={() => setWrapWalls(true)}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                wrapWalls ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              Wrap-Around
            </button>
          </div>
        </div>
      )}

      {/* Canvas Area with Relative Overlay */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 shadow-2xl bg-slate-950">
        <canvas
          ref={canvasRef}
          width={400}
          height={400}
          className="block w-full max-w-[400px] h-auto aspect-square"
        />

        {/* Start Game Overlay */}
        {!isPlaying && !isGameOver && score === 0 && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
              <Play className="w-6 h-6 ml-0.5" />
            </div>
            <h3 className="text-xl font-bold text-white mb-1">Classic Snake</h3>
            <p className="text-xs text-slate-400 max-w-xs mb-5">
              Eat apples to grow. Use arrow keys or WASD to navigate. Don't hit yourself!
            </p>
            <button
              onClick={() => {
                setIsPlaying(true);
                sound.playClick();
              }}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-emerald-900/30"
            >
              Press Space or Start
            </button>
          </div>
        )}

        {/* Paused Overlay */}
        {!isPlaying && !isGameOver && score > 0 && (
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs flex flex-col items-center justify-center">
            <div className="text-lg font-bold text-white mb-2">Game Paused</div>
            <p className="text-xs text-slate-400 mb-4">Press Spacebar or button to resume</p>
            <button
              onClick={() => {
                setIsPlaying(true);
                sound.playClick();
              }}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium text-xs transition-colors"
            >
              Resume Game
            </button>
          </div>
        )}

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center animate-fade-in">
            <div className="text-red-500 text-xs font-semibold tracking-wider uppercase mb-1">Crash!</div>
            <h3 className="text-2xl font-bold text-white mb-3">Game Over</h3>

            <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 w-56 mb-5">
              <div className="text-xs text-slate-400 mb-1">Final Score</div>
              <div className="text-3xl font-extrabold font-mono tabular-nums text-white mb-2">{score}</div>
              {isNewHigh && (
                <div className="text-xs text-amber-400 font-semibold flex items-center justify-center gap-1">
                  <Trophy className="w-3.5 h-3.5" /> NEW HIGH SCORE!
                </div>
              )}
            </div>

            <button
              onClick={resetGame}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-emerald-900/30"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Touch / Click On-Screen D-Pad for Mobile or Tablet */}
      <div className="mt-5 flex flex-col items-center gap-1.5 md:hidden">
        <button
          onClick={() => changeDirection('UP')}
          aria-label="Up"
          className="w-14 h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center shadow-sm"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => changeDirection('LEFT')}
            aria-label="Left"
            className="w-14 h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center shadow-sm"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => changeDirection('DOWN')}
            aria-label="Down"
            className="w-14 h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center shadow-sm"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            onClick={() => changeDirection('RIGHT')}
            aria-label="Right"
            className="w-14 h-12 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center shadow-sm"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Keyboard Hint */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 mt-4">
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">↑ ↓ ← →</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">WASD</kbd> Move</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">Space</kbd> Pause</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">R</kbd> Restart</span>
      </div>
    </div>
  );
}
