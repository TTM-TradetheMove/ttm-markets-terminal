-- Poll end times: a poll can run for 1, 3, 5, 7 or 14 days (poll.ends = end time in ms). After that nobody can vote or change a vote,
-- and the person who posted it gets an alert with the results. Safe to run more than once. Run after polls.sql.

drop policy if exists p_vt_ins on public.ttm_room_votes;
create policy p_vt_ins on public.ttm_room_votes for insert to authenticated
  with check (user_id = auth.uid()
    and exists (select 1 from public.ttm_room_msgs m where m.id = msg_id and m.poll is not null and public.ttm_room_ok(m.room)
      and jsonb_array_length(m.poll -> 'opts') > opt
      and (m.poll ->> 'ends' is null or (m.poll ->> 'ends')::numeric > extract(epoch from now()) * 1000)
      and not exists (select 1 from public.ttm_room_mutes mu where mu.user_id = auth.uid() and mu.room in ('all', m.room))));

drop policy if exists p_vt_del on public.ttm_room_votes;
create policy p_vt_del on public.ttm_room_votes for delete to authenticated
  using (public.ttm_is_admin() or (user_id = auth.uid()
    and exists (select 1 from public.ttm_room_msgs m where m.id = msg_id
      and (m.poll ->> 'ends' is null or (m.poll ->> 'ends')::numeric > extract(epoch from now()) * 1000))));

-- remembers which closed polls have been reported (alert sent) and which the poster has looked at
create table if not exists public.ttm_poll_done (
  msg_id bigint primary key references public.ttm_room_msgs(id) on delete cascade,
  at     timestamptz not null default now(),
  seen   boolean not null default false
);
alter table public.ttm_poll_done enable row level security;
drop policy if exists p_pd_all on public.ttm_poll_done;
create policy p_pd_all on public.ttm_poll_done for all to authenticated using (public.ttm_is_admin()) with check (public.ttm_is_admin());
revoke all on public.ttm_poll_done from anon, authenticated;
grant select, insert, update on public.ttm_poll_done to authenticated;

-- TTM can change a poll's timeline after posting it: close it now, give it a new end time (also re-opens a closed poll), or remove the end.
-- p_ends = the new end time in ms; 0 or less = close now; null = no end.
create or replace function public.ttm_poll_set_end(p_id bigint, p_ends bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.ttm_is_admin() then raise exception 'Only TTM can change a poll'; end if;
  update public.ttm_room_msgs set poll = case
      when p_ends is null then poll - 'ends' - 'days'
      else (poll - 'days') || jsonb_build_object('ends', case when p_ends <= 0 then floor(extract(epoch from now()) * 1000)::bigint else p_ends end)
    end
  where id = p_id and poll is not null;
  delete from public.ttm_poll_done where msg_id = p_id;   -- so the results alert goes out again for the new end time
end $$;
revoke all on function public.ttm_poll_set_end(bigint, bigint) from public, anon;
grant execute on function public.ttm_poll_set_end(bigint, bigint) to authenticated;
