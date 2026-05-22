import React, { useState, useCallback, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, Loader2, Package, ChefHat, Truck, CheckCircle2, Clock, RefreshCw, MapPin, Phone, User, Navigation, RotateCcw } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useMyOrders, useMenuItemById } from "../hooks/useSupabaseData";
import { supabase } from "../lib/supabase";
import type { OrderStatus } from "@homebite/shared";

const STATUS_FLOW: OrderStatus[] = ["pending", "accepted", "preparing", "ready", "picked_up", "delivered"];

export function OrdersPage() {
  const { user } = useAuth();
  const { orders, isLoading, refetch } = useMyOrders(user?.id || null);
  const navigate = useNavigate();
  const { addItem } = useCart();
  const [reordering, setReordering] = useState<string | null>(null);

  // Supabase Realtime: auto-refresh orders on any change
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel('my-orders-realtime')
      .on('postgres_changes' as any, { event: 'UPDATE', schema: 'public', table: 'orders' }, () => {
        void refetch();
      })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [user?.id, refetch]);

  // Reorder: fetch menu items and add to cart
  const handleReorder = useCallback(async (order: typeof orders[0]) => {
    setReordering(order.id);
    try {
      for (const item of order.items) {
        const { data } = await supabase
          .from('menu_items')
          .select('*, home_kitchens(kitchen_name, kitchen_trust_scores(*)), ingredient_metadata(*)')
          .eq('name', item.name)
          .limit(1)
          .maybeSingle();
        if (data) {
          const mapped = {
            id: data.id, kitchenId: data.kitchen_id, name: data.name,
            description: data.description ?? '', price: data.price_inr,
            imageUrl: data.qr_public_url || '', category: data.category || 'General',
            dietaryTags: [], allergens: [], ingredients: [],
            nutritionSummary: { calories: 0, proteinG: 0, carbG: 0, fatG: 0, fiberG: 0, sodiumMg: 0 },
            isAvailable: true, prepTimeMin: 30, rating: 4.5, reviewCount: 0,
          };
          for (let q = 0; q < item.quantity; q++) addItem(mapped as any);
        }
      }
      navigate('/cart');
    } catch (e) { console.error('Reorder failed:', e); }
    setReordering(null);
  }, [addItem, navigate]);



  if (isLoading) {
    return (
      <PageWrapper>
        <div className="flex justify-center items-center h-64">
          <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-2xl font-bold text-white">My Orders</h1>
          <button onClick={() => refetch()} className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-colors" title="Refresh">
            <RefreshCw className="w-4 h-4 text-stone-400" />
          </button>
        </div>
        
        {orders.map((order) => (
          <div key={order.id} className="glass-card p-0 overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-white/10 bg-white/5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs text-stone-500 mb-0.5">Order ID • #{order.id.split('-')[0]}</p>
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-stone-200">{order.kitchenName}</h3>
                  <StatusBadge status={order.status} />
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-stone-500 mb-0.5">Placed on</p>
                <p className="text-sm font-medium text-stone-300">
                  {new Date(order.placedAt).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>

            {/* Progress Timeline */}
            <div className="px-4 pt-4 pb-2">
              <StatusTimeline currentStatus={order.status} />
            </div>

            {/* Body */}
            <div className="p-4 flex flex-col md:flex-row gap-6">
              {/* Items & Delivery */}
              <div className="flex-1 space-y-6">
                <div className="space-y-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex gap-3">
                      <img
                        src={item.imageUrl || "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=200&q=80"}
                        className="w-12 h-12 rounded-lg object-cover"
                        alt={item.name}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-stone-200">{item.name}</p>
                        <p className="text-xs text-stone-500">
                          {item.quantity} × ₹{item.price}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-stone-300">₹{item.quantity * item.price}</p>
                    </div>
                  ))}
                </div>

                {/* Delivery Info */}
                {(order.recipientName || order.deliveryAddressLine1) && (
                  <div className="pt-4 border-t border-white/5 grid grid-cols-2 gap-4">
                    <div className="flex items-start gap-2">
                      <User className="w-3.5 h-3.5 text-stone-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-0.5">Recipient</p>
                        <p className="text-xs text-stone-300 font-medium">{order.recipientName || user?.name}</p>
                        <p className="text-[10px] text-stone-500 capitalize">{order.orderingFor || "Self"}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-stone-600 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-0.5">Delivery To</p>
                        <p className="text-xs text-stone-300 line-clamp-2 leading-relaxed">
                          {order.deliveryAddressLine1}{order.deliveryAddressLine2 && `, ${order.deliveryAddressLine2}`}
                        </p>
                        {order.deliveryPincode && <p className="text-[10px] text-stone-500">PIN: {order.deliveryPincode}</p>}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Status & Actions */}
              <div className="w-full md:w-64 space-y-4 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-6">
                <div className="flex justify-between items-end">
                  <span className="text-sm text-stone-500">Total</span>
                  <span className="font-bold text-lg text-white">₹{order.total}</span>
                </div>
                
                {/* Track Live Button */}
                {STATUS_FLOW.indexOf(order.status as any) >= 0 && STATUS_FLOW.indexOf(order.status as any) < STATUS_FLOW.length - 1 && (
                  <button
                    onClick={() => navigate(`/track/${order.id}`)}
                    className="w-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-indigo-500/25 transition-all flex items-center justify-center gap-2"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Track Live on Map
                  </button>
                )}

                {["preparing", "ready", "picked_up"].includes(order.status) && order.qrToken && (
                  <div className="bg-brand-500/10 border border-brand-500/20 p-3 rounded-xl space-y-3">
                    <div className="flex items-center gap-2 text-sm text-brand-300">
                      <QrCode className="w-4 h-4" /> Delivery Verification
                    </div>
                    <div className="bg-white p-2 rounded-lg aspect-square flex items-center justify-center">
                      <QRCodeSVG value={`${window.location.origin}/delivery-verify/${order.qrToken}`} size={144} />
                    </div>
                    <p className="text-[10px] text-stone-400 text-center">Show this QR to the delivery partner at handoff.</p>
                  </div>
                )}
                
                {order.status === "delivered" && (
                  <div className="space-y-2">
                    <Link to={`/review/${order.id}`} className="btn-primary w-full text-center py-3 text-sm block font-bold rounded-xl">
                      ⭐ Leave a Review
                    </Link>
                    <button
                      onClick={() => handleReorder(order)}
                      disabled={reordering === order.id}
                      className="w-full bg-white/5 border border-white/10 text-stone-300 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-white/10 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                    >
                      {reordering === order.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <><RotateCcw className="w-3 h-3" /> Reorder</>}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
        
        {orders.length === 0 && (
          <div className="text-center py-20 space-y-4">
            <Package className="w-16 h-16 text-stone-700 mx-auto" />
            <div>
              <p className="text-lg font-semibold text-stone-400">No orders yet</p>
              <p className="text-sm text-stone-600 mt-1">Your delicious meals will appear here after you place an order.</p>
            </div>
            <Link to="/home" className="btn-primary inline-block px-8 py-3 mt-4 font-bold">
              Browse Dishes
            </Link>
          </div>
        )}
      </div>
    </PageWrapper>
  );
}

function StatusBadge({ status }: { status: OrderStatus }) {
  const config: Record<string, { color: string; label: string }> = {
    pending: { color: "text-amber-400 bg-amber-400/10 border-amber-400/20", label: "Awaiting Kitchen" },
    accepted: { color: "text-blue-400 bg-blue-400/10 border-blue-400/20", label: "Accepted" },
    preparing: { color: "text-brand-400 bg-brand-500/10 border-brand-500/20", label: "Preparing" },
    ready: { color: "text-purple-400 bg-purple-400/10 border-purple-400/20", label: "Ready" },
    picked_up: { color: "text-indigo-400 bg-indigo-400/10 border-indigo-400/20", label: "Out for Delivery" },
    delivered: { color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20", label: "Delivered ✓" },
    completed: { color: "text-stone-400 bg-stone-500/10 border-stone-500/20", label: "Completed" },
  };

  const { color, label } = config[status] || config.pending;

  return (
    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${color} uppercase tracking-wider`}>
      {label}
    </span>
  );
}

function StatusTimeline({ currentStatus }: { currentStatus: OrderStatus }) {
  const steps = [
    { status: "pending", icon: Clock, label: "Placed" },
    { status: "accepted", icon: CheckCircle2, label: "Accepted" },
    { status: "preparing", icon: ChefHat, label: "Cooking" },
    { status: "ready", icon: Package, label: "Ready" },
    { status: "picked_up", icon: Truck, label: "On the Way" },
    { status: "delivered", icon: CheckCircle2, label: "Delivered" },
  ];

  const currentIdx = STATUS_FLOW.indexOf(currentStatus);

  return (
    <div className="flex items-center gap-0 overflow-x-auto scrollbar-none pb-2">
      {steps.map((step, idx) => {
        const Icon = step.icon;
        const isPast = idx <= currentIdx;
        const isCurrent = idx === currentIdx;

        return (
          <React.Fragment key={step.status}>
            <div className="flex flex-col items-center flex-shrink-0 min-w-[56px]">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                isCurrent 
                  ? "bg-brand-500 text-white ring-4 ring-brand-500/20" 
                  : isPast 
                    ? "bg-emerald-500/20 text-emerald-400" 
                    : "bg-white/5 text-stone-600"
              }`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <span className={`text-[9px] mt-1 font-bold uppercase tracking-wider ${
                isCurrent ? "text-brand-400" : isPast ? "text-emerald-400/60" : "text-stone-600"
              }`}>
                {step.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div className={`flex-1 h-0.5 min-w-[12px] mt-[-12px] rounded-full ${
                idx < currentIdx ? "bg-emerald-500/30" : "bg-white/5"
              }`} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
