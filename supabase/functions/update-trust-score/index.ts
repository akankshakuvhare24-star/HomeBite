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
    const { kitchen_id } = await req.json()
    
    if (!kitchen_id) {
      return new Response(JSON.stringify({ error: "Missing kitchen_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      })
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Simulate trust score calculation metrics
    const deliveryAccuracy = Math.floor(Math.random() * 10) + 90;
    const hygieneCompliance = Math.floor(Math.random() * 10) + 90;
    const orderConsistency = Math.floor(Math.random() * 10) + 90;
    const sentimentScore = Math.floor(Math.random() * 10) + 90;
    const responseTimeScore = Math.floor(Math.random() * 10) + 90;
    
    const overallScore = Math.round(
      (deliveryAccuracy + hygieneCompliance + orderConsistency + sentimentScore + responseTimeScore) / 5
    );

    const { data, error } = await supabaseClient
      .from('kitchen_trust_scores')
      .upsert({ 
        kitchen_id, 
        score: overallScore, 
        delivery_accuracy: deliveryAccuracy, 
        hygiene_compliance: hygieneCompliance, 
        order_consistency: orderConsistency,
        sentiment_score: sentimentScore,
        response_time_score: responseTimeScore
      })
      .select()

    if (error) throw error;

    return new Response(
      JSON.stringify({ data }),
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
