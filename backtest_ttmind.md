# TTM indicators on 15m, 1h and 2h: top 50 coins

Coins: 49 on 1h / 2h (730 days), 48 on 15m (365 days). 15m for TRX, XMR, MNT, KAS, NEXO, XDC, HASH only has 60 days (Yahoo).

Each indicator's buy / sell signal becomes a trade: entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1. Stop size, targets, an optional EMA 200 trend filter and fade / follow were chosen on the **first 60%** of the data, pooled over all coins. Everything below is the **last 40%**, never used to choose. 'Holds up' = average R above 0.03, profit factor at least 1.15 and most coins profitable. Account: $1000, 4% risk per trade, 5x max, one shared balance. Past results, not a promise.

## Taker costs: 0.06% fee + 0.03% slippage per side

| Indicator | TF | Verdict (top 50) | Trades | Win % | Avg R | PF | Coins profitable | Account | Max DD | Top 20: verdict | Top 20: Avg R | Top 20: account | Longs Avg R | Shorts Avg R | Settings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Confluence: momentum reversal | 2h | **Marginal** | 801 | 74 | 0.02 | 1.06 | 59% | -38% | 88% | Does not hold up | 0.01 | -14% | -0.01 | 0.03 | stop 2.5 ATR, targets A, trend filter |
| Mid-Low TF Calls (baseline) | 2h | **Does not hold up** | 2014 | 64 | 0.00 | 1.01 | 53% | -99% | 104% | Does not hold up | 0.01 | -83% | -0.06 | 0.04 | stop 2.5 ATR, targets C, trend filter |
| Confluence: exhaustion | 2h | **Does not hold up** | 2066 | 72 | -0.02 | 0.92 | 42% | -100% | 104% | Does not hold up | -0.06 | -99% | 0.05 | -0.09 | stop 2.5 ATR, targets A |
| Smart Money Oscillator | 2h | **Does not hold up** | 3727 | 62 | -0.03 | 0.91 | 36% | -100% | 101% | Does not hold up | -0.04 | -100% | -0.05 | -0.02 | stop 2.5 ATR, targets C, trend filter |
| Confluence: volume divergence | 2h | **Does not hold up** | 1250 | 63 | -0.03 | 0.91 | 40% | -97% | 99% | Does not hold up | -0.04 | -75% | -0.02 | -0.04 | stop 2.5 ATR, targets C, trend filter |
| SMA stack lines up | 2h | **Does not hold up** | 1920 | 52 | -0.05 | 0.91 | 40% | -100% | 100% | Does not hold up | -0.03 | -93% | -0.05 | -0.05 | stop 1.5 ATR, targets C |
| Supply / demand BOS | 2h | **Does not hold up** | 3200 | 62 | -0.05 | 0.88 | 36% | -100% | 100% | Does not hold up | -0.03 | -97% | -0.04 | -0.05 | stop 2.5 ATR, targets C, trend filter |
| SMA stack lines up | 1h | **Does not hold up** | 3334 | 62 | -0.06 | 0.86 | 28% | -100% | 100% | Does not hold up | -0.07 | -100% | -0.08 | -0.05 | stop 2.5 ATR, targets C |
| Fomo Finder +3 / -3 | 1h | **Does not hold up** | 1072 | 61 | -0.06 | 0.86 | 41% | -98% | 99% | Does not hold up | -0.02 | -49% | -0.04 | -0.17 | stop 2.5 ATR, targets C, follow |
| Confluence: momentum reversal | 1h | **Does not hold up** | 1542 | 63 | -0.07 | 0.83 | 34% | -100% | 100% | Does not hold up | -0.02 | -61% | -0.05 | -0.07 | stop 2.5 ATR, targets C, trend filter |
| Confluence: RSI divergence | 2h | **Does not hold up** | 350 | 62 | -0.07 | 0.82 | 45% | -75% | 86% | Too few trades to judge | -0.10 | -45% | -0.12 | -0.04 | stop 2.5 ATR, targets C, trend filter |
| Confluence: volume divergence | 1h | **Does not hold up** | 2586 | 62 | -0.07 | 0.83 | 23% | -100% | 100% | Does not hold up | -0.08 | -98% | -0.07 | -0.08 | stop 2.5 ATR, targets C, trend filter |
| TTM EMA cloud cross | 2h | **Does not hold up** | 4365 | 60 | -0.07 | 0.82 | 28% | -100% | 100% | Does not hold up | -0.08 | -100% | -0.11 | -0.04 | stop 2.5 ATR, targets C |
| Supply / demand BOS | 1h | **Does not hold up** | 6588 | 62 | -0.08 | 0.81 | 19% | -100% | 100% | Does not hold up | -0.06 | -100% | -0.07 | -0.08 | stop 2.5 ATR, targets C, trend filter |
| PVSRA 200% vector candle | 2h | **Does not hold up** | 8583 | 69 | -0.08 | 0.75 | 8% | -100% | 100% | Does not hold up | -0.08 | -100% | -0.09 | -0.07 | stop 2.5 ATR, targets A, trend filter, follow |
| TTM EMA cloud cross | 1h | **Does not hold up** | 5985 | 62 | -0.08 | 0.79 | 17% | -100% | 100% | Does not hold up | -0.09 | -100% | -0.11 | -0.07 | stop 2.5 ATR, targets C, trend filter |
| Mid-Low TF Calls (baseline) | 1h | **Does not hold up** | 3891 | 60 | -0.09 | 0.78 | 19% | -100% | 101% | Does not hold up | -0.12 | -100% | -0.10 | -0.09 | stop 2.5 ATR, targets C, trend filter |
| Smart Money Oscillator | 1h | **Does not hold up** | 7322 | 61 | -0.09 | 0.78 | 12% | -100% | 100% | Does not hold up | -0.13 | -100% | -0.11 | -0.08 | stop 2.5 ATR, targets C, trend filter |
| Confluence: RSI divergence | 1h | **Does not hold up** | 740 | 60 | -0.10 | 0.77 | 30% | -98% | 98% | Does not hold up | -0.02 | -40% | -0.07 | -0.11 | stop 2.5 ATR, targets C, trend filter |
| PVSRA 200% vector candle | 1h | **Does not hold up** | 17611 | 69 | -0.11 | 0.67 | 4% | -100% | 100% | Does not hold up | -0.10 | -100% | -0.11 | -0.12 | stop 2.5 ATR, targets A, trend filter, follow |
| Fomo Finder +3 / -3 | 15m | **Does not hold up** | 541 | 57 | -0.12 | 0.75 | 35% | -95% | 95% | Does not hold up | -0.13 | -64% | -0.07 | -0.12 | stop 1.5 ATR, targets A, fade |
| Confluence: exhaustion | 15m | **Does not hold up** | 7311 | 60 | -0.14 | 0.68 | 2% | -100% | 100% | Does not hold up | -0.16 | -100% | -0.12 | -0.15 | stop 2.5 ATR, targets C |
| SMA stack lines up | 15m | **Does not hold up** | 5928 | 59 | -0.15 | 0.65 | 2% | -100% | 100% | Does not hold up | -0.14 | -100% | -0.15 | -0.15 | stop 2.5 ATR, targets C, trend filter |
| Smart Money Oscillator | 15m | **Does not hold up** | 13532 | 58 | -0.16 | 0.64 | 2% | -100% | 100% | Does not hold up | -0.19 | -100% | -0.16 | -0.16 | stop 2.5 ATR, targets C, trend filter |
| PVSRA 200% vector candle | 15m | **Does not hold up** | 19802 | 58 | -0.16 | 0.64 | 0% | -100% | 100% | Does not hold up | -0.18 | -100% | -0.17 | -0.15 | stop 2.5 ATR, targets C, trend filter, fade |
| Confluence: momentum reversal | 15m | **Does not hold up** | 21256 | 62 | -0.16 | 0.53 | 0% | -100% | 100% | Does not hold up | -0.17 | -100% | -0.15 | -0.17 | stop 2.5 ATR, targets A |
| Mid-Low TF Calls (baseline) | 15m | **Does not hold up** | 7349 | 58 | -0.16 | 0.62 | 2% | -100% | 100% | Does not hold up | -0.17 | -100% | -0.16 | -0.17 | stop 2.5 ATR, targets C, trend filter |
| Supply / demand BOS | 15m | **Does not hold up** | 12673 | 58 | -0.17 | 0.62 | 0% | -100% | 100% | Does not hold up | -0.18 | -100% | -0.18 | -0.17 | stop 2.5 ATR, targets C, trend filter |
| TTM EMA cloud cross | 15m | **Does not hold up** | 11298 | 58 | -0.18 | 0.61 | 0% | -100% | 100% | Does not hold up | -0.20 | -100% | -0.20 | -0.16 | stop 2.5 ATR, targets C, trend filter |
| Confluence: volume divergence | 15m | **Does not hold up** | 4973 | 58 | -0.18 | 0.59 | 6% | -100% | 100% | Does not hold up | -0.20 | -100% | -0.20 | -0.17 | stop 2.5 ATR, targets C, trend filter |
| Confluence: RSI divergence | 15m | **Does not hold up** | 6296 | 58 | -0.19 | 0.59 | 0% | -100% | 100% | Does not hold up | -0.19 | -100% | -0.23 | -0.14 | stop 2.5 ATR, targets C |
| Confluence: exhaustion | 1h | **Too few trades to judge** | 68 | 66 | 0.00 | 1.01 | 0% | +7% | 18% | Too few trades to judge | -0.01 | +6% | 0.07 | -0.04 | stop 2.5 ATR, targets C, trend filter |
| Fomo Finder +3 / -3 | 2h | **Too few trades to judge** | 62 | 44 | -0.16 | 0.73 | 0% | -41% | 63% | Too few trades to judge | -0.24 | -25% | 0.17 | -0.19 | stop 1.5 ATR, targets C, trend filter, fade |
| Confluence: exhaustion warning | 15m | **Too few trades to judge** | 47 | 47 | -0.30 | 0.48 | 0% | -38% | 39% | Too few trades to judge | -0.29 | -12% | -0.53 | -0.06 | stop 1.5 ATR, targets A |
| Confluence: exhaustion warning | 1h | **Too few trades to judge** | 24 | 50 | -0.31 | 0.47 | 0% | -22% | 28% | Too few trades to judge | -0.13 | -2% | -0.02 | -0.52 | stop 1.5 ATR, targets A |
| Confluence: exhaustion warning | 2h | **Too few trades to judge** | 12 | 25 | -0.72 | 0.09 | 0% | -30% | 30% | Too few trades to judge | -0.60 | -14% | -0.14 | -0.92 | stop 1.5 ATR, targets A |

