-- TTM: Christmas referral promo. Free members get a referral link until the promo ends (25 Dec, Sydney time).
--  * Only ANNUAL (yearly) Premium or Pro sign-ups count for them.
--  * 4 annual referrals = free Premium; all 4 on Pro = free Pro; a mix gets the lower tier (Premium).
--  * It uses the same engine as the normal referral program: the free tier lasts while the 4 referrals stay active (about a year).
--  * After the promo ends the link stops attributing new sign-ups; referrals already made keep counting.
-- Run once in the Supabase SQL editor (after payments.sql). Change the end in the billing config: cfg.ref_promo.until.
alter table public.ttm_profiles add column if not exists ref_promo boolean not null default false;

create or replace function public.ttm_ref_promo_until() returns timestamptz
language sql stable security definer set search_path = public as $$
  select coalesce(nullif((select cfg #>> '{ref_promo,until}' from public.ttm_billing where id = 'main'), '')::timestamptz, '2026-12-26T00:00:00+11:00'::timestamptz) $$;
create or replace function public.ttm_ref_promo_on() returns boolean
language sql stable security definer set search_path = public as $$
  select now() < public.ttm_ref_promo_until() $$;
grant execute on function public.ttm_ref_promo_until() to anon, authenticated;
grant execute on function public.ttm_ref_promo_on() to anon, authenticated;

create or replace function public.ttm_ref_recalc(p_ref uuid) returns void
language plpgsql security definer set search_path = public as $$
declare me record; n_all int; n_pro int; gp text; gu timestamptz; in_grant boolean; own_plan text; own_rem interval; own_tier int; want boolean; yr text;
begin
  select * into me from public.ttm_profiles where id = p_ref for update;
  if not found or me.is_admin then return; end if;
  in_grant := me.ref_grant_plan is not null;
  -- an admin changed their plan by hand while a grant was running: forget the grant, respect the admin
  if in_grant and me.plan not in (me.ref_grant_plan, 'free') then
    update public.ttm_profiles set ref_grant_plan = null, ref_grant_until = null, ref_base_plan = null, ref_base_remaining = null where id = p_ref;
    select * into me from public.ttm_profiles where id = p_ref; in_grant := false;
  end if;
  if in_grant then own_plan := me.ref_base_plan; own_rem := me.ref_base_remaining;
  elsif me.plan in ('premium','pro') and me.plan_until is not null and me.plan_until > now() then own_plan := me.plan; own_rem := me.plan_until - now();
  elsif me.plan in ('premium','pro') and me.plan_until is null then return;             -- permanent plan given by admin: leave alone
  else own_plan := 'free'; own_rem := null; end if;
  own_tier := public.ttm_tier(own_plan);
  -- Christmas promo referrers (free members): only ANNUAL referrals count
  yr := case when coalesce(me.ref_promo, false) and own_plan = 'free' then 'year' else null end;
  select count(*), count(*) filter (where plan = 'pro') into n_all, n_pro from public.ttm_profiles
    where referred_by = p_ref and ref_paid and plan in ('premium','pro') and plan_until > now() and plan_note like 'USDT%' and (yr is null or ref_term = yr);
  if n_pro >= 4 then
    gp := 'pro';
    select plan_until into gu from public.ttm_profiles where referred_by = p_ref and ref_paid and plan = 'pro' and plan_until > now() and plan_note like 'USDT%' and (yr is null or ref_term = yr) order by plan_until desc offset 3 limit 1;
  elsif n_all >= 4 then
    gp := 'premium';
    select plan_until into gu from public.ttm_profiles where referred_by = p_ref and ref_paid and plan in ('premium','pro') and plan_until > now() and plan_note like 'USDT%' and (yr is null or ref_term = yr) order by plan_until desc offset 3 limit 1;
  end if;
  want := gp is not null and gu is not null and public.ttm_tier(gp) >= own_tier;
  if want and in_grant then
    update public.ttm_profiles set plan = gp, plan_until = gu, plan_note = 'Referral reward (free while your referrals stay)', ref_grant_plan = gp, ref_grant_until = gu where id = p_ref;
  elsif want then
    update public.ttm_profiles set ref_base_plan = own_plan, ref_base_remaining = own_rem, ref_grant_plan = gp, ref_grant_until = gu,
      plan = gp, plan_until = gu, plan_note = 'Referral reward (free while your referrals stay)' where id = p_ref;
  elsif in_grant then
    if me.ref_base_plan in ('premium','pro') and coalesce(me.ref_base_remaining, interval '0') > interval '0' then
      update public.ttm_profiles set plan = me.ref_base_plan, plan_until = now() + me.ref_base_remaining, plan_note = 'Restored after referral reward',
        ref_grant_plan = null, ref_grant_until = null, ref_base_plan = null, ref_base_remaining = null where id = p_ref;
    else
      update public.ttm_profiles set plan = 'free', plan_until = null, plan_note = null,
        ref_grant_plan = null, ref_grant_until = null, ref_base_plan = null, ref_base_remaining = null where id = p_ref;
    end if;
  end if;
end $$;

create or replace function public.ttm_my_referral() returns jsonb
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); me record; c text; i int; chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; promo boolean := public.ttm_ref_promo_on(); paid boolean; yr text;
begin
  if uid is null then raise exception 'sign in first'; end if;
  perform public.ttm_ref_recalc(uid);
  select * into me from public.ttm_profiles where id = uid;
  paid := coalesce(me.is_admin,false) or me.ref_grant_plan is not null or (me.plan in ('premium','pro') and (me.plan_until is null or me.plan_until > now()));
  -- Christmas promo: free members get a code until the promo ends (and keep seeing their progress after it)
  if not paid and (promo or (coalesce(me.ref_promo,false) and exists (select 1 from public.ttm_profiles where referred_by = uid))) then
    if promo and not coalesce(me.ref_promo,false) then update public.ttm_profiles set ref_promo = true where id = uid; me.ref_promo := true; end if;
  elsif not paid then
    return jsonb_build_object('code', null, 'paid_only', true, 'signed', 0, 'paid', 0, 'active', 0, 'active_pro', 0, 'earned_months', 0,
      'plan', me.plan, 'plan_until', me.plan_until, 'has_referrer', me.referred_by is not null,
      'can_enter', me.referred_by is null and me.created_at > now() - interval '7 days');
  end if;
  yr := case when coalesce(me.ref_promo,false) and (not paid or me.ref_grant_plan is not null) and coalesce(me.ref_base_plan,'free') = 'free' then 'year' else null end;
  if me.ref_code is null then
    loop
      c := ''; for i in 1..7 loop c := c || substr(chars, 1 + floor(random() * length(chars))::int, 1); end loop;
      begin update public.ttm_profiles set ref_code = c where id = uid; exit; exception when unique_violation then null; end;
    end loop;
    me.ref_code := c;
  end if;
  return jsonb_build_object('promo', (yr is not null), 'promo_on', promo, 'promo_until', public.ttm_ref_promo_until(), 'paused', coalesce(me.ref_paused, false), 'code', me.ref_code,
    'signed', (select count(*) from public.ttm_profiles where referred_by = uid),
    'paid', (select count(*) from public.ttm_profiles where referred_by = uid and ref_paid),
    'active', (select count(*) from public.ttm_profiles where referred_by = uid and ref_paid and plan in ('premium','pro') and plan_until > now() and plan_note like 'USDT%' and (yr is null or ref_term = yr)),
    'active_pro', (select count(*) from public.ttm_profiles where referred_by = uid and ref_paid and plan = 'pro' and plan_until > now() and plan_note like 'USDT%' and (yr is null or ref_term = yr)),
    'grant_plan', me.ref_grant_plan, 'grant_until', me.ref_grant_until,
    'earned_months', me.ref_earned,
    'plan', me.plan, 'plan_until', me.plan_until,
    'has_referrer', me.referred_by is not null,
    'can_enter', me.referred_by is null and me.created_at > now() - interval '7 days');
end $$;

create or replace function public.ttm_use_referral(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); owner uuid;
begin
  if uid is null then raise exception 'sign in first'; end if;
  select id into owner from public.ttm_profiles where ref_code = upper(trim(p_code));
  if owner is null or owner = uid then return false; end if;
  -- the code must belong to a paying (Premium / Pro) member or an admin
  if not exists (select 1 from public.ttm_profiles o where o.id = owner and (o.is_admin or (o.plan in ('premium','pro') and (o.plan_until is null or o.plan_until > now())) or o.ref_grant_plan is not null or (coalesce(o.ref_promo,false) and public.ttm_ref_promo_on())) and not coalesce(o.ref_paused, false)) then return false; end if;
  -- no loops: if the code owner was themselves referred (directly or through a chain) by the person entering it, refuse
  if exists (with recursive up(id, depth) as (select owner, 0 union all select p.referred_by, up.depth + 1 from public.ttm_profiles p join up on p.id = up.id where p.referred_by is not null and up.depth < 20) select 1 from up where id = uid) then return false; end if;
  update public.ttm_profiles set referred_by = owner
    where id = uid and referred_by is null and created_at > now() - interval '7 days' and plan_until is null;
  return found;
end $$;

revoke all on function public.ttm_ref_recalc(uuid) from public, anon, authenticated;
grant execute on function public.ttm_my_referral() to authenticated;
grant execute on function public.ttm_use_referral(text) to authenticated;
