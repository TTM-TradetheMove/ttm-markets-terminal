-- TTM Sessions: Zoom bookings. Members request 1:1 sessions from the free times you set; you accept or decline;
-- group and special-event sessions are published by you and members join. Open to every signed-in member by default (controlled by the Admin access list, key c:sessions).
-- Run once in the Supabase SQL editor. Safe to run again. Then deploy the `sessions` function (supabase/functions/sessions/index.ts).

-- who may use Sessions: admins and the Team switch/badge always; everyone else follows the Admin access list for c:sessions
-- (default Free = every signed-in member; tick Premium/Pro to limit it, or Coming soon for admin only). An expired plan counts as Free.
create or replace function public.ttm_sess_ok() returns boolean language sql stable security definer set search_path = public as $$
  with me as (
    select is_admin, coalesce(team, false) as team, coalesce(badges, '{}') as badges,
           case when plan_until is not null and plan_until < now() and coalesce(plan, 'free') <> 'free' then 0
                when plan = 'pro' then 2 when plan in ('premium', 'crypto', 'tradfi') then 1 else 0 end as r
    from public.ttm_profiles where id = auth.uid()),
  acc as (select coalesce((select value from public.ttm_settings where key = 'access') -> 'c:sessions', '["free"]'::jsonb) as a),
  need as (select coalesce((select min(case x when 'free' then 0 when 'premium' then 1 when 'pro' then 2 end) from acc, jsonb_array_elements_text(acc.a) x where x in ('free', 'premium', 'pro')), 2) as n)
  select coalesce((select me.is_admin or me.team or 'team' = any(me.badges)
                          or (not (acc.a ? 'soon') and me.r >= need.n) from me, acc, need), false)
$$;
create or replace function public.ttm_sess_admin() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.ttm_profiles where id = auth.uid()), false)
$$;
grant execute on function public.ttm_sess_ok() to authenticated;
grant execute on function public.ttm_sess_admin() to authenticated;

-- your availability. weekly = {"1":[["09:00","12:00"],["14:00","17:00"]], ...} with 0 = Sunday, in the time zone below
create table if not exists public.ttm_sess_cfg (
  id int primary key default 1 check (id = 1),
  tz text not null default 'Australia/Sydney',
  durations int[] not null default '{30,60}',
  step_min int not null default 30,
  buffer_min int not null default 10,
  min_notice_h int not null default 12,
  max_days int not null default 45,
  weekly jsonb not null default '{}'::jsonb,
  intro text not null default ''
);
insert into public.ttm_sess_cfg (id) values (1) on conflict do nothing;

create table if not exists public.ttm_sess_blocks (   -- days or hours you are away
  id bigserial primary key, start_at timestamptz not null, end_at timestamptz not null check (end_at > start_at), note text not null default '', created_at timestamptz not null default now());

create table if not exists public.ttm_sess_req (
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  start_at timestamptz not null, end_at timestamptz not null, minutes int not null,
  topic text not null default '',
  status text not null default 'pending' check (status in ('pending','accepted','declined','cancelled')),
  decline_reason text not null default '',
  notified_new boolean not null default false, reminded boolean not null default false,
  created_at timestamptz not null default now(), decided_at timestamptz);
create index if not exists ttm_sess_req_idx on public.ttm_sess_req (status, start_at);

create table if not exists public.ttm_sess_events (   -- group sessions and special events you publish
  id bigserial primary key,
  title text not null, kind text not null default 'group' check (kind in ('group','event')),
  description text not null default '', start_at timestamptz not null, minutes int not null default 60,
  capacity int, cancelled boolean not null default false,
  announced boolean not null default false, reminded boolean not null default false,
  created_at timestamptz not null default now());
create table if not exists public.ttm_sess_rsvp (
  event_id bigint not null references public.ttm_sess_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(), primary key (event_id, user_id));

-- the Zoom links, kept apart so only the right people can read them
create table if not exists public.ttm_sess_links (
  kind text not null check (kind in ('req','event')), ref_id bigint not null,
  url text not null, passcode text not null default '', zoom_id text not null default '', auto boolean not null default false,
  primary key (kind, ref_id));

-- your own Zoom meeting link (e.g. your Personal Meeting Room), used when you accept without pasting one. Admin only.
create table if not exists public.ttm_sess_zoom (
  id int primary key default 1 check (id = 1),
  url text not null default '', passcode text not null default ''
);
insert into public.ttm_sess_zoom (id) values (1) on conflict do nothing;
alter table public.ttm_sess_zoom enable row level security;
drop policy if exists sess_zoom_r on public.ttm_sess_zoom; create policy sess_zoom_r on public.ttm_sess_zoom for select using (public.ttm_sess_admin());
drop policy if exists sess_zoom_w on public.ttm_sess_zoom; create policy sess_zoom_w on public.ttm_sess_zoom for update using (public.ttm_sess_admin()) with check (public.ttm_sess_admin());

