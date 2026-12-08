import React, { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw, Undo2, Trophy, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

type Board = number[][];

export default function Game2048() {
  const [board, setBoard] = useState<Board>(createEmptyBoard());
  const [score, setScore] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(0);
  const [prevBoard, setPrevBoard] = useState<Board | null>(null);
  const [prevScore, setPrevScore] = useState<number>(0);
  const [isGameOver, setIsGameOver] = useState<boolean>(false);
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [keepPlaying, setKeepPlaying] = useState<boolean>(false);
  const [isNewHigh, setIsNewHigh] = useState<boolean>(false);

  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  function createEmptyBoard(): Board {
    return Array.from({ length: 4 }, () => Array(4).fill(0));
  }

  // Load high score
  useEffect(() => {
    const stats = getGameStat('2048');
    setHighScore(stats.highScore);
    initGame();
  }, []);

  const spawnRandomTile = (currentBoard: Board): Board => {
    const emptyCells: { r: number; c: number }[] = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (currentBoard[r][c] === 0) {
          emptyCells.push({ r, c });
        }
      }
    }

    if (emptyCells.length === 0) return currentBoard;

    const randomCell = emptyCells[Math.floor(Math.random() * emptyCells.length)];
    const newBoard = currentBoard.map((row) => [...row]);
    // 90% chance of 2, 10% chance of 4
    newBoard[randomCell.r][randomCell.c] = Math.random() < 0.9 ? 2 : 4;
    return newBoard;
  };

  const initGame = () => {
    let newBoard = createEmptyBoard();
    newBoard = spawnRandomTile(newBoard);
    newBoard = spawnRandomTile(newBoard);
    setBoard(newBoard);
    setScore(0);
    setPrevBoard(null);
    setPrevScore(0);
    setIsGameOver(false);
    setHasWon(false);
    setKeepPlaying(false);
    setIsNewHigh(false);
  };

  const checkGameOver = (b: Board): boolean => {
    // Check if any empty cell exists
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (b[r][c] === 0) return false;
      }
    }
    // Check if any horizontally adjacent cells can merge
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 3; c++) {
        if (b[r][c] === b[r][c + 1]) return false;
      }
    }
    // Check if any vertically adjacent cells can merge
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 4; c++) {
        if (b[r][c] === b[r + 1][c]) return false;
      }
    }
    return true;
  };

  // 2048 Slide Logic
  const slideRowLeft = (row: number[]): { newRow: number[]; pointsGained: number; merged: boolean } => {
    const nonZero = row.filter((val) => val !== 0);
    const newRow: number[] = [];
    let points = 0;
    let merged = false;

    let i = 0;
    while (i < nonZero.length) {
      if (i + 1 < nonZero.length && nonZero[i] === nonZero[i + 1]) {
        const val = nonZero[i] * 2;
        newRow.push(val);
        points += val;
        merged = true;
        i += 2;
      } else {
        newRow.push(nonZero[i]);
        i += 1;
      }
    }

    while (newRow.length < 4) {
      newRow.push(0);
    }

    return { newRow, pointsGained: points, merged };
  };

  const move = useCallback(
    (direction: 'LEFT' | 'RIGHT' | 'UP' | 'DOWN') => {
      if (isGameOver && !keepPlaying) return;

      let changed = false;
      let roundPoints = 0;
      let didMerge = false;
      const originalBoard = board.map((row) => [...row]);
      let workingBoard: Board = createEmptyBoard();

      if (direction === 'LEFT') {
        for (let r = 0; r < 4; r++) {
          const { newRow, pointsGained, merged } = slideRowLeft(board[r]);
          workingBoard[r] = newRow;
          roundPoints += pointsGained;
          if (merged) didMerge = true;
          if (newRow.some((val, idx) => val !== board[r][idx])) changed = true;
        }
      } else if (direction === 'RIGHT') {
        for (let r = 0; r < 4; r++) {
          const reversed = [...board[r]].reverse();
          const { newRow, pointsGained, merged } = slideRowLeft(reversed);
          workingBoard[r] = newRow.reverse();
          roundPoints += pointsGained;
          if (merged) didMerge = true;
          if (workingBoard[r].some((val, idx) => val !== board[r][idx])) changed = true;
        }
      } else if (direction === 'UP') {
        for (let c = 0; c < 4; c++) {
          const col = [board[0][c], board[1][c], board[2][c], board[3][c]];
          const { newRow, pointsGained, merged } = slideRowLeft(col);
          roundPoints += pointsGained;
          if (merged) didMerge = true;
          for (let r = 0; r < 4; r++) {
            workingBoard[r][c] = newRow[r];
            if (newRow[r] !== board[r][c]) changed = true;
          }
        }
      } else if (direction === 'DOWN') {
        for (let c = 0; c < 4; c++) {
          const col = [board[3][c], board[2][c], board[1][c], board[0][c]];
          const { newRow, pointsGained, merged } = slideRowLeft(col);
          roundPoints += pointsGained;
          if (merged) didMerge = true;
          const normalCol = newRow.reverse();
          for (let r = 0; r < 4; r++) {
            workingBoard[r][c] = normalCol[r];
            if (normalCol[r] !== board[r][c]) changed = true;
          }
        }
      }

      if (!changed) return;

      // Save previous state for undo
      setPrevBoard(originalBoard);
      setPrevScore(score);

      // Play audio cue
      if (didMerge) {
        sound.playMerge();
      } else {
        sound.playMove();
      }

      // Spawn next tile
      const updatedBoard = spawnRandomTile(workingBoard);
      const nextScore = score + roundPoints;
      setBoard(updatedBoard);
      setScore(nextScore);

      // Check for 2048 win
      if (!hasWon && !keepPlaying) {
        const hit2048 = updatedBoard.some((row) => row.some((val) => val === 2048));
        if (hit2048) {
          setHasWon(true);
          sound.playWin();
          confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
        }
      }

      // Check game over
      if (checkGameOver(updatedBoard)) {
        setIsGameOver(true);
        sound.playGameOver();
        const { isNewHighScore, stats } = recordGameSession('2048', nextScore, nextScore >= 2048);
        setHighScore(stats.highScore);
        if (isNewHighScore) {
          setIsNewHigh(true);
        }
      } else {
        // Update highscore live if beaten
        if (nextScore > highScore) {
          setHighScore(nextScore);
        }
      }
    },
    [board, score, highScore, isGameOver, hasWon, keepPlaying]
  );

  const undoMove = () => {
    if (!prevBoard) return;
    setBoard(prevBoard);
    setScore(prevScore);
    setPrevBoard(null);
    setIsGameOver(false);
    sound.playClick();
  };

  // Keyboard handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === 'u' || e.key === 'U') {
        undoMove();
        return;
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          move('UP');
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          move('DOWN');
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          move('LEFT');
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          move('RIGHT');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move, undoMove]);

  // Touch Swipe handlers
  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    const threshold = 30;
    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > threshold) {
        move(dx > 0 ? 'RIGHT' : 'LEFT');
      }
    } else {
      if (Math.abs(dy) > threshold) {
        move(dy > 0 ? 'DOWN' : 'UP');
      }
    }
  };

  // Get tile visual theme
  const getTileStyles = (val: number) => {
    switch (val) {
      case 2:
        return 'bg-amber-100 text-slate-800 text-2xl font-bold shadow-xs';
      case 4:
        return 'bg-amber-200 text-slate-800 text-2xl font-bold shadow-xs';
      case 8:
        return 'bg-orange-400 text-white text-2xl font-bold shadow-sm';
      case 16:
        return 'bg-orange-500 text-white text-2xl font-bold shadow-sm';
      case 32:
        return 'bg-rose-500 text-white text-2xl font-bold shadow-sm';
      case 64:
        return 'bg-red-600 text-white text-2xl font-bold shadow-sm';
      case 128:
        return 'bg-yellow-400 text-white text-xl font-bold shadow-md shadow-yellow-500/20';
      case 256:
        return 'bg-yellow-500 text-white text-xl font-bold shadow-md shadow-yellow-500/30';
      case 512:
        return 'bg-amber-500 text-white text-xl font-bold shadow-md shadow-amber-500/30';
      case 1024:
        return 'bg-amber-600 text-white text-lg font-bold shadow-lg shadow-amber-600/40';
      case 2048:
        return 'bg-gradient-to-tr from-amber-400 to-yellow-300 text-slate-950 text-lg font-extrabold shadow-xl shadow-yellow-400/50 ring-2 ring-yellow-200';
      default:
        return val > 2048
          ? 'bg-purple-600 text-white text-base font-extrabold shadow-xl'
          : 'bg-slate-800/40 text-transparent';
    }
  };

  return (
    <div className="flex flex-col items-center max-w-md mx-auto w-full">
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
            onClick={undoMove}
            disabled={!prevBoard}
            aria-label="Undo move"
            title="Undo move (U)"
            className={`p-2 rounded-lg border transition-colors ${
              prevBoard
                ? 'bg-slate-800 text-slate-200 hover:text-white border-slate-700'
                : 'bg-slate-900 text-slate-600 border-slate-800 cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-4 h-4" />
          </button>

          <button
            onClick={initGame}
            aria-label="New game"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg font-medium text-sm transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" /> New
          </button>
        </div>
      </div>

      {/* 2048 Board */}
      <div
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className="relative w-full max-w-[360px] aspect-square p-3 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl flex flex-col justify-between select-none touch-none"
      >
        <div className="grid grid-cols-4 grid-rows-4 gap-2.5 h-full w-full">
          {board.map((row, r) =>
            row.map((val, c) => (
              <div
                key={`${r}-${c}`}
                className={`flex items-center justify-center rounded-xl transition-all duration-150 ${getTileStyles(val)}`}
              >
                {val > 0 && <span className="tabular-nums">{val}</span>}
              </div>
            ))
          )}
        </div>

        {/* 2048 Victory Modal Overlay */}
        {hasWon && !keepPlaying && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center rounded-2xl animate-fade-in z-10">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mb-2">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-1">You reached 2048!</h3>
            <p className="text-xs text-slate-400 mb-5">Outstanding tactical sliding.</p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setKeepPlaying(true)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
              >
                Keep Going
              </button>
              <button
                onClick={initGame}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                New Game
              </button>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center rounded-2xl animate-fade-in z-10">
            <div className="text-red-400 text-xs font-semibold tracking-wider uppercase mb-1">No Moves Left</div>
            <h3 className="text-2xl font-bold text-white mb-2">Game Over</h3>
            <div className="text-sm font-mono tabular-nums text-slate-300 mb-5">Final Score: {score}</div>
            {isNewHigh && (
              <div className="text-xs text-amber-400 font-semibold mb-4 flex items-center justify-center gap-1">
                <Trophy className="w-3.5 h-3.5" /> NEW HIGH SCORE!
              </div>
            )}
            <div className="flex items-center gap-3">
              {prevBoard && (
                <button
                  onClick={undoMove}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold border border-slate-700 transition-colors"
                >
                  Undo Move
                </button>
              )}
              <button
                onClick={initGame}
                className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-sm"
              >
                Try Again
              </button>
            </div>
          </div>
        )}
      </div>

      {/* On-Screen Directional Pad for Mobile / Tablet */}
      <div className="mt-5 flex flex-col items-center gap-1.5 md:hidden">
        <button
          onClick={() => move('UP')}
          aria-label="Up"
          className="w-14 h-11 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => move('LEFT')}
            aria-label="Left"
            className="w-14 h-11 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <button
            onClick={() => move('DOWN')}
            aria-label="Down"
            className="w-14 h-11 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center"
          >
            <ArrowDown className="w-5 h-5" />
          </button>
          <button
            onClick={() => move('RIGHT')}
            aria-label="Right"
            className="w-14 h-11 rounded-xl bg-slate-800 active:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Keyboard hints */}
      <div className="hidden md:flex items-center gap-3 text-xs text-slate-500 mt-4">
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">↑ ↓ ← →</kbd> or <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">WASD</kbd> Slide</span>
        <span>·</span>
        <span><kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono text-[10px]">U</kbd> Undo</span>
      </div>
    </div>
  );
}
