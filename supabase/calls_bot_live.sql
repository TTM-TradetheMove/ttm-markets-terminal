-- TTM Calls bot: Bitget order layer, DRY-RUN ONLY for now. Run once in the Supabase SQL editor after calls_bot.sql. Safe to run again.
-- Dry run = every time the paper bot opens, scales out of, or closes a trade, it also writes down the exact order it WOULD send to Bitget
-- (a scaled-down copy of the paper trade). Nothing is sent anywhere, no exchange keys are used. Real ordering is a later step ('live' is not allowed yet).
alter table public.ttm_cbot_config add column if not exists live_mode text not null default 'off';
alter table public.ttm_cbot_config add column if not exists live_scale_pct numeric not null default 10;     -- live size as a % of the paper trade (10 = one tenth)
alter table public.ttm_cbot_config add column if not exists live_max_open int not null default 2;
alter table public.ttm_cbot_config add column if not exists live_daily_loss_pct numeric not null default 2;  -- stop live trading for the day when the paper trades closed today lose this % of the start balance
alter table public.ttm_cbot_config add column if not exists live_pairs text[] not null default '{}';        -- only these tickers may produce live orders
alter table public.ttm_cbot_config add column if not exists live_halt boolean not null default false;
alter table public.ttm_cbot_config add column if not exists live_halt_reason text;

create table if not exists public.ttm_cbot_orders (
  id bigserial primary key, ts timestamptz not null default now(),
  pos_id bigint, pair text, side text,
  action text,            -- entry, tp1, tp2, tp3, close
  qty_pct numeric,        -- share of the live position this order covers (entry = 100, tp1 = 40 ...)
  price numeric, notional numeric,   -- notional = live size of the whole position in USDT
  sl numeric,             -- stop to place with the entry (entry orders), or new stop
  mode text, status text, note text  -- status: dry | blocked
);
create index if not exists ttm_cbot_ord_idx on public.ttm_cbot_orders (ts desc);
alter table public.ttm_cbot_orders enable row level security;
drop policy if exists p_cb_ord_sel on public.ttm_cbot_orders;
create policy p_cb_ord_sel on public.ttm_cbot_orders for select using (public.ttm_is_tester());
revoke all on public.ttm_cbot_orders from anon, authenticated;
grant select on public.ttm_cbot_orders to authenticated;
grant update (live_mode, live_scale_pct, live_max_open, live_daily_loss_pct, live_pairs, live_halt) on public.ttm_cbot_config to authenticated;
grant usage, select on all sequences in schema public to service_role;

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
  if new.live_mode not in ('off','dry') then raise exception 'live mode must be off or dry (real orders are not enabled yet)'; end if;
  if new.live_scale_pct <= 0 or new.live_scale_pct > 100 then raise exception 'live size must be 0.1 to 100 percent of the paper trade'; end if;
  if new.live_max_open < 1 or new.live_max_open > 5 then raise exception 'live max open trades must be 1 to 5'; end if;
  if new.live_daily_loss_pct < 0.5 or new.live_daily_loss_pct > 10 then raise exception 'daily loss limit must be 0.5 to 10'; end if;
  if new.live_pairs is null then new.live_pairs := '{}'; end if;
  foreach p in array new.live_pairs loop
    if p !~ '^[A-Z0-9]{2,20}USDT$' then raise exception 'bad live ticker %', p; end if;
  end loop;
  return new;
end $$;
notify pgrst, 'reload schema';
