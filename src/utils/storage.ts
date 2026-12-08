/**
 * Local storage persistence helper for arcade games stats and high scores
 */

export interface GameStats {
  highScore: number;
  gamesPlayed: number;
  wins: number;
  bestTime?: number; // In seconds, e.g. for minesweeper
}

export type GameId = 'snake' | '2048' | 'minesweeper' | 'tictactoe' | 'breakout' | 'memory';

const STORAGE_KEY = 'retro_arcade_stats_v1';

export function getStoredStats(): Record<string, GameStats> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export function getGameStat(gameId: string): GameStats {
  const all = getStoredStats();
  return all[gameId] || { highScore: 0, gamesPlayed: 0, wins: 0 };
}

export function recordGameSession(
  gameId: string,
  score: number,
  isWin: boolean,
  timeTakenSec?: number
): { isNewHighScore: boolean; stats: GameStats } {
  const all = getStoredStats();
  const current = all[gameId] || { highScore: 0, gamesPlayed: 0, wins: 0 };

  const isNewHighScore = score > current.highScore;
  const newHighScore = Math.max(score, current.highScore);
  const newWins = current.wins + (isWin ? 1 : 0);
  const newPlayed = current.gamesPlayed + 1;

  let newBestTime = current.bestTime;
  if (isWin && timeTakenSec !== undefined) {
    if (newBestTime === undefined || timeTakenSec < newBestTime) {
      newBestTime = timeTakenSec;
    }
  }

  const updated: GameStats = {
    highScore: newHighScore,
    gamesPlayed: newPlayed,
    wins: newWins,
    bestTime: newBestTime,
  };

  all[gameId] = updated;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    // quota exceeded fallback
  }

  return { isNewHighScore, stats: updated };
}

export function resetAllStats() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {}
}

export const updateGameStats = recordGameSession;
