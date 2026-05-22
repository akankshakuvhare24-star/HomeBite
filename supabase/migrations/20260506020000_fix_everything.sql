-- ============================================================================
-- MASTER FIX: All broken functionality
-- Run this in Supabase SQL Editor
-- ============================================================================

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. ADD MISSING COLUMNS TO menu_items (seed uses them but schema didn't define them)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.menu_items
ADD COLUMN IF NOT EXISTS category text DEFAULT 'General',
ADD COLUMN IF NOT EXISTS dietary_tags jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS allergen_flags_display jsonb DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS prep_time_min int DEFAULT 30,
ADD COLUMN IF NOT EXISTS rating numeric(3,1) DEFAULT 4.5,
ADD COLUMN IF NOT EXISTS review_count int DEFAULT 0;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. ADD MISSING COLUMNS TO home_kitchens (seed uses them)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.home_kitchens
ADD COLUMN IF NOT EXISTS description text,
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS image_url text;

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. ADD MISSING COLUMNS TO orders (checkout needs them)
-- ─────────────────────────────────────────────────────────────────────────────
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

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. ADD MISSING COLUMNS TO users (saved defaults)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS default_phone text,
ADD COLUMN IF NOT EXISTS default_address_json jsonb;

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. FIX ALL RLS POLICIES
-- The demo login does NOT go through Supabase Auth, so auth.uid() is NULL.
-- We need OPEN policies for demo/presentation mode.
-- For a production app, you'd lock these down properly.
-- ─────────────────────────────────────────────────────────────────────────────

-- Drop ALL existing restrictive policies
DROP POLICY IF EXISTS "users can read their own profile" ON public.users;
DROP POLICY IF EXISTS "users can read own health profiles" ON public.health_profiles;
DROP POLICY IF EXISTS "users can update own health profiles" ON public.health_profiles;
DROP POLICY IF EXISTS "users can manage own health profiles" ON public.health_profiles;
DROP POLICY IF EXISTS "users can manage own dna profiles" ON public.meal_dna_profiles;
DROP POLICY IF EXISTS "kitchen owners can update own menu items" ON public.menu_items;
DROP POLICY IF EXISTS "customers can read menu items" ON public.menu_items;
DROP POLICY IF EXISTS "kitchen owners and customer can read relevant orders" ON public.orders;
DROP POLICY IF EXISTS "customers can create orders" ON public.orders;
DROP POLICY IF EXISTS "customers can create order items" ON public.order_items;
DROP POLICY IF EXISTS "customers can create delivery verifications" ON public.delivery_verifications;
DROP POLICY IF EXISTS "users can update own user record" ON public.users;

-- Create permissive policies for all tables
-- Users
DROP POLICY IF EXISTS "allow_all_users" ON public.users;
CREATE POLICY "allow_all_users" ON public.users FOR ALL USING (true) WITH CHECK (true);

-- Health Profiles
DROP POLICY IF EXISTS "allow_all_health_profiles" ON public.health_profiles;
CREATE POLICY "allow_all_health_profiles" ON public.health_profiles FOR ALL USING (true) WITH CHECK (true);

-- Meal DNA Profiles
DROP POLICY IF EXISTS "allow_all_dna_profiles" ON public.meal_dna_profiles;
CREATE POLICY "allow_all_dna_profiles" ON public.meal_dna_profiles FOR ALL USING (true) WITH CHECK (true);

-- Home Kitchens
DROP POLICY IF EXISTS "allow_all_kitchens" ON public.home_kitchens;
CREATE POLICY "allow_all_kitchens" ON public.home_kitchens FOR ALL USING (true) WITH CHECK (true);

-- Kitchen Trust Scores
DROP POLICY IF EXISTS "allow_all_trust_scores" ON public.kitchen_trust_scores;
CREATE POLICY "allow_all_trust_scores" ON public.kitchen_trust_scores FOR ALL USING (true) WITH CHECK (true);

-- Menu Items
DROP POLICY IF EXISTS "allow_all_menu_items" ON public.menu_items;
CREATE POLICY "allow_all_menu_items" ON public.menu_items FOR ALL USING (true) WITH CHECK (true);

-- Ingredient Metadata
DROP POLICY IF EXISTS "allow_all_ingredients" ON public.ingredient_metadata;
CREATE POLICY "allow_all_ingredients" ON public.ingredient_metadata FOR ALL USING (true) WITH CHECK (true);

-- Orders
DROP POLICY IF EXISTS "allow_all_orders" ON public.orders;
CREATE POLICY "allow_all_orders" ON public.orders FOR ALL USING (true) WITH CHECK (true);

-- Order Items
DROP POLICY IF EXISTS "allow_all_order_items" ON public.order_items;
CREATE POLICY "allow_all_order_items" ON public.order_items FOR ALL USING (true) WITH CHECK (true);

-- QR Codes
DROP POLICY IF EXISTS "allow_all_qr_codes" ON public.qr_codes;
CREATE POLICY "allow_all_qr_codes" ON public.qr_codes FOR ALL USING (true) WITH CHECK (true);

-- Delivery Verifications
DROP POLICY IF EXISTS "allow_all_delivery_verifications" ON public.delivery_verifications;
CREATE POLICY "allow_all_delivery_verifications" ON public.delivery_verifications FOR ALL USING (true) WITH CHECK (true);

-- Reviews
DROP POLICY IF EXISTS "allow_all_reviews" ON public.reviews;
CREATE POLICY "allow_all_reviews" ON public.reviews FOR ALL USING (true) WITH CHECK (true);

-- Notifications
DROP POLICY IF EXISTS "allow_all_notifications" ON public.notifications;
CREATE POLICY "allow_all_notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. VERIFY: Re-insert seed data to ensure columns are populated
-- (Using ON CONFLICT to avoid duplicates)
-- ─────────────────────────────────────────────────────────────────────────────

-- Update menu_items to ensure category + dietary_tags are set
UPDATE public.menu_items SET category = 'Dinner', dietary_tags = '["vegetarian"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b1';
UPDATE public.menu_items SET category = 'Lunch', dietary_tags = '["vegetarian"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b2';
UPDATE public.menu_items SET category = 'Breakfast', dietary_tags = '["vegetarian"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b3';
UPDATE public.menu_items SET category = 'Breakfast', dietary_tags = '["vegan"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b4';
UPDATE public.menu_items SET category = 'Lunch', dietary_tags = '["paleo"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b5';
UPDATE public.menu_items SET category = 'Snacks', dietary_tags = '["vegan", "keto"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b6';
UPDATE public.menu_items SET category = 'Lunch', dietary_tags = '["vegetarian"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b7';
UPDATE public.menu_items SET category = 'Lunch', dietary_tags = '["vegetarian"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b8';
UPDATE public.menu_items SET category = 'Desserts', dietary_tags = '["vegetarian"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000b9';
UPDATE public.menu_items SET category = 'Lunch', dietary_tags = '["vegan", "paleo"]'::jsonb WHERE id = '00000000-0000-0000-0000-0000000000ba';
