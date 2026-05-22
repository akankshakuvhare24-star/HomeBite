import React, { useMemo, useState } from "react";
import {
  Alert,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View
} from "react-native";
import type { DietaryPreference } from "@homebite/shared/types";
import { APP_NAME } from "@homebite/shared/constants";
import { useAuth } from "../../auth/auth-context";
import type { HealthCondition, OnboardingState } from "../../types/onboarding";
import { persistOnboarding } from "./onboarding-service";

const dietaryOptions: DietaryPreference[] = ["vegetarian", "vegan", "jain", "halal", "gluten_free"];
const conditionOptions: HealthCondition[] = ["diabetes", "hypertension", "pcos", "thyroid"];

const initialState: OnboardingState = {
  account: {
    fullName: "",
    email: "",
    password: ""
  },
  health: {
    age: 25,
    weightKg: 60,
    activityLevel: "moderate",
    conditions: []
  },
  dietary: {
    preferences: []
  },
  mealDna: {
    preferredProteinPct: 30,
    preferredCarbPct: 45,
    preferredFatPct: 25,
    avgCalories: 550,
    preferredSpiceLevel: "medium",
    lowSodiumPreference: false
  }
};

function TagSelector({
  value,
  checked,
  onPress
}: {
  value: string;
  checked: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.tag, checked && styles.tagActive]}>
      <Text style={[styles.tagText, checked && styles.tagTextActive]}>{value}</Text>
    </Pressable>
  );
}

