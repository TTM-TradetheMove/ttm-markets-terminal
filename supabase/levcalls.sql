-- TTM Lev Calls: leveraged trade setups (long or short, ladder of entries, stop, up to 3 targets) posted from LENS.
-- Members open them on the Lev Calls page and copy them into their own TTM paper account: they type the margin they want to put
-- in, and the page works out the size, the liquidation price and a stop that sits safely above it (isolated margin, so the most
-- anyone can lose on a copy is the margin they entered). Simulated money only.
-- Access is the same as TTM Holds for now: admins and anyone with the Team switch/badge. Admins and the Team can post; everyone else can use the LENS Lev Call tool for their own planning but cannot post.
-- Run once in the Supabase SQL editor (after holds.sql). Safe to run again.

create table if not exists public.ttm_lev_calls (
  id bigserial primary key,
  sym text not null,                         -- ticker shown, e.g. BTC
  feed_sym text not null,                    -- Bybit perp symbol, e.g. BTCUSDT
  side text not null check (side in ('long','short')),
  entries jsonb not null default '[]',       -- [{"p": 98000, "pct": 50}, ...] pct = share of the margin, adds to 100
  sl numeric not null,
  tps jsonb not null default '[]',           -- [{"p": 104000, "pct": 50}, ...] pct = share of the position sold there, adds to 100
  max_lev numeric not null default 10,       -- the leverage TTM suggests (the copy page may lower it to keep the stop safe)
  thesis text not null default '',
  called_px numeric,
  status text not null default 'open' check (status in ('open','closed','cancelled')),
  result_note text not null default '',
  published boolean not null default true,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  posted_by uuid default auth.uid(),
  entry_type text not null default 'limit' check (entry_type in ('limit','market'))   -- market = members enter at the live price when they copy
);
alter table public.ttm_lev_calls add column if not exists entry_type text not null default 'limit';
alter table public.ttm_lev_calls add column if not exists announced boolean not null default false;
-- 'lev' = TTM Lev Calls (USDT-margined). 'coinm' = TTM Coin-M Calls (coin-margined), same table, its own page (levcalls/index.html?p=coinm) and tile.
alter table public.ttm_lev_calls add column if not exists product text not null default 'lev';   -- the new-call phone alert has gone out
alter table public.ttm_lev_calls add column if not exists posted_by uuid default auth.uid();
create index if not exists ttm_lev_calls_idx on public.ttm_lev_calls (published, status, created_at desc);

