# TTM lower-timeframe calls: backtest (maker costs)

Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. Costs 0.02% fee + 0.00% slippage per side. Account test: $1000 start, 4% risk per trade, 5x max leverage, shared balance across coins.

**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. 'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.

| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |
|---|---|---|---|---|---|---|---|---|---|---|
| rangefade | 2h | **Marginal** | 874 | 41 | 0.06 | 1.09 | 64% | -77% | 98% | 0.05 |
| trendpull | 2h | **Marginal** | 645 | 52 | 0.04 | 1.09 | 64% | -55% | 85% | 0.04 |
| trendpull | 15m | **Marginal** | 426 | 66 | 0.03 | 1.08 | 64% | -49% | 88% | -0.01 |
| trendpull | 30m | **Does not hold up** | 316 | 64 | 0.04 | 1.10 | 41% | -68% | 90% | -0.02 |
| bbfade | 2h | **Does not hold up** | 3277 | 56 | -0.02 | 0.96 | 32% | -100% | 100% | -0.01 |
| bbfade | 15m | **Does not hold up** | 2302 | 79 | -0.02 | 0.91 | 27% | -100% | 100% | -0.02 |
| breakout | 1h | **Does not hold up** | 2028 | 50 | -0.02 | 0.96 | 41% | -100% | 100% | 0.06 |
| bbfade | 1h | **Does not hold up** | 6511 | 56 | -0.02 | 0.95 | 32% | -100% | 103% | -0.01 |
| rangefade | 1h | **Does not hold up** | 1754 | 37 | -0.05 | 0.93 | 41% | -100% | 100% | 0.05 |
| breakout | 15m | **Does not hold up** | 992 | 61 | -0.05 | 0.86 | 14% | -99% | 99% | 0.00 |
| trendpull | 1h | **Does not hold up** | 2328 | 48 | -0.06 | 0.89 | 23% | -100% | 100% | 0.02 |
| bbfade | 30m | **Does not hold up** | 883 | 62 | -0.07 | 0.82 | 27% | -100% | 108% | 0.01 |
| breakout | 2h | **Does not hold up** | 1492 | 46 | -0.10 | 0.82 | 18% | -100% | 100% | 0.12 |
| breakout | 30m | **Does not hold up** | 355 | 49 | -0.11 | 0.80 | 32% | -88% | 93% | 0.04 |
| rangefade | 15m | **Too few trades to judge** | 139 | 37 | -0.11 | 0.84 | 36% | -60% | 73% | 0.11 |
| rangefade | 30m | **Too few trades to judge** | 104 | 31 | -0.38 | 0.48 | 27% | -82% | 86% | 0.19 |

## Settings chosen (first 60% of the data)

| Strategy | Timeframe | Settings | Targets (ATR or box) |
|---|---|---|---|
| bbfade | 15m | slm=3.0, tpset=B | 0.75, 1.25, 2 |
| trendpull | 15m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 15m | slm=2.5, tpset=C, adx=22, n=20 | 1.5, 2.5, 4 |
| rangefade | 15m | n=40, rw=6.0, adx=20, tpset=box | range mid / 75% / edge |
| bbfade | 30m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 30m | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 30m | slm=1.5, tpset=C, adx=28, n=20 | 1.5, 2.5, 4 |
| rangefade | 30m | n=40, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 1h | slm=2.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 1h | slm=1.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 1h | slm=1.5, tpset=C, adx=28, n=40 | 1.5, 2.5, 4 |
| rangefade | 1h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 2h | slm=2.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 2h | slm=1.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 2h | slm=1.5, tpset=C, adx=22, n=40 | 1.5, 2.5, 4 |
| rangefade | 2h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |

## rangefade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| INJ | 47 | 51 | 0.41 | 1.83 |
| AAVE | 42 | 50 | 0.35 | 1.68 |
| AVAX | 41 | 49 | 0.34 | 1.65 |
| UNI | 35 | 49 | 0.32 | 1.61 |
| DOGE | 28 | 43 | 0.17 | 1.28 |
| LDO | 53 | 49 | 0.14 | 1.27 |
| ETH | 31 | 45 | 0.14 | 1.25 |
| LINK | 44 | 45 | 0.14 | 1.25 |
| SUI | 31 | 45 | 0.10 | 1.18 |
| OP | 35 | 37 | 0.10 | 1.15 |
| XRP | 33 | 39 | 0.09 | 1.14 |
| ICP | 43 | 44 | 0.08 | 1.13 |
| FET | 37 | 38 | 0.05 | 1.08 |
| ARB | 46 | 39 | 0.05 | 1.08 |
| NEAR | 47 | 43 | -0.03 | 0.95 |
| DOT | 45 | 40 | -0.04 | 0.93 |
| XLM | 41 | 34 | -0.10 | 0.85 |
| BTC | 35 | 31 | -0.12 | 0.83 |
| JUP | 47 | 34 | -0.14 | 0.80 |
| SOL | 35 | 31 | -0.23 | 0.67 |
| ADA | 34 | 32 | -0.29 | 0.58 |
| APT | 44 | 25 | -0.32 | 0.58 |

