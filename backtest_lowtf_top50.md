# TTM lower-timeframe calls: backtest (top50 costs)

Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. Costs 0.06% fee + 0.03% slippage per side. Account test: $1000 start, 4% risk per trade, 5x max leverage, shared balance across coins.

**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. 'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.

| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |
|---|---|---|---|---|---|---|---|---|---|---|
| bbfade | 2h | **Does not hold up** | 4789 | 64 | -0.05 | 0.86 | 32% | -100% | 100% | -0.06 |
| trendpull | 2h | **Does not hold up** | 977 | 60 | -0.05 | 0.86 | 35% | -99% | 99% | -0.06 |
| breakout | 30m | **Does not hold up** | 1123 | 70 | -0.08 | 0.69 | 19% | -100% | 100% | -0.15 |
| bbfade | 1h | **Does not hold up** | 9542 | 64 | -0.08 | 0.77 | 3% | -100% | 103% | -0.08 |
| trendpull | 1h | **Does not hold up** | 3470 | 60 | -0.10 | 0.76 | 14% | -100% | 100% | -0.09 |
| trendpull | 30m | **Does not hold up** | 366 | 67 | -0.11 | 0.70 | 34% | -94% | 98% | -0.14 |
| rangefade | 1h | **Does not hold up** | 1158 | 41 | -0.11 | 0.84 | 38% | -100% | 100% | -0.02 |
| rangefade | 2h | **Does not hold up** | 936 | 38 | -0.13 | 0.81 | 38% | -100% | 100% | -0.05 |
| breakout | 1h | **Does not hold up** | 3274 | 58 | -0.14 | 0.68 | 16% | -100% | 100% | -0.03 |
| bbfade | 30m | **Does not hold up** | 1523 | 59 | -0.15 | 0.64 | 11% | -100% | 146% | -0.08 |
| bbfade | 15m | **Does not hold up** | 3072 | 62 | -0.16 | 0.61 | 3% | -100% | 100% | -0.15 |
| breakout | 2h | **Does not hold up** | 2530 | 46 | -0.17 | 0.72 | 24% | -100% | 100% | 0.01 |
| trendpull | 15m | **Does not hold up** | 688 | 61 | -0.19 | 0.59 | 22% | -100% | 100% | -0.15 |
| rangefade | 15m | **Does not hold up** | 201 | 42 | -0.19 | 0.73 | 21% | -85% | 91% | -0.23 |
| breakout | 15m | **Does not hold up** | 1709 | 58 | -0.20 | 0.58 | 11% | -100% | 100% | -0.21 |
| rangefade | 30m | **Does not hold up** | 264 | 28 | -0.45 | 0.46 | 21% | -99% | 99% | -0.14 |

## Settings chosen (first 60% of the data)

| Strategy | Timeframe | Settings | Targets (ATR or box) |
|---|---|---|---|
| bbfade | 15m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 15m | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 15m | slm=2.5, tpset=C, adx=22, n=20 | 1.5, 2.5, 4 |
| rangefade | 15m | n=40, rw=6.0, adx=20, tpset=box | range mid / 75% / edge |
| bbfade | 30m | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 30m | slm=2.5, tpset=A, adx=25 | 1, 1.5, 2.5 |
| breakout | 30m | slm=2.5, tpset=B, adx=22, n=20 | 0.75, 1.25, 2 |
| rangefade | 30m | n=30, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 1h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 1h | slm=2.5, tpset=C, adx=18 | 1.5, 2.5, 4 |
| breakout | 1h | slm=2.5, tpset=C, adx=28, n=40 | 1.5, 2.5, 4 |
| rangefade | 1h | n=40, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |
| bbfade | 2h | slm=3.0, tpset=C | 1.5, 2.5, 4 |
| trendpull | 2h | slm=2.5, tpset=C, adx=25 | 1.5, 2.5, 4 |
| breakout | 2h | slm=1.5, tpset=C, adx=22, n=40 | 1.5, 2.5, 4 |
| rangefade | 2h | n=30, rw=6.0, adx=25, tpset=box | range mid / 75% / edge |

