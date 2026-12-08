import React, { useState, useEffect, useRef } from 'react';
import { RotateCcw, Trophy, Zap, Flag } from 'lucide-react';
import { sound } from '../../utils/audio';
import { updateGameStats } from '../../utils/storage';

const PROMPTS = [
  'The quick brown fox jumps over the lazy dog in the sunny retro arcade.',
  'Speed typing in the school computer lab was the ultimate multiplayer showdown.',
  'Coolmath games and flash player unlocked an entire universe of afternoon fun.',
  'Space invaders marched down the CRT screen while lasers echoed across the arcade.',
  'Mastering keyboard mechanics builds agility, precision, and lightning velocity.',
];

export default function TypingRacerGame() {
  const [promptIndex, setPromptIndex] = useState<number>(0);
  const [inputVal, setInputVal] = useState<string>('');
  const [startTime, setStartTime] = useState<number | null>(null);
  const [wpm, setWpm] = useState<number>(0);
  const [accuracy, setAccuracy] = useState<number>(100);
  const [gameState, setGameState] = useState<'idle' | 'racing' | 'finished'>('idle');
  const [playerProgress, setPlayerProgress] = useState<number>(0);
  const [bot1Progress, setBot1Progress] = useState<number>(0);
  const [bot2Progress, setBot2Progress] = useState<number>(0);
  const [bot3Progress, setBot3Progress] = useState<number>(0);
  const [highWpm, setHighWpm] = useState<number>(() => {
    try {
      return parseInt(localStorage.getItem('typeracer_high_wpm') || '0', 10);
    } catch {
      return 0;
    }
  });

  const targetText = PROMPTS[promptIndex];
  const inputRef = useRef<HTMLInputElement | null>(null);

  const startRace = () => {
    const nextIdx = Math.floor(Math.random() * PROMPTS.length);
    setPromptIndex(nextIdx);
    setInputVal('');
    setStartTime(Date.now());
    setPlayerProgress(0);
    setBot1Progress(0);
    setBot2Progress(0);
    setBot3Progress(0);
    setWpm(0);
    setAccuracy(100);
    setGameState('racing');
    sound.playClick();
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  // Bot racers progress simulation
  useEffect(() => {
    if (gameState !== 'racing') return;

    const interval = setInterval(() => {
      setBot1Progress((p) => Math.min(100, p + (Math.random() * 2.2 + 1.2))); // ~45 WPM bot
      setBot2Progress((p) => Math.min(100, p + (Math.random() * 2.8 + 1.6))); // ~60 WPM bot
      setBot3Progress((p) => Math.min(100, p + (Math.random() * 3.4 + 2.0))); // ~75 WPM bot
    }, 400);

    return () => clearInterval(interval);
  }, [gameState]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (gameState !== 'racing') return;
    const val = e.target.value;
    setInputVal(val);

    // Calculate accuracy & progress
    let matchedChars = 0;
    for (let i = 0; i < val.length; i++) {
      if (val[i] === targetText[i]) matchedChars++;
    }

    const currentAcc = val.length > 0 ? Math.floor((matchedChars / val.length) * 100) : 100;
    setAccuracy(currentAcc);

    const progress = Math.min(100, Math.floor((matchedChars / targetText.length) * 100));
    setPlayerProgress(progress);

    // Live WPM calculation
    if (startTime) {
      const minutesElapsed = (Date.now() - startTime) / 60000;
      if (minutesElapsed > 0) {
        const wordsTyped = matchedChars / 5;
        const currentWpm = Math.floor(wordsTyped / minutesElapsed);
        setWpm(currentWpm);
      }
    }

    // Win condition: completed target text
    if (val === targetText) {
      sound.playSecretUnlock();
      setGameState('finished');
      const finalMinutes = startTime ? (Date.now() - startTime) / 60000 : 1;
      const finalWpm = Math.floor((targetText.length / 5) / finalMinutes);
      setWpm(finalWpm);

      if (finalWpm > highWpm) {
        setHighWpm(finalWpm);
        try {
          localStorage.setItem('typeracer_high_wpm', finalWpm.toString());
        } catch {}
      }

      updateGameStats('typing_racer', finalWpm, true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-6 max-w-2xl mx-auto animate-fade-in select-none w-full">
      {/* Race Track Canvas/Visualizer */}
      <div className="w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-xs font-mono">
          <div className="flex items-center gap-2 text-white font-bold">
            <Flag className="w-4 h-4 text-emerald-400" /> Grand Prix Race Track
          </div>
          <div className="flex items-center gap-3 text-slate-400">
            <span className="text-amber-400 font-bold">WPM: {wpm}</span>
            <span>Acc: {accuracy}%</span>
          </div>
        </div>

        {/* 4 Racecar Lanes */}
        <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800/80">
          {/* Lane 1: Player */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono text-emerald-400 mb-1">
              <span>YOU (Player 1)</span>
              <span>{playerProgress}%</span>
            </div>
            <div className="relative w-full h-7 bg-slate-900 rounded-lg overflow-hidden border border-emerald-500/30">
              <div
                className="absolute top-1 transition-all duration-100 flex items-center text-lg"
                style={{ left: `calc(${playerProgress}% - 24px)` }}
              >
                🏎️
              </div>
              <div
                className="h-full bg-emerald-500/20 border-r-2 border-emerald-400 transition-all duration-100"
                style={{ width: `${playerProgress}%` }}
              />
            </div>
          </div>

          {/* Lane 2: Bot 1 */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
              <span>Turbo Racer (Bot)</span>
              <span>{Math.floor(bot1Progress)}%</span>
            </div>
            <div className="relative w-full h-6 bg-slate-900 rounded-lg overflow-hidden border border-slate-800">
              <div
                className="absolute top-0.5 transition-all duration-200 text-base"
                style={{ left: `calc(${bot1Progress}% - 20px)` }}
              >
                🚗
              </div>
            </div>
          </div>

          {/* Lane 3: Bot 2 */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
              <span>Pixel Speedster (Bot)</span>
              <span>{Math.floor(bot2Progress)}%</span>
            </div>
            <div className="relative w-full h-6 bg-slate-900 rounded-lg overflow-hidden border border-slate-800">
              <div
                className="absolute top-0.5 transition-all duration-200 text-base"
                style={{ left: `calc(${bot2Progress}% - 20px)` }}
              >
                🚙
              </div>
            </div>
          </div>

          {/* Lane 4: Bot 3 */}
          <div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
              <span>Retro Comet (Bot)</span>
              <span>{Math.floor(bot3Progress)}%</span>
            </div>
            <div className="relative w-full h-6 bg-slate-900 rounded-lg overflow-hidden border border-slate-800">
              <div
                className="absolute top-0.5 transition-all duration-200 text-base"
                style={{ left: `calc(${bot3Progress}% - 20px)` }}
              >
                🚕
              </div>
            </div>
          </div>
        </div>

        {/* Text Prompt Display */}
        <div className="p-4 bg-slate-950 rounded-xl border border-slate-800 font-mono text-sm leading-relaxed tracking-wide">
          {targetText.split('').map((char, index) => {
            let color = 'text-slate-400';
            if (index < inputVal.length) {
              color = inputVal[index] === char ? 'text-emerald-400 font-bold bg-emerald-500/10' : 'text-rose-400 bg-rose-500/20 underline';
            }
            return (
              <span key={index} className={color}>
                {char}
              </span>
            );
          })}
        </div>

        {/* Input box */}
        {gameState === 'racing' ? (
          <input
            ref={inputRef}
            type="text"
            value={inputVal}
            onChange={handleInputChange}
            placeholder="Type text here..."
            className="w-full bg-slate-950 border-2 border-emerald-500/50 focus:border-emerald-400 rounded-xl px-4 py-3 text-white font-mono text-sm focus:outline-none shadow-inner"
            autoFocus
          />
        ) : (
          <button
            onClick={startRace}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm font-mono transition-transform active:scale-98 shadow-lg flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            <span>{gameState === 'finished' ? 'Race Again' : 'Start Type Race'}</span>
          </button>
        )}

        {gameState === 'finished' && (
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs font-mono text-emerald-300">
            <div>🏁 Race Finished! Speed: {wpm} Words Per Minute</div>
            <div>Accuracy: {accuracy}%</div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between w-full text-xs text-slate-400 px-2 font-mono">
        <div>School computer lab typing speed classic</div>
        <div className="flex items-center gap-1 text-amber-400">
          <Trophy className="w-3.5 h-3.5" /> High WPM: {highWpm}
        </div>
      </div>
    </div>
  );
}
