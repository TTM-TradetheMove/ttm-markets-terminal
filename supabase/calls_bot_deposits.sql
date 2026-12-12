-- Calls bot: a log of cash you add to (or take out of) the Bitget bot account, so live returns are measured fairly.
-- Run once in the Supabase SQL editor. Then add each deposit in Engine > Calls bot > Live > "Cash you added or took out".
alter table public.ttm_cbot_config add column if not exists live_deposits jsonb not null default '[]'::jsonb;
grant update (live_deposits) on public.ttm_cbot_config to authenticated;
