import React, { useEffect, useMemo, useState } from "react";
import { Wallet, PackageCheck, Loader2, Truck, Coins, Clock } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { supabase } from "../lib/supabase";

interface DriverOrderRow {
  id: string;
  status: string;
  total_amount_inr: number;
  tip_amount: number | null;
  placed_at: string;
  delivered_at: string | null;
  recipient_name: string | null;
  delivery_address_line1: string | null;
  home_kitchens: { kitchen_name: string } | null;
  order_items: Array<{
    quantity: number;
    menu_items: { name: string } | null;
  }>;
}

function useDriverOrders() {
  const [orders, setOrders] = useState<DriverOrderRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchOrders() {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          id,
          status,
          total_amount_inr,
          tip_amount,
          placed_at,
          delivered_at,
          recipient_name,
          delivery_address_line1,
          home_kitchens(kitchen_name),
          order_items(quantity, menu_items(name))
        `)
        .in("status", ["picked_up", "delivered"])
        .order("placed_at", { ascending: false });

      if (error) {
        console.error("Failed to fetch driver deliveries:", error);
      } else {
        setOrders((data as DriverOrderRow[]) ?? []);
      }
      setIsLoading(false);
    }

    void fetchOrders();
  }, []);

  return { orders, isLoading };
}

export function DriverDeliveriesPage() {
  const { orders, isLoading } = useDriverOrders();

  return (
    <PageWrapper>
      <div className="max-w-5xl mx-auto px-4 pb-20 space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <PackageCheck className="w-6 h-6 text-brand-400" />
            <h1 className="font-display text-3xl font-bold text-white">My Deliveries</h1>
          </div>
          <p className="text-sm text-stone-400 mt-1">Track active pickups and completed handoffs.</p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
          </div>
        ) : orders.length === 0 ? (
          <div className="glass-card p-10 text-center text-stone-500">
            <Truck className="w-10 h-10 mx-auto mb-3 text-stone-600" />
            <p className="text-sm">No deliveries assigned yet.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {orders.map((order) => (
              <div key={order.id} className="glass-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-sm font-bold text-white">#{order.id.split("-")[0]}</p>
                    <p className="text-xs text-stone-400 mt-1">{order.home_kitchens?.kitchen_name ?? "Kitchen"}</p>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full uppercase ${
                    order.status === "delivered"
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                      : "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20"
                  }`}>
                    {order.status.replace("_", " ")}
                  </span>
                </div>

                <div className="space-y-1">
                  {order.order_items.map((item, idx) => (
                    <p key={idx} className="text-sm text-stone-300">
                      {item.quantity}x {item.menu_items?.name ?? "Menu Item"}
                    </p>
                  ))}
                </div>

                <div className="text-xs text-stone-500 border-t border-white/10 pt-3">
                  <p>{order.recipient_name ?? "Customer"}</p>
                  <p className="truncate">{order.delivery_address_line1 ?? "Delivery address"}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageWrapper>
  );
}

export function DriverWalletPage() {
  const { orders, isLoading } = useDriverOrders();
  const deliveredOrders = useMemo(() => orders.filter((order) => order.status === "delivered"), [orders]);
  const earnings = useMemo(() => {
    return deliveredOrders.reduce((sum, order) => sum + 40 + Number(order.tip_amount ?? 0), 0);
  }, [deliveredOrders]);
  const tips = useMemo(() => deliveredOrders.reduce((sum, order) => sum + Number(order.tip_amount ?? 0), 0), [deliveredOrders]);

  return (
    <PageWrapper>
      <div className="max-w-5xl mx-auto px-4 pb-20 space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <Wallet className="w-6 h-6 text-brand-400" />
            <h1 className="font-display text-3xl font-bold text-white">My Wallet</h1>
          </div>
          <p className="text-sm text-stone-400 mt-1">Delivery earnings, tips, and payout history.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          <div className="glass-card p-5">
            <p className="text-xs text-stone-500 uppercase font-bold">Available Balance</p>
            <p className="text-3xl font-display font-bold text-white mt-2">₹{earnings}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-stone-500 uppercase font-bold">Tips</p>
            <p className="text-3xl font-display font-bold text-brand-400 mt-2">₹{tips}</p>
          </div>
          <div className="glass-card p-5">
            <p className="text-xs text-stone-500 uppercase font-bold">Completed</p>
            <p className="text-3xl font-display font-bold text-emerald-400 mt-2">{deliveredOrders.length}</p>
          </div>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Coins className="w-5 h-5 text-brand-400" />
            <h2 className="font-bold text-white">Payout History</h2>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-10">
              <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
            </div>
          ) : deliveredOrders.length === 0 ? (
            <div className="text-center py-10 text-stone-500">
              <Clock className="w-8 h-8 mx-auto mb-2 text-stone-600" />
              <p className="text-sm">Completed deliveries will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {deliveredOrders.map((order) => (
                <div key={order.id} className="flex items-center justify-between border-b border-white/5 pb-3 last:border-0 last:pb-0">
                  <div>
                    <p className="text-sm font-semibold text-white">#{order.id.split("-")[0]}</p>
                    <p className="text-xs text-stone-500">{order.home_kitchens?.kitchen_name ?? "Kitchen"}</p>
                  </div>
                  <p className="text-sm font-bold text-emerald-400">₹{40 + Number(order.tip_amount ?? 0)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