## trendpull on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| ETH | 25 | 76 | 0.59 | 3.40 |
| ICP | 29 | 76 | 0.45 | 2.84 |
| APT | 28 | 57 | 0.29 | 1.66 |
| BTC | 33 | 61 | 0.25 | 1.61 |
| XRP | 30 | 57 | 0.20 | 1.45 |
| ADA | 34 | 56 | 0.12 | 1.27 |
| INJ | 29 | 59 | 0.09 | 1.21 |
| SUI | 28 | 54 | 0.06 | 1.12 |
| ARB | 28 | 50 | 0.03 | 1.06 |
| LINK | 24 | 50 | 0.02 | 1.04 |
| SOL | 32 | 50 | 0.02 | 1.03 |
| FET | 30 | 50 | 0.01 | 1.02 |
| NEAR | 31 | 48 | 0.01 | 1.01 |
| DOGE | 31 | 45 | 0.01 | 1.01 |
| OP | 31 | 55 | -0.05 | 0.90 |
| JUP | 31 | 48 | -0.05 | 0.91 |
| AVAX | 26 | 50 | -0.09 | 0.82 |
| UNI | 27 | 33 | -0.14 | 0.79 |
| LDO | 33 | 39 | -0.18 | 0.71 |
| XLM | 29 | 45 | -0.19 | 0.67 |
| DOT | 28 | 39 | -0.20 | 0.68 |
| AAVE | 28 | 43 | -0.22 | 0.60 |

## trendpull on 15m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| JUP | 19 | 79 | 0.31 | 2.43 |
| APT | 22 | 77 | 0.28 | 2.21 |
| DOT | 19 | 74 | 0.25 | 1.91 |
| NEAR | 20 | 80 | 0.23 | 2.16 |
| SUI | 22 | 73 | 0.20 | 1.73 |
| UNI | 24 | 75 | 0.20 | 1.79 |
| DOGE | 11 | 73 | 0.14 | 1.52 |
| ARB | 21 | 71 | 0.09 | 1.31 |
| LDO | 20 | 65 | 0.08 | 1.23 |
| ICP | 18 | 72 | 0.08 | 1.26 |
| AAVE | 23 | 65 | 0.07 | 1.20 |
| FET | 14 | 64 | 0.06 | 1.16 |
| SOL | 20 | 65 | 0.05 | 1.14 |
| INJ | 20 | 65 | 0.01 | 1.03 |
| BTC | 15 | 60 | -0.02 | 0.96 |
| XRP | 15 | 67 | -0.04 | 0.87 |
| ETH | 19 | 68 | -0.09 | 0.73 |
| LINK | 20 | 60 | -0.13 | 0.68 |
| XLM | 19 | 63 | -0.15 | 0.59 |
| ADA | 23 | 52 | -0.20 | 0.60 |
| OP | 20 | 45 | -0.28 | 0.50 |
| AVAX | 22 | 41 | -0.46 | 0.25 |

## trendpull on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| NEAR | 13 | 85 | 0.40 | 3.56 |
| ICP | 16 | 88 | 0.37 | 3.87 |
| LINK | 14 | 71 | 0.28 | 1.96 |
| ADA | 16 | 75 | 0.26 | 2.03 |
| UNI | 15 | 73 | 0.25 | 1.92 |
| XLM | 16 | 75 | 0.22 | 1.86 |
| INJ | 15 | 67 | 0.06 | 1.18 |
| XRP | 12 | 58 | 0.05 | 1.13 |
| BTC | 17 | 59 | 0.02 | 1.04 |
| AVAX | 13 | 62 | -0.02 | 0.95 |
| ARB | 17 | 65 | -0.02 | 0.94 |
| OP | 13 | 54 | -0.02 | 0.95 |
| AAVE | 19 | 63 | -0.03 | 0.92 |
| DOT | 14 | 57 | -0.03 | 0.93 |
| DOGE | 11 | 55 | -0.06 | 0.87 |
| LDO | 12 | 58 | -0.08 | 0.81 |
| ETH | 18 | 56 | -0.09 | 0.81 |
| SUI | 12 | 58 | -0.12 | 0.73 |
| JUP | 14 | 50 | -0.12 | 0.75 |
| SOL | 13 | 54 | -0.15 | 0.68 |
| FET | 14 | 57 | -0.17 | 0.61 |
| APT | 12 | 50 | -0.28 | 0.44 |
