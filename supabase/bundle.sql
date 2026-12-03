-- TTM: "Plan + TTM LENS" bundle special (yearly). Run once in Supabase SQL Editor after payments.sql. Safe to run again.
-- Switched on from Admin -> Billing -> Bundle special. Paying for a bundle order gives 12 months of the plan AND 12 months of TTM LENS.
alter table public.ttm_orders add column if not exists bundle boolean not null default false;

-- Active bundle price for a plan (yearly), or null when no bundle is running.
create or replace function public.ttm_bundle_price(p_plan text) returns numeric
language plpgsql stable security definer set search_path = public as $$
declare c jsonb; b jsonb; ends timestamptz; starts timestamptz; v numeric;
begin
  select cfg into c from public.ttm_billing where id = 'main';
  b := c -> 'bundle';
  if b is null or not coalesce((b ->> 'on')::boolean, false) then return null; end if;
  ends := nullif(b ->> 'ends', '')::timestamptz; starts := nullif(b ->> 'starts', '')::timestamptz;
  if (starts is not null and starts > now()) or (ends is not null and ends <= now()) then return null; end if;
  v := (b ->> p_plan)::numeric;
  if v is null or v <= 0 then return null; end if;
  return round(v, 2);
end $$;
grant execute on function public.ttm_bundle_price(text) to anon, authenticated;

-- Spots: bundle.limit in the billing config (empty = unlimited). Sold = paid bundle orders since bundle.since (Admin can restart the count).
create or replace function public.ttm_bundle_left() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare b jsonb; lim int; since timestamptz; sold int;
begin
  select cfg -> 'bundle' into b from public.ttm_billing where id = 'main';
  lim := nullif(b ->> 'limit', '')::int; since := coalesce(nullif(b ->> 'since', '')::timestamptz, '-infinity');
  select count(*) into sold from public.ttm_orders where bundle and status = 'paid' and paid_at >= since;
  return jsonb_build_object('limit', lim, 'sold', sold, 'left', case when lim is null then null else greatest(0, lim - sold) end);
end $$;
grant execute on function public.ttm_bundle_left() to anon, authenticated;

drop function if exists public.ttm_new_order(text, text);
create or replace function public.ttm_new_order(p_plan text, p_term text, p_bundle boolean default false) returns public.ttm_orders
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); lp numeric; k int; amt numeric; o public.ttm_orders; mins int;
begin
  if uid is null then raise exception 'sign in first'; end if;
  if p_plan not in ('premium','pro','lens') or p_term not in ('month','year') or (p_plan = 'lens' and p_term <> 'year') then raise exception 'unknown plan'; end if;
  if p_bundle and (p_plan = 'lens' or p_term <> 'year') then raise exception 'The bundle is yearly only'; end if;
  update public.ttm_orders set status = 'expired' where status = 'open' and expires_at < now();
  if p_plan in ('premium','pro') and (select count(*) from public.ttm_profiles where plan in ('premium','pro') and plan_until > now() and plan_note like 'USDT%') >= coalesce((select (cfg ->> 'member_cap')::int from public.ttm_billing where id = 'main'), 500)
     and not exists (select 1 from public.ttm_orders where user_id = uid and status = 'paid' and plan in ('premium','pro'))
     and not exists (select 1 from public.ttm_profiles where id = uid and plan in ('premium','pro') and plan_until > now()) then
    raise exception 'Memberships are full right now. Message TTM to join the waiting list.';
  end if;
  if p_bundle then
    lp := public.ttm_bundle_price(p_plan);
    if lp is null then raise exception 'That special has ended'; end if;
    declare bl jsonb := public.ttm_bundle_left(); held int;
    begin   -- spots held by other people's unpaid orders still inside their payment window count too, so it cannot be oversold
      if (bl ->> 'limit') is not null then
        select count(*) into held from public.ttm_orders where bundle and status = 'open' and expires_at > now() and user_id <> uid;
        if (bl ->> 'left')::int - held <= 0 then raise exception 'Sorry, all the bundle spots have been taken'; end if;
      end if;
    end;
  else
    lp := public.ttm_price(p_plan, p_term);
  end if;
  select * into o from public.ttm_orders where user_id = uid and status = 'open' and plan = p_plan and term = p_term and list_price = lp and bundle = p_bundle limit 1;
  if found then return o; end if;
  update public.ttm_orders set status = 'cancelled' where user_id = uid and status = 'open';
  for k in 0..99 loop
    amt := lp - k / 100.0;
    exit when amt <= 0;
    if not exists (select 1 from public.ttm_orders where status = 'open' and amount = amt) then
      select coalesce((cfg ->> 'order_minutes')::int, 60) into mins from public.ttm_billing where id = 'main';
      insert into public.ttm_orders (user_id, plan, term, list_price, amount, expires_at, bundle)
        values (uid, p_plan, p_term, lp, amt, now() + make_interval(mins => mins), p_bundle) returning * into o;
      return o;
    end if;
  end loop;
  raise exception 'busy, try again in a minute';
end $$;
grant execute on function public.ttm_new_order(text, text, boolean) to authenticated;

-- Payment checker: a bundle order switches on the plan and LENS.
create or replace function public.ttm_activate_order(p_order uuid, p_txid text, p_from text, p_amount numeric, p_time timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare o public.ttm_orders; until_at timestamptz;
begin
  select * into o from public.ttm_orders where id = p_order for update;
  if not found or o.status = 'paid' then return jsonb_build_object('ok', false); end if;
  if o.plan = 'lens' then until_at := public.ttm_lens_extend(o.user_id, 12, 'usdt');
  else
    until_at := public.ttm_extend(o.user_id, o.plan, o.term, 'USDT order ' || left(o.id::text, 8));
    if o.bundle then perform public.ttm_lens_extend(o.user_id, 12, 'usdt'); end if;
  end if;
  update public.ttm_orders set status = 'paid', txid = p_txid, paid_at = now() where id = o.id;
  if o.plan <> 'lens' then perform public.ttm_referral_credit(o.user_id, o.plan, o.term); perform public.ttm_founders_check(); end if;
  insert into public.ttm_payments (txid, from_addr, amount, tx_time, status, order_id, user_id, note)
    values (p_txid, p_from, p_amount, p_time, 'applied', o.id, o.user_id, o.plan || ' ' || o.term || case when o.bundle then ' + LENS' else '' end)
    on conflict (txid) do nothing;
  return jsonb_build_object('ok', true, 'until', until_at);
end $$;
revoke all on function public.ttm_activate_order(uuid, text, text, numeric, timestamptz) from public, anon, authenticated;
grant execute on function public.ttm_activate_order(uuid, text, text, numeric, timestamptz) to service_role;

-- make the API see the new functions straight away
notify pgrst, 'reload schema';
