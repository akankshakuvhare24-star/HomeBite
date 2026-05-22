import React, { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Clock, Star, QrCode, Plus, Minus, Info, Loader2, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { PageWrapper } from "../components/layout/PageWrapper";
import { HealthAlert } from "../components/features/HealthAlert";
import { TrustBadge, TrustBreakdownCard } from "../components/features/TrustBadge";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { supabase } from "../lib/supabase";
import { ALLERGEN_LABELS, DIET_LABELS } from "@homebite/shared";
import type { MenuItem, Kitchen, TrustBreakdown, DietaryPreference, AllergenFlag } from "@homebite/shared";

/**
 * This page fetches the menu item AND its kitchen in a single waterfall-safe
 * approach: we fetch the item first, then use its kitchen_id to fetch the
 * kitchen, all inside one useEffect, avoiding the race condition where
 * useKitchenById receives undefined on first render and gives up.
 */
export function FoodDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { healthProfile, dnaProfile } = useAuth();
  const { items, addItem, removeItem } = useCart();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [kitchen, setKitchen] = useState<(Kitchen & { _trustBreakdown: TrustBreakdown | null }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [ingredientsExpanded, setIngredientsExpanded] = useState(false);

  const cartItem = items.find((i) => i.menuItemId === id);

  useEffect(() => {
    if (!id) { setIsLoading(false); return; }

    async function load() {
      setIsLoading(true);

      // 1. Fetch menu item with kitchen join
      const { data: itemData, error: itemError } = await supabase
        .from("menu_items")
        .select(`*, home_kitchens(kitchen_name, is_open, kitchen_trust_scores(*)), ingredient_metadata(*)`)
        .eq("id", id as string)
        .maybeSingle();

      if (itemError || !itemData) {
        console.error("Failed to fetch menu item:", itemError);
        setIsLoading(false);
        return;
      }

      // Map menu item
      const nf = itemData.nutrition_fingerprint as any ?? {};
      const kitchenJoin = itemData.home_kitchens;
      const scoreRow = Array.isArray(kitchenJoin?.kitchen_trust_scores)
        ? kitchenJoin.kitchen_trust_scores[0]
        : kitchenJoin?.kitchen_trust_scores;

      const mappedItem: MenuItem = {
        id: itemData.id,
        kitchenId: itemData.kitchen_id,
        kitchenName: kitchenJoin?.kitchen_name,
        kitchenIsOpen: kitchenJoin ? (kitchenJoin.is_open ?? true) : true,
        trustScore: scoreRow?.score,
        name: itemData.name,
        description: itemData.description ?? "",
        price: itemData.price_inr,
        imageUrl: itemData.qr_public_url || "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80",
        category: itemData.category ?? "General",
        dietaryTags: (itemData.dietary_tags as DietaryPreference[]) ?? [],
        allergens: (itemData.allergen_flags_display as AllergenFlag[]) ?? [],
        ingredients: Array.isArray(itemData.ingredient_metadata)
          ? itemData.ingredient_metadata.map((i: any) => ({
              id: i.id,
              name: i.ingredient_name,
              sourcingRegion: i.sourcing_region ?? "",
              supplier: i.supplier_name ?? "",
              allergens: i.allergen_flags ?? [],
              preparationMethod: i.preparation_method ?? "",
              nutrition: i.nutritional_values as any,
            }))
          : [],
        nutritionSummary: {
          calories: nf.calories ?? 0,
          proteinG: nf.proteinG ?? 0,
          carbG: nf.carbG ?? 0,
          fatG: nf.fatG ?? 0,
          fiberG: nf.fiberG ?? 0,
          sodiumMg: nf.sodiumMg ?? 0,
        },
        qrToken: itemData.id,
        isAvailable: itemData.availability_count > 0,
        prepTimeMin: itemData.prep_time_min ?? 30,
        rating: itemData.rating ?? 4.5,
        reviewCount: itemData.review_count ?? 0,
      };
      setItem(mappedItem);

      // 2. Fetch kitchen details
      const { data: kitchenData, error: kitchenError } = await supabase
        .from("home_kitchens")
        .select(`*, kitchen_trust_scores(*)`)
        .eq("id", itemData.kitchen_id)
        .maybeSingle();

      if (kitchenError || !kitchenData) {
        console.error("Failed to fetch kitchen:", kitchenError);
        setIsLoading(false);
        return;
      }

      const score = Array.isArray(kitchenData.kitchen_trust_scores)
        ? kitchenData.kitchen_trust_scores[0]
        : kitchenData.kitchen_trust_scores;
      const trustScore = score?.score ?? 0;

      function mapTrustTier(s: number): Kitchen["trustTier"] {
        if (s >= 92) return "elite";
        if (s >= 80) return "trusted";
        return "verified";
      }

      setKitchen({
        id: kitchenData.id,
        ownerId: kitchenData.owner_user_id,
        name: kitchenData.kitchen_name,
        description: kitchenData.description ?? "A HomeBite verified home kitchen.",
        imageUrl: kitchenData.image_url ?? "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80",
        address: kitchenData.address ?? "HomeBite Partner Address",
        city: kitchenData.city,
        trustScore,
        trustTier: mapTrustTier(trustScore),
        totalOrders: 0,
        isVerified: true,
        cuisineTypes: (kitchenData as any).cuisine_types ?? ["Local"],
        openingHours: (kitchenData as any).opening_hours ?? "8am - 8pm",
        fssaiLicense: kitchenData.fssai_license ?? "FSSAI-Verified",
        is_open: kitchenData.is_open,
        _trustBreakdown: score ? {
          kitchenId: kitchenData.id,
          deliveryAccuracy: score.delivery_accuracy ?? 0,
          hygieneCompliance: score.hygiene_compliance ?? 0,
          orderConsistency: score.order_consistency ?? 0,
          feedbackSentiment: score.sentiment_score ?? 0,
          responseTime: score.response_time_score ?? 0,
          overallScore: score.score ?? 0,
          tier: mapTrustTier(score.score ?? 0),
          lastUpdated: score.updated_at ?? new Date().toISOString(),
        } as TrustBreakdown : null,
      });

      setIsLoading(false);
    }

    void load();
  }, [id]);

  if (isLoading) {
    return (
      <PageWrapper>
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      </PageWrapper>
    );
  }

  if (!item) {
    return (
      <PageWrapper>
        <div className="text-center py-20">
          <h2 className="text-xl font-bold text-white mb-2">Item not found.</h2>
          <button onClick={() => navigate("/home")} className="text-brand-400 hover:underline">
            Go back home
          </button>
        </div>
      </PageWrapper>
    );
  }

  const trust = kitchen?._trustBreakdown ?? null;

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto pb-10">
        <button
          onClick={() => navigate(-1)}
          className="btn-ghost mb-4 flex items-center gap-2 -ml-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        {/* Closed kitchen warning banner */}
        {(kitchen?.is_open === false || item.kitchenIsOpen === false) && (
          <div className="bg-red-500/10 border border-red-500/20 backdrop-blur-md rounded-3xl p-5 mb-6 flex items-center gap-4 animate-fade-in">
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center border border-red-500/30">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </span>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-red-300 text-sm tracking-wide">Kitchen is Closed</h3>
              <p className="text-xs text-stone-400 mt-0.5">The kitchen that prepares this dish is currently offline. Ordering and adding to cart have been disabled.</p>
            </div>
          </div>
        )}

        {/* Out of stock warning banner */}
        {item.isAvailable === false && (kitchen?.is_open !== false && item.kitchenIsOpen !== false) && (
          <div className="bg-amber-500/10 border border-amber-500/20 backdrop-blur-md rounded-3xl p-5 mb-6 flex items-center gap-4 animate-fade-in">
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center border border-amber-500/30">
              <div className="h-2 w-2 bg-amber-500 rounded-full" />
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-amber-300 text-sm tracking-wide">Item Out of Stock</h3>
              <p className="text-xs text-stone-400 mt-0.5">This dish is temporarily unavailable or sold out. Check back later!</p>
            </div>
          </div>
        )}

        <div className="grid md:grid-cols-2 gap-6 lg:gap-10">
          {/* Left Column: Image & Add to Cart */}
          <div className="space-y-6">
            <div className="relative rounded-3xl overflow-hidden aspect-square border border-white/10 group">
              <img
                src={item.imageUrl}
                alt={item.name}
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                {item.dietaryTags.map((tag) => (
                  <span key={tag} className="px-3 py-1 bg-black/60 backdrop-blur-md rounded-full text-[10px] font-bold text-white border border-white/10 uppercase tracking-widest">
                    {DIET_LABELS[tag] ?? tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Cart Action */}
            <div className="glass-card p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-stone-500 mb-1">Price</p>
                <p className="font-display text-3xl font-bold text-white">₹{item.price}</p>
              </div>
              
              {kitchen?.is_open === false || item.kitchenIsOpen === false ? (
                <button 
                  disabled
                  className="bg-stone-800 text-stone-500 border border-white/5 cursor-not-allowed px-8 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  Kitchen Closed
                </button>
              ) : !item.isAvailable ? (
                <button 
                  disabled
                  className="bg-stone-800 text-stone-500 border border-white/5 cursor-not-allowed px-8 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider"
                >
                  Sold Out
                </button>
              ) : cartItem ? (
                <div className="flex items-center gap-4 bg-white/5 border border-white/10 rounded-xl px-2 py-1">
                  <button onClick={() => removeItem(item.id)} className="p-2 text-stone-400 hover:text-white transition-colors">
                    <Minus className="w-5 h-5" />
                  </button>
                  <span className="w-4 text-center font-bold text-lg text-white">{cartItem.quantity}</span>
                  <button onClick={() => addItem(item)} className="p-2 text-brand-400 hover:text-brand-300 transition-colors">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => addItem(item)} 
                  className="btn-primary px-8 py-2.5 text-xs uppercase tracking-wider font-bold"
                >
                  Add to Cart
                </button>
              )}
            </div>

            {/* Health Advisory */}
            {(healthProfile || dnaProfile) && (
              <div className="glass-card p-5 space-y-3 border border-amber-500/10">
                <h3 className="font-semibold text-white flex items-center gap-2 mb-1">
                  <Info className="w-4 h-4 text-amber-400" />
                  Health Advisory
                  {healthProfile?.allergies && healthProfile.allergies.length > 0 && (
                    <span className="ml-auto text-[10px] font-bold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20 uppercase tracking-wider">
                      Personalized
                    </span>
                  )}
                </h3>
                <HealthAlert
                  item={item}
                  userDna={dnaProfile!}
                  userAllergies={healthProfile?.allergies ?? []}
                  userDietPrefs={healthProfile?.dietaryPreferences ?? []}
                  userConditions={healthProfile?.conditions ?? []}
                />
              </div>
            )}
          </div>

          {/* Right Column: Info & Ingredients */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="font-display text-3xl md:text-4xl font-bold text-white leading-tight">
                {item.name}
              </h1>
              <p className="text-stone-400 text-base leading-relaxed">
                {item.description}
              </p>
              
              <div className="flex flex-wrap items-center gap-4 text-sm text-stone-300">
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  <span className="font-semibold">{item.rating}</span>
                  <span className="text-stone-500">({item.reviewCount} reviews)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-stone-400" />
                  <span>{item.prepTimeMin} mins</span>
                </div>
              </div>
            </div>

            {/* Macros */}
            <div>
              <h3 className="font-semibold text-white mb-3">Nutrition (per serving)</h3>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 text-center">
                <div className="glass-card p-2 rounded-xl">
                  <p className="text-[10px] text-stone-500 mb-1">Cals</p>
                  <p className="font-semibold text-white">{item.nutritionSummary.calories}</p>
                </div>
                <div className="glass-card p-2 rounded-xl bg-blue-500/10 border-blue-500/20">
                  <p className="text-[10px] text-blue-400/80 mb-1">Protein</p>
                  <p className="font-semibold text-blue-300">{item.nutritionSummary.proteinG}g</p>
                </div>
                <div className="glass-card p-2 rounded-xl bg-brand-500/10 border-brand-500/20">
                  <p className="text-[10px] text-brand-400/80 mb-1">Carbs</p>
                  <p className="font-semibold text-brand-300">{item.nutritionSummary.carbG}g</p>
                </div>
                <div className="glass-card p-2 rounded-xl bg-emerald-500/10 border-emerald-500/20">
                  <p className="text-[10px] text-emerald-400/80 mb-1">Fat</p>
                  <p className="font-semibold text-emerald-300">{item.nutritionSummary.fatG}g</p>
                </div>
                <div className="glass-card p-2 rounded-xl">
                  <p className="text-[10px] text-stone-500 mb-1">Fiber</p>
                  <p className="font-semibold text-stone-300">{item.nutritionSummary.fiberG}g</p>
                </div>
              </div>
            </div>

            {/* Ingredients & Traceability Accordion */}
            <div className="glass-card p-5 space-y-4">
              <button
                onClick={() => setIngredientsExpanded(!ingredientsExpanded)}
                className="w-full flex items-center justify-between text-left group focus:outline-none"
              >
                <div className="flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-brand-400 group-hover:scale-110 transition-transform" />
                  <h3 className="font-semibold text-white">
                    Ingredient Traceability
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <span className="badge-verified">Verified Source</span>
                  <ChevronDown
                    className={`w-4 h-4 text-stone-400 transition-transform duration-300 ${
                      ingredientsExpanded ? "rotate-180 text-brand-400" : "group-hover:text-white"
                    }`}
                  />
                </div>
              </button>

              <AnimatePresence initial={false}>
                {ingredientsExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="overflow-hidden"
                  >
                    <div className="pt-2 space-y-3">
                      {item.ingredients.length > 0 ? (
                        <div className="space-y-3">
                          {item.ingredients.map((ing) => (
                            <div key={ing.id} className="p-3 bg-white/5 rounded-xl border border-white/10 hover:bg-white/8 hover:border-white/20 transition-all">
                              <div className="flex justify-between items-start mb-1">
                                <p className="font-medium text-stone-200 text-sm">{ing.name}</p>
                                <span className="text-[10px] text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full border border-emerald-400/20">
                                  {ing.sourcingRegion}
                                </span>
                              </div>
                              <p className="text-xs text-stone-500 mb-2">From: {ing.supplier}</p>
                              {ing.preparationMethod && (
                                <p className="text-xs text-stone-400 mb-2 italic">Prep: {ing.preparationMethod}</p>
                              )}
                              {ing.allergens.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {ing.allergens.map((a) => (
                                    <span key={a} className="text-[10px] bg-red-500/10 text-red-400 px-1.5 py-0.5 rounded">
                                      {ALLERGEN_LABELS[a] ?? a}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-stone-400">Detailed ingredient metadata not fully loaded for this item.</p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Kitchen Profile & Trust */}
            {kitchen && (
              <div className="glass-card p-6 space-y-6">
                <div className="flex items-start gap-4">
                  <img src={kitchen.imageUrl} alt={kitchen.name} className="w-16 h-16 rounded-xl object-cover border border-white/10" />
                  <div>
                    <Link to={`/kitchen/${kitchen.id}`} className="font-display text-lg font-bold text-white hover:text-brand-400 transition-colors">
                      {kitchen.name}
                    </Link>
                    <p className="text-xs text-stone-500 mt-1 mb-2 truncate max-w-[200px]">{kitchen.address}</p>
                    <TrustBadge score={kitchen.trustScore} tier={kitchen.trustTier} size="sm" />
                  </div>
                </div>

                {trust && (
                  <div className="pt-4 border-t border-white/10">
                    <h4 className="text-xs font-bold text-stone-500 uppercase tracking-widest mb-4">Trust Breakdown</h4>
                    <TrustBreakdownCard breakdown={trust} />
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
