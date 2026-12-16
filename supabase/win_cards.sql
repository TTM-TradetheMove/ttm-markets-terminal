-- TTM Trade cards (table keeps its first name, ttm_win_cards): members post their trade result cards (the picture made in the terminal) to a shared wall.
-- Photos go through the same safe pipeline as the chat rooms (uploaded to room-pending, checked by scan-image, moved to room-images/<your user id>/).
-- Everyone who is signed in can see the wall and post. You can delete your own cards; an admin can delete any. Safe to run more than once.
create table if not exists public.ttm_win_cards (
  id         bigserial primary key,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  handle     text not null default '',
  img        text not null,
  roi        numeric,
  kind       text not null default '',
  sym        text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ttm_win_cards_idx on public.ttm_win_cards (id desc);

alter table public.ttm_win_cards enable row level security;
drop policy if exists p_wc_sel on public.ttm_win_cards;
create policy p_wc_sel on public.ttm_win_cards for select to authenticated using (true);
drop policy if exists p_wc_ins on public.ttm_win_cards;
create policy p_wc_ins on public.ttm_win_cards for insert to authenticated with check (user_id = auth.uid());
drop policy if exists p_wc_del on public.ttm_win_cards;
create policy p_wc_del on public.ttm_win_cards for delete to authenticated using (user_id = auth.uid() or public.ttm_is_admin());
revoke all on public.ttm_win_cards from anon, authenticated;
grant select, insert, delete on public.ttm_win_cards to authenticated;
grant usage, select on sequence public.ttm_win_cards_id_seq to authenticated;

-- the picture must be one that scan-image produced for the person posting; at most 10 cards a day each
create or replace function public.ttm_win_cards_check() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.img not like '%/storage/v1/object/public/room-images/' || auth.uid()::text || '/%' then
    raise exception 'Images must be scanned first';
  end if;
  if (select count(*) from public.ttm_win_cards where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Slow down: too many cards today';
  end if;
  new.handle := left(coalesce(new.handle, ''), 40);
  return new;
end $$;
drop trigger if exists ttm_win_cards_chk on public.ttm_win_cards;
create trigger ttm_win_cards_chk before insert on public.ttm_win_cards for each row execute function public.ttm_win_cards_check();
