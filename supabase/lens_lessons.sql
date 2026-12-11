-- TTM LENS video lessons: creates all 56 lessons in the TTM LENS Charting course, in order, free for everyone and HIDDEN until each has a video.
-- Run once in the Supabase SQL editor (safe to run again: it never duplicates a lesson). Run certificates.sql first.
-- Then put the videos in a public Cloudflare R2 bucket, and in Education -> Manage lessons -> "Fill in video links" paste the bucket's public address (or a list of file name + link).
-- Each lesson is switched on as soon as its ID is filled in.

-- direct video files (for example from a Cloudflare R2 bucket): the video value is the full https link to the .mp4
alter table public.ttm_lessons drop constraint if exists ttm_lessons_provider_check;
alter table public.ttm_lessons add constraint ttm_lessons_provider_check check (provider in ('youtube', 'stream', 'zoom', 'file'));
alter table public.ttm_lessons add column if not exists src text;
grant select (src) on public.ttm_lessons to authenticated;

insert into public.ttm_lessons (title, descr, category, provider, vid, min_tier, sort, published, course, src)
select v.title, v.descr, v.category, 'file', 'pending', 'free', v.sort, false, 'lens', v.src
from (values
 ('Chapter 1: Getting started', 'Open TTM LENS, search any coin or pick a category, and get your first chart on screen.', 'TTM LENS basics', 1, 'LENS_Chapter_1_quieter_music'),
 ('Timeframes', 'What each candle means and how to switch timeframes to see the bigger picture or the detail.', 'TTM LENS basics', 2, 'LENS_L1_Timeframes'),
 ('Basic drawing tools', 'The drawing tools on the left: trend lines, horizontal lines, Fibonacci and more.', 'TTM LENS basics', 3, 'LENS_L2_Basic_tools'),
 ('Chapter 2: Adding indicators', 'Open the Indicators list, tick what you want, and see TTM indicators like PVSRA candles and the TTM EMA cloud.', 'TTM LENS basics', 4, 'LENS_Chapter_2_quieter_music'),
 ('EMA: Exponential moving average', 'The EMA, or exponential moving average, is the most popular trend line in trading. It''s the average closing price over a set number of candles, with extra weight on the most recent ones.', 'Indicators: Moving averages and trend', 10, 'LENS_ind_ema'),
 ('SMA: Simple moving average', 'The SMA, or simple moving average, adds up the last set of closing prices and divides by the number of candles. Every candle counts equally.', 'Indicators: Moving averages and trend', 11, 'LENS_ind_sma'),
 ('HMA: Hull moving average', 'The Hull moving average is built to be smooth and fast at the same time. Most averages lag. The Hull cuts most of that lag out.', 'Indicators: Moving averages and trend', 12, 'LENS_ind_hma'),
 ('WMA: Weighted moving average', 'The weighted moving average gives the newest candle the biggest weight, and each older candle a little less.', 'Indicators: Moving averages and trend', 13, 'LENS_ind_wma'),
 ('SMA stack', 'The SMA stack draws six simple moving averages at once. The thirteen, twenty-one, fifty, one hundred, two hundred and three hundred.', 'Indicators: Moving averages and trend', 14, 'LENS_ind_smastack'),
 ('TTM EMA cloud and signals', 'The TTM EMA cloud shades the gap between a fast nine EMA, and a slower twenty-one EMA. It also adds three extra averages, and buy and sell signals.', 'Indicators: Moving averages and trend', 15, 'LENS_ind_ttmema'),
 ('Supertrend', 'The Supertrend is a trend following line that sits under price in an uptrend, and above price in a downtrend. It is built from the average true range.', 'Indicators: Moving averages and trend', 16, 'LENS_ind_st'),
 ('Ichimoku cloud', 'Ichimoku shows trend, momentum and support and resistance all on one chart. It looks busy at first, but only a few parts matter.', 'Indicators: Moving averages and trend', 17, 'LENS_ind_ichi'),
 ('Parabolic SAR', 'The Parabolic SAR plots a trail of dots above or below price. It''s designed to catch trends, and to tell you when they are ending.', 'Indicators: Moving averages and trend', 18, 'LENS_ind_psar'),
 ('ADX: Average directional index', 'The ADX measures how strong a trend is, not which way it''s going. It''s drawn in a pane below the chart.', 'Indicators: Moving averages and trend', 19, 'LENS_ind_adx'),
 ('RSI: Relative strength index', 'The RSI is a momentum oscillator. It moves between zero and one hundred, and shows how strong recent moves have been.', 'Indicators: Momentum and oscillators', 20, 'LENS_ind_rsi'),
 ('Stochastic RSI', 'The Stochastic RSI applies the stochastic formula to the RSI. The result is a faster oscillator, which reacts quickly to small changes.', 'Indicators: Momentum and oscillators', 21, 'LENS_ind_stochrsi'),
 ('MACD', 'The MACD shows the relationship between two moving averages, and the momentum behind a move.', 'Indicators: Momentum and oscillators', 22, 'LENS_ind_macd'),
 ('Stochastic oscillator', 'The Stochastic oscillator compares the latest close to the recent high and low range. It shows where price is within that range.', 'Indicators: Momentum and oscillators', 23, 'LENS_ind_stoch'),
 ('CCI: Commodity channel index', 'The CCI, or commodity channel index, measures how far price is from its average. It swings above and below zero.', 'Indicators: Momentum and oscillators', 24, 'LENS_ind_cci'),
 ('Williams %R', 'Williams percent R shows where the close sits within the recent high to low range. It''s a fast overbought and oversold tool.', 'Indicators: Momentum and oscillators', 25, 'LENS_ind_wr'),
 ('MFI: Money flow index', 'The money flow index is like the RSI, but it also uses volume. It shows buying and selling pressure.', 'Indicators: Momentum and oscillators', 26, 'LENS_ind_mfi'),
 ('Momentum', 'The momentum indicator is the simplest of all. It''s the current price minus the price a set number of candles ago.', 'Indicators: Momentum and oscillators', 27, 'LENS_ind_mom'),
 ('ROC: Rate of change', 'The rate of change shows the percentage change in price over a set number of candles.', 'Indicators: Momentum and oscillators', 28, 'LENS_ind_roc'),
 ('Smart Money Oscillator', 'The Smart Money Oscillator looks for large volume spikes that happen at short term lows and highs. Those can be signs of big players buying or selling.', 'Indicators: Momentum and oscillators', 29, 'LENS_ind_smo'),
 ('Trade with Confluence', 'Trade with Confluence combines a smoothed RSI and a volume weighted RSI, with exhaustion, divergence and reversal signals, all in one pane.', 'Indicators: Momentum and oscillators', 30, 'LENS_ind_rsic'),
 ('Fomo Finder', 'The Fomo Finder scores the market''s emotion from minus three to plus three. It uses the RSI, the five bar price move, and volume spikes.', 'Indicators: Momentum and oscillators', 31, 'LENS_ind_fomo'),
 ('Bollinger Bands', 'Bollinger Bands draw an envelope around price. A middle line, which is a twenty period average, with an upper and lower band set two standard deviations away.', 'Indicators: Volatility and channels', 32, 'LENS_ind_bb'),
 ('ATR: Average true range', 'The ATR, or average true range, measures how much price moves on average per candle. It''s volatility, in price units.', 'Indicators: Volatility and channels', 33, 'LENS_ind_atr'),
 ('Keltner Channels', 'Keltner Channels are a volatility envelope, like Bollinger Bands. They use an EMA for the middle line, and the ATR for the width.', 'Indicators: Volatility and channels', 34, 'LENS_ind_kel'),
 ('Donchian Channels', 'Donchian Channels plot the highest high and the lowest low over the last set of candles. It''s the classic breakout tool.', 'Indicators: Volatility and channels', 35, 'LENS_ind_don'),
 ('Volume Profile', 'Volume Profile shows how much volume traded at each price level, as horizontal bars on the side of the chart.', 'Indicators: Volume', 36, 'LENS_ind_vp'),
 ('VWAP', 'The VWAP is the average price for the day, weighted by volume. It resets at the start of each day.', 'Indicators: Volume', 37, 'LENS_ind_vwap'),
 ('Anchored VWAP and bands', 'The anchored VWAP is a volume weighted average price that starts from a point you choose, instead of the start of the day. It shows the average price paid by everyone since that point.', 'Indicators: Volume', 38, 'LENS_ind_avw'),
 ('OBV: On-balance volume', 'On balance volume keeps a running total of volume. It adds the volume on up candles, and subtracts it on down candles.', 'Indicators: Volume', 39, 'LENS_ind_obv'),
 ('PVSRA volume candles', 'PVSRA recolours your candles by volume. It highlights the candles where unusually big volume came in, which often shows where the big players are active.', 'Indicators: Volume', 40, 'LENS_ind_pvsra'),
 ('Market structure', 'Market structure marks the swing highs and lows, and labels them. Higher high, higher low, lower high, and lower low.', 'Indicators: Smart money and structure', 41, 'LENS_ind_ms'),
 ('Fair value gaps', 'A fair value gap is a three candle pattern where the first and third candles don''t overlap. That leaves a gap, where price moved too fast.', 'Indicators: Smart money and structure', 42, 'LENS_ind_fvg'),
 ('Order blocks', 'An order block is the last candle before a strong move. It marks an area where large orders may have been placed.', 'Indicators: Smart money and structure', 43, 'LENS_ind_ob'),
 ('Supply and demand zones', 'Supply and demand zones mark the areas where price turned sharply from a swing high, or a swing low. They show where large orders may be waiting.', 'Indicators: Smart money and structure', 44, 'LENS_ind_sd'),
 ('Chart patterns', 'TTM Chart Patterns finds classic patterns for you, such as triangles, wedges, and head and shoulders.', 'Indicators: Smart money and structure', 45, 'LENS_ind_pat'),
 ('Support and resistance', 'The support and resistance indicator draws horizontal levels, where price has turned many times in the past.', 'Indicators: Levels and sessions', 46, 'LENS_ind_sr'),
 ('Pivot points', 'Pivot points are support and resistance levels, calculated from the previous period''s high, low and close.', 'Indicators: Levels and sessions', 47, 'LENS_ind_piv'),
 ('Auto Fibonacci', 'Auto Fib finds the latest swing high and swing low, and draws Fibonacci levels for you.', 'Indicators: Levels and sessions', 48, 'LENS_ind_afib'),
 ('Key levels: opens and previous highs and lows', 'The key levels draw the open, and the previous high, low and close, for the day, the week, the month, the quarter, and the year.', 'Indicators: Levels and sessions', 49, 'LENS_ind_kl'),
 ('Session boxes', 'The session boxes shade the Asian, the UK, and the US trading sessions, and show the percentage move in each one.', 'Indicators: Levels and sessions', 50, 'LENS_ind_sess'),
 ('Monday high and low', 'The Monday high and low marks the range of Monday, on the current week. Many traders see it as the range for the week.', 'Indicators: Levels and sessions', 51, 'LENS_ind_mon'),
 ('Weekend high and low', 'The weekend high and low marks the range of the latest Saturday and Sunday.', 'Indicators: Levels and sessions', 52, 'LENS_ind_wkh'),
 ('Weekend shading', 'Weekend shading colours Saturday and Sunday on your chart. Crypto trades all weekend, but with lower volume.', 'Indicators: Levels and sessions', 53, 'LENS_ind_wknd'),
 ('CME gaps', 'The CME gap marks the gap between Friday''s close on the CME bitcoin futures, and Monday''s open. It only works for BTC, ETH, XRP and SOL.', 'Indicators: Levels and sessions', 54, 'LENS_ind_cme'),
 ('Moon cycle', 'The moon cycle marks the new moon, the first quarter, the full moon, and the last quarter, along the bottom of your chart.', 'Indicators: TTM cycles and extras', 55, 'LENS_ind_moon'),
 ('Eclipse cycles', 'The eclipse cycles indicator draws vertical lines on your chart for the lunar and solar eclipses. It uses the same data as the Eclipse screen in the terminal.', 'Indicators: TTM cycles and extras', 56, 'LENS_ind_eclipse'),
 ('Benner cycle', 'The Benner cycle is a famous chart from 1875, by Samuel Benner. It marks years of panic, good times, and hard times, drawn as a wave.', 'Indicators: TTM cycles and extras', 57, 'LENS_ind_benner'),
 ('TTM dashboard', 'The TTM dashboard is a small panel on your chart. It shows the current moon phase, and the EMA trend bias.', 'Indicators: TTM cycles and extras', 58, 'LENS_ind_dash'),
 ('Chapter 3: Indicator panes and alerts', 'Sub-panes like RSI and the TTM Confluence pane, and setting alerts when an indicator crosses.', 'TTM LENS basics', 200, 'LENS_Chapter_3_quieter_music'),
 ('Chapter 4: Your watchlist', 'Build a watchlist with live price and 24h change, and click any row to load its chart.', 'TTM LENS basics', 201, 'LENS_Chapter_4_quieter_music'),
 ('Chapter 5: Paper trading', 'Practise with simulated money on live prices: the trade ticket, market, limit and stop orders, leverage, take profit and stop loss.', 'TTM LENS basics', 202, 'LENS_Chapter_5_quieter_music')
) as v(title, descr, category, sort, src)
where not exists (select 1 from public.ttm_lessons x where x.src = v.src);
