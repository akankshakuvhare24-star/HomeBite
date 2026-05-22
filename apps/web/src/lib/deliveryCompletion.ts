import { supabase } from "./supabase";

type DeliveryCompletionResult = {
  orderId: string;
  customerUserId: string | null;
};

function readNumber(value: unknown): number {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildMacroProfile(items: any[]) {
  const totals = items.reduce(
    (acc, item) => {
      const quantity = readNumber(item.quantity) || 1;
      const nutrition = item.menu_items?.nutrition_fingerprint ?? {};
      acc.calories += readNumber(nutrition.calories) * quantity;
      acc.proteinG += readNumber(nutrition.proteinG) * quantity;
      acc.carbG += readNumber(nutrition.carbG) * quantity;
      acc.fatG += readNumber(nutrition.fatG) * quantity;
      acc.fiberG += readNumber(nutrition.fiberG) * quantity;
      acc.sodiumMg += readNumber(nutrition.sodiumMg) * quantity;
      return acc;
    },
    { calories: 0, proteinG: 0, carbG: 0, fatG: 0, fiberG: 0, sodiumMg: 0 }
  );

  const macroCalories = totals.proteinG * 4 + totals.carbG * 4 + totals.fatG * 9;

  return {
    totals,
    macroRatio: {
      protein_pct: macroCalories > 0 ? Math.round(((totals.proteinG * 4) / macroCalories) * 100) : 0,
      carb_pct: macroCalories > 0 ? Math.round(((totals.carbG * 4) / macroCalories) * 100) : 0,
      fat_pct: macroCalories > 0 ? Math.round(((totals.fatG * 9) / macroCalories) * 100) : 0
    }
  };
}

export async function updateCustomerProfileAfterDelivery(orderId: string): Promise<DeliveryCompletionResult> {
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(`
      id,
      user_id,
      delivered_at,
      order_items (
        quantity,
        menu_items (
          name,
          category,
          dietary_tags,
          nutrition_fingerprint
        )
      )
    `)
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) throw orderError;
  if (!order) throw new Error("Order not found after delivery confirmation.");

  const userId = (order as any).user_id as string | null;
  if (!userId) return { orderId, customerUserId: null };

  const items = ((order as any).order_items ?? []) as any[];
  const { totals, macroRatio } = buildMacroProfile(items);
  const deliveredAt = (order as any).delivered_at ?? new Date().toISOString();

  const { data: existingDna } = await supabase
    .from("meal_dna_profiles")
    .select("dna_profile, health_goal_alignment_score")
    .eq("user_id", userId)
    .maybeSingle();

  const existingProfile =
    existingDna?.dna_profile && typeof existingDna.dna_profile === "object"
      ? (existingDna.dna_profile as Record<string, unknown>)
      : {};

  const dishNames = items.map((item) => item.menu_items?.name).filter(Boolean);
  const categories = items.map((item) => item.menu_items?.category).filter(Boolean);
  const dietaryTags = [
    ...new Set(items.flatMap((item) => {
      const tags = item.menu_items?.dietary_tags;
      return Array.isArray(tags) ? tags : [];
    }))
  ];

  const { data: healthProfile } = await supabase
    .from("health_profiles")
    .select("dietary_preferences")
    .eq("user_id", userId)
    .maybeSingle();

  if (healthProfile) {
    const currentPrefs = Array.isArray(healthProfile.dietary_preferences)
      ? healthProfile.dietary_preferences
      : [];
    const mergedPrefs = [...new Set([...currentPrefs, ...dietaryTags])];

    await supabase
      .from("health_profiles")
      .update({
        dietary_preferences: mergedPrefs,
        updated_at: deliveredAt
      })
      .eq("user_id", userId);
  }

  const updatedDnaProfile = {
    ...existingProfile,
    macronutrient_ratio: macroRatio,
    avg_calorie_band: Math.round(totals.calories || readNumber(existingProfile.avg_calorie_band)),
    fiber_score: Math.min(100, Math.round(totals.fiberG * 10)),
    sodium_level: totals.sodiumMg > 900 ? "high" : totals.sodiumMg > 450 ? "medium" : "low",
    last_delivered_order_id: orderId,
    last_delivered_at: deliveredAt,
    recent_order_summary: {
      dish_names: dishNames,
      categories,
      dietary_tags: dietaryTags,
      nutrition_totals: totals
    }
  };

  const { error: dnaError } = await supabase.from("meal_dna_profiles").upsert(
    {
      user_id: userId,
      dna_profile: updatedDnaProfile,
      health_goal_alignment_score: existingDna?.health_goal_alignment_score ?? 100
    },
    { onConflict: "user_id" }
  );

  if (dnaError) throw dnaError;

  await supabase.functions.invoke("update-meal-dna", {
    body: { user_id: userId }
  }).catch((err) => {
    console.warn("Could not refresh meal DNA edge function after delivery:", err);
  });

  try {
    await supabase.from("notifications").insert({
      user_id: userId,
      type: "delivered",
      payload: {
        order_id: orderId,
        delivered_at: deliveredAt,
        message: "Your order has been delivered and your Meal DNA history was updated."
      }
    });
  } catch {
    // Notification failure should not block delivery completion.
  }

  return { orderId, customerUserId: userId };
}

export async function completeDeliveryByVerificationToken(token: string): Promise<DeliveryCompletionResult> {
  const { data: verification, error: verificationError } = await supabase
    .from("delivery_verifications")
    .update({ status: "verified", verified_at: new Date().toISOString() })
    .eq("verification_qr_token", token)
    .eq("status", "pending")
    .select("order_id")
    .maybeSingle();

  if (verificationError || !verification) {
    throw new Error("Verification failed. This QR may be invalid or already used.");
  }

  const deliveredAt = new Date().toISOString();
  const { error: orderError } = await supabase
    .from("orders")
    .update({ status: "delivered", delivered_at: deliveredAt })
    .eq("id", verification.order_id);

  if (orderError) throw orderError;

  return updateCustomerProfileAfterDelivery(verification.order_id);
}
