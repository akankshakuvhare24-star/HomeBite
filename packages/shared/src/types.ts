// Shared types for HomeBite
export type OrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "ready"
  | "picked_up"
  | "delivered"
  | "completed";

export type DietaryPreference =
  | "vegetarian"
  | "vegan"
  | "jain"
  | "halal"
  | "gluten_free"
  | "keto"
  | "paleo"
  | "low_sodium"
  | "none";

export type AllergenFlag =
  | "nuts"
  | "dairy"
  | "gluten"
  | "eggs"
  | "soy"
  | "shellfish"
  | "sesame"
  | "Peanuts"
  | "Tree Nuts"
  | "Dairy"
  | "Eggs"
  | "Soy"
  | "Wheat/Gluten"
  | "Shellfish"
  | "Fish";

export type TrustTier = "verified" | "trusted" | "elite";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  role: "user" | "provider" | "admin" | "driver";
  createdAt: string;
  subscription_plan?: string;
  defaultPhone?: string;
  defaultAddressJson?: {
    line1: string;
    line2: string;
    landmark: string;
    pincode: string;
    type: string;
  };
}

export interface HealthProfile {
  userId: string;
  age: number;
  weightKg: number;
  activityLevel: "sedentary" | "light" | "moderate" | "active";
  conditions: string[];
  dietaryPreferences: DietaryPreference[];
  allergies: AllergenFlag[];
  caloricGoal: number;
}

export interface MealDNAProfile {
  userId: string;
  proteinPct: number;
  carbPct: number;
  fatPct: number;
  avgCalories: number;
  sodiumLevel: "low" | "medium" | "high";
  spiceLevel: "mild" | "medium" | "spicy";
  cuisineAffinities: Record<string, number>;
  fiberScore: number;
  healthGoalAlignment: number;
  updatedAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  sourcingRegion: string;
  supplier: string;
  allergens: AllergenFlag[];
  preparationMethod: string;
  nutrition: {
    caloriesPer100g: number;
    proteinG: number;
    carbG: number;
    fatG: number;
    fiberG: number;
    sodiumMg: number;
  };
}

export interface MenuItem {
  id: string;
  kitchenId: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string;
  category: string;
  dietaryTags: DietaryPreference[];
  allergens: AllergenFlag[];
  ingredients: Ingredient[];
  nutritionSummary: {
    calories: number;
    proteinG: number;
    carbG: number;
    fatG: number;
    fiberG: number;
    sodiumMg: number;
  };
  kitchenName?: string;
  kitchenIsOpen?: boolean;
  trustScore?: number;
  qrCodeUrl?: string;
  qrToken?: string;
  isAvailable: boolean;
  prepTimeMin: number;
  rating: number;
  reviewCount: number;
}

export interface Kitchen {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  imageUrl: string;
  address: string;
  city: string;
  trustScore: number;
  trustTier: TrustTier;
  totalOrders: number;
  isVerified: boolean;
  cuisineTypes: string[];
  openingHours: string;
  fssaiLicense: string;
  latitude?: number;
  longitude?: number;
  is_open?: boolean;
}

export interface TrustBreakdown {
  kitchenId: string;
  deliveryAccuracy: number;
  hygieneCompliance: number;
  orderConsistency: number;
  feedbackSentiment: number;
  responseTime: number;
  overallScore: number;
  tier: TrustTier;
  lastUpdated: string;
}

export interface Order {
  id: string;
  userId: string;
  kitchenId: string;
  items: OrderItem[];
  status: OrderStatus;
  total: number;
  deliveryAddress: string;
  qrToken?: string;
  qrCodeUrl?: string;
  placedAt: string;
  estimatedDelivery: string;
  kitchenName: string;
}

export interface OrderItem {
  menuItemId: string;
  kitchenId: string;
  name: string;
  price: number;
  quantity: number;
  imageUrl: string;
}

export interface Review {
  id: string;
  userId: string;
  kitchenId: string;
  orderId: string;
  rating: number;
  comment: string;
  userName: string;
  createdAt: string;
}

export interface CartItem extends OrderItem {
  menuItem: MenuItem;
}
