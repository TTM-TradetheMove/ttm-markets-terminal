-- TTM Autopilot: MEMBERS' VIEW (server side). Run this ONLY when you are ready to open it to members. Safe to run again.
-- Accounts with the Moderator badge (e.g. TTMMod) can see it even while it is closed, so you can check it as a member. Until you tick "Open to members" in Engine > TTM Autopilot > Members' view, members get nothing back from this function.
-- Members never read the bot's tables (those stay admin/tester-only). They call ttm_autopilot_view(), which returns percentages only:
-- no dollar amounts, balances, order sizes or notional, and only the sections their plan is allowed to see.
alter table public.ttm_cbot_config add column if not exists public_view jsonb not null default '{"on":false,"secs":{}}'::jsonb;
grant update (public_view) on public.ttm_cbot_config to authenticated;

create or replace function public.ttm_ap_rank(l text) returns int language sql immutable as $$
  select case l when 'free' then 0 when 'premium' then 1 when 'pro' then 2 when 'team' then 3 else 4 end
$$;

create or replace function public.ttm_autopilot_view() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  c public.ttm_cbot_config%rowtype; p public.ttm_profiles%rowtype;
  rk int; secs jsonb; res jsonb; sb numeric; lastq numeric;
begin
  select * into c from public.ttm_cbot_config where id = 1;
  select * into p from public.ttm_profiles where id = auth.uid();
  if c.id is null or p.id is null then return jsonb_build_object('open', false); end if;
  rk := case when p.is_admin then 4 when p.team or 'team' = any(coalesce(p.badges, '{}')) then 3 else public.ttm_ap_rank(p.plan) end;
  if rk < 4 and not coalesce((c.public_view->>'on')::boolean, false) and not ('mod' = any(coalesce(p.badges, '{}'))) then return jsonb_build_object('open', false); end if;
  secs := coalesce(c.public_view->'secs', '{}'::jsonb);
  sb := greatest(coalesce(c.start_balance, 1), 1);
  res := jsonb_build_object('open', true, 'rank', rk, 'secs', secs);

  if rk >= public.ttm_ap_rank(coalesce(secs->>'sum', 'admin')) then
    select equity into lastq from public.ttm_cbot_equity order by ts desc limit 1;
    res := res || jsonb_build_object('sum', jsonb_build_object(
      'running', c.enabled, 'direction', c.direction, 'ret', round(((coalesce(lastq, sb) / sb) - 1) * 100, 2),
      'trades', (select count(*) from public.ttm_cbot_positions where status = 'closed'),
      'wr', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where pnl > 0) / count(*)) end from public.ttm_cbot_positions where status = 'closed'),
      'wr_long', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where pnl > 0) / count(*)) end from public.ttm_cbot_positions where status = 'closed' and side = 'long'),
      'wr_short', (select case when count(*) = 0 then null else round(100.0 * count(*) filter (where pnl > 0) / count(*)) end from public.ttm_cbot_positions where status = 'closed' and side = 'short'),
      'avg', (select round(avg(case when notional > 0 then pnl / notional * 100 end)::numeric, 2) from (select pnl, notional from public.ttm_cbot_positions where status = 'closed' order by closed_at desc limit 100) z)));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'eq', 'admin')) then
    res := res || jsonb_build_object('curve', coalesce((select jsonb_agg(round(((equity / sb) - 1) * 100, 2) order by ts) from (select ts, equity from public.ttm_cbot_equity order by ts desc limit 600) q), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'open', 'admin')) then
    res := res || jsonb_build_object('open_trades', coalesce((select jsonb_agg(jsonb_build_object(
      'pair', pair, 'side', side, 'lev', round(lev), 'entry', entry, 'sl', sl, 'tp', jsonb_build_array(tp1, tp2, tp3), 'hits', hits, 'now', last_price,
      'res', round(((case when notional > 0 and last_price > 0 then rem * (case when side = 'short' then -1 else 1 end) * (last_price - entry) / entry * 100 else 0 end) + (case when notional > 0 then realised / notional * 100 else 0 end))::numeric, 2),
      'opened', opened_at) order by opened_at desc) from public.ttm_cbot_positions where status = 'open'), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'closed', 'admin')) then
    res := res || jsonb_build_object('closed_trades', coalesce((select jsonb_agg(jsonb_build_object(
      'pair', pair, 'side', side, 'entry', entry, 'exit', exit_price, 'hits', hits, 'res', round((case when notional > 0 then pnl / notional * 100 else 0 end)::numeric, 2), 'why', close_reason, 'at', closed_at) order by closed_at desc)
      from (select * from public.ttm_cbot_positions where status = 'closed' order by closed_at desc limit 30) z), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'feed', 'admin')) then
    res := res || jsonb_build_object('feed', coalesce((select jsonb_agg(jsonb_build_object('pair', pair, 'side', side, 'kind', kind, 'ts', ts) order by ts desc)
      from (select * from public.ttm_cbot_events order by ts desc limit 25) z), '[]'::jsonb));
  end if;
  if rk >= public.ttm_ap_rank(coalesce(secs->>'tk', 'admin')) then
    res := res || jsonb_build_object('tickers', to_jsonb(coalesce(c.pairs, '{}'::text[])));
  end if;
  return res;
end $$;
grant execute on function public.ttm_autopilot_view() to authenticated;
notify pgrst, 'reload schema';
