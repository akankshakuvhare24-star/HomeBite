import type { DietaryPreference } from "@homebite/shared/types";

export type ActivityLevel = "sedentary" | "light" | "moderate" | "active";
export type HealthCondition = "diabetes" | "hypertension" | "pcos" | "thyroid";
export type SpiceAffinity = "mild" | "medium" | "spicy";

export interface AccountFormState {
  fullName: string;
  email: string;
  password: string;
}

export interface HealthFormState {
  age: number;
  weightKg: number;
  activityLevel: ActivityLevel;
  conditions: HealthCondition[];
}

export interface DietaryFormState {
  preferences: DietaryPreference[];
}

export interface MealDnaSeedState {
  preferredProteinPct: number;
  preferredCarbPct: number;
  preferredFatPct: number;
  avgCalories: number;
  preferredSpiceLevel: SpiceAffinity;
  lowSodiumPreference: boolean;
}

export interface OnboardingState {
  account: AccountFormState;
  health: HealthFormState;
  dietary: DietaryFormState;
  mealDna: MealDnaSeedState;
}
