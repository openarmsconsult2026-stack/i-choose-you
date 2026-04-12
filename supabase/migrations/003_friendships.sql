-- Add friend_code to profiles
alter table public.profiles add column if not exists friend_code text unique;

-- Generate 6-char alphanumeric friend codes for existing profiles
update public.profiles
set friend_code = upper(substr(md5(random()::text), 1, 6))
where friend_code is null;

-- Auto-generate friend_code on new profile creation
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, friend_code)
  values (new.id, upper(substr(md5(random()::text), 1, 6)));
  return new;
end;
$$ language plpgsql security definer;

-- Friendships
create table if not exists public.friendships (
  id uuid default gen_random_uuid() primary key,
  requester_id uuid references auth.users(id) on delete cascade not null,
  addressee_id uuid references auth.users(id) on delete cascade not null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz default now(),
  unique(requester_id, addressee_id)
);

-- Enable RLS
alter table public.friendships enable row level security;

-- Friendships: users can see their own friendships
create policy "Users can view own friendships"
  on public.friendships for select
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Users can send friend requests
create policy "Users can send friend requests"
  on public.friendships for insert
  with check (auth.uid() = requester_id);

-- Users can update friendships they received (accept/reject)
create policy "Addressees can update friendship status"
  on public.friendships for update
  using (auth.uid() = addressee_id);

-- Users can delete their own friendships (unfriend)
create policy "Users can delete own friendships"
  on public.friendships for delete
  using (auth.uid() = requester_id or auth.uid() = addressee_id);

-- Friends can view each other's profiles
create policy "Friends can view friend profiles"
  on public.profiles for select
  using (
    auth.uid() = id
    or exists (
      select 1 from public.friendships
      where status = 'accepted'
      and (
        (requester_id = auth.uid() and addressee_id = id)
        or (addressee_id = auth.uid() and requester_id = id)
      )
    )
  );

-- Friends can view each other's collections
create policy "Friends can view friend collections"
  on public.collection_items for select
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.friendships
      where status = 'accepted'
      and (
        (requester_id = auth.uid() and addressee_id = user_id)
        or (addressee_id = auth.uid() and requester_id = user_id)
      )
    )
  );

-- Indexes
create index if not exists idx_friendships_requester on public.friendships(requester_id);
create index if not exists idx_friendships_addressee on public.friendships(addressee_id);
create index if not exists idx_friendships_status on public.friendships(status);
create index if not exists idx_profiles_friend_code on public.profiles(friend_code);

-- Enable Realtime for friendships (friend request notifications)
alter publication supabase_realtime add table public.friendships;
