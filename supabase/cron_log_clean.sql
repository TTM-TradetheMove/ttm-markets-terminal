-- Trims the scheduled-job run log. Safe to run more than once; it only deletes records of past runs.
-- cron.job_run_details is the biggest thing in the database (52 MB of 95 MB) because every job run adds a row and nothing removes them.
-- That constant writing is a likely cause of the Supabase "Disk IO Budget" warning.

-- 1) clear the old rows now
delete from cron.job_run_details where end_time < now() - interval '2 hours';

-- 2) keep it trimmed: every 30 minutes, drop run records older than 2 hours
do $$ begin perform cron.unschedule('ttm-cron-log-clean'); exception when others then null; end $$;
select cron.schedule('ttm-cron-log-clean', '*/30 * * * *', $$ delete from cron.job_run_details where end_time < now() - interval '2 hours' $$);

-- 3) look at what is scheduled and how often (read-only). Anything that runs every minute is worth a second look.
select jobid, jobname, schedule, active from cron.job order by jobid;
