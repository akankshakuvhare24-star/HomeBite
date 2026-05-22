import React from "react";
import { X, SlidersHorizontal, MapPin, Clock, IndianRupee, Leaf } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface FilterState {
  distanceKm: number;
  prepTimeMin: number;
  minOrderVal: number;
  dietaryTags: string[];
}

interface AdvancedFilterDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: FilterState;
  onApply: (filters: FilterState) => void;
  onClear: () => void;
}

const DIETARY_OPTIONS = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "gluten_free", label: "Gluten Free" },
  { id: "keto", label: "Keto" },
  { id: "jain", label: "Jain" },
  { id: "halal", label: "Halal" },
];

export function AdvancedFilterDrawer({
  isOpen,
  onClose,
  filters,
  onApply,
  onClear,
}: AdvancedFilterDrawerProps) {
  const [localFilters, setLocalFilters] = React.useState<FilterState>({ ...filters });

  // Sync state when drawer opens
  React.useEffect(() => {
    if (isOpen) {
      setLocalFilters({ ...filters });
    }
  }, [isOpen, filters]);

  const toggleDietaryTag = (tag: string) => {
    setLocalFilters(prev => {
      const exists = prev.dietaryTags.includes(tag);
      return {
        ...prev,
        dietaryTags: exists
          ? prev.dietaryTags.filter(t => t !== tag)
          : [...prev.dietaryTags, tag],
      };
    });
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-surface-950/60 backdrop-blur-sm z-[999]"
          />

          {/* Drawer Content */}
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-surface-900/95 border-l border-white/10 shadow-2xl backdrop-blur-xl z-[1000] flex flex-col"
          >
            {/* Header */}
            <div className="p-6 border-b border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-5 h-5 text-brand-400" />
                <h2 className="font-display text-lg font-bold text-white">Advanced Filters</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-white/10 rounded-xl text-stone-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Filters Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8 scrollbar-none">
              {/* Distance Slider */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5" /> Distance Range
                  </span>
                  <span className="text-xs font-bold text-brand-400">
                    Within {localFilters.distanceKm} km
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  step="1"
                  value={localFilters.distanceKm}
                  onChange={e => setLocalFilters(prev => ({ ...prev, distanceKm: parseInt(e.target.value) }))}
                  className="w-full accent-brand-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                  <span>1 km</span>
                  <span>5 km</span>
                  <span>10 km</span>
                  <span>15 km</span>
                </div>
              </div>

              {/* Prep/Delivery Time Slider */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5" /> Max Prep Time
                  </span>
                  <span className="text-xs font-bold text-brand-400">
                    Under {localFilters.prepTimeMin} mins
                  </span>
                </div>
                <input
                  type="range"
                  min="15"
                  max="60"
                  step="5"
                  value={localFilters.prepTimeMin}
                  onChange={e => setLocalFilters(prev => ({ ...prev, prepTimeMin: parseInt(e.target.value) }))}
                  className="w-full accent-brand-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                  <span>15 min</span>
                  <span>30 min</span>
                  <span>45 min</span>
                  <span>60 min</span>
                </div>
              </div>

              {/* Minimum Order Value Slider */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                    <IndianRupee className="w-3.5 h-3.5" /> Minimum Order Limit
                  </span>
                  <span className="text-xs font-bold text-brand-400">
                    {localFilters.minOrderVal === 500 ? "Any amount" : `Under ₹${localFilters.minOrderVal}`}
                  </span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="500"
                  step="50"
                  value={localFilters.minOrderVal}
                  onChange={e => setLocalFilters(prev => ({ ...prev, minOrderVal: parseInt(e.target.value) }))}
                  className="w-full accent-brand-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-stone-500 font-mono">
                  <span>₹0</span>
                  <span>₹150</span>
                  <span>₹300</span>
                  <span>₹500+</span>
                </div>
              </div>

              {/* Dietary Tags Checklist */}
              <div className="space-y-4">
                <span className="text-xs font-bold text-stone-400 uppercase tracking-widest flex items-center gap-2">
                  <Leaf className="w-3.5 h-3.5" /> Dietary Preferences
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {DIETARY_OPTIONS.map(option => {
                    const isChecked = localFilters.dietaryTags.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => toggleDietaryTag(option.id)}
                        className={`p-3 rounded-2xl border text-xs font-semibold text-left transition-all flex items-center justify-between ${
                          isChecked
                            ? "bg-brand-500/20 border-brand-500 text-brand-400"
                            : "bg-white/5 border-white/10 text-stone-400 hover:border-white/20"
                        }`}
                      >
                        <span>{option.label}</span>
                        {isChecked && (
                          <span className="w-2 h-2 bg-brand-500 rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-6 border-t border-white/10 flex gap-3">
              <button
                type="button"
                onClick={() => {
                  const cleared = { distanceKm: 15, prepTimeMin: 60, minOrderVal: 500, dietaryTags: [] };
                  setLocalFilters(cleared);
                  onClear();
                  onClose();
                }}
                className="btn-secondary flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="btn-primary flex-1 py-3 text-xs font-bold uppercase tracking-wider text-center"
              >
                Apply Filters
              </button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
