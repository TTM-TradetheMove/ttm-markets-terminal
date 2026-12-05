-- Phone announcement: the three Setups sections (TTM Holds, TTM Lev Calls, TTM Coin-M Calls).
-- Taps open the home page where the Setups row sits. Audience: 'admin' = just you, 'all' = everyone with phone alerts on.

-- STEP 1: test on just yourself. Run this alone first.
insert into public.ttm_announce (title, body, url, audience) values
 ('New: TTM Holds, Lev Calls and Coin-M Calls', 'Three new Setups sections are being tested with the TTM team: long-term Holds, and leveraged Lev Calls and Coin-M Calls you copy into your trade tracker with your own margin, liquidation price and a safe stop. Want them on your plan? Let us know. Education only, not financial advice.', './index.html', 'admin');

-- STEP 2: when the test looks right, send to everyone. Run this separately, once.
-- insert into public.ttm_announce (title, body, url, audience) values
--  ('New: TTM Holds, Lev Calls and Coin-M Calls', 'Three new Setups sections are being tested with the TTM team: long-term Holds, and leveraged Lev Calls and Coin-M Calls you copy into your trade tracker with your own margin, liquidation price and a safe stop. Want them on your plan? Let us know. Education only, not financial advice.', './index.html', 'all');
