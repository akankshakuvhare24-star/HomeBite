import React, { useState } from "react";
import { Store, MapPin, ShieldCheck, Image as ImageIcon, Loader2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";

export function KitchenOnboarding({ onComplete }: { onComplete: () => void }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    kitchenName: "",
    fssai: "",
    addressLine1: "",
    city: "",
    pincode: "",
    imageUrl: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    setError(null);

    try {
      const { error: insertError } = await supabase.from("home_kitchens").insert({
        owner_user_id: user.id,
        kitchen_name: formData.kitchenName,
        fssai_license: formData.fssai,
        image_url: formData.imageUrl || "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=800&q=80",
        city: formData.city,
        address: formData.addressLine1 + (formData.pincode ? ", " + formData.pincode : ""),
        approval_status: "approved",
      });

      if (insertError) throw insertError;

      onComplete(); // Triggers a refetch in parent
    } catch (err: any) {
      setError(err.message || "Failed to register kitchen.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-10 animate-fade-up">
      <div className="text-center mb-10">
        <div className="w-16 h-16 bg-brand-500/20 text-brand-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Store className="w-8 h-8" />
        </div>
        <h1 className="font-display text-3xl font-bold text-white mb-2">Register Your Kitchen</h1>
        <p className="text-stone-400">Join HomeBite and start serving healthy meals to your community.</p>
      </div>

      <div className="glass-card p-8">
        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl mb-6 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-4">
            <h3 className="font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-2">
              <Store className="w-4 h-4 text-brand-400" /> Basic Details
            </h3>
            
            <div>
              <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Kitchen Name</label>
              <input
                required
                type="text"
                placeholder="e.g. Grandma's Healthy Eats"
                className="input-field w-full"
                value={formData.kitchenName}
                onChange={(e) => setFormData({ ...formData, kitchenName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Display Image URL (Optional)</label>
              <div className="relative">
                <ImageIcon className="absolute left-3 top-3 w-5 h-5 text-stone-500" />
                <input
                  type="url"
                  placeholder="https://unsplash.com/..."
                  className="input-field w-full pl-10"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-2 pt-4">
              <MapPin className="w-4 h-4 text-brand-400" /> Location
            </h3>
            
            <div>
              <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Address Line 1</label>
              <input
                required
                type="text"
                placeholder="Building, Street Name"
                className="input-field w-full"
                value={formData.addressLine1}
                onChange={(e) => setFormData({ ...formData, addressLine1: e.target.value })}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">City</label>
                <input
                  required
                  type="text"
                  placeholder="Mumbai"
                  className="input-field w-full"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">Pincode</label>
                <input
                  required
                  type="text"
                  placeholder="400001"
                  className="input-field w-full"
                  value={formData.pincode}
                  onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-semibold text-white flex items-center gap-2 border-b border-white/10 pb-2 pt-4">
              <ShieldCheck className="w-4 h-4 text-brand-400" /> Compliance
            </h3>
            
            <div>
              <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest mb-1">FSSAI License Number</label>
              <input
                required
                type="text"
                placeholder="14-digit FSSAI number"
                pattern="[0-9]{14}"
                title="Please enter a valid 14-digit FSSAI license number"
                className="input-field w-full font-mono"
                value={formData.fssai}
                onChange={(e) => setFormData({ ...formData, fssai: e.target.value })}
              />
              <p className="text-[10px] text-stone-500 mt-1">This will be verified by our admin team before you can start receiving orders.</p>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-4 mt-8 flex items-center justify-center font-bold"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Submit Kitchen Registration"}
          </button>
        </form>
      </div>
    </div>
  );
}