### Confluence: momentum reversal on 2h (taker): coin by coin, last 40%

| Coin | Top 20? | Trades | Win % | Avg R | PF |
|---|---|---|---|---|---|
| ENA |  | 12 | 100 | 0.33 | - |
| ICP |  | 14 | 93 | 0.32 | 5.29 |
| SOL | yes | 15 | 93 | 0.31 | 5.39 |
| HBAR | yes | 8 | 88 | 0.29 | 3.17 |
| AAVE |  | 23 | 96 | 0.26 | 6.77 |
| HYPE | yes | 8 | 88 | 0.23 | 2.75 |
| ALGO |  | 18 | 89 | 0.21 | 2.77 |
| INJ |  | 13 | 92 | 0.19 | 3.33 |
| PEPE |  | 19 | 89 | 0.18 | 2.57 |
| AVAX | yes | 12 | 83 | 0.13 | 1.75 |
| UNI | yes | 19 | 74 | 0.13 | 1.58 |
| CRO |  | 21 | 81 | 0.11 | 1.54 |
| ETH | yes | 20 | 80 | 0.11 | 1.50 |
| XDC |  | 19 | 84 | 0.10 | 1.59 |
| DOGE | yes | 23 | 78 | 0.10 | 1.43 |
| TAO |  | 21 | 81 | 0.09 | 1.47 |
| NEAR | yes | 20 | 80 | 0.09 | 1.44 |
| BCH | yes | 21 | 86 | 0.09 | 1.60 |
| LINK | yes | 24 | 79 | 0.07 | 1.34 |
| PUMP |  | 17 | 76 | 0.07 | 1.29 |
| XLM | yes | 17 | 76 | 0.04 | 1.19 |
| RENDER |  | 11 | 73 | 0.04 | 1.13 |
| ARB |  | 18 | 78 | 0.04 | 1.15 |
| BTC | yes | 20 | 75 | 0.03 | 1.09 |
| SHIB |  | 23 | 74 | 0.02 | 1.08 |
| CAKE |  | 18 | 72 | 0.02 | 1.06 |
| POL |  | 18 | 78 | 0.01 | 1.04 |
| XRP | yes | 17 | 76 | -0.03 | 0.90 |
| BNB | yes | 14 | 71 | -0.03 | 0.87 |
| ZEC | yes | 21 | 71 | -0.03 | 0.88 |
| ETC |  | 13 | 69 | -0.04 | 0.85 |
| LTC | yes | 19 | 74 | -0.04 | 0.85 |
| ATOM |  | 21 | 71 | -0.05 | 0.85 |
| ZRO |  | 18 | 72 | -0.05 | 0.82 |
| NEXO |  | 10 | 70 | -0.07 | 0.77 |
| DOT |  | 20 | 70 | -0.10 | 0.67 |
| SUI | yes | 14 | 64 | -0.12 | 0.69 |
| KAS |  | 20 | 60 | -0.13 | 0.68 |
| QNT |  | 18 | 61 | -0.14 | 0.62 |
| ONDO |  | 16 | 56 | -0.14 | 0.68 |
| STX |  | 11 | 64 | -0.16 | 0.57 |
| ADA | yes | 17 | 59 | -0.21 | 0.52 |
| FLR |  | 18 | 56 | -0.25 | 0.42 |
| WLD |  | 17 | 59 | -0.25 | 0.41 |
| XMR | yes | 18 | 56 | -0.28 | 0.40 |
| TRX | yes | 25 | 36 | -0.29 | 0.32 |
| ASTER |  | 2 | 50 | -0.47 | 0.10 |

