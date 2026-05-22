import { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabase";
import type { Kitchen, MenuItem, TrustBreakdown, Order, OrderItem } from "@homebite/shared";

// ─── Kitchens ─────────────────────────────────────────────────────────────────

function mapTrustTier(score: number): Kitchen["trustTier"] {
  if (score >= 92) return "elite";
  if (score >= 80) return "trusted";
  return "verified";
}

export function useKitchens() {
  const [kitchens, setKitchens] = useState<Kitchen[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchKitchens() {
      const { data, error } = await supabase
        .from("home_kitchens")
        .select(`*, kitchen_trust_scores(*)`)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Failed to fetch kitchens:", error);
      } else if (data) {
        const mapped = data.map((k) => {
          const score = Array.isArray(k.kitchen_trust_scores)
            ? k.kitchen_trust_scores[0]
            : k.kitchen_trust_scores;
          const trustScore = score?.score ?? 0;

          return {
            id: k.id,
            ownerId: k.owner_user_id,
            name: k.kitchen_name,
            description: (k as any).description ?? "A HomeBite verified home kitchen.",
            imageUrl: (k as any).image_url ?? "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80",
            address: (k as any).address ?? "HomeBite Partner Address",
            city: k.city,
            trustScore,
            trustTier: mapTrustTier(trustScore),
            totalOrders: 0,
            isVerified: true,
            cuisineTypes: (k as any).cuisine_types ?? ["Local"],
            openingHours: (k as any).opening_hours ?? "8am - 8pm",
            fssaiLicense: (k as any).fssai_license ?? "FSSAI-Verified",
            latitude: k.latitude ?? undefined,
            longitude: k.longitude ?? undefined,
            is_open: k.is_open,
            // Full trust breakdown for detail pages
            _trustBreakdown: score ? {
              kitchenId: k.id,
              deliveryAccuracy: score.delivery_accuracy ?? 0,
              hygieneCompliance: score.hygiene_compliance ?? 0,
              orderConsistency: score.order_consistency ?? 0,
              feedbackSentiment: score.sentiment_score ?? 0,
              responseTime: score.response_time_score ?? 0,
              overallScore: score.score ?? 0,
              tier: mapTrustTier(score.score ?? 0),
              lastUpdated: score.updated_at ?? new Date().toISOString(),
            } as TrustBreakdown : null,
          } as Kitchen & { _trustBreakdown: TrustBreakdown | null };
        });
        setKitchens(mapped);
      }
      setIsLoading(false);
    }
    void fetchKitchens();
  }, []);

  return { kitchens, isLoading };
}

export function useKitchenById(id: string | undefined) {
  const [kitchen, setKitchen] = useState<(Kitchen & { _trustBreakdown: TrustBreakdown | null }) | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true); // Reset loading on ID change
    if (!id) { setIsLoading(false); return; }
    async function fetchKitchen() {
      const { data, error } = await supabase
        .from("home_kitchens")
        .select(`*, kitchen_trust_scores(*)`)
        .eq("id", id as string)
        .maybeSingle();

      if (error) console.error("Failed to fetch kitchen:", error);
      else if (data) {
        const score = Array.isArray(data.kitchen_trust_scores)
          ? data.kitchen_trust_scores[0]
          : data.kitchen_trust_scores;
        const trustScore = score?.score ?? 0;

        setKitchen({
          id: data.id,
          ownerId: data.owner_user_id,
          name: data.kitchen_name,
          description: (data as any).description ?? "A HomeBite verified home kitchen.",
          imageUrl: (data as any).image_url ?? "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=600&q=80",
          address: (data as any).address ?? "HomeBite Partner Address",
          city: data.city,
          trustScore,
          trustTier: mapTrustTier(trustScore),
          totalOrders: 0,
          isVerified: true,
          cuisineTypes: (data as any).cuisine_types ?? ["Local"],
          openingHours: (data as any).opening_hours ?? "8am - 8pm",
          fssaiLicense: (data as any).fssai_license ?? "FSSAI-Verified",
          latitude: data.latitude ?? undefined,
          longitude: data.longitude ?? undefined,
          is_open: data.is_open,
          _trustBreakdown: score ? {
            kitchenId: data.id,
            deliveryAccuracy: score.delivery_accuracy ?? 0,
            hygieneCompliance: score.hygiene_compliance ?? 0,
            orderConsistency: score.order_consistency ?? 0,
            feedbackSentiment: score.sentiment_score ?? 0,
            responseTime: score.response_time_score ?? 0,
            overallScore: score.score ?? 0,
            tier: mapTrustTier(score.score ?? 0),
            lastUpdated: score.updated_at ?? new Date().toISOString(),
          } as TrustBreakdown : null,
        });
      }
      setIsLoading(false);
    }
    void fetchKitchen();
  }, [id]);

  return { kitchen, isLoading };
}