## bbfade on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| NEXO | 124 | 75 | 0.08 | 1.35 |
| ENA | 130 | 68 | 0.05 | 1.15 |
| XDC | 135 | 69 | 0.04 | 1.15 |
| AVAX | 132 | 69 | 0.04 | 1.13 |
| SHIB | 122 | 70 | 0.03 | 1.09 |
| DOGE | 124 | 69 | 0.02 | 1.08 |
| AAVE | 120 | 67 | 0.02 | 1.06 |
| QNT | 125 | 70 | 0.02 | 1.06 |
| INJ | 123 | 67 | 0.02 | 1.05 |
| ICP | 122 | 70 | 0.01 | 1.04 |
| XMR | 132 | 68 | 0.00 | 1.01 |
| RENDER | 131 | 69 | 0.00 | 1.01 |
| ALGO | 125 | 68 | -0.00 | 0.99 |
| ETC | 135 | 67 | -0.01 | 0.96 |
| XLM | 121 | 64 | -0.02 | 0.96 |
| ZEC | 133 | 64 | -0.02 | 0.94 |
| CAKE | 141 | 69 | -0.02 | 0.93 |
| NEAR | 124 | 65 | -0.03 | 0.92 |
| BTC | 124 | 63 | -0.04 | 0.88 |
| XRP | 137 | 66 | -0.05 | 0.86 |
| ADA | 126 | 63 | -0.06 | 0.85 |
| DOT | 129 | 62 | -0.06 | 0.84 |
| LINK | 135 | 62 | -0.06 | 0.85 |
| ETH | 129 | 65 | -0.06 | 0.82 |
| BCH | 128 | 64 | -0.07 | 0.81 |
| SOL | 135 | 61 | -0.07 | 0.81 |
| ONDO | 126 | 62 | -0.09 | 0.77 |
| HBAR | 122 | 61 | -0.09 | 0.76 |
| BNB | 135 | 64 | -0.11 | 0.72 |
| WLD | 133 | 62 | -0.11 | 0.73 |
| CRO | 134 | 60 | -0.11 | 0.72 |
| ATOM | 124 | 62 | -0.11 | 0.70 |
| TRX | 145 | 56 | -0.12 | 0.68 |
| FLR | 128 | 59 | -0.15 | 0.64 |
| LTC | 117 | 59 | -0.17 | 0.59 |
| KAS | 146 | 57 | -0.17 | 0.61 |
| JUP | 126 | 40 | -0.29 | 0.52 |
| ARB | 2 | 50 | -0.35 | 0.07 |
| MNT | 9 | 0 | -0.71 | 0.00 |

## trendpull on 2h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| MNT | 1 | 100 | 0.37 | - |
| ETH | 25 | 84 | 0.34 | 3.00 |
| XRP | 26 | 69 | 0.18 | 1.71 |
| CAKE | 33 | 76 | 0.16 | 1.63 |
| ICP | 29 | 76 | 0.14 | 1.56 |
| BTC | 32 | 72 | 0.06 | 1.20 |
| NEXO | 19 | 74 | 0.04 | 1.14 |
| RENDER | 23 | 61 | 0.04 | 1.09 |
| FLR | 32 | 62 | 0.03 | 1.09 |
| BCH | 27 | 59 | 0.03 | 1.08 |
| ETC | 32 | 66 | 0.02 | 1.05 |
| BNB | 22 | 64 | 0.02 | 1.05 |
| CRO | 29 | 62 | 0.02 | 1.04 |
| KAS | 25 | 64 | 0.01 | 1.02 |
| ATOM | 30 | 63 | -0.00 | 0.99 |
| ADA | 31 | 65 | -0.01 | 0.99 |
| INJ | 24 | 67 | -0.01 | 0.98 |
| NEAR | 31 | 61 | -0.01 | 0.98 |
| QNT | 16 | 69 | -0.01 | 0.96 |
| LINK | 23 | 57 | -0.03 | 0.91 |
| WLD | 25 | 60 | -0.04 | 0.89 |
| XMR | 21 | 57 | -0.05 | 0.89 |
| DOT | 25 | 56 | -0.08 | 0.82 |
| LTC | 29 | 55 | -0.09 | 0.82 |
| ONDO | 28 | 57 | -0.09 | 0.79 |
| SOL | 30 | 57 | -0.10 | 0.77 |
| DOGE | 29 | 52 | -0.11 | 0.77 |
| HBAR | 26 | 62 | -0.15 | 0.64 |
| ALGO | 29 | 52 | -0.19 | 0.62 |
| AAVE | 27 | 56 | -0.19 | 0.56 |
| ENA | 24 | 50 | -0.21 | 0.56 |
| AVAX | 24 | 54 | -0.21 | 0.54 |
| SHIB | 27 | 56 | -0.22 | 0.49 |
| ZEC | 24 | 46 | -0.24 | 0.53 |
| XLM | 27 | 52 | -0.25 | 0.51 |
| TRX | 37 | 49 | -0.26 | 0.55 |
| XDC | 23 | 48 | -0.38 | 0.32 |
| JUP | 12 | 33 | -0.42 | 0.37 |

