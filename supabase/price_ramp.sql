-- TTM: daily price ramp. Run once in the Supabase SQL Editor (after payments.sql and bundle.sql). Safe to run again.
-- From the ramp start date the Premium and Pro prices rise a little every day (Sydney days) from a start price up to a full price on the end date,
-- then stay at the full price. Both plans can include TTM LENS for the same period (1 month or 12 months).
-- Everything is stored in ttm_billing.cfg.ramp and edited from Admin -> Billing -> Price ramp:
--   {"on":true,"starts":"2026-12-26T00:00:00+11:00","ends":"2027-01-31T00:00:00+11:00","lens":true,
--    "full":{"pro_month":500,"pro_year":5000,"premium_month":333.33,"premium_year":3000},
--    "from":{"pro_month":..,"pro_year":..,"premium_month":..,"premium_year":..}}
-- "from" = the promo price you are leaving. If a value is missing it is read from the monthly price (monthly) or the bundle price (yearly).

create or replace function public.ttm_ramp_on(c jsonb) returns boolean
language sql stable as $$
  select coalesce((c #>> '{ramp,on}')::boolean, false) and coalesce(nullif(c #>> '{ramp,starts}', '')::timestamptz, now()) <= now() $$;

-- Price today for plan + term on the ramp (null if the ramp has no full price for it).
drop function if exists public.ttm_ramp_price(jsonb, text, text);
create or replace function public.ttm_ramp_price(c jsonb, p_plan text, p_term text, p_at timestamptz default now()) returns numeric
language plpgsql stable as $$
declare r jsonb := c -> 'ramp'; k text := p_plan || '_' || p_term; fl numeric; fr numeric; s date; e date; n int; d int;
begin
  fl := nullif(r #>> array['full', k], '')::numeric;
  if fl is null then return null; end if;
  fr := nullif(r #>> array['from', k], '')::numeric;
  if fr is null then
    if p_term = 'year' then fr := coalesce(nullif(c #>> array['bundle', p_plan], '')::numeric, (c ->> p_plan)::numeric * coalesce((c ->> 'year_months')::numeric, 10));
    else fr := (c ->> p_plan)::numeric; end if;
  end if;
  s := (nullif(r ->> 'starts', '')::timestamptz at time zone 'Australia/Sydney')::date;
  e := (nullif(r ->> 'ends', '')::timestamptz at time zone 'Australia/Sydney')::date;
  n := greatest(1, e - s + 1);
  d := least(n, greatest(0, (p_at at time zone 'Australia/Sydney')::date - s) + 1);   -- first ramp day is already one step up
  return round(fr + (fl - fr) * d / n, 2);
end $$;
grant execute on function public.ttm_ramp_on(jsonb) to anon, authenticated;
grant execute on function public.ttm_ramp_price(jsonb, text, text, timestamptz) to anon, authenticated;

-- Price lock: a member who pays keeps that plan price (per plan and term) for as long as they renew BEFORE their access ends.
-- If they miss the renewal date, the lock is dropped and the next payment is at the current price (and locks the new price).
alter table public.ttm_profiles add column if not exists price_lock jsonb not null default '{}'::jsonb;

-- Price before any sale, at a given moment: normal monthly or yearly price, or the ramp price.
create or replace function public.ttm_base_price(c jsonb, p_plan text, p_term text, p_at timestamptz default now()) returns numeric
language plpgsql stable as $$
declare base numeric; rp numeric; r jsonb := c -> 'ramp';
begin
  base := (c ->> p_plan)::numeric;
  if base is null then raise exception 'unknown plan'; end if;
  if p_term = 'year' then base := base * coalesce((c ->> 'year_months')::numeric, 10); end if;
  if coalesce((r ->> 'on')::boolean, false) and coalesce(nullif(r ->> 'starts', '')::timestamptz, p_at) <= p_at then
    rp := public.ttm_ramp_price(c, p_plan, p_term, p_at); if rp is not null then base := rp; end if;
  end if;
  return round(base, 2);
end $$;

-- The member's current locked prices, and whether the locks are live (they still have an active paid plan).
create or replace function public.ttm_my_locks() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('active', plan in ('premium','pro') and plan_until > now(), 'locks', price_lock)
                   from public.ttm_profiles where id = auth.uid()), '{}'::jsonb) $$;
grant execute on function public.ttm_my_locks() to authenticated;

create or replace function public.ttm_price(p_plan text, p_term text) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; base numeric; pct numeric := 0; ends timestamptz; starts timestamptz; mp text; lk numeric; act boolean;
begin
  select cfg into c from public.ttm_billing where id = 'main';
  if p_plan = 'lens' then
    select plan into mp from public.ttm_profiles where id = auth.uid() and plan in ('premium','pro') and (plan_until is null or plan_until > now());
    return case mp when 'pro' then coalesce((c ->> 'lens_price_pro')::numeric, 200) when 'premium' then coalesce((c ->> 'lens_price_premium')::numeric, 350) else coalesce((c ->> 'lens_price')::numeric, 500) end;
  end if;
  base := public.ttm_base_price(c, p_plan, p_term);
  select (plan in ('premium','pro') and plan_until > now()), nullif(price_lock ->> (p_plan || '_' || p_term), '')::numeric into act, lk
    from public.ttm_profiles where id = auth.uid();
  if coalesce(act, false) and lk is not null and lk > 0 then base := least(base, lk); end if;   -- renewing on time keeps the price they signed up at
  if coalesce((c #>> '{sale,on}')::boolean, false) then
    ends := nullif(c #>> '{sale,ends}', '')::timestamptz;
    starts := nullif(c #>> '{sale,starts}', '')::timestamptz;
    if (starts is null or starts <= now()) and (ends is null or ends > now()) then pct := least(90, greatest(0, coalesce((c #>> '{sale,pct}')::numeric, 0))); end if;
  end if;
  return round(base * (1 - pct / 100), 2);
end $$;
grant execute on function public.ttm_price(text, text) to anon, authenticated;

-- The promo bundle stops once the ramp is running (plans include LENS from then on).
create or replace function public.ttm_bundle_price(p_plan text) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; b jsonb; ends timestamptz; starts timestamptz; v numeric;
begin
  select cfg into c from public.ttm_billing where id = 'main';
  if public.ttm_ramp_on(c) then return null; end if;
  b := c -> 'bundle';
  if b is null or not coalesce((b ->> 'on')::boolean, false) then return null; end if;
  ends := nullif(b ->> 'ends', '')::timestamptz; starts := nullif(b ->> 'starts', '')::timestamptz;
  if (starts is not null and starts > now()) or (ends is not null and ends <= now()) then return null; end if;
  v := (b ->> p_plan)::numeric;
  if v is null or v <= 0 then return null; end if;
  return round(v, 2);
end $$;
grant execute on function public.ttm_bundle_price(text) to anon, authenticated;

-- Payment checker: bundle orders give plan + 12 months LENS; while the ramp runs with "lens": true every Premium/Pro order gives LENS for the same term.
create or replace function public.ttm_activate_order(p_order uuid, p_txid text, p_from text, p_amount numeric, p_time timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o public.ttm_orders; until_at timestamptz; c jsonb; lens boolean := false; was_active boolean; lk jsonb; key text; nb numeric; ob numeric;
begin
  select * into o from public.ttm_orders where id = p_order for update;
  if not found or o.status = 'paid' then return jsonb_build_object('ok', false); end if;
  select cfg into c from public.ttm_billing where id = 'main';
  select (plan in ('premium','pro') and plan_until > now()), price_lock into was_active, lk from public.ttm_profiles where id = o.user_id;
  if o.plan = 'lens' then until_at := public.ttm_lens_extend(o.user_id, 12, 'usdt');
  else
    until_at := public.ttm_extend(o.user_id, o.plan, o.term, 'USDT order ' || left(o.id::text, 8));
    if o.bundle then perform public.ttm_lens_extend(o.user_id, 12, 'usdt'); lens := true;
    elsif public.ttm_ramp_on(c) and coalesce((c #>> '{ramp,lens}')::boolean, false) then perform public.ttm_lens_extend(o.user_id, case when o.term = 'year' then 12 else 1 end, 'usdt'); lens := true; end if;
  end if;
  if o.plan in ('premium','pro') and not o.bundle then   -- lock the plan price (before any sale) unless this was an on-time renewal of an existing lock
    key := o.plan || '_' || o.term; nb := public.ttm_base_price(c, o.plan, o.term, o.created_at); ob := nullif(coalesce(lk, '{}'::jsonb) ->> key, '')::numeric;
    update public.ttm_profiles set price_lock = coalesce(price_lock, '{}'::jsonb) || jsonb_build_object(key, case when coalesce(was_active, false) and ob is not null then least(ob, nb) else nb end) where id = o.user_id;
  end if;
  update public.ttm_orders set status = 'paid', txid = p_txid, paid_at = now() where id = o.id;
  if o.plan <> 'lens' then perform public.ttm_referral_credit(o.user_id, o.plan, o.term); perform public.ttm_founders_check(); end if;
  insert into public.ttm_payments (txid, from_addr, amount, tx_time, status, order_id, user_id, note)
    values (p_txid, p_from, p_amount, p_time, 'applied', o.id, o.user_id, o.plan || ' ' || o.term || case when lens then ' + LENS' else '' end)
    on conflict (txid) do nothing;
  return jsonb_build_object('ok', true, 'until', until_at);
end $$;
revoke all on function public.ttm_activate_order(uuid, text, text, numeric, timestamptz) from public, anon, authenticated;
grant execute on function public.ttm_activate_order(uuid, text, text, numeric, timestamptz) to service_role;

-- The old scheduled "+120% on 1 Feb 2027" founding rise must not run on top of the ramp.
create or replace function public.ttm_price_rise_apply(p_force boolean default false) returns void
language plpgsql security definer set search_path = public as $$
declare c jsonb; k numeric := 1 + 120 / 100.0; at timestamptz := timestamptz '2027-02-01 00:00:00+11';
begin
  if not p_force and now() < at then return; end if;
  select cfg into c from public.ttm_billing where id = 'main';
  if c is null or coalesce((c ->> 'rise_done')::boolean, false) or coalesce((c #>> '{ramp,on}')::boolean, false) then return; end if;
  update public.ttm_billing set cfg = c
      || jsonb_build_object('premium', round((c ->> 'premium')::numeric * k, 2), 'pro', round((c ->> 'pro')::numeric * k, 2), 'rise_done', true, 'rise_at', now())
    where id = 'main';
end $$;
revoke all on function public.ttm_price_rise_apply(boolean) from public, anon, authenticated;

create or replace function public.ttm_member_cap() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('cap', coalesce((select (cfg ->> 'member_cap')::int from public.ttm_billing where id = 'main'), 500),
    'paid', (select count(*) from public.ttm_profiles where plan in ('premium','pro') and plan_until > now() and plan_note like 'USDT%'),
    'full', (select count(*) from public.ttm_profiles where plan in ('premium','pro') and plan_until > now() and plan_note like 'USDT%') >= coalesce((select (cfg ->> 'member_cap')::int from public.ttm_billing where id = 'main'), 500),
    'founders', public.ttm_founders(),
    'founding_open', not coalesce((select (cfg ->> 'rise_done')::boolean from public.ttm_billing where id = 'main'), false)
                     and not coalesce((select (cfg #>> '{ramp,on}')::boolean from public.ttm_billing where id = 'main'), false)
                     and now() < timestamptz '2027-02-01 00:00:00+11') $$;
grant execute on function public.ttm_member_cap() to anon, authenticated;

-- Set up the ramp with your numbers (OFF until you tick it in Admin -> Billing). Start prices are copied from today's monthly prices and the bundle.
update public.ttm_billing set cfg = cfg || jsonb_build_object('ramp', jsonb_build_object(
  'on', false, 'lens', true,
  'starts', '2026-12-26T00:00:00+11:00', 'ends', '2027-01-31T00:00:00+11:00',
  'full', jsonb_build_object('pro_month', 500, 'pro_year', 5000, 'premium_month', 333.33, 'premium_year', 3000),
  'from', jsonb_build_object(
     'pro_month', (cfg ->> 'pro')::numeric, 'premium_month', (cfg ->> 'premium')::numeric,
     'pro_year', coalesce(nullif(cfg #>> '{bundle,pro}', '')::numeric, (cfg ->> 'pro')::numeric * coalesce((cfg ->> 'year_months')::numeric, 10)),
     'premium_year', coalesce(nullif(cfg #>> '{bundle,premium}', '')::numeric, (cfg ->> 'premium')::numeric * coalesce((cfg ->> 'year_months')::numeric, 10)))))
  where id = 'main' and not (cfg ? 'ramp');

-- One-off: lock existing paying members at the price on their latest paid order (per plan and term), so today's customers keep what they paid.
-- Orders made during a sale carry the sale price, so check Admin -> Who has paid if you ran a sale before this.
update public.ttm_profiles p set price_lock = coalesce(p.price_lock, '{}'::jsonb) || x.l
  from (select user_id, jsonb_object_agg(plan || '_' || term, list_price) l
          from (select distinct on (user_id, plan, term) user_id, plan, term, list_price from public.ttm_orders
                 where status = 'paid' and not bundle and plan in ('premium','pro') order by user_id, plan, term, paid_at desc) q group by user_id) x
 where p.id = x.user_id and p.price_lock = '{}'::jsonb;

notify pgrst, 'reload schema';
