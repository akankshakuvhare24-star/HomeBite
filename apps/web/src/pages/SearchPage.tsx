import React, { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Clock,
  TrendingUp,
  Flame,
  Leaf,
  Star,
  ArrowLeft,
  Loader2,
  SlidersHorizontal,
  ChevronRight,
} from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useMenuItems, useKitchens } from "../hooks/useSupabaseData";
import { useCart } from "../context/CartContext";
import type { MenuItem } from "@homebite/shared";
import { AdvancedFilterDrawer, type FilterState } from "../components/features/AdvancedFilterDrawer";

// Mumbai center for simulation
const USER_COORDS = { lat: 19.0760, lng: 72.8777 };

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const getKitchenMinOrderVal = (kitchenId: string) => {
  const charCode = kitchenId.charCodeAt(0) || 0;
  if (charCode % 4 === 0) return 0;
  if (charCode % 4 === 1) return 100;
  if (charCode % 4 === 2) return 150;
  return 200;
};

const FILTER_PILLS = [
  { id: "all", label: "All", icon: null },
  { id: "veg", label: "Vegetarian", icon: Leaf },
  { id: "under200", label: "Under ₹200", icon: null },
  { id: "rating4", label: "Rating 4+", icon: Star },
  { id: "trending", label: "Trending", icon: TrendingUp },
];

const RECENT_SEARCHES_KEY = "homebite_recent_searches";

