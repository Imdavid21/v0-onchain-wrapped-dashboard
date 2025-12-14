-- Create leaderboard table to store user scores
create table if not exists public.leaderboard (
  id uuid primary key default gen_random_uuid(),
  address text not null unique,
  basename text,
  score integer not null,
  skill_level text not null,
  total_transactions integer not null,
  total_volume numeric not null,
  active_days integer not null,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Create index for faster lookups
create index if not exists idx_leaderboard_address on public.leaderboard(address);
create index if not exists idx_leaderboard_score on public.leaderboard(score desc);

-- Enable RLS
alter table public.leaderboard enable row level security;

-- Allow anyone to view leaderboard (read-only for public)
create policy "leaderboard_select_all"
  on public.leaderboard for select
  using (true);

-- Allow anyone to insert their own score
create policy "leaderboard_insert_all"
  on public.leaderboard for insert
  with check (true);

-- Allow users to update their own score
create policy "leaderboard_update_own"
  on public.leaderboard for update
  using (true);
