import React, { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

interface PendingKitchen {
  id: string;
  kitchen_name: string;
  city: string;
  approval_status: string;
  review_notes: string | null;
  users: { full_name: string } | null;
}

export function KitchenReviewPanel() {
  const [kitchens, setKitchens] = useState<PendingKitchen[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notesByKitchen, setNotesByKitchen] = useState<Record<string, string>>({});

  const loadPending = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: fetchError } = await supabase
        .from("home_kitchens")
        .select("id, kitchen_name, city, approval_status, review_notes, users:owner_user_id(full_name)")
        .eq("approval_status", "pending")
        .order("created_at", { ascending: true });
      if (fetchError) throw fetchError;
      setKitchens((data as PendingKitchen[] | null) ?? []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Failed to load pending kitchens.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPending();
  }, []);

  const reviewKitchen = async (kitchenId: string, status: "approved" | "rejected") => {
    const note = notesByKitchen[kitchenId] ?? "";
    const { error: updateError } = await supabase
      .from("home_kitchens")
      .update({
        approval_status: status,
        review_notes: note,
        reviewed_at: new Date().toISOString()
      })
      .eq("id", kitchenId);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    await loadPending();
  };

  return (
    <div className="space-y-4">
      <div className="glass-card p-4">
        <h4 className="text-white font-semibold mb-1">Pending Kitchen Approvals</h4>
        <p className="text-xs text-stone-400">Approve/reject submissions with review notes.</p>
      </div>
      {loading && <p className="text-stone-400 text-sm">Loading pending kitchens...</p>}
      {error && <p className="text-red-400 text-sm">{error}</p>}
      {!loading && kitchens.length === 0 && <p className="text-stone-400 text-sm">No pending submissions.</p>}

      {kitchens.map((kitchen) => (
        <div key={kitchen.id} className="glass-card p-4 space-y-3">
          <div>
            <p className="text-white font-semibold">{kitchen.kitchen_name}</p>
            <p className="text-xs text-stone-400">
              Owner: {kitchen.users?.full_name ?? "Unknown"} | {kitchen.city}
            </p>
          </div>
          <textarea
            className="input-field w-full min-h-20"
            placeholder="Review notes"
            value={notesByKitchen[kitchen.id] ?? kitchen.review_notes ?? ""}
            onChange={(event) =>
              setNotesByKitchen((prev) => ({ ...prev, [kitchen.id]: event.target.value }))
            }
          />
          <div className="flex gap-2">
            <button className="btn-primary py-2 px-3 text-sm" onClick={() => reviewKitchen(kitchen.id, "approved")}>
              Approve
            </button>
            <button className="btn-secondary py-2 px-3 text-sm" onClick={() => reviewKitchen(kitchen.id, "rejected")}>
              Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
