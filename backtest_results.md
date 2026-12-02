# TTM backtest

fee 0.06%/side, next-bar-open entry, stop-first, max 48 bars, 60/40 in/out-of-sample split

Combos tested: 1884. Win >=70% in BOTH halves and profitable: 3. Out-of-sample win >=75% (any expectancy): 279.

## Robust (win >=70% both halves, profitable both halves)

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| ETH | 4h | boll_fade | short | 3.0x | 1.5x | 53/40 | 73.6% / 80.0% | 0.079 / 0.169 | 1.83 | 2.6R |
| ETH | 4h | boll_fade | short | 3.0x | 1.0x | 59/41 | 79.7% / 82.9% | 0.037 / 0.079 | 1.45 | 2.8R |
| ETH | 4h | donchian | short | 3.0x | 0.75x | 80/45 | 86.2% / 82.2% | 0.059 / 0.004 | 1.02 | 4.1R |

## Best out-of-sample expectancy

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| XRP | 4h | boll_fade | short | 1.0x | 3.0x | 54/41 | 31.5% / 41.5% | 0.186 / 0.536 | 1.85 | 3.3R |
| XRP | 4h | boll_fade | short | 1.0x | 2.0x | 55/44 | 40.0% / 50.0% | 0.129 / 0.426 | 1.79 | 3.3R |
| XRP | 4h | boll_fade | short | 1.5x | 3.0x | 52/40 | 40.4% / 50.0% | 0.136 / 0.418 | 1.79 | 3.5R |
| XRP | 2h | boll_fade | short | 1.5x | 3.0x | 122/88 | 36.9% / 46.6% | 0.023 / 0.281 | 1.5 | 7.5R |
| XRP | 4h | boll_fade | short | 1.5x | 2.0x | 53/43 | 49.1% / 58.1% | 0.098 / 0.307 | 1.7 | 3.2R |
| ETH | 4h | boll_fade | short | 1.5x | 1.5x | 65/46 | 53.8% / 67.4% | 0.026 / 0.288 | 1.84 | 4.3R |
| XRP | 2h | boll_fade | short | 1.0x | 3.0x | 130/97 | 29.2% / 33.0% | 0.051 / 0.197 | 1.27 | 10.2R |
| XRP | 1h | donchian | long | 1.0x | 3.0x | 239/139 | 30.5% / 33.1% | 0.035 / 0.157 | 1.2 | 21.6R |
| ETH | 4h | boll_fade | short | 1.5x | 2.0x | 65/46 | 47.7% / 56.5% | 0.062 / 0.252 | 1.55 | 5.0R |
| XRP | 4h | boll_fade | short | 1.0x | 1.5x | 56/44 | 44.6% / 52.3% | 0.046 / 0.232 | 1.45 | 4.3R |
| ETH | 4h | boll_fade | short | 3.0x | 2.0x | 53/39 | 69.8% / 76.9% | 0.139 / 0.236 | 1.99 | 2.4R |
| ETH | 4h | boll_fade | short | 2.0x | 2.0x | 63/46 | 52.4% / 63.0% | 0.01 / 0.197 | 1.51 | 4.2R |
| XRP | 4h | boll_fade | short | 2.0x | 3.0x | 46/39 | 47.8% / 48.7% | 0.136 / 0.191 | 1.37 | 4.6R |
| ETH | 4h | boll_fade | short | 3.0x | 1.5x | 53/40 | 73.6% / 80.0% | 0.079 / 0.169 | 1.83 | 2.6R |
| XRP | 4h | boll_fade | short | 1.5x | 1.5x | 54/43 | 53.7% / 60.5% | 0.028 / 0.16 | 1.38 | 3.2R |
| ETH | 4h | boll_fade | short | 1.5x | 1.0x | 66/46 | 63.6% / 71.7% | 0.01 / 0.143 | 1.48 | 4.0R |
| BTC | 4h | boll_fade | short | 1.5x | 3.0x | 69/46 | 37.7% / 41.3% | 0.024 / 0.127 | 1.2 | 12.0R |
| XRP | 4h | boll_fade | short | 2.0x | 2.0x | 48/43 | 58.3% / 58.1% | 0.132 / 0.126 | 1.29 | 4.7R |
| ETH | 4h | donchian | short | 3.0x | 3.0x | 42/25 | 50.0% / 60.0% | 0.035 / 0.164 | 1.4 | 5.3R |
| ETH | 4h | boll_fade | short | 3.0x | 3.0x | 46/36 | 54.3% / 61.1% | 0.026 / 0.129 | 1.33 | 3.6R |
| ETH | 4h | boll_fade | long | 2.0x | 3.0x | 54/41 | 44.4% / 46.3% | 0.029 / 0.106 | 1.2 | 7.0R |
| BTC | 4h | boll_fade | short | 3.0x | 3.0x | 52/36 | 51.9% / 58.3% | 0.022 / 0.104 | 1.25 | 6.4R |
| SOL | 4h | boll_fade | long | 1.0x | 1.5x | 72/52 | 44.4% / 46.2% | 0.06 / 0.084 | 1.15 | 6.7R |
| SOL | 4h | boll_fade | long | 1.0x | 3.0x | 64/52 | 32.8% / 28.8% | 0.168 / 0.084 | 1.11 | 15.9R |
| XRP | 1h | donchian | long | 2.0x | 3.0x | 208/130 | 46.2% / 45.4% | 0.044 / 0.053 | 1.09 | 12.1R |
| XRP | 1h | boll_fade | short | 1.5x | 3.0x | 246/162 | 39.0% / 40.1% | 0.05 / 0.047 | 1.07 | 14.3R |
| ETH | 4h | boll_fade | long | 1.5x | 3.0x | 57/45 | 40.4% / 37.8% | 0.083 / 0.088 | 1.14 | 7.4R |
| SOL | 4h | boll_fade | long | 1.5x | 1.5x | 68/48 | 52.9% / 56.2% | 0.025 / 0.079 | 1.17 | 3.6R |
| XRP | 4h | boll_fade | short | 3.0x | 3.0x | 44/35 | 54.5% / 54.3% | 0.05 / 0.089 | 1.2 | 3.3R |
| ETH | 4h | boll_fade | short | 3.0x | 1.0x | 59/41 | 79.7% / 82.9% | 0.037 / 0.079 | 1.45 | 2.8R |
| BTC | 4h | boll_fade | long | 1.5x | 2.0x | 62/48 | 46.8% / 47.9% | 0.027 / 0.071 | 1.13 | 8.3R |
| BTC | 4h | donchian | short | 3.0x | 3.0x | 43/28 | 51.2% / 53.6% | 0.031 / 0.088 | 1.22 | 5.2R |
| GOLD | 4h | donchian | long | 1.5x | 2.0x | 76/34 | 48.7% / 50.0% | 0.009 / 0.075 | 1.14 | 7.6R |
| XRP | 4h | donchian | long | 1.0x | 3.0x | 53/35 | 32.1% / 28.6% | 0.212 / 0.07 | 1.09 | 7.9R |
| XRP | 4h | boll_fade | short | 2.0x | 1.5x | 49/43 | 63.3% / 62.8% | 0.072 / 0.062 | 1.16 | 3.1R |
| ETH | 4h | boll_fade | long | 3.0x | 3.0x | 47/35 | 55.3% / 54.3% | 0.056 / 0.066 | 1.15 | 4.3R |
| XRP | 2h | rsi_extreme | long | 1.5x | 3.0x | 35/17 | 45.7% / 47.1% | 0.266 / 0.089 | 1.17 | 6.5R |
| ETH | 4h | donchian | short | 3.0x | 2.0x | 57/31 | 63.2% / 64.5% | 0.099 / 0.064 | 1.18 | 5.3R |
| GOLD | 2h | donchian | long | 1.0x | 3.0x | 136/59 | 33.1% / 32.2% | 0.03 / 0.038 | 1.05 | 19.0R |
| XRP | 4h | boll_fade | short | 3.0x | 2.0x | 45/39 | 66.7% / 64.1% | 0.088 / 0.044 | 1.12 | 3.7R |