// ─── Menu Items ───────────────────────────────────────────────────────────────

export function mapMenuItem(m: any): MenuItem {
  const nf = m.nutrition_fingerprint as any ?? {};
  const kitchen = m.home_kitchens;
  const scoreRow = Array.isArray(kitchen?.kitchen_trust_scores) 
    ? kitchen.kitchen_trust_scores[0] 
    : kitchen?.kitchen_trust_scores;

  return {
    id: m.id,
    kitchenId: m.kitchen_id,
    kitchenName: kitchen?.kitchen_name,
    kitchenIsOpen: kitchen ? (kitchen.is_open ?? true) : true,
    trustScore: scoreRow?.score,
    name: m.name,
    description: m.description ?? "",
    price: m.price_inr,
    imageUrl: m.qr_public_url || "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=600&q=80",
    category: m.category ? (m.category.charAt(0).toUpperCase() + m.category.slice(1).toLowerCase()) : "General",
    dietaryTags: Array.isArray(m.dietary_tags) ? m.dietary_tags : (typeof m.dietary_tags === 'string' ? JSON.parse(m.dietary_tags) : []),
    allergens: m.allergen_flags_display ?? [],
    ingredients: Array.isArray(m.ingredient_metadata)
      ? m.ingredient_metadata.map((i: any) => ({
          id: i.id,
          name: i.ingredient_name,
          sourcingRegion: i.sourcing_region ?? "",
          supplier: i.supplier_name ?? "",
          allergens: i.allergen_flags ?? [],
          preparationMethod: i.preparation_method ?? "",
          nutrition: i.nutritional_values as any,
        }))
      : [],
    nutritionSummary: {
      calories: nf.calories ?? 0,
      proteinG: nf.proteinG ?? 0,
      carbG: nf.carbG ?? 0,
      fatG: nf.fatG ?? 0,
      fiberG: nf.fiberG ?? 0,
      sodiumMg: nf.sodiumMg ?? 0,
    },
    qrToken: m.id,
    isAvailable: m.availability_count > 0,
    prepTimeMin: m.prep_time_min ?? 30,
    rating: m.rating ?? 4.5,
    reviewCount: m.review_count ?? 0,
  };
}

export function useMenuItems(kitchenId?: string, authUserId?: string | null) {
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchMenu() {
      if (kitchenId) {
        const { data, error } = await supabase
          .from("menu_items")
          .select(`*, home_kitchens(kitchen_name, is_open, kitchen_trust_scores(*)), ingredient_metadata(*)`)
          .eq("kitchen_id", kitchenId);

        if (error) console.error("Failed to fetch menu items:", error);
        else if (data) setMenuItems(data.map(mapMenuItem));
      } else {
        const { data, error } = await supabase
          .from("menu_items")
          .select(`*, home_kitchens(kitchen_name, is_open, kitchen_trust_scores(*)), ingredient_metadata(*)`)
          .gt("availability_count", 0)
          .order("created_at", { ascending: false });

        if (error) console.error("Failed to fetch menu items:", error);
        else if (data) setMenuItems(data.map(mapMenuItem));
      }
      setIsLoading(false);
    }
    void fetchMenu();
  }, [kitchenId, authUserId]);

  return { menuItems, isLoading };
}

export function useMenuItemById(id: string | undefined) {
  const [menuItem, setMenuItem] = useState<MenuItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true); // Reset loading on ID change
    if (!id) { setIsLoading(false); return; }
    async function fetchItem() {
      const { data, error } = await supabase
        .from("menu_items")
        .select(`*, home_kitchens(kitchen_name, is_open, kitchen_trust_scores(*)), ingredient_metadata(*)`)
        .eq("id", id as string)
        .maybeSingle();

      if (error) console.error("Failed to fetch menu item:", error);
      else if (data) setMenuItem(mapMenuItem(data));
      setIsLoading(false);
    }
    void fetchItem();
  }, [id]);

  return { menuItem, isLoading };
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export interface RichOrder {
  id: string;
  kitchenId: string;
  kitchenName: string;
  status: Order["status"];
  total: number;
  placedAt: string;
  qrToken: string | null;
  recipientName?: string;
  recipientPhone?: string;
  orderingFor?: string;
  deliveryAddressLine1?: string;
  deliveryAddressLine2?: string;
  deliveryLandmark?: string;
  deliveryPincode?: string;
  specialInstructions?: string;
  items: Array<{ name: string; price: number; quantity: number; imageUrl: string }>;
}

