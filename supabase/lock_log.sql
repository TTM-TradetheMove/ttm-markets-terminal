-- TTM: who tried locked areas. Admin only. Run once in Supabase SQL Editor (after usage.sql). Safe to run again.
-- Reads the existing ttm_events table: ev 'lock' = opened/tapped a locked section or feature, ev 'lock_click' = pressed Upgrade / Sign in / Message inside the lock box.
create or replace function public.ttm_lock_log(p_days int default 30)
returns jsonb language plpgsql security definer set search_path = public stable as $$
declare r jsonb; v_since timestamptz := case when p_days is null then '-infinity'::timestamptz else now() - make_interval(days => p_days) end;
begin
  if not public.ttm_is_admin() then raise exception 'admins only'; end if;
  with w as (
    select e.ts, e.vid, e.uid, e.ev, e.dv, e.p, regexp_replace(coalesce(e.tg, ''), '^[a-z]+\|', '') as area
    from public.ttm_events e where e.ts >= v_since and e.ev in ('lock', 'lock_click')),
  by_area as (
    select area, count(*) filter (where ev = 'lock') as tries, count(distinct coalesce(uid::text, vid)) filter (where ev = 'lock') as people,
           count(distinct uid) filter (where ev = 'lock' and uid is not null) as members,
           count(*) filter (where ev = 'lock_click' and p->>'btn' = 'upgrade') as upgrade_clicks, max(ts) as last
    from w group by area),
  by_who as (
    select w.uid, coalesce(pr.email, case when w.uid is null then 'Not signed in' else w.uid::text end) as who, pr.tg_handle, coalesce(w.p->>'plan', pr.plan, 'anon') as plan,
           w.area, count(*) filter (where w.ev = 'lock') as tries, count(*) filter (where w.ev = 'lock_click' and w.p->>'btn' = 'upgrade') as upgrade_clicks,
           count(*) filter (where w.ev = 'lock_click' and w.p->>'btn' = 'signin') as signin_clicks,
           count(*) filter (where w.ev = 'lock_click' and w.p->>'btn' = 'dm') as dm_clicks, max(w.ts) as last, max(w.dv) as dv
    from w left join public.ttm_profiles pr on pr.id = w.uid
    group by w.uid, pr.email, pr.tg_handle, coalesce(w.p->>'plan', pr.plan, 'anon'), w.area, case when w.uid is null then null else w.uid end)
  select jsonb_build_object(
    'areas', (select coalesce(jsonb_agg(a order by tries desc), '[]') from (select * from by_area order by tries desc limit 60) a),
    'who', (select coalesce(jsonb_agg(b order by last desc), '[]') from (select * from by_who where uid is not null order by last desc limit 300) b),
    'anon', (select coalesce(jsonb_agg(c order by tries desc), '[]') from (select area, sum(tries) as tries, sum(upgrade_clicks) as upgrade_clicks from by_who where uid is null group by area order by 2 desc limit 30) c)
  ) into r;
  return r;
end $$;
revoke all on function public.ttm_lock_log(int) from public, anon;
grant execute on function public.ttm_lock_log(int) to authenticated;

notify pgrst, 'reload schema';
