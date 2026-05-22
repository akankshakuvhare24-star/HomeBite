alter table home_kitchens
  add column if not exists review_notes text,
  add column if not exists reviewed_by_user_id uuid references users(id) on delete set null,
  add column if not exists reviewed_at timestamptz;

create policy "kitchen owners can insert own kitchens"
on home_kitchens for insert
with check (
  exists (
    select 1
    from users u
    where u.id = home_kitchens.owner_user_id and u.auth_user_id = auth.uid()
  )
);

create policy "kitchen owners can read own kitchens"
on home_kitchens for select
using (
  exists (
    select 1
    from users u
    where u.id = home_kitchens.owner_user_id and u.auth_user_id = auth.uid()
  )
);

create policy "admins can read all kitchens"
on home_kitchens for select
using (
  exists (
    select 1 from users u
    where u.auth_user_id = auth.uid() and u.role = 'admin'
  )
);

create policy "admins can update all kitchens"
on home_kitchens for update
using (
  exists (
    select 1 from users u
    where u.auth_user_id = auth.uid() and u.role = 'admin'
  )
)
with check (
  exists (
    select 1 from users u
    where u.auth_user_id = auth.uid() and u.role = 'admin'
  )
);

create policy "admins can read all kitchen documents"
on kitchen_documents for select
using (
  exists (
    select 1 from users u
    where u.auth_user_id = auth.uid() and u.role = 'admin'
  )
);

create policy "admins can update kitchen document status"
on kitchen_documents for update
using (
  exists (
    select 1 from users u
    where u.auth_user_id = auth.uid() and u.role = 'admin'
  )
)
with check (
  exists (
    select 1 from users u
    where u.auth_user_id = auth.uid() and u.role = 'admin'
  )
);
