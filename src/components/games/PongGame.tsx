import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, Users, User } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

export default function PongGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playerScore, setPlayerScore] = useState<number>(0);
  const [aiScore, setAiScore] = useState<number>(0);
  const [isTwoPlayer, setIsTwoPlayer] = useState<boolean>(false);
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');
  const [winner, setWinner] = useState<string | null>(null);

  const CANVAS_WIDTH = 580;
  const CANVAS_HEIGHT = 360;
  const PADDLE_WIDTH = 12;
  const PADDLE_HEIGHT = 70;
  const WINNING_SCORE = 7;

  const leftPaddleY = useRef<number>(145);
  const rightPaddleY = useRef<number>(145);

  const ball = useRef({
    x: 290,
    y: 180,
    vx: 5,
    vy: 3,
    radius: 7,
  });

  const keysRef = useRef<{ w: boolean; s: boolean; up: boolean; down: boolean }>({
    w: false,
    s: false,
    up: false,
    down: false,
  });

  const animIdRef = useRef<number>(0);

  const resetBall = (direction: 1 | -1) => {
    ball.current = {
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      vx: 4.8 * direction,
      vy: (Math.random() * 4 - 2),
      radius: 7,
    };
  };

  const startGame = () => {
    setPlayerScore(0);
    setAiScore(0);
    setWinner(null);
    leftPaddleY.current = CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2;
    rightPaddleY.current = CANVAS_HEIGHT / 2 - PADDLE_HEIGHT / 2;
    resetBall(1);
    setGameState('playing');
    sound.playClick();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyW') keysRef.current.w = true;
      if (e.code === 'KeyS') keysRef.current.s = true;
      if (e.code === 'ArrowUp') {
        e.preventDefault();
        keysRef.current.up = true;
      }
      if (e.code === 'ArrowDown') {
        e.preventDefault();
        keysRef.current.down = true;
      }
      if (e.code === 'Space' && gameState === 'idle') startGame();
      if (e.code === 'KeyR' && gameState === 'gameover') startGame();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'KeyW') keysRef.current.w = false;
      if (e.code === 'KeyS') keysRef.current.s = false;
      if (e.code === 'ArrowUp') keysRef.current.up = false;
      if (e.code === 'ArrowDown') keysRef.current.down = false;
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
      // Background: Retro CRT Black
      ctx.fillStyle = '#020617';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Center dashed net
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(CANVAS_WIDTH / 2, 0);
      ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT);
      ctx.stroke();
      ctx.setLineDash([]);

      if (gameState === 'playing') {
        // Player 1 Paddle control (W/S or Up/Down in 1P mode)
        const paddleSpeed = 6.2;
        if (isTwoPlayer) {
          if (keysRef.current.w) leftPaddleY.current -= paddleSpeed;
          if (keysRef.current.s) leftPaddleY.current += paddleSpeed;
          if (keysRef.current.up) rightPaddleY.current -= paddleSpeed;
          if (keysRef.current.down) rightPaddleY.current += paddleSpeed;
        } else {
          // 1 Player: Player controls left paddle via W/S or Arrow keys
          if (keysRef.current.w || keysRef.current.up) leftPaddleY.current -= paddleSpeed;
          if (keysRef.current.s || keysRef.current.down) leftPaddleY.current += paddleSpeed;

          // AI controls right paddle
          const aiCenter = rightPaddleY.current + PADDLE_HEIGHT / 2;
          const targetY = ball.current.y;
          const aiDiff = targetY - aiCenter;
          const aiSpeed = Math.min(5.2, Math.abs(aiDiff) * 0.12);
          if (aiDiff > 4) rightPaddleY.current += aiSpeed;
          else if (aiDiff < -4) rightPaddleY.current -= aiSpeed;
        }

        // Clamp paddles inside court
        leftPaddleY.current = Math.max(0, Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, leftPaddleY.current));
        rightPaddleY.current = Math.max(0, Math.min(CANVAS_HEIGHT - PADDLE_HEIGHT, rightPaddleY.current));

        // Ball movement
        const b = ball.current;
        b.x += b.vx;
        b.y += b.vy;

        // Top & Bottom boundary bounce
        if (b.y - b.radius <= 0 || b.y + b.radius >= CANVAS_HEIGHT) {
          b.vy = -b.vy;
          sound.playHit();
        }

        // Left Paddle Collision
        if (
          b.x - b.radius <= 24 + PADDLE_WIDTH &&
          b.x - b.radius >= 20 &&
          b.y >= leftPaddleY.current - 4 &&
          b.y <= leftPaddleY.current + PADDLE_HEIGHT + 4
        ) {
          b.vx = Math.abs(b.vx) * 1.05; // slight speedup
          const deltaY = b.y - (leftPaddleY.current + PADDLE_HEIGHT / 2);
          b.vy = deltaY * 0.22;
          sound.playClick();
        }

        // Right Paddle Collision
        if (
          b.x + b.radius >= CANVAS_WIDTH - 24 - PADDLE_WIDTH &&
          b.x + b.radius <= CANVAS_WIDTH - 20 &&
          b.y >= rightPaddleY.current - 4 &&
          b.y <= rightPaddleY.current + PADDLE_HEIGHT + 4
        ) {
          b.vx = -Math.abs(b.vx) * 1.05;
          const deltaY = b.y - (rightPaddleY.current + PADDLE_HEIGHT / 2);
          b.vy = deltaY * 0.22;
          sound.playClick();
        }

        // Left Goal (Player 2 / AI scores)
        if (b.x - b.radius <= 0) {
          sound.playCrash();
          setAiScore((prev) => {
            const next = prev + 1;
            if (next >= WINNING_SCORE) {
              setWinner(isTwoPlayer ? 'Player 2' : 'Computer AI');
              setGameState('gameover');
            } else {
              resetBall(1);
            }
            return next;
          });
        }

        // Right Goal (Player 1 scores)
        if (b.x + b.radius >= CANVAS_WIDTH) {
          sound.playSecretUnlock();
          setPlayerScore((prev) => {
            const next = prev + 1;
            if (next >= WINNING_SCORE) {
              setWinner(isTwoPlayer ? 'Player 1' : 'Player 1 (You)');
              setGameState('gameover');
              updateGameStats('pong', 100, true);
            } else {
              resetBall(-1);
            }
            return next;
          });
        }
      }

      // Draw Paddles
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(24, leftPaddleY.current, PADDLE_WIDTH, PADDLE_HEIGHT);
      ctx.fillRect(CANVAS_WIDTH - 24 - PADDLE_WIDTH, rightPaddleY.current, PADDLE_WIDTH, PADDLE_HEIGHT);

      // Draw Square Ball
      const b = ball.current;
      ctx.fillRect(b.x - b.radius, b.y - b.radius, b.radius * 2, b.radius * 2);

      // Scoreboard numbers
      ctx.font = '900 48px monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#64748b';
      ctx.fillText(playerScore.toString(), CANVAS_WIDTH / 4, 60);
      ctx.fillText(aiScore.toString(), (CANVAS_WIDTH * 3) / 4, 60);

      animIdRef.current = requestAnimationFrame(render);
    };

    animIdRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animIdRef.current);
  }, [gameState, isTwoPlayer]);

  return (
    <div className="flex flex-col items-center gap-4 max-w-xl mx-auto animate-fade-in">
      {/* Mode Select Header */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => {
            setIsTwoPlayer(false);
            if (gameState === 'playing') startGame();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            !isTwoPlayer ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
          }`}
        >
          <User className="w-3.5 h-3.5" /> 1-Player (vs AI)
        </button>
        <button
          onClick={() => {
            setIsTwoPlayer(true);
            if (gameState === 'playing') startGame();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
            isTwoPlayer ? 'bg-violet-600 text-white' : 'bg-slate-800 text-slate-400'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> 2-Player (Local)
        </button>
      </div>

      <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-800 bg-slate-950 w-full select-none">
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="w-full h-auto block"
        />

        {gameState === 'idle' && (
          <div
            onClick={startGame}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer p-6 text-center select-none"
          >
            <div className="text-3xl mb-2">🏓</div>
            <h2 className="text-2xl font-black text-white font-mono uppercase mb-2">
              Pong Retro Stadium
            </h2>
            <p className="text-xs text-slate-300 font-mono mb-4">
              {isTwoPlayer ? 'P1: [W / S] · P2: [Up / Down]' : 'Control: [W / S] or [Up / Down]'}
            </p>
            <button className="px-5 py-2.5 bg-white hover:bg-slate-200 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 shadow-lg">
              Start Match (First to 7)
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in">
            <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl max-w-xs w-full">
              <div className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest mb-1">
                Match Complete
              </div>
              <div className="text-2xl font-black text-white font-mono mb-4">
                {winner} Wins!
              </div>

              <button
                onClick={startGame}
                className="w-full py-2.5 bg-white hover:bg-slate-200 text-slate-950 font-bold rounded-xl text-xs font-mono transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again (R)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="text-xs text-slate-400 font-mono">
        {isTwoPlayer
          ? 'Player 1: [W / S] | Player 2: [Arrow Keys]'
          : 'Player: [W / S] or [Arrow Keys] | First to 7 wins'}
      </div>
    </div>
  );
}
