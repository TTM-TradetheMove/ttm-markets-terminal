# TTM lower-timeframe calls: backtest

Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. Costs 0.06% fee + 0.03% slippage per side. Account test: $1000 start, 4% risk per trade, 5x max leverage, shared balance across coins.

**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. 'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.

| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |
|---|---|---|---|---|---|---|---|---|---|---|
| rangefade | 2h | **Does not hold up** | 874 | 41 | -0.01 | 0.98 | 50% | -98% | 100% | -0.02 |
| trendpull | 30m | **Does not hold up** | 316 | 64 | -0.02 | 0.94 | 32% | -87% | 95% | -0.10 |
| trendpull | 2h | **Does not hold up** | 694 | 76 | -0.06 | 0.76 | 36% | -89% | 89% | -0.01 |
| trendpull | 15m | **Does not hold up** | 428 | 65 | -0.06 | 0.83 | 36% | -90% | 97% | -0.12 |
| breakout | 1h | **Does not hold up** | 1847 | 62 | -0.06 | 0.84 | 14% | -100% | 100% | 0.00 |
| breakout | 30m | **Does not hold up** | 371 | 72 | -0.06 | 0.78 | 36% | -74% | 90% | -0.04 |
| bbfade | 2h | **Does not hold up** | 3277 | 56 | -0.06 | 0.86 | 14% | -100% | 100% | -0.06 |
| bbfade | 1h | **Does not hold up** | 5560 | 64 | -0.07 | 0.80 | 5% | -100% | 100% | -0.07 |
| trendpull | 1h | **Does not hold up** | 2079 | 60 | -0.10 | 0.77 | 14% | -100% | 100% | -0.08 |
| bbfade | 30m | **Does not hold up** | 883 | 62 | -0.12 | 0.70 | 9% | -100% | 111% | -0.06 |
| bbfade | 15m | **Does not hold up** | 1792 | 65 | -0.12 | 0.67 | 0% | -100% | 100% | -0.11 |
| breakout | 15m | **Does not hold up** | 992 | 60 | -0.15 | 0.66 | 5% | -100% | 100% | -0.11 |
| rangefade | 1h | **Does not hold up** | 1754 | 37 | -0.15 | 0.78 | 5% | -100% | 100% | -0.06 |
| breakout | 2h | **Does not hold up** | 1492 | 46 | -0.16 | 0.72 | 9% | -100% | 100% | 0.06 |
| rangefade | 15m | **Too few trades to judge** | 139 | 37 | -0.29 | 0.62 | 21% | -83% | 87% | -0.12 |
| rangefade | 30m | **Too few trades to judge** | 104 | 30 | -0.50 | 0.38 | 0% | -89% | 92% | 0.04 |

## Settings chosen (first 60% of the data)

| Strategy | Timeframe | Settings | Targets (ATR or box) |
|---|---|---|---|
| bbfade | 15m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 15m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 15m | slm=2.5, tpset=C, adx=22, n=20 | 1.5, 2.5, 4 |
| rangefade | 15m | n=40, rw=6.0, adx=20, tpset=box | range mid / 75% / edge |
| bbfade | 30m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 30m | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 30m | slm=2.5, tpset=A, adx=28, n=20 | 1, 1.5, 2.5 |
| rangefade | 30m | n=40, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 1h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 1h | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 1h | slm=2.5, tpset=C, adx=28, n=40 | 1.5, 2.5, 4 |
| rangefade | 1h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 2h | slm=2.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 2h | slm=2.5, tpset=B, adx=25 | 0.75, 1.25, 2 |
| breakout | 2h | slm=1.5, tpset=C, adx=22, n=40 | 1.5, 2.5, 4 |
| rangefade | 2h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |

## rangefade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| INJ | 47 | 51 | 0.36 | 1.69 |
| AAVE | 42 | 50 | 0.29 | 1.53 |
| AVAX | 41 | 49 | 0.27 | 1.48 |
| UNI | 35 | 49 | 0.26 | 1.47 |
| LDO | 53 | 49 | 0.09 | 1.16 |
| DOGE | 28 | 43 | 0.08 | 1.13 |
| LINK | 44 | 45 | 0.06 | 1.10 |
| ETH | 31 | 45 | 0.06 | 1.09 |
| OP | 35 | 37 | 0.04 | 1.06 |
| SUI | 31 | 45 | 0.04 | 1.06 |
| ICP | 43 | 44 | 0.01 | 1.01 |
| XRP | 33 | 39 | -0.00 | 1.00 |
| ARB | 46 | 39 | -0.00 | 1.00 |
| FET | 37 | 38 | -0.00 | 0.99 |
| NEAR | 47 | 43 | -0.08 | 0.87 |
| DOT | 45 | 40 | -0.11 | 0.83 |
| XLM | 41 | 34 | -0.18 | 0.75 |
| JUP | 47 | 34 | -0.19 | 0.73 |
| BTC | 35 | 31 | -0.24 | 0.69 |
| SOL | 35 | 31 | -0.32 | 0.58 |
| ADA | 34 | 32 | -0.36 | 0.52 |
| APT | 44 | 25 | -0.38 | 0.53 |

