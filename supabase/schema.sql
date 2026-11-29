-- MsuKocPlus Supabase PostgreSQL Şeması
-- Bu SQL kodunu Supabase Dashboard > SQL Editor kısmında çalıştırın.

create table if not exists public.msu_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  profile jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.msu_profiles enable row level security;

drop policy if exists "Users can view own profile" on public.msu_profiles;
create policy "Users can view own profile"
  on public.msu_profiles
  for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.msu_profiles;
create policy "Users can insert own profile"
  on public.msu_profiles
  for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.msu_profiles;
create policy "Users can update own profile"
  on public.msu_profiles
  for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can delete own profile" on public.msu_profiles;
create policy "Users can delete own profile"
  on public.msu_profiles
  for delete
  using (auth.uid() = id);
