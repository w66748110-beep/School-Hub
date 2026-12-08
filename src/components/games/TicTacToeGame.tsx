import React, { useState, useEffect, useCallback } from 'react';
import { RotateCcw, Bot, User, Users, Trophy } from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

type Player = 'X' | 'O';
type CellValue = Player | null;
type GameMode = 'ai_smart' | 'ai_easy' | 'local_2p';

const WINNING_COMBOS = [
  [0, 1, 2], // rows
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6], // cols
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8], // diags
  [2, 4, 6],
];

export default function TicTacToeGame() {
  const [board, setBoard] = useState<CellValue[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<Player>('X');
  const [userPlayer, setUserPlayer] = useState<Player>('X');
  const [mode, setMode] = useState<GameMode>('ai_smart');
  const [winner, setWinner] = useState<Player | 'TIE' | null>(null);
  const [winningLine, setWinningLine] = useState<number[] | null>(null);
  const [scores, setScores] = useState<{ X: number; O: number; ties: number }>({
    X: 0,
    O: 0,
    ties: 0,
  });
  const [isBotThinking, setIsBotThinking] = useState<boolean>(false);

  // Load stats
  useEffect(() => {
    const stats = getGameStat('tictactoe');
    setScores((prev) => ({ ...prev, X: stats.wins }));
  }, []);

  const checkWinner = (squares: CellValue[]): { winner: Player | 'TIE' | null; line: number[] | null } => {
    for (const combo of WINNING_COMBOS) {
      const [a, b, c] = combo;
      if (squares[a] && squares[a] === squares[b] && squares[a] === squares[c]) {
        return { winner: squares[a] as Player, line: combo };
      }
    }
    if (squares.every((sq) => sq !== null)) {
      return { winner: 'TIE', line: null };
    }
    return { winner: null, line: null };
  };

  const resetRound = useCallback(() => {
    setBoard(Array(9).fill(null));
    setWinner(null);
    setWinningLine(null);
    setTurn('X');
    setIsBotThinking(false);
    sound.playClick();
  }, []);

  const minimax = (squares: CellValue[], depth: number, isMaximizing: boolean, aiMark: Player, humanMark: Player): number => {
    const { winner: curWinner } = checkWinner(squares);
    if (curWinner === aiMark) return 10 - depth;
    if (curWinner === humanMark) return depth - 10;
    if (curWinner === 'TIE') return 0;

    if (isMaximizing) {
      let maxScore = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (!squares[i]) {
          squares[i] = aiMark;
          const currentScore = minimax(squares, depth + 1, false, aiMark, humanMark);
          squares[i] = null;
          maxScore = Math.max(maxScore, currentScore);
        }
      }
      return maxScore;
    } else {
      let minScore = Infinity;
      for (let i = 0; i < 9; i++) {
        if (!squares[i]) {
          squares[i] = humanMark;
          const currentScore = minimax(squares, depth + 1, true, aiMark, humanMark);
          squares[i] = null;
          minScore = Math.min(minScore, currentScore);
        }
      }
      return minScore;
    }
  };

  const makeBotMove = useCallback(
    (currentBoard: CellValue[]) => {
      const emptyIndices: number[] = [];
      currentBoard.forEach((cell, idx) => {
        if (cell === null) emptyIndices.push(idx);
      });

      if (emptyIndices.length === 0) return;

      const aiMark: Player = userPlayer === 'X' ? 'O' : 'X';
      const humanMark = userPlayer;

      let chosenIndex: number;

      if (mode === 'ai_easy' && Math.random() < 0.35) {
        // Random move for easy mode
        chosenIndex = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
      } else {
        // Optimal Minimax move
        let bestScore = -Infinity;
        chosenIndex = emptyIndices[0];

        for (const idx of emptyIndices) {
          currentBoard[idx] = aiMark;
          const currentScore = minimax(currentBoard, 0, false, aiMark, humanMark);
          currentBoard[idx] = null;

          if (currentScore > bestScore) {
            bestScore = currentScore;
            chosenIndex = idx;
          }
        }
      }

      const nextBoard = [...currentBoard];
      nextBoard[chosenIndex] = aiMark;
      sound.playMove();

      const result = checkWinner(nextBoard);
      setBoard(nextBoard);
      setIsBotThinking(false);

      if (result.winner) {
        handleEndGame(result.winner, result.line);
      } else {
        setTurn(humanMark);
      }
    },
    [mode, userPlayer]
  );

  const handleEndGame = (resultWinner: Player | 'TIE', line: number[] | null) => {
    setWinner(resultWinner);
    setWinningLine(line);

    if (resultWinner === 'TIE') {
      sound.playGameOver();
      setScores((prev) => ({ ...prev, ties: prev.ties + 1 }));
      recordGameSession('tictactoe', 1, false);
    } else {
      if (mode === 'local_2p' || resultWinner === userPlayer) {
        sound.playWin();
        confetti({ particleCount: 70, spread: 60, origin: { y: 0.6 } });
        recordGameSession('tictactoe', 10, true);
      } else {
        sound.playGameOver();
        recordGameSession('tictactoe', 0, false);
      }

      setScores((prev) => ({
        ...prev,
        [resultWinner]: prev[resultWinner] + 1,
      }));
    }
  };

  const handleCellClick = (index: number) => {
    if (board[index] || winner || isBotThinking) return;

    const nextBoard = [...board];
    nextBoard[index] = turn;
    sound.playClick();

    const result = checkWinner(nextBoard);
    setBoard(nextBoard);

    if (result.winner) {
      handleEndGame(result.winner, result.line);
      return;
    }

    if (mode === 'local_2p') {
      setTurn(turn === 'X' ? 'O' : 'X');
    } else {
      const nextTurn = turn === 'X' ? 'O' : 'X';
      setTurn(nextTurn);
      setIsBotThinking(true);
      setTimeout(() => {
        makeBotMove(nextBoard);
      }, 350);
    }
  };

  // If user changed player marker to O while playing against AI, trigger bot first move
  useEffect(() => {
    if (mode !== 'local_2p' && userPlayer === 'O' && turn === 'X' && board.every((c) => c === null)) {
      setIsBotThinking(true);
      setTimeout(() => {
        makeBotMove(board);
      }, 400);
    }
  }, [userPlayer, mode, board, turn, makeBotMove]);

  return (
    <div className="flex flex-col items-center max-w-md mx-auto w-full">
      {/* Mode Controls Bar */}
      <div className="w-full flex items-center justify-between gap-2 mb-4 bg-slate-900 border border-slate-800 p-1.5 rounded-2xl">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              setMode('ai_smart');
              resetRound();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              mode === 'ai_smart' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Smart AI
          </button>
          <button
            onClick={() => {
              setMode('ai_easy');
              resetRound();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              mode === 'ai_easy' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Casual AI
          </button>
          <button
            onClick={() => {
              setMode('local_2p');
              resetRound();
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
              mode === 'local_2p' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Users className="w-3.5 h-3.5" /> 2-Player
          </button>
        </div>

        <button
          onClick={resetRound}
          aria-label="Reset board"
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
        </button>
      </div>

      {/* Scoreboard */}
      <div className="w-full grid grid-cols-3 gap-3 mb-4 text-center">
        <div
          className={`p-3 rounded-2xl border transition-all ${
            turn === 'X' && !winner
              ? 'bg-slate-900 border-indigo-500/80 shadow-md shadow-indigo-950/40'
              : 'bg-slate-900/60 border-slate-800'
          }`}
        >
          <div className="text-xs text-indigo-400 font-semibold mb-0.5">Player X</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">{scores.X}</div>
        </div>

        <div className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800">
          <div className="text-xs text-slate-400 font-semibold mb-0.5">Ties</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-slate-300">{scores.ties}</div>
        </div>

        <div
          className={`p-3 rounded-2xl border transition-all ${
            turn === 'O' && !winner
              ? 'bg-slate-900 border-rose-500/80 shadow-md shadow-rose-950/40'
              : 'bg-slate-900/60 border-slate-800'
          }`}
        >
          <div className="text-xs text-rose-400 font-semibold mb-0.5">Player O</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-white">{scores.O}</div>
        </div>
      </div>

      {/* Tic-Tac-Toe Grid */}
      <div className="relative w-full max-w-[340px] aspect-square p-3 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl">
        <div className="grid grid-cols-3 grid-rows-3 gap-2.5 h-full w-full">
          {board.map((cell, idx) => {
            const isWinningCell = winningLine?.includes(idx);
            return (
              <button
                key={idx}
                onClick={() => handleCellClick(idx)}
                disabled={cell !== null || winner !== null || isBotThinking}
                aria-label={`Cell ${idx}`}
                className={`flex items-center justify-center rounded-xl text-4xl sm:text-5xl font-extrabold transition-all select-none ${
                  isWinningCell
                    ? cell === 'X'
                      ? 'bg-indigo-600/30 text-indigo-400 border-2 border-indigo-500 shadow-lg shadow-indigo-500/20'
                      : 'bg-rose-600/30 text-rose-400 border-2 border-rose-500 shadow-lg shadow-rose-500/20'
                    : cell === null
                    ? 'bg-slate-900 hover:bg-slate-800/80 border border-slate-800/80 cursor-pointer active:scale-95'
                    : 'bg-slate-900 border border-slate-800/80'
                }`}
              >
                {cell === 'X' && <span className="text-indigo-400">X</span>}
                {cell === 'O' && <span className="text-rose-400">O</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Turn & Status Message */}
      <div className="mt-4 flex items-center justify-center min-h-[32px]">
        {winner ? (
          <div className="flex items-center gap-2">
            <span
              className={`text-sm font-bold ${
                winner === 'TIE'
                  ? 'text-slate-300'
                  : winner === 'X'
                  ? 'text-indigo-400'
                  : 'text-rose-400'
              }`}
            >
              {winner === 'TIE' ? "It's a Draw!" : `Player ${winner} Won!`}
            </span>
            <button
              onClick={resetRound}
              className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors"
            >
              Next Round
            </button>
          </div>
        ) : isBotThinking ? (
          <div className="flex items-center gap-2 text-xs text-indigo-400 font-medium">
            <Bot className="w-4 h-4 animate-bounce" />
            <span>AI is calculating next move...</span>
          </div>
        ) : (
          <div className="text-xs text-slate-400">
            Current Turn:{' '}
            <span
              className={`font-bold ${
                turn === 'X' ? 'text-indigo-400' : 'text-rose-400'
              }`}
            >
              Player {turn}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
