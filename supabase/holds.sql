-- TTM Holds: long-term calls (months and years) with levels, an add-only update log, and Follow (push alerts).
-- Open to admins and anyone with the Team badge (or the Team switch in Admin). Only admins can post or edit.
-- Run once in the Supabase SQL editor. Safe to run again. Then deploy the holds-watch function (supabase/functions/holds-watch/index.ts) and set the schedule at the bottom.

create or replace function public.ttm_holds_ok() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ttm_profiles p where p.id = auth.uid() and (p.is_admin or p.team or 'team' = any(coalesce(p.badges, '{}'))));
$$;
create or replace function public.ttm_holds_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ttm_profiles p where p.id = auth.uid() and p.is_admin);
$$;
grant execute on function public.ttm_holds_ok() to authenticated;
grant execute on function public.ttm_holds_admin() to authenticated;

create table if not exists public.ttm_holds (
  id bigserial primary key,
  sym text not null,                      -- the ticker shown, e.g. BTC, XAU, NVDA
  name text not null default '',
  asset_class text not null default 'Crypto' check (asset_class in ('Crypto','Metals','Stocks','ETFs','Commodities','Other')),
  src text not null default 'bybit' check (src in ('bybit','binance','yahoo')),   -- where the price comes from
  feed_sym text not null,                 -- the symbol at that source: BTCUSDT for bybit/binance, GC=F or NVDA for yahoo
  status text not null default 'Accumulate' check (status in ('Accumulate','Hold','Trim','Exited')),
  horizon text not null default '',
  review_on date,
  thesis text not null default '',
  writeup text not null default '',
  called_px numeric, called_at timestamptz not null default now(),
  zone_lo numeric, zone_hi numeric, invalid numeric, t1 numeric, t2 numeric, t3 numeric,
  last_px numeric, last_px_at timestamptz,
  hist jsonb,                             -- weekly closes [[ms, close], ...] for about two years, written by the watcher
  published boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.ttm_holds add column if not exists hist jsonb;
create index if not exists ttm_holds_idx on public.ttm_holds (published, asset_class);

-- update log: add-only (nobody edits or deletes entries, so the record can be trusted)
create table if not exists public.ttm_hold_updates (
  id bigserial primary key,
  hold_id bigint not null references public.ttm_holds(id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null default 'note' check (kind in ('call','note','status','levels')),
  text text not null,
  px numeric,
  notified boolean not null default false
);
create index if not exists ttm_hold_upd_idx on public.ttm_hold_updates (hold_id, at desc);

create table if not exists public.ttm_hold_follows (
  user_id uuid not null references auth.users(id) on delete cascade,
  hold_id bigint not null references public.ttm_holds(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, hold_id)
);

-- what the watcher has already told people, so nobody gets the same alert twice (service role only)
create table if not exists public.ttm_hold_state (
  hold_id bigint not null references public.ttm_holds(id) on delete cascade,
  key text not null, val text not null default '', at timestamptz not null default now(),
  primary key (hold_id, key)
);

alter table public.ttm_holds enable row level security;
alter table public.ttm_hold_updates enable row level security;
alter table public.ttm_hold_follows enable row level security;
alter table public.ttm_hold_state enable row level security;

drop policy if exists holds_read on public.ttm_holds;
create policy holds_read on public.ttm_holds for select using (public.ttm_holds_ok() and (published or public.ttm_holds_admin()));
drop policy if exists holds_ins on public.ttm_holds;
create policy holds_ins on public.ttm_holds for insert with check (public.ttm_holds_admin());
drop policy if exists holds_upd on public.ttm_holds;
create policy holds_upd on public.ttm_holds for update using (public.ttm_holds_admin()) with check (public.ttm_holds_admin());
drop policy if exists holds_del on public.ttm_holds;
create policy holds_del on public.ttm_holds for delete using (public.ttm_holds_admin());

drop policy if exists hupd_read on public.ttm_hold_updates;
create policy hupd_read on public.ttm_hold_updates for select using (public.ttm_holds_ok());
drop policy if exists hupd_ins on public.ttm_hold_updates;
create policy hupd_ins on public.ttm_hold_updates for insert with check (public.ttm_holds_admin());

drop policy if exists hfol_own on public.ttm_hold_follows;
create policy hfol_own on public.ttm_hold_follows for select using (user_id = auth.uid() or public.ttm_holds_admin());
drop policy if exists hfol_ins on public.ttm_hold_follows;
create policy hfol_ins on public.ttm_hold_follows for insert with check (user_id = auth.uid() and public.ttm_holds_ok());
drop policy if exists hfol_del on public.ttm_hold_follows;
create policy hfol_del on public.ttm_hold_follows for delete using (user_id = auth.uid());

-- entry ladder and position size (set from the LT Call panel in LENS)
alter table public.ttm_holds add column if not exists ladder jsonb;
alter table public.ttm_holds add column if not exists position_usd numeric;

-- outcomes: the watcher records when price first enters the zone, the highest target reached (0 to 3) and a weekly close below invalidation; the Close button records a manual close at the live price
alter table public.ttm_holds add column if not exists entered_at timestamptz;
alter table public.ttm_holds add column if not exists tp_hit int not null default 0;
alter table public.ttm_holds add column if not exists stopped_at timestamptz;
alter table public.ttm_holds add column if not exists closed_at timestamptz;
alter table public.ttm_holds add column if not exists closed_px numeric;
alter table public.ttm_holds add column if not exists close_reason text;
alter table public.ttm_holds add column if not exists filled jsonb not null default '[]'::jsonb;   -- entry rungs already filled, e.g. [1,2]

alter table public.ttm_holds add column if not exists orders jsonb;   -- managed orders: [{id,side:'buy'|'sell',p,pct,st:'open'|'filled'|'cancelled',at}]

-- keep updated_at fresh
create or replace function public.ttm_holds_touch() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists ttm_holds_touch on public.ttm_holds;
create trigger ttm_holds_touch before update on public.ttm_holds for each row execute function public.ttm_holds_touch();

-- Schedule: hourly at 7 minutes past. Copies the ENGINE_KEY from your existing engine schedule. Run this AFTER deploying the holds-watch function.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;
do $do$
declare k text;
begin
  select substring(command from '"x-engine-key"\s*:\s*"([^"]+)"') into k from cron.job where jobname in ('ttm-engine-tick', 'ttm-lens-alerts', 'lens-alerts', 'ttm-cbot-tick') and command like '%x-engine-key%' limit 1;
  if k is null or k = 'PASTE_ENGINE_KEY' then raise notice 'no engine schedule found, so the hourly schedule was skipped. Tables are set up. Use the manual block below for the schedule.'; return; end if;
  begin perform cron.unschedule('ttm-holds-watch'); exception when others then null; end;
  perform cron.schedule('ttm-holds-watch', '7 * * * *', format($c$ select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/holds-watch', headers := jsonb_build_object('Content-Type', 'application/json', 'x-engine-key', %L), body := '{}'::jsonb) $c$, k));
end $do$;

-- MANUAL BLOCK (only if the block above failed): replace PASTE_ENGINE_KEY, select these lines and run them.
-- select cron.schedule('ttm-holds-watch', '7 * * * *', $$
--   select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/holds-watch',
--     headers := '{"Content-Type":"application/json","x-engine-key":"PASTE_ENGINE_KEY"}'::jsonb, body := '{}'::jsonb) $$);
