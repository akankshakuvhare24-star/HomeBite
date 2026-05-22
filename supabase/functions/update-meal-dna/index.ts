import { serve } from "https://deno.land/std@0.177.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { user_id } = await req.json()
    
    if (!user_id) {
      return new Response(JSON.stringify({ error: "Missing user_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // 1. Fetch the user's health profile
    const { data: hp, error: hpError } = await supabaseClient
      .from('health_profiles')
      .select('dietary_preferences, conditions, activity_level, age, weight_kg')
      .eq('user_id', user_id)
      .maybeSingle()

    if (hpError) throw hpError

    // 2. Compute macronutrient ratios based on dietary preferences
    const diets = hp?.dietary_preferences ?? []
    const isKeto = diets.includes('keto')
    const isVegan = diets.includes('vegan')
    const isVegetarian = diets.includes('vegetarian')

    const proteinPct = isKeto ? 30 : isVegan ? 20 : 25
    const carbPct = isKeto ? 5 : 50
    const fatPct = isKeto ? 65 : isVegan ? 30 : 25

    // 3. Compute calorie band from weight and activity
    const weight = hp?.weight_kg ?? 70
    const activityMultiplier = hp?.activity_level === 'high' ? 1.7
      : hp?.activity_level === 'moderate' ? 1.55
      : 1.3
    const bmr = 10 * weight + 625 // simplified Mifflin-St Jeor
    const avgCalorieBand = Math.round(bmr * activityMultiplier / 100) * 100

    // 4. Spice affinity (default medium)
    const spiceAffinity = 'medium'

    // 5. Cuisine affinities (defaults; a real system would learn from orders)
    const cuisineAffinities: Record<string, number> = {
      'North Indian': 70,
      'South Indian': 70,
    }
    if (isVegan || isVegetarian) {
      cuisineAffinities['Salads & Bowls'] = 60
    }

    // 6. Health goal alignment score
    const conditions = hp?.conditions ?? []
    const alignmentScore = conditions.length === 0 ? 100 : Math.max(60, 100 - conditions.length * 8)

    const dnaProfile = {
      macronutrient_ratio: {
        protein_pct: proteinPct,
        carb_pct: carbPct,
        fat_pct: fatPct,
      },
      avg_calorie_band: avgCalorieBand,
      spice_affinity: spiceAffinity,
      cuisine_affinities: cuisineAffinities,
    }

    // 7. Upsert into meal_dna_profiles
    const { data, error } = await supabaseClient
      .from('meal_dna_profiles')
      .upsert({
        user_id,
        dna_profile: dnaProfile,
        health_goal_alignment_score: alignmentScore,
      }, { onConflict: 'user_id' })
      .select()

    if (error) throw error

    return new Response(
      JSON.stringify({ message: "Meal DNA updated successfully", data }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    )
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : "Unknown error";
    return new Response(JSON.stringify({ error: errorMsg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    })
  }
})
