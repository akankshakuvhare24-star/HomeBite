import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Truck,
  CheckCircle2,
  Navigation,
  Play,
  Square,
  QrCode,
  Star,
  Phone,
  ArrowRight,
  Clock,
  Coins,
  Loader2,
  Sparkles,
  Camera,
  X,
  SearchCheck,
} from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { supabase } from "../lib/supabase";
import { generateRoute, calculateDistance } from "../lib/deliverySimulator";

// ─── Map Icons ───────────────────────────────────────────────────────────────

const KITCHEN_ICON = new L.DivIcon({
  className: "custom-map-icon",
  html: `<div style="
    width:36px;height:36px;border-radius:10px;
    background:linear-gradient(135deg,#f97316,#ea580c);
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 3px 10px rgba(249,115,22,0.4);
    border:2px solid #fff;
  "><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><line x1="6" y1="17" x2="18" y2="17"/></svg></div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -38],
});

const CUSTOMER_ICON = new L.DivIcon({
  className: "custom-map-icon",
  html: `<div style="
    width:36px;height:36px;border-radius:10px;
    background:linear-gradient(135deg,#10b981,#059669);
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 3px 10px rgba(16,185,129,0.4);
    border:2px solid #fff;
  "><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
  iconSize: [36, 36],
  iconAnchor: [18, 36],
  popupAnchor: [0, -38],
});

const DRIVER_ICON = new L.DivIcon({
  className: "custom-map-icon",
  html: `<div style="
    width:40px;height:40px;border-radius:50%;
    background:linear-gradient(135deg,#6366f1,#8b5cf6);
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 0 15px rgba(99,102,241,0.5);
    border:3px solid #fff;
  "><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 19 21 12 17 5 21 12 2"/></svg></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 20],
  popupAnchor: [0, -22],
});

// Map View Controller
function MapViewController({
  kitchenPos,
  customerPos,
  driverPos,
}: {
  kitchenPos: [number, number];
  customerPos: [number, number];
  driverPos: [number, number] | null;
}) {
  const map = useMap();
  
  useEffect(() => {
    const points: L.LatLngExpression[] = [kitchenPos, customerPos];
    if (driverPos) points.push(driverPos);
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
  }, [map, kitchenPos, customerPos, driverPos]);

  return null;
}

// ─── Types ───────────────────────────────────────────────────────────────────

interface DBOrder {
  id: string;
  status: string;
  total_amount_inr: number;
  tip_amount: number;
  recipient_name: string;
  delivery_address_line1: string;
  delivery_address_line2: string;
  delivery_pincode: string;
  delivery_lat: number | null;
  delivery_lng: number | null;
  delivery_partner_lat: number | null;
  delivery_partner_lng: number | null;
  placed_at: string;
  home_kitchens: {
    kitchen_name: string;
    latitude: number | null;
    longitude: number | null;
  } | null;
  order_items: Array<{
    quantity: number;
    menu_items: {
      name: string;
    } | null;
  }>;
}

export function DriverDashboardPage() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<DBOrder[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<DBOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"available" | "active">("available");
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [manualQrValue, setManualQrValue] = useState("");
  
  // GPS Simulation state
  const [isSimulating, setIsSimulating] = useState(false);
  const [simProgress, setSimProgress] = useState(0); // 0 to 100
  const simIntervalRef = useRef<number | null>(null);
  const routeRef = useRef<{ lat: number; lng: number }[]>([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scannerFrameRef = useRef<number | null>(null);

  // Fetch orders queue
  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("orders")
        .select(`
          *,
          home_kitchens(kitchen_name, latitude, longitude),
          order_items(quantity, menu_items(name))
        `)
        .in("status", ["ready", "picked_up"])
        .order("placed_at", { ascending: false });

      if (error) throw error;
      setOrders(data as DBOrder[] || []);
      
      // Sync selected order if it exists
      if (selectedOrder) {
        const updated = (data as DBOrder[] || []).find(o => o.id === selectedOrder.id);
        if (updated) {
          setSelectedOrder(updated);
        } else {
          setSelectedOrder(null);
        }
      }
    } catch (err) {
      console.error("Error fetching driver orders:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedOrder]);

  useEffect(() => {
    void fetchOrders();

    // Subscribe to realtime orders changes
    const channel = supabase
      .channel("driver-dashboard-realtime")
      .on(
        "postgres_changes" as any,
        { event: "*", schema: "public", table: "orders" },
        () => {
          void fetchOrders();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
      }
      stopScanner();
    };
  }, []);

  const extractVerificationToken = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return null;

    try {
      const url = new URL(trimmed);
      const parts = url.pathname.split("/").filter(Boolean);
      const verifyIndex = parts.findIndex((part) => part === "delivery-verify");
      if (verifyIndex >= 0 && parts[verifyIndex + 1]) return parts[verifyIndex + 1];
    } catch {
      // Plain token pasted instead of URL.
    }

    const match = trimmed.match(/ORD-[A-Za-z0-9-]+/);
    return match?.[0] ?? trimmed;
  };

  const openVerificationToken = (value: string) => {
    const token = extractVerificationToken(value);
    if (!token) {
      setScanError("No delivery verification QR token found.");
      return;
    }

    stopScanner();
    setIsScannerOpen(false);
    navigate(`/delivery-verify/${encodeURIComponent(token)}`);
  };

  const stopScanner = () => {
    if (scannerFrameRef.current) {
      cancelAnimationFrame(scannerFrameRef.current);
      scannerFrameRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const startScanner = async () => {
    setScanError(null);
    setIsScannerOpen(true);

    if (!("BarcodeDetector" in window)) {
      setScanError("Live camera scanning is not supported in this browser. Paste the QR link or token below.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } },
        audio: false
      });
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const detector = new (window as any).BarcodeDetector({ formats: ["qr_code"] });
      const scan = async () => {
        if (!videoRef.current || !streamRef.current) return;
        try {
          const codes = await detector.detect(videoRef.current);
          const rawValue = codes?.[0]?.rawValue;
          if (rawValue) {
            openVerificationToken(rawValue);
            return;
          }
        } catch {
          // Keep scanning unless the camera stream is stopped.
        }
        scannerFrameRef.current = requestAnimationFrame(scan);
      };

      scannerFrameRef.current = requestAnimationFrame(scan);
    } catch (err) {
      console.error("QR scanner failed:", err);
      setScanError("Camera access failed. Allow camera permission or paste the QR link/token below.");
    }
  };

  // Filter orders by tab
  const availableOrders = useMemo(() => orders.filter(o => o.status === "ready"), [orders]);
  const activeOrders = useMemo(() => orders.filter(o => o.status === "picked_up"), [orders]);

  // Set default route coordinates when order is selected
  useEffect(() => {
    if (!selectedOrder) {
      routeRef.current = [];
      setSimProgress(0);
      setIsSimulating(false);
      if (simIntervalRef.current) {
        clearInterval(simIntervalRef.current);
        simIntervalRef.current = null;
      }
      return;
    }

    const kitchenLat = selectedOrder.home_kitchens?.latitude ?? 19.0760;
    const kitchenLng = selectedOrder.home_kitchens?.longitude ?? 72.8777;
    const deliveryLat = selectedOrder.delivery_lat ?? 19.0890;
    const deliveryLng = selectedOrder.delivery_lng ?? 72.8900;

    // Generate 50 points route
    routeRef.current = generateRoute(kitchenLat, kitchenLng, deliveryLat, deliveryLng, 50).map(p => ({
      lat: p.lat,
      lng: p.lng
    }));

    // If order is already picked_up, determine current progress
    if (selectedOrder.status === "picked_up" && selectedOrder.delivery_partner_lat && selectedOrder.delivery_partner_lng) {
      const currentLat = selectedOrder.delivery_partner_lat;
      const currentLng = selectedOrder.delivery_partner_lng;

      // Find closest index in route
      let closestIdx = 0;
      let minDistance = Infinity;
      routeRef.current.forEach((pt, idx) => {
        const dist = calculateDistance(currentLat, currentLng, pt.lat, pt.lng);
        if (dist < minDistance) {
          minDistance = dist;
          closestIdx = idx;
        }
      });
      setSimProgress(Math.round((closestIdx / (routeRef.current.length - 1)) * 100));
    } else {
      setSimProgress(0);
    }
  }, [selectedOrder?.id]);

  // Accept Order & Pick up
  const handleAcceptPickup = async (order: DBOrder) => {
    try {
      const kitchenLat = order.home_kitchens?.latitude ?? 19.0760;
      const kitchenLng = order.home_kitchens?.longitude ?? 72.8777;

      const { error } = await supabase
        .from("orders")
        .update({
          status: "picked_up",
          delivery_partner_lat: kitchenLat,
          delivery_partner_lng: kitchenLng,
        })
        .eq("id", order.id);

      if (error) throw error;
      
      // Update local state
      const updatedOrder = {
        ...order,
        status: "picked_up",
        delivery_partner_lat: kitchenLat,
        delivery_partner_lng: kitchenLng,
      };
      setSelectedOrder(updatedOrder);
      setActiveTab("active");
      void fetchOrders();
    } catch (err) {
      console.error("Failed to accept order:", err);
      alert("Failed to accept order");
    }
  };

  // GPS Simulation Trigger
  const startGpsSimulation = () => {
    if (!selectedOrder || isSimulating) return;

    setIsSimulating(true);
    const totalSteps = routeRef.current.length;
    let currentStep = Math.round((simProgress / 100) * (totalSteps - 1));

    simIntervalRef.current = window.setInterval(async () => {
      currentStep += 1;
      if (currentStep >= totalSteps) {
        // Simulation finished
        setIsSimulating(false);
        setSimProgress(100);
        if (simIntervalRef.current) {
          clearInterval(simIntervalRef.current);
          simIntervalRef.current = null;
        }
        return;
      }

      const nextPos = routeRef.current[currentStep];
      setSimProgress(Math.round((currentStep / (totalSteps - 1)) * 100));

      // Push position to database
      await supabase
        .from("orders")
        .update({
          delivery_partner_lat: nextPos.lat,
          delivery_partner_lng: nextPos.lng,
        })
        .eq("id", selectedOrder.id);

    }, 1500);
  };

  const stopGpsSimulation = () => {
    setIsSimulating(false);
    if (simIntervalRef.current) {
      clearInterval(simIntervalRef.current);
      simIntervalRef.current = null;
    }
  };

  // Simulate QR Code Verification
  const handleVerifyQR = async () => {
    if (!selectedOrder) return;
    try {
      const { data, error } = await supabase
        .from("delivery_verifications")
        .select("verification_qr_token")
        .eq("order_id", selectedOrder.id)
        .eq("status", "pending")
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        alert("No pending verification record found for this order. It might already be verified.");
        return;
      }

      // Stop simulation if running
      stopGpsSimulation();

      // Navigate to delivery verify page
      navigate(`/delivery-verify/${data.verification_qr_token}`);
    } catch (err) {
      console.error("Error looking up verification token:", err);
      alert("Failed to lookup verification QR token.");
    }
  };

  // Render order details sidebar/panel
  const renderSelectedOrderDetails = () => {
    if (!selectedOrder) return null;

    const kitchenLat = selectedOrder.home_kitchens?.latitude ?? 19.0760;
    const kitchenLng = selectedOrder.home_kitchens?.longitude ?? 72.8777;
    const customerLat = selectedOrder.delivery_lat ?? 19.0890;
    const customerLng = selectedOrder.delivery_lng ?? 72.8900;

    const driverLat = selectedOrder.delivery_partner_lat ?? kitchenLat;
    const driverLng = selectedOrder.delivery_partner_lng ?? kitchenLng;

    return (
      <div className="flex flex-col h-full bg-stone-900/60 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden">
        {/* Map Header */}
        <div className="h-64 relative bg-[#E3E1DF] border-b border-white/10">
          <MapContainer
            center={[kitchenLat, kitchenLng]}
            zoom={14}
            style={{ height: "100%", width: "100%", zIndex: 0 }}
            zoomControl={false}
            attributionControl={false}
          >
            <TileLayer url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png" />
            <MapViewController
              kitchenPos={[kitchenLat, kitchenLng]}
              customerPos={[customerLat, customerLng]}
              driverPos={selectedOrder.status === "picked_up" ? [driverLat, driverLng] : null}
            />

            {/* Kitchen */}
            <Marker position={[kitchenLat, kitchenLng]} icon={KITCHEN_ICON}>
              <Popup>
                <strong>{selectedOrder.home_kitchens?.kitchen_name}</strong>
              </Popup>
            </Marker>

            {/* Customer */}
            <Marker position={[customerLat, customerLng]} icon={CUSTOMER_ICON}>
              <Popup>
                <strong>Delivery Location</strong>
              </Popup>
            </Marker>

            {/* Driver */}
            {selectedOrder.status === "picked_up" && (
              <Marker position={[driverLat, driverLng]} icon={DRIVER_ICON}>
                <Popup>
                  <strong>My Position</strong>
                </Popup>
              </Marker>
            )}
          </MapContainer>

          <div className="absolute top-4 left-4 bg-stone-950/80 backdrop-blur-md text-white px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/10 shadow-lg flex items-center gap-1.5 z-[1000]">
            <MapPin className="w-3.5 h-3.5 text-brand-400" />
            <span>Map View</span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-6 overflow-y-auto space-y-6">
          {/* Header */}
          <div className="flex justify-between items-start">
            <div>
              <span className="text-[10px] text-stone-500 uppercase tracking-widest font-bold">Selected Order</span>
              <h3 className="text-xl font-bold text-white mt-0.5">#{selectedOrder.id.split("-")[0]}</h3>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-sm font-semibold text-stone-400">Total Payout</span>
              <span className="text-xl font-bold text-gradient">₹{selectedOrder.total_amount_inr}</span>
            </div>
          </div>

          {/* Tipping Chip Highlight */}
          {selectedOrder.tip_amount > 0 && (
            <div className="bg-brand-500/10 border border-brand-500/20 rounded-xl p-3.5 flex items-center justify-between shadow-glow-sm">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-500/20 rounded-xl flex items-center justify-center">
                  <Coins className="w-5 h-5 text-brand-400" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Delivery Tip Included</h4>
                  <p className="text-sm text-stone-200 mt-0.5">Customer added a tip for you!</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs text-stone-500 block">Tip Amount</span>
                <span className="text-lg font-bold text-brand-400">+₹{selectedOrder.tip_amount}</span>
              </div>
            </div>
          )}

          {/* Addresses */}
          <div className="space-y-4">
            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 rounded-full bg-orange-500/20 flex items-center justify-center text-orange-400 text-xs font-bold border border-orange-500/30">
                  K
                </div>
                <div className="w-0.5 flex-1 bg-stone-700 my-1" />
              </div>
              <div>
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Kitchen Location</h4>
                <p className="text-sm text-stone-200 font-semibold mt-1">{selectedOrder.home_kitchens?.kitchen_name}</p>
                <p className="text-xs text-stone-400 mt-0.5">Mumbai, Maharashtra</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className="w-6 h-6 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 text-xs font-bold border border-emerald-500/30">
                  C
                </div>
              </div>
              <div>
                <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Customer Location</h4>
                <p className="text-sm text-stone-200 font-semibold mt-1">{selectedOrder.recipient_name}</p>
                <p className="text-xs text-stone-400 mt-0.5">{selectedOrder.delivery_address_line1}, {selectedOrder.delivery_address_line2}</p>
                <p className="text-xs text-stone-500 font-mono mt-0.5">PIN: {selectedOrder.delivery_pincode}</p>
              </div>
            </div>
          </div>

          {/* Items */}
          <div className="border-t border-white/5 pt-4">
            <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-3">Order Items</h4>
            <div className="space-y-2">
              {selectedOrder.order_items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-center text-sm py-1.5 px-3 bg-white/[0.02] border border-white/5 rounded-lg">
                  <span className="text-stone-300">{item.menu_items?.name || "Menu Item"}</span>
                  <span className="text-xs font-semibold text-stone-500 bg-stone-800 px-2 py-0.5 rounded">x{item.quantity}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Action Simulation Box */}
          {selectedOrder.status === "picked_up" && (
            <div className="bg-stone-950/40 border border-white/5 rounded-xl p-4 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs font-semibold text-stone-400 uppercase tracking-wider">GPS Simulation Progress</span>
                <span className="text-sm font-bold text-indigo-400">{simProgress}%</span>
              </div>
              
              <div className="w-full h-2 bg-stone-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-brand-gradient transition-all duration-300"
                  style={{ width: `${simProgress}%` }}
                />
              </div>

              <div className="flex gap-2">
                {!isSimulating ? (
                  <button
                    onClick={startGpsSimulation}
                    disabled={simProgress >= 100}
                    className="flex-1 btn-primary py-2.5 text-xs flex justify-center items-center gap-1.5 bg-gradient-to-r from-indigo-600 to-indigo-500"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>{simProgress > 0 ? "Resume GPS Sim" : "Start GPS Sim"}</span>
                  </button>
                ) : (
                  <button
                    onClick={stopGpsSimulation}
                    className="flex-1 btn-secondary py-2.5 text-xs flex justify-center items-center gap-1.5 border-amber-500/20 text-amber-400 bg-amber-500/5 hover:bg-amber-500/10"
                  >
                    <Square className="w-3.5 h-3.5 fill-amber-400" />
                    <span>Pause GPS Sim</span>
                  </button>
                )}

                <button
                  onClick={handleVerifyQR}
                  className="flex-1 btn-primary py-2.5 text-xs flex justify-center items-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Verify Handoff QR</span>
                </button>
              </div>
            </div>
          )}

          {/* Accept Order Action */}
          {selectedOrder.status === "ready" && (
            <button
              onClick={() => handleAcceptPickup(selectedOrder)}
              className="btn-primary w-full py-3.5 text-sm flex justify-center items-center gap-2"
            >
              <Truck className="w-4 h-4" />
              <span>Accept & Start Delivery</span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <PageWrapper>
      <div className="max-w-6xl mx-auto px-4 pb-20">
        
        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2">
              <Truck className="w-6 h-6 text-brand-400 animate-pulse-slow" />
              <h1 className="font-display text-3xl font-bold text-white tracking-tight">Delivery Portal</h1>
            </div>
            <p className="text-stone-400 text-sm mt-1">Accept customer orders, simulate real-time GPS coordinates, and complete verification.</p>
          </div>
          
          {/* Driver Stats */}
          <div className="flex flex-wrap gap-3">
            <button
              onClick={startScanner}
              className="btn-primary px-4 py-2.5 text-xs font-bold flex items-center gap-2"
            >
              <Camera className="w-4 h-4" />
              Scan Customer QR
            </button>
            <div className="glass-card px-4 py-2.5 text-center flex items-center gap-3">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              <div className="text-left">
                <span className="text-[10px] text-stone-500 uppercase font-bold block">Rating</span>
                <span className="text-sm font-bold text-stone-200">4.9 / 5.0</span>
              </div>
            </div>
            <div className="glass-card px-4 py-2.5 text-center flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              <div className="text-left">
                <span className="text-[10px] text-stone-500 uppercase font-bold block">Wallet</span>
                <span className="text-sm font-bold text-stone-200">₹1,240</span>
              </div>
            </div>
          </div>
        </div>

        {isScannerOpen && (
          <div className="fixed inset-0 z-[120] bg-stone-950/90 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-md bg-surface-950 border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-white/10">
                <div>
                  <h2 className="text-white font-bold">Scan Customer QR</h2>
                  <p className="text-xs text-stone-500 mt-0.5">Scan the QR on the customer's phone to verify this delivery.</p>
                </div>
                <button
                  onClick={() => {
                    stopScanner();
                    setIsScannerOpen(false);
                  }}
                  className="p-2 rounded-xl hover:bg-white/5 text-stone-400"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-4 space-y-4">
                <div className="relative aspect-square bg-black rounded-xl overflow-hidden border border-white/10">
                  <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
                  <div className="absolute inset-10 border-2 border-brand-400/70 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                  <div className="absolute left-1/2 top-1/2 w-24 h-0.5 bg-brand-400 -translate-x-1/2 animate-pulse" />
                </div>

                {scanError && (
                  <div className="bg-amber-500/10 border border-amber-500/20 text-amber-200 rounded-xl p-3 text-xs">
                    {scanError}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-stone-400 uppercase tracking-widest">
                    Paste QR link or token
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={manualQrValue}
                      onChange={(event) => setManualQrValue(event.target.value)}
                      className="input-field flex-1"
                      placeholder="ORD-... or /delivery-verify/..."
                    />
                    <button
                      onClick={() => openVerificationToken(manualQrValue)}
                      className="btn-primary px-4 flex items-center gap-2"
                    >
                      <SearchCheck className="w-4 h-4" />
                      Open
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left Column: Order Lists */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Tabs */}
            <div className="flex border-b border-white/10 pb-px gap-6">
              <button
                onClick={() => { setActiveTab("available"); setSelectedOrder(null); }}
                className={`pb-3 text-sm font-semibold relative transition-all duration-200 ${
                  activeTab === "available" ? "text-brand-400" : "text-stone-500 hover:text-stone-300"
                }`}
              >
                Available Orders ({availableOrders.length})
                {activeTab === "available" && (
                  <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-400" />
                )}
              </button>
              <button
                onClick={() => { setActiveTab("active"); setSelectedOrder(null); }}
                className={`pb-3 text-sm font-semibold relative transition-all duration-200 ${
                  activeTab === "active" ? "text-brand-400" : "text-stone-500 hover:text-stone-300"
                }`}
              >
                Active Deliveries ({activeOrders.length})
                {activeTab === "active" && (
                  <motion.div layoutId="activeTabUnderline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-brand-400" />
                )}
              </button>
            </div>

            {/* List */}
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
              </div>
            ) : (
              <div className="space-y-4">
                {activeTab === "available" && availableOrders.length === 0 && (
                  <div className="glass-card p-10 text-center text-stone-500">
                    <Clock className="w-10 h-10 mx-auto mb-3 text-stone-600" />
                    <p className="text-sm">No orders currently ready for pickup.</p>
                  </div>
                )}

                {activeTab === "active" && activeOrders.length === 0 && (
                  <div className="glass-card p-10 text-center text-stone-500">
                    <Truck className="w-10 h-10 mx-auto mb-3 text-stone-600" />
                    <p className="text-sm">You have no active deliveries.</p>
                  </div>
                )}

                {((activeTab === "available" ? availableOrders : activeOrders)).map((order) => {
                  const itemsCount = order.order_items.reduce((sum, oi) => sum + oi.quantity, 0);
                  const isSelected = selectedOrder?.id === order.id;

                  return (
                    <div
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className={`glass-card p-5 cursor-pointer transition-all duration-300 border-l-4 ${
                        isSelected 
                          ? "bg-white/10 border-brand-500 border-y-white/20 border-r-white/20" 
                          : "hover:bg-white/[0.07] border-stone-800"
                      }`}
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-sm font-bold text-white">#{order.id.split("-")[0]}</span>
                            <span className="text-[10px] bg-stone-800 text-stone-400 px-2 py-0.5 rounded font-medium capitalize">
                              {order.status.replace("_", " ")}
                            </span>
                          </div>
                          <div>
                            <p className="text-xs text-stone-500">Kitchen</p>
                            <p className="text-sm font-semibold text-stone-200">{order.home_kitchens?.kitchen_name}</p>
                          </div>
                          <div>
                            <p className="text-xs text-stone-500">Delivery Address</p>
                            <p className="text-sm text-stone-300 truncate max-w-[280px] md:max-w-[420px]">{order.delivery_address_line1}</p>
                          </div>
                        </div>

                        <div className="text-right flex flex-col items-end justify-between h-full min-h-[90px]">
                          <div>
                            <span className="text-[10px] text-stone-500 font-medium block">Payout</span>
                            <span className="text-base font-bold text-gradient">₹{order.total_amount_inr}</span>
                          </div>

                          {order.tip_amount > 0 && (
                            <span className="text-[10px] bg-brand-500/20 text-brand-400 border border-brand-500/30 px-2.5 py-0.5 rounded-full font-bold">
                              +₹{order.tip_amount} Tip
                            </span>
                          )}

                          <div className="flex items-center gap-1 text-[11px] text-stone-400">
                            <span>{itemsCount} {itemsCount === 1 ? "item" : "items"}</span>
                            <ArrowRight className="w-3 h-3 text-brand-400" />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Order Map & Operations Panel */}
          <div className="lg:col-span-1">
            {selectedOrder ? (
              renderSelectedOrderDetails()
            ) : (
              <div className="glass-card p-8 text-center text-stone-500 h-96 flex flex-col items-center justify-center border-dashed">
                <Navigation className="w-10 h-10 mx-auto mb-3 text-stone-600 animate-pulse-slow" />
                <h4 className="text-white font-bold text-sm">Select an Order</h4>
                <p className="text-xs text-stone-500 mt-1 max-w-[200px] mx-auto">Click on any order in the list to open delivery details & simulation.</p>
              </div>
            )}
          </div>
        </div>

      </div>
    </PageWrapper>
  );
}
