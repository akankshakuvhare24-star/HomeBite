import React from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, ShieldCheck, Clock, Loader2 } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { TrustBadge, TrustBreakdownCard } from "../components/features/TrustBadge";
import { FoodCard } from "../components/features/FoodCard";
import { useKitchenById, useMenuItems } from "../hooks/useSupabaseData";

export function KitchenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { kitchen, isLoading: loadingKitchen } = useKitchenById(id);
  const { menuItems, isLoading: loadingMenu } = useMenuItems(id);

  if (loadingKitchen || loadingMenu) {
    return (
      <PageWrapper>
        <div className="flex justify-center items-center py-20">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      </PageWrapper>
    );
  }

  if (!kitchen) {
    return (
      <PageWrapper>
        <div className="text-center py-20 text-white">Kitchen not found.</div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-5xl mx-auto pb-20">
        <button
          onClick={() => navigate(-1)}
          className="btn-ghost mb-6 flex items-center gap-2 -ml-2"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        {kitchen.is_open === false && (
          <div className="bg-red-500/10 border border-red-500/20 backdrop-blur-md rounded-3xl p-5 mb-6 flex items-center gap-4 animate-fade-in">
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center border border-red-500/30">
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500"></span>
              </span>
            </div>
            <div className="flex-1">
              <h3 className="font-bold text-red-300 text-sm tracking-wide">Kitchen is Currently Closed</h3>
              <p className="text-xs text-stone-400 mt-0.5">This provider is currently offline and not accepting orders. Add to Cart has been disabled.</p>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <div className="relative rounded-[2.5rem] overflow-hidden aspect-[21/9] mb-8 border border-white/10">
          <img
            src={kitchen.imageUrl}
            alt={kitchen.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-950 via-surface-950/40 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs uppercase tracking-widest bg-emerald-500/10 w-fit px-3 py-1 rounded-full border border-emerald-500/20">
                  <ShieldCheck className="w-3.5 h-3.5" /> FSSAI: {kitchen.fssaiLicense}
                </div>
                <h1 className="font-display text-4xl md:text-5xl font-bold text-white">
                  {kitchen.name}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-stone-300 text-sm">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-brand-400" />
                    <span>{kitchen.address}, {kitchen.city}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-stone-400" />
                    <span>{kitchen.openingHours}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col items-end gap-3">
                <TrustBadge score={kitchen.trustScore} tier={kitchen.trustTier} size="lg" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-10">
          {/* Menu Items */}
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="font-display text-2xl font-bold text-white mb-6">Menu Items</h2>
              <div className="grid sm:grid-cols-2 gap-6">
                {menuItems.map((item) => (
                  <FoodCard key={item.id} item={item} />
                ))}
                {menuItems.length === 0 && (
                  <p className="col-span-2 text-stone-500 py-10 text-center glass-card border-dashed">
                    No items available from this kitchen yet.
                  </p>
                )}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="glass-card p-6 space-y-6">
              <h3 className="font-semibold text-white">About the Kitchen</h3>
              <p className="text-sm text-stone-400 leading-relaxed">
                {kitchen.description}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {kitchen.cuisineTypes.map((c) => (
                  <span key={c} className="text-[10px] font-bold uppercase tracking-widest bg-white/5 text-stone-300 px-2.5 py-1 rounded-md border border-white/10">
                    {c}
                  </span>
                ))}
              </div>
            </div>

            {kitchen._trustBreakdown && (
              <div className="glass-card p-6 space-y-6">
                <h3 className="font-semibold text-white">Trust Breakdown</h3>
                <TrustBreakdownCard breakdown={kitchen._trustBreakdown} />
              </div>
            )}
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
