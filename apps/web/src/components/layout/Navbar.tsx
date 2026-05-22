import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { NotificationBell } from "../features/NotificationBell";
import { Logo } from "../brand/Logo";
import {
  ShoppingCart,
  User,
  ChefHat,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  X,
  Truck,
  Coins,
} from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const { itemCount } = useCart();
  const { user, logout } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const isProvider = user?.role === "provider";
  const isAdmin = user?.role === "admin";
  const isDriver = user?.role === "driver";
  const isCustomer = user?.role === "user";

  return (
    <header className="fixed top-0 left-0 right-0 z-50">
      <div className="glass-card rounded-none border-x-0 border-t-0 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="group">
            <Logo size="sm" isDarkBg={true} showTagline={false} />
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1">
            {isCustomer && (
              <>
                <NavLink to="/home" label="Browse" active={location.pathname === "/home"} />
                <NavLink to="/orders" label="My Orders" active={location.pathname.startsWith("/orders")} />
                <NavLink to="/onboarding" label="Onboarding" active={location.pathname.startsWith("/onboarding")} />
                <NavLink to="/profile" label="Profile" active={location.pathname === "/profile"} />
              </>
            )}
            {isProvider && (
              <>
                <NavLink to="/provider" label="Dashboard" active={location.pathname.startsWith("/provider")} />
              </>
            )}
            {isDriver && (
              <>
                <NavLink to="/driver" label="Dashboard" active={location.pathname === "/driver"} />
                <NavLink to="/driver/deliveries" label="My Deliveries" active={location.pathname === "/driver/deliveries"} />
                <NavLink to="/driver/wallet" label="My Wallet" active={location.pathname === "/driver/wallet" || location.pathname === "/driver/earnings"} />
              </>
            )}
            {isAdmin && (
              <>
                <NavLink to="/admin" label="Admin Panel" active={location.pathname.startsWith("/admin")} />
              </>
            )}
          </nav>

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {user && <NotificationBell />}
            {user && isCustomer && (
              <Link to="/cart" className="relative btn-ghost p-2 rounded-xl">
                <ShoppingCart className="w-5 h-5" />
                {itemCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-brand-500 rounded-full text-[10px] font-bold text-white flex items-center justify-center animate-pulse-slow">
                    {itemCount}
                  </span>
                )}
              </Link>
            )}
            {user ? (
              <div className="flex items-center gap-2">
                <Link to={isAdmin ? "/admin" : isProvider ? "/provider" : isDriver ? "/driver" : "/profile"}>
                  <img
                    src={user.avatarUrl || `https://i.pravatar.cc/40?u=${user.id}`}
                    alt={user.name}
                    className="w-8 h-8 rounded-full ring-2 ring-brand-500/50 object-cover"
                  />
                </Link>
                <button onClick={logout} className="btn-ghost p-2 rounded-xl hidden md:flex">
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link to="/auth" className="btn-primary py-2 px-4 text-sm">
                Sign In
              </Link>
            )}
            {/* Mobile menu toggle */}
            <button
              className="md:hidden btn-ghost p-2 rounded-xl"
              onClick={() => setMenuOpen(!menuOpen)}
            >
              {menuOpen ? <X className="w-5 h-5" /> : <MenuIcon className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {menuOpen && (
          <div className="md:hidden border-t border-white/10 px-4 pb-4 pt-2 flex flex-col gap-1">
            {user ? (
              <>
                {isCustomer && (
                  <>
                    <MobileNavLink to="/home" label="Browse" onClick={() => setMenuOpen(false)} />
                    <MobileNavLink to="/orders" label="My Orders" onClick={() => setMenuOpen(false)} />
                    <MobileNavLink to="/onboarding" label="Onboarding" onClick={() => setMenuOpen(false)} />
                    <MobileNavLink to="/profile" label="Profile" onClick={() => setMenuOpen(false)} />
                  </>
                )}
                {isProvider && (
                  <>
                    <MobileNavLink to="/provider" label="Dashboard" onClick={() => setMenuOpen(false)} />
                  </>
                )}
                {isDriver && (
                  <>
                    <MobileNavLink to="/driver" label="Dashboard" onClick={() => setMenuOpen(false)} />
                    <MobileNavLink to="/driver/deliveries" label="My Deliveries" onClick={() => setMenuOpen(false)} />
                    <MobileNavLink to="/driver/wallet" label="My Wallet" onClick={() => setMenuOpen(false)} />
                  </>
                )}
                {isAdmin && (
                  <>
                    <MobileNavLink to="/admin" label="Admin Panel" onClick={() => setMenuOpen(false)} />
                  </>
                )}
                <button onClick={() => { logout(); setMenuOpen(false); }} className="btn-ghost text-left text-sm py-2 flex items-center gap-2">
                  <LogOut className="w-4 h-4" /> Sign Out
                </button>
              </>
            ) : (
              <Link to="/auth" className="btn-primary py-2 px-4 text-sm text-center" onClick={() => setMenuOpen(false)}>
                Sign In
              </Link>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

function NavLink({ to, label, active }: { to: string; label: string; active: boolean }) {
  return (
    <Link
      to={to}
      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
        active
          ? "text-brand-400 bg-brand-500/15"
          : "text-stone-400 hover:text-white hover:bg-white/5"
      }`}
    >
      {label}
    </Link>
  );
}

function MobileNavLink({ to, label, onClick }: { to: string; label: string; onClick: () => void }) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className="px-4 py-2.5 rounded-xl text-sm font-medium text-stone-300 hover:text-white hover:bg-white/5 transition-all"
    >
      {label}
    </Link>
  );
}
