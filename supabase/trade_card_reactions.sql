-- Emoji reactions on Trade cards (who reacted shows when you hover or long-press), and a fix for chat reactions. Safe to run more than once.
-- Run after win_cards.sql.

-- 1) Trade card reactions. The name is filled in by the database from the member's TTM name, so it cannot be faked.
create table if not exists public.ttm_win_reacts (
  card_id bigint not null references public.ttm_win_cards(id) on delete cascade,
  user_id uuid not null default auth.uid(),
  emoji   text not null check (char_length(emoji) between 1 and 16),
  handle  text not null default '',
  primary key (card_id, user_id, emoji)
);
alter table public.ttm_win_reacts enable row level security;
drop policy if exists p_wr_sel on public.ttm_win_reacts;
create policy p_wr_sel on public.ttm_win_reacts for select to authenticated using (true);
drop policy if exists p_wr_ins on public.ttm_win_reacts;
create policy p_wr_ins on public.ttm_win_reacts for insert to authenticated with check (user_id = auth.uid());
drop policy if exists p_wr_del on public.ttm_win_reacts;
create policy p_wr_del on public.ttm_win_reacts for delete to authenticated using (user_id = auth.uid() or public.ttm_is_admin());
revoke all on public.ttm_win_reacts from anon, authenticated;
grant select, insert, delete on public.ttm_win_reacts to authenticated;

create or replace function public.ttm_win_reacts_fill() returns trigger language plpgsql security definer set search_path = public as $$
declare h text;
begin
  select coalesce(nullif(trim(both '@' from coalesce(tg_handle, '')), ''), split_part(coalesce(email, ''), '@', 1)) into h from public.ttm_profiles where id = auth.uid();
  new.handle := left(coalesce(h, ''), 40);
  return new;
end $$;
drop trigger if exists ttm_win_reacts_fill_t on public.ttm_win_reacts;
create trigger ttm_win_reacts_fill_t before insert on public.ttm_win_reacts for each row execute function public.ttm_win_reacts_fill();

-- 2) Chat reactions: the picker offers about 50 emoji but the table only allowed six, so any other emoji failed. Allow them all.
alter table public.ttm_room_reacts drop constraint if exists ttm_room_reacts_emoji_check;
alter table public.ttm_room_reacts drop constraint if exists ttm_room_reacts_emoji_len;
alter table public.ttm_room_reacts add constraint ttm_room_reacts_emoji_len check (char_length(emoji) between 1 and 16);
