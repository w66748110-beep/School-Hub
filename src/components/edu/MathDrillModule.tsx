import React, { useState, useEffect, useRef } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Brain, Zap, Clock } from 'lucide-react';
import { sound } from '../../utils/audio';

export default function MathDrillModule() {
  const [num1, setNum1] = useState<number>(12);
  const [num2, setNum2] = useState<number>(7);
  const [op, setOp] = useState<'+' | '-' | '×'>('×');
  const [userAnswer, setUserAnswer] = useState<string>('');
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [totalSolved, setTotalSolved] = useState<number>(0);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const generateProblem = () => {
    const ops: ('+' | '-' | '×')[] = ['+', '-', '×'];
    const selectedOp = ops[Math.floor(Math.random() * ops.length)];
    setOp(selectedOp);

    if (selectedOp === '×') {
      setNum1(Math.floor(Math.random() * 12) + 2);
      setNum2(Math.floor(Math.random() * 12) + 2);
    } else if (selectedOp === '+') {
      setNum1(Math.floor(Math.random() * 80) + 10);
      setNum2(Math.floor(Math.random() * 80) + 10);
    } else {
      const a = Math.floor(Math.random() * 90) + 10;
      const b = Math.floor(Math.random() * a);
      setNum1(a);
      setNum2(b);
    }

    setUserAnswer('');
    setFeedback(null);
    if (inputRef.current) inputRef.current.focus();
  };

  useEffect(() => {
    generateProblem();
  }, []);

  const calculateCorrect = (): number => {
    switch (op) {
      case '+':
        return num1 + num2;
      case '-':
        return num1 - num2;
      case '×':
        return num1 * num2;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userAnswer.trim()) return;

    const val = parseInt(userAnswer, 10);
    const expected = calculateCorrect();

    if (val === expected) {
      sound.playEat();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setBestStreak(Math.max(bestStreak, nextStreak));
      setTotalSolved((t) => t + 1);
      setFeedback('correct');
      setTimeout(() => {
        generateProblem();
      }, 450);
    } else {
      sound.playLoseLife();
      setStreak(0);
      setFeedback('wrong');
    }
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Mental Arithmetic Speed Matrix</h3>
            <p className="text-xs text-slate-400">Curriculum Grade: Level 4 Quantitative Reasoning</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 mr-1.5">Streak:</span>
            <span className="text-emerald-400 font-bold tabular-nums">{streak}</span>
          </div>
          <div className="bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 mr-1.5">Solved:</span>
            <span className="text-white font-bold tabular-nums">{totalSolved}</span>
          </div>
        </div>
      </div>

      {/* Problem Display */}
      <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-8 text-center mb-6 relative">
        <div className="text-4xl sm:text-5xl font-mono font-extrabold text-white tracking-wider mb-6 flex items-center justify-center gap-4">
          <span>{num1}</span>
          <span className="text-blue-400 font-sans">{op}</span>
          <span>{num2}</span>
          <span className="text-slate-500">=</span>
          <span className="text-blue-400 font-mono">?</span>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center justify-center gap-3 max-w-xs mx-auto">
          <input
            ref={inputRef}
            type="number"
            autoFocus
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            placeholder="Answer"
            className="w-32 bg-slate-900 border border-slate-700 focus:border-blue-500 rounded-xl px-4 py-2.5 text-center text-xl font-mono font-bold text-white focus:outline-none"
          />
          <button
            type="submit"
            className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors"
          >
            Submit
          </button>
        </form>

        {feedback === 'correct' && (
          <div className="absolute inset-x-0 bottom-2 text-xs font-semibold text-emerald-400 flex items-center justify-center gap-1 animate-fade-in">
            <CheckCircle2 className="w-3.5 h-3.5" /> Correct calculation!
          </div>
        )}
        {feedback === 'wrong' && (
          <div className="absolute inset-x-0 bottom-2 text-xs font-semibold text-rose-400 flex items-center justify-center gap-1 animate-fade-in">
            <XCircle className="w-3.5 h-3.5" /> Incorrect, correct answer was {calculateCorrect()}. Try next!
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>Standard Quantitative Common Core Standard Math.3.OA</span>
        <button
          onClick={generateProblem}
          className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Skip Question
        </button>
      </div>
    </div>
  );
}
