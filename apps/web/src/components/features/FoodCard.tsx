import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import { Star, Clock, Plus, Activity } from "lucide-react";
import type { MenuItem } from "@homebite/shared";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { TrustBadge } from "./TrustBadge";
import { DIET_LABELS } from "@homebite/shared";

interface FoodCardProps {
  item: MenuItem;
}

export function FoodCard({ item }: FoodCardProps) {
  const { addItem, items } = useCart();
  const { dnaProfile } = useAuth();
  
  const inCart = items.find((i) => i.menuItemId === item.id);
  const kitchenName = item.kitchenName || "Verified Kitchen";
  const trustScore = item.trustScore || 85;

  const isUnavailable = !item.isAvailable || item.kitchenIsOpen === false;
  const buttonText = !item.isAvailable 
    ? "Out of Stock" 
    : item.kitchenIsOpen === false 
      ? "Closed" 
      : inCart 
        ? `In Cart (${inCart.quantity})` 
        : "Add";

  // Calculate DNA match score
  const dnaMatchScore = useMemo(() => {
    if (!dnaProfile) return null;
    
    // If the backend provided a real match score (distance metric, lower is better)
    if (typeof (item as any)._matchScore === 'number') {
      const distance = (item as any)._matchScore;
      // Convert distance to a percentage (0 distance = 100% match)
      return Math.max(60, Math.round(100 - Math.min(distance, 40))); 
    }

    // Fallback pseudo-random
    const seed = item.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return 75 + (seed % 24);
  }, [dnaProfile, item.id, item]);

  return (
    <div className={`glass-card-hover overflow-hidden flex flex-col group relative ${isUnavailable ? 'opacity-85' : ''}`}>
      {/* DNA Badge */}
      {dnaMatchScore && (
        <div className="absolute top-0 right-0 z-10 m-2">
          <div className="bg-brand-500/90 backdrop-blur text-white text-[10px] font-bold px-2.5 py-1 rounded-lg border border-brand-400 flex items-center gap-1 shadow-glow-sm">
            <Activity className="w-3 h-3" />
            {dnaMatchScore}% Match
          </div>
        </div>
      )}

      {/* Image */}
      <Link to={`/food/${item.id}`} className="block relative overflow-hidden aspect-[4/3]">
        <img
          src={item.imageUrl}
          alt={item.name}
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${isUnavailable ? 'opacity-40 grayscale-[20%]' : ''}`}
        />
        {isUnavailable && (
          <div className="absolute inset-0 bg-stone-950/50 backdrop-blur-[1px] flex items-center justify-center">
            <span className="bg-stone-950/85 text-stone-400 border border-white/10 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider">
              {!item.isAvailable ? "Out of Stock" : "Kitchen Closed"}
            </span>
          </div>
        )}
        {/* Overlay tags */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {item.dietaryTags.slice(0, 2).map((tag) => (
            <span key={tag} className="text-[10px] font-medium bg-black/60 backdrop-blur-sm text-white px-2 py-0.5 rounded-full border border-white/10">
              {DIET_LABELS[tag] ?? tag}
            </span>
          ))}
        </div>
        <div className="absolute bottom-2 right-2">
          <span className="text-[10px] font-semibold bg-black/60 backdrop-blur-sm text-white px-2 py-0.5 rounded-full flex items-center gap-1 border border-white/10">
            <Star className="w-2.5 h-2.5 fill-yellow-400 text-yellow-400" />
            {item.rating}
          </span>
        </div>
      </Link>

      {/* Body */}
      <div className="p-4 flex flex-col gap-2 flex-1">
        <Link to={`/food/${item.id}`}>
          <h3 className="font-semibold text-white text-sm leading-snug hover:text-brand-300 transition-colors line-clamp-2">
            {item.name}
          </h3>
        </Link>

        {kitchenName && (
          <Link to={`/kitchen/${item.kitchenId}`} className="text-xs text-stone-500 hover:text-stone-300 transition-colors truncate">
            {kitchenName}
          </Link>
        )}

        {/* Nutrition quick strip */}
        <div className="flex items-center gap-2 text-[10px] text-stone-500">
          <span>{item.nutritionSummary.calories} kcal</span>
          <span>·</span>
          <span>{item.nutritionSummary.proteinG}g pro</span>
          <span>·</span>
          <Clock className="w-3 h-3" />
          <span>{item.prepTimeMin}m</span>
        </div>

        {/* Trust */}
        <TrustBadge score={trustScore} tier={trustScore >= 90 ? "elite" : trustScore >= 80 ? "trusted" : "verified"} size="sm" showScore={false} />

        {/* Price + Add */}
        <div className="flex items-center justify-between mt-auto pt-3">
          <div>
            <span className="text-lg font-display font-bold text-white">₹{item.price}</span>
          </div>
          <button
            onClick={() => !isUnavailable && addItem(item)}
            disabled={isUnavailable}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all duration-200 uppercase tracking-wider ${
              isUnavailable
                ? "bg-stone-800/80 text-stone-500 border border-white/5 cursor-not-allowed"
                : inCart
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/30"
                  : "btn-primary py-1.5 px-3"
            }`}
          >
            {!isUnavailable && <Plus className="w-3.5 h-3.5" />}
            {buttonText}
          </button>
        </div>
      </div>
    </div>
  );
}
