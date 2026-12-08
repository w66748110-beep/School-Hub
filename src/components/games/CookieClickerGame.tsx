import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Trophy, RotateCcw, Zap, TrendingUp } from 'lucide-react';
import { sound } from '../../utils/audio';

interface Building {
  id: string;
  name: string;
  baseCost: number;
  cps: number;
  count: number;
  icon: string;
  desc: string;
}

const INITIAL_BUILDINGS: Building[] = [
  { id: 'cursor', name: 'Auto-Cursor', baseCost: 15, cps: 0.1, count: 0, icon: '👆', desc: 'Autoclicks the big cookie once every 10 seconds' },
  { id: 'grandma', name: 'Grandma', baseCost: 100, cps: 1, count: 0, icon: '👵', desc: 'A nice grandmother to bake more cookies' },
  { id: 'farm', name: 'Cookie Farm', baseCost: 1100, cps: 8, count: 0, icon: '🌾', desc: 'Grows cookie plants from rich chocolate dough' },
  { id: 'mine', name: 'Chocolate Mine', baseCost: 12000, cps: 47, count: 0, icon: '⛏️', desc: 'Extracts pure chocolate chip veins from bedrock' },
  { id: 'factory', name: 'Cookie Factory', baseCost: 130000, cps: 260, count: 0, icon: '🏭', desc: 'Massive assembly lines churning out thousands of cookies' },
  { id: 'bank', name: 'Cookie Bank', baseCost: 1400000, cps: 1400, count: 0, icon: '🏦', desc: 'Generates cookies from sweet compound interest' },
];

