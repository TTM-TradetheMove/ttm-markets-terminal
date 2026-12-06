-- Holds, Lev Calls and Coin-M Calls: open to Pro plan members (while their plan is active) as well as admins, the Team switch and the Team badge.
-- Run once in the Supabase SQL editor. Every policy for these three sections already goes through this one function.
create or replace function public.ttm_holds_ok() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ttm_profiles p where p.id = auth.uid() and (
    p.is_admin or p.team or 'team' = any(coalesce(p.badges, '{}'))
    or (p.plan = 'pro' and (p.plan_until is null or p.plan_until > now()))));
$$;
grant execute on function public.ttm_holds_ok() to authenticated;
