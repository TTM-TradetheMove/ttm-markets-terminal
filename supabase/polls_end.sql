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
