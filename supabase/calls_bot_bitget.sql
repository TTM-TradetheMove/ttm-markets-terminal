-- TTM Calls bot: lets the order layer send REAL orders to Bitget (mode 'live'). Run once in the Supabase SQL editor, after calls_bot_live.sql. Safe to run again.
-- Real orders also need three secrets on the calls-bot function (BITGET_API_KEY, BITGET_SECRET_KEY, BITGET_PASSPHRASE). Without them nothing is ever sent.
alter table public.ttm_cbot_orders add column if not exists ex jsonb;     -- Bitget order ids for the trade (stop, take-profits), used to move the stop and clean up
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
  if new.live_mode not in ('off','dry','live') then raise exception 'live mode must be off, dry or live'; end if;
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
