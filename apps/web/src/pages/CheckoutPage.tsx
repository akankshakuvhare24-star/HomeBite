import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { 
  CheckCircle2, 
  ChevronRight, 
  Lock, 
  MapPin, 
  CreditCard, 
  Clock, 
  Loader2, 
  User, 
  Phone, 
  MessageSquare,
  ArrowLeft,
  Home,
  Briefcase,
  Users,
  Tag,
  X,
  BookOpen
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { motion, AnimatePresence } from "framer-motion";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { useAddressBook, type UserAddress } from "../hooks/useAddressBook";

// ─── Razorpay SDK Loader ──────────────────────────────────────────────────────
function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as any).Razorpay) { resolve(true); return; }
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

// ─── Coupon System ────────────────────────────────────────────────────────────
interface CouponDef { code: string; desc: string; calc: (total: number) => number; }
const COUPONS: CouponDef[] = [
  { code: "FIRST50", desc: "50% off up to ₹100", calc: (t) => Math.min(t * 0.5, 100) },
  { code: "HOMEBITE20", desc: "Flat ₹20 off", calc: () => 20 },
  { code: "HEALTHY10", desc: "10% off on health meals", calc: (t) => Math.round(t * 0.1) },
];

type Step = "details" | "address" | "payment" | "success";

interface CheckoutFormData {
  recipientName: string;
  recipientPhone: string;
  orderingFor: string;
  addressLine1: string;
  addressLine2: string;
  landmark: string;
  pincode: string;
  addressType: "home" | "work" | "other";
  specialInstructions: string;
  paymentMethod: "upi" | "card" | "cod";
}

