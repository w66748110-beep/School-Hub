import React, { useState, useRef, useEffect } from 'react';
import { Compass, Play, RotateCcw, Activity } from 'lucide-react';

export default function PhysicsSimulatorModule() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [angle, setAngle] = useState<number>(45);
  const [velocity, setVelocity] = useState<number>(30);
  const [gravityName, setGravityName] = useState<'Earth' | 'Moon' | 'Mars'>('Earth');
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  const gMap = {
    Earth: 9.8,
    Moon: 1.62,
    Mars: 3.72,
  };
  const g = gMap[gravityName];

  // Theoretical calculations
  const rad = (angle * Math.PI) / 180;
  const timeOfFlight = (2 * velocity * Math.sin(rad)) / g;
  const maxHeight = (Math.pow(velocity * Math.sin(rad), 2)) / (2 * g);
  const totalRange = (Math.pow(velocity, 2) * Math.sin(2 * rad)) / g;

  const runSimulation = () => {
    setIsSimulating(true);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Reset canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawAxes(ctx, canvas);

    let t = 0;
    const dt = timeOfFlight / 120;
    const scaleX = (canvas.width - 60) / Math.max(totalRange * 1.15, 20);
    const scaleY = (canvas.height - 60) / Math.max(maxHeight * 1.3, 10);
    const originX = 40;
    const originY = canvas.height - 35;

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(originX, originY);

    const animTimer = setInterval(() => {
      t += dt;
      if (t > timeOfFlight) {
        clearInterval(animTimer);
        setIsSimulating(false);
        return;
      }

      const x = velocity * Math.cos(rad) * t;
      const y = velocity * Math.sin(rad) * t - 0.5 * g * Math.pow(t, 2);

      const cx = originX + x * scaleX;
      const cy = originY - y * scaleY;

      ctx.lineTo(cx, cy);
      ctx.stroke();

      // Draw projectile dot
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }, 16);
  };

  const drawAxes = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;

    // Axes
    const originX = 40;
    const originY = canvas.height - 35;

    ctx.beginPath();
    ctx.moveTo(originX, 10);
    ctx.lineTo(originX, originY);
    ctx.lineTo(canvas.width - 10, originY);
    ctx.stroke();

    // Labels
    ctx.fillStyle = '#64748b';
    ctx.font = '10px monospace';
    ctx.fillText('Height (m)', 10, 15);
    ctx.fillText('Distance (m)', canvas.width - 70, originY + 20);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) drawAxes(ctx, canvas);
    }
  }, [gravityName]);

  return (
    <div className="w-full max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Classical Mechanics: 2D Trajectory Sandbox</h3>
            <p className="text-xs text-slate-400">Newtonian Kinematics & Parabolic Vector Projection</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Controls */}
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Launch Angle (θ)</span>
              <span className="font-mono text-white font-semibold">{angle}°</span>
            </div>
            <input
              type="range"
              min={10}
              max={85}
              value={angle}
              onChange={(e) => setAngle(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Initial Velocity (v₀)</span>
              <span className="font-mono text-white font-semibold">{velocity} m/s</span>
            </div>
            <input
              type="range"
              min={10}
              max={60}
              value={velocity}
              onChange={(e) => setVelocity(parseInt(e.target.value, 10))}
              className="w-full accent-cyan-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
            />
          </div>

          <div>
            <div className="text-xs text-slate-400 mb-1">Gravitational Body</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['Earth', 'Moon', 'Mars'] as const).map((b) => (
                <button
                  key={b}
                  onClick={() => setGravityName(b)}
                  className={`py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                    gravityName === b
                      ? 'bg-cyan-600/20 border-cyan-500 text-cyan-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>

          {/* Metric Outputs */}
          <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5 text-xs font-mono">
            <div className="flex justify-between">
              <span className="text-slate-500">Max Height (H):</span>
              <span className="text-white font-bold">{maxHeight.toFixed(1)} m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Range (R):</span>
              <span className="text-white font-bold">{totalRange.toFixed(1)} m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Flight Time (t):</span>
              <span className="text-cyan-400 font-bold">{timeOfFlight.toFixed(2)} s</span>
            </div>
          </div>

          <button
            onClick={runSimulation}
            disabled={isSimulating}
            className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors"
          >
            <Play className="w-3.5 h-3.5" /> Simulate Trajectory
          </button>
        </div>

        {/* Canvas Display */}
        <div className="md:col-span-2 relative bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden flex items-center justify-center p-2">
          <canvas
            ref={canvasRef}
            width={480}
            height={280}
            className="w-full h-auto aspect-[12/7] block rounded-xl"
          />
        </div>
      </div>
    </div>
  );
}
