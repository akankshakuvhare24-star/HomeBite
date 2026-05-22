import { supabase } from "./supabase";

export async function recalculateKitchenTrust(kitchenId: string) {
  try {
    // 1. Get all reviews for this kitchen
    const { data: reviews } = await supabase
      .from("reviews")
      .select("rating")
      .eq("kitchen_id", kitchenId);

    // 2. Get delivery verification stats
    const { data: verifications } = await supabase
      .from("delivery_verifications")
      .select("status, orders!inner(kitchen_id)")
      .eq("orders.kitchen_id", kitchenId);

    // 3. Compute Sentiment (Average Rating * 20 for 100-scale)
    const avgRating = reviews && reviews.length > 0 
      ? reviews.reduce((acc, r: { rating: number }) => acc + r.rating, 0) / reviews.length 
      : 4.5;
    const sentimentScore = Math.min(100, avgRating * 20);

    // 4. Compute Delivery Accuracy
    const totalVerif = verifications?.length || 0;
    const successVerif = verifications?.filter((v: any) => v.status === "verified").length || 0;
    const deliveryScore = totalVerif > 0 ? (successVerif / totalVerif) * 100 : 95;

    // 5. Overall Weighted Score
    // 40% Sentiment, 30% Delivery, 20% Hygiene (Static for now), 10% Consistency
    const hygieneScore = 90; 
    const consistencyScore = 85;
    
    const overallScore = Math.round(
      (sentimentScore * 0.4) + 
      (deliveryScore * 0.3) + 
      (hygieneScore * 0.2) + 
      (consistencyScore * 0.1)
    );

    // 6. Update the DB
    const { error } = await supabase
      .from("kitchen_trust_scores")
      .upsert({
        kitchen_id: kitchenId,
        score: overallScore,
        sentiment_score: Math.round(sentimentScore),
        delivery_accuracy: Math.round(deliveryScore),
        hygiene_compliance: hygieneScore,
        order_consistency: consistencyScore,
        response_time_score: 88,
        updated_at: new Date().toISOString()
      }, { onConflict: "kitchen_id" });

    if (error) throw error;
    
    return overallScore;
  } catch (err) {
    console.error("Trust computation failed:", err);
    return null;
  }
}