### Mid-Low TF Calls (baseline) on 2h (taker): coin by coin, last 40%

| Coin | Top 20? | Trades | Win % | Avg R | PF |
|---|---|---|---|---|---|
| MNT |  | 2 | 50 | 0.33 | 9.43 |
| TAO |  | 47 | 72 | 0.18 | 1.73 |
| AVAX | yes | 43 | 72 | 0.17 | 1.64 |
| BNB | yes | 33 | 76 | 0.16 | 1.62 |
| UNI | yes | 46 | 74 | 0.14 | 1.52 |
| CRO |  | 51 | 73 | 0.13 | 1.45 |
| AAVE |  | 53 | 70 | 0.12 | 1.40 |
| DOGE | yes | 43 | 74 | 0.12 | 1.43 |
| HYPE | yes | 20 | 65 | 0.11 | 1.34 |
| ETC |  | 36 | 67 | 0.10 | 1.38 |
| ICP |  | 50 | 68 | 0.10 | 1.30 |
| INJ |  | 46 | 70 | 0.09 | 1.27 |
| LINK | yes | 47 | 70 | 0.07 | 1.22 |
| WLD |  | 35 | 66 | 0.07 | 1.22 |
| BCH | yes | 43 | 70 | 0.05 | 1.15 |
| XLM | yes | 45 | 64 | 0.04 | 1.11 |
| NEXO |  | 45 | 71 | 0.03 | 1.12 |
| ENA |  | 27 | 63 | 0.03 | 1.08 |
| DOT |  | 52 | 67 | 0.03 | 1.09 |
| BTC | yes | 45 | 69 | 0.02 | 1.07 |
| ARB |  | 39 | 67 | 0.02 | 1.07 |
| SUI | yes | 47 | 66 | 0.01 | 1.04 |
| ZRO |  | 42 | 64 | 0.01 | 1.03 |
| PUMP |  | 41 | 63 | 0.01 | 1.03 |
| XMR | yes | 48 | 62 | 0.01 | 1.02 |
| ASTER |  | 20 | 60 | 0.00 | 1.01 |
| SOL | yes | 46 | 63 | -0.01 | 0.97 |
| STX |  | 42 | 64 | -0.01 | 0.97 |
| SHIB |  | 42 | 60 | -0.03 | 0.93 |
| PEPE |  | 39 | 62 | -0.03 | 0.92 |
| XDC |  | 48 | 65 | -0.04 | 0.90 |
| ETH | yes | 46 | 63 | -0.04 | 0.90 |
| NEAR | yes | 46 | 63 | -0.04 | 0.88 |
| POL |  | 46 | 61 | -0.04 | 0.89 |
| FLR |  | 43 | 67 | -0.05 | 0.86 |
| ZEC | yes | 57 | 60 | -0.05 | 0.87 |
| HBAR | yes | 37 | 59 | -0.06 | 0.86 |
| ONDO |  | 42 | 60 | -0.06 | 0.85 |
| CAKE |  | 36 | 58 | -0.07 | 0.84 |
| TRX | yes | 47 | 57 | -0.08 | 0.83 |
| XRP | yes | 51 | 61 | -0.08 | 0.79 |
| LTC | yes | 42 | 57 | -0.11 | 0.75 |
| RENDER |  | 43 | 51 | -0.12 | 0.73 |
| QNT |  | 46 | 54 | -0.14 | 0.66 |
| ALGO |  | 41 | 56 | -0.15 | 0.68 |
| KAS |  | 49 | 55 | -0.15 | 0.67 |
| ATOM |  | 40 | 55 | -0.16 | 0.64 |
| ADA | yes | 39 | 56 | -0.18 | 0.60 |

