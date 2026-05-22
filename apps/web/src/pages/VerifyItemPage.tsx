import React from "react";
import { useParams, Link } from "react-router-dom";
import { ShieldCheck, QrCode, Leaf, AlertTriangle, Loader2, ArrowLeft } from "lucide-react";
import { useVerifyItem } from "../hooks/useSupabaseData";
import { ALLERGEN_LABELS } from "@homebite/shared";

export function VerifyItemPage() {
  const { qrToken } = useParams<{ qrToken: string }>();
  const { data, isLoading, notFound } = useVerifyItem(qrToken);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  if (notFound || !data) {
    return (
      <div className="min-h-screen bg-surface-950 flex flex-col items-center justify-center text-white gap-4">
        <AlertTriangle className="w-12 h-12 text-red-400" />
        <h1 className="text-2xl font-bold">QR Code Not Found</h1>
        <p className="text-stone-400">This QR code may be invalid or expired.</p>
        <Link to="/" className="text-brand-400 hover:underline">← Go to HomeBite</Link>
      </div>
    );
  }

  const { item, kitchenName } = data;

  return (
    <div className="min-h-screen bg-surface-950 text-white">
      {/* Header */}
      <div className="bg-surface-900 border-b border-white/10 px-4 py-4 flex items-center gap-3">
        <QrCode className="w-6 h-6 text-brand-400" />
        <div>
          <p className="text-xs text-stone-400">HomeBite Ingredient Verification</p>
          <p className="font-semibold text-white text-sm">Authenticated Food Record</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5 text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20">
          <ShieldCheck className="w-3.5 h-3.5" /> Verified
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        {/* Item Summary */}
        <div className="rounded-2xl overflow-hidden border border-white/10">
          <img src={item.imageUrl} alt={item.name} className="w-full h-48 object-cover" />
          <div className="p-5 bg-surface-900">
            <p className="text-xs text-stone-500 mb-1">From {kitchenName}</p>
            <h1 className="text-2xl font-bold text-white mb-2">{item.name}</h1>
            <p className="text-stone-400 text-sm leading-relaxed">{item.description}</p>
          </div>
        </div>

        {/* Nutrition */}
        <div className="glass-card p-5">
          <h2 className="font-semibold text-white mb-4">Nutrition Per Serving</h2>
          <div className="grid grid-cols-3 gap-3 text-center">
            {[
              { label: "Calories", value: item.nutritionSummary.calories, unit: "kcal", color: "text-white" },
              { label: "Protein", value: item.nutritionSummary.proteinG, unit: "g", color: "text-blue-300" },
              { label: "Carbs", value: item.nutritionSummary.carbG, unit: "g", color: "text-brand-300" },
              { label: "Fat", value: item.nutritionSummary.fatG, unit: "g", color: "text-emerald-300" },
              { label: "Fiber", value: item.nutritionSummary.fiberG, unit: "g", color: "text-stone-300" },
              { label: "Sodium", value: item.nutritionSummary.sodiumMg, unit: "mg", color: "text-amber-300" },
            ].map((n) => (
              <div key={n.label} className="bg-white/5 rounded-xl p-3">
                <p className="text-xs text-stone-500 mb-1">{n.label}</p>
                <p className={`font-bold ${n.color}`}>{n.value}<span className="text-xs font-normal ml-0.5">{n.unit}</span></p>
              </div>
            ))}
          </div>
        </div>

        {/* Ingredients */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-emerald-400" />
            <h2 className="font-semibold text-white">Traced Ingredients</h2>
          </div>

          {item.ingredients.length > 0 ? (
            <div className="space-y-3">
              {item.ingredients.map((ing) => (
                <div key={ing.id} className="p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-medium text-stone-200">{ing.name}</p>
                    <span className="text-[11px] text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20 whitespace-nowrap">
                      {ing.sourcingRegion}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 mb-2">Supplier: {ing.supplier}</p>
                  <p className="text-xs text-stone-500 mb-2">Method: {ing.preparationMethod}</p>
                  {ing.allergens.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {ing.allergens.map((a) => (
                        <span key={a} className="text-[10px] bg-red-500/10 text-red-400 px-2 py-0.5 rounded border border-red-400/20">
                          ⚠ {ALLERGEN_LABELS[a] ?? a}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-stone-400">Detailed ingredient metadata will be available soon.</p>
          )}
        </div>

        <Link to="/" className="flex items-center justify-center gap-2 text-sm text-brand-400 hover:text-brand-300 transition-colors py-2">
          <ArrowLeft className="w-4 h-4" /> Back to HomeBite
        </Link>
      </div>
    </div>
  );
}
