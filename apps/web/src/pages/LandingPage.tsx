import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Logo } from "../components/brand/Logo";
import { useAuth } from "../context/AuthContext";

export function LandingPage() {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoading) return;

    // Show splash animation for 1.8s, then redirect
    const timer = setTimeout(() => {
      if (user) {
        // Logged-in routing based on role
        if (user.role === "admin") {
          navigate("/admin", { replace: true });
        } else if (user.role === "provider") {
          navigate("/provider", { replace: true });
        } else if (user.role === "driver") {
          navigate("/driver", { replace: true });
        } else {
          navigate("/home", { replace: true });
        }
      } else {
        // Public/guests go to login
        navigate("/auth", { replace: true });
      }
    }, 2200); // 2.2 seconds for full premium animation visibility

    return () => clearTimeout(timer);
  }, [user, isLoading, navigate]);

  return (
    <div className="min-h-dvh bg-hero-gradient flex flex-col items-center justify-center relative overflow-hidden select-none">
      {/* Decorative ambient glowing backdrops matching the logo palette */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#e96e26]/10 rounded-full blur-[100px] animate-pulse-slow" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#1d4b73]/20 rounded-full blur-[120px] animate-pulse-slow" />

      {/* Main Content Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.05 }}
        transition={{
          duration: 0.8,
          ease: [0.16, 1, 0.3, 1], // premium easeOutQuart
        }}
        className="flex flex-col items-center text-center z-10 space-y-6"
      >
        {/* Animated Brand Logo & Typography */}
        <div className="relative p-4 rounded-3xl bg-[#FAF8F2] shadow-2xl flex items-center justify-center border border-[#1d4b73]/10 max-w-sm sm:max-w-md mx-auto">
          <Logo size="xl" useImage={true} />
        </div>

        {/* Loading Spinner / Micro-Interaction */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="flex items-center gap-2 mt-4"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-[#e96e26] animate-bounce [animation-delay:-0.3s]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#f5af3f] animate-bounce [animation-delay:-0.15s]" />
          <div className="w-2.5 h-2.5 rounded-full bg-[#1d4b73] animate-bounce" />
        </motion.div>
      </motion.div>

      {/* Footer Text */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.6 }}
        transition={{ delay: 1 }}
        className="absolute bottom-8 font-sans text-xs tracking-wider text-stone-500 uppercase"
      >
        Verified Kitchens · Trust First
      </motion.div>
    </div>
  );
}