### Confluence: exhaustion on 2h (taker): coin by coin, last 40%

| Coin | Top 20? | Trades | Win % | Avg R | PF |
|---|---|---|---|---|---|
| NEXO |  | 15 | 93 | 0.31 | 5.55 |
| XDC |  | 37 | 81 | 0.15 | 2.00 |
| TAO |  | 47 | 83 | 0.15 | 1.84 |
| XMR | yes | 22 | 77 | 0.13 | 1.55 |
| ONDO |  | 41 | 83 | 0.12 | 1.69 |
| RENDER |  | 41 | 83 | 0.11 | 1.64 |
| DOGE | yes | 44 | 75 | 0.09 | 1.36 |
| HYPE | yes | 22 | 82 | 0.09 | 1.47 |
| DOT |  | 43 | 81 | 0.08 | 1.44 |
| LINK | yes | 55 | 82 | 0.08 | 1.43 |
| XLM | yes | 48 | 77 | 0.05 | 1.21 |
| ENA |  | 42 | 76 | 0.05 | 1.19 |
| CRO |  | 41 | 76 | 0.03 | 1.13 |
| ATOM |  | 47 | 79 | 0.03 | 1.17 |
| POL |  | 37 | 78 | 0.03 | 1.15 |
| WLD |  | 45 | 76 | 0.02 | 1.09 |
| CAKE |  | 45 | 76 | 0.02 | 1.06 |
| INJ |  | 47 | 74 | 0.01 | 1.04 |
| AAVE |  | 54 | 76 | 0.01 | 1.04 |
| UNI | yes | 57 | 74 | 0.01 | 1.03 |
| PEPE |  | 48 | 73 | -0.01 | 0.98 |
| SUI | yes | 47 | 72 | -0.02 | 0.95 |
| STX |  | 38 | 71 | -0.02 | 0.94 |
| SHIB |  | 41 | 73 | -0.02 | 0.94 |
| ICP |  | 38 | 71 | -0.02 | 0.92 |
| ASTER |  | 16 | 69 | -0.02 | 0.93 |
| ARB |  | 52 | 73 | -0.02 | 0.92 |
| AVAX | yes | 44 | 73 | -0.03 | 0.88 |
| ADA | yes | 52 | 71 | -0.04 | 0.88 |
| SOL | yes | 41 | 71 | -0.04 | 0.88 |
| HBAR | yes | 40 | 70 | -0.04 | 0.88 |
| PUMP |  | 28 | 71 | -0.05 | 0.84 |
| XRP | yes | 56 | 70 | -0.05 | 0.85 |
| ZRO |  | 38 | 68 | -0.05 | 0.84 |
| ETH | yes | 52 | 71 | -0.05 | 0.83 |
| KAS |  | 55 | 67 | -0.08 | 0.78 |
| ALGO |  | 43 | 70 | -0.08 | 0.74 |
| BCH | yes | 57 | 68 | -0.08 | 0.74 |
| FLR |  | 69 | 70 | -0.09 | 0.74 |
| ETC |  | 38 | 63 | -0.12 | 0.68 |
| LTC | yes | 45 | 67 | -0.13 | 0.64 |
| BTC | yes | 49 | 65 | -0.13 | 0.65 |
| QNT |  | 34 | 62 | -0.13 | 0.67 |
| ZEC | yes | 55 | 64 | -0.15 | 0.60 |
| BNB | yes | 33 | 61 | -0.16 | 0.61 |
| TRX | yes | 77 | 58 | -0.17 | 0.51 |
| NEAR | yes | 41 | 56 | -0.27 | 0.39 |
| MNT |  | 9 | 11 | -0.74 | 0.08 |

