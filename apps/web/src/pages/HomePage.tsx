import React, { useState } from "react";
import { Search, Filter, Sparkles, Loader2, LayoutGrid, List } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { FoodCard } from "../components/features/FoodCard";
import { KitchenCard } from "../components/features/KitchenCard";
import { MealDNACard } from "../components/features/MealDNACard";
import { useAuth } from "../context/AuthContext";
import { useMenuItems, useKitchens } from "../hooks/useSupabaseData";
import { CATEGORIES } from "@homebite/shared";

export function HomePage() {
  const { user, dnaProfile } = useAuth();
  const { menuItems, isLoading: isLoadingFood } = useMenuItems(undefined, user?.id);
  const { kitchens, isLoading: isLoadingKitchens } = useKitchens();
  
  const [activeTab, setActiveTab] = useState<"food" | "kitchens">("food");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isGrouped, setIsGrouped] = useState(false);

  const filteredFood = menuItems.filter((item) => {
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (activeCategory && item.category.toLowerCase() !== activeCategory.toLowerCase()) return false;
    return true;
  });

  const filteredKitchens = kitchens.filter((k) => {
    if (search && !k.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const groupedFood = React.useMemo(() => {
    if (!isGrouped) return null;
    const groups: Record<string, typeof filteredFood> = {};
    filteredFood.forEach(item => {
      const kName = item.kitchenName || "Other Kitchens";
      if (!groups[kName]) groups[kName] = [];
      groups[kName].push(item);
    });
    return groups;
  }, [filteredFood, isGrouped]);

  return (
    <PageWrapper>
      <div className="space-y-6">
        {/* Header & DNA Mini Card */}
        <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-white">
              Hello, {user?.name?.split(" ")[0] ?? "Guest"} 👋
            </h1>
            <p className="text-stone-400 text-sm mt-1">What are you craving today?</p>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
            {dnaProfile && (
              <div className="w-full md:w-auto">
                <MealDNACard dna={dnaProfile} compact />
              </div>
            )}
            <button
              onClick={() => window.location.href = '/subscribe'}
              className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-500/30 px-4 py-2 rounded-xl text-amber-400 hover:from-amber-500/30 hover:to-orange-500/30 transition-all font-bold text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Subscribe
            </button>
          </div>
        </div>

        {/* Search & Tabs */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3.5 w-5 h-5 text-stone-500" />
            <input
              type="text"
              placeholder="Search for dishes, cuisines, or kitchens..."
              className="input-field pl-10 pr-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button className="absolute right-2 top-2 p-1.5 bg-brand-500/20 text-brand-400 rounded-lg hover:bg-brand-500/30 transition-colors">
              <Filter className="w-4 h-4" />
            </button>
          </div>

          <div className="flex bg-surface-900 rounded-xl p-1 gap-1 flex-shrink-0">
            <button
              className={`px-6 py-2.5 text-sm font-semibold rounded-lg transition-all ${
                activeTab === "food" ? "bg-white/10 text-white shadow-card" : "text-stone-500 hover:text-stone-300"
              }`}
              onClick={() => setActiveTab("food")}
            >
              Dishes
            </button>
            <button
              className={`px-6 py-2.5 text-sm font-semibold rounded-lg transition-all ${
                activeTab === "kitchens" ? "bg-white/10 text-white shadow-card" : "text-stone-500 hover:text-stone-300"
              }`}
              onClick={() => setActiveTab("kitchens")}
            >
              Kitchens
            </button>
          </div>
        </div>

        {activeTab === "food" && (
          <>
            {/* Categories */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none w-[calc(100vw-32px)] md:w-auto -mx-4 px-4 md:mx-0 md:px-0">
              <button
                className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                  activeCategory === null
                    ? "bg-brand-gradient text-white shadow-glow-sm"
                    : "bg-white/5 border border-white/10 text-stone-300 hover:bg-white/10"
                }`}
                onClick={() => setActiveCategory(null)}
              >
                All
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  className={`flex-shrink-0 px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                    activeCategory === cat
                      ? "bg-brand-gradient text-white shadow-glow-sm"
                      : "bg-white/5 border border-white/10 text-stone-300 hover:bg-white/10"
                  }`}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm font-bold text-stone-400 uppercase tracking-widest">
                {filteredFood.length} Dishes Found
              </div>
              <button 
                onClick={() => setIsGrouped(!isGrouped)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  isGrouped ? "bg-brand-500/20 text-brand-400 border-brand-500/30" : "bg-white/5 text-stone-400 border-white/10 hover:bg-white/10"
                }`}
              >
                {isGrouped ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
                {isGrouped ? "Ungroup" : "Group by Kitchen"}
              </button>
            </div>

            {/* AI Recommendations Banner */}
            <div className="glass-card p-4 rounded-2xl bg-gradient-to-r from-brand-900/40 to-surface-900 border-brand-500/20 flex items-center gap-4">
              <div className="w-10 h-10 bg-brand-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-5 h-5 text-brand-400" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-white text-sm">Personalized Feed</h3>
                <p className="text-xs text-stone-400">
                  {dnaProfile ? "Dishes sorted by alignment with your Meal DNA profile." : "Dishes sorted by kitchen trust score. Complete your health profile for personalized matches!"}
                </p>
              </div>
            </div>

            {/* Food Grid */}
            {isLoadingFood ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
              </div>
            ) : isGrouped && groupedFood ? (
              <div className="space-y-8">
                {Object.entries(groupedFood).map(([kitchenName, items]) => (
                  <div key={kitchenName} className="space-y-4">
                    <h2 className="font-display text-xl font-bold text-white flex items-center gap-2 border-b border-white/10 pb-2">
                      {kitchenName}
                      <span className="text-xs font-sans font-medium text-stone-500 bg-white/5 px-2 py-0.5 rounded-full">
                        {items.length}
                      </span>
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {items.map((item) => (
                        <FoodCard key={item.id} item={item} />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {filteredFood.map((item) => (
                  <FoodCard key={item.id} item={item} />
                ))}
              </div>
            )}
            {!isLoadingFood && filteredFood.length === 0 && (
              <div className="text-center py-12 text-stone-500">
                No dishes found matching your criteria.
              </div>
            )}
          </>
        )}

        {activeTab === "kitchens" && (
          <>
            {isLoadingKitchens ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredKitchens.map((kitchen) => (
                  <KitchenCard key={kitchen.id} kitchen={kitchen} />
                ))}
              </div>
            )}
            {!isLoadingKitchens && filteredKitchens.length === 0 && (
              <div className="text-center py-12 text-stone-500">
                No kitchens found matching your criteria.
              </div>
            )}
          </>
        )}
      </div>
    </PageWrapper>
  );
}
