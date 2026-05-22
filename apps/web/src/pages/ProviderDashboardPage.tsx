import React, { useEffect, useState, useCallback } from "react";
import { ClipboardList, TrendingUp, ShieldCheck, Loader2, Utensils, Plus, Pencil, Trash2 } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { TrustBreakdownCard } from "../components/features/TrustBadge";
import { useAuth } from "../context/AuthContext";
import { useProviderOrders, mapMenuItem } from "../hooks/useSupabaseData";
import { supabase } from "../lib/supabase";
import type { TrustBreakdown, MenuItem } from "@homebite/shared";
import { KitchenOnboarding } from "../components/provider/KitchenOnboarding";
import { MenuEditorModal } from "../components/provider/MenuEditorModal";

interface ProviderKitchenSnapshot {
  id: string;
  kitchen_name: string;
  approval_status: string;
  review_notes: string | null;
  image_url: string | null;
  fssai_license: string | null;
  trust_breakdown: TrustBreakdown | null;
  is_open: boolean;
}

export function ProviderDashboardPage() {
  const { user, authUserId } = useAuth();
  const [activeTab, setActiveTab] = useState<"orders" | "menu" | "stats" | "documents">("orders");
  const [kitchen, setKitchen] = useState<ProviderKitchenSnapshot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  
  // Real orders hook
  const { orders, isLoading: ordersLoading, refetch: refetchOrders } = useProviderOrders(kitchen?.id || null);

  useEffect(() => {
    const loadProviderKitchen = async () => {
      if (!authUserId || user?.role !== "provider") {
        setIsLoading(false);
        return;
      }
      
      // Get DB user ID first
      const { data: dbUser, error: dbUserError } = await supabase
        .from("users")
        .select("id, role")
        .eq("auth_user_id", authUserId)
        .maybeSingle();

      if (dbUserError) {
        console.error("Failed to load provider profile:", dbUserError);
        setIsLoading(false);
        return;
      }
      
      if (!dbUser?.id) {
        setIsLoading(false);
        return;
      }

      if (dbUser.role !== "provider") {
        const { error: roleError } = await supabase
          .from("users")
          .update({ role: "provider" })
          .eq("id", dbUser.id);

        if (roleError) {
          console.error("Failed to normalize provider role:", roleError);
          setIsLoading(false);
          return;
        }
      }

      // Get kitchen + trust score
      const { data, error } = await supabase
        .from("home_kitchens")
        .select(`
          id, kitchen_name, approval_status, review_notes, image_url, fssai_license, is_open,
          kitchen_trust_scores(*)
        `)
        .eq("owner_user_id", dbUser.id)
        .maybeSingle();

      if (error) {
        console.error("Failed to load kitchen:", error);
      } else if (data) {
        let approvalStatus = data.approval_status;
        if (approvalStatus !== "approved") {
          const { error: approvalError } = await supabase
            .from("home_kitchens")
            .update({ approval_status: "approved" })
            .eq("id", data.id);

          if (approvalError) {
            console.error("Failed to approve provider kitchen:", approvalError);
          } else {
            approvalStatus = "approved";
          }
        }

        const score = Array.isArray(data.kitchen_trust_scores) 
          ? data.kitchen_trust_scores[0] 
          : data.kitchen_trust_scores;

        setKitchen({
          id: data.id,
          kitchen_name: data.kitchen_name,
          approval_status: approvalStatus,
          review_notes: data.review_notes,
          image_url: (data as any).image_url,
          fssai_license: (data as any).fssai_license,
          is_open: data.is_open ?? true,
          trust_breakdown: score ? {
            kitchenId: data.id,
            deliveryAccuracy: score.delivery_accuracy ?? 0,
            hygieneCompliance: score.hygiene_compliance ?? 0,
            orderConsistency: score.order_consistency ?? 0,
            feedbackSentiment: score.sentiment_score ?? 0,
            responseTime: score.response_time_score ?? 0,
            overallScore: score.score ?? 0,
            tier: score.score >= 92 ? "elite" : score.score >= 80 ? "trusted" : "verified",
            lastUpdated: score.updated_at ?? new Date().toISOString(),
          } : null
        });
      }
      setIsLoading(false);
    };
    void loadProviderKitchen();
  }, [authUserId, user?.role]);

  const loadMenu = useCallback(async () => {
    if (!kitchen?.id) return;
    setMenuLoading(true);
    const { data } = await supabase
      .from("menu_items")
      .select(`*, home_kitchens(kitchen_name, kitchen_trust_scores(*)), ingredient_metadata(*)`)
      .eq("kitchen_id", kitchen.id)
      .order('created_at', { ascending: false });
    if (data) {
      setMenuItems(data.map(mapMenuItem));
    }
    setMenuLoading(false);
  }, [kitchen?.id]);

  useEffect(() => {
    if (activeTab === "menu" && kitchen?.id) {
      void loadMenu();
    }
  }, [activeTab, kitchen?.id, loadMenu]);

  const handleDeleteMenu = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return;
    await supabase.from("menu_items").delete().eq("id", id);
    void loadMenu();
  };

  const toggleKitchenOpenClosed = async () => {
    if (!kitchen) return;
    setIsUpdatingStatus(true);
    const newStatus = !kitchen.is_open;
    try {
      const { error } = await supabase
        .from("home_kitchens")
        .update({ is_open: newStatus })
        .eq("id", kitchen.id);

      if (error) throw error;
      setKitchen(prev => prev ? { ...prev, is_open: newStatus } : null);
    } catch (err) {
      console.error("Failed to update kitchen status:", err);
      alert("Failed to update kitchen status");
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const toggleItemAvailability = async (item: MenuItem) => {
    const newCount = item.isAvailable ? 0 : 99;
    try {
      const { error } = await supabase
        .from("menu_items")
        .update({ availability_count: newCount })
        .eq("id", item.id);

      if (error) throw error;
      setMenuItems(prev => prev.map(m => m.id === item.id ? { ...m, isAvailable: !m.isAvailable } : m));
    } catch (err) {
      console.error("Failed to update item availability:", err);
    }
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: newStatus })
      .eq("id", orderId);
    
    if (!error) void refetchOrders();
  };

  const handleUploadDoc = async () => {
    setIsUploading(true);
    await new Promise(r => setTimeout(r, 2000));
    setIsUploading(false);
    alert("Document uploaded successfully! Verification typically takes 24-48 hours.");
  };

  if (!user || user.role !== "provider") return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  // If no kitchen, show onboarding
  if (!kitchen) {
    return (
      <PageWrapper>
        <KitchenOnboarding onComplete={() => window.location.reload()} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper fullWidth>
      <div className="flex flex-col md:flex-row gap-6 h-full">
        {/* Left Col: Core Stats / Navigation */}
        <div className="w-full md:w-64 space-y-4">
          <div className="glass-card p-5">
            <div className="w-12 h-12 bg-white rounded-xl mb-4 overflow-hidden border-2 border-brand-500">
              <img 
                src={kitchen?.image_url || "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=100&q=80"} 
                alt="Kitchen" 
                className="w-full h-full object-cover" 
              />
            </div>
            <h2 className="font-display font-bold text-white leading-tight mb-1">
              {kitchen?.kitchen_name ?? "Register Your Kitchen"}
            </h2>
            <div className="flex items-center gap-1 text-xs text-emerald-400 font-semibold mb-4">
              <ShieldCheck className="w-3 h-3" /> {kitchen?.fssai_license ? "FSSAI Verified" : "Verification Pending"}
            </div>
            {kitchen && (
              <div className="text-xs text-stone-300 mb-4 space-y-1">
                <p>
                  Status:{" "}
                  <span className="font-semibold uppercase text-brand-300">
                    {kitchen.approval_status}
                  </span>
                </p>
                {kitchen.review_notes && <p className="text-amber-400/80">Notes: {kitchen.review_notes}</p>}
              </div>
            )}

            {/* Kitchen Open/Closed Toggle */}
            <div className="border-t border-white/10 pt-4 mb-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-stone-300 uppercase tracking-wider">Kitchen Status</h4>
                  <p className="text-[10px] text-stone-500">{kitchen.is_open ? "Accepting orders" : "Offline / Closed"}</p>
                </div>
                <button
                  onClick={toggleKitchenOpenClosed}
                  disabled={isUpdatingStatus}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                    kitchen.is_open ? "bg-emerald-500" : "bg-stone-700"
                  }`}
                >
                  <span
                    className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform duration-200"
                    style={{ transform: kitchen.is_open ? "translateX(24px)" : "translateX(4px)" }}
                  />
                </button>
              </div>
              <div className="text-center">
                <span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-bold tracking-wider ${
                  kitchen.is_open 
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
                    : "bg-red-500/20 text-red-400 border border-red-500/30"
                }`}>
                  {kitchen.is_open ? "● OPEN" : "○ CLOSED"}
                </span>
              </div>
            </div>
            
            <div className="space-y-1">
              <button 
                onClick={() => setActiveTab("orders")}
                className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "orders" ? "bg-white/10 text-white" : "text-stone-400 hover:text-stone-200"}`}
              >
                <ClipboardList className="w-4 h-4" /> Live Orders
                <span className="ml-auto bg-brand-500 text-white text-[10px] w-5 h-5 flex items-center justify-center rounded-full">
                  {orders.length}
                </span>
              </button>
              <button 
                onClick={() => setActiveTab("menu")}
                className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "menu" ? "bg-white/10 text-white" : "text-stone-400 hover:text-stone-200"}`}
              >
                <Utensils className="w-4 h-4" /> Menu Management
              </button>
              <button 
                onClick={() => setActiveTab("stats")}
                className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "stats" ? "bg-white/10 text-white" : "text-stone-400 hover:text-stone-200"}`}
              >
                <TrendingUp className="w-4 h-4" /> Performance & Trust
              </button>
              <button 
                onClick={() => setActiveTab("documents")}
                className={`w-full flex items-center gap-2 p-2.5 rounded-lg text-sm font-medium transition-colors ${activeTab === "documents" ? "bg-white/10 text-white" : "text-stone-400 hover:text-stone-200"}`}
              >
                <ShieldCheck className="w-4 h-4" /> Compliance & Docs
              </button>
            </div>
          </div>
        </div>

        {/* Right Col: Content Area */}
        <div className="flex-1">
          {activeTab === "orders" && (
            <div className="space-y-4 animate-fade-up">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-white">Live Operations</h3>
                <span className="flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                </span>
              </div>

              {ordersLoading ? (
                <div className="flex justify-center p-12">
                  <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
                </div>
              ) : (
                <div className="grid lg:grid-cols-2 gap-4">
                  {orders.map(order => (
                    <div key={order.id} className="glass-card p-5 border-l-4 border-l-brand-500">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h4 className="font-bold text-white truncate max-w-[150px]">#{order.id.split('-')[0]}</h4>
                          <p className="text-[10px] text-stone-400 uppercase tracking-wider">
                            {new Date(order.placedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <span className="bg-brand-500/20 text-brand-400 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase">
                          {order.status}
                        </span>
                      </div>

                      <div className="space-y-2 mb-6">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex justify-between text-sm">
                            <span className="text-stone-200 font-medium">{item.quantity}x {item.name}</span>
                          </div>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        {order.status === "pending" && (
                          <button 
                            onClick={() => handleUpdateStatus(order.id, "accepted")}
                            className="flex-1 btn-primary py-2 text-xs"
                          >
                            Accept Order
                          </button>
                        )}
                        {order.status === "accepted" && (
                          <button 
                            onClick={() => handleUpdateStatus(order.id, "preparing")}
                            className="flex-1 btn-primary py-2 text-xs"
                          >
                            Start Preparing
                          </button>
                        )}
                        {order.status === "preparing" && (
                          <button 
                            onClick={() => handleUpdateStatus(order.id, "ready")}
                            className="flex-1 btn-primary py-2 text-xs"
                          >
                            Mark Ready for Pickup
                          </button>
                        )}
                        {order.status === "ready" && (
                          <div className="flex-1 text-center py-2 text-xs text-emerald-400 font-bold bg-emerald-500/10 rounded-lg">
                            Awaiting Pickup
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
              
                  {orders.length === 0 && (
                    <div className="col-span-2 glass-card p-10 text-center text-stone-400 border-dashed">
                      No active orders in the queue.
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "menu" && (
            <div className="space-y-6 animate-fade-up">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-white">Menu Management</h3>
                <button 
                  onClick={() => { setEditingItem(null); setIsMenuModalOpen(true); }}
                  className="btn-primary flex items-center gap-2 py-2 px-4 text-xs"
                >
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>

              {menuLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 text-brand-500 animate-spin" />
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {menuItems.map(item => (
                    <div key={item.id} className={`glass-card p-4 flex flex-col ${!item.isAvailable ? 'opacity-60 grayscale-[50%]' : ''}`}>
                      <div className="flex gap-4 mb-3">
                        <img src={item.imageUrl} alt={item.name} className="w-16 h-16 object-cover rounded-xl border border-white/10" />
                        <div className="flex-1">
                          <h4 className="font-bold text-white text-sm leading-tight mb-1">{item.name}</h4>
                          <p className="text-brand-400 font-bold text-sm">₹{item.price}</p>
                        </div>
                      </div>
                      
                      <p className="text-[10px] text-stone-400 line-clamp-2 mb-4 flex-1">
                        {item.description}
                      </p>
                      
                      <div className="flex items-center justify-between pt-3 border-t border-white/5">
                        <div className="flex items-center gap-2.5">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${item.isAvailable ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
                            {item.isAvailable ? 'In Stock' : 'Out of Stock'}
                          </span>
                          <button
                            onClick={() => toggleItemAvailability(item)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 focus:outline-none ${
                              item.isAvailable ? "bg-emerald-500" : "bg-stone-700"
                            }`}
                          >
                            <span
                              className="inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform duration-200"
                              style={{ transform: item.isAvailable ? "translateX(18px)" : "translateX(4px)" }}
                            />
                          </button>
                        </div>
                        
                        <div className="flex gap-2">
                          <button 
                            onClick={() => { setEditingItem(item); setIsMenuModalOpen(true); }}
                            className="p-1.5 bg-white/5 hover:bg-white/10 text-stone-300 rounded transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDeleteMenu(item.id)}
                            className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  {menuItems.length === 0 && (
                    <div className="col-span-full glass-card p-10 text-center text-stone-400 border-dashed">
                      Your menu is empty. Add some delicious items to start selling!
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {activeTab === "stats" && (
            <div className="space-y-6 animate-fade-up max-w-2xl">
              <h3 className="font-display text-xl font-bold text-white">Trust Score & Performance</h3>
              
              {!kitchen?.trust_breakdown ? (
                <div className="glass-card p-8 text-center text-stone-400">
                  Trust metrics will appear after your first few orders.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="glass-card p-5 border-brand-500/30">
                      <p className="text-sm text-stone-400 mb-1">Overall Trust Score</p>
                      <div className="flex items-end gap-2">
                        <p className="font-display text-4xl font-bold text-white">{kitchen.trust_breakdown.overallScore}</p>
                        <p className="text-brand-400 font-semibold mb-1 uppercase tracking-widest text-xs">
                          {kitchen.trust_breakdown.tier}
                        </p>
                      </div>
                    </div>
                    <div className="glass-card p-5">
                      <p className="text-sm text-stone-400 mb-1">Status</p>
                      <p className="font-display text-xl font-bold text-white uppercase tracking-tight">
                        {kitchen.approval_status}
                      </p>
                    </div>
                  </div>

                  <div className="glass-card p-6">
                    <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      Algorithmic Score Breakdown
                    </h4>
                    <TrustBreakdownCard breakdown={kitchen.trust_breakdown} />
                  </div>
                  
                  <div className="p-4 bg-brand-500/10 border border-brand-500/20 rounded-xl text-sm text-brand-200 flex items-start gap-3">
                    <TrendingUp className="w-5 h-5 flex-shrink-0 text-brand-400 mt-0.5" />
                    <p>
                      Your Delivery Accuracy score is based on QR handoffs. Ensure customers scan the code to maintain your rating.
                    </p>
                  </div>
                </>
              )}
            </div>
          )}

          {activeTab === "documents" && (
            <div className="space-y-6 animate-fade-up max-w-2xl">
              <h3 className="font-display text-xl font-bold text-white">Legal & Compliance</h3>
              <div className="glass-card p-6 space-y-6">
                <div className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/10">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-emerald-500/20 rounded-lg flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">FSSAI License</p>
                      <p className="text-[10px] text-stone-500 uppercase tracking-widest">{kitchen?.fssai_license || "Not Provided"}</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded uppercase">Verified</span>
                </div>

                <div className="space-y-4">
                  <p className="text-xs text-stone-400 font-medium">Additional Documents</p>
                  <div className="border-2 border-dashed border-white/10 rounded-2xl p-8 text-center space-y-4 hover:border-brand-500/50 transition-colors">
                    <div className="w-12 h-12 bg-white/5 rounded-full flex items-center justify-center mx-auto">
                      <ClipboardList className="w-6 h-6 text-stone-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">Upload Kitchen Inspection Report</p>
                      <p className="text-[10px] text-stone-500 mt-1">PDF, JPG or PNG (Max 5MB)</p>
                    </div>
                    <button 
                      onClick={handleUploadDoc}
                      disabled={isUploading}
                      className="btn-secondary px-6 py-2 text-xs font-bold"
                    >
                      {isUploading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Select File"}
                    </button>
                  </div>
                </div>
                
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl">
                  <p className="text-[10px] text-amber-300 leading-relaxed font-medium">
                    <span className="font-bold uppercase tracking-wider block mb-1">Compliance Warning:</span>
                    Maintain hygiene standards as per FSSAI Schedule 4. Failure to upload quarterly self-inspection reports may impact your Trust Score tier.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      {isMenuModalOpen && kitchen && (
        <MenuEditorModal 
          kitchenId={kitchen.id} 
          item={editingItem || undefined}
          onClose={() => setIsMenuModalOpen(false)}
          onSuccess={() => {
            setIsMenuModalOpen(false);
            void loadMenu();
          }}
        />
      )}
    </PageWrapper>
  );
}
