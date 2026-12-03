-- TTM: phone alert log (what was sent and how many devices it reached). Admin only. Run once in Supabase SQL Editor. Safe to run again.
create table if not exists public.ttm_alert_log (
  id bigint generated always as identity primary key,
  ts timestamptz not null default now(),
  kind text,            -- realized, brief, cycle, chat, session...
  title text,
  devices int not null default 0,   -- devices it was aimed at (after members who switched this alert off)
  sent int not null default 0,      -- accepted by the phone's push service
  failed int not null default 0,    -- push service refused it (temporary)
  dead int not null default 0,      -- device no longer registered (removed automatically)
  muted int not null default 0      -- devices skipped because the member switched this alert off
);
create index if not exists ttm_alert_log_ts on public.ttm_alert_log (ts desc);
alter table public.ttm_alert_log enable row level security;
drop policy if exists p_al_sel on public.ttm_alert_log;
create policy p_al_sel on public.ttm_alert_log for select to authenticated using (public.ttm_is_admin());
revoke all on public.ttm_alert_log from anon, authenticated;
grant select on public.ttm_alert_log to authenticated;
notify pgrst, 'reload schema';
