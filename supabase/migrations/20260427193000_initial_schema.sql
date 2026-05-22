create extension if not exists "pgcrypto";
create extension if not exists "vector";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'allergen_flag') then
    create type allergen_flag as enum ('nuts', 'gluten', 'dairy', 'soy', 'egg', 'shellfish', 'sesame');
  end if;
end $$;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique not null,
  full_name text not null,
  role text not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists health_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  age int,
  weight_kg numeric(6,2),
  activity_level text,
  conditions jsonb not null default '[]'::jsonb,
  dietary_preferences jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists meal_dna_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references users(id) on delete cascade,
  dna_profile jsonb not null default '{}'::jsonb,
  dna_vector vector(64),
  health_goal_alignment_score numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists home_kitchens (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references users(id) on delete cascade,
  kitchen_name text not null,
  city text not null,
  approval_status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists kitchen_trust_scores (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null unique references home_kitchens(id) on delete cascade,
  score numeric(5,2) not null default 0,
  delivery_accuracy numeric(5,2) not null default 0,
  hygiene_compliance numeric(5,2) not null default 0,
  order_consistency numeric(5,2) not null default 0,
  sentiment_score numeric(5,2) not null default 0,
  response_time_score numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists menu_items (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null references home_kitchens(id) on delete cascade,
  name text not null,
  description text,
  price_inr numeric(10,2) not null,
  availability_count int not null default 0,
  nutrition_fingerprint jsonb not null default '{}'::jsonb,
  nutrition_vector vector(64),
  qr_public_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists ingredient_metadata (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  ingredient_name text not null,
  sourcing_region text,
  supplier_name text,
  allergen_flags allergen_flag[] not null default '{}',
  preparation_method text,
  nutritional_values jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete restrict,
  kitchen_id uuid not null references home_kitchens(id) on delete restrict,
  status text not null default 'pending',
  total_amount_inr numeric(10,2) not null default 0,
  placed_at timestamptz not null default now(),
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  menu_item_id uuid not null references menu_items(id) on delete restrict,
  quantity int not null check (quantity > 0),
  unit_price_inr numeric(10,2) not null,
  created_at timestamptz not null default now()
);

create table if not exists qr_codes (
  id uuid primary key default gen_random_uuid(),
  menu_item_id uuid not null references menu_items(id) on delete cascade,
  kitchen_id uuid not null references home_kitchens(id) on delete cascade,
  qr_token text not null unique,
  qr_type text not null default 'menu',
  image_url text,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists delivery_verifications (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references orders(id) on delete cascade,
  verification_qr_token text not null unique,
  verified_at timestamptz,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  user_id uuid not null references users(id) on delete cascade,
  kitchen_id uuid not null references home_kitchens(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  sentiment text,
  comment text,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  type text not null,
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- alter publication supabase_realtime add table orders;

alter table users enable row level security;
alter table health_profiles enable row level security;
alter table meal_dna_profiles enable row level security;
alter table home_kitchens enable row level security;
alter table kitchen_trust_scores enable row level security;
alter table menu_items enable row level security;
alter table ingredient_metadata enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table qr_codes enable row level security;
alter table delivery_verifications enable row level security;
alter table reviews enable row level security;
alter table notifications enable row level security;

create policy "users can read their own profile"
on users for select
using (auth.uid() = auth_user_id);

create policy "users can read own health profiles"
on health_profiles for select
using (
  exists (
    select 1 from users u
    where u.id = health_profiles.user_id and u.auth_user_id = auth.uid()
  )
);

create policy "users can update own health profiles"
on health_profiles for update
using (
  exists (
    select 1 from users u
    where u.id = health_profiles.user_id and u.auth_user_id = auth.uid()
  )
);

create policy "kitchen owners can update own menu items"
on menu_items for update
using (
  exists (
    select 1
    from home_kitchens hk
    join users u on u.id = hk.owner_user_id
    where hk.id = menu_items.kitchen_id and u.auth_user_id = auth.uid()
  )
);

create policy "customers can read menu items"
on menu_items for select
using (true);

create policy "kitchen owners and customer can read relevant orders"
on orders for select
using (
  exists (
    select 1 from users u
    where (u.id = orders.user_id or u.id in (
      select owner_user_id from home_kitchens where id = orders.kitchen_id
    )) and u.auth_user_id = auth.uid()
  )
);