## trendpull on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| NEAR | 13 | 85 | 0.35 | 3.15 |
| ICP | 16 | 88 | 0.30 | 3.22 |
| LINK | 14 | 71 | 0.21 | 1.70 |
| UNI | 15 | 73 | 0.20 | 1.70 |
| ADA | 16 | 75 | 0.19 | 1.73 |
| XLM | 16 | 75 | 0.16 | 1.60 |
| INJ | 15 | 67 | 0.01 | 1.04 |
| XRP | 12 | 58 | -0.01 | 0.97 |
| BTC | 17 | 59 | -0.06 | 0.86 |
| OP | 13 | 54 | -0.08 | 0.84 |
| ARB | 17 | 65 | -0.08 | 0.79 |
| AAVE | 19 | 63 | -0.09 | 0.77 |
| AVAX | 13 | 62 | -0.09 | 0.77 |
| DOT | 14 | 57 | -0.10 | 0.79 |
| DOGE | 11 | 55 | -0.12 | 0.75 |
| LDO | 12 | 58 | -0.16 | 0.64 |
| ETH | 18 | 56 | -0.17 | 0.65 |
| SUI | 12 | 58 | -0.18 | 0.59 |
| JUP | 14 | 50 | -0.18 | 0.66 |
| FET | 14 | 57 | -0.21 | 0.53 |
| SOL | 13 | 54 | -0.23 | 0.54 |
| APT | 12 | 50 | -0.35 | 0.34 |

## trendpull on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| ETH | 25 | 92 | 0.11 | 2.35 |
| XRP | 29 | 79 | 0.06 | 1.40 |
| ICP | 33 | 82 | 0.03 | 1.18 |
| SUI | 31 | 84 | 0.03 | 1.20 |
| APT | 30 | 80 | 0.03 | 1.15 |
| LDO | 33 | 85 | 0.03 | 1.18 |
| DOT | 33 | 82 | 0.02 | 1.09 |
| JUP | 32 | 81 | 0.01 | 1.05 |
| INJ | 32 | 78 | -0.01 | 0.96 |
| BTC | 39 | 82 | -0.01 | 0.94 |
| ADA | 36 | 75 | -0.03 | 0.89 |
| ARB | 26 | 77 | -0.03 | 0.88 |
| AAVE | 34 | 76 | -0.08 | 0.67 |
| XLM | 31 | 74 | -0.11 | 0.59 |
| LINK | 24 | 75 | -0.11 | 0.57 |
| AVAX | 26 | 73 | -0.11 | 0.58 |
| OP | 37 | 73 | -0.12 | 0.58 |
| NEAR | 32 | 69 | -0.14 | 0.58 |
| DOGE | 36 | 67 | -0.17 | 0.50 |
| FET | 33 | 64 | -0.19 | 0.50 |
| SOL | 33 | 64 | -0.21 | 0.43 |
| UNI | 29 | 62 | -0.24 | 0.37 |

## trendpull on 15m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| JUP | 19 | 74 | 0.23 | 1.98 |
| APT | 22 | 77 | 0.19 | 1.74 |
| NEAR | 20 | 80 | 0.17 | 1.81 |
| DOT | 19 | 74 | 0.15 | 1.51 |
| UNI | 24 | 75 | 0.12 | 1.46 |
| SUI | 22 | 73 | 0.10 | 1.35 |
| DOGE | 11 | 73 | 0.05 | 1.17 |
| ARB | 21 | 71 | 0.00 | 1.01 |
| FET | 14 | 64 | -0.00 | 1.00 |
| AAVE | 23 | 65 | -0.01 | 0.97 |
| LDO | 20 | 65 | -0.01 | 0.96 |
| ICP | 18 | 72 | -0.02 | 0.94 |
| SOL | 20 | 65 | -0.06 | 0.86 |
| INJ | 20 | 65 | -0.06 | 0.84 |
| BTC | 15 | 60 | -0.12 | 0.72 |
| XRP | 15 | 67 | -0.16 | 0.55 |
| ETH | 19 | 58 | -0.21 | 0.42 |
| LINK | 21 | 62 | -0.22 | 0.47 |
| XLM | 19 | 63 | -0.25 | 0.40 |
| ADA | 24 | 54 | -0.28 | 0.45 |
| OP | 20 | 45 | -0.37 | 0.40 |
| AVAX | 22 | 41 | -0.56 | 0.16 |
