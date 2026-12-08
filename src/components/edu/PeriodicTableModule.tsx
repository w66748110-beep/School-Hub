import React, { useState } from 'react';
import { Atom, Info, Sparkles } from 'lucide-react';

interface ElementInfo {
  number: number;
  symbol: string;
  name: string;
  mass: string;
  category: string;
  shells: string;
  description: string;
  color: string;
}

const ELEMENTS: ElementInfo[] = [
  { number: 1, symbol: 'H', name: 'Hydrogen', mass: '1.008', category: 'Reactive Nonmetal', shells: '1', description: 'Most abundant chemical substance in the universe. Powers stellar fusion.', color: 'border-sky-500/40 text-sky-400 bg-sky-950/20' },
  { number: 2, symbol: 'He', name: 'Helium', mass: '4.0026', category: 'Noble Gas', shells: '2', description: 'Colorless, odorless, inert monatomic gas. Second lightest and second most abundant element.', color: 'border-purple-500/40 text-purple-400 bg-purple-950/20' },
  { number: 3, symbol: 'Li', name: 'Lithium', mass: '6.94', category: 'Alkali Metal', shells: '2, 1', description: 'Lightest metal and least dense solid element. Essential for modern high-energy rechargeable batteries.', color: 'border-rose-500/40 text-rose-400 bg-rose-950/20' },
  { number: 6, symbol: 'C', name: 'Carbon', mass: '12.011', category: 'Polyatomic Nonmetal', shells: '2, 4', description: 'Basis of all known organic biology. Capable of forming stable covalent bonds with many elements.', color: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/20' },
  { number: 7, symbol: 'N', name: 'Nitrogen', mass: '14.007', category: 'Reactive Nonmetal', shells: '2, 5', description: 'Makes up approximately 78% of Earth atmosphere. Fundamental component of amino acids and DNA.', color: 'border-sky-500/40 text-sky-400 bg-sky-950/20' },
  { number: 8, symbol: 'O', name: 'Oxygen', mass: '15.999', category: 'Reactive Nonmetal', shells: '2, 6', description: 'Crucial for aerobic cellular respiration. Highly reactive nonmetal and oxidizing agent.', color: 'border-sky-500/40 text-sky-400 bg-sky-950/20' },
  { number: 10, symbol: 'Ne', name: 'Neon', mass: '20.180', category: 'Noble Gas', shells: '2, 8', description: 'Inert noble gas giving reddish-orange glow in high-voltage electrical discharge signs.', color: 'border-purple-500/40 text-purple-400 bg-purple-950/20' },
  { number: 11, symbol: 'Na', name: 'Sodium', mass: '22.990', category: 'Alkali Metal', shells: '2, 8, 1', description: 'Soft, silvery-white alkali metal. Essential electrolyte for human neural transmission.', color: 'border-rose-500/40 text-rose-400 bg-rose-950/20' },
  { number: 14, symbol: 'Si', name: 'Silicon', mass: '28.085', category: 'Metalloid', shells: '2, 8, 4', description: 'Semiconductor fundamental to modern microprocessor computing and solar cells.', color: 'border-amber-500/40 text-amber-400 bg-amber-950/20' },
  { number: 26, symbol: 'Fe', name: 'Iron', mass: '55.845', category: 'Transition Metal', shells: '2, 8, 14, 2', description: 'Most common element on Earth by mass. Core component of steel and blood hemoglobin.', color: 'border-indigo-500/40 text-indigo-400 bg-indigo-950/20' },
  { number: 29, symbol: 'Cu', name: 'Copper', mass: '63.546', category: 'Transition Metal', shells: '2, 8, 18, 1', description: 'High thermal and electrical conductivity metal used extensively in electrical wiring.', color: 'border-indigo-500/40 text-indigo-400 bg-indigo-950/20' },
  { number: 47, symbol: 'Ag', name: 'Silver', mass: '107.87', category: 'Transition Metal', shells: '2, 8, 18, 18, 1', description: 'Highest electrical conductivity, thermal conductivity, and reflectivity of any metal.', color: 'border-indigo-500/40 text-indigo-400 bg-indigo-950/20' },
  { number: 79, symbol: 'Au', name: 'Gold', mass: '196.97', category: 'Transition Metal', shells: '2, 8, 18, 32, 18, 1', description: 'Dense, malleable precious metal resistant to corrosion and chemical oxidation.', color: 'border-yellow-500/40 text-yellow-400 bg-yellow-950/20' },
  { number: 92, symbol: 'U', name: 'Uranium', mass: '238.03', category: 'Actinide', shells: '2, 8, 18, 32, 21, 9, 2', description: 'Radioactive actinide metal used as primary fuel in nuclear fission power generation.', color: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/20' },
];

export default function PeriodicTableModule() {
  const [selected, setSelected] = useState<ElementInfo>(ELEMENTS[3]); // Carbon

  return (
    <div className="w-full max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-6">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Atom className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Periodic Table & Atomic Inspector</h3>
            <p className="text-xs text-slate-400">Physical Chemistry Database · IUPAC Standard</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Elements Grid */}
        <div className="md:col-span-2 grid grid-cols-4 sm:grid-cols-5 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
          {ELEMENTS.map((elem) => (
            <button
              key={elem.number}
              onClick={() => setSelected(elem)}
              className={`p-2.5 rounded-xl border text-left transition-all ${elem.color} ${
                selected.number === elem.number
                  ? 'ring-2 ring-white/50 scale-102 shadow-md'
                  : 'hover:scale-102 hover:border-white/30'
              }`}
            >
              <div className="text-[10px] text-slate-400 font-mono">{elem.number}</div>
              <div className="text-xl font-bold font-mono tracking-tight">{elem.symbol}</div>
              <div className="text-[11px] truncate text-slate-300">{elem.name}</div>
            </button>
          ))}
        </div>

        {/* Selected Element Detail Inspector */}
        <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between mb-4">
              <div>
                <span className="text-xs font-mono text-slate-500">Atomic #{selected.number}</span>
                <h4 className="text-3xl font-extrabold text-white font-mono">{selected.symbol}</h4>
                <div className="text-sm font-semibold text-slate-200">{selected.name}</div>
              </div>
              <div className="text-right">
                <span className="text-xs font-mono text-slate-500">Standard Mass</span>
                <div className="text-sm font-mono text-emerald-400 font-bold tabular-nums">
                  {selected.mass} u
                </div>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-slate-400 text-[10px] uppercase font-semibold">Category</div>
                <div className="text-white font-medium">{selected.category}</div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-slate-400 text-[10px] uppercase font-semibold">Electron Shells</div>
                <div className="text-white font-mono font-medium">{selected.shells}</div>
              </div>

              <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-slate-400 text-[10px] uppercase font-semibold">Properties & Role</div>
                <p className="text-slate-300 text-[11px] leading-relaxed mt-1">
                  {selected.description}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-900 text-[10px] text-slate-500">
            NIST Reference Lab Chem.Data (Rev. 2026)
          </div>
        </div>
      </div>
    </div>
  );
}
