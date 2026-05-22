import { useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../lib/supabase";
import { updateCustomerProfileAfterDelivery } from "../lib/deliveryCompletion";
import {
  generateDeliveryPartner,
  generateRoute,
  calculateETA,
  calculateDistance,
  DEFAULT_KITCHEN_COORDS,
  DEFAULT_CUSTOMER_COORDS,
  type DeliveryPartner,
  type SimulatedPosition,
} from "../lib/deliverySimulator";
import type { OrderStatus } from "@homebite/shared";

export interface TrackingOrder {
  id: string;
  status: OrderStatus;
  kitchenName: string;
  kitchenId: string;
  total: number;
  placedAt: string;
  estimatedDeliveryAt: string | null;
  recipientName: string;
  deliveryAddressLine1: string;
  deliveryAddressLine2: string;
  deliveryPincode: string;
  paymentMethod: string;
  paymentStatus: string;
  kitchenLat: number;
  kitchenLng: number;
  deliveryLat: number;
  deliveryLng: number;
  items: Array<{ name: string; price: number; quantity: number; imageUrl: string }>;
  verificationToken?: string | null;
  deliveryPartnerLat?: number | null;
  deliveryPartnerLng?: number | null;
}

export interface TrackingState {
  order: TrackingOrder | null;
  deliveryPartner: DeliveryPartner | null;
  currentPosition: SimulatedPosition | null;
  etaMinutes: number;
  isLive: boolean;
  isLoading: boolean;
  error: string | null;
}

export function useOrderTracking(orderId: string | undefined): TrackingState {
  const [order, setOrder] = useState<TrackingOrder | null>(null);
  const [deliveryPartner, setDeliveryPartner] = useState<DeliveryPartner | null>(null);
  const [currentPosition, setCurrentPosition] = useState<SimulatedPosition | null>(null);
  const [etaMinutes, setEtaMinutes] = useState(0);
  const [isLive, setIsLive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const routeRef = useRef<SimulatedPosition[]>([]);
  const positionIndexRef = useRef(0);
  const animationRef = useRef<number | null>(null);
  const partnerRef = useRef<DeliveryPartner | null>(null);
  const progressionStartedRef = useRef(false);

  // Fetch order data
  const fetchOrder = useCallback(async () => {
    if (!orderId) return;

    const { data, error: fetchError } = await supabase
      .from("orders")
      .select(`
        *,
        home_kitchens(kitchen_name, latitude, longitude),
        order_items(quantity, unit_price_inr, menu_items(name, qr_public_url)),
        delivery_verifications(verification_qr_token)
      `)
      .eq("id", orderId)
      .maybeSingle();

    if (fetchError) {
      setError("Failed to load order");
      setIsLoading(false);
      return;
    }

    if (!data) {
      setError("Order not found");
      setIsLoading(false);
      return;
    }

    const kitchenLat = (data as any).home_kitchens?.latitude ?? DEFAULT_KITCHEN_COORDS.lat;
    const kitchenLng = (data as any).home_kitchens?.longitude ?? DEFAULT_KITCHEN_COORDS.lng;
    const deliveryLat = (data as any).delivery_lat ?? DEFAULT_CUSTOMER_COORDS.lat;
    const deliveryLng = (data as any).delivery_lng ?? DEFAULT_CUSTOMER_COORDS.lng;

    const tracked: TrackingOrder = {
      id: data.id,
      status: data.status as OrderStatus,
      kitchenName: (data as any).home_kitchens?.kitchen_name ?? "Kitchen",
      kitchenId: data.kitchen_id,
      total: data.total_amount_inr,
      placedAt: data.placed_at,
      estimatedDeliveryAt: data.estimated_delivery_at,
      recipientName: data.recipient_name ?? "",
      deliveryAddressLine1: data.delivery_address_line1 ?? "",
      deliveryAddressLine2: data.delivery_address_line2 ?? "",
      deliveryPincode: data.delivery_pincode ?? "",
      paymentMethod: data.payment_method ?? "cod",
      paymentStatus: data.payment_status ?? "pending",
      kitchenLat,
      kitchenLng,
      deliveryLat,
      deliveryLng,
      items: ((data as any).order_items ?? []).map((oi: any) => ({
        name: oi.menu_items?.name ?? "Item",
        price: oi.unit_price_inr,
        quantity: oi.quantity,
        imageUrl: oi.menu_items?.qr_public_url ?? "",
      })),
      verificationToken: (data as any).delivery_verifications?.[0]?.verification_qr_token ?? null,
      deliveryPartnerLat: data.delivery_partner_lat,
      deliveryPartnerLng: data.delivery_partner_lng,
    };

    setOrder(tracked);

    // Calculate ETA
    const dist = calculateDistance(kitchenLat, kitchenLng, deliveryLat, deliveryLng);
    setEtaMinutes(calculateETA(tracked.status, 25, dist));

    // Generate delivery partner if not already assigned
    if (!partnerRef.current) {
      partnerRef.current = generateDeliveryPartner();
      setDeliveryPartner(partnerRef.current);
    }

    // Generate route for simulation
    if (routeRef.current.length === 0) {
      routeRef.current = generateRoute(kitchenLat, kitchenLng, deliveryLat, deliveryLng, 80);
    }

    setIsLoading(false);
  }, [orderId]);

  // Start delivery simulation when status is picked_up
  const startSimulation = useCallback(() => {
    if (animationRef.current) return; // Already running
    
    const animate = () => {
      const route = routeRef.current;
      if (positionIndexRef.current < route.length) {
        setCurrentPosition(route[positionIndexRef.current]);
        
        // Update ETA based on remaining route
        const remaining = 1 - route[positionIndexRef.current].progress;
        setEtaMinutes(Math.max(1, Math.round(remaining * 20)));
        
        positionIndexRef.current += 1;
        
        // Vary speed slightly for realism (800-1500ms per step)
        const delay = 800 + Math.random() * 700;
        animationRef.current = window.setTimeout(() => {
          animationRef.current = null;
          animate();
        }, delay) as unknown as number;
      } else {
        // Reached destination
        setCurrentPosition(route[route.length - 1]);
        setEtaMinutes(0);
      }
    };
    
    animate();
  }, []);

  const stopSimulation = useCallback(() => {
    if (animationRef.current) {
      clearTimeout(animationRef.current);
      animationRef.current = null;
    }
  }, []);

  // 12-second status progression simulation (Preparing -> Picked Up -> On the way)
  useEffect(() => {
    if (!order || progressionStartedRef.current) return;

    const hasDbCoordinates =
      order.deliveryPartnerLat !== null &&
      order.deliveryPartnerLat !== undefined &&
      order.deliveryPartnerLng !== null &&
      order.deliveryPartnerLng !== undefined;

    if (hasDbCoordinates) return;
    if (order.status === "delivered") return;

    // Start progression
    progressionStartedRef.current = true;

    // Set local status immediately to preparing
    setOrder(prev => prev ? { ...prev, status: "preparing" } : null);

    // After 4s: ready (Picked Up)
    const t1 = setTimeout(() => {
      setOrder(prev => prev ? { ...prev, status: "ready" } : null);
    }, 4000);

    // After 8s: picked_up (On the way)
    const t2 = setTimeout(() => {
      setOrder(prev => {
        if (!prev) return null;
        void supabase.from("orders").update({ status: "picked_up" }).eq("id", prev.id);
        return { ...prev, status: "picked_up" };
      });
    }, 8000);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [order?.id, order?.deliveryPartnerLat, order?.deliveryPartnerLng]);

  // Synchronize currentPosition from database if present, otherwise fallback to local simulation
  useEffect(() => {
    if (!order) return;
    
    const hasDbCoordinates =
      order.deliveryPartnerLat !== null &&
      order.deliveryPartnerLat !== undefined &&
      order.deliveryPartnerLng !== null &&
      order.deliveryPartnerLng !== undefined;

    if (hasDbCoordinates) {
      // Database has delivery partner coordinates, override local simulation
      stopSimulation();
      
      const dbLat = Number(order.deliveryPartnerLat);
      const dbLng = Number(order.deliveryPartnerLng);
      const distToCustomer = calculateDistance(dbLat, dbLng, order.deliveryLat, order.deliveryLng);
      const totalDist = calculateDistance(order.kitchenLat, order.kitchenLng, order.deliveryLat, order.deliveryLng);
      const progress = totalDist > 0 ? Math.max(0, Math.min(1, 1 - (distToCustomer / totalDist))) : 1;
      
      setCurrentPosition({
        lat: dbLat,
        lng: dbLng,
        bearing: 0,
        progress,
      });
      
      if (order.status === "delivered") {
        setEtaMinutes(0);
      } else {
        setEtaMinutes(Math.max(1, Math.round(distToCustomer * 4)));
      }
    } else {
      // Fallback to local client simulation
      if (order.status === "picked_up") {
        if (routeRef.current.length > 0 && positionIndexRef.current === 0) {
          setCurrentPosition(routeRef.current[0]);
        }
        // Delay map movement start by 4s to complete the 12s progression simulation
        const tStart = setTimeout(() => {
          startSimulation();
        }, 4000);
        return () => clearTimeout(tStart);
      } else if (order.status === "preparing" || order.status === "ready") {
        if (routeRef.current.length > 0) {
          setCurrentPosition(routeRef.current[0]);
        }
      } else if (order.status === "delivered") {
        stopSimulation();
        if (routeRef.current.length > 0) {
          setCurrentPosition(routeRef.current[routeRef.current.length - 1]);
        }
        setEtaMinutes(0);
      }
    }
  }, [
    order?.deliveryPartnerLat,
    order?.deliveryPartnerLng,
    order?.status,
    order?.kitchenLat,
    order?.kitchenLng,
    order?.deliveryLat,
    order?.deliveryLng,
    startSimulation,
    stopSimulation,
  ]);

  // Sync delivered status when animation finishes (only for local simulation fallback)
  useEffect(() => {
    if (!order || !orderId || order.status === "delivered") return;
    const hasDbCoordinates = order.deliveryPartnerLat !== null && order.deliveryPartnerLat !== undefined;
    if (!hasDbCoordinates && order.status === "picked_up" && currentPosition && currentPosition.progress >= 0.99) {
      void supabase
        .from("orders")
        .update({
          status: "delivered",
          delivered_at: new Date().toISOString()
        })
        .eq("id", orderId)
        .then(({ error }) => {
          if (!error) void updateCustomerProfileAfterDelivery(orderId);
        });
    }
  }, [currentPosition?.progress, order?.status, orderId, order?.deliveryPartnerLat]);

  // Subscribe to Supabase Realtime for order updates
  useEffect(() => {
    if (!orderId) return;

    void fetchOrder();

    const channel = supabase
      .channel(`order-tracking-${orderId}`)
      .on(
        "postgres_changes" as any,
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        (payload: any) => {
          const newData = payload.new;
          if (newData) {
            setOrder(prev => {
              if (!prev) return prev;
              const updated = {
                ...prev,
                status: newData.status as OrderStatus,
                paymentStatus: newData.payment_status ?? prev.paymentStatus,
                estimatedDeliveryAt: newData.estimated_delivery_at ?? prev.estimatedDeliveryAt,
                deliveryPartnerLat: newData.delivery_partner_lat,
                deliveryPartnerLng: newData.delivery_partner_lng,
              };
              return updated;
            });
            setIsLive(true);
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
      stopSimulation();
    };
  }, [orderId, fetchOrder, stopSimulation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => stopSimulation();
  }, [stopSimulation]);

  return {
    order,
    deliveryPartner,
    currentPosition,
    etaMinutes,
    isLive,
    isLoading,
    error,
  };
}
