import React from "react";
import { ShieldCheck, Star, Trophy } from "lucide-react";
import type { TrustTier } from "@homebite/shared";

interface TrustBadgeProps {
  score: number;
  tier: TrustTier;
  size?: "sm" | "md" | "lg";
  showScore?: boolean;
}

const TIER_CONFIG = {
  elite: {
    label: "Elite",
    icon: Trophy,
    className: "badge-elite",
    barColor: "bg-brand-gradient",
  },
  trusted: {
    label: "Trusted",
    icon: Star,
    className: "badge-trusted",
    barColor: "bg-gradient-to-r from-blue-400 to-blue-600",
  },
  verified: {
    label: "Verified",
    icon: ShieldCheck,
    className: "badge-verified",
    barColor: "bg-gradient-to-r from-emerald-400 to-emerald-600",
  },
};

export function TrustBadge({ score, tier, size = "md", showScore = true }: TrustBadgeProps) {
  const config = TIER_CONFIG[tier];
  const Icon = config.icon;

  if (size === "sm") {
    return (
      <span className={config.className}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
    );
  }

  if (size === "lg") {
    return (
      <div className="glass-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className={config.className}>
            <Icon className="w-3.5 h-3.5" />
            {config.label} Kitchen
          </span>
          {showScore && (
            <span className="text-2xl font-display font-bold text-white">{score}</span>
          )}
        </div>
        <div className="dna-bar">
          <div className={`dna-bar-fill ${config.barColor}`} style={{ width: `${score}%` }} />
        </div>
        <p className="text-xs text-stone-500">Trust Score out of 100 · Updated live</p>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className={config.className}>
        <Icon className="w-3 h-3" />
        {config.label}
      </span>
      {showScore && (
        <span className="text-sm font-semibold text-stone-300">{score}/100</span>
      )}
    </div>
  );
}

interface TrustBreakdownProps {
  breakdown: {
    deliveryAccuracy: number;
    hygieneCompliance: number;
    orderConsistency: number;
    feedbackSentiment: number;
    responseTime: number;
  };
}

const SIGNAL_LABELS: Record<string, { label: string; weight: string }> = {
  deliveryAccuracy: { label: "Delivery Accuracy", weight: "30%" },
  hygieneCompliance: { label: "Hygiene Compliance", weight: "25%" },
  orderConsistency: { label: "Order Consistency", weight: "20%" },
  feedbackSentiment: { label: "Feedback Sentiment", weight: "15%" },
  responseTime: { label: "Response Time", weight: "10%" },
};

export function TrustBreakdownCard({ breakdown }: TrustBreakdownProps) {
  return (
    <div className="space-y-3">
      {Object.entries(breakdown).map(([key, value]) => {
        const info = SIGNAL_LABELS[key];
        if (!info) return null;
        return (
          <div key={key}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-stone-400">{info.label}</span>
              <div className="flex items-center gap-2">
                <span className="text-xs text-stone-500">{info.weight}</span>
                <span className="text-xs font-semibold text-white">{value}</span>
              </div>
            </div>
            <div className="dna-bar">
              <div
                className="dna-bar-fill bg-brand-gradient"
                style={{ width: `${value}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