-- who copied what (so you can see how many members copied each call, and so nobody copies the same call twice by accident)
create table if not exists public.ttm_lev_copies (
  id bigserial primary key,
  call_id bigint not null references public.ttm_lev_calls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid,
  margin numeric not null,
  lev numeric not null,
  sl_adjusted boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ttm_lev_copies_idx on public.ttm_lev_copies (call_id, user_id);

alter table public.ttm_lev_calls enable row level security;
alter table public.ttm_lev_copies enable row level security;

drop policy if exists levc_read on public.ttm_lev_calls;
create policy levc_read on public.ttm_lev_calls for select using (public.ttm_holds_ok() and (published or public.ttm_holds_admin()));
drop policy if exists levc_ins on public.ttm_lev_calls;
create policy levc_ins on public.ttm_lev_calls for insert with check (public.ttm_holds_ok());
drop policy if exists levc_upd on public.ttm_lev_calls;
create policy levc_upd on public.ttm_lev_calls for update using (public.ttm_holds_admin() or (public.ttm_holds_ok() and posted_by = auth.uid())) with check (public.ttm_holds_admin() or (public.ttm_holds_ok() and posted_by = auth.uid()));
drop policy if exists levc_del on public.ttm_lev_calls;
create policy levc_del on public.ttm_lev_calls for delete using (public.ttm_holds_admin() or (public.ttm_holds_ok() and posted_by = auth.uid()));

drop policy if exists levcp_read on public.ttm_lev_copies;
create policy levcp_read on public.ttm_lev_copies for select using (user_id = auth.uid() or public.ttm_holds_admin());
drop policy if exists levcp_ins on public.ttm_lev_copies;
create policy levcp_ins on public.ttm_lev_copies for insert with check (user_id = auth.uid() and public.ttm_holds_ok());

grant select, insert, update, delete on public.ttm_lev_calls to authenticated;
grant select, insert on public.ttm_lev_copies to authenticated;
grant usage, select on sequence public.ttm_lev_calls_id_seq to authenticated;
grant usage, select on sequence public.ttm_lev_copies_id_seq to authenticated;

-- ---- call updates: "TP1 hit, move your stop to entry", notes, stop hit, closed. Everyone who copied the call gets a phone alert. ----
-- Deploy the levcalls-watch function (supabase/functions/levcalls-watch/index.ts, Verify JWT off) so the alerts go out.
create table if not exists public.ttm_lev_updates (
  id bigserial primary key,
  call_id bigint not null references public.ttm_lev_calls(id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null default 'note' check (kind in ('tp1','tp2','tp3','note','sl','closed')),
  text text not null default '',
  notified boolean not null default false,
  posted_by uuid default auth.uid()
);
create index if not exists ttm_lev_updates_idx on public.ttm_lev_updates (call_id, at desc);
alter table public.ttm_lev_updates enable row level security;
drop policy if exists levu_read on public.ttm_lev_updates;
create policy levu_read on public.ttm_lev_updates for select using (public.ttm_holds_ok());
drop policy if exists levu_ins on public.ttm_lev_updates;
create policy levu_ins on public.ttm_lev_updates for insert with check (
  public.ttm_holds_admin() or (public.ttm_holds_ok() and exists (select 1 from public.ttm_lev_calls c where c.id = call_id and c.posted_by = auth.uid())));
grant select, insert on public.ttm_lev_updates to authenticated;
grant usage, select on sequence public.ttm_lev_updates_id_seq to authenticated;

-- ---- automatic checking (every 5 minutes): the levcalls-watch function compares price with each OPEN call, posts TP1/TP2/TP3 hit, stop hit,
-- "back at entry after TP1" and "all targets hit" updates by itself, closes the call and sends the phone alert to everyone who copied it.
-- It also catches up on calls that are already open. Deploy the function first (needs the ENGINE_KEY secret, the same one holds-watch uses).
alter table public.ttm_lev_calls add column if not exists entered_at timestamptz;   -- when price first reached the first entry (limit calls)
alter table public.ttm_lev_calls add column if not exists tp_hit int not null default 0;   -- highest target reached so far
alter table public.ttm_lev_calls add column if not exists last_chk timestamptz;   -- how far the watcher has checked
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;
do $do$
declare k text;
begin
  select substring(command from '"x-engine-key"\s*:\s*"([^"]+)"') into k from cron.job where jobname in ('ttm-engine-tick', 'ttm-lens-alerts', 'lens-alerts', 'ttm-cbot-tick', 'ttm-holds-watch') and command like '%x-engine-key%' limit 1;
  if k is null or k = 'PASTE_ENGINE_KEY' then raise notice 'no engine schedule found, so the 5-minute schedule was skipped. Tables are set up. Use the manual block below for the schedule.'; return; end if;
  begin perform cron.unschedule('ttm-levcalls-watch'); exception when others then null; end;
  perform cron.schedule('ttm-levcalls-watch', '*/5 * * * *', format($c$ select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/levcalls-watch', headers := jsonb_build_object('Content-Type', 'application/json', 'x-engine-key', %L), body := '{}'::jsonb) $c$, k));
end $do$;
-- MANUAL BLOCK (only if the block above failed): replace PASTE_ENGINE_KEY, select these lines and run them.
-- select cron.schedule('ttm-levcalls-watch', '*/5 * * * *', $$
--   select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/levcalls-watch',
--     headers := '{"Content-Type":"application/json","x-engine-key":"PASTE_ENGINE_KEY"}'::jsonb, body := '{}'::jsonb) $$);