export function useMyOrders(userDbId: string | null) {
  const [orders, setOrders] = useState<RichOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    if (!userDbId) { setIsLoading(false); return; }
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        home_kitchens(kitchen_name),
        order_items(quantity, unit_price_inr, menu_items(name, qr_public_url)),
        delivery_verifications(verification_qr_token)
      `)
      .eq("user_id", userDbId)
      .order("placed_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch orders:", error);
    } else if (data) {
      const mapped: RichOrder[] = data.map((o: any) => ({
        id: o.id,
        kitchenId: o.kitchen_id,
        kitchenName: o.home_kitchens?.kitchen_name ?? "Unknown Kitchen",
        status: o.status as Order["status"],
        total: o.total_amount_inr,
        placedAt: o.placed_at,
        qrToken: o.delivery_verifications?.[0]?.verification_qr_token ?? null,
        recipientName: o.recipient_name,
        recipientPhone: o.recipient_phone,
        orderingFor: o.ordering_for,
        deliveryAddressLine1: o.delivery_address_line1,
        deliveryAddressLine2: o.delivery_address_line2,
        deliveryLandmark: o.delivery_landmark,
        deliveryPincode: o.delivery_pincode,
        specialInstructions: o.special_instructions,
        items: (o.order_items ?? []).map((oi: any) => ({
          name: oi.menu_items?.name ?? "Item",
          price: oi.unit_price_inr,
          quantity: oi.quantity,
          imageUrl: oi.menu_items?.qr_public_url ?? "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=200&q=80",
        })),
      }));
      setOrders(mapped);
    }
    setIsLoading(false);
  }, [userDbId]);

  useEffect(() => { void fetchOrders(); }, [fetchOrders]);

  return { orders, isLoading, refetch: fetchOrders };
}

export function useProviderOrders(kitchenId: string | null) {
  const [orders, setOrders] = useState<RichOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrders = useCallback(async () => {
    if (!kitchenId) { setIsLoading(false); return; }
    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        home_kitchens(kitchen_name),
        order_items(quantity, unit_price_inr, menu_items(name, qr_public_url)),
        delivery_verifications(verification_qr_token)
      `)
      .eq("kitchen_id", kitchenId)
      .in("status", ["pending", "accepted", "preparing", "ready"])
      .order("placed_at", { ascending: false });

    if (error) {
      console.error("Failed to fetch provider orders:", error);
    } else if (data) {
      const mapped: RichOrder[] = data.map((o: any) => ({
        id: o.id,
        kitchenId: o.kitchen_id,
        kitchenName: o.home_kitchens?.kitchen_name ?? "Unknown Kitchen",
        status: o.status as Order["status"],
        total: o.total_amount_inr,
        placedAt: o.placed_at,
        qrToken: o.delivery_verifications?.[0]?.verification_qr_token ?? null,
        recipientName: o.recipient_name,
        recipientPhone: o.recipient_phone,
        orderingFor: o.ordering_for,
        deliveryAddressLine1: o.delivery_address_line1,
        deliveryAddressLine2: o.delivery_address_line2,
        deliveryLandmark: o.delivery_landmark,
        deliveryPincode: o.delivery_pincode,
        specialInstructions: o.special_instructions,
        items: (o.order_items ?? []).map((oi: any) => ({
          name: oi.menu_items?.name ?? "Item",
          price: oi.unit_price_inr,
          quantity: oi.quantity,
          imageUrl: oi.menu_items?.qr_public_url ?? "https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=200&q=80",
        })),
      }));
      setOrders(mapped);
    }
    setIsLoading(false);
  }, [kitchenId]);

  useEffect(() => { void fetchOrders(); }, [fetchOrders]);

  return { orders, isLoading, refetch: fetchOrders };
}

// ─── QR Verification ─────────────────────────────────────────────────────────

export function useVerifyItem(qrToken: string | undefined) {
  const [data, setData] = useState<{ item: MenuItem; kitchenName: string } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!qrToken) { setIsLoading(false); return; }
    async function fetch() {
      // qrToken is the menu_item id (set in seed as qr_token in qr_codes or directly item id)
      const { data: row, error } = await supabase
        .from("menu_items")
        .select(`*, ingredient_metadata(*), home_kitchens(kitchen_name, is_open)`)
        .eq("id", qrToken as string)
        .maybeSingle();

      if (error || !row) {
        setNotFound(true);
      } else {
        setData({
          item: mapMenuItem(row),
          kitchenName: (row as any).home_kitchens?.kitchen_name ?? "Unknown Kitchen",
        });
      }
      setIsLoading(false);
    }
    void fetch();
  }, [qrToken]);

  return { data, isLoading, notFound };
}
