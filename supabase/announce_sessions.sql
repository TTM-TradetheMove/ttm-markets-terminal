-- TTM Sessions: tell members it is live.
-- STEP 1: test on just yourself (run this alone first).
insert into public.ttm_announce (title, body, url, audience) values
 ('📅 Book a Zoom with TTM', 'TTM Sessions is live. Pick a free time on the calendar for a 1:1 Zoom, or join group sessions and special events. Open to every member.', './sessions/index.html', 'admin');

-- STEP 2: when the test looks right, send to all members. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('📅 Book a Zoom with TTM', 'TTM Sessions is live. Pick a free time on the calendar for a 1:1 Zoom, or join group sessions and special events. Open to every member.', './sessions/index.html', 'all');
