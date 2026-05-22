-- supabase/migrations/20260506000000_checkout_enhancements.sql

ALTER TABLE public.orders 
ADD COLUMN IF NOT EXISTS delivery_address_line1 text,
ADD COLUMN IF NOT EXISTS delivery_address_line2 text,
ADD COLUMN IF NOT EXISTS delivery_landmark text,
ADD COLUMN IF NOT EXISTS delivery_pincode text,
ADD COLUMN IF NOT EXISTS recipient_name text,
ADD COLUMN IF NOT EXISTS recipient_phone text,
ADD COLUMN IF NOT EXISTS ordering_for text DEFAULT 'self',
ADD COLUMN IF NOT EXISTS special_instructions text,
ADD COLUMN IF NOT EXISTS payment_method text,
ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending';
