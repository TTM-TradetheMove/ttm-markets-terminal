-- Phone announcement: more indicators on TTM LENS (Stoch RSI, MACD, Bollinger, ATR, Supertrend, Ichimoku, Volume Profile, Open Interest, Funding),
-- editable settings, indicator alerts and Compare. Tapping it opens LENS.
-- Audience: 'admin' = just you (test first), 'all' = everyone with phone alerts on. Send after the site has deployed.

-- STEP 1: test on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('📈 More indicators on TTM LENS', 'New: Stoch RSI, MACD, Bollinger Bands, ATR, Supertrend, Ichimoku, Volume Profile, Open Interest and Funding. Plus editable settings, indicator alerts and Compare v BTC.', './crypto/index.html#ttmcharts', 'admin');

-- STEP 2: when the test looks right, send to everyone with alerts on. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('📈 More indicators on TTM LENS', 'New: Stoch RSI, MACD, Bollinger Bands, ATR, Supertrend, Ichimoku, Volume Profile, Open Interest and Funding. Plus editable settings, indicator alerts and Compare v BTC.', './crypto/index.html#ttmcharts', 'all');
