-- TTM Calls bot: separate LIVE risk per trade. Run once in the Supabase SQL editor, then redeploy the calls-bot function (paste supabase/functions/calls-bot/index.ts). Safe to run again.
-- live_risk_pct empty = live trades risk the same % as the paper account (today's behaviour). A number = live risk per trade, in % of your real Bitget balance, used with "Auto: match my Bitget balance".
alter table public.ttm_cbot_config add column if not exists live_risk_pct numeric;
alter table public.ttm_cbot_config drop constraint if exists ttm_cbot_live_risk_chk;
alter table public.ttm_cbot_config add constraint ttm_cbot_live_risk_chk check (live_risk_pct is null or (live_risk_pct >= 0.1 and live_risk_pct <= 10));
grant update (live_risk_pct) on public.ttm_cbot_config to authenticated;
notify pgrst, 'reload schema';
