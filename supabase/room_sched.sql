-- Staggered chat posts: post to Pro now, Premium 30 min later, Free 30 min after that. Safe to run more than once.
-- The terminal puts the later rooms in this table; a job that runs every minute posts them when they are due, as you.
create extension if not exists pg_cron with schema pg_catalog;

create table if not exists public.ttm_room_sched (
  id         bigint generated always as identity primary key,
  user_id    uuid not null,
  room       text not null,
  body       text not null default '',
  img        text,
  audio      text,
  audio_secs int,
  poll       jsonb,
  send_at    timestamptz not null,
  status     text not null default 'pending',   -- pending | sent | failed | cancelled
  sent_at    timestamptz,
  err        text,
  created_at timestamptz not null default now()
);
alter table public.ttm_room_sched enable row level security;
drop policy if exists p_rs_all on public.ttm_room_sched;
create policy p_rs_all on public.ttm_room_sched for all to authenticated
  using (public.ttm_is_admin()) with check (public.ttm_is_admin() and user_id = auth.uid());
revoke all on public.ttm_room_sched from anon, authenticated;
grant select, insert, update, delete on public.ttm_room_sched to authenticated;

create or replace function public.ttm_room_sched_run() returns int
language plpgsql security definer set search_path = public as $$
declare r record; n int := 0; done uuid[] := '{}'; p jsonb;
begin
  for r in select * from public.ttm_room_sched where status = 'pending' and send_at <= now() order by send_at, id for update skip locked loop
    if r.user_id = any(done) then continue; end if;          -- one post per person per run (the chat allows one message every few seconds)
    perform set_config('request.jwt.claim.sub', r.user_id::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', r.user_id, 'role', 'authenticated')::text, true);
    p := r.poll;
    if p is not null and coalesce((p ->> 'days')::numeric, 0) > 0 then   -- a poll's run time starts when it is posted
      p := p || jsonb_build_object('ends', floor(extract(epoch from now()) * 1000 + (p ->> 'days')::numeric * 86400000)::bigint);
    end if;
    begin
      insert into public.ttm_room_msgs (user_id, room, body, img, audio, audio_secs, poll) values (r.user_id, r.room, r.body, r.img, r.audio, r.audio_secs, p);
      update public.ttm_room_sched set status = 'sent', sent_at = now() where id = r.id;
      done := done || r.user_id; n := n + 1;
    exception when others then
      if sqlerrm like 'Slow down%' then done := done || r.user_id;   -- leave it pending, it goes on the next run
      else update public.ttm_room_sched set status = 'failed', err = left(sqlerrm, 200) where id = r.id; end if;
    end;
  end loop;
  return n;
end $$;
revoke all on function public.ttm_room_sched_run() from public, anon, authenticated;

do $$ begin
  perform cron.unschedule('ttm-room-sched') where exists (select 1 from cron.job where jobname = 'ttm-room-sched');
  perform cron.schedule('ttm-room-sched', '* * * * *', 'select public.ttm_room_sched_run()');
end $$;
