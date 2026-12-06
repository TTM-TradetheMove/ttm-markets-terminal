-- Whale Score: make it a Pro feature and tell people.
-- STEP 0: make it a Pro feature (replaces any setting saved from the Admin grid). Run once.
update public.ttm_settings
   set value = jsonb_set(coalesce(value, '{}'::jsonb), '{c:whalescore}', '["pro"]'::jsonb, true)
 where key = 'access';

-- STEP 1: test the phone alert on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('🐋 Whale Score is now live for Pro', 'A 0 to 100 reading of whale activity with a playable timeline and a backtest against past cycle highs and lows. Now open to Pro members.', './crypto/index.html#whalescore', 'admin');

-- STEP 2: when the test looks right, send to Pro members. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('🐋 Whale Score is now live for Pro', 'A 0 to 100 reading of whale activity with a playable timeline and a backtest against past cycle highs and lows. Now open to Pro members.', './crypto/index.html#whalescore', 'pro');
