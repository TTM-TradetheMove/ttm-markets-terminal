# TTM lower-timeframe calls: backtest

Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. Costs 0.06% fee + 0.03% slippage per side. Account test: $1000 start, 4% risk per trade, 5x max leverage, shared balance across coins.

**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. 'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.

| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |
|---|---|---|---|---|---|---|---|---|---|---|
| trendpull | 30m | **Does not hold up** | 317 | 63 | 0.01 | 1.04 | 55% | -59% | 82% | -0.07 |
| breakout | 30m | **Does not hold up** | 584 | 79 | 0.00 | 1.02 | 50% | -43% | 87% | -0.12 |
| rangefade | 30m | **Does not hold up** | 161 | 45 | 0.00 | 1.01 | 62% | -38% | 67% | -0.22 |
| rangefade | 2h | **Does not hold up** | 897 | 40 | -0.01 | 0.99 | 45% | -98% | 100% | -0.03 |
| bbfade | 2h | **Does not hold up** | 2829 | 65 | -0.03 | 0.91 | 32% | -100% | 100% | -0.06 |
| trendpull | 2h | **Does not hold up** | 705 | 76 | -0.05 | 0.79 | 41% | -88% | 89% | -0.02 |
| breakout | 1h | **Does not hold up** | 1883 | 63 | -0.06 | 0.85 | 18% | -100% | 100% | 0.01 |
| bbfade | 1h | **Does not hold up** | 5591 | 64 | -0.07 | 0.80 | 5% | -100% | 100% | -0.08 |
| trendpull | 15m | **Does not hold up** | 405 | 63 | -0.08 | 0.79 | 27% | -94% | 95% | -0.11 |
| trendpull | 1h | **Does not hold up** | 2101 | 60 | -0.09 | 0.78 | 14% | -100% | 100% | -0.07 |
| bbfade | 15m | **Does not hold up** | 2324 | 66 | -0.11 | 0.55 | 5% | -100% | 100% | -0.13 |
| breakout | 15m | **Does not hold up** | 974 | 60 | -0.14 | 0.69 | 9% | -100% | 100% | -0.08 |
| bbfade | 30m | **Does not hold up** | 897 | 60 | -0.14 | 0.68 | 9% | -100% | 100% | -0.06 |
| rangefade | 1h | **Does not hold up** | 1758 | 37 | -0.15 | 0.79 | 9% | -100% | 100% | -0.06 |
| breakout | 2h | **Does not hold up** | 1517 | 44 | -0.19 | 0.69 | 9% | -100% | 100% | 0.07 |
| rangefade | 15m | **Does not hold up** | 341 | 39 | -0.24 | 0.68 | 27% | -96% | 97% | -0.26 |

## Settings chosen (first 60% of the data)

| Strategy | Timeframe | Settings | Targets (ATR or box) |
|---|---|---|---|
| bbfade | 15m | slm=3.0, tpset=B | 0.75, 1.25, 2 |
| trendpull | 15m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 15m | slm=2.5, tpset=C, adx=22, n=20 | 1.5, 2.5, 4 |
| rangefade | 15m | n=30, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 30m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 30m | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 30m | slm=2.5, tpset=B, adx=22, n=40 | 0.75, 1.25, 2 |
| rangefade | 30m | n=30, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 1h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 1h | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 1h | slm=2.5, tpset=C, adx=28, n=40 | 1.5, 2.5, 4 |
| rangefade | 1h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 2h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 2h | slm=2.5, tpset=B, adx=25 | 0.75, 1.25, 2 |
| breakout | 2h | slm=1.5, tpset=C, adx=22, n=40 | 1.5, 2.5, 4 |
| rangefade | 2h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |

## trendpull on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| UNI | 14 | 79 | 0.34 | 2.49 |
| AVAX | 11 | 73 | 0.23 | 2.11 |
| ADA | 16 | 75 | 0.23 | 1.84 |
| ARB | 16 | 69 | 0.19 | 1.67 |
| ICP | 16 | 75 | 0.14 | 1.70 |
| DOGE | 17 | 65 | 0.08 | 1.22 |
| INJ | 19 | 68 | 0.07 | 1.22 |
| XRP | 15 | 60 | 0.06 | 1.14 |
| NEAR | 9 | 67 | 0.03 | 1.08 |
| XLM | 10 | 60 | 0.03 | 1.06 |
| JUP | 10 | 60 | 0.02 | 1.04 |
| BTC | 16 | 62 | 0.00 | 1.00 |
| AAVE | 14 | 64 | -0.01 | 0.98 |
| LINK | 16 | 62 | -0.02 | 0.96 |
| SUI | 11 | 64 | -0.06 | 0.84 |
| ETH | 17 | 59 | -0.07 | 0.85 |
| DOT | 15 | 60 | -0.08 | 0.81 |
| FET | 14 | 64 | -0.10 | 0.74 |
| SOL | 15 | 53 | -0.12 | 0.72 |
| OP | 17 | 53 | -0.15 | 0.70 |
| LDO | 15 | 60 | -0.16 | 0.64 |
| APT | 14 | 43 | -0.31 | 0.45 |

