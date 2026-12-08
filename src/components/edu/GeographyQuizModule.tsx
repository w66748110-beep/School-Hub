import React, { useState } from 'react';
import { Globe, Trophy, RotateCcw, CheckCircle2, XCircle, ArrowRight, BookOpen } from 'lucide-react';
import { sound } from '../../utils/audio';

interface GeoQuestion {
  question: string;
  options: string[];
  correct: string;
  category: string;
  fact: string;
}

const GEO_QUESTIONS: GeoQuestion[] = [
  {
    question: 'What is the capital city of Australia?',
    options: ['Sydney', 'Melbourne', 'Canberra', 'Brisbane'],
    correct: 'Canberra',
    category: 'World Capitals',
    fact: 'Canberra was chosen as a compromise between Sydney and Melbourne in 1908.',
  },
  {
    question: 'Which is the longest river in the world by length?',
    options: ['Amazon River', 'Nile River', 'Yangtze River', 'Mississippi River'],
    correct: 'Nile River',
    category: 'Physical Geography',
    fact: 'The Nile stretches approximately 6,650 km (4,132 miles) through northeast Africa.',
  },
  {
    question: 'Mount Kilimanjaro is the highest peak in Africa, located in which country?',
    options: ['Kenya', 'Tanzania', 'Ethiopia', 'Uganda'],
    correct: 'Tanzania',
    category: 'Landforms',
    fact: 'Kilimanjaro is a dormant volcano with its highest summit at 5,895 meters above sea level.',
  },
  {
    question: 'Which ocean lies between Africa, Asia, and Australia?',
    options: ['Atlantic Ocean', 'Indian Ocean', 'Pacific Ocean', 'Arctic Ocean'],
    correct: 'Indian Ocean',
    category: 'Oceans & Seas',
    fact: 'The Indian Ocean covers approximately 20% of the water on Earth’s surface.',
  },
  {
    question: 'What is the largest country by land area in South America?',
    options: ['Argentina', 'Colombia', 'Peru', 'Brazil'],
    correct: 'Brazil',
    category: 'Political Geography',
    fact: 'Brazil spans over 8.5 million square kilometers and covers roughly half of South America.',
  },
  {
    question: 'The Strait of Gibraltar connects the Atlantic Ocean to which body of water?',
    options: ['Red Sea', 'Mediterranean Sea', 'Black Sea', 'Baltic Sea'],
    correct: 'Mediterranean Sea',
    category: 'Waterways',
    fact: 'The strait is approximately 13 km wide at its narrowest point between Spain and Morocco.',
  },
  {
    question: 'Which desert is the largest hot desert on Earth?',
    options: ['Gobi Desert', 'Kalahari Desert', 'Sahara Desert', 'Arabian Desert'],
    correct: 'Sahara Desert',
    category: 'Biomes',
    fact: 'The Sahara covers over 9.2 million square kilometers across Northern Africa.',
  },
  {
    question: 'Which European capital city is built across 14 islands?',
    options: ['Stockholm', 'Copenhagen', 'Amsterdam', 'Helsinki'],
    correct: 'Stockholm',
    category: 'World Capitals',
    fact: 'Stockholm, Sweden is interconnected by over 50 bridges across Lake Mälaren and the Baltic Sea.',
  },
];

export default function GeographyQuizModule() {
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState<number>(0);
  const [showFact, setShowFact] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  const currentQ = GEO_QUESTIONS[currentIndex];

  const handleSelect = (option: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(option);
    setShowFact(true);

    if (option === currentQ.correct) {
      setScore((s) => s + 1);
      sound.playSecretUnlock();
    } else {
      sound.playHit();
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < GEO_QUESTIONS.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setShowFact(false);
      sound.playClick();
    } else {
      setIsFinished(true);
      sound.playWin();
    }
  };

  const handleReset = () => {
    setCurrentIndex(0);
    setSelectedOption(null);
    setShowFact(false);
    setScore(0);
    setIsFinished(false);
    sound.playClick();
  };

  return (
    <div className="w-full max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl animate-fade-in text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Cartography & World Geography Drill</h2>
            <p className="text-xs text-slate-400">Standard Secondary Physical & Political Geography</p>
          </div>
        </div>

        <div className="text-right font-mono">
          <div className="text-xs text-slate-400">Score</div>
          <div className="text-sm font-bold text-emerald-400">
            {score} / {GEO_QUESTIONS.length}
          </div>
        </div>
      </div>

      {!isFinished ? (
        <div className="space-y-6">
          {/* Progress bar */}
          <div className="flex items-center justify-between text-xs font-mono text-slate-400">
            <span>
              Question {currentIndex + 1} of {GEO_QUESTIONS.length}
            </span>
            <span className="text-emerald-400">{currentQ.category}</span>
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / GEO_QUESTIONS.length) * 100}%` }}
            />
          </div>

          {/* Question Text */}
          <div className="p-4 bg-slate-950 rounded-xl border border-slate-800">
            <h3 className="text-base font-semibold text-white leading-relaxed">
              {currentQ.question}
            </h3>
          </div>

          {/* 4 Choices */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQ.options.map((opt) => {
              const isSelected = selectedOption === opt;
              const isCorrect = opt === currentQ.correct;

              let btnStyle =
                'bg-slate-950/80 hover:bg-slate-850 border-slate-800 text-slate-200 hover:border-slate-700';
              if (selectedOption !== null) {
                if (isCorrect) {
                  btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-200 font-bold';
                } else if (isSelected) {
                  btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-200';
                } else {
                  btnStyle = 'bg-slate-950/40 border-slate-800/40 text-slate-500 opacity-60';
                }
              }

              return (
                <button
                  key={opt}
                  onClick={() => handleSelect(opt)}
                  disabled={selectedOption !== null}
                  className={`p-3.5 rounded-xl border text-sm text-left transition-all flex items-center justify-between ${btnStyle}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isCorrect && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  )}
                  {selectedOption === opt && !isCorrect && (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Fact note */}
          {showFact && (
            <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-300 animate-fade-in flex items-start gap-2.5">
              <BookOpen className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-emerald-300">Geographic Context: </span>
                {currentQ.fact}
              </div>
            </div>
          )}

          {/* Next Button */}
          {selectedOption !== null && (
            <div className="flex justify-end pt-2">
              <button
                onClick={handleNext}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md"
              >
                <span>{currentIndex + 1 < GEO_QUESTIONS.length ? 'Next Question' : 'View Results'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Results View */
        <div className="text-center py-8 space-y-4 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400 text-3xl mx-auto mb-2">
            🌍
          </div>
          <h3 className="text-xl font-bold text-white">Geographic Assessment Complete</h3>
          <p className="text-sm text-slate-300">
            You scored <span className="font-bold text-emerald-400">{score}</span> out of{' '}
            {GEO_QUESTIONS.length} correct (
            {Math.round((score / GEO_QUESTIONS.length) * 100)}% accuracy).
          </p>

          <button
            onClick={handleReset}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 mx-auto transition-colors"
          >
            <RotateCcw className="w-4 h-4" /> Repeat Assessment Drill
          </button>
        </div>
      )}
    </div>
  );
}