## Maker-style costs: 0.02% fee + 0.00% slippage per side

| Indicator | TF | Verdict (top 50) | Trades | Win % | Avg R | PF | Coins profitable | Account | Max DD | Top 20: verdict | Top 20: Avg R | Top 20: account | Longs Avg R | Shorts Avg R | Settings |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Confluence: momentum reversal | 2h | **Holds up** | 900 | 64 | 0.07 | 1.19 | 67% | +105% | 85% | Holds up | 0.10 | +145% | 0.03 | 0.10 | stop 1.5 ATR, targets A, trend filter |
| SMA stack lines up | 2h | **Marginal** | 1920 | 53 | 0.03 | 1.06 | 57% | -99% | 100% | Marginal | 0.05 | -19% | 0.02 | 0.03 | stop 1.5 ATR, targets C |
| Confluence: exhaustion | 2h | **Marginal** | 2066 | 72 | 0.02 | 1.06 | 60% | -100% | 106% | Does not hold up | -0.01 | -91% | 0.09 | -0.05 | stop 2.5 ATR, targets A |
| SMA stack lines up | 1h | **Does not hold up** | 3616 | 51 | 0.02 | 1.04 | 49% | -100% | 100% | Does not hold up | 0.02 | -93% | -0.04 | 0.06 | stop 1.5 ATR, targets C, trend filter |
| Smart Money Oscillator | 2h | **Does not hold up** | 3727 | 63 | 0.01 | 1.04 | 60% | -100% | 100% | Does not hold up | 0.01 | -93% | -0.00 | 0.02 | stop 2.5 ATR, targets C, trend filter |
| Confluence: volume divergence | 2h | **Does not hold up** | 1250 | 63 | 0.01 | 1.03 | 55% | -72% | 94% | Does not hold up | 0.02 | -22% | 0.02 | 0.00 | stop 2.5 ATR, targets C, trend filter |
| Mid-Low TF Calls (baseline) | 2h | **Does not hold up** | 2328 | 61 | 0.01 | 1.02 | 57% | -100% | 100% | Marginal | 0.03 | -54% | -0.03 | 0.03 | stop 1.5 ATR, targets A, trend filter |
| Confluence: RSI divergence | 1h | **Does not hold up** | 756 | 50 | 0.01 | 1.02 | 49% | -77% | 94% | Holds up | 0.12 | +171% | 0.07 | -0.03 | stop 1.5 ATR, targets C, trend filter |
| Supply / demand BOS | 2h | **Does not hold up** | 3387 | 51 | 0.00 | 1.01 | 51% | -100% | 100% | Does not hold up | 0.02 | -89% | -0.02 | 0.02 | stop 1.5 ATR, targets C, trend filter |
| Confluence: RSI divergence | 2h | **Does not hold up** | 356 | 52 | 0.00 | 1.01 | 53% | -40% | 82% | Too few trades to judge | 0.00 | -12% | -0.02 | 0.02 | stop 1.5 ATR, targets C, trend filter |
| Confluence: momentum reversal | 1h | **Does not hold up** | 1542 | 63 | 0.00 | 1.01 | 55% | -97% | 98% | Holds up | 0.06 | +175% | 0.01 | -0.00 | stop 2.5 ATR, targets C, trend filter |
| Confluence: volume divergence | 1h | **Does not hold up** | 2699 | 50 | 0.00 | 1.00 | 46% | -100% | 100% | Does not hold up | 0.02 | -68% | -0.02 | 0.02 | stop 1.5 ATR, targets C, trend filter |
| TTM EMA cloud cross | 2h | **Does not hold up** | 3656 | 50 | -0.01 | 0.99 | 57% | -100% | 100% | Does not hold up | 0.01 | -99% | -0.03 | 0.01 | stop 1.5 ATR, targets C, trend filter |
| Supply / demand BOS | 1h | **Does not hold up** | 6588 | 62 | -0.01 | 0.97 | 38% | -100% | 100% | Does not hold up | 0.01 | -97% | -0.01 | -0.02 | stop 2.5 ATR, targets C, trend filter |
| Mid-Low TF Calls (baseline) | 1h | **Does not hold up** | 4375 | 50 | -0.02 | 0.96 | 46% | -100% | 100% | Does not hold up | -0.02 | -100% | -0.04 | -0.01 | stop 1.5 ATR, targets C, trend filter |
| TTM EMA cloud cross | 1h | **Does not hold up** | 7111 | 50 | -0.02 | 0.95 | 45% | -100% | 100% | Does not hold up | -0.01 | -100% | -0.05 | -0.01 | stop 1.5 ATR, targets C, trend filter |
| SMA stack lines up | 15m | **Does not hold up** | 5928 | 62 | -0.03 | 0.94 | 30% | -100% | 100% | Does not hold up | -0.00 | -98% | -0.03 | -0.02 | stop 2.5 ATR, targets C, trend filter |
| Smart Money Oscillator | 15m | **Does not hold up** | 13532 | 63 | -0.03 | 0.93 | 30% | -100% | 100% | Does not hold up | -0.04 | -100% | -0.04 | -0.02 | stop 2.5 ATR, targets C, trend filter |
| PVSRA 200% vector candle | 15m | **Does not hold up** | 19802 | 63 | -0.03 | 0.93 | 36% | -100% | 100% | Does not hold up | -0.03 | -100% | -0.04 | -0.01 | stop 2.5 ATR, targets C, trend filter, fade |
| Mid-Low TF Calls (baseline) | 15m | **Does not hold up** | 7349 | 63 | -0.03 | 0.92 | 38% | -100% | 100% | Does not hold up | -0.03 | -100% | -0.03 | -0.03 | stop 2.5 ATR, targets C, trend filter |
| Smart Money Oscillator | 1h | **Does not hold up** | 8551 | 50 | -0.03 | 0.94 | 38% | -100% | 100% | Does not hold up | -0.06 | -100% | -0.03 | -0.03 | stop 1.5 ATR, targets C, trend filter |
| PVSRA 200% vector candle | 1h | **Does not hold up** | 17611 | 70 | -0.03 | 0.90 | 25% | -100% | 100% | Does not hold up | -0.02 | -100% | -0.04 | -0.03 | stop 2.5 ATR, targets A, trend filter, follow |
| Confluence: exhaustion | 15m | **Does not hold up** | 9172 | 51 | -0.03 | 0.94 | 38% | -100% | 100% | Does not hold up | -0.05 | -100% | -0.01 | -0.05 | stop 1.5 ATR, targets C |
| PVSRA 200% vector candle | 2h | **Does not hold up** | 8583 | 69 | -0.03 | 0.89 | 21% | -100% | 100% | Does not hold up | -0.03 | -100% | -0.05 | -0.02 | stop 2.5 ATR, targets A, trend filter, follow |
| TTM EMA cloud cross | 15m | **Does not hold up** | 11298 | 62 | -0.04 | 0.91 | 23% | -100% | 100% | Does not hold up | -0.05 | -100% | -0.06 | -0.02 | stop 2.5 ATR, targets C, trend filter |
| Fomo Finder +3 / -3 | 15m | **Does not hold up** | 541 | 57 | -0.04 | 0.91 | 41% | -73% | 81% | Does not hold up | -0.05 | -38% | -0.02 | -0.04 | stop 1.5 ATR, targets A, fade |
| Supply / demand BOS | 15m | **Does not hold up** | 12673 | 61 | -0.04 | 0.89 | 17% | -100% | 100% | Does not hold up | -0.04 | -100% | -0.05 | -0.03 | stop 2.5 ATR, targets C, trend filter |
| Confluence: volume divergence | 15m | **Does not hold up** | 4973 | 62 | -0.04 | 0.89 | 23% | -100% | 100% | Does not hold up | -0.05 | -99% | -0.07 | -0.03 | stop 2.5 ATR, targets C, trend filter |
| Fomo Finder +3 / -3 | 1h | **Does not hold up** | 1058 | 47 | -0.05 | 0.91 | 35% | -98% | 99% | Marginal | 0.05 | +9% | -0.04 | -0.13 | stop 1.5 ATR, targets C, trend filter, follow |
| Confluence: RSI divergence | 15m | **Does not hold up** | 6632 | 70 | -0.05 | 0.83 | 21% | -100% | 100% | Does not hold up | -0.04 | -100% | -0.08 | -0.02 | stop 2.5 ATR, targets A |
| Confluence: momentum reversal | 15m | **Does not hold up** | 2819 | 61 | -0.06 | 0.84 | 28% | -100% | 100% | Does not hold up | -0.07 | -99% | -0.09 | -0.05 | stop 2.5 ATR, targets C, trend filter |
| Confluence: exhaustion | 1h | **Too few trades to judge** | 70 | 61 | 0.14 | 1.35 | 0% | +41% | 13% | Too few trades to judge | 0.22 | +34% | 0.12 | 0.15 | stop 1.5 ATR, targets C, trend filter |
| Fomo Finder +3 / -3 | 2h | **Too few trades to judge** | 62 | 44 | -0.11 | 0.81 | 0% | -33% | 59% | Too few trades to judge | -0.19 | -21% | 0.21 | -0.14 | stop 1.5 ATR, targets C, trend filter, fade |
| Confluence: exhaustion warning | 15m | **Too few trades to judge** | 47 | 53 | -0.12 | 0.75 | 0% | -21% | 23% | Too few trades to judge | -0.11 | -5% | -0.33 | 0.10 | stop 1.5 ATR, targets A |
| Confluence: exhaustion warning | 1h | **Too few trades to judge** | 24 | 50 | -0.21 | 0.60 | 0% | -15% | 24% | Too few trades to judge | -0.01 | +2% | 0.09 | -0.42 | stop 1.5 ATR, targets A |
| Confluence: exhaustion warning | 2h | **Too few trades to judge** | 12 | 25 | -0.67 | 0.12 | 0% | -29% | 29% | Too few trades to judge | -0.54 | -13% | -0.07 | -0.87 | stop 1.5 ATR, targets A |