## breakout on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| UNI | 22 | 91 | 0.22 | 3.24 |
| LDO | 21 | 95 | 0.20 | 5.02 |
| SOL | 27 | 93 | 0.16 | 2.91 |
| ICP | 27 | 93 | 0.15 | 2.82 |
| SUI | 32 | 88 | 0.12 | 2.15 |
| DOGE | 26 | 85 | 0.08 | 1.65 |
| LINK | 25 | 88 | 0.06 | 1.49 |
| OP | 21 | 81 | 0.06 | 1.41 |
| DOT | 23 | 83 | 0.05 | 1.54 |
| FET | 26 | 85 | 0.05 | 1.29 |
| XRP | 24 | 79 | 0.04 | 1.27 |
| AAVE | 27 | 74 | -0.02 | 0.85 |
| XLM | 26 | 69 | -0.03 | 0.84 |
| NEAR | 30 | 80 | -0.04 | 0.83 |
| JUP | 31 | 74 | -0.05 | 0.81 |
| ADA | 30 | 73 | -0.06 | 0.75 |
| ARB | 27 | 70 | -0.08 | 0.72 |
| INJ | 27 | 74 | -0.09 | 0.67 |
| ETH | 30 | 73 | -0.14 | 0.53 |
| APT | 30 | 70 | -0.15 | 0.55 |
| AVAX | 25 | 64 | -0.15 | 0.51 |
| BTC | 27 | 59 | -0.16 | 0.47 |

## rangefade on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| SOL | 5 | 80 | 1.24 | 6.19 |
| LDO | 8 | 75 | 0.64 | 3.02 |
| INJ | 5 | 80 | 0.61 | 3.71 |
| ETH | 6 | 50 | 0.54 | 1.91 |
| APT | 4 | 50 | 0.43 | 1.74 |
| AVAX | 7 | 57 | 0.41 | 1.83 |
| SUI | 9 | 56 | 0.39 | 1.78 |
| DOT | 6 | 67 | 0.39 | 2.02 |
| XLM | 11 | 55 | 0.28 | 1.60 |
| NEAR | 6 | 50 | 0.22 | 1.40 |
| OP | 6 | 67 | 0.21 | 1.57 |
| ARB | 9 | 56 | 0.19 | 1.38 |
| JUP | 10 | 40 | 0.13 | 1.19 |
| FET | 9 | 56 | 0.02 | 1.04 |
| BTC | 6 | 50 | -0.08 | 0.87 |
| UNI | 10 | 30 | -0.36 | 0.50 |
| ADA | 9 | 22 | -0.67 | 0.27 |
| XRP | 10 | 20 | -0.68 | 0.33 |
| LINK | 6 | 17 | -0.69 | 0.29 |
| ICP | 9 | 22 | -0.72 | 0.19 |
| DOGE | 5 | 20 | -0.87 | 0.10 |
| AAVE | 5 | 0 | -0.93 | 0.00 |

## rangefade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| UNI | 38 | 50 | 0.41 | 1.77 |
| INJ | 50 | 50 | 0.37 | 1.70 |
| AAVE | 43 | 49 | 0.26 | 1.47 |
| AVAX | 44 | 48 | 0.26 | 1.45 |
| ETH | 34 | 47 | 0.16 | 1.28 |
| DOGE | 29 | 45 | 0.12 | 1.19 |
| LDO | 55 | 49 | 0.09 | 1.16 |
| LINK | 45 | 42 | 0.08 | 1.12 |
| SUI | 32 | 44 | 0.05 | 1.09 |
| ICP | 45 | 42 | 0.01 | 1.01 |
| OP | 35 | 34 | -0.01 | 0.99 |
| FET | 37 | 35 | -0.04 | 0.95 |
| ARB | 45 | 38 | -0.05 | 0.92 |
| DOT | 44 | 41 | -0.06 | 0.90 |
| NEAR | 46 | 41 | -0.09 | 0.85 |
| XRP | 34 | 35 | -0.15 | 0.79 |
| XLM | 43 | 35 | -0.22 | 0.69 |
| JUP | 48 | 33 | -0.23 | 0.67 |
| BTC | 35 | 31 | -0.24 | 0.69 |
| SOL | 35 | 31 | -0.28 | 0.63 |
| APT | 46 | 26 | -0.33 | 0.58 |
| ADA | 34 | 29 | -0.42 | 0.46 |
