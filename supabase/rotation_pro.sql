-- Crypto Rotation: from Team / in development to a Pro feature, and tell people.
-- STEP 0: make it a Pro feature (replaces the Team-only setting saved from the Admin grid). Run once.
update public.ttm_settings
   set value = jsonb_set(coalesce(value, '{}'::jsonb), '{c:cryptorotation}', '["pro"]'::jsonb, true)
 where key = 'access';

-- STEP 1: test the phone alert on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('🔄 Crypto Rotation is now live for Pro', 'See which crypto sectors are leading Bitcoin, which are turning up early, and where we are in the rotation cycle. Now open to Pro members.', './crypto/index.html#cryptorotation', 'admin');

-- STEP 2: when the test looks right, send to Pro members. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('🔄 Crypto Rotation is now live for Pro', 'See which crypto sectors are leading Bitcoin, which are turning up early, and where we are in the rotation cycle. Now open to Pro members.', './crypto/index.html#cryptorotation', 'pro');
