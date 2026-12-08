import React, { useState } from 'react';
import { BookOpen, RotateCw, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { sound } from '../../utils/audio';

interface Card {
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  etymology: string;
  example: string;
}

const VOCAB_LIST: Card[] = [
  {
    word: 'Ephemeral',
    phonetic: '/əˈfem(ə)rəl/',
    partOfSpeech: 'adjective',
    definition: 'Lasting for a very short time; transitory; fleeting.',
    etymology: 'From Greek ephēmeros (lasting only a day), from epi (upon) + hēmera (day).',
    example: 'The ephemeral spring blooms lasted barely a week before summer heat arrived.',
  },
  {
    word: 'Ubiquitous',
    phonetic: '/juːˈbɪkwɪtəs/',
    partOfSpeech: 'adjective',
    definition: 'Present, appearing, or found everywhere simultaneously; omnipresent.',
    etymology: 'From Latin ubique (everywhere), derived from ubi (where).',
    example: 'Smartphones have become ubiquitous across every modern urban environment.',
  },
  {
    word: 'Pragmatic',
    phonetic: '/praɡˈmatɪk/',
    partOfSpeech: 'adjective',
    definition: 'Dealing with things sensibly and realistically in a way that is based on practical rather than theoretical considerations.',
    etymology: 'From Greek pragmatikos (fit for business), from pragma (deed, matter).',
    example: 'The engineer adopted a pragmatic approach to meet the tight product launch deadline.',
  },
  {
    word: 'Paradigm',
    phonetic: '/ˈparədʌɪm/',
    partOfSpeech: 'noun',
    definition: 'A typical example, pattern, or overarching theoretical model.',
    etymology: 'From Greek paradeigma (pattern, example), from paradeiknunai (to show side by side).',
    example: 'Quantum mechanics initiated a fundamental paradigm shift in contemporary physics.',
  },
  {
    word: 'Meticulous',
    phonetic: '/məˈtɪkjʊləs/',
    partOfSpeech: 'adjective',
    definition: 'Showing great attention to detail; very careful and precise.',
    etymology: 'From Latin meticulosus (fearful), historically relating to extreme anxiety for precision.',
    example: 'The geneticist kept meticulous notes during every step of the PCR amplification.',
  },
];

export default function VocabFlashcardsModule() {
  const [index, setIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [mastered, setMastered] = useState<Set<number>>(new Set());

  const current = VOCAB_LIST[index];

  const toggleFlip = () => {
    setIsFlipped(!isFlipped);
    sound.playMove();
  };

  const handleNext = () => {
    setIsFlipped(false);
    setIndex((prev) => (prev + 1) % VOCAB_LIST.length);
    sound.playClick();
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setIndex((prev) => (prev - 1 + VOCAB_LIST.length) % VOCAB_LIST.length);
    sound.playClick();
  };

  const markMastered = () => {
    const next = new Set(mastered);
    if (next.has(index)) {
      next.delete(index);
    } else {
      next.add(index);
      sound.playEat();
    }
    setMastered(next);
  };

  return (
    <div className="w-full max-w-xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Etymology & Collegiate Lexicon</h3>
            <p className="text-xs text-slate-400">Advanced Academic Literacy & SAT/GRE Preparation</p>
          </div>
        </div>

        <div className="text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
          Card {index + 1} / {VOCAB_LIST.length}
        </div>
      </div>

      {/* Flashcard with 3D Flip */}
      <div
        onClick={toggleFlip}
        className="w-full h-64 bg-slate-950 border border-slate-800 hover:border-slate-700 rounded-2xl p-6 flex flex-col justify-between cursor-pointer transition-all shadow-inner select-none relative group"
      >
        {!isFlipped ? (
          /* Front */
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-mono text-purple-400 uppercase tracking-widest mb-1">
              {current.partOfSpeech}
            </span>
            <h4 className="text-3xl font-extrabold text-white mb-2">{current.word}</h4>
            <span className="text-xs font-mono text-slate-500">{current.phonetic}</span>
            <span className="text-[10px] text-slate-600 mt-6 flex items-center gap-1 group-hover:text-purple-400 transition-colors">
              <RotateCw className="w-3 h-3" /> Tap to reveal definition
            </span>
          </div>
        ) : (
          /* Back */
          <div className="flex-1 flex flex-col justify-between animate-fade-in text-left">
            <div>
              <div className="text-xs text-purple-400 font-semibold mb-1">Definition:</div>
              <p className="text-sm font-medium text-slate-100 leading-snug mb-3">
                {current.definition}
              </p>
              <div className="text-[11px] text-slate-400 italic mb-2">
                "{current.example}"
              </div>
            </div>
            <div className="pt-2 border-t border-slate-900 text-[10px] text-slate-500 font-mono">
              Root: {current.etymology}
            </div>
          </div>
        )}

        {mastered.has(index) && (
          <div className="absolute top-4 right-4 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <Check className="w-3 h-3" /> Mastered
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between mt-5">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            onClick={handleNext}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={markMastered}
          className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
            mastered.has(index)
              ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
              : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
          }`}
        >
          {mastered.has(index) ? 'Completed' : 'Mark as Mastered'}
        </button>
      </div>
    </div>
  );
}
