-- Phone announcements: Who's Been Building (Pro) and TTM Education (everyone).
-- Audience: 'admin' = just you, 'pro' = Pro members + you, 'all' = everyone with phone alerts on.
-- iPhone shows text only (no picture), so the plan is in the title. Android shows the picture too.
-- Send after the site has deployed (the pictures need to be live).

-- STEP 1: send both to just you as a test. Run this alone first.
insert into public.ttm_announce (title, body, url, audience, image) values
 ('🏗️ New for Pro: Who''s Been Building', 'TTM ranked the top 100 tokens by what they actually built in the bear market. A build score out of 100 and a one-page report for each.', './crypto/index.html#building', 'admin', 'https://ttm.markets/img/announce/whos-building.png'),
 ('🎓 TTM Education is live', 'Short video lessons on TTM LENS, the TTM Terminal and TTM Pills. Start with the tour, then pick a topic. Most lessons are free.', './crypto/index.html#education', 'admin', 'https://ttm.markets/img/announce/ttm-education.png');

-- STEP 2: when the tests look right, send for real. Run this separately, once (it cannot be unsent).
-- Who's Been Building goes to Pro members only; Education goes to everyone with alerts on.
-- insert into public.ttm_announce (title, body, url, audience, image) values
--  ('🏗️ New for Pro: Who''s Been Building', 'TTM ranked the top 100 tokens by what they actually built in the bear market. A build score out of 100 and a one-page report for each.', './crypto/index.html#building', 'pro', 'https://ttm.markets/img/announce/whos-building.png'),
--  ('🎓 TTM Education is live', 'Short video lessons on TTM LENS, the TTM Terminal and TTM Pills. Start with the tour, then pick a topic. Most lessons are free.', './crypto/index.html#education', 'all', 'https://ttm.markets/img/announce/ttm-education.png');
