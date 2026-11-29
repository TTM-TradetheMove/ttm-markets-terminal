-- TTM Trade Setups: posted trade charts, delayed by plan, emoji reactions. Safe to run more than once.
-- Run in the Supabase SQL editor.
--
-- WHO CAN POST: admins, and anyone you give the Moderator badge. Nobody else.
-- WHO CAN SEE (while "open" is false): admins and members with the Team tick. That is you, TTMMod and Stokey.
-- WHEN YOU OPEN IT: Pro sees a setup straight away, Premium after premium_delay_min, Free after free_delay_min.
-- REACTIONS: anyone who can see a setup can react with an emoji. Only posters can post.

insert into public.ttm_settings (key, value)
values ('setups', '{"open": false, "pro_delay_min": 0, "premium_delay_min": 15, "free_delay_min": 60}'::jsonb)
on conflict (key) do nothing;

create or replace function public.ttm_setup_poster() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin or 'mod' = any(coalesce(badges, '{}')) from public.ttm_profiles where id = auth.uid()), false)
$$;
grant execute on function public.ttm_setup_poster() to authenticated;

create or replace function public.ttm_setup_can_see(t timestamptz) returns boolean
language sql stable security definer set search_path = public as $$
  with me as (
    select is_admin, coalesce(team, false) as team,
           case when plan_until is not null and plan_until < now() and coalesce(plan, 'free') <> 'free' then 0
                when plan = 'pro' then 2
                when plan in ('premium', 'crypto', 'tradfi') then 1
                else 0 end as r
    from public.ttm_profiles where id = auth.uid()),
  s as (select coalesce((select value from public.ttm_settings where key = 'setups'), '{}'::jsonb) as v)
  select coalesce((select me.is_admin or me.team
      or (coalesce((s.v ->> 'open')::boolean, false)
          and t <= now() - make_interval(mins => case me.r
              when 2 then coalesce((s.v ->> 'pro_delay_min')::int, 0)
              when 1 then coalesce((s.v ->> 'premium_delay_min')::int, 15)
              else coalesce((s.v ->> 'free_delay_min')::int, 60) end))
    from me, s), false)
$$;
grant execute on function public.ttm_setup_can_see(timestamptz) to authenticated;

-- what the page needs to know: is it open, the delays, and can I post
create or replace function public.ttm_setup_cfg() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select value from public.ttm_settings where key = 'setups'), '{}'::jsonb)
         || jsonb_build_object('poster', public.ttm_setup_poster(), 'viewer', public.ttm_setup_can_see(now() - interval '100 years'))
$$;
grant execute on function public.ttm_setup_cfg() to authenticated;

create table if not exists public.ttm_setups (
  id      bigint generated always as identity primary key,
  user_id uuid not null default auth.uid(),
  name    text not null default '',
  pair    text not null default '' check (char_length(pair) <= 24),
  side    text not null default 'watch' check (side in ('long', 'short', 'watch')),
  entry   text not null default '' check (char_length(entry) <= 40),
  stop    text not null default '' check (char_length(stop) <= 40),
  target  text not null default '' check (char_length(target) <= 80),
  body    text not null default '' check (char_length(body) <= 1500),
  img     text,
  ts      timestamptz not null default now(),
  constraint ttm_setup_has_content check (char_length(body) > 0 or img is not null)
);
create index if not exists ttm_setups_idx on public.ttm_setups (id desc);
alter table public.ttm_setups enable row level security;
drop policy if exists p_setup_sel on public.ttm_setups;
create policy p_setup_sel on public.ttm_setups for select to authenticated using (public.ttm_setup_can_see(ts));
drop policy if exists p_setup_ins on public.ttm_setups;
create policy p_setup_ins on public.ttm_setups for insert to authenticated with check (user_id = auth.uid() and public.ttm_setup_poster());
drop policy if exists p_setup_del on public.ttm_setups;
create policy p_setup_del on public.ttm_setups for delete to authenticated using (public.ttm_is_admin() or (user_id = auth.uid() and public.ttm_setup_poster()));
revoke all on public.ttm_setups from anon, authenticated;
grant select, insert, delete on public.ttm_setups to authenticated;

create or replace function public.ttm_setup_before() returns trigger
language plpgsql security definer set search_path = public as $$
declare p record;
begin
  if new.img is not null and new.img not like '%/storage/v1/object/public/room-images/' || new.user_id::text || '/%' then
    raise exception 'Images must be scanned first';
  end if;
  select tg_handle, email into p from public.ttm_profiles where id = new.user_id;
  new.name := coalesce(nullif(trim(both '@' from coalesce(p.tg_handle, '')), ''), split_part(coalesce(p.email, 'TTM'), '@', 1));
  new.ts := now();
  return new;
end $$;
drop trigger if exists ttm_setup_before_ins on public.ttm_setups;
create trigger ttm_setup_before_ins before insert on public.ttm_setups for each row execute function public.ttm_setup_before();

create table if not exists public.ttm_setup_reacts (
  setup_id bigint not null references public.ttm_setups(id) on delete cascade,
  user_id  uuid not null default auth.uid(),
  emoji    text not null check (emoji in ('👍','🔥','🚀','😂','❤️','👀')),
  primary key (setup_id, user_id, emoji)
);
alter table public.ttm_setup_reacts enable row level security;
drop policy if exists p_sx_sel on public.ttm_setup_reacts;
create policy p_sx_sel on public.ttm_setup_reacts for select to authenticated
  using (exists (select 1 from public.ttm_setups s where s.id = setup_id and public.ttm_setup_can_see(s.ts)));
drop policy if exists p_sx_ins on public.ttm_setup_reacts;
create policy p_sx_ins on public.ttm_setup_reacts for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.ttm_setups s where s.id = setup_id and public.ttm_setup_can_see(s.ts)));
drop policy if exists p_sx_del on public.ttm_setup_reacts;
create policy p_sx_del on public.ttm_setup_reacts for delete to authenticated using (user_id = auth.uid() or public.ttm_is_admin());
revoke all on public.ttm_setup_reacts from anon, authenticated;
grant select, insert, delete on public.ttm_setup_reacts to authenticated;

-- ===== GIVE YOURSELF, TTMMod AND STOKEY ACCESS (Team tick) =====
-- Edit the handles to match the X names on those accounts (Account > X name), then run:
update public.ttm_profiles set team = true
 where lower(trim(both '@' from coalesce(tg_handle, ''))) in ('ttmmod', 'stokey', 'rog_stokey');
-- check who got it:
select email, tg_handle, is_admin, team from public.ttm_profiles
 where team = true or is_admin = true order by is_admin desc;

-- ===== LATER: OPEN IT TO MEMBERS (do not run yet) =====
-- update public.ttm_settings set value = value || '{"open": true}'::jsonb where key = 'setups';
-- change delays (minutes):
-- update public.ttm_settings set value = value || '{"premium_delay_min": 15, "free_delay_min": 60}'::jsonb where key = 'setups';
-- Then in Admin tick Free/Premium/Pro for "Crypto · Trade Setups".
