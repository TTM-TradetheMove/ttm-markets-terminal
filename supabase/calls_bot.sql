-- TTM Calls bot: a second paper-trading account in the engine that trades the "TTM Mid-Low TF Calls" rule (4h, 3 targets, stop to entry after TP1).
-- Separate from the AI agent: own balance, own trades. Paper only, no exchange keys. Run once in the Supabase SQL editor (after engine.sql). Safe to run again.
-- Then deploy the calls-bot function (supabase/functions/calls-bot/index.ts), set the schedule at the bottom, and switch the bot on from Engine > Calls bot.

create table if not exists public.ttm_cbot_config (
  id int primary key default 1 check (id = 1),
  enabled boolean not null default false,
  pairs text[] not null default '{JUPUSDT,AVAXUSDT}',
  start_balance numeric not null default 1000,
  risk_pct numeric not null default 4,
  max_lev numeric not null default 5,
  direction text not null default 'both' check (direction in ('both','long','short')),
  fee_pct numeric not null default 0.06,
  last_tick timestamptz, last_error text,
  updated_at timestamptz not null default now()
);
insert into public.ttm_cbot_config (id) values (1) on conflict (id) do nothing;

create table if not exists public.ttm_cbot_positions (
  id bigserial primary key,
  pair text not null, side text not null check (side in ('long','short')),
  signal_t bigint not null,            -- open time (ms) of the 4h candle that gave the call
  bar_t bigint not null,               -- open time (ms) of the 4h candle the trade was entered on
  entry numeric not null, sl0 numeric not null, sl numeric not null, atr numeric not null,
  tp1 numeric not null, tp2 numeric not null, tp3 numeric not null,
  hits int not null default 0, rem numeric not null default 1,   -- targets hit so far, share of the position still open
  notional numeric not null, lev numeric not null, margin numeric not null, risk_usd numeric not null,
  realised numeric not null default 0,                           -- profit banked so far, after fees
  status text not null default 'open' check (status in ('open','closed')),
  opened_at timestamptz not null default now(), last_t bigint,
  last_price numeric, last_price_at timestamptz,
  closed_at timestamptz, exit_price numeric, pnl numeric, close_reason text
);
create unique index if not exists ttm_cbot_pos_sig on public.ttm_cbot_positions (pair, side, signal_t);
create index if not exists ttm_cbot_pos_idx on public.ttm_cbot_positions (status, opened_at desc);

create table if not exists public.ttm_cbot_events (
  id bigserial primary key, ts timestamptz not null default now(),
  pos_id bigint, pair text, side text, kind text, price numeric, pnl numeric, note text
);
create index if not exists ttm_cbot_ev_idx on public.ttm_cbot_events (ts desc);

create table if not exists public.ttm_cbot_equity (
  id bigserial primary key, ts timestamptz not null default now(),
  equity numeric not null, cash numeric not null, unrealised numeric not null
);
create index if not exists ttm_cbot_eq_idx on public.ttm_cbot_equity (ts desc);

-- only plain futures tickers like JUPUSDT can be saved
create or replace function public.ttm_cbot_check() returns trigger language plpgsql as $$
declare p text;
begin
  if new.pairs is null or array_length(new.pairs, 1) is null then new.pairs := '{}'; end if;
  if array_length(new.pairs, 1) > 30 then raise exception 'at most 30 tickers'; end if;
  foreach p in array new.pairs loop
    if p !~ '^[A-Z0-9]{2,20}USDT$' then raise exception 'bad ticker %', p; end if;
  end loop;
  if new.risk_pct <= 0 or new.risk_pct > 10 then raise exception 'risk must be 0.1 to 10'; end if;
  if new.max_lev < 1 or new.max_lev > 25 then raise exception 'leverage must be 1 to 25'; end if;
  if new.fee_pct < 0 or new.fee_pct > 1 then raise exception 'fee must be 0 to 1'; end if;
  if new.start_balance < 100 then raise exception 'balance must be at least 100'; end if;
  return new;
