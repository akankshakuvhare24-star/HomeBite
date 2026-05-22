export const APP_NAME = "HomeBite";
export const APP_TAGLINE = "Trust-first, health-aware home-cooked meals";
export const APP_VERSION = "1.0.0";

export const ORDER_STATUSES = [
  "pending",
  "accepted",
  "preparing",
  "ready",
  "picked_up",
  "delivered",
  "completed",
] as const;

export const TRUST_TIERS = {
  verified: { label: "Verified", min: 70, color: "emerald" },
  trusted: { label: "Trusted", min: 85, color: "blue" },
  elite: { label: "Elite", min: 95, color: "brand" },
} as const;

export const TRUST_WEIGHTS = {
  deliveryAccuracy: 0.3,
  hygieneCompliance: 0.25,
  orderConsistency: 0.2,
  feedbackSentiment: 0.15,
  responseTime: 0.1,
} as const;

export const DIET_LABELS: Record<string, string> = {
  vegetarian: "🥦 Vegetarian",
  vegan: "🌱 Vegan",
  jain: "🌿 Jain",
  halal: "☪️ Halal",
  gluten_free: "🌾 Gluten-Free",
  keto: "🥑 Keto",
  paleo: "🍖 Paleo",
  low_sodium: "🧂 Low-Sodium",
  none: "🍴 Standard",
};

export const ALLERGEN_LABELS: Record<string, string> = {
  nuts: "🥜 Nuts",
  dairy: "🥛 Dairy",
  gluten: "🌾 Gluten",
  eggs: "🥚 Eggs",
  soy: "🫘 Soy",
  shellfish: "🦐 Shellfish",
  sesame: "🌰 Sesame",
  "Peanuts": "🥜 Peanuts",
  "Tree Nuts": "🌰 Tree Nuts",
  "Dairy": "🥛 Dairy",
  "Eggs": "🥚 Eggs",
  "Soy": "🫘 Soy",
  "Wheat/Gluten": "🌾 Wheat/Gluten",
  "Shellfish": "🦐 Shellfish",
  "Fish": "🐟 Fish",
};

export const CUISINE_TYPES = [
  "North Indian",
  "South Indian",
  "Bengali",
  "Maharashtrian",
  "Punjabi",
  "Gujarati",
  "Rajasthani",
  "Kerala",
  "Mughlai",
  "Continental",
  "Chinese",
  "Mediterranean",
];

export const CATEGORIES = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Snacks",
  "Desserts",
  "Beverages",
];

export const QR_VERIFY_BASE_URL = "/verify";
export const REDIS_TTL_RECOMMENDATIONS = 3600; // 1 hour
export const REDIS_TTL_QR = 600; // 10 min
export const REDIS_TTL_TRUST = 300; // 5 min
export const MAX_ORDERS_PER_MINUTE = 3;
export const KITCHEN_CONFIRM_WINDOW_MS = 5 * 60 * 1000; // 5 min
