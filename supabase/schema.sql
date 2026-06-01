-- FinMate database schema (run in Supabase: SQL Editor -> New query -> paste -> Run)
-- Every table has Row-Level Security so each user only ever sees their own data.

-- 1. PROFILES (extends auth.users) ------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text,
  bank text,
  savings_goal_target numeric default 0,
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "own profile - select" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile - upsert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "own profile - update" on public.profiles
  for update using (auth.uid() = id);

-- Auto-create a profile row when a new user signs up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', ''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. TRANSACTIONS -----------------------------------------------------------
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  amount numeric not null,
  type text not null check (type in ('income', 'expense')),
  category text not null default 'Other',
  label text,
  txn_date date not null default current_date,
  note text,
  mood text,
  confidence text not null default 'high' check (confidence in ('high', 'medium', 'low')),
  source text not null default 'manual' check (source in ('statement', 'manual')),
  created_at timestamptz default now()
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, txn_date desc);

alter table public.transactions enable row level security;

create policy "own transactions - all" on public.transactions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 3. SAVINGS GOALS ----------------------------------------------------------
create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  target numeric not null,
  saved numeric not null default 0,
  deadline date,
  created_at timestamptz default now()
);

alter table public.savings_goals enable row level security;

create policy "own goals - all" on public.savings_goals
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4. USER MEMORY (the RAG layer) ------------------------------------------
-- Stores confirmations the user has given so the agent doesn't ask twice
-- across uploads (merchant labels, behavioural patterns, subscriptions).
create table if not exists public.user_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null default 'confirmation',
  key text,
  value text,
  context jsonb,
  created_at timestamptz default now()
);

create index if not exists user_memory_user_idx on public.user_memory (user_id);

alter table public.user_memory enable row level security;

create policy "own memory - all" on public.user_memory
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