## Highest win rate out-of-sample (>=75%)

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| ETH | 2h | rsi_extreme | short | 2.0x | 1.5x | 40/22 | 40.0% / 77.3% | -0.352 / 0.301 | 2.27 | 1.4R |
| ETH | 4h | boll_fade | short | 3.0x | 2.0x | 53/39 | 69.8% / 76.9% | 0.139 / 0.236 | 1.99 | 2.4R |
| ETH | 2h | rsi_extreme | short | 3.0x | 1.5x | 33/21 | 60.6% / 81.0% | -0.125 / 0.18 | 1.92 | 1.7R |
| ETH | 4h | boll_fade | short | 3.0x | 1.5x | 53/40 | 73.6% / 80.0% | 0.079 / 0.169 | 1.83 | 2.6R |
| SOL | 4h | boll_fade | short | 3.0x | 1.5x | 53/41 | 66.0% / 78.0% | -0.03 / 0.138 | 1.61 | 5.4R |
| GOLD | 4h | boll_fade | short | 2.0x | 1.0x | 64/30 | 54.7% / 80.0% | -0.284 / 0.131 | 1.61 | 2.1R |
| ETH | 2h | rsi_extreme | short | 2.0x | 1.0x | 40/23 | 60.0% / 78.3% | -0.152 / 0.122 | 1.54 | 1.8R |
| SOL | 4h | boll_fade | short | 2.0x | 0.75x | 63/49 | 66.7% / 83.7% | -0.115 / 0.114 | 1.67 | 4.3R |
| ETH | 4h | boll_fade | short | 2.0x | 1.0x | 65/46 | 67.7% / 76.1% | -0.023 / 0.102 | 1.41 | 3.7R |
| BTC | 2h | rsi_extreme | short | 3.0x | 1.5x | 31/17 | 45.2% / 76.5% | -0.363 / 0.096 | 1.39 | 2.1R |
| SOL | 4h | boll_fade | short | 2.0x | 1.0x | 63/49 | 61.9% / 75.5% | -0.103 / 0.091 | 1.36 | 5.6R |
| GOLD | 4h | boll_fade | short | 3.0x | 1.0x | 57/27 | 66.7% / 85.2% | -0.181 / 0.09 | 1.58 | 1.1R |
| GOLD | 4h | donchian | short | 3.0x | 1.0x | 38/65 | 65.8% / 84.6% | -0.141 / 0.089 | 1.57 | 1.9R |
| SOL | 4h | boll_fade | short | 3.0x | 0.75x | 58/45 | 77.6% / 88.9% | -0.051 / 0.087 | 1.76 | 4.0R |
| GOLD | 4h | donchian | short | 3.0x | 1.5x | 32/52 | 56.2% / 75.0% | -0.175 / 0.087 | 1.34 | 2.1R |
| ETH | 4h | boll_fade | short | 3.0x | 1.0x | 59/41 | 79.7% / 82.9% | 0.037 / 0.079 | 1.45 | 2.8R |
| GOLD | 4h | boll_fade | short | 3.0x | 0.75x | 59/29 | 71.2% / 89.7% | -0.18 / 0.075 | 1.69 | 1.1R |
| GOLD | 4h | donchian | short | 2.0x | 1.0x | 40/66 | 60.0% / 75.8% | -0.187 / 0.073 | 1.28 | 4.1R |
| XRP | 2h | rsi_extreme | long | 3.0x | 0.5x | 32/16 | 87.5% / 93.8% | -0.005 / 0.065 | 2.01 | 1.0R |
| XRP | 2h | rsi_extreme | long | 1.0x | 0.5x | 35/17 | 57.1% / 76.5% | -0.223 / 0.063 | 1.24 | 1.4R |
| BTC | 2h | rsi_extreme | short | 3.0x | 0.75x | 31/18 | 64.5% / 88.9% | -0.234 / 0.06 | 1.5 | 1.2R |
| ETH | 2h | rsi_extreme | short | 3.0x | 1.0x | 36/22 | 72.2% / 81.8% | -0.072 / 0.056 | 1.3 | 2.2R |
| XRP | 2h | rsi_extreme | long | 3.0x | 0.75x | 32/15 | 81.2% / 86.7% | -0.011 / 0.055 | 1.4 | 1.6R |
| BTC | 2h | rsi_extreme | short | 3.0x | 0.5x | 31/18 | 74.2% / 94.4% | -0.198 / 0.051 | 1.86 | 1.1R |
| SOL | 4h | boll_fade | short | 3.0x | 1.0x | 57/42 | 73.7% / 81.0% | -0.038 / 0.051 | 1.26 | 5.2R |
| ETH | 4h | boll_fade | long | 1.0x | 0.5x | 62/52 | 59.7% / 75.0% | -0.158 / 0.05 | 1.19 | 3.2R |
| BTC | 2h | rsi_extreme | short | 3.0x | 1.0x | 31/17 | 51.6% / 82.4% | -0.352 / 0.047 | 1.25 | 2.1R |
| ETH | 4h | boll_fade | short | 1.0x | 0.5x | 68/48 | 63.2% / 75.0% | -0.127 / 0.047 | 1.18 | 4.9R |
| BTC | 1h | rsi_extreme | short | 1.5x | 0.5x | 68/40 | 67.6% / 90.0% | -0.255 / 0.045 | 1.39 | 1.7R |
| BTC | 1h | rsi_extreme | short | 1.0x | 0.5x | 70/40 | 57.1% / 85.0% | -0.385 / 0.043 | 1.23 | 2.9R |
| ETH | 4h | boll_fade | long | 1.5x | 0.5x | 61/50 | 70.5% / 82.0% | -0.096 / 0.043 | 1.23 | 3.0R |
| BTC | 2h | rsi_extreme | short | 2.0x | 0.5x | 32/19 | 71.9% / 89.5% | -0.196 / 0.042 | 1.37 | 2.0R |
| XRP | 2h | rsi_extreme | long | 1.5x | 0.5x | 35/17 | 71.4% / 82.4% | -0.101 / 0.042 | 1.23 | 1.2R |
| ETH | 4h | boll_fade | short | 3.0x | 0.75x | 61/41 | 80.3% / 85.4% | -0.021 / 0.041 | 1.27 | 2.4R |
| GOLD | 4h | boll_fade | short | 2.0x | 0.75x | 66/31 | 62.1% / 80.6% | -0.249 / 0.04 | 1.19 | 2.1R |
| SOL | 4h | boll_fade | short | 3.0x | 0.5x | 59/45 | 81.4% / 91.1% | -0.072 / 0.039 | 1.43 | 3.3R |
| XRP | 1h | rsi_extreme | long | 2.0x | 0.75x | 62/47 | 67.7% / 80.9% | -0.131 / 0.035 | 1.17 | 4.7R |
| SOL | 4h | boll_fade | short | 2.0x | 0.5x | 63/49 | 73.0% / 85.7% | -0.119 / 0.035 | 1.23 | 3.8R |
| ETH | 4h | boll_fade | long | 2.0x | 0.5x | 60/49 | 73.3% / 85.7% | -0.11 / 0.034 | 1.23 | 2.9R |
| BTC | 1h | rsi_extreme | short | 3.0x | 0.75x | 61/35 | 70.5% / 88.6% | -0.207 / 0.032 | 1.27 | 1.8R |
