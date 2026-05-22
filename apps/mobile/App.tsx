import { StatusBar } from "expo-status-bar";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { AuthProvider, useAuth, type AppRole } from "./src/auth/auth-context";
import { OnboardingScreen } from "./src/features/onboarding/onboarding-screen";

export default function App() {
  return (
    <AuthProvider>
      <RoleGate />
      <StatusBar style="auto" />
    </AuthProvider>
  );
}

function RoleGate() {
  const { user, profile, signOut } = useAuth();

  if (!user || !profile || profile.role === "user") {
    return <OnboardingScreen />;
  }

  return <RoleHome role={profile.role} name={profile.name} onSignOut={signOut} />;
}

function RoleHome({ role, name, onSignOut }: { role: Exclude<AppRole, "user">; name: string; onSignOut: () => void }) {
  const content = {
    provider: {
      title: "Kitchen partner dashboard",
      subtitle: "Manage orders, kitchen status, menus, and compliance from your partner workspace.",
      stats: ["Live orders", "Menu availability", "Trust score", "Kitchen documents"]
    },
    driver: {
      title: "Driver dashboard",
      subtitle: "View ready pickups, active deliveries, route progress, and handoff verification.",
      stats: ["Available pickups", "Active deliveries", "Earnings", "QR handoff"]
    },
    admin: {
      title: "Admin dashboard",
      subtitle: "Review kitchens, monitor platform health, and manage operational controls.",
      stats: ["Kitchen approvals", "Users", "Orders", "Trust review"]
    }
  }[role];

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.eyebrow}>Signed in as {name}</Text>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.subtitle}>{content.subtitle}</Text>
        </View>

        <View style={styles.grid}>
          {content.stats.map((item) => (
            <View key={item} style={styles.card}>
              <Text style={styles.cardLabel}>{item}</Text>
              <Text style={styles.cardValue}>Ready</Text>
            </View>
          ))}
        </View>

        <Pressable style={styles.button} onPress={onSignOut}>
          <Text style={styles.buttonText}>Sign out</Text>
        </Pressable>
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
    gap: 16
  },
  header: {
    gap: 8,
    paddingVertical: 12
  },
  eyebrow: {
    color: "#f97316",
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase"
  },
  title: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800"
  },
  subtitle: {
    color: "#c7c7c7",
    fontSize: 15,
    lineHeight: 22
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  card: {
    width: "47%",
    minHeight: 96,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#2f2f2f",
    backgroundColor: "#1b1b1b",
    padding: 12,
    justifyContent: "space-between"
  },
  cardLabel: {
    color: "#d1d1d1",
    fontSize: 13,
    fontWeight: "600"
  },
  cardValue: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800"
  },
  button: {
    alignSelf: "flex-start",
    backgroundColor: "#3b82f6",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 11
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700"
  }
});