## breakout on 30m: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| QNT | 37 | 89 | 0.12 | 2.08 |
| ZEC | 31 | 87 | 0.12 | 1.85 |
| RENDER | 37 | 89 | 0.08 | 1.71 |
| ICP | 27 | 85 | 0.07 | 1.43 |
| HBAR | 25 | 84 | 0.04 | 1.24 |
| WLD | 22 | 77 | 0.03 | 1.17 |
| XMR | 37 | 78 | 0.02 | 1.07 |
| FLR | 30 | 67 | -0.00 | 0.98 |
| ONDO | 32 | 78 | -0.02 | 0.91 |
| ADA | 30 | 73 | -0.02 | 0.90 |
| SOL | 33 | 79 | -0.03 | 0.87 |
| XRP | 26 | 73 | -0.03 | 0.82 |
| XLM | 28 | 71 | -0.03 | 0.83 |
| ATOM | 24 | 75 | -0.03 | 0.85 |
| DOGE | 26 | 77 | -0.04 | 0.83 |
| LINK | 26 | 77 | -0.04 | 0.82 |
| DOT | 29 | 72 | -0.04 | 0.82 |
| SHIB | 30 | 73 | -0.04 | 0.78 |
| ALGO | 28 | 75 | -0.05 | 0.80 |
| AVAX | 25 | 72 | -0.05 | 0.77 |
| ETC | 36 | 69 | -0.05 | 0.76 |
| ENA | 27 | 74 | -0.07 | 0.75 |
| AAVE | 34 | 68 | -0.07 | 0.68 |
| CRO | 22 | 64 | -0.08 | 0.69 |
| BCH | 22 | 77 | -0.08 | 0.67 |
| ETH | 30 | 77 | -0.09 | 0.66 |
| NEAR | 29 | 72 | -0.10 | 0.67 |
| CAKE | 38 | 63 | -0.10 | 0.62 |
| LTC | 28 | 68 | -0.11 | 0.60 |
| BTC | 31 | 68 | -0.12 | 0.57 |
| BNB | 32 | 69 | -0.12 | 0.58 |
| INJ | 30 | 73 | -0.13 | 0.53 |
| KAS | 43 | 60 | -0.15 | 0.55 |
| XDC | 48 | 54 | -0.22 | 0.37 |
| TRX | 32 | 38 | -0.31 | 0.15 |
| NEXO | 33 | 48 | -0.37 | 0.25 |
| JUP | 25 | 16 | -0.80 | 0.04 |

## bbfade on 1h: coin by coin (last 40%, unseen)

| Coin | Trades | Win % | Avg R | Profit factor |
|---|---|---|---|---|
| NEXO | 249 | 76 | 0.07 | 1.27 |
| RENDER | 252 | 69 | -0.01 | 0.98 |
| DOGE | 249 | 68 | -0.01 | 0.96 |
| SHIB | 272 | 68 | -0.01 | 0.96 |
| XMR | 286 | 70 | -0.02 | 0.93 |
| AAVE | 251 | 67 | -0.04 | 0.90 |
| ICP | 257 | 69 | -0.04 | 0.88 |
| XDC | 294 | 65 | -0.04 | 0.89 |
| AVAX | 246 | 66 | -0.04 | 0.88 |
| ENA | 257 | 65 | -0.05 | 0.86 |
| INJ | 255 | 64 | -0.06 | 0.84 |
| HBAR | 260 | 67 | -0.06 | 0.82 |
| JUP | 204 | 53 | -0.06 | 0.86 |
| ATOM | 255 | 66 | -0.07 | 0.80 |
| QNT | 249 | 66 | -0.07 | 0.79 |
| ETC | 271 | 64 | -0.07 | 0.81 |
| ZEC | 251 | 63 | -0.08 | 0.80 |
| ALGO | 263 | 66 | -0.08 | 0.78 |
| CRO | 247 | 65 | -0.08 | 0.79 |
| BNB | 259 | 68 | -0.08 | 0.78 |
| XLM | 239 | 64 | -0.08 | 0.78 |
| LINK | 252 | 62 | -0.08 | 0.79 |
| ONDO | 254 | 63 | -0.08 | 0.78 |
| SOL | 250 | 63 | -0.09 | 0.76 |
| NEAR | 250 | 63 | -0.09 | 0.75 |
| BCH | 260 | 64 | -0.09 | 0.76 |
| DOT | 253 | 64 | -0.10 | 0.74 |
| CAKE | 276 | 63 | -0.10 | 0.73 |
| KAS | 297 | 64 | -0.11 | 0.71 |
| ETH | 246 | 63 | -0.11 | 0.71 |
| XRP | 251 | 61 | -0.12 | 0.71 |
| ADA | 263 | 59 | -0.13 | 0.70 |
| WLD | 252 | 62 | -0.13 | 0.67 |
| BTC | 247 | 61 | -0.15 | 0.63 |
| LTC | 255 | 61 | -0.15 | 0.62 |
| FLR | 250 | 60 | -0.16 | 0.61 |
| ARB | 3 | 33 | -0.27 | 0.24 |
| TRX | 295 | 42 | -0.33 | 0.34 |
| MNT | 22 | 18 | -0.75 | 0.06 |
