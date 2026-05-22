import React from "react";
import { Link } from "react-router-dom";
import { MapPin, ShoppingBag, ExternalLink } from "lucide-react";
import type { Kitchen } from "@homebite/shared";
import { TrustBadge } from "./TrustBadge";
import { MOCK_TRUST } from "../../data/mockData";

export function KitchenCard({ kitchen }: { kitchen: Kitchen }) {
  const trust = MOCK_TRUST[kitchen.id];

  return (
    <Link to={`/kitchen/${kitchen.id}`} className={`glass-card-hover overflow-hidden flex flex-col group block ${kitchen.is_open === false ? 'opacity-75' : ''}`}>
      {/* Image */}
      <div className="relative overflow-hidden aspect-video">
        <img
          src={kitchen.imageUrl}
          alt={kitchen.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {kitchen.is_open === false && (
          <div className="absolute inset-0 bg-stone-950/75 backdrop-blur-[2px] flex items-center justify-center transition-all duration-300">
            <span className="bg-red-500/25 text-red-300 border border-red-500/40 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest shadow-lg shadow-red-500/10 animate-pulse">
              Closed
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
        <div className="absolute bottom-3 left-3 right-3">
          <h3 className="font-display font-bold text-white text-base leading-tight">{kitchen.name}</h3>
          <div className="flex items-center gap-1 mt-1">
            <MapPin className="w-3 h-3 text-stone-300" />
            <span className="text-xs text-stone-300">{kitchen.city}</span>
          </div>
        </div>
        {kitchen.isVerified && (
          <div className="absolute top-2 right-2">
            <span className="text-[10px] font-semibold bg-emerald-500/90 backdrop-blur-sm text-white px-2 py-0.5 rounded-full">
              FSSAI ✓
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <p className="text-xs text-stone-400 line-clamp-2">{kitchen.description}</p>

        <div className="flex items-center justify-between">
          {trust && <TrustBadge score={trust.overallScore} tier={trust.tier} size="sm" />}
          <div className="flex items-center gap-1.5 text-xs text-stone-500">
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{kitchen.totalOrders.toLocaleString()} orders</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1">
          {kitchen.cuisineTypes.map((c) => (
            <span key={c} className="tag">{c}</span>
          ))}
        </div>

        <p className="text-xs text-stone-500">{kitchen.openingHours}</p>
      </div>
    </Link>
  );
}
