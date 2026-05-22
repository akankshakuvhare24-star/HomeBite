import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { Home, Search, ShoppingCart, ClipboardList, User } from "lucide-react";

export function BottomNav() {
  const { itemCount } = useCart();
  const { user } = useAuth();
  const location = useLocation();

  if (!user || user.role !== "user") return null;

  const tabs = [
    { to: "/home", icon: Home, label: "Home" },
    { to: "/search", icon: Search, label: "Search" },
    { to: "/cart", icon: ShoppingCart, label: "Cart", badge: itemCount },
    { to: "/orders", icon: ClipboardList, label: "Orders" },
    { to: "/profile", icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
      <div className="glass-card rounded-none border-b-0 border-x-0 border-t border-white/10">
        <div className="flex items-center justify-around px-2 py-2">
          {tabs.map(({ to, icon: Icon, label, badge }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-xl transition-all duration-200 ${
                  active
                    ? "text-brand-400"
                    : "text-stone-500 hover:text-stone-300"
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${active ? "stroke-[2.5px]" : ""}`} />
                  {badge !== undefined && badge > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center">
                      {badge > 9 ? "9+" : badge}
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-medium ${active ? "text-brand-400" : ""}`}>
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
