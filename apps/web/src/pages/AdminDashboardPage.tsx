import React, { useState, useEffect } from "react";
import { Users, AlertTriangle, ShieldCheck, TrendingUp, Search, Loader2 } from "lucide-react";
import { PageWrapper } from "../components/layout/PageWrapper";
import { useAuth } from "../context/AuthContext";
import { KitchenReviewPanel } from "../components/admin/KitchenReviewPanel";
import { supabase } from "../lib/supabase";

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"overview" | "kitchens" | "disputes">("overview");

  const [metrics, setMetrics] = useState({ users: 0, kitchens: 0, orders: 0, avgTrust: 88.4 });
  const [kitchens, setKitchens] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    
    const loadData = async () => {
      setLoading(true);
      // Metrics
      const { count: usersCount } = await supabase.from("users").select("*", { count: "exact", head: true });
      const { count: kitchensCount } = await supabase.from("home_kitchens").select("*", { count: "exact", head: true }).eq("approval_status", "approved");
      const { count: ordersCount } = await supabase.from("orders").select("*", { count: "exact", head: true });
      
      setMetrics({
        users: usersCount || 0,
        kitchens: kitchensCount || 0,
        orders: ordersCount || 0,
        avgTrust: 88.4 // Simple mock for trust score as requested
      });

      // Kitchens
      const { data: kitchensData } = await supabase
        .from("home_kitchens")
        .select(`id, kitchen_name, fssai_license, approval_status, kitchen_trust_scores(score)`)
        .order("created_at", { ascending: false });
        
      setKitchens(kitchensData || []);
      setLoading(false);
    };

    void loadData();
  }, [user]);

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    await supabase.from("home_kitchens").update({ approval_status: newStatus }).eq("id", id);
    setKitchens(prev => prev.map(k => k.id === id ? { ...k, approval_status: newStatus } : k));
  };

  if (!user || user.role !== "admin") return null;

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-500 animate-spin" />
      </div>
    );
  }

  return (
    <PageWrapper fullWidth>
      <div className="flex flex-col md:flex-row gap-6 h-full">
        {/* Nav Sidebar */}
        <div className="w-full md:w-64 space-y-2">
          <div className="mb-6 px-2">
            <h2 className="font-display font-bold text-white text-xl">Admin Control</h2>
            <p className="text-stone-400 text-xs">System Governance Hub</p>
          </div>
          
          <button 
            onClick={() => setActiveTab("overview")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl font-medium transition-colors ${activeTab === "overview" ? "bg-brand-500/10 text-brand-400" : "text-stone-400 hover:bg-white/5 hover:text-stone-200"}`}
          >
            <TrendingUp className="w-5 h-5" /> Overview
          </button>
          <button 
            onClick={() => setActiveTab("kitchens")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl font-medium transition-colors ${activeTab === "kitchens" ? "bg-brand-500/10 text-brand-400" : "text-stone-400 hover:bg-white/5 hover:text-stone-200"}`}
          >
            <ShieldCheck className="w-5 h-5" /> Kitchen Verification
          </button>
          <button 
            onClick={() => setActiveTab("disputes")}
            className={`w-full flex items-center gap-3 p-3 rounded-xl font-medium transition-colors ${activeTab === "disputes" ? "bg-brand-500/10 text-brand-400" : "text-stone-400 hover:bg-white/5 hover:text-stone-200"}`}
          >
            <AlertTriangle className="w-5 h-5" /> Dispute Handling
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-6">
          {activeTab === "overview" && (
            <div className="animate-fade-up">
              <h3 className="font-display text-2xl font-bold text-white mb-6">System Health</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <StatCard label="Active Users" value={metrics.users.toString()} trend="+4%" />
                <StatCard label="Verified Kitchens" value={metrics.kitchens.toString()} trend="+12" />
                <StatCard label="Total Orders" value={metrics.orders.toString()} trend="+18%" />
                <StatCard label="Avg Trust Score" value={metrics.avgTrust.toString()} trend="+0.2" />
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="glass-card p-6">
                  <h4 className="font-semibold text-white mb-4">Meal DNA Trends (This Week)</h4>
                  <div className="space-y-4">
                    <TrendBar label="High Protein Demand" pct={78} />
                    <TrendBar label="Low Sodium Preference" pct={45} />
                    <TrendBar label="Vegan Shift" pct={22} />
                  </div>
                </div>
                
                <div className="glass-card p-6 border-red-500/20">
                  <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-400" />
                    System Alerts
                  </h4>
                  <ul className="space-y-3">
                    <li className="text-sm text-stone-300 bg-red-500/10 p-3 rounded-lg border border-red-500/20">
                      3 Kitchens dropped below 70 Trust Score (Verification pending)
                    </li>
                    <li className="text-sm text-stone-300 bg-amber-500/10 p-3 rounded-lg border border-amber-500/20">
                      QR Scan failure rate spike (4.2%) in Sector 15 deliveries
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {activeTab === "kitchens" && (
            <div className="animate-fade-up">
              <div className="flex items-center justify-between mb-6">
                <h3 className="font-display text-2xl font-bold text-white">Kitchen Management</h3>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-stone-500" />
                  <input placeholder="Search kitchens / FSSAI..." className="input-field py-2 pl-9 pr-4 text-sm w-64" />
                </div>
              </div>

              <div className="glass-card overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-white/5 border-b border-white/10 text-stone-400">
                    <tr>
                      <th className="p-4 font-medium">Kitchen Name</th>
                      <th className="p-4 font-medium">FSSAI License</th>
                      <th className="p-4 font-medium">Trust Tier</th>
                      <th className="p-4 font-medium">Status</th>
                      <th className="p-4 font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {kitchens.map(k => {
                      const trustScore = k.kitchen_trust_scores?.[0]?.score || 85;
                      const trustTier = trustScore >= 92 ? 'elite' : trustScore >= 80 ? 'trusted' : 'verified';
                      
                      return (
                      <tr key={k.id} className="hover:bg-white/5 transition-colors">
                        <td className="p-4 font-medium text-stone-200">{k.kitchen_name}</td>
                        <td className="p-4 text-stone-400 font-mono text-xs">{k.fssai_license || "N/A"}</td>
                        <td className="p-4">
                          <span className={`text-[10px] font-bold px-2 py-1 uppercase rounded ${
                            trustTier === 'elite' ? 'bg-brand-500/20 text-brand-400' :
                            trustTier === 'trusted' ? 'bg-blue-500/20 text-blue-400' :
                            'bg-emerald-500/20 text-emerald-400'
                          }`}>
                            {trustTier}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`flex items-center gap-1.5 text-xs font-bold uppercase ${
                            k.approval_status === 'approved' ? 'text-emerald-400' : 
                            k.approval_status === 'rejected' ? 'text-red-400' : 'text-amber-400'
                          }`}>
                            <span className={`w-2 h-2 rounded-full ${
                              k.approval_status === 'approved' ? 'bg-emerald-400' : 
                              k.approval_status === 'rejected' ? 'bg-red-400' : 'bg-amber-400'
                            }`} /> 
                            {k.approval_status}
                          </span>
                        </td>
                        <td className="p-4 flex gap-2">
                          {k.approval_status !== 'approved' && (
                            <button onClick={() => handleUpdateStatus(k.id, 'approved')} className="text-emerald-400 hover:text-emerald-300 font-medium text-xs bg-emerald-500/10 px-2 py-1 rounded">Approve</button>
                          )}
                          {k.approval_status !== 'rejected' && (
                            <button onClick={() => handleUpdateStatus(k.id, 'rejected')} className="text-red-400 hover:text-red-300 font-medium text-xs bg-red-500/10 px-2 py-1 rounded">Reject</button>
                          )}
                        </td>
                      </tr>
                    )})}
                    {kitchens.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-stone-500">No kitchens found</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
              <div className="mt-5">
                <KitchenReviewPanel />
              </div>
            </div>
          )}

          {activeTab === "disputes" && (
            <div className="text-center py-20 text-stone-500 animate-fade-up">
              No active disputes requiring admin intervention.
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}

function StatCard({ label, value, trend }: { label: string; value: string; trend: string }) {
  const isPositive = trend.startsWith("+");
  return (
    <div className="glass-card p-4">
      <p className="text-xs text-stone-400 mb-1">{label}</p>
      <p className="font-display font-bold text-2xl text-white mb-2">{value}</p>
      <p className={`text-xs font-semibold ${isPositive ? "text-emerald-400" : "text-red-400"}`}>
        {trend} vs last month
      </p>
    </div>
  );
}

function TrendBar({ label, pct }: { label: string; pct: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
        <span className="text-stone-300">{label}</span>
        <span className="font-semibold text-white">{pct}%</span>
      </div>
      <div className="dna-bar">
        <div className="dna-bar-fill bg-brand-gradient" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
