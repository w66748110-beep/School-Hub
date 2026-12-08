import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Flag, Bomb, Trophy, Clock } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

type Difficulty = 'easy' | 'medium' | 'hard';

interface Cell {
  r: number;
  c: number;
  isMine: boolean;
  isRevealed: boolean;
  isFlagged: boolean;
  neighborMines: number;
}

const CONFIGS: Record<Difficulty, { rows: number; cols: number; mines: number }> = {
  easy: { rows: 9, cols: 9, mines: 10 },
  medium: { rows: 12, cols: 12, mines: 24 },
  hard: { rows: 16, cols: 16, mines: 44 },
};

export default function MinesweeperGame() {
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
  const [grid, setGrid] = useState<Cell[][]>([]);
  const [isFirstClick, setIsFirstClick] = useState<boolean>(true);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [flagMode, setFlagMode] = useState<boolean>(false);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [bestTime, setBestTime] = useState<number | undefined>(undefined);
  const [isHolding, setIsHolding] = useState<boolean>(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const { rows, cols, mines } = CONFIGS[difficulty];

  // Load stats
  useEffect(() => {
    const stats = getGameStat(`minesweeper_${difficulty}`);
    setBestTime(stats.bestTime);
  }, [difficulty]);

  const initEmptyGrid = useCallback((rCount: number, cCount: number): Cell[][] => {
    const newGrid: Cell[][] = [];
    for (let r = 0; r < rCount; r++) {
      const row: Cell[] = [];
      for (let c = 0; c < cCount; c++) {
        row.push({
          r,
          c,
          isMine: false,
          isRevealed: false,
          isFlagged: false,
          neighborMines: 0,
        });
      }
      newGrid.push(row);
    }
    return newGrid;
  }, []);

  const resetGame = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setGrid(initEmptyGrid(rows, cols));
    setIsFirstClick(true);
    setIsGameOver(false);
    setHasWon(false);
    setElapsedSec(0);
    setIsHolding(false);
    sound.playClick();
  }, [rows, cols, initEmptyGrid]);

  useEffect(() => {
    resetGame();
  }, [difficulty, resetGame]);

  // Populate mines guaranteed safe around first click
  const populateMines = (initialGrid: Cell[][], safeR: number, safeC: number): Cell[][] => {
    const nextGrid = initialGrid.map((row) => row.map((cell) => ({ ...cell })));
    let placed = 0;

    while (placed < mines) {
      const r = Math.floor(Math.random() * rows);
      const c = Math.floor(Math.random() * cols);

      // Protect safe click and its 8 immediate neighbors
      const isAroundSafe = Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1;
      if (!nextGrid[r][c].isMine && !isAroundSafe) {
        nextGrid[r][c].isMine = true;
        placed++;
      }
    }

    // Calculate neighboring mines
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!nextGrid[r][c].isMine) {
          let count = 0;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = r + dr;
              const nc = c + dc;
              if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && nextGrid[nr][nc].isMine) {
                count++;
              }
            }
          }
          nextGrid[r][c].neighborMines = count;
        }
      }
    }

    return nextGrid;
  };

  // Timer loop
  useEffect(() => {
    if (!isFirstClick && !isGameOver && !hasWon) {
      timerRef.current = setInterval(() => {
        setElapsedSec((prev) => Math.min(prev + 1, 999));
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isFirstClick, isGameOver, hasWon]);

  // Flood fill reveal
  const revealCell = (r: number, c: number) => {
    if (isGameOver || hasWon) return;

    let currentGrid = grid;
    if (isFirstClick) {
      currentGrid = populateMines(grid, r, c);
      setIsFirstClick(false);
    }

    const cell = currentGrid[r][c];
    if (cell.isRevealed || cell.isFlagged) return;

    // Check hit mine
    if (cell.isMine) {
      // Reveal all mines
      const revealedGrid = currentGrid.map((row) =>
        row.map((cl) => ({
          ...cl,
          isRevealed: cl.isRevealed || cl.isMine,
        }))
      );
      setGrid(revealedGrid);
      setIsGameOver(true);
      sound.playGameOver();
      recordGameSession(`minesweeper_${difficulty}`, 0, false);
      return;
    }

    // Safe reveal with flood fill
    const nextGrid = currentGrid.map((row) => row.map((cl) => ({ ...cl })));
    const queue: [number, number][] = [[r, c]];
    nextGrid[r][c].isRevealed = true;

    while (queue.length > 0) {
      const [curR, curC] = queue.shift()!;
      const curCell = nextGrid[curR][curC];

      if (curCell.neighborMines === 0) {
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = curR + dr;
            const nc = curC + dc;
            if (
              nr >= 0 &&
              nr < rows &&
              nc >= 0 &&
              nc < cols &&
              !nextGrid[nr][nc].isRevealed &&
              !nextGrid[nr][nc].isFlagged &&
              !nextGrid[nr][nc].isMine
            ) {
              nextGrid[nr][nc].isRevealed = true;
              queue.push([nr, nc]);
            }
          }
        }
      }
    }

    sound.playMove();
    setGrid(nextGrid);
    checkVictory(nextGrid);
  };

  const toggleFlag = (r: number, c: number, e?: React.MouseEvent) => {
    if (e) e.preventDefault();
    if (isGameOver || hasWon) return;

    const cell = grid[r][c];
    if (cell.isRevealed) return;

    const nextGrid = grid.map((row) => row.map((cl) => ({ ...cl })));
    nextGrid[r][c].isFlagged = !cell.isFlagged;
    setGrid(nextGrid);
    sound.playClick();
  };

  const handleCellClick = (r: number, c: number) => {
    if (flagMode) {
      toggleFlag(r, c);
    } else {
      revealCell(r, c);
    }
  };

  const checkVictory = (currentGrid: Cell[][]) => {
    let unrevealedSafeCount = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!currentGrid[r][c].isMine && !currentGrid[r][c].isRevealed) {
          unrevealedSafeCount++;
        }
      }
    }

    if (unrevealedSafeCount === 0) {
      // Won!
      setHasWon(true);
      sound.playWin();
      confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });

      // Auto flag remaining mines
      const flaggedGrid = currentGrid.map((row) =>
        row.map((cl) => (cl.isMine ? { ...cl, isFlagged: true } : cl))
      );
      setGrid(flaggedGrid);

      // Record win and best time
      const { stats } = recordGameSession(`minesweeper_${difficulty}`, 100, true, elapsedSec);
      if (stats.bestTime) {
        setBestTime(stats.bestTime);
      }
    }
  };

  // Remaining mines counter
  const flaggedCount = grid.reduce(
    (acc, row) => acc + row.filter((cell) => cell.isFlagged).length,
    0
  );
  const remainingMines = Math.max(0, mines - flaggedCount);

  // Number colors
  const getNumberColor = (num: number) => {
    switch (num) {
      case 1:
        return 'text-sky-400';
      case 2:
        return 'text-emerald-400';
      case 3:
        return 'text-rose-400';
      case 4:
        return 'text-indigo-400';
      case 5:
        return 'text-amber-400';
      case 6:
        return 'text-teal-400';
      case 7:
        return 'text-purple-400';
      case 8:
        return 'text-slate-400';
      default:
        return 'text-transparent';
    }
  };

  return (
    <div className="flex flex-col items-center max-w-xl mx-auto w-full">
      {/* Top Difficulty Selector */}
      <div className="flex items-center justify-between w-full mb-3 gap-2">
        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 p-1 rounded-xl">
          {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
            <button
              key={d}
              onClick={() => setDifficulty(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${
                difficulty === d
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        {bestTime !== undefined && (
          <div className="flex items-center gap-1 text-xs text-amber-400 bg-slate-900/60 border border-slate-800 px-3 py-1.5 rounded-xl font-mono tabular-nums">
            <Trophy className="w-3.5 h-3.5" />
            <span>Best: {bestTime}s</span>
          </div>
        )}
      </div>

      {/* Retro Slate Window Frame */}
      <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-2xl flex flex-col items-center">
        {/* Minesweeper Header Bar */}
        <div className="w-full bg-slate-950 border border-slate-800/80 rounded-xl px-4 py-2.5 flex items-center justify-between mb-4 shadow-inner">
          {/* Mine count */}
          <div className="flex items-center gap-2">
            <Bomb className="w-4 h-4 text-rose-500" />
            <div className="font-mono tabular-nums text-2xl font-bold text-rose-500 tracking-wider">
              {String(remainingMines).padStart(3, '0')}
            </div>
          </div>

          {/* Smiley Reset Button */}
          <button
            onClick={resetGame}
            aria-label="Reset board"
            className="w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 active:bg-slate-600 border border-slate-700 flex items-center justify-center text-xl transition-all shadow-sm active:scale-95"
          >
            {hasWon ? '😎' : isGameOver ? '😵' : isHolding ? '😮' : '🙂'}
          </button>

          {/* Timer */}
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            <div className="font-mono tabular-nums text-2xl font-bold text-amber-400 tracking-wider">
              {String(elapsedSec).padStart(3, '0')}
            </div>
          </div>
        </div>

        {/* Flag Mode Mobile Toggle */}
        <div className="flex items-center justify-center gap-2 mb-3 w-full">
          <button
            onClick={() => setFlagMode(!flagMode)}
            className={`flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
              flagMode
                ? 'bg-rose-500/20 border-rose-500 text-rose-400 shadow-xs'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Flag className={`w-3.5 h-3.5 ${flagMode ? 'fill-rose-500 text-rose-500' : ''}`} />
            <span>{flagMode ? 'Flag Mode: ON' : 'Flag Mode: OFF'}</span>
          </button>
        </div>

        {/* Mine Grid Container */}
        <div
          className="inline-block p-2 bg-slate-950 border border-slate-800 rounded-xl overflow-auto max-w-full select-none"
          onMouseDown={() => !isGameOver && !hasWon && setIsHolding(true)}
          onMouseUp={() => setIsHolding(false)}
        >
          <div
            className="grid gap-1"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            }}
          >
            {grid.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  onClick={() => handleCellClick(r, c)}
                  onContextMenu={(e) => toggleFlag(r, c, e)}
                  aria-label={`Cell ${r}, ${c}`}
                  className={`w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center font-bold text-sm sm:text-base rounded-md transition-colors ${
                    cell.isRevealed
                      ? cell.isMine
                        ? 'bg-rose-950 border border-rose-700 text-rose-400'
                        : 'bg-slate-900/90 border border-slate-800/80 shadow-inner'
                      : 'bg-slate-800 hover:bg-slate-700 border border-slate-700/80 shadow-xs active:bg-slate-750'
                  }`}
                >
                  {cell.isRevealed ? (
                    cell.isMine ? (
                      <Bomb className="w-4 h-4 fill-rose-500 text-rose-400 animate-pulse" />
                    ) : cell.neighborMines > 0 ? (
                      <span className={`${getNumberColor(cell.neighborMines)} font-mono`}>
                        {cell.neighborMines}
                      </span>
                    ) : null
                  ) : cell.isFlagged ? (
                    <Flag className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
                  ) : null}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Status result banner */}
        {(hasWon || isGameOver) && (
          <div className="mt-4 flex items-center gap-3">
            <span className={`text-sm font-semibold ${hasWon ? 'text-emerald-400' : 'text-rose-400'}`}>
              {hasWon ? `🎉 You cleared the minefield in ${elapsedSec}s!` : '💥 A mine detonated!'}
            </span>
            <button
              onClick={resetGame}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium border border-slate-700"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Control Instruction Note */}
      <div className="flex items-center gap-3 text-xs text-slate-500 mt-4 text-center">
        <span>Desktop: Left-click reveal · Right-click flag</span>
        <span>·</span>
        <span>Touch: Tap toggle above to flag</span>
      </div>
    </div>
  );
}
