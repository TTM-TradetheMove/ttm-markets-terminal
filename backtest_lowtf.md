# TTM lower-timeframe calls: backtest

Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. Costs 0.06% fee + 0.03% slippage per side. Account test: $1000 start, 4% risk per trade, 5x max leverage, shared balance across coins.

**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. 'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.

| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |
|---|---|---|---|---|---|---|---|---|---|---|
| breakout | 30m | **Does not hold up** | 577 | 79 | 0.01 | 1.03 | 50% | -40% | 86% | -0.10 |
| rangefade | 2h | **Does not hold up** | 895 | 40 | -0.01 | 0.99 | 50% | -98% | 100% | -0.03 |
| bbfade | 2h | **Does not hold up** | 2824 | 65 | -0.03 | 0.91 | 32% | -100% | 100% | -0.06 |
| trendpull | 2h | **Does not hold up** | 701 | 76 | -0.05 | 0.78 | 36% | -88% | 89% | -0.02 |
| breakout | 1h | **Does not hold up** | 1878 | 62 | -0.06 | 0.84 | 14% | -100% | 100% | 0.01 |
| trendpull | 30m | **Does not hold up** | 187 | 58 | -0.07 | 0.84 | 48% | -66% | 74% | -0.06 |
| bbfade | 1h | **Does not hold up** | 5581 | 64 | -0.07 | 0.80 | 0% | -100% | 100% | -0.08 |
| trendpull | 15m | **Does not hold up** | 402 | 64 | -0.07 | 0.82 | 27% | -92% | 94% | -0.10 |
| trendpull | 1h | **Does not hold up** | 2097 | 60 | -0.09 | 0.77 | 14% | -100% | 100% | -0.07 |
| bbfade | 15m | **Does not hold up** | 2326 | 66 | -0.11 | 0.55 | 5% | -100% | 100% | -0.14 |
| breakout | 15m | **Does not hold up** | 977 | 60 | -0.13 | 0.70 | 18% | -100% | 100% | -0.10 |
| bbfade | 30m | **Does not hold up** | 897 | 60 | -0.14 | 0.67 | 9% | -100% | 100% | -0.06 |
| rangefade | 1h | **Does not hold up** | 1760 | 37 | -0.15 | 0.79 | 9% | -100% | 100% | -0.06 |
| breakout | 2h | **Does not hold up** | 1514 | 45 | -0.18 | 0.69 | 9% | -100% | 100% | 0.07 |
| rangefade | 30m | **Too few trades to judge** | 92 | 47 | -0.04 | 0.94 | 40% | -33% | 70% | -0.20 |
| rangefade | 15m | **Too few trades to judge** | 129 | 48 | -0.06 | 0.91 | 23% | -16% | 51% | -0.26 |

## Settings chosen (first 60% of the data)

| Strategy | Timeframe | Settings | Targets (ATR or box) |
|---|---|---|---|
| bbfade | 15m | slm=3.0, tpset=B | 0.75, 1.25, 2 |
| trendpull | 15m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 15m | slm=2.5, tpset=C, adx=22, n=20 | 1.5, 2.5, 4 |
| rangefade | 15m | n=40, rw=6.0, adx=20, tpset=box | range mid / 75% / edge |
| bbfade | 30m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 30m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 30m | slm=2.5, tpset=B, adx=22, n=40 | 0.75, 1.25, 2 |
| rangefade | 30m | n=40, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 1h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 1h | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 1h | slm=2.5, tpset=C, adx=28, n=40 | 1.5, 2.5, 4 |
| rangefade | 1h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 2h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 2h | slm=2.5, tpset=B, adx=25 | 0.75, 1.25, 2 |
| breakout | 2h | slm=1.5, tpset=C, adx=22, n=40 | 1.5, 2.5, 4 |
| rangefade | 2h | n=30, rw=9.0, adx=25, tpset=box | range mid / 75% / edge |

## breakout on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| UNI | 22 | 91 | 0.21 | 3.10 |
| LDO | 21 | 95 | 0.20 | 5.01 |
| SUI | 30 | 90 | 0.15 | 3.08 |
| ICP | 27 | 93 | 0.15 | 2.82 |
| SOL | 27 | 89 | 0.14 | 2.69 |
| DOGE | 25 | 88 | 0.11 | 2.26 |
| DOT | 24 | 83 | 0.07 | 1.82 |
| FET | 25 | 84 | 0.06 | 1.37 |
| OP | 21 | 81 | 0.06 | 1.41 |
| LINK | 23 | 83 | 0.05 | 1.35 |
| XRP | 23 | 87 | 0.04 | 1.30 |
| ADA | 30 | 77 | -0.01 | 0.96 |
| AAVE | 26 | 73 | -0.03 | 0.84 |
| NEAR | 29 | 79 | -0.03 | 0.84 |
| XLM | 27 | 67 | -0.07 | 0.68 |
| JUP | 32 | 72 | -0.08 | 0.74 |
| ARB | 26 | 69 | -0.08 | 0.71 |
| AVAX | 26 | 69 | -0.09 | 0.64 |
| ETH | 30 | 73 | -0.13 | 0.57 |
| INJ | 27 | 70 | -0.13 | 0.58 |
| APT | 30 | 70 | -0.15 | 0.55 |
| BTC | 26 | 65 | -0.17 | 0.50 |

