import React, { useState } from "react";
import { Check, Shield, Star, Zap, Loader2 } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { useNavigate } from "react-router-dom";

const PLANS = [
  {
    id: "free",
    name: "Standard",
    price: 0,
    features: ["Health Alerts", "Verified Kitchens", "Basic Support"],
    icon: Shield,
    color: "stone"
  },
  {
    id: "premium",
    name: "HomeBite Plus",
    price: 199,
    features: ["Priority Delivery", "Detailed DNA Analytics", "Zero Delivery Fees", "Advanced Health Engine"],
    icon: Zap,
    color: "brand",
    popular: true
  },
  {
    id: "family",
    name: "Family Pack",
    price: 499,
    features: ["Up to 4 Profiles", "All Premium Features", "Bulk Order Discounts", "Monthly Health Report"],
    icon: Star,
    color: "emerald"
  }
];

// Helper to load Razorpay SDK dynamically
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function SubscriptionPage() {
  const { user, refreshAuth } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<string | null>(null);
  const [successPlan, setSuccessPlan] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubscribe = async (plan: typeof PLANS[0]) => {
    if (!user) {
      navigate("/auth");
      return;
    }
    
    setLoading(plan.id);
    setErrorMsg(null);

    try {
      // Free / Standard Plan Update directly
      if (plan.price === 0) {
        const { error: dbError } = await supabase
          .from("users")
          .update({ subscription_plan: plan.id })
          .eq("id", user.id);

        if (dbError) throw dbError;
        await refreshAuth();
        setSuccessPlan(plan.name);
        setLoading(null);
        return;
      }

      // Paid Subscription: Load Razorpay
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        throw new Error("Razorpay SDK failed to load. Are you connected to the internet?");
      }

      const options = {
        key: "rzp_test_5gT98j3h2L5p8W", // Test Key
        amount: plan.price * 100, // Amount in paise
        currency: "INR",
        name: "HomeBite",
        description: `Upgrade to ${plan.name} subscription`,
        image: "https://i.ibb.co/hZ27H29/logo-bite.png", // Fallback branded image
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.defaultPhone || "9999999999",
        },
        theme: {
          color: "#e96e26", // Logo's Orange theme
        },
        handler: async (response: any) => {
          setLoading(plan.id);
          try {
            // Payment success handler - save to database
            const { error: dbError } = await supabase
              .from("users")
              .update({ 
                subscription_plan: plan.id,
              })
              .eq("id", user.id);

            if (dbError) throw dbError;

            // Trigger sync of session context
            await refreshAuth();
            setSuccessPlan(plan.name);
          } catch (err: any) {
            setErrorMsg(err.message || "Failed to update subscription in account.");
          } finally {
            setLoading(null);
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(null);
          }
        }
      };

      const razorpay = new (window as any).Razorpay(options);
      razorpay.open();
    } catch (err: any) {
      setErrorMsg(err.message || "Something went wrong. Please try again.");
      setLoading(null);
    }
  };

  if (successPlan) {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto text-center py-20 space-y-6 animate-fade-up">
          <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto shadow-glow">
            <Zap className="w-10 h-10 text-emerald-400 fill-emerald-400" />
          </div>
          <h1 className="font-display text-4xl font-bold text-white tracking-tight">You are Pro!</h1>
          <p className="text-stone-400">
            Welcome to the <strong>{successPlan}</strong> plan. Your customized HomeBite wellness journey starts right now!
          </p>
          <button onClick={() => navigate("/home")} className="btn-primary w-full py-4 font-bold uppercase tracking-widest text-xs">
            Start Exploring
          </button>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-5xl mx-auto py-10">
        <div className="text-center mb-16 space-y-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#e96e26]/10 text-[#e96e26] border border-[#e96e26]/20">
            👑 HomeBite Membership
          </div>
          <h1 className="font-display text-4xl md:text-5xl font-extrabold text-white tracking-tight">Choose Your Health Journey</h1>
          <p className="text-stone-400 max-w-xl mx-auto text-sm leading-relaxed">
            Unlock advanced AI recommendations, zero delivery fees, and priority access to the best home kitchens.
          </p>
        </div>

        {errorMsg && (
          <div className="max-w-md mx-auto mb-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-sm font-semibold text-center">
            {errorMsg}
          </div>
        )}

        <div className="grid md:grid-cols-3 gap-8">
          {PLANS.map((plan) => {
            const isCurrentPlan = user?.subscription_plan === plan.id;
            return (
              <div 
                key={plan.id} 
                className={`glass-card p-8 flex flex-col relative overflow-hidden transition-all duration-500 hover:-translate-y-2 hover:shadow-card-hover ${
                  plan.popular ? "ring-2 ring-brand-500/50 scale-105 z-10 bg-white/[0.04]" : "bg-white/[0.02]"
                }`}
              >
                {plan.popular && (
                  <div className="absolute top-0 right-0 bg-brand-500 text-stone-950 text-[10px] font-extrabold uppercase tracking-widest px-3 py-1 rounded-bl-xl">
                    Most Popular
                  </div>
                )}
                
                <div className="mb-8">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                    plan.color === 'brand' ? 'bg-brand-500/20 text-[#e96e26]' : 
                    plan.color === 'emerald' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-white/10 text-stone-400'
                  }`}>
                    <plan.icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-extrabold text-white mb-2 tracking-tight">{plan.name}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-4xl font-display font-bold text-white">₹{plan.price}</span>
                    <span className="text-stone-500 text-xs font-semibold">/month</span>
                  </div>
                </div>

                <div className="flex-1 space-y-4 mb-8">
                  {plan.features.map((f, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3 text-emerald-400" />
                      </div>
                      <span className="text-sm text-stone-300">{f}</span>
                    </div>
                  ))}
                </div>

                <button 
                  onClick={() => handleSubscribe(plan)}
                  disabled={loading !== null || isCurrentPlan}
                  className={`w-full py-4 rounded-xl font-bold uppercase tracking-widest text-xs transition-all ${
                    isCurrentPlan 
                      ? "bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 cursor-default"
                      : plan.popular ? "btn-primary shadow-glow" : "btn-secondary"
                  }`}
                >
                  {loading === plan.id ? (
                    <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                  ) : isCurrentPlan ? (
                    "Active Plan"
                  ) : (
                    "Choose Plan"
                  )}
                </button>
              </div>
            );
          })}
        </div>
        
        <p className="text-center text-xs text-stone-500 mt-12 max-w-lg mx-auto leading-relaxed">
          Subscriptions are billed monthly. You can cancel anytime. Our payment processing is secured by bank-grade encryption in partnership with Razorpay.
        </p>
      </div>
    </PageWrapper>
  );
}
