-- supabase/migrations/20260506010000_fix_all_issues.sql

-- 1. Update orders table with missing columns (idempotent)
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

-- 2. Update users table with default contact info
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS default_phone text,
ADD COLUMN IF NOT EXISTS default_address_json jsonb;

-- 3. Fix RLS Policies (Missing INSERT/UPSERT capability)

-- Health Profiles
DROP POLICY IF EXISTS "users can read own health profiles" ON public.health_profiles;
CREATE POLICY "users can read own health profiles" ON public.health_profiles FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.users u WHERE u.id = health_profiles.user_id AND u.auth_user_id = auth.uid())
);

DROP POLICY IF EXISTS "users can manage own health profiles" ON public.health_profiles;
CREATE POLICY "users can manage own health profiles" ON public.health_profiles 
FOR ALL -- Allows INSERT, UPDATE, DELETE
USING (
  EXISTS (SELECT 1 FROM public.users u WHERE u.id = health_profiles.user_id AND u.auth_user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.users u WHERE u.id = health_profiles.user_id AND u.auth_user_id = auth.uid())
);

-- Meal DNA Profiles
DROP POLICY IF EXISTS "users can manage own dna profiles" ON public.meal_dna_profiles;
CREATE POLICY "users can manage own dna profiles" ON public.meal_dna_profiles 
FOR ALL 
USING (
  EXISTS (SELECT 1 FROM public.users u WHERE u.id = meal_dna_profiles.user_id AND u.auth_user_id = auth.uid())
)
WITH CHECK (
  EXISTS (SELECT 1 FROM public.users u WHERE u.id = meal_dna_profiles.user_id AND u.auth_user_id = auth.uid())
);

-- Orders & Order Items (Customer can insert)
DROP POLICY IF EXISTS "customers can create orders" ON public.orders;
CREATE POLICY "customers can create orders" ON public.orders 
FOR INSERT 
WITH CHECK (
  EXISTS (SELECT 1 FROM public.users u WHERE u.id = orders.user_id AND u.auth_user_id = auth.uid())
);

DROP POLICY IF EXISTS "customers can create order items" ON public.order_items;
CREATE POLICY "customers can create order items" ON public.order_items 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o 
    JOIN public.users u ON u.id = o.user_id 
    WHERE o.id = order_items.order_id AND u.auth_user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "customers can create delivery verifications" ON public.delivery_verifications;
CREATE POLICY "customers can create delivery verifications" ON public.delivery_verifications
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.orders o 
    JOIN public.users u ON u.id = o.user_id 
    WHERE o.id = delivery_verifications.order_id AND u.auth_user_id = auth.uid()
  )
);

-- Allow users to update their own user record (for default info)
DROP POLICY IF EXISTS "users can update own user record" ON public.users;
CREATE POLICY "users can update own user record" ON public.users 
FOR UPDATE 
USING (auth.uid() = auth_user_id)
WITH CHECK (auth.uid() = auth_user_id);
