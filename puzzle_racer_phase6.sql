alter table public.rooms
  add column if not exists puzzle_sequence jsonb not null default '[]'::jsonb;
