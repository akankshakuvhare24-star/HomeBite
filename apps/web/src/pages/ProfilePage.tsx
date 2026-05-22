import React, { useState, useEffect } from "react";
import { User, LogOut, Heart, Clock, TrendingUp, AlertTriangle, Loader2, Sparkles, Phone, Camera, Check } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { Link } from "react-router-dom";
import { MealDNACard } from "../components/features/MealDNACard";
import { AddressBookCard } from "../components/features/AddressBookCard";
import { useAuth } from "../context/AuthContext";
import { DIET_LABELS, type DietaryPreference, type AllergenFlag } from "@homebite/shared";
import { supabase } from "../lib/supabase";

const ALLERGY_OPTIONS: AllergenFlag[] = ["Tree Nuts", "Dairy", "Eggs", "Soy", "Wheat/Gluten", "Shellfish", "Fish"];
const DIET_OPTIONS: DietaryPreference[] = ["vegan", "vegetarian", "keto", "paleo"];
const HEALTH_CONDITIONS = ["Diabetic", "Hypertension", "PCOS", "Thyroid", "Celiac Disease"];

// Gorgeous preset avatars with food illustrations/cooking theme
const AVATAR_PRESETS = [
  { label: "🥗 Salad Chef", url: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=150&auto=format&fit=crop&q=80" },
  { label: "🍲 Stew Master", url: "https://images.unsplash.com/photo-1547592180-85f173990554?w=150&auto=format&fit=crop&q=80" },
  { label: "🍞 Baker", url: "https://images.unsplash.com/photo-1509440159596-0249088772ff?w=150&auto=format&fit=crop&q=80" },
  { label: "🍕 Pizza Lover", url: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=150&auto=format&fit=crop&q=80" },
  { label: "🍱 Bento Maker", url: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=150&auto=format&fit=crop&q=80" },
];

export function ProfilePage() {
  const { user, healthProfile, dnaProfile, logout, updateHealth, refreshAuth } = useAuth();
  const [activeTab, setActiveTab] = useState<"dna" | "preferences" | "settings">("dna");
  const [isUpdating, setIsUpdating] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  // Profile Edit states
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editAvatarUrl, setEditAvatarUrl] = useState("");
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Sync edit states when user hydrates
  useEffect(() => {
    if (user) {
      setEditName(user.name || "");
      setEditPhone(user.defaultPhone || "");
      setEditAvatarUrl(user.avatarUrl || "");
      setAvatarError(false);
    }
  }, [user]);

  if (!user) return null;

  const getInitials = (name: string) => {
    return name
      .trim()
      .split(/\s+/)
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "HB";
  };

  const handleToggleDiet = async (diet: DietaryPreference) => {
    if (!healthProfile) return;
    const current = healthProfile.dietaryPreferences;
    const updated = current.includes(diet) 
      ? current.filter(d => d !== diet) 
      : [...current, diet];
    
    setIsUpdating(true);
    const { error } = await supabase
      .from("health_profiles")
      .update({ dietary_preferences: updated })
      .eq("user_id", user.id);
    
    if (!error) updateHealth({ ...healthProfile, dietaryPreferences: updated });
    setIsUpdating(false);
  };

  const handleToggleAllergy = async (allergy: AllergenFlag) => {
    if (!healthProfile) return;
    const current = healthProfile.allergies;
    const updated = current.includes(allergy) 
      ? current.filter(a => a !== allergy) 
      : [...current, allergy];
    
    setIsUpdating(true);
    const { error } = await supabase
      .from("health_profiles")
      .update({ conditions: updated }) 
      .eq("user_id", user.id);
    
    if (!error) updateHealth({ ...healthProfile, allergies: updated });
    setIsUpdating(false);
  };

  const handleUpdateCalorie = async (goal: number) => {
    if (!healthProfile) return;
    setIsUpdating(true);
    
    const { error } = await supabase
      .from("meal_dna_profiles")
      .update({ 
        dna_profile: { 
          avg_calorie_band: goal,
          updated_at: new Date().toISOString()
        } 
      })
      .eq("user_id", user.id);
    
    if (!error) updateHealth({ ...healthProfile, caloricGoal: goal });
    setIsUpdating(false);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setSaveSuccess(false);
    setSaveError("");

    try {
      const { error: updateError } = await supabase
        .from("users")
        .update({
          full_name: editName.trim(),
          default_phone: editPhone.trim(),
          avatar_url: editAvatarUrl.trim() || null,
        })
        .eq("id", user.id);

      if (updateError) throw updateError;

      // Hydrate local session
      await refreshAuth();
      setSaveSuccess(true);
      setAvatarError(false);

      // Dismiss success alert automatically
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || "Failed to update profile info.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <PageWrapper>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-white">My Profile</h1>
          {isUpdating && <Loader2 className="w-5 h-5 text-brand-500 animate-spin" />}
        </div>

        {/* Header Hero Card */}
        <div className="glass-card p-6 flex flex-col sm:flex-row items-center gap-6 text-center sm:text-left relative overflow-hidden">
          {/* Subtle branding background pattern */}
          <div className="absolute top-0 right-0 w-24 h-24 bg-[#e96e26]/5 rounded-bl-[80px] -z-10" />

          {/* Profile Photo Display */}
          <div className="relative">
            {user.avatarUrl && !avatarError ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="w-24 h-24 rounded-full ring-4 ring-brand-500/20 object-cover bg-surface-900"
                onError={() => setAvatarError(true)}
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-[#1d4b73] via-[#e96e26] to-[#f5af3f] flex items-center justify-center text-white font-display text-3xl font-extrabold shadow-glow ring-4 ring-white/10">
                {getInitials(user.name)}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 bg-brand-500 rounded-full p-1.5 border-4 border-surface-950 shadow-lg">
              <Heart className="w-3.5 h-3.5 text-white" />
            </div>
          </div>

          <div className="flex-1">
            <h2 className="text-2xl font-bold text-white tracking-tight">{user.name}</h2>
            <p className="text-stone-400 font-medium text-sm">{user.email}</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 mt-3">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20">
                Verified {user.role === "provider" ? "Kitchen Owner" : user.role === "driver" ? "Delivery Partner" : "Customer"}
              </div>
              <div className="text-xs font-medium text-stone-500">
                Member since {new Date(user.createdAt).getFullYear()}
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex bg-surface-900 rounded-xl p-1 gap-1 border border-white/5 shadow-inner">
          {(["dna", "preferences", "settings"] as const).map((t) => (
            <button
              key={t}
              className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all capitalize tracking-tight ${
                activeTab === t 
                  ? "bg-white/10 text-white shadow-md border border-white/5" 
                  : "text-stone-500 hover:text-stone-300"
              }`}
              onClick={() => setActiveTab(t)}
            >
              {t === "dna" ? "Health DNA" : t}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {activeTab === "dna" && dnaProfile && (
          <div className="animate-fade-up">
            <MealDNACard dna={dnaProfile} />
            <div className="mt-4 p-4 bg-brand-500/10 border border-brand-500/20 rounded-xl flex items-start gap-3 shadow-glow-sm">
              <TrendingUp className="w-5 h-5 text-brand-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="font-bold text-brand-300 text-xs uppercase tracking-widest mb-1">DNA Intelligence</h4>
                <p className="text-xs text-brand-200/70 leading-relaxed">
                  Your profile is {dnaProfile.healthGoalAlignment}% aligned with your current activity level. 
                  HomeBite AI suggests increasing complex carbohydrates on workout days.
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "preferences" && healthProfile && (
          <div className="space-y-4 animate-fade-up">
            <div className="glass-card p-6">
              <h3 className="font-semibold text-white mb-4">Dietary Identity</h3>
              <div className="flex flex-wrap gap-2">
                {DIET_OPTIONS.map((diet) => (
                  <button
                    key={diet}
                    onClick={() => handleToggleDiet(diet)}
                    disabled={isUpdating}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
                      healthProfile.dietaryPreferences.includes(diet)
                        ? "bg-brand-500/20 border-brand-500 text-brand-400"
                        : "bg-white/5 border-white/10 text-stone-400 hover:border-white/20"
                    }`}
                  >
                    {DIET_LABELS[diet] ?? diet}
                  </button>
                ))}
              </div>
            </div>

            <div className="glass-card p-6">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-rose-500" />
                <h3 className="font-semibold text-white">Allergies & Sensitivities</h3>
              </div>
              <div className="flex flex-wrap gap-2 mb-6">
                {ALLERGY_OPTIONS.map((a) => (
                  <button
                    key={a}
                    onClick={() => handleToggleAllergy(a)}
                    disabled={isUpdating}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                      healthProfile.allergies.includes(a)
                        ? "bg-rose-500/20 border-rose-500 text-rose-400"
                        : "bg-white/5 border-white/10 text-stone-500 hover:border-white/20"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 mb-4">
                <Heart className="w-5 h-5 text-emerald-500" />
                <h3 className="font-semibold text-white">Health Conditions</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {HEALTH_CONDITIONS.map((c) => (
                  <button
                    key={c}
                    onClick={() => handleToggleAllergy(c as any)}
                    disabled={isUpdating}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                      healthProfile.allergies.includes(c as any)
                        ? "bg-emerald-500/20 border-emerald-500 text-emerald-400"
                        : "bg-white/5 border-white/10 text-stone-500 hover:border-white/20"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="glass-card p-6">
              <h3 className="font-semibold text-white mb-4">Daily Caloric Target</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-end">
                  <p className="text-3xl font-display font-bold text-white">{healthProfile.caloricGoal} <span className="text-sm font-sans font-normal text-stone-500">kcal</span></p>
                  <p className="text-xs font-bold text-brand-400 uppercase tracking-widest">{healthProfile.activityLevel} activity</p>
                </div>
                <input 
                  type="range" 
                  min="1200" 
                  max="4000" 
                  step="100"
                  value={healthProfile.caloricGoal}
                  onChange={(e) => handleUpdateCalorie(Number(e.target.value))}
                  disabled={isUpdating}
                  className="w-full accent-brand-500 h-1.5 bg-stone-800 rounded-lg appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === "settings" && (
          <div className="space-y-4 animate-fade-up">
            {/* Elegant Profile Editor Form */}
            <form onSubmit={handleSaveProfile} className="glass-card p-6 space-y-5">
              <h3 className="font-semibold text-white mb-2 flex items-center gap-2">
                <Camera className="w-5 h-5 text-brand-400" />
                <span>Personal Settings</span>
              </h3>

              {saveSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 text-sm font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  <span>Profile updated successfully!</span>
                </div>
              )}

              {saveError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400 text-sm font-semibold">
                  {saveError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Name */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-wider">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-500" />
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Your name"
                      className="input-field pl-10 text-sm"
                    />
                  </div>
                </div>

                {/* Mobile */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-stone-500 uppercase tracking-wider">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-500" />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Your phone number"
                      className="input-field pl-10 text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Avatar Preset Selector */}
              <div className="space-y-2 pt-2">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-wider block">Choose Avatar Preset</label>
                <div className="flex flex-wrap gap-3">
                  {AVATAR_PRESETS.map((preset) => {
                    const isSelected = editAvatarUrl === preset.url;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setEditAvatarUrl(preset.url)}
                        className={`flex items-center gap-2 p-1.5 pr-3 rounded-full border transition-all text-xs font-bold ${
                          isSelected
                            ? "bg-brand-500/20 border-brand-500 text-brand-400 ring-2 ring-brand-500/30"
                            : "bg-white/5 border-white/10 text-stone-400 hover:border-white/20"
                        }`}
                      >
                        <img src={preset.url} alt={preset.label} className="w-6 h-6 rounded-full object-cover" />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Custom Avatar URL input */}
              <div className="space-y-1.5 pt-2">
                <label className="text-xs font-bold text-stone-500 uppercase tracking-wider">Custom Avatar URL</label>
                <input
                  type="url"
                  value={editAvatarUrl}
                  onChange={(e) => setEditAvatarUrl(e.target.value)}
                  placeholder="https://example.com/avatar.jpg"
                  className="input-field text-sm"
                />
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={isUpdating}
                className="w-full btn-primary text-sm py-3 font-bold uppercase tracking-widest mt-2 flex items-center justify-center gap-2 shadow-glow"
              >
                {isUpdating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Changes</span>
                )}
              </button>
            </form>

            {/* Address Book */}
            <div className="glass-card p-6">
              <AddressBookCard userId={user.id} />
            </div>

            <div className="glass-card p-2 flex flex-col">
              <button className="flex items-center gap-3 p-4 hover:bg-white/5 rounded-xl transition-colors text-left group">
                <Clock className="w-5 h-5 text-stone-400 group-hover:text-brand-400" />
                <div className="flex-1">
                  <p className="font-medium text-stone-200">Order History</p>
                  <p className="text-xs text-stone-500">View past orders and tracking</p>
                </div>
              </button>
              
              <Link to="/subscribe" className="flex items-center gap-3 p-4 hover:bg-brand-500/10 rounded-xl transition-colors text-left group border-t border-white/5 mt-2 pt-4">
                <Sparkles className="w-5 h-5 text-brand-400 animate-pulse" />
                <div className="flex-1">
                  <p className="font-bold text-brand-300">HomeBite Plus</p>
                  <p className="text-xs text-brand-200/70">Manage your subscription</p>
                </div>
              </Link>
            </div>

            <button onClick={logout} className="w-full glass-card p-4 flex items-center justify-center gap-2 text-rose-400 hover:bg-rose-500/10 transition-colors font-bold uppercase tracking-widest text-xs">
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}