alter table public.ttm_sess_cfg enable row level security;
alter table public.ttm_sess_blocks enable row level security;
alter table public.ttm_sess_req enable row level security;
alter table public.ttm_sess_events enable row level security;
alter table public.ttm_sess_rsvp enable row level security;
alter table public.ttm_sess_links enable row level security;

drop policy if exists sess_cfg_r on public.ttm_sess_cfg; create policy sess_cfg_r on public.ttm_sess_cfg for select using (public.ttm_sess_ok());
drop policy if exists sess_cfg_w on public.ttm_sess_cfg; create policy sess_cfg_w on public.ttm_sess_cfg for update using (public.ttm_sess_admin()) with check (public.ttm_sess_admin());
drop policy if exists sess_blk_r on public.ttm_sess_blocks; create policy sess_blk_r on public.ttm_sess_blocks for select using (public.ttm_sess_admin());
drop policy if exists sess_blk_i on public.ttm_sess_blocks; create policy sess_blk_i on public.ttm_sess_blocks for insert with check (public.ttm_sess_admin());
drop policy if exists sess_blk_d on public.ttm_sess_blocks; create policy sess_blk_d on public.ttm_sess_blocks for delete using (public.ttm_sess_admin());
drop policy if exists sess_req_r on public.ttm_sess_req; create policy sess_req_r on public.ttm_sess_req for select using (user_id = auth.uid() or public.ttm_sess_admin());
drop policy if exists sess_ev_r on public.ttm_sess_events; create policy sess_ev_r on public.ttm_sess_events for select using (public.ttm_sess_ok());
drop policy if exists sess_ev_i on public.ttm_sess_events; create policy sess_ev_i on public.ttm_sess_events for insert with check (public.ttm_sess_admin());
drop policy if exists sess_ev_u on public.ttm_sess_events; create policy sess_ev_u on public.ttm_sess_events for update using (public.ttm_sess_admin()) with check (public.ttm_sess_admin());
drop policy if exists sess_ev_d on public.ttm_sess_events; create policy sess_ev_d on public.ttm_sess_events for delete using (public.ttm_sess_admin());
drop policy if exists sess_rsvp_r on public.ttm_sess_rsvp; create policy sess_rsvp_r on public.ttm_sess_rsvp for select using (user_id = auth.uid() or public.ttm_sess_admin());
drop policy if exists sess_link_r on public.ttm_sess_links;
create policy sess_link_r on public.ttm_sess_links for select using (
  public.ttm_sess_admin()
  or (kind = 'req' and exists (select 1 from public.ttm_sess_req r where r.id = ref_id and r.user_id = auth.uid() and r.status = 'accepted'))
  or (kind = 'event' and exists (select 1 from public.ttm_sess_rsvp v where v.event_id = ref_id and v.user_id = auth.uid())));
drop policy if exists sess_link_w on public.ttm_sess_links; create policy sess_link_w on public.ttm_sess_links for all using (public.ttm_sess_admin()) with check (public.ttm_sess_admin());

-- times that are taken (no names): your blocks, pending and accepted requests, and published sessions
create or replace function public.ttm_sess_busy(from_ts timestamptz, to_ts timestamptz) returns table(start_at timestamptz, end_at timestamptz)
language sql stable security definer set search_path = public as $$
  select b.start_at, b.end_at from public.ttm_sess_blocks b where public.ttm_sess_ok() and b.end_at > from_ts and b.start_at < to_ts
  union all select r.start_at, r.end_at from public.ttm_sess_req r where public.ttm_sess_ok() and r.status in ('pending','accepted') and r.end_at > from_ts and r.start_at < to_ts
  union all select e.start_at, e.start_at + make_interval(mins => e.minutes) from public.ttm_sess_events e where public.ttm_sess_ok() and not e.cancelled and e.start_at < to_ts and e.start_at + make_interval(mins => e.minutes) > from_ts
$$;
grant execute on function public.ttm_sess_busy(timestamptz, timestamptz) to authenticated;

-- seats taken per session (counts only)
create or replace function public.ttm_sess_counts() returns table(event_id bigint, n bigint)
language sql stable security definer set search_path = public as $$
  select v.event_id, count(*) from public.ttm_sess_rsvp v where public.ttm_sess_ok() group by v.event_id
$$;
grant execute on function public.ttm_sess_counts() to authenticated;

