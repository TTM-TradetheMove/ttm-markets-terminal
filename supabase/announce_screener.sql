-- Phone announcement: the TradFi Stock Screener is now live for Pro members. Tapping it opens the screener.
-- Audience: 'admin' = just you (test first), 'pro' = Pro members plus you. Send after the site has deployed and you have ticked Pro for it in Admin > Access.

-- STEP 1: test on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('📊 New for Pro: Stock Screener', 'US stocks scored on profit, cash, stability, value and growth from their latest filings. Filter, sort and tap any ticker to open it in TTM LENS. Now live in TradFi for Pro members.', './tradfi/index.html#screener', 'admin');

-- STEP 2: when the test looks right, send to Pro members. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('📊 New for Pro: Stock Screener', 'US stocks scored on profit, cash, stability, value and growth from their latest filings. Filter, sort and tap any ticker to open it in TTM LENS. Now live in TradFi for Pro members.', './tradfi/index.html#screener', 'pro');