end $$;
drop trigger if exists ttm_cbot_check_t on public.ttm_cbot_config;
create trigger ttm_cbot_check_t before insert or update on public.ttm_cbot_config for each row execute function public.ttm_cbot_check();

alter table public.ttm_cbot_config enable row level security;
alter table public.ttm_cbot_positions enable row level security;
alter table public.ttm_cbot_events enable row level security;
alter table public.ttm_cbot_equity enable row level security;
drop policy if exists p_cb_cfg_sel on public.ttm_cbot_config;
create policy p_cb_cfg_sel on public.ttm_cbot_config for select using (public.ttm_is_tester());
drop policy if exists p_cb_cfg_upd on public.ttm_cbot_config;
create policy p_cb_cfg_upd on public.ttm_cbot_config for update using (public.ttm_is_admin()) with check (public.ttm_is_admin());
drop policy if exists p_cb_pos_sel on public.ttm_cbot_positions;
create policy p_cb_pos_sel on public.ttm_cbot_positions for select using (public.ttm_is_tester());
drop policy if exists p_cb_ev_sel on public.ttm_cbot_events;
create policy p_cb_ev_sel on public.ttm_cbot_events for select using (public.ttm_is_tester());
drop policy if exists p_cb_eq_sel on public.ttm_cbot_equity;
create policy p_cb_eq_sel on public.ttm_cbot_equity for select using (public.ttm_is_tester());
revoke all on public.ttm_cbot_config, public.ttm_cbot_positions, public.ttm_cbot_events, public.ttm_cbot_equity from anon, authenticated;
grant select on public.ttm_cbot_config, public.ttm_cbot_positions, public.ttm_cbot_events, public.ttm_cbot_equity to authenticated;
grant update (enabled, pairs, start_balance, risk_pct, max_lev, direction, fee_pct) on public.ttm_cbot_config to authenticated;
grant usage, select on all sequences in schema public to service_role;

-- Reset (admin only): wipes this bot's paper account and switches it off
create or replace function public.ttm_cbot_reset() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.ttm_is_admin() then raise exception 'admin only'; end if;
  update public.ttm_cbot_config set enabled = false, last_error = null, updated_at = now() where id = 1;
  delete from public.ttm_cbot_positions; delete from public.ttm_cbot_events; delete from public.ttm_cbot_equity;
end $$;
grant execute on function public.ttm_cbot_reset() to authenticated;

-- Schedule: every 5 minutes. This copies the ENGINE_KEY from your existing engine schedule (ttm-engine-tick), so you do not need to remember it.
-- If it says "no engine schedule found", replace PASTE_ENGINE_KEY below with the same text as your ENGINE_KEY secret and run the second block instead.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;
do $do$
declare k text;
begin
  select substring(command from '"x-engine-key"\s*:\s*"([^"]+)"') into k from cron.job where jobname in ('ttm-engine-tick', 'ttm-lens-alerts', 'lens-alerts') and command like '%x-engine-key%' limit 1;
  if k is null or k = 'PASTE_ENGINE_KEY' then raise exception 'no engine schedule found: use the manual block below'; end if;
  begin perform cron.unschedule('ttm-cbot-tick'); exception when others then null; end;
  perform cron.schedule('ttm-cbot-tick', '*/5 * * * *', format($c$ select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/calls-bot', headers := jsonb_build_object('Content-Type', 'application/json', 'x-engine-key', %L), body := '{}'::jsonb) $c$, k));
end $do$;

-- MANUAL BLOCK (only if the block above failed): replace PASTE_ENGINE_KEY, select these lines and run them.
-- do $$ begin perform cron.unschedule('ttm-cbot-tick'); exception when others then null; end $$;
-- select cron.schedule('ttm-cbot-tick', '*/5 * * * *', $$
--   select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/calls-bot',
--     headers := '{"Content-Type":"application/json","x-engine-key":"PASTE_ENGINE_KEY"}'::jsonb, body := '{}'::jsonb) $$);
