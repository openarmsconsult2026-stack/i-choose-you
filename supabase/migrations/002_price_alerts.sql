create table if not exists public.price_alerts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  card_id text not null,
  card_name text,
  threshold_pct integer default 10,
  direction text default 'both' check (direction in ('up', 'down', 'both')),
  enabled boolean default true,
  last_triggered_at timestamptz,
  created_at timestamptz default now(),
  unique(user_id, card_id)
);

alter table public.price_alerts enable row level security;

create policy "Users can view own alerts" on public.price_alerts for select using (auth.uid() = user_id);
create policy "Users can insert own alerts" on public.price_alerts for insert with check (auth.uid() = user_id);
create policy "Users can update own alerts" on public.price_alerts for update using (auth.uid() = user_id);
create policy "Users can delete own alerts" on public.price_alerts for delete using (auth.uid() = user_id);

create index if not exists idx_price_alerts_user on public.price_alerts(user_id);
create index if not exists idx_price_alerts_enabled on public.price_alerts(enabled) where enabled = true;
