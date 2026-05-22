import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  type ReactNode,
} from "react";
import type { User, HealthProfile, DietaryPreference } from "@homebite/shared";
import { MOCK_DNA } from "../data/mockData";
import { supabase } from "../lib/supabase";
export const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === 'true';

interface AuthContextType {
  user: User | null;
  authUserId: string | null;
  healthProfile: HealthProfile | null;
  dnaProfile: typeof MOCK_DNA | null;
  isLoading: boolean;
  login: (email: string, password: string, role?: User["role"]) => Promise<User["role"]>;
  register: (name: string, email: string, password: string, role?: User["role"]) => Promise<User["role"]>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => void;
  updateHealth: (profile: HealthProfile) => void;
  refreshAuth: () => Promise<void>;
}

const MOCK_USER: User = {
  id: "u1",
  name: "Arjun Sharma",
  email: "arjun@example.com",
  avatarUrl: "https://i.pravatar.cc/80?img=12",
  role: "user",
  createdAt: "2026-01-15T10:00:00Z",
};

const MOCK_PROVIDER: User = {
  id: "u2",
  name: "Ananya Gupta",
  email: "ananya@homebite.in",
  avatarUrl: "https://i.pravatar.cc/80?img=5",
  role: "provider",
  createdAt: "2025-11-01T10:00:00Z",
};

const MOCK_ADMIN: User = {
  id: "admin1",
  name: "Admin",
  email: "admin@homebite.in",
  role: "admin",
  createdAt: "2025-01-01T00:00:00Z",
};

