create extension if not exists pgcrypto;

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  room_code text not null unique,
  status text not null default 'waiting',
  created_at timestamptz not null default now(),
  constraint rooms_room_code_format check (room_code ~ '^[A-Z]{4}$'),
  constraint rooms_status_check check (status in ('waiting', 'active', 'finished'))
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  nickname text not null,
  score integer not null default 0,
  is_host boolean not null default false,
  constraint players_nickname_length check (char_length(trim(nickname)) between 1 and 24),
  constraint players_score_non_negative check (score >= 0)
);

create index if not exists players_room_id_idx
  on public.players (room_id);

create unique index if not exists players_one_host_per_room_idx
  on public.players (room_id)
  where is_host;

grant usage on schema public to anon, authenticated;
grant select, insert, update on public.rooms to anon, authenticated;
grant select, insert, update on public.players to anon, authenticated;

alter table public.rooms enable row level security;
alter table public.players enable row level security;

drop policy if exists "rooms_select_open" on public.rooms;
create policy "rooms_select_open"
on public.rooms
for select
to anon, authenticated
using (true);

drop policy if exists "rooms_insert_open" on public.rooms;
create policy "rooms_insert_open"
on public.rooms
for insert
to anon, authenticated
with check (true);

drop policy if exists "rooms_update_open" on public.rooms;
create policy "rooms_update_open"
on public.rooms
for update
to anon, authenticated
using (true)
with check (true);

drop policy if exists "players_select_open" on public.players;
create policy "players_select_open"
on public.players
for select
to anon, authenticated
using (true);

drop policy if exists "players_insert_open" on public.players;
create policy "players_insert_open"
on public.players
for insert
to anon, authenticated
with check (true);

drop policy if exists "players_update_open" on public.players;
create policy "players_update_open"
on public.players
for update
to anon, authenticated
using (true)
with check (true);

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'rooms'
  ) then
    alter publication supabase_realtime add table public.rooms;
  end if;

  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'players'
  ) then
    alter publication supabase_realtime add table public.players;
  end if;
end $$;
