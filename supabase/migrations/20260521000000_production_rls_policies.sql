-- Production RLS Policies for Inserts, Updates, and Deletes

-- Ensure RLS is enabled for all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.home_kitchens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.health_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meal_dna_profiles ENABLE ROW LEVEL SECURITY;

-- 1. Users table policies
-- Note: Assuming auth.uid() maps to auth_user_id
CREATE POLICY "Users can insert their own profile" ON public.users
    FOR INSERT WITH CHECK (auth.uid() = auth_user_id);

CREATE POLICY "Users can update their own profile" ON public.users
    FOR UPDATE USING (auth.uid() = auth_user_id);

-- Admins can update any user profile
CREATE POLICY "Admins can update any user profile" ON public.users
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.users admin_user 
            WHERE admin_user.auth_user_id = auth.uid() AND admin_user.role = 'admin'
        )
    );

-- 2. Home Kitchens table policies
CREATE POLICY "Providers can insert their own kitchen" ON public.home_kitchens
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = owner_user_id AND users.auth_user_id = auth.uid() AND users.role = 'provider'
        )
    );

CREATE POLICY "Providers can update their own kitchen" ON public.home_kitchens
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = owner_user_id AND users.auth_user_id = auth.uid() AND users.role = 'provider'
        )
    );

-- Admins can manage all kitchens (approve/reject)
CREATE POLICY "Admins can manage all kitchens" ON public.home_kitchens
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.users admin_user 
            WHERE admin_user.auth_user_id = auth.uid() AND admin_user.role = 'admin'
        )
    );

-- 3. Menu Items policies
CREATE POLICY "Providers can insert menu items for their kitchen" ON public.menu_items
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.home_kitchens 
            JOIN public.users ON public.home_kitchens.owner_user_id = public.users.id
            WHERE public.home_kitchens.id = kitchen_id AND public.users.auth_user_id = auth.uid()
        )
    );

CREATE POLICY "Providers can update their menu items" ON public.menu_items
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.home_kitchens 
            JOIN public.users ON public.home_kitchens.owner_user_id = public.users.id
            WHERE public.home_kitchens.id = kitchen_id AND public.users.auth_user_id = auth.uid()
        )
    );

CREATE POLICY "Providers can delete their menu items" ON public.menu_items
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM public.home_kitchens 
            JOIN public.users ON public.home_kitchens.owner_user_id = public.users.id
            WHERE public.home_kitchens.id = kitchen_id AND public.users.auth_user_id = auth.uid()
        )
    );

-- 4. Orders policies
-- Customers can insert orders
CREATE POLICY "Customers can insert orders" ON public.orders
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = user_id AND users.auth_user_id = auth.uid()
        )
    );

-- Providers can update orders for their kitchen
CREATE POLICY "Providers can update orders for their kitchen" ON public.orders
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.home_kitchens 
            JOIN public.users ON public.home_kitchens.owner_user_id = public.users.id
            WHERE public.home_kitchens.id = kitchen_id AND public.users.auth_user_id = auth.uid()
        )
    );

-- 5. Health Profiles & Meal DNA Profiles
CREATE POLICY "Users can insert their own health profile" ON public.health_profiles
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = user_id AND users.auth_user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own health profile" ON public.health_profiles
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = user_id AND users.auth_user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert their own Meal DNA" ON public.meal_dna_profiles
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = user_id AND users.auth_user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own Meal DNA" ON public.meal_dna_profiles
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM public.users 
            WHERE users.id = user_id AND users.auth_user_id = auth.uid()
        )
    );
