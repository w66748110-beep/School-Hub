import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  BookOpen,
  Globe,
  FileText,
  Save,
  RotateCcw,
  Sparkles,
  Link2,
  CheckCircle2,
  GraduationCap,
} from 'lucide-react';
import {
  HomeworkConfig,
  getHomeworkConfig,
  saveHomeworkConfig,
  resetHomeworkConfig,
  HOMEWORK_PRESETS,
} from '../utils/homeworkSettings';
import { sound } from '../utils/audio';

interface HomeworkSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveAndPreview?: () => void;
}

export default function HomeworkSettingsModal({
  isOpen,
  onClose,
  onSaveAndPreview,
}: HomeworkSettingsModalProps) {
  const [config, setConfig] = useState<HomeworkConfig>(getHomeworkConfig());
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setConfig(getHomeworkConfig());
      setSavedNotice(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePresetSelect = (presetKey: string) => {
    const preset = HOMEWORK_PRESETS[presetKey];
    if (preset) {
      const updated = { ...config, ...preset };
      setConfig(updated);
      sound.playClick();
    }
  };

  const handleSave = () => {
    saveHomeworkConfig(config);
    setSavedNotice(true);
    sound.playEat();
    setTimeout(() => {
      onClose();
    }, 400);
  };

  const handleSaveAndTest = () => {
    saveHomeworkConfig(config);
    sound.playEat();
    onClose();
    if (onSaveAndPreview) {
      onSaveAndPreview();
    }
  };

  const handleReset = () => {
    const def = resetHomeworkConfig();
    setConfig(def);
    sound.playClick();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Settings className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Disguise & Homework Settings</h2>
              <p className="text-xs text-slate-400">
                Configure what appears when you press <kbd className="font-mono text-white bg-slate-800 px-1 rounded">Esc</kbd>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Quick 1-Click Presets */}
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-2 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-blue-400" />
              <span>1-Click Real Class Presets:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handlePresetSelect('biology')}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                🧬 AP Biology Lab
              </button>
              <button
                type="button"
                onClick={() => handlePresetSelect('algebra')}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                📐 Algebra II Problems
              </button>
              <button
                type="button"
                onClick={() => handlePresetSelect('chemistry')}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                ⚗️ AP Chemistry Hess Law
              </button>
              <button
                type="button"
                onClick={() => handlePresetSelect('literature')}
                className="px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                📖 English Literature Essay
              </button>
            </div>
          </div>

          {/* Disguise Mode Switcher */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Display Style on Escape:</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setConfig({ ...config, mode: 'classroom_doc' })}
                className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  config.mode === 'classroom_doc'
                    ? 'bg-blue-600/15 border-blue-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <FileText className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-white">Google Classroom / Document</div>
                  <div className="text-[11px] text-slate-400">
                    Shows your real class, teacher, questions, and essay editor with word count.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setConfig({ ...config, mode: 'url_embed' })}
                className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-colors ${
                  config.mode === 'url_embed'
                    ? 'bg-blue-600/15 border-blue-500 text-white'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Globe className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-bold text-white">Teacher URL / Web Portal</div>
                  <div className="text-[11px] text-slate-400">
                    Opens your actual teacher link, Desmos, Wikipedia article, or Google Classroom URL.
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Teacher URL Field */}
          <div>
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between mb-1.5">
              <span className="flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-blue-400" />
                <span>Teacher Website, Google Classroom, or Tool URL:</span>
              </span>
              <span className="text-[10px] text-slate-500 font-mono">e.g. classroom.google.com or desmos.com</span>
            </label>
            <input
              type="text"
              value={config.externalUrl}
              onChange={(e) => setConfig({ ...config, externalUrl: e.target.value })}
              placeholder="https://classroom.google.com/... or https://www.desmos.com/calculator"
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
            />
          </div>

          {/* Real Class & Teacher Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Your Class Name:
              </label>
              <input
                type="text"
                value={config.courseName}
                onChange={(e) => setConfig({ ...config, courseName: e.target.value })}
                placeholder="e.g. AP Biology (Period 4) or Algebra II"
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Your Teacher Name:
              </label>
              <input
                type="text"
                value={config.teacherName}
                onChange={(e) => setConfig({ ...config, teacherName: e.target.value })}
                placeholder="e.g. Mrs. Gable or Dr. Harrison"
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Assignment / Worksheet Title:
              </label>
              <input
                type="text"
                value={config.assignmentTitle}
                onChange={(e) => setConfig({ ...config, assignmentTitle: e.target.value })}
                placeholder="e.g. Chapter 5 Cellular Respiration Analysis"
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">
                Assignment Due Date & Time:
              </label>
              <input
                type="text"
                value={config.dueDate}
                onChange={(e) => setConfig({ ...config, dueDate: e.target.value })}
                placeholder="e.g. Tomorrow at 8:00 AM or Due 11:59 PM"
                className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Paste Real Homework Questions */}
          <div>
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between mb-1.5">
              <span>Paste Your Actual Homework Questions / Worksheet Text:</span>
              <span className="text-[10px] text-slate-500">Teachers love seeing their own questions</span>
            </label>
            <textarea
              rows={4}
              value={config.customQuestions}
              onChange={(e) => setConfig({ ...config, customQuestions: e.target.value })}
              placeholder="Paste questions, lab instructions, or problem numbers from your worksheet..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none font-mono resize-y"
            />
          </div>

          {/* Student Working Text / Essay / Math Solutions */}
          <div>
            <label className="text-xs font-semibold text-slate-300 flex items-center justify-between mb-1.5">
              <span>Your Drafted Answers / Working Text:</span>
              <span className="text-[10px] text-slate-500">Will be typed or displayed in the essay editor</span>
            </label>
            <textarea
              rows={4}
              value={config.studentAnswer}
              onChange={(e) => setConfig({ ...config, studentAnswer: e.target.value })}
              placeholder="Paste your paper draft, math steps, or sample student notes here..."
              className="w-full bg-slate-950 border border-slate-800 focus:border-blue-500 rounded-xl p-3 text-xs text-slate-200 placeholder-slate-600 focus:outline-none font-serif resize-y"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to Standard AP History</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSaveAndTest}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-medium border border-slate-700 transition-colors"
            >
              Save & Test Panic Switch
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
            >
              {savedNotice ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
