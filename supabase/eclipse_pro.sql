-- Eclipse: from Coming soon to a Pro feature, and tell people.
-- Run STEP 0 once (it changes the live access setting), then STEP 1 to test the phone alert on yourself, then STEP 2 to send it to Pro members.

-- STEP 0: make Eclipse a Pro feature (this replaces the Coming soon setting saved from the Admin grid).
update public.ttm_settings
   set value = jsonb_set(coalesce(value, '{}'::jsonb), '{c:lunacycles}', '["pro"]'::jsonb, true)
 where key = 'access';

-- STEP 1: test on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('🌑 Eclipse is now live for Pro', 'Bitcoin against the eclipse cycles: how price behaved around past solar and lunar eclipses, which phase we are in now, and the next dates. Now open to Pro members.', './crypto/index.html#lunacycles', 'admin');

-- STEP 2: when the test looks right, send to Pro members. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('🌑 Eclipse is now live for Pro', 'Bitcoin against the eclipse cycles: how price behaved around past solar and lunar eclipses, which phase we are in now, and the next dates. Now open to Pro members.', './crypto/index.html#lunacycles', 'pro');