### Confluence: momentum reversal on 2h (maker): coin by coin, last 40%

| Coin | Top 20? | Trades | Win % | Avg R | PF |
|---|---|---|---|---|---|
| ENA |  | 14 | 86 | 0.42 | 3.94 |
| HYPE | yes | 9 | 78 | 0.36 | 2.58 |
| SOL | yes | 18 | 78 | 0.33 | 2.43 |
| ICP |  | 16 | 75 | 0.30 | 2.19 |
| LINK | yes | 25 | 76 | 0.28 | 2.14 |
| PEPE |  | 20 | 80 | 0.26 | 2.27 |
| BNB | yes | 14 | 79 | 0.24 | 2.05 |
| CRO |  | 22 | 73 | 0.24 | 1.84 |
| DOGE | yes | 23 | 70 | 0.23 | 1.72 |
| HBAR | yes | 11 | 64 | 0.22 | 1.61 |
| ETH | yes | 23 | 70 | 0.21 | 1.67 |
| NEAR | yes | 22 | 73 | 0.21 | 1.75 |
| ARB |  | 22 | 73 | 0.19 | 1.70 |
| INJ |  | 16 | 75 | 0.18 | 1.69 |
| PUMP |  | 19 | 68 | 0.17 | 1.54 |
| XRP | yes | 18 | 72 | 0.17 | 1.58 |
| BCH | yes | 24 | 71 | 0.14 | 1.46 |
| BTC | yes | 21 | 67 | 0.14 | 1.39 |
| CAKE |  | 21 | 67 | 0.13 | 1.45 |
| ALGO |  | 19 | 68 | 0.12 | 1.39 |
| POL |  | 21 | 71 | 0.12 | 1.42 |
| UNI | yes | 22 | 59 | 0.11 | 1.30 |
| RENDER |  | 11 | 64 | 0.11 | 1.30 |
| ONDO |  | 16 | 56 | 0.10 | 1.22 |
| TAO |  | 22 | 68 | 0.08 | 1.26 |
| AAVE |  | 29 | 69 | 0.08 | 1.24 |
| KAS |  | 21 | 57 | 0.06 | 1.15 |
| XLM | yes | 20 | 65 | 0.06 | 1.17 |
| ZEC | yes | 24 | 62 | 0.06 | 1.15 |
| DOT |  | 24 | 67 | 0.03 | 1.10 |
| ZRO |  | 20 | 65 | 0.02 | 1.06 |
| TRX | yes | 26 | 62 | -0.01 | 0.98 |
| ATOM |  | 25 | 60 | -0.02 | 0.95 |
| AVAX | yes | 13 | 62 | -0.03 | 0.92 |
| XDC |  | 22 | 64 | -0.04 | 0.88 |
| ETC |  | 15 | 60 | -0.06 | 0.86 |
| SHIB |  | 23 | 52 | -0.09 | 0.82 |
| QNT |  | 20 | 55 | -0.10 | 0.79 |
| SUI | yes | 17 | 53 | -0.11 | 0.77 |
| LTC | yes | 22 | 55 | -0.12 | 0.74 |
| WLD |  | 18 | 56 | -0.15 | 0.66 |
| ADA | yes | 21 | 48 | -0.17 | 0.69 |
| XMR | yes | 22 | 50 | -0.18 | 0.65 |
| FLR |  | 21 | 48 | -0.19 | 0.60 |
| NEXO |  | 10 | 50 | -0.20 | 0.61 |
| ASTER |  | 3 | 33 | -0.33 | 0.51 |
| STX |  | 15 | 33 | -0.52 | 0.23 |

