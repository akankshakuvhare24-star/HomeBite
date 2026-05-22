import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useAuth } from "../context/AuthContext";
import { Leaf, Flame, ShieldAlert, Check, Loader2 } from "lucide-react";
import { supabase } from "../lib/supabase";

const DIETS = [
  { id: "vegan", label: "Vegan", icon: Leaf },
  { id: "vegetarian", label: "Vegetarian", icon: Leaf },
  { id: "keto", label: "Keto", icon: Flame },
  { id: "paleo", label: "Paleo", icon: Flame },
];

const ALLERGIES = [
  "Peanuts", "Tree Nuts", "Dairy", "Eggs", "Soy", "Wheat/Gluten", "Shellfish", "Fish"
];

const HEALTH_CONDITIONS = [
  "Diabetic", "Hypertension", "PCOS", "Thyroid", "Celiac Disease"
];

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, refreshAuth } = useAuth();

  const [step, setStep] = useState(1);
  const [selectedDiet, setSelectedDiet] = useState<string | null>(null);
  const [selectedAllergies, setSelectedAllergies] = useState<string[]>([]);
  const [calorieGoal, setCalorieGoal] = useState(2000);
  const [isSaving, setIsSaving] = useState(false);

  if (!user) return <PageWrapper><p className="text-stone-400 p-6">Please sign in first.</p></PageWrapper>;

  const toggleAllergy = (allergy: string) => {
    setSelectedAllergies(prev => 
      prev.includes(allergy) ? prev.filter(a => a !== allergy) : [...prev, allergy]
    );
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // 1. Save Health Profile - check if one exists first
      const { data: existingHp } = await supabase
        .from("health_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      const hpPayload = {
        user_id: user.id,
        dietary_preferences: selectedDiet ? [selectedDiet] : [],
        conditions: selectedAllergies,
        activity_level: "moderate",
        age: 25,
        weight_kg: 70
      };

      if (existingHp) {
        const { error: updateError } = await supabase
          .from("health_profiles")
          .update(hpPayload)
          .eq("user_id", user.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("health_profiles")
          .insert(hpPayload);
        if (insertError) throw insertError;
      }

      // 2. Save Initial Meal DNA (has unique constraint on user_id, so upsert works)
      const { data: existingDna } = await supabase
        .from("meal_dna_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      const dnaPayload = {
        user_id: user.id,
        dna_profile: {
          macronutrient_ratio: {
            protein_pct: selectedDiet === "keto" ? 30 : 25,
            carb_pct: selectedDiet === "keto" ? 5 : 50,
            fat_pct: selectedDiet === "keto" ? 65 : 25
          },
          avg_calorie_band: calorieGoal,
          spice_affinity: "medium",
          cuisine_affinities: { "North Indian": 70, "South Indian": 70 }
        },
        health_goal_alignment_score: 100
      };

      if (existingDna) {
        const { error: updateError } = await supabase
          .from("meal_dna_profiles")
          .update(dnaPayload)
          .eq("user_id", user.id);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from("meal_dna_profiles")
          .insert(dnaPayload);
        if (insertError) throw insertError;
      }

      // 3. Trigger server-side Meal DNA recalculation via Edge Function
      try {
        const { error: fnError } = await supabase.functions.invoke("update-meal-dna", {
          body: { user_id: user.id },
        });
        if (fnError) {
          console.warn("Meal DNA edge function failed (non-blocking):", fnError);
        }
      } catch (edgeFnErr) {
        console.warn("Could not reach update-meal-dna edge function:", edgeFnErr);
      }

      // 4. Refresh Auth State to reflect new data
      try {
        await refreshAuth();
      } catch {
        // Demo mode: refreshAuth fails because there's no real Supabase session.
        // That's fine - the data is saved in the DB and will load on next login.
        console.log("Demo mode: skipping refreshAuth (no Supabase session)");
      }

      // Success
      navigate("/home");
    } catch (err: any) {
      console.error("Failed to save onboarding data:", err);
      alert(`Failed to save: ${err?.message || "Unknown error"}. Please try again.`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageWrapper>
      <div className="max-w-md mx-auto p-6 flex flex-col min-h-[80vh]">
        
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-white mb-2">
            Personalize your DNA
          </h1>
          <p className="text-stone-400">
            Tell us about your preferences so we can tailor the perfect healthy meals for you.
          </p>
        </div>

        {/* Step 1: Diet */}
        {step === 1 && (
          <div className="flex-1 space-y-6 animate-fade-in">
            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Choose your diet</h2>
              <div className="grid grid-cols-2 gap-3">
                {DIETS.map(diet => {
                  const Icon = diet.icon;
                  const isSelected = selectedDiet === diet.id;
                  return (
                    <button
                      key={diet.id}
                      onClick={() => setSelectedDiet(diet.id)}
                      className={`relative p-4 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-300 border ${
                        isSelected 
                          ? 'bg-brand-500/20 border-brand-500 text-brand-400' 
                          : 'bg-stone-900 border-stone-800 text-stone-400 hover:border-stone-700'
                      }`}
                    >
                      <Icon className="w-6 h-6" />
                      <span className="font-medium">{diet.label}</span>
                      {isSelected && (
                        <div className="absolute top-2 right-2 bg-brand-500 rounded-full p-0.5 text-stone-950">
                          <Check className="w-3 h-3" />
                        </div>
                      )}
                    </button>
                  );
                })}
                <button
                  onClick={() => setSelectedDiet('none')}
                  className={`p-4 rounded-2xl flex flex-col items-center justify-center gap-2 transition-all duration-300 border ${
                    selectedDiet === 'none'
                      ? 'bg-brand-500/20 border-brand-500 text-brand-400' 
                      : 'bg-stone-900 border-stone-800 text-stone-400 hover:border-stone-700'
                  }`}
                >
                  <span className="font-medium">No specific diet</span>
                </button>
              </div>
            </div>
            
            <button 
              onClick={() => setStep(2)}
              disabled={!selectedDiet}
              className="w-full btn-primary py-4 rounded-xl disabled:opacity-50 mt-8 font-bold"
            >
              Continue
            </button>
          </div>
        )}

        {/* Step 2: Allergies & Goals */}
        {step === 2 && (
          <div className="flex-1 flex flex-col space-y-8 animate-fade-in">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <ShieldAlert className="text-rose-500 w-5 h-5" />
                <h2 className="text-xl font-semibold text-white">Any allergies?</h2>
              </div>
              <div className="flex flex-wrap gap-2 mb-8">
                {ALLERGIES.map(allergy => (
                  <button
                    key={allergy}
                    onClick={() => toggleAllergy(allergy)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
                      selectedAllergies.includes(allergy)
                        ? 'bg-rose-500/20 border-rose-500 text-rose-400'
                        : 'bg-stone-900 border-stone-800 text-stone-400 hover:border-stone-700'
                    }`}
                  >
                    {allergy}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Leaf className="text-emerald-500 w-5 h-5" />
                <h2 className="text-xl font-semibold text-white">Any health conditions?</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {HEALTH_CONDITIONS.map(condition => (
                  <button
                    key={condition}
                    onClick={() => toggleAllergy(condition)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${
                      selectedAllergies.includes(condition)
                        ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                        : 'bg-stone-900 border-stone-800 text-stone-400 hover:border-stone-700'
                    }`}
                  >
                    {condition}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-xl font-semibold text-white mb-4">Daily Calorie Goal</h2>
              <div className="glass-card p-6">
                <div className="flex justify-between text-brand-400 mb-2 font-display text-2xl font-bold">
                  <span>{calorieGoal}</span>
                  <span className="text-stone-500 text-sm font-sans font-normal self-end mb-1">kcal</span>
                </div>
                <input 
                  type="range" 
                  min="1200" 
                  max="4000" 
                  step="100"
                  value={calorieGoal}
                  onChange={(e) => setCalorieGoal(Number(e.target.value))}
                  className="w-full accent-brand-500 h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-stone-500 text-[10px] mt-2 font-bold uppercase tracking-wider">
                  <span>1200</span>
                  <span>4000</span>
                </div>
              </div>
            </div>

            <div className="mt-auto flex gap-3 pt-8">
              <button 
                onClick={() => setStep(1)}
                className="px-6 py-4 rounded-xl border border-stone-700 text-stone-300 hover:bg-stone-800 transition-colors font-bold"
              >
                Back
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving}
                className="flex-1 btn-primary py-4 rounded-xl flex items-center justify-center gap-2 font-bold"
              >
                {isSaving ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  "Complete Profile"
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
