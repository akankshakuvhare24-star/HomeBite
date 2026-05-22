import React from "react";
import { Dna, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { MOCK_DNA } from "../../data/mockData";

interface MealDNACardProps {
  dna: typeof MOCK_DNA;
  compact?: boolean;
}

export function MealDNACard({ dna, compact = false }: MealDNACardProps) {
  const spiceLevel = String(dna.spiceLevel);
  const sodiumLevel = String(dna.sodiumLevel);

  if (compact) {
    return (
      <div className="glass-card p-3 flex items-center gap-3">
        <div className="w-9 h-9 bg-brand-gradient rounded-xl flex items-center justify-center flex-shrink-0 shadow-glow-sm">
          <Dna className="w-4 h-4 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-stone-300">Meal DNA</p>
          <div className="flex items-center gap-3 mt-1">
            <MacroMini label="P" value={dna.proteinPct} color="bg-blue-400" />
            <MacroMini label="C" value={dna.carbPct} color="bg-brand-400" />
            <MacroMini label="F" value={dna.fatPct} color="bg-emerald-400" />
          </div>
        </div>
        <div className="text-right flex-shrink-0">
          <p className="text-xs text-stone-500">Avg</p>
          <p className="text-sm font-bold text-white">{dna.avgCalories}</p>
          <p className="text-[10px] text-stone-500">kcal</p>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-gradient rounded-xl flex items-center justify-center shadow-glow-sm">
            <Dna className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="font-display font-bold text-white text-sm">Meal DNA Profile</h3>
            <p className="text-xs text-stone-500">Your nutritional fingerprint</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-2xl font-display font-bold text-white">{dna.avgCalories}</p>
          <p className="text-xs text-stone-500">avg kcal/day</p>
        </div>
      </div>

      {/* Macro split */}
      <div>
        <p className="text-xs text-stone-500 mb-2 font-medium">MACRO SPLIT</p>
        <div className="flex rounded-full overflow-hidden h-3 mb-3">
          <div className="bg-blue-400" style={{ width: `${dna.proteinPct}%` }} />
          <div className="bg-brand-400" style={{ width: `${dna.carbPct}%` }} />
          <div className="bg-emerald-400" style={{ width: `${dna.fatPct}%` }} />
        </div>
        <div className="grid grid-cols-3 gap-2">
          <MacroStat label="Protein" value={dna.proteinPct} color="text-blue-400" />
          <MacroStat label="Carbs" value={dna.carbPct} color="text-brand-400" />
          <MacroStat label="Fat" value={dna.fatPct} color="text-emerald-400" />
        </div>
      </div>

      {/* Signals */}
      <div className="grid grid-cols-2 gap-3">
        <SignalChip label="Flavor" value={spiceLevel === "mild" ? "Mild" : spiceLevel === "medium" ? "Medium" : "Spicy"} />
        <SignalChip label="Sodium" value={sodiumLevel === "low" ? "Low" : sodiumLevel === "medium" ? "Medium" : "High"} />
        <div className="col-span-2">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-stone-400">Fiber Score</p>
            <p className="text-xs font-semibold text-emerald-400">{dna.fiberScore}/100</p>
          </div>
          <div className="dna-bar">
            <div className="dna-bar-fill bg-gradient-to-r from-emerald-400 to-emerald-600" style={{ width: `${dna.fiberScore}%` }} />
          </div>
        </div>
        <div className="col-span-2">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs text-stone-400">Health Goal Alignment</p>
            <p className="text-xs font-semibold text-brand-400">{dna.healthGoalAlignment}%</p>
          </div>
          <div className="dna-bar">
            <div className="dna-bar-fill" style={{ width: `${dna.healthGoalAlignment}%` }} />
          </div>
        </div>
      </div>

      {/* Weekly trend */}
      <div className="border-t border-white/10 pt-4">
        <p className="text-xs text-stone-500 mb-2 font-medium uppercase tracking-wider">This Week's Trend</p>
        <div className="grid grid-cols-3 gap-2">
          <TrendChip label="Protein" change={dna.weeklyTrend.proteinChange} />
          <TrendChip label="Sodium" change={dna.weeklyTrend.sodiumChange} />
          <TrendChip label="Fiber" change={dna.weeklyTrend.fiberChange} />
        </div>
      </div>

      {/* Top cuisines */}
      {Object.keys(dna.cuisineAffinities).length > 0 && (
        <div className="border-t border-white/10 pt-4">
          <p className="text-xs text-stone-500 mb-2 font-medium uppercase tracking-wider">Cuisine Affinities</p>
          <div className="space-y-2">
            {Object.entries(dna.cuisineAffinities)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 3)
              .map(([cuisine, score]) => (
                <div key={cuisine}>
                  <div className="flex justify-between mb-0.5">
                    <p className="text-xs text-stone-400">{cuisine}</p>
                    <p className="text-xs font-semibold text-white">{score}</p>
                  </div>
                  <div className="dna-bar">
                    <div className="dna-bar-fill" style={{ width: `${score}%` }} />
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MacroMini({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${color}`} />
      <span className="text-[10px] text-stone-400">{label} {value}%</span>
    </div>
  );
}

function MacroStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center glass-card p-2 rounded-xl">
      <p className={`text-base font-display font-bold ${color}`}>{value}%</p>
      <p className="text-[10px] text-stone-500">{label}</p>
    </div>
  );
}

function SignalChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-card px-3 py-2 rounded-xl flex items-center justify-between">
      <p className="text-xs text-stone-500">{label}</p>
      <p className="text-xs font-semibold text-stone-200">{value}</p>
    </div>
  );
}

function TrendChip({ label, change }: { label: string; change: number }) {
  const positive = change > 0;
  const neutral = change === 0;
  return (
    <div className="glass-card p-2 rounded-xl text-center">
      <div className={`flex items-center justify-center gap-0.5 ${neutral ? "text-stone-400" : positive ? "text-emerald-400" : "text-red-400"}`}>
        {neutral ? <Minus className="w-3 h-3" /> : positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
        <span className="text-xs font-bold">{positive ? "+" : ""}{change}%</span>
      </div>
      <p className="text-[10px] text-stone-500 mt-0.5">{label}</p>
    </div>
  );
}
