# TTM lower-timeframe calls: backtest (maker costs)

Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. Costs 0.02% fee + 0.00% slippage per side. Account test: $1000 start, 4% risk per trade, 5x max leverage, shared balance across coins.

**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. 'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.

| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |
|---|---|---|---|---|---|---|---|---|---|---|
| breakout | 30m | **Holds up** | 577 | 82 | 0.07 | 1.39 | 68% | +169% | 77% | -0.02 |
| rangefade | 2h | **Marginal** | 895 | 40 | 0.06 | 1.10 | 68% | -78% | 98% | 0.04 |
| trendpull | 2h | **Marginal** | 652 | 53 | 0.05 | 1.10 | 55% | -49% | 85% | 0.03 |
| trendpull | 15m | **Marginal** | 402 | 64 | 0.02 | 1.06 | 68% | -60% | 83% | 0.01 |
| trendpull | 30m | **Does not hold up** | 187 | 58 | -0.00 | 1.00 | 48% | -44% | 65% | 0.02 |
| bbfade | 1h | **Does not hold up** | 6524 | 56 | -0.02 | 0.96 | 36% | -100% | 103% | -0.02 |
| bbfade | 2h | **Does not hold up** | 3305 | 56 | -0.02 | 0.96 | 36% | -100% | 100% | -0.02 |
| breakout | 1h | **Does not hold up** | 2061 | 50 | -0.02 | 0.96 | 45% | -100% | 100% | 0.07 |
| bbfade | 15m | **Does not hold up** | 2326 | 79 | -0.02 | 0.89 | 14% | -100% | 100% | -0.03 |
| rangefade | 1h | **Does not hold up** | 1760 | 37 | -0.04 | 0.93 | 45% | -100% | 100% | 0.04 |
| trendpull | 1h | **Does not hold up** | 2353 | 48 | -0.06 | 0.89 | 32% | -100% | 100% | 0.02 |
| bbfade | 30m | **Does not hold up** | 897 | 60 | -0.09 | 0.79 | 9% | -100% | 100% | 0.01 |
| breakout | 15m | **Does not hold up** | 1080 | 46 | -0.09 | 0.84 | 36% | -100% | 100% | 0.02 |
| breakout | 2h | **Does not hold up** | 1514 | 45 | -0.12 | 0.79 | 9% | -100% | 100% | 0.13 |
| rangefade | 15m | **Too few trades to judge** | 129 | 48 | 0.14 | 1.26 | 54% | +84% | 32% | -0.02 |
| rangefade | 30m | **Too few trades to judge** | 92 | 47 | 0.09 | 1.16 | 60% | +4% | 61% | -0.06 |

## Settings chosen (first 60% of the data)

| Strategy | Timeframe | Settings | Targets (ATR or box) |
|---|---|---|---|
| bbfade | 15m | slm=3.0, tpset=B | 0.75, 1.25, 2 |
| trendpull | 15m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 15m | slm=1.5, tpset=C, adx=22, n=20 | 1.5, 2.5, 4 |
| rangefade | 15m | n=40, rw=6.0, adx=20, tpset=box | range mid / 75% / edge |
| bbfade | 30m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 30m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 30m | slm=2.5, tpset=B, adx=22, n=40 | 0.75, 1.25, 2 |
| rangefade | 30m | n=40, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 1h | slm=2.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 1h | slm=1.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 1h | slm=1.5, tpset=C, adx=28, n=40 | 1.5, 2.5, 4 |
| rangefade | 1h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 2h | slm=2.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 2h | slm=1.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 2h | slm=1.5, tpset=C, adx=22, n=40 | 1.5, 2.5, 4 |
| rangefade | 2h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |

## breakout on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| LDO | 21 | 95 | 0.27 | 6.58 |
| UNI | 22 | 91 | 0.26 | 3.78 |
| SUI | 30 | 93 | 0.21 | 4.15 |
| SOL | 27 | 93 | 0.21 | 3.76 |
| ICP | 27 | 93 | 0.20 | 3.70 |
| DOGE | 25 | 92 | 0.19 | 3.27 |
| DOT | 24 | 92 | 0.14 | 2.68 |
| OP | 21 | 86 | 0.13 | 1.87 |
| LINK | 23 | 87 | 0.12 | 1.91 |
| FET | 25 | 84 | 0.11 | 1.69 |
| XRP | 23 | 87 | 0.11 | 1.84 |
| ADA | 30 | 83 | 0.06 | 1.38 |
| AAVE | 26 | 85 | 0.04 | 1.25 |
| NEAR | 29 | 79 | 0.01 | 1.05 |
| XLM | 27 | 81 | 0.01 | 1.04 |
| AVAX | 26 | 77 | -0.02 | 0.90 |
| JUP | 32 | 72 | -0.02 | 0.92 |
| ARB | 26 | 73 | -0.03 | 0.90 |
| ETH | 30 | 73 | -0.05 | 0.81 |
| BTC | 26 | 69 | -0.08 | 0.74 |
| APT | 30 | 70 | -0.09 | 0.72 |
| INJ | 27 | 70 | -0.09 | 0.71 |

