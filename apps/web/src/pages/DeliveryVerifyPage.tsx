import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { CheckCircle2, XCircle, Loader2, QrCode, ShieldCheck, ChevronDown, ChevronUp, Beaker, AlertTriangle, PackageCheck } from "lucide-react";
import { supabase } from "../lib/supabase";
import { completeDeliveryByVerificationToken } from "../lib/deliveryCompletion";

type OrderDetails = {
  id: string;
  status: string;
  recipient_name: string;
  total_amount_inr: number;
  items: {
    quantity: number;
    name: string;
    nutrition_fingerprint: any;
    ingredients: { ingredient_name: string; allergen_flags?: string[] }[];
  }[];
};

export function DeliveryVerifyPage() {
  const { token } = useParams<{ token: string }>();
  const [status, setStatus] = useState<"loading" | "ready" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);
  const [expandedItem, setExpandedItem] = useState<number | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  useEffect(() => {
    async function fetchOrderDetails() {
      if (!token) return;
      try {
        // Deep select using PostgREST syntax
        const { data, error } = await supabase
          .from("delivery_verifications")
          .select(`
            status,
            order_id,
            orders (
              status,
              recipient_name,
              total_amount_inr,
              order_items (
                quantity,
                menu_items (
                  name,
                  nutrition_fingerprint,
                  ingredient_metadata (
                    ingredient_name,
                    sourcing_region,
                    supplier_name,
                    allergen_flags
                  )
                )
              )
            )
          `)
          .eq("verification_qr_token", token)
          .maybeSingle();

        if (error) throw error;
        if (!data || data.status !== "pending") {
          setStatus("error");
          setMessage("This QR code is invalid, already used, or the order is not pending verification.");
          return;
        }

        const orderData = data.orders as any;
        const items = orderData.order_items.map((oi: any) => ({
          quantity: oi.quantity,
          name: oi.menu_items.name,
          nutrition_fingerprint: oi.menu_items.nutrition_fingerprint,
          ingredients: oi.menu_items.ingredient_metadata || [],
        }));

        setOrderDetails({
          id: data.order_id,
          status: orderData.status,
          recipient_name: orderData.recipient_name,
          total_amount_inr: orderData.total_amount_inr,
          items,
        });
        setStatus("ready");
      } catch (err) {
        console.error(err);
        setStatus("error");
        setMessage("Failed to load order details.");
      }
    }
    fetchOrderDetails();
  }, [token]);

  const handleConfirmDelivery = async () => {
    if (!token) return;
    setIsConfirming(true);

    try {
      await completeDeliveryByVerificationToken(token);

      setStatus("success");
      setMessage("Delivery confirmed successfully. The customer order, history, and Meal DNA have been updated.");
    } catch (err: any) {
      console.error(err);
      setStatus("error");
      setMessage(err.message || "An error occurred during verification.");
    } finally {
      setIsConfirming(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center px-4">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center px-4 py-8">
      <div className="max-w-md w-full space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-brand-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <QrCode className="w-8 h-8 text-brand-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Delivery Verification</h1>
          {status === "ready" && orderDetails && (
            <div className="flex items-center justify-center gap-2 text-emerald-400 bg-emerald-500/10 py-2 px-4 rounded-full w-fit mx-auto border border-emerald-500/20">
              <ShieldCheck className="w-5 h-5" />
              <span className="font-semibold text-sm">Order placed by {orderDetails.recipient_name}</span>
            </div>
          )}
        </div>

        {/* Order Details */}
        {status === "ready" && orderDetails && (
          <div className="space-y-4">
            <div className="glass-card p-5 space-y-4 border-emerald-500/20">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/20 flex items-center justify-center">
                  <PackageCheck className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Verification Flashcard</p>
                  <h2 className="text-lg font-bold text-white mt-0.5">Order #{orderDetails.id.split("-")[0]}</h2>
                  <p className="text-xs text-stone-400 mt-1">Customer: {orderDetails.recipient_name || "Customer"}</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-full">
                  Match QR
                </span>
              </div>

              <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 flex gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-amber-100/80 leading-relaxed">
                  Driver and customer should compare this card with the package before confirming delivery.
                </p>
              </div>
            </div>

            <h2 className="text-lg font-semibold text-white px-1">Order Items</h2>
            {orderDetails.items.map((item, idx) => (
              <div key={idx} className="glass-card overflow-hidden">
                <div 
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-colors"
                  onClick={() => setExpandedItem(expandedItem === idx ? null : idx)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-brand-500/10 rounded-lg flex items-center justify-center text-brand-400 font-bold">
                      {item.quantity}x
                    </div>
                    <span className="font-medium text-white">{item.name}</span>
                  </div>
                  {expandedItem === idx ? (
                    <ChevronUp className="w-5 h-5 text-stone-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-stone-400" />
                  )}
                </div>

                {expandedItem === idx && (
                  <div className="p-4 pt-0 border-t border-white/5 space-y-4 bg-white/[0.02]">
                    {/* Macros */}
                    <div className="mt-4">
                      <p className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                        <Beaker className="w-3.5 h-3.5" /> Nutritional Macros
                      </p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-surface-900 rounded-lg p-2 text-center border border-white/5">
                          <p className="text-[10px] text-stone-500 uppercase">Cal</p>
                          <p className="font-bold text-brand-400">{item.nutrition_fingerprint?.calories || 0}</p>
                        </div>
                        <div className="flex-1 bg-surface-900 rounded-lg p-2 text-center border border-white/5">
                          <p className="text-[10px] text-stone-500 uppercase">Pro</p>
                          <p className="font-bold text-emerald-400">{item.nutrition_fingerprint?.proteinG || 0}g</p>
                        </div>
                        <div className="flex-1 bg-surface-900 rounded-lg p-2 text-center border border-white/5">
                          <p className="text-[10px] text-stone-500 uppercase">Carb</p>
                          <p className="font-bold text-blue-400">{item.nutrition_fingerprint?.carbG || 0}g</p>
                        </div>
                        <div className="flex-1 bg-surface-900 rounded-lg p-2 text-center border border-white/5">
                          <p className="text-[10px] text-stone-500 uppercase">Fat</p>
                          <p className="font-bold text-amber-400">{item.nutrition_fingerprint?.fatG || 0}g</p>
                        </div>
                      </div>
                    </div>

                    {/* Ingredients */}
                    <div>
                      <p className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-2">Verified Ingredients</p>
                      <div className="flex flex-wrap gap-1.5">
                        {item.ingredients && item.ingredients.length > 0 ? (
                          item.ingredients.map((ing, i) => (
                            <span key={i} className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-xs text-stone-300">
                              {ing.ingredient_name}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-stone-500 italic">No ingredients listed</span>
                        )}
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-2">Allergy Check</p>
                      <div className="flex flex-wrap gap-1.5">
                        {item.ingredients.flatMap((ing) => ing.allergen_flags ?? []).length > 0 ? (
                          [...new Set(item.ingredients.flatMap((ing) => ing.allergen_flags ?? []))].map((allergen) => (
                            <span key={allergen} className="px-2 py-1 bg-red-500/10 border border-red-500/20 rounded-md text-xs text-red-300">
                              {allergen}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-1 rounded-md">
                            No listed allergens
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}

            <button
              onClick={handleConfirmDelivery}
              disabled={isConfirming}
              className="btn-primary w-full py-4 text-lg font-bold mt-8 flex justify-center items-center gap-2"
            >
              {isConfirming ? (
                <Loader2 className="w-6 h-6 animate-spin" />
              ) : (
                "✓ Confirm Delivery"
              )}
            </button>
          </div>
        )}

        {status === "success" && (
          <div className="glass-card p-8 text-center space-y-4 animate-fade-in">
            <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Delivery Verified</h2>
            <p className="text-stone-400">{message}</p>
          </div>
        )}

        {status === "error" && (
          <div className="glass-card p-8 text-center space-y-4 animate-fade-in">
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto">
              <XCircle className="w-10 h-10 text-red-400" />
            </div>
            <h2 className="text-xl font-bold text-white">Verification Failed</h2>
            <p className="text-stone-400">{message}</p>
          </div>
        )}

        <div className="text-center pt-4">
          <Link to="/" className="text-sm text-stone-500 hover:text-stone-300 transition-colors">
            Go to HomeBite Dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}
