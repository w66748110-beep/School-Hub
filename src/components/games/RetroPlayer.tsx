import React, { useState } from 'react';
import {
  ExternalLink,
  Maximize2,
  Minimize2,
  RotateCw,
  Info,
  Tv,
  Gamepad2,
  Sparkles,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { GameDefinition } from '../../data/games';
import { sound } from '../../utils/audio';

interface RetroPlayerProps {
  game: GameDefinition;
}

export default function RetroPlayer({ game }: RetroPlayerProps) {
  const [activeTab, setActiveTab] = useState<'embed' | 'simulator'>('embed');
  const [enableCrt, setEnableCrt] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [iframeKey, setIframeKey] = useState<number>(0);
  const [isIframeLoaded, setIsIframeLoaded] = useState<boolean>(false);

  // Fallback simulator click challenge score
  const [simScore, setSimScore] = useState<number>(0);

  const toggleCrt = () => {
    setEnableCrt(!enableCrt);
    sound.playClick();
  };

  const reloadIframe = () => {
    setIsIframeLoaded(false);
    setIframeKey((k) => k + 1);
    sound.playClick();
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col gap-4 animate-fade-in text-slate-100">
      {/* Player Header / Control Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-mono font-bold text-violet-400 bg-violet-500/10 border border-violet-500/30 px-2 py-0.5 rounded">
              {game.era}
            </span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-400">{game.category}</span>
            {game.developer && (
              <>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-xs text-slate-500 font-mono">{game.developer}</span>
              </>
            )}
          </div>
          <h2 className="text-xl font-extrabold text-white tracking-tight">{game.title}</h2>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          {/* CRT Filter Toggle */}
          <button
            onClick={toggleCrt}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              enableCrt
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 shadow-xs'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
            title="Toggle 2000s CRT Monitor Scanline Effect"
          >
            <Tv className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CRT Filter</span>
          </button>

          {/* Reload Frame */}
          <button
            onClick={reloadIframe}
            className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors"
            title="Reload Game Frame"
          >
            <RotateCw className="w-4 h-4" />
          </button>

          {/* External Launcher Link */}
          {(game.externalUrl || game.embedUrl) && (
            <a
              href={game.externalUrl || game.embedUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600/20 hover:bg-violet-600 border border-violet-500/40 text-violet-300 hover:text-white rounded-xl text-xs font-semibold transition-colors"
              title="Open direct game site in fresh tab"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Direct Tab</span>
            </a>
          )}
        </div>
      </div>

      {/* Screen / Stage Area */}
      <div className="relative rounded-2xl overflow-hidden bg-slate-950 border-4 border-slate-800 shadow-2xl min-h-[520px] flex flex-col justify-center items-center">
        {/* Optional Retro CRT Scanlines Overlay */}
        {enableCrt && (
          <div
            className="absolute inset-0 pointer-events-none z-20"
            style={{
              background:
                'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%), linear-gradient(90deg, rgba(255, 0, 0, 0.04), rgba(0, 255, 0, 0.02), rgba(0, 0, 255, 0.04))',
              backgroundSize: '100% 3px, 6px 100%',
            }}
          />
        )}

        {/* Mode 1: Safe Embedded Web Player */}
        {activeTab === 'embed' && game.embedUrl ? (
          <div className="w-full h-[520px] relative">
            <iframe
              key={iframeKey}
              src={game.embedUrl}
              title={game.title}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
              allow="autoplay; fullscreen; gamepad; focus-without-user-activation"
              onLoad={() => setIsIframeLoaded(true)}
              className="w-full h-full border-0 rounded-xl bg-slate-950"
            />

            {/* Offline / Firewall Fallback Banner */}
            {!isIframeLoaded && (
              <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center p-6 text-center select-none">
                <div className="w-12 h-12 rounded-2xl bg-violet-600/20 border border-violet-500/40 flex items-center justify-center text-violet-400 mb-3 animate-spin">
                  <RotateCw className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white mb-1">
                  Connecting to Retro Archive for {game.title}...
                </h3>
                <p className="text-xs text-slate-400 max-w-sm mb-4">
                  Loading secure web mirror. If your school Wi-Fi blocks this domain, switch to the
                  Offline Simulator or open in a direct tab.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setActiveTab('simulator')}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition-colors"
                  >
                    Play Offline Simulator
                  </button>
                  {game.externalUrl && (
                    <a
                      href={game.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Open Direct Site</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Mode 2: Built-in Offline Retro Challenge Simulator */
          <div className="p-8 flex flex-col items-center justify-center text-center max-w-md w-full">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 text-3xl mb-4 shadow-lg">
              🕹️
            </div>
            <h3 className="text-xl font-black text-white font-mono uppercase mb-2">
              {game.title} Retro Sandbox
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed mb-6 font-mono">
              {game.shortDesc}
            </p>

            <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl w-full mb-6">
              <div className="text-[10px] text-slate-400 font-mono uppercase mb-1">
                Speedrun Reflex Test
              </div>
              <div className="text-3xl font-black text-amber-400 font-mono mb-3">
                Score: {simScore}
              </div>
              <button
                onClick={() => {
                  setSimScore((s) => s + 10);
                  sound.playEat();
                }}
                className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-xl text-xs font-mono transition-transform active:scale-95 shadow-md flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4" /> Tap Reflex Speed Test (+10)
              </button>
            </div>

            {game.embedUrl && (
              <button
                onClick={() => setActiveTab('embed')}
                className="text-xs text-violet-400 hover:underline font-mono"
              >
                ← Return to Web Archive Player
              </button>
            )}
          </div>
        )}
      </div>

      {/* Description & Controls Cheat Sheet */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 text-violet-400 font-bold text-sm mb-2">
          <Info className="w-4 h-4" />
          <span>About & History</span>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-6">
          {game.longDesc}
        </p>

        <div className="text-xs font-semibold text-slate-400 uppercase font-mono tracking-wider mb-3">
          Controls & Keybinds
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {game.controls.map((ctrl, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2.5 bg-slate-950 rounded-xl border border-slate-800/80 text-xs"
            >
              <span className="text-slate-400 font-medium">{ctrl.action}</span>
              <kbd className="px-2 py-1 bg-slate-800 text-slate-200 rounded font-mono font-semibold text-[11px]">
                {ctrl.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