-- request a 1:1: checked here again, so nobody can book a time you are not free
create or replace function public.ttm_sess_request(p_start timestamptz, p_minutes int, p_topic text) returns bigint
language plpgsql security definer set search_path = public as $$
declare c public.ttm_sess_cfg; loc timestamp; wins jsonb; w jsonb; ok boolean := false; t0 time; t1 time; s time; e time; nid bigint; endt timestamptz;
begin
  if not public.ttm_sess_ok() then raise exception 'Sessions are not open to your account.'; end if;
  select * into c from public.ttm_sess_cfg where id = 1;
  if not (p_minutes = any(c.durations)) then raise exception 'That length is not offered.'; end if;
  endt := p_start + make_interval(mins => p_minutes);
  if p_start < now() + make_interval(hours => c.min_notice_h) then raise exception 'That time is too soon. Pick a later one.'; end if;
  if p_start > now() + make_interval(days => c.max_days) then raise exception 'That time is too far ahead.'; end if;
  loc := p_start at time zone c.tz;
  if (extract(minute from loc)::int + extract(hour from loc)::int * 60) % c.step_min <> 0 then raise exception 'Pick one of the listed times.'; end if;
  wins := c.weekly -> (extract(dow from loc)::int)::text;
  s := loc::time; e := (endt at time zone c.tz)::time;
  if wins is not null then
    for w in select * from jsonb_array_elements(wins) loop
      t0 := (w ->> 0)::time; t1 := (w ->> 1)::time;
      if s >= t0 and e <= t1 and (endt at time zone c.tz)::date = loc::date then ok := true; end if;
    end loop;
  end if;
  if not ok then raise exception 'Rog is not available then.'; end if;
  if exists (select 1 from public.ttm_sess_busy(p_start - make_interval(mins => c.buffer_min), endt + make_interval(mins => c.buffer_min))) then raise exception 'That time was just taken. Pick another.'; end if;
  if (select count(*) from public.ttm_sess_req where user_id = auth.uid() and status = 'pending') >= 3 then raise exception 'You already have 3 requests waiting. Wait for a reply first.'; end if;
  insert into public.ttm_sess_req (user_id, start_at, end_at, minutes, topic) values (auth.uid(), p_start, endt, p_minutes, left(coalesce(p_topic, ''), 500)) returning id into nid;
  return nid;
end $$;
grant execute on function public.ttm_sess_request(timestamptz, int, text) to authenticated;

create or replace function public.ttm_sess_cancel(p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update public.ttm_sess_req set status = 'cancelled', decided_at = now() where id = p_id and user_id = auth.uid() and status in ('pending','accepted') and end_at > now();
  return found;
end $$;
grant execute on function public.ttm_sess_cancel(bigint) to authenticated;

create or replace function public.ttm_sess_join(p_event bigint) returns text
language plpgsql security definer set search_path = public as $$
declare ev public.ttm_sess_events; n int;
begin
  if not public.ttm_sess_ok() then raise exception 'Sessions are not open to your account.'; end if;
  select * into ev from public.ttm_sess_events where id = p_event for update;
  if ev.id is null or ev.cancelled then raise exception 'That session is not available.'; end if;
  if ev.start_at + make_interval(mins => ev.minutes) < now() then raise exception 'That session has finished.'; end if;
  select count(*) into n from public.ttm_sess_rsvp where event_id = p_event;
  if ev.capacity is not null and n >= ev.capacity and not exists (select 1 from public.ttm_sess_rsvp where event_id = p_event and user_id = auth.uid()) then raise exception 'That session is full.'; end if;
  insert into public.ttm_sess_rsvp (event_id, user_id) values (p_event, auth.uid()) on conflict do nothing;
  return 'ok';
end $$;
grant execute on function public.ttm_sess_join(bigint) to authenticated;

create or replace function public.ttm_sess_leave(p_event bigint) returns boolean
language sql security definer set search_path = public as $$
  delete from public.ttm_sess_rsvp where event_id = p_event and user_id = auth.uid() returning true
$$;
grant execute on function public.ttm_sess_leave(bigint) to authenticated;

-- Schedule: every 5 minutes (new-request alerts that did not go out, and reminders 30 minutes before a session). Run AFTER deploying the sessions function.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;
do $do$
declare k text;
begin
  select substring(command from '"x-engine-key"\s*:\s*"([^"]+)"') into k from cron.job where jobname in ('ttm-engine-tick', 'ttm-lens-alerts', 'lens-alerts', 'ttm-cbot-tick', 'ttm-holds-watch') and command like '%x-engine-key%' limit 1;
  if k is null or k = 'PASTE_ENGINE_KEY' then raise notice 'no engine schedule found, so the 5-minute schedule was skipped. Tables are set up. Use the manual block below for the schedule.'; return; end if;
  begin perform cron.unschedule('ttm-sessions-tick'); exception when others then null; end;
  perform cron.schedule('ttm-sessions-tick', '*/5 * * * *', format($c$ select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/sessions', headers := jsonb_build_object('Content-Type', 'application/json', 'x-engine-key', %L), body := '{"action":"tick"}'::jsonb) $c$, k));
end $do$;

-- MANUAL BLOCK (only if the block above printed that it skipped the schedule): replace PASTE_ENGINE_KEY, select these lines and run them.
-- select cron.schedule('ttm-sessions-tick', '*/5 * * * *', $$
--   select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/sessions',
--     headers := '{"Content-Type":"application/json","x-engine-key":"PASTE_ENGINE_KEY"}'::jsonb, body := '{"action":"tick"}'::jsonb) $$);

-- open Sessions to everyone now (overrides any earlier Coming soon / Pro setting in the Admin access list)
update public.ttm_settings set value = jsonb_set(coalesce(value, '{}'::jsonb), '{c:sessions}', '["free"]'::jsonb, true) where key = 'access';