### SMA stack lines up on 2h (maker): coin by coin, last 40%

| Coin | Top 20? | Trades | Win % | Avg R | PF |
|---|---|---|---|---|---|
| BNB | yes | 28 | 64 | 0.34 | 1.91 |
| SOL | yes | 37 | 68 | 0.33 | 2.09 |
| AVAX | yes | 40 | 68 | 0.32 | 1.95 |
| PUMP |  | 32 | 62 | 0.26 | 1.72 |
| KAS |  | 36 | 56 | 0.25 | 1.56 |
| XMR | yes | 49 | 61 | 0.24 | 1.61 |
| BTC | yes | 45 | 62 | 0.21 | 1.53 |
| WLD |  | 36 | 56 | 0.21 | 1.46 |
| STX |  | 44 | 59 | 0.19 | 1.47 |
| ZEC | yes | 35 | 66 | 0.19 | 1.55 |
| XRP | yes | 39 | 62 | 0.16 | 1.41 |
| ATOM |  | 33 | 52 | 0.14 | 1.29 |
| INJ |  | 36 | 61 | 0.14 | 1.35 |
| HBAR | yes | 52 | 62 | 0.13 | 1.34 |
| FLR |  | 39 | 59 | 0.12 | 1.29 |
| ETH | yes | 43 | 58 | 0.11 | 1.25 |
| POL |  | 42 | 52 | 0.08 | 1.17 |
| ZRO |  | 44 | 59 | 0.08 | 1.19 |
| AAVE |  | 43 | 53 | 0.07 | 1.15 |
| ETC |  | 44 | 48 | 0.06 | 1.10 |
| NEAR | yes | 48 | 48 | 0.03 | 1.07 |
| MNT |  | 1 | 100 | 0.03 | - |
| ASTER |  | 23 | 52 | 0.03 | 1.06 |
| CAKE |  | 39 | 51 | 0.03 | 1.05 |
| ARB |  | 42 | 50 | 0.01 | 1.02 |
| QNT |  | 44 | 52 | 0.01 | 1.01 |
| DOGE | yes | 48 | 52 | 0.00 | 1.01 |
| ENA |  | 29 | 45 | 0.00 | 1.00 |
| CRO |  | 47 | 51 | -0.00 | 1.00 |
| LINK | yes | 41 | 56 | -0.01 | 0.98 |
| ADA | yes | 39 | 49 | -0.01 | 0.97 |
| TAO |  | 44 | 50 | -0.02 | 0.95 |
| ALGO |  | 40 | 50 | -0.04 | 0.92 |
| TRX | yes | 46 | 50 | -0.04 | 0.92 |
| NEXO |  | 43 | 47 | -0.05 | 0.91 |
| RENDER |  | 42 | 48 | -0.06 | 0.88 |
| PEPE |  | 35 | 51 | -0.07 | 0.85 |
| SHIB |  | 44 | 48 | -0.08 | 0.86 |
| XLM | yes | 48 | 50 | -0.09 | 0.83 |
| UNI | yes | 50 | 50 | -0.09 | 0.83 |
| HYPE | yes | 22 | 50 | -0.11 | 0.79 |
| SUI | yes | 47 | 47 | -0.11 | 0.80 |
| XDC |  | 52 | 48 | -0.13 | 0.76 |
| LTC | yes | 34 | 53 | -0.14 | 0.71 |
| DOT |  | 41 | 44 | -0.15 | 0.74 |
| ICP |  | 48 | 38 | -0.30 | 0.53 |
| ONDO |  | 41 | 39 | -0.31 | 0.50 |
| BCH | yes | 45 | 31 | -0.36 | 0.49 |