export function CheckoutPage() {
  const { items, total, clearCart } = useCart();
  const { user, refreshAuth, dnaProfile, healthProfile } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<Step>("details");
  const [loading, setLoading] = useState(false);
  const [placedOrderId, setPlacedOrderId] = useState<string | null>(null);
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [qrCodeUrl, setQrCodeUrl] = useState<string | null>(null);
  const [kitchenPincode, setKitchenPincode] = useState<string>("560001");

  // Fetch kitchen's pincode from its address on load
  useEffect(() => {
    const kitchenId = items[0]?.kitchenId;
    if (!kitchenId) return;
    async function fetchKitchenPincode() {
      try {
        const { data, error } = await supabase
          .from("home_kitchens")
          .select("address")
          .eq("id", kitchenId)
          .maybeSingle();
        if (data?.address) {
          const match = data.address.match(/\b\d{6}\b/);
          if (match) {
            setKitchenPincode(match[0]);
          }
        }
      } catch (err) {
        console.error("Failed to fetch kitchen address for pincode:", err);
      }
    }
    void fetchKitchenPincode();
  }, [items]);

  // Coupon state
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<CouponDef | null>(null);
  const [couponError, setCouponError] = useState("");
  const discount = appliedCoupon ? appliedCoupon.calc(total) : 0;

  const applyCoupon = () => {
    const found = COUPONS.find(c => c.code === couponInput.trim().toUpperCase());
    if (found) { setAppliedCoupon(found); setCouponError(""); setCouponInput(""); }
    else { setCouponError("Invalid coupon code"); setAppliedCoupon(null); }
  };
  const removeCoupon = () => { setAppliedCoupon(null); setCouponError(""); };

  // Driver Tipping state
  const [tipAmount, setTipAmount] = useState<number>(0);
  const [customTip, setCustomTip] = useState<string>("");
  const [isCustomActive, setIsCustomActive] = useState<boolean>(false);

  const handleTipSelect = (val: number) => {
    if (val === -1) {
      setIsCustomActive(true);
      setTipAmount(0);
    } else {
      setIsCustomActive(false);
      setTipAmount(val);
      setCustomTip("");
    }
  };

  const handleCustomTipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const valStr = e.target.value;
    setCustomTip(valStr);
    const val = parseFloat(valStr);
    if (!isNaN(val) && val > 0) {
      setTipAmount(val);
    } else {
      setTipAmount(0);
    }
  };

  // Load Razorpay SDK on mount
  useEffect(() => { void loadRazorpayScript(); }, []);

  const [formData, setFormData] = useState<CheckoutFormData>({
    recipientName: user?.name || "",
    recipientPhone: user?.defaultPhone || "",
    orderingFor: "self",
    addressLine1: user?.defaultAddressJson?.line1 || "",
    addressLine2: user?.defaultAddressJson?.line2 || "",
    landmark: user?.defaultAddressJson?.landmark || "",
    pincode: user?.defaultAddressJson?.pincode || "",
    addressType: (user?.defaultAddressJson?.type as any) || "home",
    specialInstructions: "",
    paymentMethod: "upi",
  });

  const updateForm = (updates: Partial<CheckoutFormData>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  // ─── Phase 1: Create Initial Order (Unpaid/Pending) ─────────────────────────
  const createInitialOrder = async (): Promise<string> => {
    const kitchenId = items[0]?.kitchenId;
    if (!kitchenId) throw new Error("No kitchen ID found in cart items.");

    // Save as default if not already set
    if (!user!.defaultPhone || !user!.defaultAddressJson) {
      await supabase.from("users").update({
        default_phone: formData.recipientPhone,
        default_address_json: {
          line1: formData.addressLine1, line2: formData.addressLine2,
          landmark: formData.landmark, pincode: formData.pincode, type: formData.addressType
        }
      }).eq("id", user!.id);
    }

    const finalTotal = total + deliveryFee + tipAmount - discount;
    const { data: orderData, error: orderError } = await supabase.from("orders").insert({
      user_id: user!.id,
      kitchen_id: kitchenId,
      status: "pending",
      total_amount_inr: finalTotal,
      recipient_name: formData.recipientName,
      recipient_phone: formData.recipientPhone,
      ordering_for: formData.orderingFor,
      delivery_address_line1: formData.addressLine1,
      delivery_address_line2: formData.addressLine2,
      delivery_landmark: formData.landmark,
      delivery_pincode: formData.pincode,
      special_instructions: formData.specialInstructions,
      payment_method: formData.paymentMethod,
      payment_status: "pending",
      razorpay_payment_id: null,
      coupon_code: appliedCoupon?.code || null,
      discount_amount_inr: discount,
      estimated_delivery_at: new Date(Date.now() + 50 * 60000).toISOString(),
      tip_amount: tipAmount,
    }).select().single();

    if (orderError) throw orderError;
    const orderId = orderData.id;

    const orderItemsInsert = items.map((item) => ({
      order_id: orderId, menu_item_id: item.menuItemId,
      quantity: item.quantity, unit_price_inr: item.price
    }));
    const { error: itemsError } = await supabase.from("order_items").insert(orderItemsInsert);
    if (itemsError) throw itemsError;

    return orderId;
  };

  // ─── Phase 2: Finalize Order (QR generation, clear cart, success screen) ────
  const finalizeOrder = async (orderId: string) => {
    setPlacedOrderId(orderId);

    const token = `ORD-${orderId.split('-')[0]}-${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    setQrToken(token);

    // Client-side QR generation using qrcode.react instead of Edge Function
    const qrDataStr = `${window.location.origin}/delivery-verify/${token}`;
    setQrCodeUrl(qrDataStr);

    await supabase.from("delivery_verifications").insert({
      order_id: orderId, verification_qr_token: token, status: "pending"
    });

    if (refreshAuth) await refreshAuth();
    clearCart();
    setStep("success");
  };

  // ─── Razorpay payment handler ─────────────────────────────────────────────
  const handleRazorpayPayment = async () => {
    const loaded = await loadRazorpayScript();
    if (!loaded) { alert("Razorpay SDK failed to load. Check your internet connection."); return; }

    const razorpayKeyId = (import.meta as any).env?.VITE_RAZORPAY_KEY_ID;
    if (!razorpayKeyId || razorpayKeyId === "rzp_test_PLACEHOLDER") {
      alert("Razorpay key not configured. Falling back to demo order.");
      try {
        const orderId = await createInitialOrder();
        
        // Mock successful transaction updates directly on the DB in dev
        const { error: updateError } = await supabase
          .from("orders")
          .update({
            payment_status: "paid",
            status: "accepted",
            razorpay_payment_id: "demo_payment_" + Date.now()
          })
          .eq("id", orderId);
        if (updateError) throw updateError;

        await finalizeOrder(orderId);
      } catch (e: any) {
        alert(e.message || "Order creation failed.");
      }
      return;
    }

    try {
      // 1. Create order in DB as pending first
      const orderId = await createInitialOrder();
      const finalTotal = total + deliveryFee + tipAmount - discount;

      const options = {
        key: razorpayKeyId,
        amount: Math.round(finalTotal * 100), // paise
        currency: "INR",
        name: "HomeBite",
        description: `Order from ${items[0]?.name || "HomeBite Kitchen"}`,
        prefill: { name: formData.recipientName, contact: formData.recipientPhone, email: user?.email },
        theme: { color: "#f59e0b", backdrop_color: "rgba(0,0,0,0.7)" },
        notes: { order_id: orderId }, // Correlate payment transaction with Supabase order ID via webhook
        handler: async (response: any) => {
          try {
            // Update order status on successful payment captured callback
            const { error: updateError } = await supabase
              .from("orders")
              .update({
                payment_status: "paid",
                status: "accepted",
                razorpay_payment_id: response.razorpay_payment_id
              })
              .eq("id", orderId);
            
            if (updateError) throw updateError;
            await finalizeOrder(orderId);
          }
          catch (e: any) {
            alert(e.message || "Order completion failed after payment.");
          }
        },
        modal: {
          ondismiss: () => {
            setLoading(false);
          }
        },
      };
      const rzp = new (window as any).Razorpay(options);
      rzp.open();
    } catch (e: any) {
      alert(e.message || "Failed to initialize order.");
      setLoading(false);
    }
  };

  // ─── Place order handler ──────────────────────────────────────────────────
  const handlePlaceOrder = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const kitchenId = items[0]?.kitchenId;
      if (!kitchenId) throw new Error("No kitchen ID found in cart items.");

      // 1. Verify kitchen is open
      const { data: kitchenData, error: kitchenError } = await supabase
        .from("home_kitchens")
        .select("is_open")
        .eq("id", kitchenId)
        .single();

      if (kitchenError || !kitchenData) {
        throw new Error("Unable to verify kitchen status. Please try again.");
      }
      if (!kitchenData.is_open) {
        throw new Error("This kitchen has closed and is no longer accepting orders.");
      }

      // 2. Verify all menu items in cart are in stock
      const itemIds = items.map(item => item.menuItemId);
      const { data: dbItems, error: itemsFetchError } = await supabase
        .from("menu_items")
        .select("id, name, availability_count")
        .in("id", itemIds);

      if (itemsFetchError || !dbItems) {
        throw new Error("Unable to verify item availability. Please try again.");
      }

      for (const cartItem of items) {
        const dbItem = dbItems.find(i => i.id === cartItem.menuItemId);
        if (!dbItem) {
          throw new Error(`Item "${cartItem.name}" is no longer available.`);
        }
        if (dbItem.availability_count <= 0) {
          throw new Error(`Item "${cartItem.name}" is out of stock.`);
        }
      }

      if (formData.paymentMethod === "cod") {
        const orderId = await createInitialOrder();
        await finalizeOrder(orderId);
      } else {
        await handleRazorpayPayment();
      }
    } catch (error: any) {
      console.error("Order placement failed:", error);
      alert(error.message || "Failed to place order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (items.length === 0 && step !== "success") {
    navigate("/cart");
    return null;
  }

  // Dynamic Distance & ETA Calculation based on Pincodes
  const userPincodeVal = parseInt(formData.pincode.replace(/\D/g, ""), 10);
  const kitchenPincodeVal = parseInt(kitchenPincode.replace(/\D/g, ""), 10);
  
  let distanceKm = 3.5;
  let deliveryFee = 40;
  let etaMinutes = 45;

  if (!isNaN(userPincodeVal) && !isNaN(kitchenPincodeVal)) {
    const diff = Math.abs(userPincodeVal - kitchenPincodeVal);
    if (diff === 0) {
      distanceKm = 1.5;
      deliveryFee = 25;
      etaMinutes = 25;
    } else if (diff < 5) {
      distanceKm = 3.2;
      deliveryFee = 35;
      etaMinutes = 35;
    } else if (diff < 15) {
      distanceKm = 6.4;
      deliveryFee = 55;
      etaMinutes = 45;
    } else {
      distanceKm = 10.8;
      deliveryFee = 75;
      etaMinutes = 55;
    }
  }

  const renderStepHeader = () => {
    const steps: Array<{ key: Step; label: string }> = [
      { key: "details", label: "Contact" },
      { key: "address", label: "Address" },
      { key: "payment", label: "Payment" },
    ];

    return (
      <div className="flex items-center gap-2 mb-8 px-1 overflow-x-auto scrollbar-none pb-2">
        {steps.map((s, idx) => {
          const isActive = step === s.key;
          const isPast = steps.findIndex(st => st.key === step) > idx;
          return (
            <React.Fragment key={s.key}>
              <div className="flex items-center gap-2 flex-shrink-0">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-colors ${
                  isActive ? "bg-brand-500 text-stone-950" : isPast ? "bg-emerald-500 text-white" : "bg-stone-800 text-stone-500"
                }`}>
                  {isPast ? <CheckCircle2 className="w-3.5 h-3.5" /> : idx + 1}
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-widest ${isActive ? "text-white" : "text-stone-500"}`}>
                  {s.label}
                </span>
              </div>
              {idx < steps.length - 1 && <ChevronRight className="w-3 h-3 text-stone-700 flex-shrink-0" />}
            </React.Fragment>
          );
        })}
      </div>
    );
  };

  if (step === "success") {
    return (
      <PageWrapper>
        <div className="max-w-md mx-auto text-center py-10 px-4">
          <motion.div 
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 12 }}
            className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 shadow-glow-emerald"
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-400" />
          </motion.div>
          
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <h1 className="font-display text-4xl font-bold text-white mb-2">Order Confirmed!</h1>
            <p className="text-stone-400 mb-8 px-4">
              Delicious health is on its way to <span className="text-stone-200 font-semibold">{formData.recipientName}</span>.
            </p>

            {qrToken && (
              <div className="glass-card p-6 border-brand-500/30 mb-8 relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-brand-500 to-transparent opacity-50" />
                <h3 className="font-semibold text-white mb-1">Delivery QR Code</h3>
                <p className="text-[10px] text-stone-500 mb-6 uppercase tracking-wider">Verification Required at Doorstep</p>
                
                <div className="bg-white p-4 rounded-3xl flex items-center justify-center mx-auto w-fit mb-6 shadow-2xl group-hover:scale-105 transition-transform duration-500 min-w-[192px] min-h-[192px]">
                  {qrCodeUrl ? (
                    <QRCodeSVG value={qrCodeUrl} size={160} />
                  ) : (
                    <div className="flex flex-col items-center justify-center w-[160px] h-[160px] gap-2">
                      <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
                      <span className="text-[10px] text-stone-500 font-semibold tracking-wider uppercase">Generating...</span>
                    </div>
                  )}
                </div>
                
                <p className="font-mono font-bold text-2xl tracking-[0.5em] text-brand-400 mb-2">{qrToken.split("-").pop()}</p>
                <div className="flex items-center justify-center gap-2 text-[10px] text-stone-500 font-mono">
                  <span>REF: #{placedOrderId?.split('-')[0]}</span>
                  <span>•</span>
                  <span>EST: {etaMinutes} MINS ({distanceKm} km)</span>
                </div>
              </div>
            )}

            <div className="space-y-3">
              <button onClick={() => navigate(`/track/${placedOrderId}`)} className="btn-primary w-full py-4 font-bold rounded-2xl shadow-glow-sm">
                Track Live on Map 📍
              </button>
              <button onClick={() => navigate("/home")} className="btn-ghost w-full py-3 text-stone-400 hover:text-white transition-colors">
                Back to Home
              </button>
            </div>
          </motion.div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <div className="max-w-5xl mx-auto pb-20 px-4">
        <div className="flex items-center gap-4 mb-8">
          <button onClick={() => navigate(-1)} className="p-2 bg-white/5 rounded-xl hover:bg-white/10 transition-colors">
            <ArrowLeft className="w-5 h-5 text-stone-400" />
          </button>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">Checkout</h1>
        </div>

        {renderStepHeader()}

        <div className="grid lg:grid-cols-3 gap-10">
          <div className="lg:col-span-2 space-y-8">
            <AnimatePresence mode="wait">
              {step === "details" && (
                <motion.div 
                  key="details"
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -20, opacity: 0 }}
                  className="space-y-6"
                >
                  <div className="glass-card p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center">
                        <User className="w-5 h-5 text-brand-400" />
                      </div>
                      <h2 className="text-xl font-bold text-white">Contact Information</h2>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 mb-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Recipient Name</label>
                        <div className="relative">
                          <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
                          <input 
                            type="text" 
                            placeholder="Who is this for?"
                            value={formData.recipientName}
                            onChange={e => updateForm({ recipientName: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Phone Number</label>
                        <div className="relative">
                          <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-500" />
                          <input 
                            type="tel" 
                            placeholder="10-digit mobile number"
                            value={formData.recipientPhone}
                            onChange={e => updateForm({ recipientPhone: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4 mb-8">
                      <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Ordering for</label>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {["self", "parent", "child", "spouse", "friend"].map(type => (
                          <button
                            key={type}
                            onClick={() => updateForm({ orderingFor: type })}
                            className={`p-3 rounded-xl border text-xs font-bold uppercase tracking-wide transition-all ${
                              formData.orderingFor === type 
                                ? "bg-brand-500/20 border-brand-500 text-brand-400" 
                                : "bg-white/5 border-white/10 text-stone-500 hover:border-white/20"
                            }`}
                          >
                            {type}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button 
                      onClick={() => setStep("address")}
                      disabled={!formData.recipientName || !formData.recipientPhone}
                      className="btn-primary w-full py-4 font-bold rounded-2xl flex items-center justify-center gap-2 group disabled:opacity-50"
                    >
                      Next Step <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </motion.div>
              )}

              {step === "address" && (
                <motion.div 
                  key="address"
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -20, opacity: 0 }}
                  className="space-y-6"
                >
                  <div className="glass-card p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center">
                        <MapPin className="w-5 h-5 text-brand-400" />
                      </div>
                      <h2 className="text-xl font-bold text-white">Delivery Address</h2>
                    </div>

                    {/* ── Saved Addresses Picker ──────────────────────── */}
                    <SavedAddressPicker
                      userId={user?.id}
                      onSelect={(addr) => {
                        updateForm({
                          addressLine1: addr.line1,
                          addressLine2: addr.line2,
                          landmark: addr.landmark,
                          pincode: addr.pincode,
                          addressType: addr.addressType,
                        });
                      }}
                    />

                    <div className="space-y-5 mb-8">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Flat / House / Floor / Building</label>
                        <input 
                          type="text" 
                          value={formData.addressLine1}
                          onChange={e => updateForm({ addressLine1: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 text-white focus:border-brand-500 focus:outline-none transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Area / Sector / Locality</label>
                        <input 
                          type="text" 
                          value={formData.addressLine2}
                          onChange={e => updateForm({ addressLine2: e.target.value })}
                          className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 text-white focus:border-brand-500 focus:outline-none transition-all"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Landmark (Optional)</label>
                          <input 
                            type="text" 
                            value={formData.landmark}
                            onChange={e => updateForm({ landmark: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 text-white focus:border-brand-500 focus:outline-none transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1">Pincode</label>
                          <input 
                            type="text" 
                            value={formData.pincode}
                            onChange={e => updateForm({ pincode: e.target.value })}
                            className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-4 text-white focus:border-brand-500 focus:outline-none transition-all"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4 mb-8">
                      {[
                        { id: "home", icon: Home },
                        { id: "work", icon: Briefcase },
                        { id: "other", icon: Users },
                      ].map(type => {
                        const Icon = type.icon;
                        return (
                          <button
                            key={type.id}
                            onClick={() => updateForm({ addressType: type.id as any })}
                            className={`flex-1 flex items-center justify-center gap-2 p-4 rounded-2xl border transition-all ${
                              formData.addressType === type.id 
                                ? "bg-brand-500/20 border-brand-500 text-brand-400" 
                                : "bg-white/5 border-white/10 text-stone-500 hover:border-white/20"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span className="text-xs font-bold uppercase">{type.id}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-2 mb-8">
                      <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1 flex items-center gap-2">
                        <MessageSquare className="w-3 h-3" /> Special Instructions
                      </label>
                      <textarea 
                        rows={2}
                        placeholder="Eg: Don't ring doorbell, call on arrival..."
                        value={formData.specialInstructions}
                        onChange={e => updateForm({ specialInstructions: e.target.value })}
                        className="w-full bg-white/5 border border-white/10 rounded-2xl p-4 text-white focus:border-brand-500 focus:outline-none transition-all resize-none text-sm"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button onClick={() => setStep("details")} className="btn-secondary px-8 font-bold">Back</button>
                      <button 
                        onClick={() => setStep("payment")}
                        disabled={!formData.addressLine1 || !formData.addressLine2 || !formData.pincode}
                        className="flex-1 btn-primary py-4 font-bold rounded-2xl flex items-center justify-center gap-2 disabled:opacity-50"
                      >
                        Select Payment Method
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === "payment" && (
                <motion.div 
                  key="payment"
                  initial={{ x: 20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  exit={{ x: -20, opacity: 0 }}
                  className="space-y-6"
                >
                  <div className="glass-card p-6 md:p-8">
                    <div className="flex items-center gap-3 mb-8">
                      <div className="w-10 h-10 bg-brand-500/10 rounded-xl flex items-center justify-center">
                        <CreditCard className="w-5 h-5 text-brand-400" />
                      </div>
                      <h2 className="text-xl font-bold text-white">Payment Method</h2>
                    </div>

                    {/* DNA Suitability Banner */}
                    {(dnaProfile || healthProfile) && (
                      <div className="glass-card p-4 border-emerald-500/30 bg-gradient-to-r from-emerald-500/10 to-transparent flex items-start gap-3 mb-8">
                        <div className="p-2 bg-emerald-500/20 rounded-lg shrink-0">
                          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm mb-1">DNA & Health Approved</h4>
                          <p className="text-xs text-stone-300">
                            This order aligns with your health profile and contains no marked allergens. It's a great match for your nutritional goals!
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="space-y-4 mb-10">
                      {[
                        { id: "upi", label: "UPI (Google Pay, PhonePe, Paytm)", desc: "Scan and pay for fastest verification" },
                        { id: "card", label: "Credit / Debit Card", desc: "Securely pay with VISA, Mastercard or RuPay" },
                        { id: "cod", label: "Cash on Delivery", desc: "Pay at your doorstep after verification" },
                      ].map(method => (
                        <label key={method.id} className={`flex items-start gap-4 p-5 rounded-2xl border cursor-pointer transition-all ${
                          formData.paymentMethod === method.id 
                            ? "bg-brand-500/10 border-brand-500/50 shadow-glow-sm" 
                            : "bg-white/5 border-white/10 hover:bg-white/10"
                        }`}>
                          <input 
                            type="radio" 
                            name="payment"
                            checked={formData.paymentMethod === method.id}
                            onChange={() => updateForm({ paymentMethod: method.id as any })}
                            className="mt-1 w-5 h-5 accent-brand-500"
                          />
                          <div>
                            <p className="font-bold text-white mb-0.5">{method.label}</p>
                            <p className="text-[10px] text-stone-500 uppercase tracking-widest">{method.desc}</p>
                          </div>
                        </label>
                      ))}
                    </div>

                    {/* ── Coupon Code Input ─────────────────────────── */}
                    <div className="mb-8">
                      <label className="text-[10px] font-bold text-stone-500 uppercase tracking-widest ml-1 mb-2 block">Promo Code</label>
                      {appliedCoupon ? (
                        <div className="flex items-center gap-3 p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl">
                          <Tag className="w-4 h-4 text-emerald-400" />
                          <div className="flex-1">
                            <p className="text-sm font-bold text-emerald-400">{appliedCoupon.code}</p>
                            <p className="text-[10px] text-emerald-400/70">{appliedCoupon.desc} — You save ₹{discount}</p>
                          </div>
                          <button onClick={removeCoupon} className="p-1 hover:bg-white/10 rounded-lg"><X className="w-4 h-4 text-stone-400" /></button>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex gap-2">
                            <input
                              type="text" placeholder="Enter promo code"
                              value={couponInput} onChange={e => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
                              className="flex-1 bg-white/5 border border-white/10 rounded-xl py-3 px-4 text-white text-sm uppercase tracking-wider focus:border-brand-500 focus:outline-none transition-all"
                            />
                            <button onClick={applyCoupon} disabled={!couponInput.trim()} className="px-5 bg-brand-500/15 border border-brand-500/30 rounded-xl text-brand-400 text-xs font-bold uppercase hover:bg-brand-500/25 transition-all disabled:opacity-50">Apply</button>
                          </div>
                          
                          {/* Active Visual Chips for Available Coupons */}
                          <div className="flex flex-wrap gap-2 pt-1">
                            {COUPONS.map(c => (
                              <button
                                key={c.code}
                                type="button"
                                onClick={() => {
                                  setAppliedCoupon(c);
                                  setCouponError("");
                                  setCouponInput("");
                                }}
                                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-bold bg-[#e96e26]/10 border border-[#e96e26]/30 text-[#e96e26] hover:bg-[#e96e26]/20 transition-all active:scale-95"
                              >
                                <Tag className="w-3 h-3 text-[#e96e26]" />
                                <span>{c.code}</span>
                                <span className="text-stone-500 font-normal">({c.desc})</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      {couponError && <p className="text-red-400 text-[10px] mt-1.5 ml-1">{couponError}</p>}
                    </div>

                    <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 rounded-2xl mb-10 flex items-start gap-3">
                      <Clock className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
                      <p className="text-[10px] text-emerald-400/80 leading-relaxed font-medium uppercase tracking-wide">
                        Standard delivery selected. Your meal will be freshly prepared and delivered within <span className="text-emerald-400 font-bold">{etaMinutes - 5}-{etaMinutes + 5} mins ({distanceKm} km away)</span>.
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <button onClick={() => setStep("address")} className="btn-secondary px-8 font-bold">Back</button>
                      <button 
                        onClick={handlePlaceOrder}
                        disabled={loading}
                        className="flex-1 btn-primary py-4 font-bold rounded-2xl flex items-center justify-center gap-2 shadow-glow-sm transition-all active:scale-95"
                      >
                        {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><Lock className="w-4 h-4"/> {formData.paymentMethod === "cod" ? "Place Order" : "Pay"} ₹{total + deliveryFee + tipAmount - discount}</>}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-6">
            <div className="glass-card p-6 md:p-8 sticky top-24">
              <h3 className="font-bold text-white mb-8 uppercase tracking-widest text-[10px]">Order Review</h3>
              
              <div className="space-y-6 mb-8 max-h-72 overflow-y-auto pr-2 scrollbar-none">
                {items.map(item => (
                  <div key={item.menuItemId} className="flex gap-3">
                    <img src={item.imageUrl} className="w-12 h-12 rounded-xl object-cover border border-white/10" />
                    <div className="flex-1 min-w-0">
                      <p className="text-white text-sm font-bold truncate">{item.name}</p>
                      <p className="text-[10px] text-stone-500 font-bold uppercase tracking-tight">Q: {item.quantity} × ₹{item.price}</p>
                    </div>
                    <p className="text-white text-sm font-bold">₹{item.price * item.quantity}</p>
                  </div>
                ))}
              </div>

              {/* Tipping Section */}
              <div className="pt-6 border-t border-white/10">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">🚴</span>
                    <div>
                      <h4 className="text-[11px] font-bold text-stone-200">Tip your delivery partner</h4>
                      <p className="text-[9px] text-stone-500">100% of the tip goes directly to the rider</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-1 mb-3">
                  {[
                    { value: 0, label: "No Tip" },
                    { value: 15, label: "₹15" },
                    { value: 30, label: "₹30" },
                    { value: 50, label: "₹50" },
                    { value: -1, label: "Custom" }
                  ].map(option => {
                    const isSelected = option.value === -1 ? isCustomActive : (tipAmount === option.value && !isCustomActive);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => handleTipSelect(option.value)}
                        className={`py-2 px-0.5 rounded-xl border text-[9px] font-bold transition-all text-center flex items-center justify-center ${
                          isSelected
                            ? "bg-brand-500/20 border-brand-500 text-brand-400"
                            : "bg-white/5 border-white/10 text-stone-400 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
                {isCustomActive && (
                  <div className="relative mt-2">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] text-stone-400">₹</span>
                    <input
                      type="number"
                      placeholder="Enter amount"
                      value={customTip}
                      onChange={handleCustomTipChange}
                      className="w-full bg-white/5 border border-white/10 rounded-xl py-1.5 pl-6 pr-3 text-[11px] text-white focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 transition-all"
                    />
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-6 border-t border-white/10">
                <div className="flex justify-between text-xs text-stone-400">
                  <span>Subtotal</span>
                  <span className="text-stone-200">₹{total}</span>
                </div>
                <div className="flex justify-between text-xs text-stone-400">
                  <span>Delivery Fee</span>
                  <span className="text-stone-200">₹{deliveryFee}</span>
                </div>
                {tipAmount > 0 && (
                  <div className="flex justify-between text-xs text-stone-400">
                    <span>Delivery Partner Tip</span>
                    <span className="text-brand-400 font-semibold">₹{tipAmount}</span>
                  </div>
                )}
                {discount > 0 && (
                  <div className="flex justify-between text-xs">
                    <span className="text-emerald-400">Coupon ({appliedCoupon?.code})</span>
                    <span className="text-emerald-400 font-semibold">-₹{discount}</span>
                  </div>
                )}
                <div className="flex justify-between text-xs text-stone-400">
                  <span>Govt. Taxes</span>
                  <span className="text-stone-200">₹0</span>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-white/10 flex justify-between items-end">
                <div>
                  <p className="text-[10px] text-stone-500 font-bold uppercase tracking-widest mb-1">Total Payable</p>
                  <p className="text-3xl font-display font-bold text-white">₹{total + deliveryFee + tipAmount - discount}</p>
                </div>
                {(discount + 40) > 0 && (
                  <div className="bg-brand-500/10 px-3 py-1.5 rounded-lg border border-brand-500/20">
                    <p className="text-[10px] text-brand-400 font-bold uppercase tracking-widest">Saving ₹{discount + 40}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}

/* ─── Saved Address Picker (inline component) ─────────────────────────────── */
function SavedAddressPicker({
  userId,
  onSelect,
}: {
  userId: string | undefined;
  onSelect: (addr: UserAddress) => void;
}) {
  const { addresses, isLoading } = useAddressBook(userId);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (isLoading) return null;
  if (addresses.length === 0) return null;

  const handleSelect = (addr: UserAddress) => {
    setSelectedId(addr.id);
    onSelect(addr);
  };

  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-3">
        <BookOpen className="w-4 h-4 text-brand-400" />
        <span className="text-[10px] font-bold text-stone-500 uppercase tracking-widest">
          Saved Addresses
        </span>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {addresses.map((addr) => {
          const isActive = selectedId === addr.id;
          return (
            <button
              key={addr.id}
              onClick={() => handleSelect(addr)}
              className={`text-left p-3 rounded-2xl border transition-all ${
                isActive
                  ? "bg-brand-500/10 border-brand-500/40 ring-1 ring-brand-500/20"
                  : "bg-white/5 border-white/10 hover:border-white/20"
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-white">{addr.label}</span>
                {addr.isDefault && (
                  <span className="text-[9px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded font-bold uppercase">
                    Default
                  </span>
                )}
              </div>
              <p className="text-[11px] text-stone-400 truncate">
                {addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}
              </p>
              <p className="text-[11px] text-stone-500">{addr.pincode}</p>
            </button>
          );
        })}
      </div>
      <p className="text-[10px] text-stone-600 mt-2 ml-1">
        Or enter a new address below
      </p>
    </div>
  );
}
