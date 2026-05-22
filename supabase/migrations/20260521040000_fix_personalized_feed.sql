-- Migration: Fix get_personalized_feed RPC function and add kitchen_is_open status

DROP FUNCTION IF EXISTS public.get_personalized_feed(uuid);

CREATE OR REPLACE FUNCTION public.get_personalized_feed(requesting_user_id uuid)
RETURNS TABLE(
  menu_item_id uuid,
  kitchen_id uuid,
  kitchen_name text,
  trust_tier text,
  name text,
  description text,
  price_inr numeric,
  qr_public_url text,
  category text,
  dietary_tags jsonb,
  prep_time_min integer,
  calories numeric,
  protein_g numeric,
  match_score numeric,
  kitchen_is_open boolean
) AS $$
DECLARE
  dna_protein_pct NUMERIC;
  dna_carb_pct NUMERIC;
  dna_fat_pct NUMERIC;
  has_dna BOOLEAN := false;
  user_allergies text[];
  user_diets text[];
BEGIN
  -- Get user DNA if available
  IF requesting_user_id IS NOT NULL THEN
    SELECT protein_pct, carb_pct, fat_pct INTO dna_protein_pct, dna_carb_pct, dna_fat_pct
    FROM meal_dna_profiles
    WHERE user_id = requesting_user_id;
    
    IF FOUND THEN
      has_dna := true;
    END IF;

    SELECT allergies, dietary_preferences INTO user_allergies, user_diets
    FROM health_profiles
    WHERE user_id = requesting_user_id;
  END IF;

  RETURN QUERY
  SELECT 
    mi.id as menu_item_id,
    hk.id as kitchen_id,
    hk.kitchen_name,
    'elite'::text as trust_tier, -- Dynamically using elite for now since trust_tier was removed from home_kitchens
    mi.name,
    mi.description,
    mi.price_inr,
    mi.qr_public_url,
    mi.category,
    mi.dietary_tags,
    mi.prep_time_min,
    (mi.nutrition_fingerprint->>'calories')::numeric as calories,
    (mi.nutrition_fingerprint->>'proteinG')::numeric as protein_g,
    -- Calculate match score
    CASE 
      WHEN has_dna AND (mi.nutrition_fingerprint->>'calories')::numeric > 0 THEN
        -- Calculate absolute distance between item macros and DNA macros (lower is better)
        (
          ABS(dna_protein_pct - ((mi.nutrition_fingerprint->>'proteinG')::numeric * 4 / (mi.nutrition_fingerprint->>'calories')::numeric * 100)) +
          ABS(dna_carb_pct - ((mi.nutrition_fingerprint->>'carbG')::numeric * 4 / (mi.nutrition_fingerprint->>'calories')::numeric * 100)) +
          ABS(dna_fat_pct - ((mi.nutrition_fingerprint->>'fatG')::numeric * 9 / (mi.nutrition_fingerprint->>'calories')::numeric * 100))
        )
      ELSE 
        100.0
    END as match_score,
    hk.is_open as kitchen_is_open
  FROM menu_items mi
  JOIN home_kitchens hk ON hk.id = mi.kitchen_id
  WHERE hk.approval_status = 'approved' AND mi.availability_count > 0
  AND (
    user_allergies IS NULL 
    OR array_length(user_allergies, 1) IS NULL
    OR NOT (
      EXISTS (
        SELECT 1 FROM jsonb_array_elements_text(mi.allergen_flags_display) as a
        WHERE a = ANY(user_allergies)
      )
    )
  )
  AND (
    user_diets IS NULL
    OR array_length(user_diets, 1) IS NULL
    OR (
      -- If user is vegan, ensure item is vegan
      ('vegan' != ANY(user_diets) OR mi.dietary_tags ? 'vegan') AND
      -- If user is vegetarian, ensure item is vegetarian or vegan
      ('vegetarian' != ANY(user_diets) OR mi.dietary_tags ? 'vegetarian' OR mi.dietary_tags ? 'vegan')
    )
  )
  ORDER BY match_score ASC, mi.created_at DESC
  LIMIT 50;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
