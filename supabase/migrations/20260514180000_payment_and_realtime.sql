-- Migration: Payment gateway columns, delivery partner tracking, and Realtime enablement

-- Razorpay payment tracking
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS razorpay_payment_id TEXT,
ADD COLUMN IF NOT EXISTS razorpay_order_id TEXT;

-- Estimated delivery time
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS estimated_delivery_at TIMESTAMPTZ;

-- Delivery partner tracking (for live map)
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_partner_name TEXT,
ADD COLUMN IF NOT EXISTS delivery_partner_phone TEXT,
ADD COLUMN IF NOT EXISTS delivery_partner_lat NUMERIC(10,7),
ADD COLUMN IF NOT EXISTS delivery_partner_lng NUMERIC(10,7);

-- Kitchen location (for map pins)
ALTER TABLE public.home_kitchens
ADD COLUMN IF NOT EXISTS latitude NUMERIC(10,7),
ADD COLUMN IF NOT EXISTS longitude NUMERIC(10,7);

-- Customer delivery location (for map pins)
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS delivery_lat NUMERIC(10,7),
ADD COLUMN IF NOT EXISTS delivery_lng NUMERIC(10,7);

-- Coupon/promo tracking
ALTER TABLE public.orders
ADD COLUMN IF NOT EXISTS coupon_code TEXT,
ADD COLUMN IF NOT EXISTS discount_amount_inr NUMERIC(10,2) DEFAULT 0;

-- Enable Supabase Realtime on orders table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE orders;
    END IF;
END $$;

-- Update seed kitchens with approximate coordinates (Mumbai area)
UPDATE public.home_kitchens 
SET latitude = 19.0760 + (random() * 0.02 - 0.01),
    longitude = 72.8777 + (random() * 0.02 - 0.01)
WHERE latitude IS NULL;

-- RLS policies for order updates (allow customers to read their orders in realtime)
DROP POLICY IF EXISTS "customers can insert orders" ON orders;
CREATE POLICY "customers can insert orders"
ON orders FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = orders.user_id AND u.auth_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "customers can update own orders payment" ON orders;
CREATE POLICY "customers can update own orders payment"
ON orders FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = orders.user_id AND u.auth_user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM users u
    WHERE u.id = orders.user_id AND u.auth_user_id = auth.uid()
  )
);
