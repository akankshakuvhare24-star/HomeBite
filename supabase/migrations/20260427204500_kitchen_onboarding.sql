create table if not exists kitchen_documents (
  id uuid primary key default gen_random_uuid(),
  kitchen_id uuid not null references home_kitchens(id) on delete cascade,
  document_type text not null,
  file_path text not null,
  file_url text,
  verification_status text not null default 'pending',
  created_at timestamptz not null default now()
);

alter table kitchen_documents enable row level security;

create policy "kitchen owners can read own kitchen documents"
on kitchen_documents for select
using (
  exists (
    select 1
    from home_kitchens hk
    join users u on u.id = hk.owner_user_id
    where hk.id = kitchen_documents.kitchen_id and u.auth_user_id = auth.uid()
  )
);

create policy "kitchen owners can insert own kitchen documents"
on kitchen_documents for insert
with check (
  exists (
    select 1
    from home_kitchens hk
    join users u on u.id = hk.owner_user_id
    where hk.id = kitchen_documents.kitchen_id and u.auth_user_id = auth.uid()
  )
);

insert into storage.buckets (id, name, public)
values ('kitchen-documents', 'kitchen-documents', false)
on conflict (id) do nothing;
