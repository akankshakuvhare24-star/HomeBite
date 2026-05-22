import React, { useEffect, useState } from "react";
import { AlertTriangle, Info, Lightbulb, ArrowRight, ShieldAlert, Heart, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import type { MenuItem } from "@homebite/shared";
import type { MOCK_DNA } from "../../data/mockData";
import { DIET_LABELS, ALLERGEN_LABELS } from "@homebite/shared";
import { supabase } from "../../lib/supabase";

interface HealthAlertProps {
  item: MenuItem;
  userDna: typeof MOCK_DNA;
  userAllergies: string[];         // includes conditions like "Diabetic"
  userDietPrefs: string[];
  userConditions?: string[];        // explicit health conditions
}

type Alert = {
  type: "danger" | "warning" | "tip";
  title: string;
  message: string;
  isMismatch: boolean;
};

// ─── Health Condition Rules ──────────────────────────────────────────────────

function checkHealthConditions(item: MenuItem, conditions: string[]): Alert[] {
  const alerts: Alert[] = [];
  const nf = item.nutritionSummary;
  const allConditions = conditions.map(c => c.toLowerCase());

  if (allConditions.some(c => c.includes("diabetic") || c.includes("diabetes"))) {
    if (nf.carbG > 55) {
      alerts.push({
        type: "danger",
        isMismatch: true,
        title: "⚠️ High Carbs — Diabetic Risk",
        message: `This item contains ${nf.carbG}g of carbohydrates. For diabetics, high-carb meals can spike blood sugar. Recommended daily carb intake is 130–200g. Choose a lower-GI option.`,
      });
    } else if (nf.carbG > 40) {
      alerts.push({
        type: "warning",
        isMismatch: true,
        title: "Moderate Carbs",
        message: `This has ${nf.carbG}g of carbs — acceptable but pair with a fiber-rich side to reduce blood sugar impact.`,
      });
    }
  }

  if (allConditions.some(c => c.includes("hypertension") || c.includes("blood pressure"))) {
    if (nf.sodiumMg > 600) {
      alerts.push({
        type: "danger",
        isMismatch: true,
        title: "⚠️ High Sodium — Hypertension Risk",
        message: `Sodium content is ${nf.sodiumMg}mg. For hypertension, daily intake should stay below 1500mg. This single meal already uses ${Math.round(nf.sodiumMg / 1500 * 100)}% of that.`,
      });
    } else if (nf.sodiumMg > 400) {
      alerts.push({
        type: "warning",
        isMismatch: true,
        title: "Moderate Sodium",
        message: `This has ${nf.sodiumMg}mg sodium. Be mindful of your total daily intake.`,
      });
    }
  }

  if (allConditions.some(c => c.includes("pcos"))) {
    if (nf.carbG > 45) {
      alerts.push({
        type: "warning",
        isMismatch: true,
        title: "PCOS Alert — Carb Management",
        message: `PCOS management benefits from low-GI diets. This item has ${nf.carbG}g carbs. Consider alternatives with lean protein and fewer refined carbs.`,
      });
    }
  }

  if (allConditions.some(c => c.includes("thyroid"))) {
    // Goitrogenic foods can affect thyroid
    const goitrogenicIngredients = item.ingredients.filter(ing =>
      ["spinach", "broccoli", "cauliflower", "cabbage", "kale", "soy", "tofu"].some(g =>
        ing.name.toLowerCase().includes(g)
      )
    );
    if (goitrogenicIngredients.length > 0) {
      alerts.push({
        type: "warning",
        isMismatch: true,
        title: "Thyroid — Goitrogenic Ingredients",
        message: `Contains ${goitrogenicIngredients.map(i => i.name).join(", ")}, which are goitrogenic. These may interfere with thyroid hormone absorption if eaten raw in large amounts. Cooked forms are generally safer.`,
      });
    }
  }

  if (allConditions.some(c => c.includes("celiac"))) {
    const glutenIngredients = item.ingredients.filter(ing =>
      ing.allergens?.some((a: string) => a.toLowerCase().includes("gluten"))
    );
    if (glutenIngredients.length > 0) {
      alerts.push({
        type: "danger",
        isMismatch: true,
        title: "🚫 Celiac — Gluten Detected",
        message: `Contains gluten in: ${glutenIngredients.map(i => i.name).join(", ")}. This is dangerous for Celiac disease.`,
      });
    }
  }

  return alerts;
}

// ─── Component ───────────────────────────────────────────────────────────────

export function HealthAlert({ item, userDna, userAllergies, userDietPrefs, userConditions }: HealthAlertProps) {
  const [alternatives, setAlternatives] = useState<MenuItem[]>([]);
  const alerts: Alert[] = [];

  // Combine conditions from both sources for backward compat
  const allConditions = [
    ...(userConditions ?? []),
    ...userAllergies.filter(a =>
      ["Diabetic", "Hypertension", "PCOS", "Thyroid", "Celiac Disease"].includes(a)
    )
  ];
  const pureAllergies = userAllergies.filter(a =>
    !["Diabetic", "Hypertension", "PCOS", "Thyroid", "Celiac Disease"].includes(a)
  );

  // 1. Allergen check
  const matchedAllergens = item.allergens.filter((a: string) => pureAllergies.includes(a));
  if (matchedAllergens.length > 0) {
    alerts.push({
      type: "danger",
      isMismatch: true,
      title: "🚫 Allergen Detected",
      message: `Contains ${matchedAllergens.map((a: string) => ALLERGEN_LABELS[a as keyof typeof ALLERGEN_LABELS] ?? a).join(", ")}, which you are allergic to. Do not consume this item.`,
    });
  }

  // Also check ingredients allergens
  const ingAllergenMatches = item.ingredients.flatMap((ing: any) =>
    (ing.allergens ?? []).filter((a: string) => pureAllergies.some(ua =>
      ua.toLowerCase().includes(a.toLowerCase()) || a.toLowerCase().includes(ua.toLowerCase())
    ))
  );
  if (ingAllergenMatches.length > 0 && matchedAllergens.length === 0) {
    alerts.push({
      type: "danger",
      isMismatch: true,
      title: "🚫 Allergen in Ingredients",
      message: `An ingredient contains an allergen (${[...new Set(ingAllergenMatches)].join(", ")}) that matches your allergy profile.`,
    });
  }

// Helper to check which user diet preferences are unsatisfied by the item's tags.
// Note: Vegan dishes are fully compatible with Vegetarian diets.
function getUnsatisfiedPrefs(itemTags: string[], userPrefs: string[]): string[] {
  const unsatisfied: string[] = [];
  for (const pref of userPrefs) {
    if (pref === "vegan") {
      if (!itemTags.includes("vegan")) {
        unsatisfied.push(pref);
      }
    } else if (pref === "vegetarian") {
      if (!itemTags.includes("vegetarian") && !itemTags.includes("vegan")) {
        unsatisfied.push(pref);
      }
    } else {
      if (!itemTags.includes(pref)) {
        unsatisfied.push(pref);
      }
    }
  }
  return unsatisfied;
}

  // 2. Diet preference check using proper compatibility rules (vegan satisfies vegetarian)
  const unsatisfiedDietPrefs = getUnsatisfiedPrefs(item.dietaryTags, userDietPrefs);
  const hasDietMismatch = unsatisfiedDietPrefs.length > 0;
  if (hasDietMismatch) {
    alerts.push({
      type: "warning",
      isMismatch: true,
      title: "Diet Preference Mismatch",
      message: `You follow a ${unsatisfiedDietPrefs.map(p => DIET_LABELS[p as keyof typeof DIET_LABELS] ?? p).join(", ")} diet, but this item doesn't match. There are better options available.`,
    });
  }

  // 3. Health condition checks
  const conditionAlerts = checkHealthConditions(item, allConditions);
  alerts.push(...conditionAlerts);

  // 4. Calorie goal check
  if (userDna && item.nutritionSummary.calories > userDna.avgCalories * 0.55) {
    alerts.push({
      type: "warning",
      isMismatch: true,
      title: "High Calorie Item",
      message: `At ${item.nutritionSummary.calories} kcal, this is ${Math.round(item.nutritionSummary.calories / userDna.avgCalories * 100)}% of your daily goal (${userDna.avgCalories} kcal) in a single meal.`,
    });
  }

  // 5. Positive alignment (only if no mismatches)
  const hasMismatch = alerts.some(a => a.isMismatch);
  if (!hasMismatch && item.nutritionSummary.proteinG >= 25) {
    alerts.push({
      type: "tip",
      isMismatch: false,
      title: "✅ Great Protein Source",
      message: `${item.nutritionSummary.proteinG}g of protein — closely matches your Meal DNA goals. This is an excellent choice!`,
    });
  }
  if (!hasMismatch && !hasDietMismatch && userDietPrefs.length > 0) {
    alerts.push({
      type: "tip",
      isMismatch: false,
      title: "✅ Matches Your Diet",
      message: `This item is aligned with your ${userDietPrefs.map(p => DIET_LABELS[p as keyof typeof DIET_LABELS] ?? p).join(", ")} preference.`,
    });
  }

  // Fetch cross-kitchen alternatives when mismatches exist
  useEffect(() => {
    if (!hasMismatch) { setAlternatives([]); return; }

    async function fetchAlternatives() {
      try {
        let query = supabase
          .from("menu_items")
          .select(`*, home_kitchens(kitchen_name, kitchen_trust_scores(*))`)
          .neq("id", item.id)
          .neq("kitchen_id", item.kitchenId)
          .gt("availability_count", 0)
          .limit(10);

        // Filter by diet preferences
        if (userDietPrefs.includes("vegan")) {
          query = query.contains("dietary_tags", ["vegan"]);
        } else if (userDietPrefs.includes("vegetarian")) {
          query = query.contains("dietary_tags", ["vegetarian"]);
        }

        const { data, error } = await query;
        if (error || !data) return;

        // Filter by calorie goal and sort by protein
        const filtered = data
          .filter((m: any) => {
            const nf = m.nutrition_fingerprint ?? {};
            const calories = nf.calories ?? 0;
            // Should be within reasonable range of daily goal
            return calories > 0 && calories < (userDna?.avgCalories ?? 2000) * 0.5;
          })
          .slice(0, 3)
          .map((m: any) => {
            const nf = m.nutrition_fingerprint ?? {};
            const kitchenJoin = m.home_kitchens;
            const scoreRow = Array.isArray(kitchenJoin?.kitchen_trust_scores)
              ? kitchenJoin.kitchen_trust_scores[0]
              : kitchenJoin?.kitchen_trust_scores;
            return {
              id: m.id,
              kitchenId: m.kitchen_id,
              kitchenName: kitchenJoin?.kitchen_name ?? "Another Kitchen",
              name: m.name,
              description: m.description ?? "",
              price: m.price_inr,
              imageUrl: m.qr_public_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=200&q=80",
              category: m.category ?? "General",
              dietaryTags: m.dietary_tags ?? [],
              allergens: m.allergen_flags_display ?? [],
              ingredients: [],
              nutritionSummary: {
                calories: nf.calories ?? 0,
                proteinG: nf.proteinG ?? 0,
                carbG: nf.carbG ?? 0,
                fatG: nf.fatG ?? 0,
                fiberG: nf.fiberG ?? 0,
                sodiumMg: nf.sodiumMg ?? 0,
              },
              trustScore: scoreRow?.score ?? 80,
              qrToken: m.id,
              isAvailable: m.availability_count > 0,
              prepTimeMin: m.prep_time_min ?? 30,
              rating: m.rating ?? 4.5,
              reviewCount: m.review_count ?? 0,
            } as MenuItem;
          });

        setAlternatives(filtered);
      } catch (e) {
        console.error("Failed to fetch alternatives:", e);
      }
    }
    void fetchAlternatives();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item.id, hasMismatch]);

  if (alerts.length === 0) return null;

  const dangerAlerts = alerts.filter(a => a.type === "danger");
  const warningAlerts = alerts.filter(a => a.type === "warning");
  const tipAlerts = alerts.filter(a => a.type === "tip");

  return (
    <div className="space-y-4">

      {/* DANGER block — full-width prominent */}
      {dangerAlerts.length > 0 && (
        <div className="rounded-2xl border border-red-500/40 bg-gradient-to-br from-red-950/40 to-red-900/20 overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 bg-red-500/10 border-b border-red-500/20">
            <ShieldAlert className="w-5 h-5 text-red-400 shrink-0" />
            <span className="font-bold text-red-300 text-sm uppercase tracking-wider">Health Warning</span>
          </div>
          <div className="p-4 space-y-3">
            {dangerAlerts.map((alert, i) => (
              <div key={i} className="space-y-1">
                <p className="font-bold text-red-300 text-sm">{alert.title}</p>
                <p className="text-xs text-red-200/70 leading-relaxed">{alert.message}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WARNING chips */}
      {warningAlerts.map((alert, i) => (
        <div key={i} className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
          <Activity className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-amber-300 font-bold text-xs">{alert.title}</p>
            <p className="text-amber-200/70 text-xs mt-0.5 leading-relaxed">{alert.message}</p>
          </div>
        </div>
      ))}

      {/* TIP chips */}
      {tipAlerts.map((alert, i) => (
        <div key={i} className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
          <Heart className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-emerald-300 font-bold text-xs">{alert.title}</p>
            <p className="text-emerald-200/70 text-xs mt-0.5 leading-relaxed">{alert.message}</p>
          </div>
        </div>
      ))}

      {/* Cross-Kitchen Alternatives */}
      {alternatives.length > 0 && (
        <div className="pt-1">
          <div className="flex items-center gap-2 mb-3">
            <Lightbulb className="w-4 h-4 text-brand-400" />
            <p className="text-xs font-bold text-brand-300 uppercase tracking-wider">Healthier Alternatives from Other Kitchens</p>
          </div>
          <div className="space-y-2">
            {alternatives.map((alt) => (
              <Link
                key={alt.id}
                to={`/food/${alt.id}`}
                className="flex items-center gap-3 p-3 bg-white/5 hover:bg-brand-500/10 rounded-xl border border-white/5 hover:border-brand-500/30 transition-all group"
              >
                <img
                  src={alt.imageUrl}
                  alt={alt.name}
                  className="w-12 h-12 rounded-lg object-cover border border-white/10 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{alt.name}</p>
                  <p className="text-[10px] text-stone-400 truncate">{alt.kitchenName}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-bold text-emerald-400">{alt.nutritionSummary.calories} kcal</span>
                    <span className="text-[10px] text-stone-500">•</span>
                    <span className="text-[10px] font-bold text-blue-400">{alt.nutritionSummary.proteinG}g protein</span>
                    {alt.nutritionSummary.sodiumMg < 400 && (
                      <>
                        <span className="text-[10px] text-stone-500">•</span>
                        <span className="text-[10px] font-bold text-amber-400">Low sodium</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <p className="text-sm font-bold text-white">₹{alt.price}</p>
                  <ArrowRight className="w-4 h-4 text-stone-600 group-hover:text-brand-400 group-hover:translate-x-0.5 transition-all" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
