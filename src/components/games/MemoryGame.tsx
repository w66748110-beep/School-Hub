import React, { useState, useEffect, useCallback } from 'react';
import {
  RotateCcw,
  Trophy,
  Clock,
  Sparkles,
  Star,
  Gamepad2,
  Ghost,
  Rocket,
  Flame,
  Gem,
  Crown,
  Heart,
  Zap,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { sound } from '../../utils/audio';
import { getGameStat, recordGameSession } from '../../utils/storage';

interface CardItem {
  id: number;
  iconName: string;
  isFlipped: boolean;
  isMatched: boolean;
}

const CARD_ICONS = [
  { name: 'gamepad', icon: Gamepad2, color: 'text-indigo-400' },
  { name: 'ghost', icon: Ghost, color: 'text-rose-400' },
  { name: 'rocket', icon: Rocket, color: 'text-amber-400' },
  { name: 'flame', icon: Flame, color: 'text-orange-400' },
  { name: 'gem', icon: Gem, color: 'text-cyan-400' },
  { name: 'crown', icon: Crown, color: 'text-yellow-400' },
  { name: 'heart', icon: Heart, color: 'text-red-400' },
  { name: 'zap', icon: Zap, color: 'text-emerald-400' },
];

export default function MemoryGame() {
  const [cards, setCards] = useState<CardItem[]>([]);
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState<number>(0);
  const [matches, setMatches] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isStarted, setIsStarted] = useState<boolean>(false);
  const [hasWon, setHasWon] = useState<boolean>(false);
  const [bestMoves, setBestMoves] = useState<number | undefined>(undefined);

  // Load stats
  useEffect(() => {
    const stats = getGameStat('memory');
    if (stats.highScore > 0) {
      setBestMoves(stats.highScore);
    }
    initGame();
  }, []);

  const initGame = useCallback(() => {
    // Generate pairs
    const pairs: CardItem[] = [];
    CARD_ICONS.forEach((item, idx) => {
      pairs.push({
        id: idx * 2,
        iconName: item.name,
        isFlipped: false,
        isMatched: false,
      });
      pairs.push({
        id: idx * 2 + 1,
        iconName: item.name,
        isFlipped: false,
        isMatched: false,
      });
    });

    // Shuffle deck
    for (let i = pairs.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
    }

    setCards(pairs);
    setFlippedIndices([]);
    setMoves(0);
    setMatches(0);
    setElapsedSec(0);
    setIsLocked(false);
    setIsStarted(false);
    setHasWon(false);
    sound.playClick();
  }, []);

  // Timer loop
  useEffect(() => {
    if (!isStarted || hasWon) return;

    const timer = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [isStarted, hasWon]);

  const handleCardClick = (index: number) => {
    if (isLocked || cards[index].isFlipped || cards[index].isMatched) return;

    if (!isStarted) setIsStarted(true);

    sound.playMove();

    // Flip card
    const nextCards = [...cards];
    nextCards[index].isFlipped = true;
    setCards(nextCards);

    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      setIsLocked(true);
      setMoves((m) => m + 1);

      const [firstIdx, secondIdx] = nextFlipped;
      const firstCard = nextCards[firstIdx];
      const secondCard = nextCards[secondIdx];

      if (firstCard.iconName === secondCard.iconName) {
        // Match!
        setTimeout(() => {
          sound.playMatch();
          const matchedCards = nextCards.map((c, i) =>
            i === firstIdx || i === secondIdx ? { ...c, isMatched: true } : c
          );
          setCards(matchedCards);
          setFlippedIndices([]);
          setIsLocked(false);

          const newMatchCount = matches + 1;
          setMatches(newMatchCount);

          if (newMatchCount === CARD_ICONS.length) {
            // Victory!
            setHasWon(true);
            sound.playWin();
            confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } });

            const finalMoves = moves + 1;
            const { stats } = recordGameSession('memory', finalMoves, true, elapsedSec);
            setBestMoves(stats.highScore);
          }
        }, 300);
      } else {
        // Mismatch
        setTimeout(() => {
          sound.playLoseLife();
          const resetCards = nextCards.map((c, i) =>
            i === firstIdx || i === secondIdx ? { ...c, isFlipped: false } : c
          );
          setCards(resetCards);
          setFlippedIndices([]);
          setIsLocked(false);
        }, 800);
      }
    }
  };

  const getStarRating = (mCount: number): number => {
    if (mCount <= 12) return 3;
    if (mCount <= 18) return 2;
    return 1;
  };

  return (
    <div className="flex flex-col items-center max-w-md mx-auto w-full">
      {/* Top HUD */}
      <div className="w-full flex items-center justify-between bg-slate-900 border border-slate-800 rounded-xl px-5 py-3 mb-4 shadow-sm">
        <div className="flex items-center gap-6">
          <div>
            <div className="text-xs text-slate-400 font-medium">MOVES</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-white">{moves}</div>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-purple-400" />
            <div>
              <div className="text-xs text-slate-400 font-medium">TIME</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-purple-400">
                {elapsedSec}s
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {bestMoves !== undefined && (
            <div className="hidden sm:flex items-center gap-1 text-xs text-amber-400 font-mono tabular-nums bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800">
              <Trophy className="w-3.5 h-3.5" /> Best: {bestMoves}
            </div>
          )}

          <button
            onClick={initGame}
            aria-label="Restart memory game"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg font-medium text-sm transition-colors shadow-sm"
          >
            <RotateCcw className="w-4 h-4" /> Reset
          </button>
        </div>
      </div>

      {/* Cards 4x4 Grid */}
      <div className="relative w-full max-w-[360px] aspect-square p-3 bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl">
        <div className="grid grid-cols-4 grid-rows-4 gap-2.5 h-full w-full">
          {cards.map((card, idx) => {
            const iconConfig = CARD_ICONS.find((item) => item.name === card.iconName);
            const IconComponent = iconConfig?.icon || Sparkles;

            return (
              <button
                key={card.id}
                onClick={() => handleCardClick(idx)}
                disabled={card.isFlipped || card.isMatched || isLocked}
                aria-label={`Card ${idx}`}
                className={`relative rounded-xl flex items-center justify-center transition-all duration-300 transform perspective-500 select-none ${
                  card.isMatched
                    ? 'bg-purple-950/40 border border-purple-500/40 text-purple-300 opacity-90 scale-95'
                    : card.isFlipped
                    ? 'bg-slate-900 border border-purple-500/60 shadow-lg shadow-purple-950/30'
                    : 'bg-slate-800 hover:bg-slate-750 active:bg-slate-700 border border-slate-700 shadow-sm cursor-pointer'
                }`}
              >
                {card.isFlipped || card.isMatched ? (
                  <div className="flex items-center justify-center animate-scale-in">
                    <IconComponent
                      className={`w-7 h-7 sm:w-8 sm:h-8 ${iconConfig?.color || 'text-white'}`}
                    />
                  </div>
                ) : (
                  <div className="w-4 h-4 rounded-full bg-slate-700/60 flex items-center justify-center text-slate-500 text-xs font-mono font-bold">
                    ?
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Victory Modal */}
        {hasWon && (
          <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center rounded-2xl animate-fade-in z-10">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-2">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-1">Deck Cleared!</h3>
            <p className="text-xs text-slate-400 mb-3">
              Matched 8 pairs in <span className="font-mono text-purple-400">{moves} moves</span> and{' '}
              <span className="font-mono text-purple-400">{elapsedSec}s</span>.
            </p>

            {/* Stars */}
            <div className="flex items-center gap-1.5 mb-5">
              {[1, 2, 3].map((star) => (
                <Star
                  key={star}
                  className={`w-6 h-6 ${
                    star <= getStarRating(moves)
                      ? 'text-amber-400 fill-amber-400'
                      : 'text-slate-800 fill-slate-800'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={initGame}
              className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-semibold text-sm transition-all shadow-lg shadow-purple-900/30"
            >
              Play Again
            </button>
          </div>
        )}
      </div>

      {/* Pairs found status */}
      <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
        <span>Matched:</span>
        <span className="font-mono text-white font-semibold tabular-nums">{matches} / 8 pairs</span>
      </div>
    </div>
  );
}
