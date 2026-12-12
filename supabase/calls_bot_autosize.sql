-- Calls bot: optional AUTO SIZE for live orders. Run once in the Supabase SQL editor.
-- On: live size = your real Bitget equity divided by the paper account (about 3.5% when the paper account is $3,000 and Bitget holds about $104),
-- so each live trade risks the same percentage of your real balance as the paper trade does. It grows as you add money or win, and the daily loss limit follows.
-- Off (the default): live size stays "live_scale_pct" percent of the paper trade, as now.
alter table public.ttm_cbot_config add column if not exists live_auto_scale boolean not null default false;
grant update (live_auto_scale) on public.ttm_cbot_config to authenticated;
-- To switch it on:  update public.ttm_cbot_config set live_auto_scale = true where id = 1;
