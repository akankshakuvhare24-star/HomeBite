import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2, ShieldCheck, Lock } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useCart } from "../context/CartContext";
import { MOCK_KITCHENS } from "../data/mockData";

export function CartPage() {
  const { items, removeItem, updateQty, total, clearCart } = useCart();
  const navigate = useNavigate();

  // Group items by kitchen to validate "single kitchen checkout" rules if applied later
  const uniqueKitchens = Array.from(new Set(items.map((i) => i.menuItem.kitchenId)));

  if (items.length === 0) {
    return (
      <PageWrapper>
        <div className="text-center py-20 px-4">
          <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto mb-6">
            <ShoppingBagIcon className="w-10 h-10 text-stone-500" />
          </div>
          <h2 className="text-2xl font-display font-bold text-white mb-2">Your cart is empty</h2>
          <p className="text-stone-400 mb-8 max-w-sm mx-auto">
            Looks like you haven't added any home-cooked goodness yet.
          </p>
          <Link to="/home" className="btn-primary">
            Browse Kitchens
          </Link>
        </div>
      </PageWrapper>
    );
  }

  const deliveryFee = 40;
  const grandTotal = total + deliveryFee;

  return (
    <PageWrapper>
      <div className="max-w-5xl mx-auto">
        <h1 className="font-display text-2xl font-bold text-white mb-6">Your Cart</h1>
        
        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item) => {
              const kitchen = MOCK_KITCHENS.find((k) => k.id === item.menuItem.kitchenId);
              return (
                <div key={item.menuItemId} className="glass-card p-4 flex gap-4">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover"
                  />
                  <div className="flex-1 flex flex-col">
                    <div className="flex justify-between items-start mb-1">
                      <h3 className="font-semibold text-stone-200 text-sm sm:text-base leading-snug">
                        {item.name}
                      </h3>
                      <button
                        onClick={() => removeItem(item.menuItemId)}
                        className="p-1 text-stone-500 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {kitchen && (
                      <p className="text-xs text-stone-500 mb-auto">{kitchen.name}</p>
                    )}
                    
                    <div className="flex items-center justify-between mt-4">
                      <p className="font-bold text-white">₹{item.price}</p>
                      
                      <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-lg px-2 py-1">
                        <button
                          onClick={() => updateQty(item.menuItemId, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-stone-400 hover:text-white"
                        >
                          -
                        </button>
                        <span className="w-4 text-center text-sm font-semibold text-stone-200">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQty(item.menuItemId, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-stone-400 hover:text-white"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {uniqueKitchens.length > 1 && (
              <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-sm flex gap-3">
                <ShieldCheck className="w-5 h-5 flex-shrink-0" />
                <p>
                  You have items from multiple kitchens. They will be processed as separate orders 
                  and may arrive at different times.
                </p>
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="glass-card p-6 sticky top-24">
              <h3 className="font-semibold text-white mb-4">Order Summary</h3>
              
              <div className="space-y-3 text-sm mb-6">
                <div className="flex justify-between text-stone-400">
                  <span>Subtotal</span>
                  <span className="text-stone-200">₹{total}</span>
                </div>
                <div className="flex justify-between text-stone-400">
                  <span>Delivery Fee</span>
                  <span className="text-stone-200">₹{deliveryFee}</span>
                </div>
                <div className="border-t border-white/10 pt-3 flex justify-between font-bold text-lg text-white">
                  <span>Total</span>
                  <span className="text-brand-400">₹{grandTotal}</span>
                </div>
              </div>

              <button
                onClick={() => navigate("/checkout")}
                className="btn-primary w-full flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" /> Secure Checkout
              </button>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

function ShoppingBagIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}
