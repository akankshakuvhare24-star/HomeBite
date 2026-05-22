import React, { createContext, useContext, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";
import { clearSessionTokens, setSessionTokens } from "./session-store";

export type AppRole = "user" | "provider" | "admin" | "driver";

export interface UserProfile {
  id: string;
  name: string;
  role: AppRole;
}

interface SignInPayload {
  email: string;
  password: string;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: UserProfile | null;
  isLoading: boolean;
  signUpWithEmail: (payload: SignInPayload) => Promise<Session | null>;
  signInWithEmail: (payload: SignInPayload) => Promise<Session | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function mapRole(role: string | null | undefined): AppRole {
    const normalizedRole = role?.trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (normalizedRole === "admin") return "admin";
    if (
      normalizedRole === "provider" ||
      normalizedRole === "kitchen_owner" ||
      normalizedRole === "kitchen_partner" ||
      normalizedRole === "partner"
    ) {
      return "provider";
    }
    if (normalizedRole === "driver" || normalizedRole === "delivery_partner") return "driver";
    return "user";
  }

  async function fetchProfile(authUserId: string): Promise<UserProfile | null> {
    const { data, error } = await supabase
      .from("users")
      .select("id, full_name, role")
      .eq("auth_user_id", authUserId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      id: data.id,
      name: data.full_name ?? "HomeBite User",
      role: mapRole(data.role)
    };
  }

  async function applySession(nextSession: Session | null): Promise<Session | null> {
    setSession(nextSession);
    if (nextSession?.access_token && nextSession?.refresh_token) {
      setSessionTokens(nextSession.access_token, nextSession.refresh_token);
      setProfile(await fetchProfile(nextSession.user.id));
    } else {
      clearSessionTokens();
      setProfile(null);
    }
    return nextSession;
  }

  async function signUpWithEmail(payload: SignInPayload): Promise<Session | null> {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password
      });
      if (error) throw error;
      return applySession(data.session ?? null);
    } finally {
      setIsLoading(false);
    }
  }

  async function signInWithEmail(payload: SignInPayload): Promise<Session | null> {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: payload.email,
        password: payload.password
      });
      if (error) throw error;
      return applySession(data.session ?? null);
    } finally {
      setIsLoading(false);
    }
  }

  async function signOut(): Promise<void> {
    await supabase.auth.signOut();
    await applySession(null);
  }

  const value = useMemo<AuthContextValue>(() => {
    return {
      session,
      user: session?.user ?? null,
      profile,
      isLoading,
      signUpWithEmail,
      signInWithEmail,
      signOut
    };
  }, [isLoading, profile, session]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