export function OnboardingScreen() {
  const { user, signInWithEmail, signUpWithEmail, signOut, isLoading } = useAuth();
  const [state, setState] = useState<OnboardingState>(initialState);
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const totalSteps = 4;
  const progress = useMemo(() => `Step ${step + 1} of ${totalSteps}`, [step]);

  async function submit() {
    try {
      setIsSubmitting(true);
      let authId = user?.id ?? null;

      if (!authId) {
        const session =
          mode === "signup"
            ? await signUpWithEmail({ email: state.account.email, password: state.account.password })
            : await signInWithEmail({ email: state.account.email, password: state.account.password });
        authId = session?.user.id ?? null;
      }

      if (!authId) {
        throw new Error("Authentication incomplete. Confirm email then sign in.");
      }

      await persistOnboarding(authId, state);
      Alert.alert("Success", "Onboarding completed and synced to Supabase.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to save onboarding.";
      Alert.alert("Error", message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>{APP_NAME} onboarding</Text>
        <Text style={styles.subtitle}>{progress}</Text>

        {step === 0 && (
          <View style={styles.card}>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              value={state.account.fullName}
              onChangeText={(text) =>
                setState((prev) => ({ ...prev, account: { ...prev.account, fullName: text } }))
              }
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              value={state.account.email}
              onChangeText={(text) =>
                setState((prev) => ({ ...prev, account: { ...prev.account, email: text } }))
              }
            />
            <TextInput
              style={styles.input}
              placeholder="Password"
              secureTextEntry
              value={state.account.password}
              onChangeText={(text) =>
                setState((prev) => ({ ...prev, account: { ...prev.account, password: text } }))
              }
            />
            <View style={styles.row}>
              <Pressable style={[styles.button, mode === "signup" && styles.buttonActive]} onPress={() => setMode("signup")}>
                <Text style={styles.buttonText}>Email sign up</Text>
              </Pressable>
              <Pressable style={[styles.button, mode === "signin" && styles.buttonActive]} onPress={() => setMode("signin")}>
                <Text style={styles.buttonText}>Email sign in</Text>
              </Pressable>
            </View>
          </View>
        )}

        {step === 1 && (
          <View style={styles.card}>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(state.health.age)}
              onChangeText={(text) =>
                setState((prev) => ({ ...prev, health: { ...prev.health, age: Number(text) || 0 } }))
              }
              placeholder="Age"
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(state.health.weightKg)}
              onChangeText={(text) =>
                setState((prev) => ({ ...prev, health: { ...prev.health, weightKg: Number(text) || 0 } }))
              }
              placeholder="Weight (kg)"
            />
            <Text style={styles.label}>Activity level</Text>
            <View style={styles.row}>
              {(["sedentary", "light", "moderate", "active"] as const).map((level) => (
                <TagSelector
                  key={level}
                  value={level}
                  checked={state.health.activityLevel === level}
                  onPress={() =>
                    setState((prev) => ({ ...prev, health: { ...prev.health, activityLevel: level } }))
                  }
                />
              ))}
            </View>
            <Text style={styles.label}>Conditions</Text>
            <View style={styles.row}>
              {conditionOptions.map((condition) => {
                const checked = state.health.conditions.includes(condition);
                return (
                  <TagSelector
                    key={condition}
                    value={condition}
                    checked={checked}
                    onPress={() =>
                      setState((prev) => ({
                        ...prev,
                        health: {
                          ...prev.health,
                          conditions: checked
                            ? prev.health.conditions.filter((current) => current !== condition)
                            : [...prev.health.conditions, condition]
                        }
                      }))
                    }
                  />
                );
              })}
            </View>
          </View>
        )}

        {step === 2 && (
          <View style={styles.card}>
            <Text style={styles.label}>Dietary preferences</Text>
            <View style={styles.row}>
              {dietaryOptions.map((pref) => {
                const checked = state.dietary.preferences.includes(pref);
                return (
                  <TagSelector
                    key={pref}
                    value={pref}
                    checked={checked}
                    onPress={() =>
                      setState((prev) => ({
                        ...prev,
                        dietary: {
                          preferences: checked
                            ? prev.dietary.preferences.filter((current) => current !== pref)
                            : [...prev.dietary.preferences, pref]
                        }
                      }))
                    }
                  />
                );
              })}
            </View>
          </View>
        )}

        {step === 3 && (
          <View style={styles.card}>
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(state.mealDna.preferredProteinPct)}
              placeholder="Protein %"
              onChangeText={(text) =>
                setState((prev) => ({
                  ...prev,
                  mealDna: { ...prev.mealDna, preferredProteinPct: Number(text) || 0 }
                }))
              }
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(state.mealDna.preferredCarbPct)}
              placeholder="Carbs %"
              onChangeText={(text) =>
                setState((prev) => ({
                  ...prev,
                  mealDna: { ...prev.mealDna, preferredCarbPct: Number(text) || 0 }
                }))
              }
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(state.mealDna.preferredFatPct)}
              placeholder="Fat %"
              onChangeText={(text) =>
                setState((prev) => ({
                  ...prev,
                  mealDna: { ...prev.mealDna, preferredFatPct: Number(text) || 0 }
                }))
              }
            />
            <TextInput
              style={styles.input}
              keyboardType="numeric"
              value={String(state.mealDna.avgCalories)}
              placeholder="Average calories"
              onChangeText={(text) =>
                setState((prev) => ({
                  ...prev,
                  mealDna: { ...prev.mealDna, avgCalories: Number(text) || 0 }
                }))
              }
            />
            <Text style={styles.label}>Spice preference</Text>
            <View style={styles.row}>
              {(["mild", "medium", "spicy"] as const).map((spice) => (
                <TagSelector
                  key={spice}
                  value={spice}
                  checked={state.mealDna.preferredSpiceLevel === spice}
                  onPress={() =>
                    setState((prev) => ({ ...prev, mealDna: { ...prev.mealDna, preferredSpiceLevel: spice } }))
                  }
                />
              ))}
            </View>
            <View style={styles.switchRow}>
              <Text style={styles.label}>Prefer low sodium meals</Text>
              <Switch
                value={state.mealDna.lowSodiumPreference}
                onValueChange={(value) =>
                  setState((prev) => ({ ...prev, mealDna: { ...prev.mealDna, lowSodiumPreference: value } }))
                }
              />
            </View>
          </View>
        )}

        <View style={styles.row}>
          {step > 0 && (
            <Pressable style={styles.button} onPress={() => setStep((prev) => prev - 1)}>
              <Text style={styles.buttonText}>Back</Text>
            </Pressable>
          )}
          {step < totalSteps - 1 ? (
            <Pressable style={styles.button} onPress={() => setStep((prev) => prev + 1)}>
              <Text style={styles.buttonText}>Next</Text>
            </Pressable>
          ) : (
            <Pressable style={styles.button} onPress={submit} disabled={isSubmitting || isLoading}>
              <Text style={styles.buttonText}>{isSubmitting ? "Saving..." : "Finish onboarding"}</Text>
            </Pressable>
          )}
          {!!user && (
            <Pressable style={styles.button} onPress={signOut}>
              <Text style={styles.buttonText}>Sign out</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#101010"
  },
  content: {
    padding: 16,
    gap: 12
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#ffffff"
  },
  subtitle: {
    color: "#b0b0b0"
  },
  card: {
    backgroundColor: "#1b1b1b",
    borderWidth: 1,
    borderColor: "#2b2b2b",
    borderRadius: 12,
    padding: 12,
    gap: 10
  },
  input: {
    backgroundColor: "#252525",
    borderColor: "#3a3a3a",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    color: "#ffffff"
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8
  },
  button: {
    backgroundColor: "#3b82f6",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10
  },
  buttonActive: {
    backgroundColor: "#1d4ed8"
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "600"
  },
  tag: {
    borderWidth: 1,
    borderColor: "#4a4a4a",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6
  },
  tagActive: {
    borderColor: "#3b82f6",
    backgroundColor: "#1e3a8a"
  },
  tagText: {
    color: "#d1d1d1"
  },
  tagTextActive: {
    color: "#ffffff"
  },
  label: {
    color: "#d1d1d1",
    fontWeight: "500"
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  }
});
