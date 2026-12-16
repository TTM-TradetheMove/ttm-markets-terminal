-- TTM Autopilot: MEMBERS' VIEW (server side). Run this ONLY when you are ready to open it to members. Safe to run again.
-- Accounts with the Moderator badge (e.g. TTMMod) can see it even while it is closed, so you can check it as a member. Until you tick "Open to members" in Engine > TTM Autopilot > Members' view, members get nothing back from this function.
-- The numbers are the REAL Bitget results (the calls-bot function writes one row per closed live trade into ttm_cbot_live_pub, as a % of the account balance, no dollars). Redeploy calls-bot (supabase/functions/calls-bot/index.ts) too.
-- Members never read the bot's tables (those stay admin/tester-only). They call ttm_autopilot_view(), which returns percentages only:
-- no dollar amounts, balances, order sizes or notional, and only the sections their plan is allowed to see.
alter table public.ttm_cbot_config add column if not exists public_view jsonb not null default '{"on":false,"secs":{}}'::jsonb;
grant update (public_view) on public.ttm_cbot_config to authenticated;

create or replace function public.ttm_ap_rank(l text) returns int language sql immutable as $$
  select case l when 'free' then 0 when 'premium' then 1 when 'pro' then 2 when 'team' then 3 else 4 end
$$;


create table if not exists public.ttm_cbot_live_pub (
  key text primary key, pair text not null, side text not null, entry numeric, exit_price numeric,
  ret_pct numeric not null, closed_at timestamptz not null
);
alter table public.ttm_cbot_live_pub add column if not exists why text;
create table if not exists public.ttm_cbot_live_open (
  key text primary key, pair text not null, side text not null, lev numeric, entry numeric, mark numeric, ret_pct numeric, opened_at timestamptz
);
alter table public.ttm_cbot_live_open enable row level security;
revoke all on public.ttm_cbot_live_open from anon, authenticated;
grant select, insert, update, delete on public.ttm_cbot_live_open to service_role;
create index if not exists ttm_cbot_live_pub_idx on public.ttm_cbot_live_pub (closed_at desc);
alter table public.ttm_cbot_live_pub enable row level security;
revoke all on public.ttm_cbot_live_pub from anon, authenticated;
grant select, insert, update on public.ttm_cbot_live_pub to service_role;

create or replace function public.ttm_autopilot_view() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c public.ttm_cbot_config%rowtype; p public.ttm_profiles%rowtype;
  rk int; secs jsonb; res jsonb; n int;
begin
  select * into c from public.ttm_cbot_config where id = 1;
  select * into p from public.ttm_profiles where id = auth.uid();
  if c.id is null or p.id is null then return jsonb_build_object('open', false); end if;
  rk := case when p.is_admin then 4 when p.team or 'team' = any(coalesce(p.badges, '{}')) then 3 else public.ttm_ap_rank(p.plan) end;
  if rk < 4 and not coalesce((c.public_view->>'on')::boolean, false) and not ('mod' = any(coalesce(p.badges, '{}'))) then return jsonb_build_object('open', false); end if;
  secs := coalesce(c.public_view->'secs', '{}'::jsonb);
  select count(*) into n from public.ttm_cbot_live_pub;
  res := jsonb_build_object('open', true, 'rank', rk, 'secs', secs, 'live', true);

  if rk >= public.ttm_ap_rank(coalesce(secs->>'sum', 'admin')) then
    res := res || jsonb_build_object('sum', jsonb_build_object(
      'running', c.enabled and c.live_mode = 'live' and not coalesce(c.live_halt, false), 'direction', c.direction,
      'ret', coalesce((select round((exp(sum(ln(greatest(1 + ret_pct / 100, 0.0001)))) - 1) * 100, 2) from public.ttm_cbot_live_pub), 0),
      'trades', n,
      'wr', (select case when n = 0 then null else round(100.0 * count(*) filter (where ret_pct > 0) / n) end from public.ttm_cbot_live_pub),
      'wr_long', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where ret_pct > 0) / count(*)) end from public.ttm_cbot_live_pub where side = 'long'),
      'wr_short', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where ret_pct > 0) / count(*)) end from public.ttm_cbot_live_pub where side = 'short'),
      'avg', (select round(avg(ret_pct)::numeric, 2) from (select ret_pct from public.ttm_cbot_live_pub order by closed_at desc limit 100) z)));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'eq', 'admin')) then
    res := res || jsonb_build_object('curve', coalesce((select jsonb_agg(v order by ts) from (
      select closed_at as ts, round(((exp(sum(ln(greatest(1 + ret_pct / 100, 0.0001))) over (order by closed_at)) - 1) * 100)::numeric, 2) as v from public.ttm_cbot_live_pub
      union all select min(closed_at) - interval '1 second', 0 from public.ttm_cbot_live_pub having count(*) > 0) q), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'open', 'admin')) then
    res := res || jsonb_build_object('open_trades', coalesce((select jsonb_agg(jsonb_build_object(
      'pair', lo.pair, 'side', lo.side, 'lev', round(lo.lev), 'entry', lo.entry, 'sl', pp.sl, 'tp', jsonb_build_array(pp.tp1, pp.tp2, pp.tp3), 'hits', coalesce(pp.hits, 0), 'now', lo.mark,
      'res', lo.ret_pct, 'opened', lo.opened_at) order by lo.opened_at desc)
      from public.ttm_cbot_live_open lo
      left join lateral (select * from public.ttm_cbot_positions q where q.pair = lo.pair and q.side = lo.side and q.status = 'open' order by q.opened_at desc limit 1) pp on true), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'closed', 'admin')) then
    res := res || jsonb_build_object('closed_trades', coalesce((select jsonb_agg(jsonb_build_object(
      'pair', pair, 'side', side, 'entry', entry, 'exit', exit_price, 'res', ret_pct, 'why', why, 'at', closed_at) order by closed_at desc)
      from (select * from public.ttm_cbot_live_pub order by closed_at desc limit 30) z), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'feed', 'admin')) then
    res := res || jsonb_build_object('feed', coalesce((select jsonb_agg(jsonb_build_object('pair', pair, 'side', side, 'kind', kind, 'ts', ts) order by ts desc)
      from (select * from public.ttm_cbot_events where pos_id in (select pos_id from public.ttm_cbot_orders where status = 'sent') order by ts desc limit 25) z), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'tk', 'admin')) then
    res := res || jsonb_build_object('tickers', to_jsonb(coalesce(c.live_pairs, '{}'::text[])));
  end if;
  return res;
end $$;
grant execute on function public.ttm_autopilot_view() to authenticated;
notify pgrst, 'reload schema';
