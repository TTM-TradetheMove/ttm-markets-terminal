-- TTM security hardening. Safe to run more than once. Run the whole thing in the Supabase SQL editor.
--  1) Refuses sign-ups from throwaway / made-up email domains (list below, you can add more).
--  2) Admin-only "Security scan" that lists accounts that look fake (used by Admin > Security scan).
--  3) Trade cards wall: a stricter check on the picture link, and brand-new accounts wait 10 minutes before posting.
-- You also still need, in the Supabase dashboard: Authentication > Providers > Email > turn on "Confirm email",
-- and Authentication > Attack Protection > turn on a CAPTCHA.

-- 1) blocked sign-up domains -------------------------------------------------------------
create table if not exists public.ttm_blocked_domains (domain text primary key);
alter table public.ttm_blocked_domains enable row level security;
drop policy if exists p_bd_admin on public.ttm_blocked_domains;
create policy p_bd_admin on public.ttm_blocked_domains for all to authenticated using (public.ttm_is_admin()) with check (public.ttm_is_admin());
revoke all on public.ttm_blocked_domains from anon, authenticated;
grant select, insert, delete on public.ttm_blocked_domains to authenticated;
insert into public.ttm_blocked_domains (domain) values
  ('example.com'),('example.org'),('example.net'),('test.com'),('test.test'),('invalid.com'),('mailinator.com'),('guerrillamail.com'),('guerrillamail.net'),
  ('guerrillamail.org'),('sharklasers.com'),('10minutemail.com'),('10minutemail.net'),('yopmail.com'),('yopmail.net'),('tempmail.com'),('temp-mail.org'),
  ('tempmail.net'),('trashmail.com'),('throwawaymail.com'),('getnada.com'),('dispostable.com'),('maildrop.cc'),('mailnesia.com'),('fakeinbox.com'),
  ('emailondeck.com'),('mohmal.com'),('moakt.com'),('burnermail.io'),('spamgourmet.com'),('mailcatch.com'),('discard.email'),('tempr.email'),('mintemail.com')
on conflict do nothing;

create or replace function public.ttm_block_fake_email() returns trigger language plpgsql security definer set search_path = public as $$
declare d text;
begin
  d := lower(split_part(coalesce(new.email, ''), '@', 2));
  if d <> '' and (exists (select 1 from public.ttm_blocked_domains b where b.domain = d)
                  or d ~ '(^|\.)(example|invalid|localhost|test)$') then
    raise exception 'This email address cannot be used to sign up. Please use your own email.';
  end if;
  return new;
end $$;
drop trigger if exists ttm_block_fake_email_t on auth.users;
create trigger ttm_block_fake_email_t before insert on auth.users for each row execute function public.ttm_block_fake_email();

-- 2) admin security scan ---------------------------------------------------------------------
create or replace function public.ttm_security_scan() returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb;
begin
  if not public.ttm_is_admin() then raise exception 'Admins only'; end if;
  with u as (
    select a.id, a.email, a.created_at, a.email_confirmed_at, a.last_sign_in_at,
           lower(split_part(coalesce(a.email, ''), '@', 2)) as dom, split_part(coalesce(a.email, ''), '@', 1) as lp,
           p.plan, p.tg_handle
    from auth.users a left join public.ttm_profiles p on p.id = a.id
  ), f as (
    select u.*,
      array_remove(array[
        case when exists (select 1 from public.ttm_blocked_domains b where b.domain = u.dom) or u.dom ~ '(^|\.)(example|invalid|localhost|test)$' then 'made-up or throwaway email domain' end,
        case when u.email_confirmed_at is not null and u.email_confirmed_at - u.created_at < interval '3 seconds' then 'confirmed instantly (not by clicking an email link)' end,
        case when u.lp ~ '^[a-z0-9]{10,}$' and u.lp ~ '[0-9]' and u.lp ~ '[a-z]' and u.lp !~ '[aeiou]{2}' and (length(u.lp) - length(regexp_replace(u.lp, '[0-9]', '', 'g'))) >= 2 and u.dom !~ '^(gmail|outlook|hotmail|yahoo|icloud|proton|protonmail|live|me|bigpond|optusnet)\.' then 'random-looking name' end,
        case when (select count(*) from auth.users o where o.id <> u.id and abs(extract(epoch from (o.created_at - u.created_at))) < 120) >= 2
              and (u.tg_handle is null or u.tg_handle = '') and coalesce(u.plan, 'free') = 'free' then 'created within 2 minutes of another account' end,
        case when u.last_sign_in_at is not null and u.last_sign_in_at - u.created_at < interval '3 seconds' and u.email_confirmed_at is not null and u.email_confirmed_at - u.created_at < interval '3 seconds' then 'signed in the same instant it was created' end
      ], null) as why
    from u
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'email', f.email, 'created_at', f.created_at, 'plan', coalesce(f.plan, 'free'), 'why', to_jsonb(f.why)) order by f.created_at desc), '[]'::jsonb)
    into r from f where cardinality(f.why) >= 1;
  return jsonb_build_object('scanned', (select count(*) from auth.users), 'flagged', r);
end $$;
revoke all on function public.ttm_security_scan() from public, anon;
grant execute on function public.ttm_security_scan() to authenticated;

-- 3) Trade cards wall: strict picture link + a short wait for brand-new accounts -------------------------
create or replace function public.ttm_win_cards_check() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.img !~ ('^https://[A-Za-z0-9.-]+/storage/v1/object/public/room-images/' || auth.uid()::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Images must be scanned first';
  end if;
  if coalesce((select created_at from auth.users where id = new.user_id), now() - interval '1 day') > now() - interval '10 minutes' then
    raise exception 'Slow down: new accounts can post after 10 minutes';
  end if;
  if (select count(*) from public.ttm_win_cards where user_id = new.user_id and created_at > now() - interval '1 day') >= 10 then
    raise exception 'Slow down: too many cards today';
  end if;
  new.handle := left(coalesce(new.handle, ''), 40);
  return new;
end $$;