### SMA stack lines up on 1h (maker): coin by coin, last 40%

| Coin | Top 20? | Trades | Win % | Avg R | PF |
|---|---|---|---|---|---|
| FLR |  | 76 | 66 | 0.30 | 1.85 |
| STX |  | 78 | 64 | 0.22 | 1.61 |
| ETH | yes | 77 | 60 | 0.22 | 1.53 |
| ENA |  | 56 | 55 | 0.21 | 1.46 |
| DOGE | yes | 85 | 56 | 0.19 | 1.42 |
| ARB |  | 80 | 57 | 0.17 | 1.40 |
| CRO |  | 80 | 57 | 0.16 | 1.36 |
| AAVE |  | 82 | 52 | 0.14 | 1.29 |
| ZEC | yes | 73 | 55 | 0.13 | 1.28 |
| NEAR | yes | 84 | 58 | 0.12 | 1.29 |
| BNB | yes | 51 | 57 | 0.12 | 1.26 |
| WLD |  | 66 | 56 | 0.12 | 1.26 |
| QNT |  | 83 | 57 | 0.11 | 1.25 |
| ETC |  | 75 | 51 | 0.11 | 1.21 |
| POL |  | 76 | 57 | 0.10 | 1.22 |
| ZRO |  | 83 | 53 | 0.08 | 1.18 |
| XRP | yes | 78 | 53 | 0.08 | 1.16 |
| SOL | yes | 76 | 54 | 0.06 | 1.13 |
| XLM | yes | 83 | 57 | 0.06 | 1.12 |
| KAS |  | 79 | 51 | 0.04 | 1.09 |
| BCH | yes | 77 | 53 | 0.02 | 1.03 |
| BTC | yes | 79 | 52 | 0.02 | 1.03 |
| ICP |  | 86 | 51 | 0.01 | 1.02 |
| SHIB |  | 81 | 49 | -0.00 | 1.00 |
| UNI | yes | 82 | 49 | -0.00 | 0.99 |
| HYPE | yes | 34 | 56 | -0.01 | 0.98 |
| CAKE |  | 68 | 49 | -0.01 | 0.97 |
| SUI | yes | 94 | 48 | -0.02 | 0.96 |
| XMR | yes | 92 | 52 | -0.02 | 0.95 |
| TRX | yes | 80 | 54 | -0.02 | 0.95 |
| TAO |  | 80 | 49 | -0.03 | 0.95 |
| INJ |  | 79 | 49 | -0.03 | 0.94 |
| PUMP |  | 60 | 50 | -0.03 | 0.93 |
| PEPE |  | 82 | 48 | -0.04 | 0.92 |
| HBAR | yes | 81 | 49 | -0.05 | 0.91 |
| LTC | yes | 78 | 49 | -0.06 | 0.89 |
| LINK | yes | 89 | 45 | -0.07 | 0.87 |
| MNT |  | 2 | 50 | -0.07 | 0.72 |
| XDC |  | 79 | 49 | -0.09 | 0.84 |
| ONDO |  | 79 | 46 | -0.09 | 0.83 |
| ALGO |  | 66 | 44 | -0.11 | 0.81 |
| ATOM |  | 76 | 43 | -0.11 | 0.81 |
| DOT |  | 85 | 45 | -0.11 | 0.80 |
| ADA | yes | 84 | 44 | -0.13 | 0.78 |
| AVAX | yes | 86 | 42 | -0.14 | 0.77 |
| RENDER |  | 88 | 43 | -0.19 | 0.68 |
| NEXO |  | 86 | 43 | -0.20 | 0.67 |
| ASTER |  | 42 | 38 | -0.29 | 0.56 |

Top 20 coins used: BTC, ETH, BNB, XRP, SOL, TRX, HYPE, ZEC, DOGE, XMR, LINK, ADA, XLM, BCH, NEAR, LTC, AVAX, SUI, UNI, HBAR

