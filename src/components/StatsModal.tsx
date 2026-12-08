import React, { useState, useEffect } from 'react';
import { X, Trophy, RotateCcw, Award, CheckCircle2, Lock, Rocket } from 'lucide-react';
import { getStoredStats, resetAllStats, GameStats } from '../utils/storage';
import { GAMES } from '../data/games';
import { sound } from '../utils/audio';

interface StatsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function StatsModal({ isOpen, onClose }: StatsModalProps) {
  const [stats, setStats] = useState<Record<string, GameStats>>({});
  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [isSecretUnlocked, setIsSecretUnlocked] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setStats(getStoredStats());
      setConfirmReset(false);
      try {
        const unlocked =
          localStorage.getItem('scholarhub_unlocked_331') === 'true' ||
          localStorage.getItem('arcade_secret_unlocked') === 'true';
        setIsSecretUnlocked(unlocked);
      } catch {
        setIsSecretUnlocked(false);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleReset = () => {
    resetAllStats();
    setStats({});
    setConfirmReset(false);
    sound.playClick();
  };

  const totalPlayed = Object.values(stats).reduce((acc, curr) => acc + (curr.gamesPlayed || 0), 0);
  const totalWins = Object.values(stats).reduce((acc, curr) => acc + (curr.wins || 0), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl relative">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="text-lg font-bold text-white">Your Arcade Records</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Global Summary */}
        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-center">
            <div className="text-xs text-slate-400 mb-0.5">Total Games Played</div>
            <div className="text-2xl font-bold font-mono text-white tabular-nums">{totalPlayed}</div>
          </div>
          <div className="p-3 bg-slate-950 border border-slate-800/80 rounded-xl text-center">
            <div className="text-xs text-slate-400 mb-0.5">Victories & Clears</div>
            <div className="text-2xl font-bold font-mono text-emerald-400 tabular-nums">{totalWins}</div>
          </div>
        </div>

        {/* Game-by-Game Breakdown */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1 mb-6">
          {[...GAMES]
            .sort((a, b) => {
              const statA = stats[a.id]?.gamesPlayed || 0;
              const statB = stats[b.id]?.gamesPlayed || 0;
              return statB - statA;
            })
            .map((game) => {
              const gameStat = stats[game.id] || { highScore: 0, gamesPlayed: 0, wins: 0 };
              return (
                <div
                  key={game.id}
                  className={`flex items-center justify-between p-3 rounded-xl border ${
                    gameStat.gamesPlayed > 0
                      ? 'bg-slate-900 border-amber-500/30'
                      : 'bg-slate-950/60 border-slate-800/70'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{game.title}</span>
                      <span className="text-[10px] text-slate-400 font-mono">({game.category})</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      Played {gameStat.gamesPlayed} times · {gameStat.wins} wins
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-400">High Score</div>
                    <div className="text-base font-bold font-mono tabular-nums text-amber-400">
                      {gameStat.bestTime !== undefined
                        ? `${gameStat.bestTime}s`
                        : gameStat.highScore}
                    </div>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Reset Actions */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-800">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-400">Clear all records?</span>
              <button
                onClick={handleReset}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-semibold"
              >
                Yes, Reset
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 hover:text-white rounded-lg text-xs"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmReset(true)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-400 transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Statistics
            </button>
          )}

          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