const MOCK_HEALTH: HealthProfile = {
  userId: "u1",
  age: 28,
  weightKg: 72,
  activityLevel: "moderate",
  conditions: [],
  dietaryPreferences: ["vegetarian"],
  allergies: [],
  caloricGoal: 2000,
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authUserId, setAuthUserId] = useState<string | null>(null);
  const [healthProfile, setHealthProfile] = useState<HealthProfile | null>(null);
  const [dnaProfile, setDnaProfile] = useState<typeof MOCK_DNA | null>(null);
  const [isLoading, setIsLoading] = useState(true); // Start true to avoid flash

  const mapRole = (role: string | null | undefined): User["role"] => {
    const normalizedRole = role?.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (normalizedRole === "admin") return "admin";
    if (
      normalizedRole === "kitchen_owner" ||
      normalizedRole === "kitchen_partner" ||
      normalizedRole === "partner" ||
      normalizedRole === "provider"
    ) {
      return "provider";
    }
    if (normalizedRole === "driver" || normalizedRole === "delivery_partner") return "driver";
    return "user";
  };

  const toDatabaseRole = (role: User["role"]): string => {
    if (role === "provider") return "provider";
    if (role === "driver") return "driver";
    if (role === "admin") return "admin";
    return "customer";
  };

  const hydrateUserState = async (
    authUid: string,
    fallbackEmail: string,
    fallbackName = "HomeBite User",
    selectedRole: User["role"] = "user"
  ) => {
    const { data: userRow, error: userError } = await supabase
      .from("users")
      .select("id, full_name, role, created_at, default_phone, default_address_json, subscription_plan")
      .eq("auth_user_id", authUid)
      .maybeSingle();

    if (userError) throw userError;

    let dbUser = userRow;
    const requestedDbRole = toDatabaseRole(selectedRole);

    if (!dbUser) {
      const { data: insertedUser, error: insertError } = await supabase
        .from("users")
        .insert({
          auth_user_id: authUid,
          full_name: fallbackName,
          role: requestedDbRole,
        })
        .select("id, full_name, role, created_at, default_phone, default_address_json, subscription_plan")
        .single();
      if (insertError) throw insertError;
      dbUser = insertedUser;
    } else if (
      selectedRole !== "user" &&
      selectedRole !== "admin" &&
      (mapRole(dbUser.role) === "user" || dbUser.role !== requestedDbRole)
    ) {
      const { data: updatedUser, error: updateError } = await supabase
        .from("users")
        .update({ role: requestedDbRole })
        .eq("id", dbUser.id)
        .select("id, full_name, role, created_at, default_phone, default_address_json, subscription_plan")
        .single();

      if (updateError) throw updateError;
      dbUser = updatedUser;
    }

    const mappedUser: User = {
      id: dbUser.id,
      name: dbUser.full_name,
      email: fallbackEmail,
      role: mapRole(dbUser.role),
      createdAt: dbUser.created_at,
      subscription_plan: dbUser.subscription_plan ?? undefined,
      defaultPhone: dbUser.default_phone ?? undefined,
      defaultAddressJson: (dbUser.default_address_json as User["defaultAddressJson"]) ?? undefined
    };
    setAuthUserId(authUid);
    setUser(mappedUser);

    const { data: hp } = await supabase
      .from("health_profiles")
      .select("age, weight_kg, activity_level, conditions, dietary_preferences")
      .eq("user_id", dbUser.id)
      .maybeSingle();

    if (hp) {
      const dbAllergies = Array.isArray(hp.conditions) ? (hp.conditions as string[]) : [];
      setHealthProfile({
        userId: dbUser.id,
        age: hp.age ?? 0,
        weightKg: hp.weight_kg ?? 0,
        activityLevel: (hp.activity_level ?? "moderate") as HealthProfile["activityLevel"],
        conditions: dbAllergies,
        dietaryPreferences: (Array.isArray(hp.dietary_preferences) ? hp.dietary_preferences : []) as DietaryPreference[],
        allergies: dbAllergies as any,
        caloricGoal: 2000
      });
    } else {
      setHealthProfile(null);
    }

    const { data: dna } = await supabase
      .from("meal_dna_profiles")
      .select("dna_profile, health_goal_alignment_score")
      .eq("user_id", dbUser.id)
      .maybeSingle();

    if (dna?.dna_profile) {
      const dnaData = dna.dna_profile as Record<string, unknown>;
      const macro = (dnaData.macronutrient_ratio as Record<string, number> | undefined) ?? {};
      setDnaProfile({
        ...MOCK_DNA,
        proteinPct: macro.protein_pct ?? MOCK_DNA.proteinPct,
        carbPct: macro.carb_pct ?? MOCK_DNA.carbPct,
        fatPct: macro.fat_pct ?? MOCK_DNA.fatPct,
        avgCalories: Number(dnaData.avg_calorie_band ?? MOCK_DNA.avgCalories),
        healthGoalAlignment: Number(dna.health_goal_alignment_score ?? MOCK_DNA.healthGoalAlignment)
      });
    } else {
      setDnaProfile(null);
    }
    return mappedUser.role;
  };

  const safeHydrate = async (
    authUid: string,
    fallbackEmail: string,
    fallbackName = "HomeBite User",
    selectedRole: User["role"] = "user"
  ) => {
    try {
      return await hydrateUserState(authUid, fallbackEmail, fallbackName, selectedRole);
    } catch (e) {
      console.warn("Supabase auth failed, entering demo fallback:", e);
      // Populate demo data
      setUser(MOCK_USER);
      setAuthUserId(authUid);
      setHealthProfile(MOCK_HEALTH);
      setDnaProfile(MOCK_DNA);
      return MOCK_USER.role;
    }
  };

  // ─── Session Persistence on Mount ───────────────────────────────────────────
  useEffect(() => {
    let mounted = true;

    // Restore existing session on page load
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!mounted) return;
      if (session?.user) {
        try {
          await safeHydrate(session.user.id, session.user.email ?? "");
        } catch (e) {
          console.error("Failed to restore session, clearing invalid session:", e);
          await supabase.auth.signOut();
        }
      }
      if (mounted) setIsLoading(false);
    });

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === "SIGNED_OUT") {
        setUser(null);
        setAuthUserId(null);
        setHealthProfile(null);
        setDnaProfile(null);
      } else if (session?.user && event === "SIGNED_IN") {
        try {
          await safeHydrate(session.user.id, session.user.email ?? "");
        } catch (e) {
          console.error("Failed to hydrate on sign in:", e);
          await supabase.auth.signOut().catch(() => {});
          if (mounted) setIsLoading(false);
        }
      } else if (event === "TOKEN_REFRESHED" && !session) {
        await supabase.auth.signOut().catch(() => {});
        setUser(null);
        setAuthUserId(null);
        setHealthProfile(null);
        setDnaProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (
    email: string,
    password: string,
    role: User["role"] = "user"
  ): Promise<User["role"]> => {
    setIsLoading(true);
    try {
      // Always clear any existing session state to prevent stale token bugs
      await supabase.auth.signOut().catch(() => {});

      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (!data.user) throw new Error("No user returned from Supabase Auth.");
      
      return await safeHydrate(data.user.id, data.user.email ?? email, "HomeBite User", role);
    } catch (err: any) {
      if (err?.message?.includes("Invalid login credentials")) {
        throw new Error("Invalid email or password. Please try again.");
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (
    name: string,
    email: string,
    password: string,
    role: User["role"] = "user"
  ): Promise<User["role"]> => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role,
            full_name: name
          }
        }
      });
      if (error) throw error;
      if (!data.user) throw new Error("No user returned from Supabase Auth.");
      
      // If email confirmation is enabled, Supabase won't return a session on signup.
      // We must prompt the user to confirm their email before hydrating the public user profile.
      if (!data.session) {
        throw new Error("Registration successful! Please check your email to confirm your account before signing in.");
      }

      return await safeHydrate(data.user.id, data.user.email ?? email, name, role);
    } catch (err: any) {
      if (err?.message?.includes("User already registered")) {
         throw new Error("An account with this email already exists. Please sign in instead.");
      }
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async (email: string): Promise<void> => {
    const redirectTo = `${window.location.origin}/auth`;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
  };

  const logout = () => {
    void supabase.auth.signOut();
    setAuthUserId(null);
    setUser(null);
    setHealthProfile(null);
    setDnaProfile(null);
  };

  const updateHealth = (profile: HealthProfile) => setHealthProfile(profile);

  const refreshAuth = async () => {
    // Try real Supabase session first
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user) {
      await safeHydrate(session.user.id, session.user.email ?? "");
      return;
    }
    // Fallback: Demo mode - use current authUserId from state
    if (authUserId) {
      await safeHydrate(authUserId, user?.email ?? "demo@homebite.in");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authUserId,
        healthProfile,
        dnaProfile,
        isLoading,
        login,
        register,
        resetPassword,
        logout,
        updateHealth,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
