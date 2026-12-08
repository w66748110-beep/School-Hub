import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, Clock, Zap } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

interface Mole {
  id: number;
  isUp: boolean;
  isGolden: boolean;
  hit: boolean;
}

export default function WhackAMoleGame() {
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(30);
  const [combo, setCombo] = useState<number>(0);
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('whack_mole_high') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [gameState, setGameState] = useState<'idle' | 'playing' | 'gameover'>('idle');

  const [moles, setMoles] = useState<Mole[]>(() =>
    Array(9)
      .fill(null)
      .map((_, i) => ({ id: i, isUp: false, isGolden: false, hit: false }))
  );

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const moleTimerRef = useRef<NodeJS.Timeout | null>(null);

  const startGame = () => {
    setScore(0);
    setTimeLeft(30);
    setCombo(0);
    setMoles(
      Array(9)
        .fill(null)
        .map((_, i) => ({ id: i, isUp: false, isGolden: false, hit: false }))
    );
    setGameState('playing');
    sound.playClick();
  };

  // Game countdown timer
  useEffect(() => {
    if (gameState !== 'playing') return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          endGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [gameState]);

  // Mole pop logic
  useEffect(() => {
    if (gameState !== 'playing') return;

    const intervalSpeed = Math.max(450, 850 - (30 - timeLeft) * 12);
    moleTimerRef.current = setInterval(() => {
      const randomMoleIndex = Math.floor(Math.random() * 9);
      const isGolden = Math.random() < 0.15; // 15% chance golden mole

      setMoles((prev) =>
        prev.map((m, idx) =>
          idx === randomMoleIndex ? { ...m, isUp: true, isGolden, hit: false } : m
        )
      );

      // Mole stays up for a moment
      setTimeout(() => {
        setMoles((prev) =>
          prev.map((m, idx) =>
            idx === randomMoleIndex ? { ...m, isUp: false, hit: false } : m
          )
        );
      }, Math.max(400, 750 - (30 - timeLeft) * 10));
    }, intervalSpeed);

    return () => {
      if (moleTimerRef.current) clearInterval(moleTimerRef.current);
    };
  }, [gameState, timeLeft]);

  const whack = (id: number) => {
    if (gameState !== 'playing') return;

    setMoles((prev) =>
      prev.map((m) => {
        if (m.id === id && m.isUp && !m.hit) {
          const points = m.isGolden ? 300 : 100;
          const comboBonus = combo * 10;
          const totalEarned = points + comboBonus;

          setScore((s) => {
            const next = s + totalEarned;
            if (next > highScore) {
              setHighScore(next);
              try {
                localStorage.setItem('whack_mole_high', next.toString());
              } catch {}
            }
            return next;
          });

          setCombo((c) => c + 1);

          if (m.isGolden) {
            sound.playSecretUnlock();
          } else {
            sound.playHit();
          }

          return { ...m, hit: true };
        }
        return m;
      })
    );
  };

  const endGame = () => {
    setGameState('gameover');
    sound.playCrash();
    updateGameStats('whack_a_mole', score, false);
  };

  return (
    <div className="flex flex-col items-center gap-4 max-w-md mx-auto animate-fade-in select-none">
      {/* Top HUD */}
      <div className="grid grid-cols-3 gap-3 w-full text-center">
        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl">
          <div className="text-[10px] text-slate-400 font-mono uppercase">Score</div>
          <div className="text-xl font-black text-amber-400 font-mono">{score}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl">
          <div className="text-[10px] text-slate-400 font-mono uppercase">Time Left</div>
          <div className="text-xl font-black text-white font-mono flex items-center justify-center gap-1">
            <Clock className="w-4 h-4 text-rose-400" /> {timeLeft}s
          </div>
        </div>
        <div className="bg-slate-900 border border-slate-800 p-2.5 rounded-xl">
          <div className="text-[10px] text-slate-400 font-mono uppercase">Combo</div>
          <div className="text-xl font-black text-emerald-400 font-mono flex items-center justify-center gap-1">
            <Zap className="w-4 h-4" /> x{combo}
          </div>
        </div>
      </div>

      {/* 3x3 Dirt Mound Grid */}
      <div className="relative bg-amber-950/80 border-4 border-amber-900 p-6 rounded-3xl shadow-2xl w-full">
        <div className="grid grid-cols-3 gap-4">
          {moles.map((mole) => (
            <div
              key={mole.id}
              onClick={() => whack(mole.id)}
              className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-amber-900/90 border-4 border-amber-800 shadow-inner flex items-center justify-center cursor-pointer overflow-hidden group active:scale-95 transition-transform"
            >
              {/* Burrow hole shadow */}
              <div className="absolute inset-2 rounded-full bg-slate-950/80 shadow-inner" />

              {/* Popping Mole */}
              <div
                className={`relative z-10 transition-transform duration-100 flex flex-col items-center select-none ${
                  mole.isUp
                    ? 'translate-y-0 scale-100'
                    : 'translate-y-28 scale-75 opacity-0'
                }`}
              >
                <div
                  className={`w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg border-2 ${
                    mole.isGolden
                      ? 'bg-yellow-400 border-yellow-200 animate-pulse'
                      : 'bg-amber-700 border-amber-600'
                  }`}
                >
                  {mole.hit ? '💥' : mole.isGolden ? '👑' : '🐹'}
                </div>
              </div>
            </div>
          ))}
        </div>

        {gameState === 'idle' && (
          <div
            onClick={startGame}
            className="absolute inset-0 bg-slate-950/75 backdrop-blur-xs flex flex-col items-center justify-center cursor-pointer p-6 text-center select-none rounded-2xl"
          >
            <div className="text-4xl mb-2 animate-bounce">🔨</div>
            <h2 className="text-2xl font-black text-white font-mono uppercase mb-2">
              Whack-A-Mole
            </h2>
            <p className="text-xs text-amber-300 font-mono mb-4">
              Click popping moles before they burrow · Golden moles = 3x pts!
            </p>
            <button className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 shadow-lg">
              Start Whacking (30s)
            </button>
          </div>
        )}

        {gameState === 'gameover' && (
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center select-none animate-fade-in rounded-2xl">
            <div className="bg-slate-900 border border-slate-700 p-6 rounded-2xl shadow-2xl max-w-xs w-full">
              <div className="text-xs font-mono font-bold text-amber-400 uppercase tracking-widest mb-1">
                Time Expired
              </div>
              <div className="text-2xl font-black text-white font-mono mb-1">
                Score: {score}
              </div>
              <div className="text-xs text-slate-400 font-mono mb-4">
                Record: {highScore}
              </div>

              <button
                onClick={startGame}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs font-mono transition-transform active:scale-95 flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again (R)</span>
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between w-full text-xs text-slate-400 px-2 font-mono">
        <div>Click / Tap moles as fast as possible</div>
        <div className="flex items-center gap-1 text-amber-400">
          <Trophy className="w-3.5 h-3.5" /> High: {highScore}
        </div>
      </div>
    </div>
  );
}
