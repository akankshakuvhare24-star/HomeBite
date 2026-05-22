import React, { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Star, MessageSquare, Loader2, CheckCircle2 } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { recalculateKitchenTrust } from "../lib/trust";

export function ReviewPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0 || !orderId || !user) return;

    setIsSubmitting(true);
    
    // Get kitchen_id from the order first
    const { data: order } = await supabase
      .from("orders")
      .select("kitchen_id")
      .eq("id", orderId)
      .single();

    if (order) {
      const { error } = await supabase.from("reviews").insert({
        order_id: orderId,
        user_id: user.id,
        kitchen_id: order.kitchen_id,
        rating,
        comment,
      });

      if (!error) {
        // Try Edge Function first for server-side trust recalculation
        try {
          const { error: fnError } = await supabase.functions.invoke("update-trust-score", {
            body: { kitchen_id: order.kitchen_id },
          });
          if (fnError) throw fnError;
        } catch (edgeFnErr) {
          console.warn("Edge function failed, falling back to local trust calc:", edgeFnErr);
          void recalculateKitchenTrust(order.kitchen_id);
        }
        
        setIsSuccess(true);
        setTimeout(() => navigate("/orders"), 2000);
      }
    }
    setIsSubmitting(false);
  };

  if (isSuccess) {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto py-20 text-center space-y-4">
          <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8 text-emerald-400" />
          </div>
          <h2 className="text-2xl font-bold text-white">Thank you!</h2>
          <p className="text-stone-400">Your review helps our home cooks improve.</p>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-md mx-auto py-10 space-y-8">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-white mb-2">How was the meal?</h1>
          <p className="text-stone-400">Rate your experience with Order #{orderId?.split('-')[0]}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="glass-card p-8 flex flex-col items-center gap-6">
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHover(star)}
                  onMouseLeave={() => setHover(0)}
                  className="p-1 transition-transform active:scale-90"
                >
                  <Star
                    className={`w-10 h-10 transition-colors ${
                      (hover || rating) >= star ? "fill-brand-500 text-brand-500" : "text-stone-600"
                    }`}
                  />
                </button>
              ))}
            </div>
            <p className="text-sm font-semibold text-brand-400 uppercase tracking-widest">
              {rating === 1 && "Poor"}
              {rating === 2 && "Fair"}
              {rating === 3 && "Good"}
              {rating === 4 && "Excellent"}
              {rating === 5 && "Outstanding"}
              {rating === 0 && "Select a rating"}
            </p>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-stone-300 flex items-center gap-2">
              <MessageSquare className="w-4 h-4" /> Your Feedback
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Tell others about the ingredients, preparation, and taste..."
              className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white text-sm focus:outline-none focus:border-brand-500 min-h-[120px] transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={rating === 0 || isSubmitting}
            className="btn-primary w-full py-4 text-base font-bold flex items-center justify-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : "Submit Review"}
          </button>
        </form>
      </div>
    </PageWrapper>
  );
}
