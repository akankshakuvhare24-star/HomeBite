import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { Loader2, Store, MapPin, FileCheck } from "lucide-react";

export function ProviderOnboardingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(1);
  const [isSaving, setIsSaving] = useState(false);

  // Form states
  const [kitchenName, setKitchenName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [fssai, setFssai] = useState("");

  if (!user || user.role !== "provider") {
    return <PageWrapper><p className="p-6">Unauthorized</p></PageWrapper>;
  }

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from("home_kitchens")
        .insert({
          owner_user_id: user.id,
          kitchen_name: kitchenName,
          description,
          address,
          city,
          fssai_license: fssai,
          approval_status: "approved"
        });

      if (error) throw error;
      
      navigate("/provider");
    } catch (err: any) {
      console.error(err);
      alert(err.message || "Failed to complete onboarding");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageWrapper>
      <div className="max-w-md mx-auto p-6 flex flex-col min-h-[80vh]">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-white mb-2">
            Set up your Kitchen
          </h1>
          <p className="text-stone-400">
            Let's get your home kitchen ready to receive orders.
          </p>
        </div>

        {step === 1 && (
          <div className="flex-1 space-y-6 animate-fade-in">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">Kitchen Name</label>
                <div className="relative">
                  <Store className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
                  <input
                    type="text"
                    value={kitchenName}
                    onChange={e => setKitchenName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-stone-900 border border-stone-800 rounded-xl text-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none transition-all"
                    placeholder="E.g. Priya's Authentic Meals"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={e => setDescription(e.target.value)}
                  className="w-full p-4 bg-stone-900 border border-stone-800 rounded-xl text-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none transition-all resize-none"
                  placeholder="Tell customers about your cooking style..."
                  rows={3}
                />
              </div>
            </div>
            
            <button 
              onClick={() => setStep(2)}
              disabled={!kitchenName || !description}
              className="w-full btn-primary py-4 rounded-xl disabled:opacity-50 mt-8 font-bold"
            >
              Continue
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="flex-1 space-y-6 animate-fade-in flex flex-col">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
                  <input
                    type="text"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-stone-900 border border-stone-800 rounded-xl text-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none transition-all"
                    placeholder="Street address, building, etc."
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={e => setCity(e.target.value)}
                  className="w-full px-4 py-3 bg-stone-900 border border-stone-800 rounded-xl text-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none transition-all"
                  placeholder="City"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-300 mb-1">FSSAI Registration (Optional for now)</label>
                <div className="relative">
                  <FileCheck className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-stone-500" />
                  <input
                    type="text"
                    value={fssai}
                    onChange={e => setFssai(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-stone-900 border border-stone-800 rounded-xl text-white focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none transition-all"
                    placeholder="FSSAI number if available"
                  />
                </div>
              </div>
            </div>

            <div className="mt-auto flex gap-3 pt-8">
              <button 
                onClick={() => setStep(1)}
                className="px-6 py-4 rounded-xl border border-stone-700 text-stone-300 hover:bg-stone-800 transition-colors font-bold"
              >
                Back
              </button>
              <button 
                onClick={handleSave}
                disabled={isSaving || !address || !city}
                className="flex-1 btn-primary py-4 rounded-xl flex items-center justify-center gap-2 font-bold disabled:opacity-50"
              >
                {isSaving ? <Loader2 className="w-5 h-5 animate-spin" /> : "Complete Setup"}
              </button>
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
