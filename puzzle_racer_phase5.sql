alter table public.rooms
  add column if not exists rematch_requested boolean not null default false;

grant delete on public.players to anon, authenticated;

drop policy if exists "players_delete_open" on public.players;
create policy "players_delete_open"
on public.players
for delete
to anon, authenticated
using (true);
