import React, { useEffect, useRef, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  ChefHat,
  Package,
  Truck,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Star,
  Loader2,
  AlertTriangle,
  ShoppingBag,
  ChevronDown,
  ChevronUp,
  QrCode,
} from "lucide-react";
import { useOrderTracking } from "../hooks/useOrderTracking";
import { supabase } from "../lib/supabase";
import type { OrderStatus } from "@homebite/shared";

// ─── Custom Map Icons ────────────────────────────────────────────────────────

const KITCHEN_ICON = new L.DivIcon({
  className: "custom-map-icon",
  html: `<div style="
    width:40px;height:40px;border-radius:12px;
    background:linear-gradient(135deg,#f97316,#ea580c);
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 4px 14px rgba(249,115,22,0.5);
    border:2px solid #fff;
  "><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><line x1="6" y1="17" x2="18" y2="17"/></svg></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -42],
});

const CUSTOMER_ICON = new L.DivIcon({
  className: "custom-map-icon",
  html: `<div style="
    width:40px;height:40px;border-radius:12px;
    background:linear-gradient(135deg,#10b981,#059669);
    display:flex;align-items:center;justify-content:center;
    box-shadow:0 4px 14px rgba(16,185,129,0.5);
    border:2px solid #fff;
  "><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
  popupAnchor: [0, -42],
});

function createDeliveryIcon(bearing: number = 0) {
  return new L.DivIcon({
    className: "custom-map-icon delivery-marker",
    html: `<div style="
      width:44px;height:44px;border-radius:50%;
      background:linear-gradient(135deg,#e96e26,#f5af3f);
      display:flex;align-items:center;justify-content:center;
      box-shadow:0 0 20px rgba(233,110,38,0.6), 0 0 40px rgba(245,175,63,0.3);
      border:3px solid #fff;
      transform:rotate(${bearing}deg);
      transition:transform 0.5s ease;
      font-size:22px;
    ">🛵</div>
    <div style="
      position:absolute;top:-2px;left:-2px;right:-2px;bottom:-2px;
      border-radius:50%;border:2px solid rgba(233,110,38,0.4);
      animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;
    "></div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    popupAnchor: [0, -24],
  });
}

// ─── Map View Controller ─────────────────────────────────────────────────────

function MapBoundsController({
  kitchenPos,
  customerPos,
  deliveryPos,
}: {
  kitchenPos: [number, number];
  customerPos: [number, number];
  deliveryPos: [number, number] | null;
}) {
  const map = useMap();
  const hasFittedRef = useRef(false);

  useEffect(() => {
    if (hasFittedRef.current) return;
    const points: L.LatLngExpression[] = [kitchenPos, customerPos];
    if (deliveryPos) points.push(deliveryPos);
    const bounds = L.latLngBounds(points);
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 15 });
    hasFittedRef.current = true;
  }, [map, kitchenPos, customerPos, deliveryPos]);

  return null;
}

// ─── Animated Delivery Marker ────────────────────────────────────────────────

function AnimatedDeliveryMarker({ lat, lng, bearing }: { lat: number; lng: number; bearing: number }) {
  const markerRef = useRef<L.Marker>(null);
  const icon = useMemo(() => createDeliveryIcon(bearing), [bearing]);

  useEffect(() => {
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    }
  }, [lat, lng]);

  return (
    <Marker ref={markerRef} position={[lat, lng]} icon={icon}>
      <Popup className="light-popup">
        <div style={{ color: "#1f2937", fontWeight: 600 }}>Delivery Partner</div>
      </Popup>
    </Marker>
  );
}

// ─── Status Steps ────────────────────────────────────────────────────────────

const STATUS_FLOW: OrderStatus[] = ["pending", "accepted", "preparing", "ready", "picked_up", "delivered"];

const STEP_CONFIG = [
  { status: "pending", icon: Clock, label: "Order Placed", desc: "Waiting for kitchen to accept" },
  { status: "accepted", icon: CheckCircle2, label: "Accepted", desc: "Kitchen is confirming ingredients" },
  { status: "preparing", icon: ChefHat, label: "Preparing", desc: "Your meal is being freshly cooked" },
  { status: "ready", icon: Package, label: "Ready", desc: "Packed & waiting for pickup" },
  { status: "picked_up", icon: Truck, label: "On the Way", desc: "Delivery partner en route to you" },
  { status: "delivered", icon: CheckCircle2, label: "Delivered", desc: "Enjoy your meal! 🎉" },
];

// ─── Main Page Component ─────────────────────────────────────────────────────

export function OrderTrackingPage() {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const {
    order,
    deliveryPartner,
    currentPosition,
    etaMinutes,
    isLive,
    isLoading,
    error,
  } = useOrderTracking(orderId);

  const [showDetails, setShowDetails] = React.useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);

  // ─── Fetch QR Code for Delivery Verification ──────────────────────────────
  useEffect(() => {
    if (!order || !orderId) return;
    if (order.status !== "ready" && order.status !== "picked_up") {
      setQrCode(null);
      return;
    }

    const ensureVerificationToken = async () => {
      if (order.verificationToken) {
        setQrCode(`${window.location.origin}/delivery-verify/${order.verificationToken}`);
        return;
      }

      const token = `ORD-${orderId.split("-")[0]}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      const { data, error } = await supabase
        .from("delivery_verifications")
        .insert({ order_id: orderId, verification_qr_token: token, status: "pending" })
        .select("verification_qr_token")
        .single();

      if (error) {
        console.error("Failed to create delivery verification token:", error);
        setQrCode(null);
        return;
      }

      setQrCode(`${window.location.origin}/delivery-verify/${data.verification_qr_token}`);
    };

    void ensureVerificationToken();
  }, [order?.status, order?.verificationToken, orderId]);

  // ─── Push Notification Setup ───────────────────────────────────────────────
  useEffect(() => {
    async function subscribeToPush() {
      if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
      
      try {
        const registration = await navigator.serviceWorker.ready;
        const permission = await Notification.requestPermission();
        
        if (permission === 'granted') {
          // Check existing subscription
          let subscription = await registration.pushManager.getSubscription();
          
          if (!subscription) {
            const publicVapidKey = 'BHKr3PqR_A0m3uU-pYQ6eN6nC7yE9c-W3i2UoY-yE4zYpZ0A_A_D-mZ_V_A_D-mZ_V_A_D-mZ_V_A_D-mZ_V_A=';
            
            const urlBase64ToUint8Array = (base64String: string) => {
              const padding = '='.repeat((4 - base64String.length % 4) % 4);
              const base64 = (base64String + padding)
                .replace(/-/g, '+')
                .replace(/_/g, '/');
              const rawData = window.atob(base64);
              const outputArray = new Uint8Array(rawData.length);
              for (let i = 0; i < rawData.length; ++i) {
                outputArray[i] = rawData.charCodeAt(i);
              }
              return outputArray;
            };

            subscription = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(publicVapidKey),
            });
            
            // Send to backend
            await fetch('http://localhost:3001/api/push/subscribe', {
              method: 'POST',
              body: JSON.stringify(subscription),
              headers: { 'Content-Type': 'application/json' },
            }).catch(e => console.error("Could not register push with API", e));
          }
        }
      } catch (err) {
        console.error('Push subscription failed:', err);
      }
    }
    
    // Only ask if order isn't delivered
    if (order?.status && order.status !== 'delivered') {
      void subscribeToPush();
    }
  }, [order?.status]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-surface-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="w-10 h-10 text-brand-500 animate-spin mx-auto" />
          <p className="text-stone-400 text-sm">Loading live tracking...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-dvh bg-surface-950 flex items-center justify-center">
        <div className="text-center space-y-4">
          <AlertTriangle className="w-12 h-12 text-amber-400 mx-auto" />
          <p className="text-white font-semibold">{error || "Order not found"}</p>
          <button onClick={() => navigate("/orders")} className="btn-primary px-6">
            Back to Orders
          </button>
        </div>
      </div>
    );
  }

  const currentIdx = STATUS_FLOW.indexOf(order.status);
  const kitchenPos: [number, number] = [order.kitchenLat, order.kitchenLng];
  const customerPos: [number, number] = [order.deliveryLat, order.deliveryLng];
  const deliveryPos: [number, number] | null = currentPosition
    ? [currentPosition.lat, currentPosition.lng]
    : null;

  return (
    <div className="min-h-dvh bg-surface-950 relative overflow-hidden">
      {/* Custom CSS for map and animations */}
      <style>{`
        /* Map UI overrides for Light Map */
        .light-popup .leaflet-popup-content-wrapper {
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid rgba(0, 0, 0, 0.05);
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0,0,0,0.15);
          color: #1f2937;
        }
        .light-popup .leaflet-popup-tip { background: rgba(255, 255, 255, 0.95); }
        .leaflet-control-zoom a {
          background: rgba(255, 255, 255, 0.9) !important;
          color: #1f2937 !important;
          border-color: rgba(0, 0, 0, 0.1) !important;
        }
        @keyframes ping {
          75%, 100% { transform: scale(1.8); opacity: 0; }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 8px rgba(99,102,241,0.3); }
          50% { box-shadow: 0 0 20px rgba(99,102,241,0.6); }
        }
        .tracking-sheet {
          background: linear-gradient(180deg, rgba(15,15,25,0.97) 0%, rgba(10,10,20,0.99) 100%);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }
      `}</style>

      {/* ─── Map Area (Full Screen) ──────────────────────────────────────── */}
      <div className="absolute inset-0 z-0 bg-[#E3E1DF]">
        <MapContainer
          center={kitchenPos}
          zoom={14}
          style={{ height: "100%", width: "100%", zIndex: 0 }}
          zoomControl={false}
          attributionControl={false}
        >
          {/* Colorful Light Theme Map */}
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          />
          <MapBoundsController
            kitchenPos={kitchenPos}
            customerPos={customerPos}
            deliveryPos={deliveryPos}
          />

          {/* Kitchen Marker */}
          <Marker position={kitchenPos} icon={KITCHEN_ICON}>
            <Popup className="light-popup">
              <div style={{ color: "#1f2937", fontSize: "13px" }}>
                <strong>{order.kitchenName}</strong>
                <br />
                <span style={{ color: "#6b7280" }}>Kitchen Location</span>
              </div>
            </Popup>
          </Marker>

          {/* Customer Marker */}
          <Marker position={customerPos} icon={CUSTOMER_ICON}>
            <Popup className="light-popup">
              <div style={{ color: "#1f2937", fontSize: "13px" }}>
                <strong>Delivery Location</strong>
                <br />
                <span style={{ color: "#6b7280" }}>{order.deliveryAddressLine1}</span>
              </div>
            </Popup>
          </Marker>

          {/* Delivery Partner Marker (animated) */}
          {currentPosition && (order.status === "preparing" || order.status === "ready" || order.status === "picked_up") && (
            <AnimatedDeliveryMarker
              lat={currentPosition.lat}
              lng={currentPosition.lng}
              bearing={currentPosition.bearing}
            />
          )}
        </MapContainer>
      </div>

      {/* ─── Top Bar (floating) ──────────────────────────────────────────── */}
      <div className="absolute top-0 left-0 right-0 z-[1000] p-4">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate("/orders")}
            className="w-10 h-10 bg-black/60 backdrop-blur-lg rounded-xl flex items-center justify-center border border-white/10 hover:bg-black/80 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-white" />
          </button>

          <div className="bg-black/60 backdrop-blur-lg rounded-xl px-4 py-2 border border-white/10 flex items-center gap-2">
            {isLive && (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
            )}
            <span className="text-xs font-bold text-white uppercase tracking-wider">
              {isLive ? "Live" : "Tracking"} • #{order.id.split("-")[0].slice(0, 6)}
            </span>
          </div>

          {deliveryPartner && order.status !== "pending" && order.status !== "delivered" && (
            <a
              href={`tel:${deliveryPartner.phone}`}
              className="w-10 h-10 bg-emerald-500/20 backdrop-blur-lg rounded-xl flex items-center justify-center border border-emerald-500/30 hover:bg-emerald-500/30 transition-colors"
            >
              <Phone className="w-5 h-5 text-emerald-400" />
            </a>
          )}
        </div>
      </div>

      {/* ─── ETA Floating Badge ──────────────────────────────────────────── */}
      {order.status !== "delivered" && etaMinutes > 0 && (
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="absolute top-20 left-1/2 -translate-x-1/2 z-[1000]"
        >
          <div className="bg-black/70 backdrop-blur-xl rounded-2xl px-6 py-3 border border-white/10 flex items-center gap-4 shadow-2xl">
            {/* ETA Ring */}
            <div className="relative w-14 h-14">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle cx="28" cy="28" r="24" stroke="rgba(255,255,255,0.1)" strokeWidth="3" fill="none" />
                <circle
                  cx="28" cy="28" r="24"
                  stroke="url(#etaGrad)"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                  strokeDasharray={`${2 * Math.PI * 24}`}
                  strokeDashoffset={`${2 * Math.PI * 24 * (1 - Math.min(1, (currentIdx + 1) / STATUS_FLOW.length))}`}
                  className="transition-all duration-1000"
                />
                <defs>
                  <linearGradient id="etaGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-lg font-bold text-white leading-none">{etaMinutes}</span>
                <span className="text-[8px] text-stone-400 uppercase tracking-wider">min</span>
              </div>
            </div>

            <div>
              <p className="text-white font-bold text-sm">
                {STEP_CONFIG[currentIdx]?.label ?? "Processing"}
              </p>
              <p className="text-stone-400 text-[11px]">
                {STEP_CONFIG[currentIdx]?.desc ?? ""}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* ─── Bottom Sheet (Glassmorphic) ─────────────────────────────────── */}
      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", damping: 25, stiffness: 200 }}
        className="absolute bottom-0 left-0 right-0 z-[1000] tracking-sheet rounded-t-3xl border-t border-white/10"
      >
        {/* Drag Handle */}
        <div className="flex justify-center pt-3 pb-2">
          <div className="w-10 h-1 bg-white/20 rounded-full" />
        </div>

        <div className="px-5 pb-6 max-h-[50vh] overflow-y-auto scrollbar-none">
          {/* ── Status Timeline ──────────────────────────────────────────── */}
          <div className="flex items-center gap-0 mb-6 overflow-x-auto scrollbar-none pb-1">
            {STEP_CONFIG.map((step, idx) => {
              const Icon = step.icon;
              const isPast = idx <= currentIdx;
              const isCurrent = idx === currentIdx;
              const isDelivered = order.status === "delivered" && idx === STEP_CONFIG.length - 1;

              return (
                <React.Fragment key={step.status}>
                  <div className="flex flex-col items-center flex-shrink-0 min-w-[50px]">
                    <motion.div
                      animate={isCurrent ? { scale: [1, 1.15, 1] } : {}}
                      transition={{ repeat: Infinity, duration: 2 }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                        isDelivered
                          ? "bg-emerald-500 text-white ring-4 ring-emerald-500/30"
                          : isCurrent
                          ? "bg-indigo-500 text-white ring-4 ring-indigo-500/30"
                          : isPast
                          ? "bg-indigo-500/30 text-indigo-300"
                          : "bg-white/5 text-stone-600"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </motion.div>
                    <span
                      className={`text-[8px] mt-1 font-bold uppercase tracking-wider text-center ${
                        isDelivered
                          ? "text-emerald-400"
                          : isCurrent
                          ? "text-indigo-400"
                          : isPast
                          ? "text-indigo-400/50"
                          : "text-stone-600"
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                  {idx < STEP_CONFIG.length - 1 && (
                    <div
                      className={`flex-1 h-0.5 min-w-[8px] mt-[-14px] rounded-full transition-colors ${
                        idx < currentIdx ? "bg-indigo-500/40" : "bg-white/5"
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>

          {/* ── Delivery Partner Card ────────────────────────────────────── */}
          {deliveryPartner && order.status !== "pending" && order.status !== "delivered" && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-4 flex items-center gap-4"
            >
              <div className="relative">
                <img
                  src={deliveryPartner.avatarUrl}
                  alt={deliveryPartner.name}
                  className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500"
                />
                <div className="absolute -bottom-1 -right-1 bg-indigo-500 rounded-full w-5 h-5 flex items-center justify-center">
                  <Navigation className="w-3 h-3 text-white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white font-bold text-sm">{deliveryPartner.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                    <span className="text-[11px] text-stone-300 font-semibold">
                      {deliveryPartner.rating.toFixed(1)}
                    </span>
                  </div>
                  <span className="text-stone-600">•</span>
                  <span className="text-[11px] text-stone-400 capitalize">
                    {deliveryPartner.vehicleType}
                  </span>
                </div>
              </div>
              <div className="flex gap-2">
                <a
                  href={`tel:${deliveryPartner.phone}`}
                  className="w-10 h-10 bg-emerald-500/15 rounded-xl flex items-center justify-center border border-emerald-500/20 hover:bg-emerald-500/25 transition-colors"
                >
                  <Phone className="w-4 h-4 text-emerald-400" />
                </a>
                <button className="w-10 h-10 bg-indigo-500/15 rounded-xl flex items-center justify-center border border-indigo-500/20 hover:bg-indigo-500/25 transition-colors">
                  <MessageSquare className="w-4 h-4 text-indigo-400" />
                </button>
              </div>
            </motion.div>
          )}

          {/* ── QR Code for Delivery Verification ─────────────────────────── */}
          {(order.status === "ready" || order.status === "picked_up") && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border border-indigo-500/20 rounded-2xl p-5 mb-4 text-center"
            >
              <div className="flex items-center justify-center gap-2 mb-3">
                <QrCode className="w-5 h-5 text-indigo-400" />
                <h3 className="text-white font-bold text-sm">Delivery Verification</h3>
              </div>
              {qrCode ? (
                <div className="bg-white rounded-xl p-3 inline-block mb-3">
                  <QRCodeSVG value={qrCode} size={160} />
                </div>
              ) : (
                <p className="text-stone-500 text-xs py-4">QR code unavailable</p>
              )}
              <p className="text-stone-400 text-xs">
                Show this QR to your delivery partner to verify handoff
              </p>
            </motion.div>
          )}

          {/* ── Delivered Celebration ─────────────────────────────────────── */}
          {order.status === "delivered" && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-gradient-to-r from-emerald-500/15 to-emerald-600/5 border border-emerald-500/20 rounded-2xl p-5 mb-4 text-center"
            >
              <div className="text-4xl mb-2">🎉</div>
              <h3 className="text-white font-bold text-lg mb-1">Order Delivered!</h3>
              <p className="text-stone-400 text-sm mb-4">
                Your meal has arrived. Bon appétit!
              </p>
              <button
                onClick={() => navigate(`/review/${order.id}`)}
                className="btn-primary px-6 py-2.5 text-sm"
              >
                ⭐ Rate Your Experience
              </button>
            </motion.div>
          )}

          {/* ── Order Details Accordion ───────────────────────────────────── */}
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="w-full flex items-center justify-between p-3 bg-white/5 rounded-xl border border-white/10 mb-2 hover:bg-white/8 transition-colors"
          >
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-stone-400" />
              <span className="text-sm font-semibold text-stone-200">
                Order Details • ₹{order.total}
              </span>
            </div>
            {showDetails ? (
              <ChevronUp className="w-4 h-4 text-stone-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-stone-400" />
            )}
          </button>

          <AnimatePresence>
            {showDetails && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="bg-white/5 border border-white/10 rounded-xl p-4 space-y-3 mb-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        {item.imageUrl && (
                          <img
                            src={item.imageUrl}
                            alt={item.name}
                            className="w-8 h-8 rounded-lg object-cover"
                          />
                        )}
                        <div>
                          <p className="text-sm text-stone-200 font-medium">{item.name}</p>
                          <p className="text-[10px] text-stone-500">Qty: {item.quantity}</p>
                        </div>
                      </div>
                      <p className="text-sm text-stone-300 font-semibold">
                        ₹{item.price * item.quantity}
                      </p>
                    </div>
                  ))}
                  <div className="pt-3 border-t border-white/10 flex justify-between">
                    <span className="text-xs text-stone-400">Total (incl. delivery)</span>
                    <span className="text-white font-bold">₹{order.total}</span>
                  </div>

                  <div className="flex items-start gap-2 pt-2">
                    <MapPin className="w-3.5 h-3.5 text-stone-500 mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-[10px] text-stone-500 uppercase tracking-widest mb-0.5">
                        Delivering to
                      </p>
                      <p className="text-xs text-stone-300">
                        {order.deliveryAddressLine1}
                        {order.deliveryAddressLine2 && `, ${order.deliveryAddressLine2}`}
                      </p>
                      {order.deliveryPincode && (
                        <p className="text-[10px] text-stone-500 mt-0.5">
                          PIN: {order.deliveryPincode}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
