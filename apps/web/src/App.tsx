import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { CartConflictModal } from "./components/features/CartConflictModal";
import { WifiOff } from "lucide-react";

// Pages
import { LandingPage } from "./pages/LandingPage";
import { AuthPage } from "./pages/AuthPage";
import { HomePage } from "./pages/HomePage";
import { FoodDetailPage } from "./pages/FoodDetailPage";
import { CartPage } from "./pages/CartPage";
import { OrdersPage } from "./pages/OrdersPage";
import { CheckoutPage } from "./pages/CheckoutPage";
import { ProfilePage } from "./pages/ProfilePage";
import { ProviderDashboardPage } from "./pages/ProviderDashboardPage";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { OnboardingPage } from "./pages/OnboardingPage";
import { KitchenDetailPage } from "./pages/KitchenDetailPage";
import { VerifyItemPage } from "./pages/VerifyItemPage";
import { DeliveryVerifyPage } from "./pages/DeliveryVerifyPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SubscriptionPage } from "./pages/SubscriptionPage";
import { OrderTrackingPage } from "./pages/OrderTrackingPage";
import { SearchPage } from "./pages/SearchPage";
import { ProviderOnboardingPage } from "./pages/ProviderOnboardingPage";
import { DriverDashboardPage } from "./pages/DriverDashboardPage";
import { DriverDeliveriesPage, DriverWalletPage } from "./pages/DriverOperationsPages";

// ─── Route Guards ─────────────────────────────────────────────────────────────

/** Requires a specific role */
function RequireRole({ children, role }: { children: JSX.Element; role: User["role"] }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  if (user.role !== role) {
    // Redirect to the user's own dashboard
    const dest = user.role === "provider" ? "/provider" : user.role === "driver" ? "/driver" : user.role === "admin" ? "/admin" : "/home";
    return <Navigate to={dest} replace />;
  }
  return children;
}

/** Requires customer role — redirects providers/drivers/admins to their own dashboard */
function RequireCustomer({ children }: { children: JSX.Element }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/auth" replace />;
  if (user.role !== "user") {
    const dest = user.role === "provider" ? "/provider" : user.role === "driver" ? "/driver" : "/admin";
    return <Navigate to={dest} replace />;
  }
  return children;
}

// ─── Offline Banner ───────────────────────────────────────────────────────────
function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-[100] bg-red-500 text-white px-4 py-2 flex items-center justify-center space-x-2 text-sm font-medium">
      <WifiOff className="w-4 h-4" />
      <span>You are currently offline. Some features may be limited.</span>
    </div>
  );
}

// ─── Routes ───────────────────────────────────────────────────────────────────
function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route path="/verify/:qrToken" element={<VerifyItemPage />} />
      <Route path="/delivery-verify/:token" element={<DeliveryVerifyPage />} />
      <Route path="/subscribe" element={<SubscriptionPage />} />

      {/* Customer-only routes */}
      <Route path="/home" element={<RequireCustomer><HomePage /></RequireCustomer>} />
      <Route path="/food/:id" element={<RequireCustomer><FoodDetailPage /></RequireCustomer>} />
      <Route path="/kitchen/:id" element={<RequireCustomer><KitchenDetailPage /></RequireCustomer>} />
      <Route path="/cart" element={<RequireCustomer><CartPage /></RequireCustomer>} />
      <Route path="/checkout" element={<RequireCustomer><CheckoutPage /></RequireCustomer>} />
      <Route path="/orders" element={<RequireCustomer><OrdersPage /></RequireCustomer>} />
      <Route path="/track/:orderId" element={<RequireCustomer><OrderTrackingPage /></RequireCustomer>} />
      <Route path="/search" element={<RequireCustomer><SearchPage /></RequireCustomer>} />
      <Route path="/profile" element={<RequireCustomer><ProfilePage /></RequireCustomer>} />
      <Route path="/review/:orderId" element={<RequireCustomer><ReviewPage /></RequireCustomer>} />

      <Route path="/onboarding" element={<RequireCustomer><OnboardingPage /></RequireCustomer>} />
      {/* Driver only */}
      <Route path="/driver" element={<RequireRole role="driver"><DriverDashboardPage /></RequireRole>} />
      <Route path="/driver/deliveries" element={<RequireRole role="driver"><DriverDeliveriesPage /></RequireRole>} />
      <Route path="/driver/earnings" element={<RequireRole role="driver"><DriverWalletPage /></RequireRole>} />
      <Route path="/driver/wallet" element={<RequireRole role="driver"><DriverWalletPage /></RequireRole>} />

      {/* Provider only */}
      <Route path="/provider" element={<RequireRole role="provider"><ProviderDashboardPage /></RequireRole>} />
      <Route path="/provider-onboarding" element={<RequireRole role="provider"><ProviderOnboardingPage /></RequireRole>} />

      {/* Admin only */}
      <Route path="/admin" element={<RequireRole role="admin"><AdminDashboardPage /></RequireRole>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <OfflineBanner />
          <AppRoutes />
          <CartConflictModal />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

// Type helper (avoids importing User type directly in this file)
type User = { role: "user" | "provider" | "admin" | "driver" };
