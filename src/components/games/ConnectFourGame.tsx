import React, { useState } from 'react';
import { RotateCcw, Trophy, Users, User, CheckCircle2 } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

const COLS = 7;
const ROWS = 6;

type CellValue = null | 'yellow' | 'red';

export default function ConnectFourGame() {
  const [board, setBoard] = useState<CellValue[][]>(() =>
    Array(ROWS).fill(null).map(() => Array(COLS).fill(null))
  );
  const [currentPlayer, setCurrentPlayer] = useState<'yellow' | 'red'>('yellow'); // yellow = human P1, red = AI or P2
  const [isTwoPlayer, setIsTwoPlayer] = useState<boolean>(false);
  const [winner, setWinner] = useState<CellValue | 'draw' | null>(null);
  const [winningCells, setWinningCells] = useState<{ r: number; c: number }[]>([]);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);

  const resetBoard = () => {
    setBoard(Array(ROWS).fill(null).map(() => Array(COLS).fill(null)));
    setCurrentPlayer('yellow');
    setWinner(null);
    setWinningCells([]);
    sound.playClick();
  };

  const checkWin = (grid: CellValue[][], row: number, col: number, player: 'yellow' | 'red') => {
    const directions = [
      { dr: 0, dc: 1 },  // Horizontal
      { dr: 1, dc: 0 },  // Vertical
      { dr: 1, dc: 1 },  // Diagonal down-right
      { dr: 1, dc: -1 }, // Diagonal down-left
    ];

    for (const { dr, dc } of directions) {
      const line = [{ r: row, c: col }];

      // Check positive direction
      let r = row + dr;
      let c = col + dc;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] === player) {
        line.push({ r, c });
        r += dr;
        c += dc;
      }

      // Check negative direction
      r = row - dr;
      c = col - dc;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && grid[r][c] === player) {
        line.push({ r, c });
        r -= dr;
        c -= dc;
      }

      if (line.length >= 4) {
        return line;
      }
    }
    return null;
  };

  const dropDisc = (col: number) => {
    if (winner) return;

    // Find lowest open row in this column
    let targetRow = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r][col] === null) {
        targetRow = r;
        break;
      }
    }

    if (targetRow === -1) return; // Column is full

    const newBoard = board.map((row) => [...row]);
    newBoard[targetRow][col] = currentPlayer;
    sound.playEat();

    const winLine = checkWin(newBoard, targetRow, col, currentPlayer);
    if (winLine) {
      setBoard(newBoard);
      setWinner(currentPlayer);
      setWinningCells(winLine);
      sound.playSecretUnlock();
      updateGameStats('connect_four', 100, currentPlayer === 'yellow');
      return;
    }

    // Check draw
    const isDraw = newBoard.every((row) => row.every((cell) => cell !== null));
    if (isDraw) {
      setBoard(newBoard);
      setWinner('draw');
      return;
    }

    setBoard(newBoard);

    if (!isTwoPlayer && currentPlayer === 'yellow') {
      // Trigger AI move
      setCurrentPlayer('red');
      setTimeout(() => {
        makeAiMove(newBoard);
      }, 350);
    } else {
      setCurrentPlayer(currentPlayer === 'yellow' ? 'red' : 'yellow');
    }
  };

  const makeAiMove = (currentBoard: CellValue[][]) => {
    // 1. Check if AI can win on next move
    for (let c = 0; c < COLS; c++) {
      let r = -1;
      for (let row = ROWS - 1; row >= 0; row--) {
        if (currentBoard[row][c] === null) {
          r = row;
          break;
        }
      }
      if (r !== -1) {
        currentBoard[r][c] = 'red';
        if (checkWin(currentBoard, r, c, 'red')) {
          currentBoard[r][c] = null;
          executeAiDrop(c, currentBoard);
          return;
        }
        currentBoard[r][c] = null;
      }
    }

    // 2. Block human opponent win
    for (let c = 0; c < COLS; c++) {
      let r = -1;
      for (let row = ROWS - 1; row >= 0; row--) {
        if (currentBoard[row][c] === null) {
          r = row;
          break;
        }
      }
      if (r !== -1) {
        currentBoard[r][c] = 'yellow';
        if (checkWin(currentBoard, r, c, 'yellow')) {
          currentBoard[r][c] = null;
          executeAiDrop(c, currentBoard);
          return;
        }
        currentBoard[r][c] = null;
      }
    }

    // 3. Prefer center column (3, then 2 or 4)
    const preferences = [3, 2, 4, 1, 5, 0, 6];
    for (const c of preferences) {
      if (currentBoard[0][c] === null) {
        executeAiDrop(c, currentBoard);
        return;
      }
    }
  };

  const executeAiDrop = (col: number, currentBoard: CellValue[][]) => {
    let targetRow = -1;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (currentBoard[r][col] === null) {
        targetRow = r;
        break;
      }
    }
    if (targetRow === -1) return;

    const updated = currentBoard.map((row) => [...row]);
    updated[targetRow][col] = 'red';
    sound.playEat();

    const winLine = checkWin(updated, targetRow, col, 'red');
    if (winLine) {
      setBoard(updated);
      setWinner('red');
      setWinningCells(winLine);
      sound.playCrash();
    } else {
      setBoard(updated);
      setCurrentPlayer('yellow');
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 max-w-lg mx-auto animate-fade-in select-none">
      {/* Mode Select Header */}
      <div className="flex items-center justify-between w-full">
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setIsTwoPlayer(false);
              resetBoard();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              !isTwoPlayer ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <User className="w-3.5 h-3.5" /> 1-Player vs Bot
          </button>
          <button
            onClick={() => {
              setIsTwoPlayer(true);
              resetBoard();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
              isTwoPlayer ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> 2-Player Local
          </button>
        </div>

        <button
          onClick={resetBoard}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          title="Restart Game"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Turn indicator */}
      <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 rounded-xl border border-slate-800 text-xs font-bold">
        {winner ? (
          <span className="text-amber-400 font-mono">
            {winner === 'draw'
              ? "It's a Draw!"
              : `${winner === 'yellow' ? 'Yellow (P1)' : 'Red (AI/P2)'} Won!`}
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <div
              className={`w-3.5 h-3.5 rounded-full ${
                currentPlayer === 'yellow' ? 'bg-amber-400' : 'bg-rose-500'
              }`}
            />
            <span className="text-slate-300 font-mono">
              Turn: {currentPlayer === 'yellow' ? 'Yellow' : 'Red'}
            </span>
          </div>
        )}
      </div>

      {/* 7x6 Connect Four Blue Grid */}
      <div className="bg-blue-700 p-4 rounded-3xl border-4 border-blue-900 shadow-2xl relative">
        <div className="grid grid-cols-7 gap-3">
          {Array(COLS)
            .fill(null)
            .map((_, colIndex) => (
              <div
                key={colIndex}
                onClick={() => dropDisc(colIndex)}
                onMouseEnter={() => setHoveredCol(colIndex)}
                onMouseLeave={() => setHoveredCol(null)}
                className="flex flex-col gap-3 cursor-pointer group"
              >
                {Array(ROWS)
                  .fill(null)
                  .map((_, rowIndex) => {
                    const cell = board[rowIndex][colIndex];
                    const isWinning = winningCells.some(
                      (pt) => pt.r === rowIndex && pt.c === colIndex
                    );

                    return (
                      <div
                        key={rowIndex}
                        className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full flex items-center justify-center transition-all ${
                          cell === 'yellow'
                            ? 'bg-gradient-to-tr from-amber-500 to-yellow-300 shadow-md shadow-amber-950/60'
                            : cell === 'red'
                            ? 'bg-gradient-to-tr from-rose-600 to-red-400 shadow-md shadow-rose-950/60'
                            : 'bg-slate-950/90 shadow-inner group-hover:bg-slate-900'
                        } ${isWinning ? 'ring-4 ring-white animate-pulse' : ''}`}
                      >
                        {isWinning && <CheckCircle2 className="w-5 h-5 text-white" />}
                      </div>
                    );
                  })}
              </div>
            ))}
        </div>
      </div>

      <div className="text-xs text-slate-400 font-mono">
        Click any column to drop your chip · Connect 4 in any direction
      </div>
    </div>
  );
}
