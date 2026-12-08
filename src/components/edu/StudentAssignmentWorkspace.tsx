import React, { useState, useEffect } from 'react';
import {
  FileText,
  CheckCircle,
  Clock,
  Save,
  Send,
  HelpCircle,
  Calculator,
  AlignLeft,
  Bold,
  Italic,
  List,
  Sparkles,
  Gamepad2,
  Settings,
  Globe,
  ExternalLink,
  RotateCw,
} from 'lucide-react';
import { getHomeworkConfig, HomeworkConfig } from '../../utils/homeworkSettings';
import { sound } from '../../utils/audio';

interface StudentAssignmentWorkspaceProps {
  onResumeArcade?: () => void;
  onOpenSettings?: () => void;
}

export default function StudentAssignmentWorkspace({
  onResumeArcade,
  onOpenSettings,
}: StudentAssignmentWorkspaceProps) {
  const [config, setConfig] = useState<HomeworkConfig>(getHomeworkConfig());
  const [activeTab, setActiveTab] = useState<'assignment' | 'web' | 'data'>('assignment');
  const [studentText, setStudentText] = useState<string>(config.studentAnswer);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('B');
  const [saveStatus, setSaveStatus] = useState<string>('All changes saved to Google Drive');
  const [iframeLoaded, setIframeLoaded] = useState<boolean>(false);

  useEffect(() => {
    const loaded = getHomeworkConfig();
    setConfig(loaded);
    setStudentText(loaded.studentAnswer);
    if (loaded.mode === 'url_embed') {
      setActiveTab('web');
    }
  }, []);

  const wordCount = studentText.trim().split(/\s+/).filter(Boolean).length;

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setStudentText(e.target.value);
    setSaveStatus('Saving draft...');
    setTimeout(() => {
      setSaveStatus('All changes saved to Google Classroom');
    }, 600);
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl animate-fade-in text-slate-100">
      {/* Google Classroom / Canvas Style Top Banner */}
      <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
              {config.courseName || 'AP World History & Economics'}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-emerald-400 font-mono flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Graded Assignment #4
            </span>
          </div>
          <h2 className="text-lg font-bold text-white">
            {config.assignmentTitle || 'Unit 4 Comprehensive Assessment'}
          </h2>
          <div className="text-xs text-slate-400 mt-0.5">
            Instructor: {config.teacherName || 'Dr. Harrison'} · {config.dueDate || 'Due Today at 11:59 PM'} · Maximum Points: 100 pts
          </div>
        </div>

        {/* Action Controls & Resume Button */}
        <div className="flex items-center gap-2.5">
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 font-mono mr-2">
            <Save className="w-3.5 h-3.5 text-slate-500" />
            <span>{saveStatus}</span>
          </div>

          {onOpenSettings && (
            <button
              onClick={onOpenSettings}
              title="Configure homework details, teacher URL, or class name"
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors"
            >
              <Settings className="w-4 h-4" />
            </button>
          )}

          {onResumeArcade && (
            <button
              onClick={onResumeArcade}
              title="Resume Unlocked Arcade (331)"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600/20 hover:bg-violet-600 border border-violet-500/40 text-violet-300 hover:text-white rounded-xl text-xs font-semibold transition-all shadow-sm"
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Resume Game</span>
            </button>
          )}
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="bg-slate-900/90 px-6 pt-3 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveTab('assignment')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'assignment'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Teacher Assignment & Response</span>
          </button>

          <button
            onClick={() => setActiveTab('web')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'web'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5 text-emerald-400" />
            <span>Live Class Web Portal</span>
          </button>

          <button
            onClick={() => setActiveTab('data')}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'data'
                ? 'border-blue-500 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calculator className="w-3.5 h-3.5 text-cyan-400" />
            <span>Lab Formulas & Data Table</span>
          </button>
        </div>

        <div className="text-xs text-slate-500 font-mono hidden sm:block">
          Student ID: #2026-4491
        </div>
      </div>

      {/* Tab Contents */}
      <div className="p-6">
        {/* Tab 1: Primary Assignment Document */}
        {activeTab === 'assignment' && (
          <div className="space-y-6">
            {/* Teacher's Real Pasted Assignment Questions */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800/80">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-blue-400 uppercase tracking-wider font-mono">
                  Assigned Questions & Instructions (from {config.teacherName})
                </span>
                {onOpenSettings && (
                  <button
                    onClick={onOpenSettings}
                    className="text-[11px] text-slate-400 hover:text-blue-400 underline"
                  >
                    Edit Questions
                  </button>
                )}
              </div>
              <div className="text-xs sm:text-sm text-slate-200 leading-relaxed font-mono whitespace-pre-wrap bg-slate-900/60 p-3.5 rounded-lg border border-slate-800">
                {config.customQuestions ||
                  '1. Analyze the primary macroeconomic drivers of mechanization.\n2. Review the empirical data table and compute percentage variance.'}
              </div>
            </div>

            {/* Student's Working Answer Area with Word Counter */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-xs font-semibold text-blue-400">
                    Student Draft / Working Response Box
                  </span>
                  <div className="text-xs text-slate-400">
                    All edits are automatically synchronized to Google Classroom.
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-mono text-slate-400 bg-slate-950 px-3 py-1.5 rounded-lg border border-slate-800">
                  <span>
                    Words: <strong className="text-white">{wordCount}</strong>
                  </span>
                  <span>·</span>
                  <span className="text-emerald-400">Target: 250-500</span>
                </div>
              </div>

              {/* Formatting Toolbar */}
              <div className="border border-slate-700/80 rounded-xl overflow-hidden bg-slate-950 shadow-inner">
                <div className="bg-slate-900 px-3 py-2 border-b border-slate-800 flex items-center justify-between text-slate-400 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-300">Format:</span>
                    <button className="p-1 hover:text-white rounded"><Bold className="w-3.5 h-3.5" /></button>
                    <button className="p-1 hover:text-white rounded"><Italic className="w-3.5 h-3.5" /></button>
                    <button className="p-1 hover:text-white rounded"><AlignLeft className="w-3.5 h-3.5" /></button>
                    <button className="p-1 hover:text-white rounded"><List className="w-3.5 h-3.5" /></button>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono hidden sm:inline">
                    Font: Times New Roman · 12pt · Double Spaced
                  </span>
                </div>

                {/* Editable Essay Box */}
                <textarea
                  rows={9}
                  value={studentText}
                  onChange={handleTextChange}
                  className="w-full bg-transparent p-4 text-sm text-slate-200 leading-relaxed focus:outline-none font-serif resize-y"
                  placeholder="Type your academic response and working notes here..."
                />
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Embedded Live Teacher Portal / Website */}
        {activeTab === 'web' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <Globe className="w-4 h-4 text-emerald-400" />
                <span>Connected Resource:</span>
                <span className="font-mono text-emerald-400 truncate max-w-sm">
                  {config.externalUrl || 'https://www.desmos.com/calculator'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={config.externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-slate-400 hover:text-white transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open New Tab</span>
                </a>
              </div>
            </div>

            {/* Embedded Web Frame */}
            <div className="w-full h-[450px] bg-slate-950 border border-slate-800 rounded-xl overflow-hidden relative">
              <iframe
                src={config.externalUrl || 'https://www.desmos.com/calculator'}
                title="Teacher Class Portal"
                onLoad={() => setIframeLoaded(true)}
                className="w-full h-full border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              />

              {/* Graceful fallback banner if target site restricts iframe embedding */}
              <div className="absolute bottom-2 right-2 bg-slate-900/90 border border-slate-700/80 rounded-lg px-2.5 py-1 text-[11px] text-slate-300 flex items-center gap-1.5 shadow-md">
                <Globe className="w-3 h-3 text-emerald-400" />
                <span>Portal Linked: {config.externalUrl}</span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Quantitative Lab & Calculations */}
        {activeTab === 'data' && (
          <div className="space-y-4 text-xs font-mono">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800 text-slate-300">
              <span className="font-bold">Thermodynamic Calorimetry Data Table</span>
              <span className="text-slate-500">Experiment 04.B</span>
            </div>

            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2">Trial #</th>
                  <th className="py-2">Solute Mass (g)</th>
                  <th className="py-2">Initial Temp (°C)</th>
                  <th className="py-2">Peak Temp (°C)</th>
                  <th className="py-2">Calculated ΔH</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-slate-200">
                <tr>
                  <td className="py-2 font-bold text-blue-400">Trial 01</td>
                  <td className="py-2">4.982 g</td>
                  <td className="py-2">21.4 °C</td>
                  <td className="py-2">28.9 °C</td>
                  <td className="py-2 text-emerald-400">-54.2 kJ/mol</td>
                </tr>
                <tr>
                  <td className="py-2 font-bold text-blue-400">Trial 02</td>
                  <td className="py-2">5.014 g</td>
                  <td className="py-2">21.5 °C</td>
                  <td className="py-2">29.1 °C</td>
                  <td className="py-2 text-emerald-400">-54.8 kJ/mol</td>
                </tr>
                <tr>
                  <td className="py-2 font-bold text-blue-400">Trial 03</td>
                  <td className="py-2">4.996 g</td>
                  <td className="py-2">21.3 °C</td>
                  <td className="py-2">28.8 °C</td>
                  <td className="py-2 text-emerald-400">-53.9 kJ/mol</td>
                </tr>
              </tbody>
            </table>

            <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-slate-400 text-xs">
              <span className="font-bold text-slate-300">Conclusion: </span>
              The reaction enthalpy demonstrates an exothermic neutralization pathway consistent with theoretical predictions.
            </div>
          </div>
        )}
      </div>

      {/* Footer Submit & Status */}
      <div className="bg-slate-950 px-6 py-3.5 border-t border-slate-800 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2 text-slate-400">
          <Clock className="w-3.5 h-3.5 text-blue-400" />
          <span>Due date: {config.dueDate || 'Today at 11:59 PM'} · Automated grading rubric active</span>
        </div>

        <button
          onClick={() => {
            setSaveStatus('Draft turned in successfully to teacher portal!');
            sound.playWin();
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold transition-colors shadow-sm"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Submit Assignment</span>
        </button>
      </div>
    </div>
  );
}
