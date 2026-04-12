-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique,
  display_name text,
  language_pref text default 'en',
  created_at timestamptz default now()
);

-- Collection items
create table if not exists public.collection_items (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  card_id text not null,
  card_data jsonb not null,
  quantity integer default 1,
  condition text default 'near_mint',
  purchase_price numeric,
  date_added timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, card_id, condition)
);

-- Price history (for future cron)
create table if not exists public.price_history (
  id uuid default gen_random_uuid() primary key,
  card_id text not null,
  market_price numeric,
  low_price numeric,
  mid_price numeric,
  high_price numeric,
  recorded_at date default current_date,
  unique(card_id, recorded_at)
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.collection_items enable row level security;
alter table public.price_history enable row level security;

-- Profiles: users can read/update their own
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

-- Collection: users can CRUD their own items
create policy "Users can view own collection" on public.collection_items for select using (auth.uid() = user_id);
create policy "Users can insert own collection" on public.collection_items for insert with check (auth.uid() = user_id);
create policy "Users can update own collection" on public.collection_items for update using (auth.uid() = user_id);
create policy "Users can delete own collection" on public.collection_items for delete using (auth.uid() = user_id);

-- Price history: everyone can read
create policy "Anyone can read prices" on public.price_history for select using (true);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Index for collection queries
create index if not exists idx_collection_user on public.collection_items(user_id);
create index if not exists idx_collection_card on public.collection_items(card_id);
create index if not exists idx_price_history_card on public.price_history(card_id, recorded_at);