## rangefade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| UNI | 38 | 50 | 0.42 | 1.77 |
| INJ | 50 | 50 | 0.37 | 1.70 |
| AAVE | 43 | 49 | 0.26 | 1.47 |
| AVAX | 44 | 48 | 0.26 | 1.45 |
| DOGE | 29 | 45 | 0.12 | 1.19 |
| LINK | 45 | 44 | 0.11 | 1.18 |
| ETH | 34 | 47 | 0.10 | 1.17 |
| LDO | 54 | 48 | 0.07 | 1.12 |
| SUI | 32 | 44 | 0.05 | 1.08 |
| OP | 34 | 35 | 0.02 | 1.03 |
| ICP | 45 | 42 | 0.01 | 1.01 |
| FET | 37 | 35 | -0.04 | 0.95 |
| ARB | 45 | 38 | -0.05 | 0.92 |
| XRP | 34 | 38 | -0.06 | 0.92 |
| DOT | 44 | 41 | -0.06 | 0.90 |
| NEAR | 46 | 41 | -0.09 | 0.85 |
| XLM | 43 | 35 | -0.18 | 0.75 |
| JUP | 48 | 33 | -0.23 | 0.67 |
| BTC | 35 | 31 | -0.24 | 0.69 |
| SOL | 35 | 31 | -0.29 | 0.63 |
| APT | 46 | 26 | -0.33 | 0.58 |
| ADA | 34 | 29 | -0.42 | 0.46 |

## bbfade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| OP | 121 | 70 | 0.06 | 1.22 |
| UNI | 129 | 70 | 0.04 | 1.14 |
| AVAX | 133 | 68 | 0.03 | 1.08 |
| AAVE | 120 | 67 | 0.02 | 1.06 |
| DOGE | 125 | 69 | 0.02 | 1.06 |
| INJ | 125 | 66 | 0.01 | 1.03 |
| NEAR | 124 | 67 | 0.00 | 1.01 |
| JUP | 130 | 66 | -0.00 | 0.98 |
| ICP | 124 | 67 | -0.02 | 0.94 |
| XLM | 121 | 63 | -0.03 | 0.92 |
| ARB | 134 | 65 | -0.03 | 0.90 |
| XRP | 136 | 66 | -0.04 | 0.89 |
| ADA | 126 | 64 | -0.04 | 0.88 |
| SUI | 130 | 65 | -0.05 | 0.85 |
| BTC | 122 | 63 | -0.05 | 0.85 |
| DOT | 131 | 62 | -0.06 | 0.83 |
| SOL | 134 | 62 | -0.07 | 0.81 |
| LINK | 135 | 61 | -0.07 | 0.81 |
| ETH | 129 | 65 | -0.07 | 0.79 |
| APT | 133 | 63 | -0.09 | 0.74 |
| FET | 121 | 62 | -0.10 | 0.75 |
| LDO | 141 | 62 | -0.10 | 0.73 |

## trendpull on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| ETH | 25 | 92 | 0.11 | 2.33 |
| APT | 30 | 83 | 0.07 | 1.42 |
| XRP | 30 | 80 | 0.06 | 1.41 |
| SUI | 31 | 84 | 0.03 | 1.20 |
| DOT | 32 | 81 | 0.02 | 1.08 |
| ICP | 35 | 80 | 0.01 | 1.04 |
| ARB | 28 | 79 | 0.01 | 1.03 |
| LDO | 35 | 83 | 0.00 | 1.02 |
| INJ | 32 | 78 | -0.01 | 0.96 |
| BTC | 39 | 82 | -0.01 | 0.94 |
| JUP | 32 | 78 | -0.01 | 0.94 |
| ADA | 36 | 75 | -0.03 | 0.89 |
| XLM | 31 | 77 | -0.06 | 0.73 |
| AAVE | 34 | 76 | -0.08 | 0.66 |
| OP | 38 | 74 | -0.10 | 0.62 |
| NEAR | 31 | 71 | -0.11 | 0.64 |
| LINK | 24 | 75 | -0.11 | 0.57 |
| AVAX | 26 | 73 | -0.12 | 0.56 |
| DOGE | 37 | 68 | -0.16 | 0.54 |
| FET | 35 | 66 | -0.17 | 0.52 |
| SOL | 31 | 65 | -0.22 | 0.42 |
| UNI | 29 | 62 | -0.24 | 0.37 |