## rangefade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| UNI | 38 | 50 | 0.48 | 1.94 |
| INJ | 50 | 50 | 0.42 | 1.84 |
| AVAX | 44 | 48 | 0.33 | 1.62 |
| AAVE | 43 | 49 | 0.32 | 1.62 |
| DOGE | 29 | 45 | 0.20 | 1.35 |
| LINK | 45 | 44 | 0.19 | 1.34 |
| ETH | 34 | 47 | 0.18 | 1.34 |
| LDO | 54 | 48 | 0.12 | 1.24 |
| SUI | 32 | 44 | 0.11 | 1.20 |
| ICP | 45 | 42 | 0.08 | 1.13 |
| OP | 34 | 35 | 0.07 | 1.11 |
| XRP | 34 | 38 | 0.03 | 1.05 |
| FET | 37 | 35 | 0.02 | 1.03 |
| DOT | 44 | 41 | 0.01 | 1.01 |
| ARB | 45 | 38 | 0.00 | 1.01 |
| NEAR | 46 | 41 | -0.03 | 0.94 |
| XLM | 43 | 35 | -0.10 | 0.84 |
| BTC | 35 | 31 | -0.12 | 0.83 |
| JUP | 48 | 33 | -0.18 | 0.74 |
| SOL | 35 | 31 | -0.20 | 0.72 |
| APT | 46 | 26 | -0.28 | 0.63 |
| ADA | 34 | 29 | -0.34 | 0.52 |

## trendpull on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| ETH | 25 | 76 | 0.56 | 3.29 |
| ICP | 31 | 74 | 0.36 | 2.36 |
| APT | 28 | 61 | 0.34 | 1.84 |
| BTC | 33 | 61 | 0.25 | 1.61 |
| XRP | 31 | 58 | 0.22 | 1.52 |
| ADA | 34 | 56 | 0.12 | 1.27 |
| ARB | 30 | 53 | 0.11 | 1.24 |
| INJ | 29 | 59 | 0.09 | 1.21 |
| SUI | 28 | 54 | 0.06 | 1.12 |
| NEAR | 30 | 50 | 0.04 | 1.08 |
| SOL | 30 | 53 | 0.03 | 1.06 |
| LINK | 24 | 50 | 0.02 | 1.04 |
| DOGE | 32 | 47 | -0.01 | 0.98 |
| FET | 32 | 50 | -0.01 | 0.98 |
| OP | 32 | 56 | -0.02 | 0.96 |
| JUP | 31 | 45 | -0.11 | 0.79 |
| XLM | 29 | 48 | -0.12 | 0.77 |
| AVAX | 26 | 50 | -0.13 | 0.74 |
| UNI | 27 | 33 | -0.14 | 0.79 |
| DOT | 27 | 41 | -0.17 | 0.72 |
| LDO | 35 | 40 | -0.19 | 0.69 |
| AAVE | 28 | 43 | -0.25 | 0.56 |

## trendpull on 15m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| DOT | 15 | 73 | 0.22 | 1.81 |
| NEAR | 19 | 79 | 0.22 | 2.04 |
| DOGE | 14 | 71 | 0.20 | 1.68 |
| SUI | 23 | 70 | 0.17 | 1.53 |
| XRP | 14 | 79 | 0.15 | 1.68 |
| FET | 15 | 67 | 0.12 | 1.35 |
| LINK | 22 | 73 | 0.09 | 1.32 |
| APT | 21 | 62 | 0.07 | 1.19 |
| AAVE | 21 | 62 | 0.06 | 1.19 |
| ICP | 16 | 69 | 0.06 | 1.18 |
| UNI | 24 | 67 | 0.04 | 1.12 |
| INJ | 19 | 68 | 0.04 | 1.12 |
| ETH | 16 | 69 | 0.03 | 1.10 |
| JUP | 18 | 61 | 0.03 | 1.07 |
| LDO | 18 | 61 | 0.00 | 1.01 |
| SOL | 17 | 59 | -0.01 | 0.98 |
| ADA | 22 | 59 | -0.02 | 0.96 |
| BTC | 14 | 57 | -0.06 | 0.86 |
| ARB | 22 | 59 | -0.09 | 0.77 |
| AVAX | 16 | 50 | -0.18 | 0.66 |
| XLM | 16 | 56 | -0.23 | 0.50 |
| OP | 20 | 35 | -0.41 | 0.35 |
