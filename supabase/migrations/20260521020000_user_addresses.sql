-- Migration: Add user_addresses table for multi-address book support
-- Allows users to save multiple named addresses (Home, Work, Other)

CREATE TABLE IF NOT EXISTS public.user_addresses (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  label         TEXT NOT NULL DEFAULT 'Home',
  line1         TEXT NOT NULL,
  line2         TEXT NOT NULL DEFAULT '',
  landmark      TEXT NOT NULL DEFAULT '',
  pincode       TEXT NOT NULL,
  address_type  TEXT NOT NULL DEFAULT 'home' CHECK (address_type IN ('home', 'work', 'other')),
  is_default    BOOLEAN NOT NULL DEFAULT false,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for fast user lookups
CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id ON public.user_addresses(user_id);

-- Ensure only one default address per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_addresses_one_default
  ON public.user_addresses(user_id)
  WHERE is_default = true;

-- Enable RLS
ALTER TABLE public.user_addresses ENABLE ROW LEVEL SECURITY;

-- Users can only read their own addresses
CREATE POLICY "Users can read own addresses"
  ON public.user_addresses FOR SELECT
  USING (
    user_id = (
      SELECT id FROM public.users WHERE auth_user_id = auth.uid()
    )
  );

-- Users can insert their own addresses
CREATE POLICY "Users can insert own addresses"
  ON public.user_addresses FOR INSERT
  WITH CHECK (
    user_id = (
      SELECT id FROM public.users WHERE auth_user_id = auth.uid()
    )
  );

-- Users can update their own addresses
CREATE POLICY "Users can update own addresses"
  ON public.user_addresses FOR UPDATE
  USING (
    user_id = (
      SELECT id FROM public.users WHERE auth_user_id = auth.uid()
    )
  );

-- Users can delete their own addresses
CREATE POLICY "Users can delete own addresses"
  ON public.user_addresses FOR DELETE
  USING (
    user_id = (
      SELECT id FROM public.users WHERE auth_user_id = auth.uid()
    )
  );

-- Admins have full access
CREATE POLICY "Admins have full access to user_addresses"
  ON public.user_addresses FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE auth_user_id = auth.uid() AND role = 'admin'
    )
  );
