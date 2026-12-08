import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Zap } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 24;

type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

const SHAPES: Record<PieceType, number[][]> = {
  I: [[1, 1, 1, 1]],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
};

const COLORS: Record<PieceType, string> = {
  I: '#06b6d4', // Cyan
  J: '#3b82f6', // Blue
  L: '#f97316', // Orange
  O: '#eab308', // Yellow
  S: '#22c55e', // Green
  T: '#a855f7', // Purple
  Z: '#ef4444', // Red
};

export default function TetrisGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const nextCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [grid, setGrid] = useState<string[][]>(() =>
    Array(ROWS).fill(null).map(() => Array(COLS).fill(''))
  );
  const [score, setScore] = useState<number>(0);
  const [lines, setLines] = useState<number>(0);
  const [level, setLevel] = useState<number>(1);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('tetris_retro_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');

  const currentPieceRef = useRef<{
    type: PieceType;
    shape: number[][];
    x: number;
    y: number;
  }>({
    type: 'T',
    shape: SHAPES.T,
    x: 3,
    y: 0,
  });

  const nextPieceRef = useRef<PieceType>('I');
  const dropTimerRef = useRef<number | null>(null);

  const getRandomPieceType = (): PieceType => {
    const types: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
    return types[Math.floor(Math.random() * types.length)];
  };

  const spawnPiece = () => {
    const type = nextPieceRef.current;
    nextPieceRef.current = getRandomPieceType();
    const shape = SHAPES[type];
    const piece = {
      type,
      shape,
      x: Math.floor((COLS - shape[0].length) / 2),
      y: 0,
    };

    if (checkCollision(piece.shape, piece.x, piece.y, grid)) {
      handleGameOver();
      return;
    }

    currentPieceRef.current = piece;
    drawNextPiece();
  };

  const checkCollision = (shape: number[][], x: number, y: number, currentGrid: string[][]) => {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c] !== 0) {
          const newX = x + c;
          const newY = y + r;
          if (newX < 0 || newX >= COLS || newY >= ROWS) {
            return true;
          }
          if (newY >= 0 && currentGrid[newY][newX] !== '') {
            return true;
          }
        }
      }
    }
    return false;
  };

  const rotate = () => {
    const current = currentPieceRef.current;
    const oldShape = current.shape;
    // Transpose and reverse rows
    const rotated = oldShape[0].map((_, index) => oldShape.map((row) => row[index]).reverse());

    if (!checkCollision(rotated, current.x, current.y, grid)) {
      current.shape = rotated;
      sound.playClick();
      drawGame();
    }
  };

  const moveLeft = () => {
    const current = currentPieceRef.current;
    if (!checkCollision(current.shape, current.x - 1, current.y, grid)) {
      current.x -= 1;
      drawGame();
    }
  };

  const moveRight = () => {
    const current = currentPieceRef.current;
    if (!checkCollision(current.shape, current.x + 1, current.y, grid)) {
      current.x += 1;
      drawGame();
    }
  };

  const moveDown = () => {
    const current = currentPieceRef.current;
    if (!checkCollision(current.shape, current.x, current.y + 1, grid)) {
      current.y += 1;
      drawGame();
      return true;
    } else {
      lockPiece();
      return false;
    }
  };

  const hardDrop = () => {
    const current = currentPieceRef.current;
    while (!checkCollision(current.shape, current.x, current.y + 1, grid)) {
      current.y += 1;
    }
    lockPiece();
    sound.playEat();
  };

  const lockPiece = () => {
    const current = currentPieceRef.current;
    const newGrid = grid.map((row) => [...row]);

    for (let r = 0; r < current.shape.length; r++) {
      for (let c = 0; c < current.shape[r].length; c++) {
        if (current.shape[r][c] !== 0) {
          const gridY = current.y + r;
          const gridX = current.x + c;
          if (gridY >= 0 && gridY < ROWS && gridX >= 0 && gridX < COLS) {
            newGrid[gridY][gridX] = COLORS[current.type];
          }
        }
      }
    }

    // Check line clears
    let clearedLines = 0;
    const filteredGrid = newGrid.filter((row) => row.some((cell) => cell === ''));
    clearedLines = ROWS - filteredGrid.length;

    while (filteredGrid.length < ROWS) {
      filteredGrid.unshift(Array(COLS).fill(''));
    }

    if (clearedLines > 0) {
      const lineScores = [0, 100, 300, 500, 800];
      const pts = (lineScores[clearedLines] || 100) * level;
      setScore((prev) => {
        const next = prev + pts;
        if (next > highScore) {
          setHighScore(next);
          try {
            localStorage.setItem('tetris_retro_high', next.toString());
          } catch {}
        }
        return next;
      });
      setLines((prev) => {
        const nextLines = prev + clearedLines;
        setLevel(Math.floor(nextLines / 10) + 1);
        return nextLines;
      });
      sound.playSecretUnlock();
    } else {
      sound.playHit();
    }

    setGrid(filteredGrid);
    spawnPiece();
  };

  const startGame = () => {
    setGrid(Array(ROWS).fill(null).map(() => Array(COLS).fill('')));
    setScore(0);
    setLines(0);
    setLevel(1);
    nextPieceRef.current = getRandomPieceType();
    setGameState('playing');
    spawnPiece();
    sound.playClick();
  };

  const handleGameOver = () => {
    sound.playCrash();
    setGameState('gameover');
    updateGameStats('tetris', score, false);
  };

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState !== 'playing') {
        if (e.code === 'Space' && gameState === 'idle') startGame();
        if (e.code === 'KeyR' && gameState === 'gameover') startGame();
        return;
      }

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        moveLeft();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        moveRight();
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        rotate();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        moveDown();
      } else if (e.code === 'Space') {
        e.preventDefault();
        hardDrop();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, grid, level]);

  // Drop gravity interval
  useEffect(() => {
    if (gameState !== 'playing') return;
    const speed = Math.max(100, 800 - (level - 1) * 75);
    const interval = setInterval(() => {
      moveDown();
    }, speed);

    return () => clearInterval(interval);
  }, [gameState, level, grid]);

  // Canvas drawing
  const drawGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Dark grid background
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, COLS * BLOCK_SIZE, ROWS * BLOCK_SIZE);

    // Subtle grid lines
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        ctx.strokeRect(c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);
      }
    }

    // Draw locked blocks
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const color = grid[r][c];
        if (color) {
          drawBlock(ctx, c * BLOCK_SIZE, r * BLOCK_SIZE, color);
        }
      }
    }

    // Draw Ghost piece projection
    if (gameState === 'playing') {
      const current = currentPieceRef.current;
      let ghostY = current.y;
      while (!checkCollision(current.shape, current.x, ghostY + 1, grid)) {
        ghostY += 1;
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.5;
      for (let r = 0; r < current.shape.length; r++) {
        for (let c = 0; c < current.shape[r].length; c++) {
          if (current.shape[r][c] !== 0) {
            ctx.strokeRect(
              (current.x + c) * BLOCK_SIZE + 2,
              (ghostY + r) * BLOCK_SIZE + 2,
              BLOCK_SIZE - 4,
              BLOCK_SIZE - 4
            );
          }
        }
      }

      // Draw active piece
      const color = COLORS[current.type];
      for (let r = 0; r < current.shape.length; r++) {
        for (let c = 0; c < current.shape[r].length; c++) {
          if (current.shape[r][c] !== 0) {
            drawBlock(ctx, (current.x + c) * BLOCK_SIZE, (current.y + r) * BLOCK_SIZE, color);
          }
        }
      }
    }
  };

  const drawBlock = (ctx: CanvasRenderingContext2D, x: number, y: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, BLOCK_SIZE - 2, BLOCK_SIZE - 2);
    // 3D beveled edges
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(x + 1, y + 1, BLOCK_SIZE - 2, 3);
    ctx.fillRect(x + 1, y + 1, 3, BLOCK_SIZE - 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(x + 1, y + BLOCK_SIZE - 4, BLOCK_SIZE - 2, 3);
    ctx.fillRect(x + BLOCK_SIZE - 4, y + 1, 3, BLOCK_SIZE - 2);
  };

  const drawNextPiece = () => {
    const canvas = nextCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 80, 80);

    const type = nextPieceRef.current;
    const shape = SHAPES[type];
    const color = COLORS[type];

    const offsetX = (80 - shape[0].length * 16) / 2;
    const offsetY = (80 - shape.length * 16) / 2;

    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (shape[r][c] !== 0) {
          ctx.fillStyle = color;
          ctx.fillRect(offsetX + c * 16 + 1, offsetY + r * 16 + 1, 14, 14);
        }
      }
    }
  };

  useEffect(() => {
    drawGame();
    drawNextPiece();
  }, [grid, gameState]);

  return (
    <div className="flex flex-col items-center gap-4 max-w-md mx-auto animate-fade-in">
      <div className="flex items-start gap-4 p-4 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl">
        {/* Main Tetris Grid */}
        <div className="relative rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-950">
          <canvas
            ref={canvasRef}
            width={COLS * BLOCK_SIZE}
            height={ROWS * BLOCK_SIZE}
            className="block"
          />

          {gameState === 'idle' && (
            <div
              onClick={startGame}
              className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer p-4 text-center select-none"
            >
              <div className="text-3xl mb-1">🧱</div>
              <h2 className="text-xl font-black text-white font-mono uppercase mb-2">
                Tetris Block Fall
              </h2>
              <button className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs font-mono transition-transform active:scale-95">
                Play Game
              </button>
            </div>
          )}

          {gameState === 'gameover' && (
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center select-none animate-fade-in">
              <div className="text-rose-400 font-black text-sm uppercase tracking-widest mb-1">
                Game Over
              </div>
              <div className="text-xl font-bold text-white font-mono mb-3">
                Score: {score}
              </div>
              <button
                onClick={startGame}
                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl text-xs font-mono transition-transform active:scale-95 flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Retry (R)
              </button>
            </div>
          )}
        </div>

        {/* Side Panel: Next Piece, Score & Level */}
        <div className="flex flex-col gap-3 w-28 select-none">
          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">Next</div>
            <canvas ref={nextCanvasRef} width={80} height={80} className="mx-auto rounded-lg" />
          </div>

          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-mono uppercase">Score</div>
            <div className="text-base font-black text-amber-400 font-mono">{score}</div>
          </div>

          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-mono uppercase">Lines</div>
            <div className="text-sm font-bold text-emerald-400 font-mono">{lines}</div>
          </div>

          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-center">
            <div className="text-[10px] text-slate-400 font-mono uppercase">Level</div>
            <div className="text-sm font-bold text-sky-400 font-mono">{level}</div>
          </div>
        </div>
      </div>

      {/* Control Guide */}
      <div className="flex flex-wrap items-center justify-between w-full text-xs text-slate-400 px-2 font-mono gap-2">
        <div className="flex items-center gap-2">
          <span>[↑] Rotate</span>
          <span>[←/→] Move</span>
          <span>[Space] Hard Drop</span>
        </div>
        <div className="text-amber-400 flex items-center gap-1">
          <Trophy className="w-3.5 h-3.5" /> High: {highScore}
        </div>
      </div>
    </div>
  );
}
