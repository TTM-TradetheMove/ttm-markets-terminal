-- TTM LENS closed-app alerts (indicator alerts on watched coins + drawing alerts), checked on the server every 2 minutes.
-- 1) Deploy the edge function "lens-alerts" (supabase/functions/lens-alerts/index.ts and calc.ts) with Verify JWT OFF.
--    It uses the ENGINE_KEY secret you already set for engine-tick and tradfi-watch.
-- 2) Replace PASTE_ENGINE_KEY below with the same text as that ENGINE_KEY secret, then run this whole block once in the SQL editor. Safe to run again.
-- Phone alerts themselves still go out through the ttm_my_alerts webhook you already have (supabase/my_alerts.sql + push.sql).

create table if not exists public.ttm_lens_fired (
  user_id uuid not null,
  ukey    text not null,
  ts      timestamptz not null default now(),
  primary key (user_id, ukey)
);
alter table public.ttm_lens_fired enable row level security;
revoke all on public.ttm_lens_fired from anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net;
do $$ begin perform cron.unschedule('ttm-lens-alerts'); exception when others then null; end $$;
select cron.schedule('ttm-lens-alerts', '*/2 * * * *', $$
  select net.http_post(url := 'https://zqolxnufjsseylzgfztz.supabase.co/functions/v1/lens-alerts',
    headers := '{"Content-Type":"application/json","x-engine-key":"PASTE_ENGINE_KEY"}'::jsonb, body := '{}'::jsonb,
    timeout_milliseconds := 110000) $$);
-- tidy: repeating-alert records older than 30 days (one-time drawing alerts "ttmd-srv-<id>" are kept so they can never fire twice)
do $$ begin perform cron.unschedule('ttm-lens-fired-clean'); exception when others then null; end $$;
select cron.schedule('ttm-lens-fired-clean', '23 3 * * *', $$ delete from public.ttm_lens_fired where ts < now() - interval '30 days' and ukey !~ '^ttmd-srv-[a-z0-9]+$' $$);
select jobname, schedule, active from cron.job where jobname in ('ttm-lens-alerts', 'ttm-lens-fired-clean');

-- Check it is working (run separately): the function replies with counts; look at recent runs here.
-- select j.jobname, d.status, d.return_message, d.start_time from cron.job_run_details d join cron.job j using (jobid) where j.jobname = 'ttm-lens-alerts' order by d.start_time desc limit 5;
-- select * from net._http_response order by created desc limit 3;
