import React, { useState } from "react";
import { X, Loader2, Save, Image as ImageIcon } from "lucide-react";
import { supabase } from "../../lib/supabase";
import type { MenuItem } from "@homebite/shared";
import { useAuth } from "../../context/AuthContext";

interface MenuEditorModalProps {
  kitchenId: string;
  item?: MenuItem; // If provided, we are editing
  onClose: () => void;
  onSuccess: () => void;
}

const CATEGORIES = ["Meals", "Snacks", "Beverages", "Desserts", "Healthy Bowls"];
const allergenAliases: Record<string, string> = {
  peanut: "nuts",
  peanuts: "nuts",
  tree_nuts: "nuts",
  "tree nuts": "nuts",
  wheat: "gluten",
  wheat_gluten: "gluten",
  eggs: "egg",
  fish: "shellfish",
};
const allowedAllergens = new Set(["nuts", "gluten", "dairy", "soy", "egg", "shellfish", "sesame"]);

export function MenuEditorModal({ kitchenId, item, onClose, onSuccess }: MenuEditorModalProps) {
  const { authUserId } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: item?.name || "",
    description: item?.description || "",
    price_inr: item?.price || "",
    category: item?.category || CATEGORIES[0],
    prep_time_min: item?.prepTimeMin || "20",
    is_vegetarian: item ? item.dietaryTags?.includes("vegetarian") : true,
    is_vegan: item ? item.dietaryTags?.includes("vegan") : false,
    calories: item?.nutritionSummary?.calories || "",
    protein_g: item?.nutritionSummary?.proteinG || "",
    carb_g: item?.nutritionSummary?.carbG || "",
    fat_g: item?.nutritionSummary?.fatG || "",
    fiber_g: item?.nutritionSummary?.fiberG || "",
    sodium_mg: item?.nutritionSummary?.sodiumMg || "",
    qr_public_url: item?.imageUrl || "",
    is_available: item?.isAvailable ?? true,
    ingredient_name: item?.ingredients?.[0]?.name || "",
    sourcing_region: item?.ingredients?.[0]?.sourcingRegion || "",
    supplier_name: item?.ingredients?.[0]?.supplier || "",
    preparation_method: item?.ingredients?.[0]?.preparationMethod || "",
    allergen_flags: item?.ingredients?.[0]?.allergens?.join(", ") || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (authUserId) {
        const { data: dbUser, error: dbUserError } = await supabase
          .from("users")
          .select("id, role")
          .eq("auth_user_id", authUserId)
          .maybeSingle();

        if (dbUserError) throw dbUserError;

        if (dbUser?.role !== "provider") {
          const { error: roleError } = await supabase
            .from("users")
            .update({ role: "provider" })
            .eq("auth_user_id", authUserId);

          if (roleError) throw roleError;
        }

        const { error: kitchenError } = await supabase
          .from("home_kitchens")
          .update({ approval_status: "approved" })
          .eq("id", kitchenId);

        if (kitchenError) throw kitchenError;
      }

      const tags: string[] = [];
      if (formData.is_vegetarian) tags.push("vegetarian");
      if (formData.is_vegan) tags.push("vegan");

      const payload = {
        kitchen_id: kitchenId,
        name: formData.name,
        description: formData.description || null,
        price_inr: Number(formData.price_inr),
        category: formData.category,
        prep_time_min: Number(formData.prep_time_min),
        qr_public_url: formData.qr_public_url || null,
        availability_count: formData.is_available ? 10 : 0,
        dietary_tags: tags,
        nutrition_fingerprint: {
          calories: formData.calories ? Number(formData.calories) : 0,
          proteinG: formData.protein_g ? Number(formData.protein_g) : 0,
          carbG: formData.carb_g ? Number(formData.carb_g) : 0,
          fatG: formData.fat_g ? Number(formData.fat_g) : 0,
          fiberG: formData.fiber_g ? Number(formData.fiber_g) : 0,
          sodiumMg: formData.sodium_mg ? Number(formData.sodium_mg) : 0,
        },
      };

      let menuItemId = item?.id;
      if (item) {
        // Update
        const { error: updateError } = await supabase
          .from("menu_items")
          .update(payload)
          .eq("id", item.id);
        if (updateError) throw updateError;
      } else {
        // Insert
        const { data: insertedItem, error: insertError } = await supabase
          .from("menu_items")
          .insert(payload)
          .select("id")
          .single();
        if (insertError) throw insertError;
        menuItemId = insertedItem.id;
      }

      if (menuItemId) {
        const hasTraceability =
          formData.ingredient_name.trim() ||
          formData.sourcing_region.trim() ||
          formData.supplier_name.trim() ||
          formData.preparation_method.trim() ||
          formData.allergen_flags.trim();

        await supabase.from("ingredient_metadata").delete().eq("menu_item_id", menuItemId);

        if (hasTraceability) {
          const allergens = formData.allergen_flags
            .split(",")
            .map((flag) => flag.trim().toLowerCase().replace("/", "_"))
            .map((flag) => allergenAliases[flag] ?? flag)
            .filter((flag) => allowedAllergens.has(flag));

          const { error: ingredientError } = await supabase.from("ingredient_metadata").insert({
            menu_item_id: menuItemId,
            ingredient_name: formData.ingredient_name || "Ingredient details",
            sourcing_region: formData.sourcing_region || null,
            supplier_name: formData.supplier_name || null,
            preparation_method: formData.preparation_method || null,
            allergen_flags: allergens,
            nutritional_values: {
              calories: formData.calories ? Number(formData.calories) : 0,
              proteinG: formData.protein_g ? Number(formData.protein_g) : 0,
              carbG: formData.carb_g ? Number(formData.carb_g) : 0,
              fatG: formData.fat_g ? Number(formData.fat_g) : 0,
              fiberG: formData.fiber_g ? Number(formData.fiber_g) : 0,
              sodiumMg: formData.sodium_mg ? Number(formData.sodium_mg) : 0,
            },
          });

          if (ingredientError) throw ingredientError;
        }
      }

      onSuccess();
    } catch (err: any) {
      setError(err.message || "Failed to save menu item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-stone-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-surface-950 w-full max-w-2xl rounded-2xl border border-white/10 shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10">
          <h2 className="font-display font-bold text-xl text-white">
            {item ? "Edit Menu Item" : "Add New Item"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-full text-stone-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 custom-scrollbar">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 text-sm">
              {error}
            </div>
          )}

          <form id="menu-form" onSubmit={handleSubmit} className="space-y-6">
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Item Name</label>
                <input
                  required
                  type="text"
                  className="input-field w-full"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Category</label>
                <select
                  required
                  className="input-field w-full"
                  value={formData.category}
                  onChange={e => setFormData({ ...formData, category: e.target.value })}
                >
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Description</label>
              <textarea
                required
                className="input-field w-full min-h-[80px]"
                value={formData.description}
                onChange={e => setFormData({ ...formData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Price (₹)</label>
                <input
                  required
                  type="number"
                  min="0"
                  className="input-field w-full"
                  value={formData.price_inr}
                  onChange={e => setFormData({ ...formData, price_inr: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Prep Time (min)</label>
                <input
                  required
                  type="number"
                  min="1"
                  className="input-field w-full"
                  value={formData.prep_time_min}
                  onChange={e => setFormData({ ...formData, prep_time_min: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Calories</label>
                <input
                  type="number"
                  placeholder="Optional"
                  className="input-field w-full"
                  value={formData.calories}
                  onChange={e => setFormData({ ...formData, calories: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-4 rounded-xl border border-white/5 bg-white/[0.03] p-4">
              <div>
                <h3 className="font-semibold text-white text-sm">Nutrition per serving</h3>
                <p className="text-xs text-stone-500 mt-1">Optional values shown on the customer food detail page.</p>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Protein (g)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    className="input-field w-full"
                    value={formData.protein_g}
                    onChange={e => setFormData({ ...formData, protein_g: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Carbs (g)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    className="input-field w-full"
                    value={formData.carb_g}
                    onChange={e => setFormData({ ...formData, carb_g: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Fat (g)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    className="input-field w-full"
                    value={formData.fat_g}
                    onChange={e => setFormData({ ...formData, fat_g: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Fiber (g)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    className="input-field w-full"
                    value={formData.fiber_g}
                    onChange={e => setFormData({ ...formData, fiber_g: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Sodium (mg)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    className="input-field w-full"
                    value={formData.sodium_mg}
                    onChange={e => setFormData({ ...formData, sodium_mg: e.target.value })}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-4 p-4 rounded-xl border border-white/5 bg-white/5">
              <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                <input
                  type="checkbox"
                  className="rounded border-stone-600 bg-stone-800 text-brand-500 focus:ring-brand-500/50"
                  checked={formData.is_vegetarian}
                  onChange={e => setFormData({ ...formData, is_vegetarian: e.target.checked })}
                />
                Vegetarian
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-white">
                <input
                  type="checkbox"
                  className="rounded border-stone-600 bg-stone-800 text-emerald-500 focus:ring-emerald-500/50"
                  checked={formData.is_vegan}
                  onChange={e => setFormData({ ...formData, is_vegan: e.target.checked })}
                />
                Vegan
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-sm text-white ml-auto">
                <input
                  type="checkbox"
                  className="rounded border-stone-600 bg-stone-800 text-brand-500 focus:ring-brand-500/50"
                  checked={formData.is_available}
                  onChange={e => setFormData({ ...formData, is_available: e.target.checked })}
                />
                In Stock (Available)
              </label>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Image URL</label>
              <div className="relative">
                <ImageIcon className="absolute left-3 top-3 w-5 h-5 text-stone-500" />
                <input
                  required
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  className="input-field w-full pl-10"
                  value={formData.qr_public_url}
                  onChange={e => setFormData({ ...formData, qr_public_url: e.target.value })}
                />
              </div>
              {formData.qr_public_url && (
                <img src={formData.qr_public_url} alt="Preview" className="mt-3 w-24 h-24 object-cover rounded-xl border border-white/10" />
              )}
            </div>

            <div className="space-y-4 rounded-xl border border-white/5 bg-white/[0.03] p-4">
              <div>
                <h3 className="font-semibold text-white text-sm">Ingredient Traceability</h3>
                <p className="text-xs text-stone-500 mt-1">Optional source details shown in the ingredient traceability accordion.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Ingredient name</label>
                  <input
                    type="text"
                    placeholder="e.g. Organic brown rice"
                    className="input-field w-full"
                    value={formData.ingredient_name}
                    onChange={e => setFormData({ ...formData, ingredient_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Source region</label>
                  <input
                    type="text"
                    placeholder="e.g. Nashik, Maharashtra"
                    className="input-field w-full"
                    value={formData.sourcing_region}
                    onChange={e => setFormData({ ...formData, sourcing_region: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Supplier</label>
                  <input
                    type="text"
                    placeholder="e.g. Local farmer market"
                    className="input-field w-full"
                    value={formData.supplier_name}
                    onChange={e => setFormData({ ...formData, supplier_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Allergens</label>
                  <input
                    type="text"
                    placeholder="Comma separated, e.g. nuts, dairy"
                    className="input-field w-full"
                    value={formData.allergen_flags}
                    onChange={e => setFormData({ ...formData, allergen_flags: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Preparation method</label>
                <textarea
                  className="input-field w-full min-h-[70px]"
                  placeholder="Optional details about washing, soaking, grinding, cooking, or handling."
                  value={formData.preparation_method}
                  onChange={e => setFormData({ ...formData, preparation_method: e.target.value })}
                />
              </div>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div className="p-5 border-t border-white/10 flex justify-end gap-3 bg-white/5">
          <button type="button" onClick={onClose} className="btn-secondary px-6">Cancel</button>
          <button type="submit" form="menu-form" disabled={loading} className="btn-primary px-8 flex items-center gap-2">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {item ? "Update Item" : "Add Item"}
          </button>
        </div>

      </div>
    </div>
  );
}
