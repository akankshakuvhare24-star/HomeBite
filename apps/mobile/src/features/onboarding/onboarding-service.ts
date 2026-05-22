import type { OnboardingState } from "../../types/onboarding";
import { supabase } from "../../lib/supabase";

export async function persistOnboarding(userAuthId: string, state: OnboardingState): Promise<void> {
  const { data: existingUser, error: existingUserError } = await supabase
    .from("users")
    .select("id")
    .eq("auth_user_id", userAuthId)
    .maybeSingle();

  if (existingUserError) throw existingUserError;

  let userId = existingUser?.id;

  if (!userId) {
    const { data: createdUser, error: userError } = await supabase
      .from("users")
      .insert({
        auth_user_id: userAuthId,
        full_name: state.account.fullName,
        role: "customer"
      })
      .select("id")
      .single();

    if (userError) throw userError;
    userId = createdUser.id;
  }

  const { error: healthError } = await supabase.from("health_profiles").upsert(
    {
      user_id: userId,
      age: state.health.age,
      weight_kg: state.health.weightKg,
      activity_level: state.health.activityLevel,
      conditions: state.health.conditions,
      dietary_preferences: state.dietary.preferences
    },
    { onConflict: "user_id" }
  );

  if (healthError) throw healthError;

  const dnaProfile = {
    macronutrient_ratio: {
      protein_pct: state.mealDna.preferredProteinPct,
      carb_pct: state.mealDna.preferredCarbPct,
      fat_pct: state.mealDna.preferredFatPct
    },
    avg_calorie_band: state.mealDna.avgCalories,
    flavor_affinity: {
      spicy: state.mealDna.preferredSpiceLevel === "spicy" ? 0.9 : 0.3,
      mild: state.mealDna.preferredSpiceLevel === "mild" ? 0.9 : 0.3
    },
    low_sodium_preference: state.mealDna.lowSodiumPreference
  };

  const { error: dnaError } = await supabase.from("meal_dna_profiles").upsert(
    {
      user_id: userId,
      dna_profile: dnaProfile,
      health_goal_alignment_score: 50
    },
    { onConflict: "user_id" }
  );

  if (dnaError) throw dnaError;
}