export function SearchPage() {
  const navigate = useNavigate();
  const { menuItems, isLoading } = useMenuItems();
  const { kitchens } = useKitchens();
  const { addItem } = useCart();
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("all");
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Advanced Filters State
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [advancedFilters, setAdvancedFilters] = useState<FilterState>({
    distanceKm: 15,
    prepTimeMin: 60,
    minOrderVal: 500,
    dietaryTags: [],
  });

  const isFilterActive = useMemo(() => {
    return (
      advancedFilters.distanceKm < 15 ||
      advancedFilters.prepTimeMin < 60 ||
      advancedFilters.minOrderVal < 500 ||
      advancedFilters.dietaryTags.length > 0
    );
  }, [advancedFilters]);

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch { /* ignore */ }
    // Auto-focus search input
    setTimeout(() => inputRef.current?.focus(), 300);
  }, []);

  const saveSearch = (term: string) => {
    if (!term.trim()) return;
    const updated = [term, ...recentSearches.filter(s => s !== term)].slice(0, 6);
    setRecentSearches(updated);
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
  };

  const clearRecent = () => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_SEARCHES_KEY);
  };

  // Filtered & searched results
  const results = useMemo(() => {
    let items = [...menuItems];
    
    // Text search
    if (query.trim()) {
      const q = query.toLowerCase().trim();
      items = items.filter(item =>
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.kitchenName?.toLowerCase().includes(q) ||
        item.dietaryTags.some(t => t.toLowerCase().includes(q))
      );
    }

    // Filter pills
    switch (activeFilter) {
      case "veg":
        items = items.filter(item =>
          item.dietaryTags.some(t => ["vegetarian", "vegan"].includes(t))
        );
        break;
      case "under200":
        items = items.filter(item => item.price < 200);
        break;
      case "rating4":
        items = items.filter(item => item.rating >= 4);
        break;
      case "trending":
        items = items.sort((a, b) => b.reviewCount - a.reviewCount);
        break;
    }

    // Advanced filters
    if (isFilterActive) {
      items = items.filter(item => {
        const kitchen = kitchens.find(k => k.id === item.kitchenId);
        
        // 1. Distance filter
        if (advancedFilters.distanceKm < 15) {
          const lat = kitchen?.latitude ?? 19.0739058;
          const lng = kitchen?.longitude ?? 72.8763415;
          const dist = calculateDistance(19.0760, 72.8777, lat, lng);
          if (dist > advancedFilters.distanceKm) return false;
        }

        // 2. Prep time filter
        if (item.prepTimeMin > advancedFilters.prepTimeMin) return false;

        // 3. Minimum order limit
        const minOrder = getKitchenMinOrderVal(item.kitchenId);
        if (advancedFilters.minOrderVal < 500 && minOrder > advancedFilters.minOrderVal) return false;

        // 4. Dietary tags filter
        if (advancedFilters.dietaryTags.length > 0) {
          const matchesAll = advancedFilters.dietaryTags.every(tag =>
            item.dietaryTags.some(t => t.toLowerCase() === tag.toLowerCase())
          );
          if (!matchesAll) return false;
        }

        return true;
      });
    }

    return items;
  }, [menuItems, query, activeFilter, advancedFilters, isFilterActive, kitchens]);

  // Kitchen results for search
  const kitchenResults = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase().trim();
    return kitchens.filter(k =>
      k.name.toLowerCase().includes(q) ||
      k.cuisineTypes.some(c => c.toLowerCase().includes(q))
    ).slice(0, 3);
  }, [kitchens, query]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) saveSearch(query.trim());
  };

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto space-y-6">
        {/* ── Search Bar ───────────────────────────────────────────────── */}
        <form onSubmit={handleSubmit} className="relative">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-colors flex-shrink-0"
            >
              <ArrowLeft className="w-5 h-5 text-stone-400" />
            </button>
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
              <input
                ref={inputRef}
                type="text"
                placeholder="Search dishes, kitchens, cuisines..."
                value={query}
                onChange={e => setQuery(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-20 text-white placeholder-stone-500 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all text-sm"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="p-1 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4 text-stone-400" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsFilterDrawerOpen(true)}
                  className={`p-1.5 rounded-lg transition-colors ${
                    isFilterActive
                      ? "bg-brand-500/20 text-brand-400 hover:bg-brand-500/30"
                      : "text-stone-400 hover:bg-white/10 hover:text-white"
                  }`}
                  title="Advanced Filters"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </form>

        {/* ── Filter Pills ─────────────────────────────────────────────── */}
        <div className="flex gap-2 overflow-x-auto scrollbar-none pb-1">
          {FILTER_PILLS.map(pill => {
            const Icon = pill.icon;
            return (
              <button
                key={pill.id}
                onClick={() => setActiveFilter(pill.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                  activeFilter === pill.id
                    ? "bg-brand-500/20 border border-brand-500/50 text-brand-400"
                    : "bg-white/5 border border-white/10 text-stone-400 hover:bg-white/10"
                }`}
              >
                {Icon && <Icon className="w-3 h-3" />}
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* ── Recent Searches (when no query) ──────────────────────────── */}
        {!query && recentSearches.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-stone-500 uppercase tracking-widest flex items-center gap-2">
                <Clock className="w-3 h-3" /> Recent Searches
              </h3>
              <button
                onClick={clearRecent}
                className="text-[10px] font-bold text-brand-400 uppercase tracking-wider hover:text-brand-300 transition-colors"
              >
                Clear All
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term, idx) => (
                <button
                  key={idx}
                  onClick={() => { setQuery(term); saveSearch(term); }}
                  className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-stone-300 hover:bg-white/10 hover:border-white/20 transition-all"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ── Loading ──────────────────────────────────────────────────── */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          </div>
        )}

        {/* ── Kitchen Results ──────────────────────────────────────────── */}
        {kitchenResults.length > 0 && (
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-stone-500 uppercase tracking-widest">
              Kitchens
            </h3>
            {kitchenResults.map(kitchen => (
              <motion.button
                key={kitchen.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={() => navigate(`/kitchen/${kitchen.id}`)}
                className="w-full flex items-center gap-4 p-4 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/8 transition-all text-left"
              >
                <img
                  src={kitchen.imageUrl}
                  alt={kitchen.name}
                  className="w-12 h-12 rounded-xl object-cover border border-white/10"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-white font-semibold text-sm truncate">{kitchen.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-[11px] text-stone-400">{kitchen.trustScore}</span>
                    <span className="text-stone-600">•</span>
                    <span className="text-[11px] text-stone-400">{kitchen.cuisineTypes.join(", ")}</span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-stone-600 flex-shrink-0" />
              </motion.button>
            ))}
          </div>
        )}

        {/* ── Dish Results ─────────────────────────────────────────────── */}
        {!isLoading && (query || activeFilter !== "all") && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-stone-500 uppercase tracking-widest">
                {query ? "Results" : "Dishes"} ({results.length})
              </h3>
            </div>

            {results.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <Search className="w-12 h-12 text-stone-700 mx-auto" />
                <p className="text-stone-400 font-medium">No dishes found</p>
                <p className="text-stone-600 text-sm">Try a different search term or filter</p>
              </div>
            ) : (
              <div className="grid gap-3">
                <AnimatePresence>
                  {results.slice(0, 20).map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -12 }}
                      transition={{ delay: idx * 0.03 }}
                      className="flex items-center gap-4 p-3 bg-white/5 border border-white/10 rounded-2xl hover:bg-white/8 transition-all group"
                    >
                      <button
                        onClick={() => navigate(`/food/${item.id}`)}
                        className="flex items-center gap-4 flex-1 min-w-0 text-left"
                      >
                        <div className="relative">
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-16 h-16 rounded-xl object-cover border border-white/10 group-hover:scale-105 transition-transform"
                          />
                          {item.dietaryTags.includes("vegetarian") && (
                            <div className="absolute -top-1 -left-1 w-5 h-5 bg-emerald-500 rounded-md flex items-center justify-center">
                              <Leaf className="w-3 h-3 text-white" />
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-white font-semibold text-sm truncate">{item.name}</p>
                          <p className="text-[11px] text-stone-500 truncate mt-0.5">
                            {item.kitchenName} • {item.category}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-brand-400 font-bold text-sm">₹{item.price}</span>
                            {item.rating > 0 && (
                              <>
                                <span className="text-stone-700">•</span>
                                <div className="flex items-center gap-0.5">
                                  <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                                  <span className="text-[11px] text-stone-400">{item.rating}</span>
                                </div>
                              </>
                            )}
                            {item.prepTimeMin > 0 && (
                              <>
                                <span className="text-stone-700">•</span>
                                <span className="text-[11px] text-stone-500">{item.prepTimeMin}min</span>
                              </>
                            )}
                            {/* Distance & Min Order badges */}
                            {(() => {
                              const kitchen = kitchens.find(k => k.id === item.kitchenId);
                              const lat = kitchen?.latitude ?? 19.0739058;
                              const lng = kitchen?.longitude ?? 72.8763415;
                              const dist = calculateDistance(USER_COORDS.lat, USER_COORDS.lng, lat, lng).toFixed(1);
                              const minOrder = getKitchenMinOrderVal(item.kitchenId);
                              return (
                                <>
                                  <span className="text-stone-700">•</span>
                                  <span className="text-[11px] text-stone-400">{dist}km</span>
                                  {minOrder > 0 && (
                                    <>
                                      <span className="text-stone-700">•</span>
                                      <span className="text-[11px] text-stone-400">Min. ₹{minOrder}</span>
                                    </>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </button>

                      <button
                        onClick={(e) => { e.stopPropagation(); addItem(item); }}
                        className="px-3 py-2 bg-brand-500/15 border border-brand-500/30 rounded-xl text-brand-400 text-xs font-bold uppercase tracking-wider hover:bg-brand-500/25 transition-all flex-shrink-0"
                      >
                        Add
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}

        {/* ── Empty State (no query, no filter) ────────────────────────── */}
        {!query && activeFilter === "all" && !isLoading && recentSearches.length === 0 && (
          <div className="text-center py-16 space-y-4">
            <div className="w-16 h-16 bg-brand-500/10 rounded-2xl flex items-center justify-center mx-auto">
              <Search className="w-8 h-8 text-brand-400" />
            </div>
            <div>
              <p className="text-white font-semibold text-lg">Find your next meal</p>
              <p className="text-stone-500 text-sm mt-1">
                Search for dishes, kitchens, or cuisines
              </p>
            </div>
            {/* Popular categories */}
            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {["Biryani", "Paneer", "South Indian", "Desserts", "Thali", "Roti"].map(cat => (
                <button
                  key={cat}
                  onClick={() => setQuery(cat)}
                  className="px-4 py-2 bg-white/5 border border-white/10 rounded-full text-xs text-stone-300 hover:bg-brand-500/10 hover:border-brand-500/30 hover:text-brand-400 transition-all"
                >
                  <Flame className="w-3 h-3 inline mr-1" />
                  {cat}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
