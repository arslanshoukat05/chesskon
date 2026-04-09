create extension if not exists pgcrypto;

alter table public.rooms
  add column if not exists started_at timestamptz;

create table if not exists public.puzzles (
  id uuid primary key default gen_random_uuid(),
  fen text not null unique,
  moves text[] not null,
  rating integer not null default 600
);

grant select on public.puzzles to anon, authenticated;

alter table public.puzzles enable row level security;

drop policy if exists "puzzles_select_open" on public.puzzles;
create policy "puzzles_select_open"
on public.puzzles
for select
to anon, authenticated
using (true);

insert into public.puzzles (fen, moves, rating)
values
  ('7k/8/5KQ1/8/8/8/8/8 w - - 0 1', array['g6g7'], 450),
  ('7k/5K1p/8/8/8/8/8/6R1 w - - 0 1', array['g1g8'], 470),
  ('k7/p1K5/8/8/8/8/8/1R6 w - - 0 1', array['b1b8'], 490),
  ('8/1Q6/2K5/k7/8/8/8/8 w - - 0 1', array['b7b5'], 510),
  ('8/8/8/8/7k/5K2/6Q1/8 w - - 0 1', array['g2g4'], 530),
  ('8/8/8/8/8/5kq1/8/7K b - - 0 1', array['g3g2'], 460),
  ('6r1/8/8/8/8/8/5k1P/7K b - - 0 1', array['g8g1'], 480),
  ('1r6/8/8/8/8/8/P1k5/K7 b - - 0 1', array['b8b1'], 500),
  ('8/8/8/8/K7/2k5/1q6/8 b - - 0 1', array['b2b4'], 520),
  ('8/8/5kq1/7K/8/8/8/8 b - - 0 1', array['g6g5'], 540)
on conflict (fen) do nothing;
