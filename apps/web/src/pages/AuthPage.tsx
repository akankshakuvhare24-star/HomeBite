import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { ChefHat, Mail, Lock, User, Eye, EyeOff, Loader2 } from "lucide-react";
import { Logo } from "../components/brand/Logo";

export function AuthPage() {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [selectedRole, setSelectedRole] = useState<"user" | "provider" | "driver">("user");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState("");
  const { login, register, resetPassword, isLoading } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      if (tab === "register") {
        await register(name || "HomeBite User", email, password, selectedRole);
        if (selectedRole === "provider") {
          navigate("/provider-onboarding");
        } else if (selectedRole === "driver") {
          navigate("/driver");
        } else {
          navigate("/onboarding");
        }
        return;
      }
      
      const role = await login(email, password, selectedRole);
      navigate(
        role === "admin"
          ? "/admin"
          : role === "provider"
          ? "/provider"
          : role === "driver"
          ? "/driver"
          : "/home"
      );
    } catch (err: any) {
      console.error("Auth error:", err);
      const message = err?.message || "Invalid credentials. Try again.";
      if (tab === "register" && message.includes("account with this email already exists")) {
        setTab("login");
        setError("This email already exists in authentication. Sign in if you know the password, or reset it below.");
        return;
      }
      if (tab === "login" && message.includes("Invalid email or password")) {
        setError("That email exists, but the password does not match. Reset the password if this was a partial signup.");
        return;
      }
      setError(message);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setError("Enter the email address first, then reset the password.");
      return;
    }

    try {
      setError("");
      await resetPassword(email);
      setError("Password reset email sent. After resetting, sign in and the correct dashboard will open.");
    } catch (err: any) {
      console.error("Password reset error:", err);
      setError(err?.message || "Could not send password reset email.");
    }
  };

  return (
    <div className="min-h-dvh bg-hero-gradient flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8 flex flex-col items-center">
          <Logo size="xl" isDarkBg={true} showTagline={true} className="mb-4" />
        </div>

        {/* Card */}
        <div className="glass-card p-8 space-y-6">
          {/* Tabs */}
          <div className="flex bg-surface-900 rounded-xl p-1 gap-1">
            {(["login", "register"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 capitalize ${
                  tab === t
                    ? "bg-brand-gradient text-white shadow-glow-sm"
                    : "text-stone-500 hover:text-stone-300"
                }`}
              >
                {t === "login" ? "Sign In" : "Create Account"}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2 pt-1 pb-1">
              <label className="text-[10px] font-bold text-stone-500 uppercase tracking-wider block">
                {tab === "login" ? "Sign In As" : "Register As"}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "user", label: "Customer" },
                  { id: "provider", label: "Kitchen Partner" },
                  { id: "driver", label: "Driver" }
                ].map((r) => {
                  const isSelected = selectedRole === r.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setSelectedRole(r.id as any)}
                      className={`py-2 px-1 text-xs font-bold rounded-xl border transition-all ${
                        isSelected
                          ? "bg-[#e96e26]/20 border-[#e96e26] text-[#e96e26] shadow-glow-sm"
                          : "bg-white/5 border-white/10 text-stone-400 hover:border-white/20"
                      }`}
                    >
                      {r.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {tab === "register" && (
              <>
                <div className="relative">
                  <User className="absolute left-3 top-3.5 w-4 h-4 text-stone-500" />
                  <input
                    className="input-field pl-10"
                    placeholder="Full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
              </>
            )}

            <div className="relative">
              <Mail className="absolute left-3 top-3.5 w-4 h-4 text-stone-500" />
              <input
                type="email"
                className="input-field pl-10"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="relative">
              <Lock className="absolute left-3 top-3.5 w-4 h-4 text-stone-500" />
              <input
                type={showPass ? "text" : "password"}
                className="input-field pl-10 pr-10"
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <button
                type="button"
                onClick={() => setShowPass(!showPass)}
                className="absolute right-3 top-3.5 text-stone-500 hover:text-stone-300 transition-colors"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            {error && (
              <p className="text-red-400 text-sm text-center bg-red-500/10 rounded-xl py-2 px-3">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-3.5 flex items-center justify-center gap-2" disabled={isLoading}>
              {isLoading ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Signing in…</>
              ) : (
                tab === "login" ? "Sign In" : "Create Account"
              )}
            </button>

            {tab === "login" && (
              <button
                type="button"
                onClick={handleResetPassword}
                className="w-full text-xs font-semibold text-stone-400 hover:text-brand-400 transition-colors"
              >
                Reset password for this email
              </button>
            )}
          </form>
        </div>

        <p className="text-center text-xs text-stone-600 mt-6">
          By signing up you agree to our Terms of Service and Privacy Policy.
        </p>
      </div>
    </div>
  );
}