export default function CookieClickerGame() {
  const [cookies, setCookies] = useState<number>(() => {
    try {
      return parseFloat(localStorage.getItem('cookie_clicker_count') || '0');
    } catch {
      return 0;
    }
  });

  const [totalBaked, setTotalBaked] = useState<number>(() => {
    try {
      return parseFloat(localStorage.getItem('cookie_clicker_total') || '0');
    } catch {
      return 0;
    }
  });

  const [buildings, setBuildings] = useState<Building[]>(() => {
    try {
      const saved = localStorage.getItem('cookie_clicker_buildings');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_BUILDINGS;
  });

  const [clicks, setClicks] = useState<{ id: number; x: number; y: number; val: number }[]>([]);
  const [isCookiePressed, setIsCookiePressed] = useState<boolean>(false);
  const [goldenCookie, setGoldenCookie] = useState<{ x: number; y: number; active: boolean } | null>(null);
  const [frenzyMultiplier, setFrenzyMultiplier] = useState<number>(1);
  const nextClickIdRef = useRef<number>(0);

  // Total CPS calculation
  const totalCps = buildings.reduce((sum, b) => sum + b.cps * b.count, 0) * frenzyMultiplier;

  // Auto-production interval (10 ticks per second)
  useEffect(() => {
    const interval = setInterval(() => {
      if (totalCps > 0) {
        const cookiesToAdd = totalCps / 10;
        setCookies((prev) => prev + cookiesToAdd);
        setTotalBaked((prev) => prev + cookiesToAdd);
      }
    }, 100);

    return () => clearInterval(interval);
  }, [totalCps]);

  // Periodic persistence
  useEffect(() => {
    try {
      localStorage.setItem('cookie_clicker_count', cookies.toString());
      localStorage.setItem('cookie_clicker_total', totalBaked.toString());
      localStorage.setItem('cookie_clicker_buildings', JSON.stringify(buildings));
    } catch {}
  }, [cookies, totalBaked, buildings]);

  // Golden Cookie Spawner (every 45-90 seconds)
  useEffect(() => {
    const spawnTimer = setInterval(() => {
      if (!goldenCookie && Math.random() > 0.4) {
        setGoldenCookie({
          x: Math.floor(Math.random() * 70) + 15,
          y: Math.floor(Math.random() * 60) + 20,
          active: true,
        });
        setTimeout(() => {
          setGoldenCookie(null);
        }, 12000); // 12 seconds to click
      }
    }, 45000);

    return () => clearInterval(spawnTimer);
  }, [goldenCookie]);

  const handleCookieClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const clickValue = 1 * frenzyMultiplier;
    setCookies((prev) => prev + clickValue);
    setTotalBaked((prev) => prev + clickValue);
    sound.playEat();

    // Floating text particle
    const clickId = nextClickIdRef.current++;
    setClicks((prev) => [...prev.slice(-15), { id: clickId, x, y, val: clickValue }]);

    setTimeout(() => {
      setClicks((prev) => prev.filter((c) => c.id !== clickId));
    }, 800);
  };

  const handleGoldenCookieClick = () => {
    sound.playSecretUnlock();
    setGoldenCookie(null);
    setFrenzyMultiplier(7);
    const bonus = Math.max(13, Math.floor(totalCps * 60));
    setCookies((prev) => prev + bonus);
    setTimeout(() => {
      setFrenzyMultiplier(1);
    }, 15000); // 15 sec frenzy
  };

  const buyBuilding = (id: string) => {
    setBuildings((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b;
        const cost = Math.floor(b.baseCost * Math.pow(1.15, b.count));
        if (cookies >= cost) {
          setCookies((c) => c - cost);
          sound.playClick();
          return { ...b, count: b.count + 1 };
        }
        return b;
      })
    );
  };

  const resetAll = () => {
    if (confirm('Reset your Cookie Clicker bakery progress?')) {
      setCookies(0);
      setTotalBaked(0);
      setBuildings(INITIAL_BUILDINGS);
      try {
        localStorage.removeItem('cookie_clicker_count');
        localStorage.removeItem('cookie_clicker_total');
        localStorage.removeItem('cookie_clicker_buildings');
      } catch {}
      sound.playClick();
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl animate-fade-in text-slate-100">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
        {/* Left Column: Big Cookie & CPS */}
        <div className="flex flex-col items-center justify-center p-6 bg-slate-950 rounded-2xl border border-slate-800/80 relative overflow-hidden select-none">
          {frenzyMultiplier > 1 && (
            <div className="absolute top-3 bg-amber-500/20 text-amber-300 border border-amber-500/40 px-3 py-1 rounded-xl text-xs font-bold animate-pulse flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>GOLDEN COOKIE FRENZY (7x CPS)</span>
            </div>
          )}

          <div className="text-center mt-6 mb-4">
            <h2 className="text-3xl sm:text-4xl font-black text-amber-300 tracking-tight font-mono">
              {Math.floor(cookies).toLocaleString()}
            </h2>
            <div className="text-xs text-slate-400 font-mono mt-1 flex items-center justify-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <span>per second: {totalCps.toFixed(1)}</span>
            </div>
          </div>

          {/* Big Interactive Cookie */}
          <div
            onClick={handleCookieClick}
            onMouseDown={() => setIsCookiePressed(true)}
            onMouseUp={() => setIsCookiePressed(false)}
            onMouseLeave={() => setIsCookiePressed(false)}
            className={`relative w-56 h-56 rounded-full cursor-pointer transition-transform duration-75 shadow-2xl shadow-amber-950/40 select-none ${
              isCookiePressed ? 'scale-95' : 'hover:scale-105 active:scale-95'
            }`}
            style={{
              background: 'radial-gradient(circle at 35% 35%, #d97706, #92400e 60%, #451a03 100%)',
            }}
          >
            {/* Chocolate chips */}
            {[
              { top: '25%', left: '30%', size: 16 },
              { top: '35%', left: '60%', size: 18 },
              { top: '55%', left: '35%', size: 20 },
              { top: '65%', left: '65%', size: 17 },
              { top: '45%', left: '48%', size: 22 },
              { top: '20%', left: '50%', size: 14 },
              { top: '68%', left: '22%', size: 15 },
              { top: '35%', left: '18%', size: 16 },
            ].map((chip, idx) => (
              <div
                key={idx}
                className="absolute rounded-full shadow-inner"
                style={{
                  top: chip.top,
                  left: chip.left,
                  width: `${chip.size}px`,
                  height: `${chip.size}px`,
                  backgroundColor: '#291102',
                  boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.8), 1px 1px 2px rgba(255,255,255,0.15)',
                }}
              />
            ))}

            {/* Floating Clicks */}
            {clicks.map((click) => (
              <div
                key={click.id}
                className="absolute pointer-events-none text-xl font-black text-amber-200 animate-float-fade"
                style={{ left: `${click.x}px`, top: `${click.y}px` }}
              >
                +{click.val}
              </div>
            ))}
          </div>

          {/* Golden Cookie Alert */}
          {goldenCookie && (
            <div
              onClick={handleGoldenCookieClick}
              className="absolute z-20 cursor-pointer animate-bounce hover:scale-125 transition-transform"
              style={{ left: `${goldenCookie.x}%`, top: `${goldenCookie.y}%` }}
              title="Click the Golden Cookie!"
            >
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-200 border-2 border-white shadow-xl flex items-center justify-center text-xl">
                🍪✨
              </div>
            </div>
          )}

          <div className="text-[11px] text-slate-500 font-mono mt-6">
            All-time baked: {Math.floor(totalBaked).toLocaleString()} cookies
          </div>
        </div>

        {/* Right Column: Bakery Upgrades & Buildings */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <h3 className="font-bold text-white text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400" /> Bakery Store
            </h3>
            <button
              onClick={resetAll}
              className="text-xs text-slate-500 hover:text-rose-400 transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          </div>

          <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
            {buildings.map((b) => {
              const currentCost = Math.floor(b.baseCost * Math.pow(1.15, b.count));
              const canAfford = cookies >= currentCost;

              return (
                <div
                  key={b.id}
                  onClick={() => canAfford && buyBuilding(b.id)}
                  className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
                    canAfford
                      ? 'bg-slate-950/80 hover:bg-slate-850 border-amber-500/30 hover:border-amber-500/60'
                      : 'bg-slate-950/30 border-slate-800/60 opacity-60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="text-2xl w-10 h-10 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center shrink-0">
                      {b.icon}
                    </div>
                    <div>
                      <div className="font-bold text-white text-xs">{b.name}</div>
                      <div className="text-[11px] text-slate-400">
                        +{b.cps} cps · {b.desc}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`text-xs font-mono font-bold ${
                        canAfford ? 'text-amber-400' : 'text-slate-500'
                      }`}
                    >
                      🍪 {currentCost.toLocaleString()}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono">Owned: {b.count}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
