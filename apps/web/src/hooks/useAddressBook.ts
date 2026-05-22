import { useState, useEffect, useCallback } from "react";
import { supabase } from "../lib/supabase";

export interface UserAddress {
  id: string;
  userId: string;
  label: string;
  line1: string;
  line2: string;
  landmark: string;
  pincode: string;
  addressType: "home" | "work" | "other";
  isDefault: boolean;
  createdAt: string;
}

export interface NewAddressPayload {
  label: string;
  line1: string;
  line2: string;
  landmark: string;
  pincode: string;
  addressType: "home" | "work" | "other";
  isDefault?: boolean;
}

// The user_addresses table is not yet in the auto-generated Supabase types
// (it requires running `supabase gen types` after migration). We cast to `any`
// for the .from() calls targeting this table.
const db = supabase as any;

export function useAddressBook(userId: string | undefined) {
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAddresses = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    const { data, error: fetchErr } = await db
      .from("user_addresses")
      .select("*")
      .eq("user_id", userId)
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true });

    if (fetchErr) {
      setError(fetchErr.message);
    } else if (data) {
      setAddresses(
        (data as any[]).map((r: any) => ({
          id: r.id,
          userId: r.user_id,
          label: r.label,
          line1: r.line1,
          line2: r.line2,
          landmark: r.landmark,
          pincode: r.pincode,
          addressType: r.address_type as UserAddress["addressType"],
          isDefault: r.is_default,
          createdAt: r.created_at,
        }))
      );
    }
    setIsLoading(false);
  }, [userId]);

  useEffect(() => {
    void fetchAddresses();
  }, [fetchAddresses]);

  const addAddress = useCallback(
    async (payload: NewAddressPayload): Promise<UserAddress | null> => {
      if (!userId) return null;

      // If this is the first address or flagged as default, unset others first
      if (payload.isDefault || addresses.length === 0) {
        await db
          .from("user_addresses")
          .update({ is_default: false })
          .eq("user_id", userId);
      }

      const { data, error: insertErr } = await db
        .from("user_addresses")
        .insert({
          user_id: userId,
          label: payload.label,
          line1: payload.line1,
          line2: payload.line2,
          landmark: payload.landmark,
          pincode: payload.pincode,
          address_type: payload.addressType,
          is_default: payload.isDefault ?? addresses.length === 0,
        })
        .select()
        .single();

      if (insertErr) {
        setError(insertErr.message);
        return null;
      }

      await fetchAddresses();
      const row = data as any;
      return row
        ? ({
            id: row.id,
            userId: row.user_id,
            label: row.label,
            line1: row.line1,
            line2: row.line2,
            landmark: row.landmark,
            pincode: row.pincode,
            addressType: row.address_type as UserAddress["addressType"],
            isDefault: row.is_default,
            createdAt: row.created_at,
          } as UserAddress)
        : null;
    },
    [userId, addresses.length, fetchAddresses]
  );

  const deleteAddress = useCallback(
    async (id: string) => {
      await db.from("user_addresses").delete().eq("id", id);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
    },
    []
  );

  const setDefault = useCallback(
    async (id: string) => {
      if (!userId) return;
      // Clear all defaults then set the new one
      await db
        .from("user_addresses")
        .update({ is_default: false })
        .eq("user_id", userId);
      await db
        .from("user_addresses")
        .update({ is_default: true })
        .eq("id", id);
      setAddresses((prev) =>
        prev.map((a) => ({ ...a, isDefault: a.id === id }))
      );
    },
    [userId]
  );

  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0] ?? null;

  return {
    addresses,
    defaultAddress,
    isLoading,
    error,
    addAddress,
    deleteAddress,
    setDefault,
    refetch: fetchAddresses,
  };
}
