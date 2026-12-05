-- Phone announcement: TTM Holds is coming soon (Pro members).
-- Tapping it opens the Holds page, which tells non-team members it is coming soon.
-- Audience: 'admin' = just you (test first), 'pro' = Pro members plus you, 'all' = everyone with phone alerts on.

-- STEP 1: test on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('TTM Holds is coming soon', 'Long-term calls for months and years, with the zone, stop and targets, and phone alerts when you follow one. Coming soon to Pro members.', './holds/index.html', 'admin');

-- STEP 2: when the test looks right, send to Pro members. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('TTM Holds is coming soon', 'Long-term calls for months and years, with the zone, stop and targets, and phone alerts when you follow one. Coming soon to Pro members.', './holds/index.html', 'pro');
