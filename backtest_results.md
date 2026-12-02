# TTM backtest

fee 0.06%/side, next-bar-open entry, stop-first, max 48 bars, 60/40 in/out-of-sample split

Combos tested: 4154. Win >=70% in BOTH halves and profitable: 29. Out-of-sample win >=75% (any expectancy): 616.

## Robust (win >=70% both halves, profitable both halves)

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| DOGE | 2h | rsi_extreme | long | 3.0x | 2.0x | 34/16 | 73.5% / 75.0% | 0.168 / 0.287 | 2.49 | 1.4R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 1.5x | 34/16 | 73.5% / 81.2% | 0.079 / 0.255 | 2.99 | 1.1R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 1.0x | 35/16 | 85.7% / 87.5% | 0.119 / 0.203 | 4.15 | 1.0R |
| ETH | 4h | boll_fade | short | 3.0x | 1.5x | 53/40 | 73.6% / 80.0% | 0.079 / 0.169 | 1.83 | 2.6R |
| LDO | 4h | boll_fade | short | 2.0x | 0.75x | 58/49 | 81.0% / 85.7% | 0.091 / 0.154 | 2.05 | 2.0R |
| LDO | 4h | boll_fade | short | 3.0x | 0.75x | 56/46 | 82.1% / 93.5% | 0.011 / 0.152 | 3.29 | 1.1R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 0.75x | 35/17 | 85.7% / 94.1% | 0.048 / 0.15 | 3.47 | 1.0R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 0.5x | 35/18 | 88.6% / 100.0% | 0.01 / 0.14 | None | 0.0R |
| LDO | 4h | boll_fade | short | 1.5x | 1.0x | 59/51 | 74.6% / 70.6% | 0.212 / 0.135 | 1.44 | 4.7R |
| LDO | 4h | boll_fade | short | 3.0x | 1.0x | 55/45 | 78.2% / 86.7% | 0.027 / 0.135 | 1.99 | 1.8R |
| LDO | 4h | boll_fade | short | 2.0x | 1.0x | 58/48 | 75.9% / 77.1% | 0.114 / 0.125 | 1.53 | 2.8R |
| LDO | 4h | boll_fade | short | 1.5x | 0.75x | 59/51 | 79.7% / 76.5% | 0.164 / 0.114 | 1.47 | 3.9R |
| DOGE | 2h | rsi_extreme | long | 1.5x | 0.75x | 35/18 | 74.3% / 77.8% | 0.067 / 0.114 | 1.49 | 1.7R |
| DOGE | 2h | rsi_extreme | long | 2.0x | 1.0x | 35/18 | 71.4% / 72.2% | 0.036 / 0.101 | 1.44 | 2.1R |
| LDO | 4h | boll_fade | short | 3.0x | 0.5x | 58/46 | 89.7% / 95.7% | 0.03 / 0.099 | 3.25 | 1.3R |
| ETH | 4h | boll_fade | short | 3.0x | 1.0x | 59/41 | 79.7% / 82.9% | 0.037 / 0.079 | 1.45 | 2.8R |
| LDO | 4h | boll_fade | short | 2.0x | 0.5x | 59/49 | 86.4% / 87.8% | 0.057 / 0.072 | 1.57 | 2.9R |
| LDO | 4h | boll_fade | short | 1.0x | 0.5x | 63/52 | 71.4% / 73.1% | 0.024 / 0.046 | 1.16 | 6.0R |
| JUP | 2h | rsi_extreme | long | 2.0x | 0.5x | 39/15 | 84.6% / 86.7% | 0.03 / 0.044 | 1.32 | 1.0R |
| ADA | 4h | donchian | short | 3.0x | 0.75x | 97/73 | 81.4% / 84.9% | 0.002 / 0.043 | 1.28 | 3.9R |
| ADA | 4h | donchian | short | 3.0x | 0.5x | 110/77 | 87.3% / 90.9% | 0.002 / 0.042 | 1.45 | 2.3R |
| LINK | 4h | donchian | short | 2.0x | 0.75x | 89/45 | 75.3% / 77.8% | 0.011 / 0.041 | 1.18 | 2.8R |
| LDO | 4h | boll_fade | short | 1.5x | 0.5x | 60/51 | 85.0% / 80.4% | 0.102 / 0.039 | 1.19 | 4.7R |
| LINK | 4h | boll_fade | long | 3.0x | 1.0x | 55/34 | 76.4% / 79.4% | 0.002 / 0.039 | 1.19 | 2.7R |
| LINK | 4h | donchian | short | 3.0x | 0.75x | 88/45 | 83.0% / 84.4% | 0.021 / 0.037 | 1.23 | 2.8R |
| LINK | 4h | donchian | short | 3.0x | 1.0x | 78/37 | 79.5% / 78.4% | 0.044 / 0.026 | 1.12 | 2.1R |
| LDO | 1h | rsi_extreme | short | 2.0x | 0.75x | 59/35 | 78.0% / 77.1% | 0.026 / 0.019 | 1.08 | 4.3R |
| ADA | 4h | boll_fade | long | 2.0x | 0.75x | 65/49 | 75.4% / 75.5% | 0.012 / 0.01 | 1.04 | 2.7R |
| ETH | 4h | donchian | short | 3.0x | 0.75x | 80/45 | 86.2% / 82.2% | 0.059 / 0.004 | 1.02 | 4.1R |

## Best out-of-sample expectancy

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| AVAX | 1h | rsi_extreme | short | 1.0x | 3.0x | 72/40 | 29.2% / 47.5% | 0.033 / 0.731 | 2.25 | 7.8R |
| AVAX | 2h | boll_fade | short | 1.0x | 2.0x | 130/87 | 37.7% / 50.6% | 0.043 / 0.421 | 1.78 | 10.6R |
| JUP | 4h | donchian | long | 1.0x | 2.0x | 67/51 | 35.8% / 52.9% | 0.028 / 0.541 | 2.1 | 4.4R |
| AVAX | 2h | boll_fade | short | 1.0x | 3.0x | 130/86 | 29.2% / 38.4% | 0.081 / 0.413 | 1.61 | 11.1R |
| XRP | 4h | boll_fade | short | 1.0x | 3.0x | 54/41 | 31.5% / 41.5% | 0.186 / 0.537 | 1.85 | 3.3R |
| DOGE | 4h | boll_fade | short | 1.0x | 3.0x | 66/40 | 30.3% / 42.5% | 0.125 / 0.542 | 1.88 | 8.6R |
| JUP | 2h | donchian | long | 1.0x | 3.0x | 132/83 | 28.0% / 34.9% | 0.051 / 0.328 | 1.47 | 11.5R |
| DOGE | 2h | boll_fade | short | 1.5x | 3.0x | 120/80 | 38.3% / 47.5% | 0.083 / 0.319 | 1.58 | 7.4R |
| XRP | 4h | boll_fade | short | 1.0x | 2.0x | 55/44 | 40.0% / 50.0% | 0.129 / 0.426 | 1.79 | 3.3R |
| XRP | 2h | boll_fade | short | 1.5x | 3.0x | 122/88 | 36.9% / 46.6% | 0.023 / 0.282 | 1.5 | 7.5R |
| XRP | 4h | boll_fade | short | 1.5x | 3.0x | 52/40 | 40.4% / 50.0% | 0.136 / 0.418 | 1.8 | 3.5R |
| AVAX | 1h | boll_fade | short | 1.5x | 3.0x | 259/157 | 37.1% / 45.2% | 0.005 / 0.201 | 1.34 | 15.1R |
| DOGE | 4h | boll_fade | short | 1.0x | 2.0x | 67/40 | 40.3% / 50.0% | 0.151 / 0.387 | 1.72 | 8.6R |
| AVAX | 1h | boll_fade | short | 1.0x | 3.0x | 271/170 | 31.0% / 34.1% | 0.08 / 0.179 | 1.24 | 23.1R |
| JUP | 2h | boll_fade | short | 2.0x | 3.0x | 120/91 | 43.3% / 50.5% | 0.013 / 0.229 | 1.45 | 10.4R |
| XRP | 4h | boll_fade | short | 1.5x | 2.0x | 53/43 | 49.1% / 58.1% | 0.098 / 0.307 | 1.7 | 3.2R |
| ETH | 4h | boll_fade | short | 1.5x | 1.5x | 65/46 | 53.8% / 67.4% | 0.026 / 0.288 | 1.84 | 4.3R |
| XRP | 2h | boll_fade | short | 1.0x | 3.0x | 130/97 | 29.2% / 33.0% | 0.051 / 0.197 | 1.27 | 10.2R |
| XRP | 1h | donchian | long | 1.0x | 3.0x | 239/139 | 30.5% / 33.1% | 0.035 / 0.157 | 1.2 | 21.6R |
| DOGE | 2h | boll_fade | short | 1.0x | 3.0x | 122/86 | 31.1% / 33.7% | 0.16 / 0.198 | 1.27 | 14.5R |
| DOGE | 2h | boll_fade | short | 3.0x | 3.0x | 101/64 | 53.5% / 62.5% | 0.031 / 0.229 | 1.66 | 3.2R |
| AVAX | 4h | boll_fade | short | 1.0x | 3.0x | 59/47 | 35.6% / 34.0% | 0.333 / 0.262 | 1.37 | 12.7R |
| DOGE | 2h | rsi_extreme | long | 1.0x | 2.0x | 37/18 | 43.2% / 50.0% | 0.227 / 0.421 | 1.78 | 3.5R |
| DOGE | 4h | boll_fade | short | 1.5x | 3.0x | 63/39 | 38.1% / 46.2% | 0.084 / 0.278 | 1.49 | 8.7R |
| AVAX | 2h | boll_fade | short | 1.5x | 3.0x | 123/85 | 36.6% / 42.4% | 0.029 / 0.188 | 1.31 | 9.7R |
| ETH | 4h | boll_fade | short | 1.5x | 2.0x | 65/46 | 47.7% / 56.5% | 0.062 / 0.252 | 1.55 | 5.0R |
| AVAX | 1h | rsi_extreme | long | 1.0x | 3.0x | 81/44 | 29.6% / 34.1% | 0.076 / 0.254 | 1.35 | 8.3R |
| LINK | 2h | boll_fade | short | 1.0x | 3.0x | 115/108 | 28.7% / 31.5% | 0.057 / 0.161 | 1.21 | 19.5R |
| AVAX | 4h | boll_fade | short | 1.0x | 1.5x | 62/48 | 53.2% / 52.1% | 0.272 / 0.24 | 1.47 | 5.2R |
| AVAX | 4h | boll_fade | short | 1.5x | 1.5x | 60/47 | 58.3% / 63.8% | 0.127 / 0.236 | 1.62 | 5.5R |
| ADA | 4h | donchian | short | 1.5x | 3.0x | 54/37 | 40.7% / 45.9% | 0.167 / 0.265 | 1.47 | 4.2R |
| AVAX | 1h | boll_fade | short | 3.0x | 3.0x | 211/125 | 54.5% / 60.0% | 0.05 / 0.144 | 1.38 | 9.5R |
| JUP | 2h | boll_fade | short | 3.0x | 3.0x | 104/81 | 54.8% / 59.3% | 0.037 / 0.171 | 1.43 | 8.6R |
| XRP | 4h | boll_fade | short | 1.0x | 1.5x | 56/44 | 44.6% / 52.3% | 0.046 / 0.232 | 1.45 | 4.3R |
| AVAX | 4h | boll_fade | short | 1.5x | 3.0x | 55/44 | 47.3% / 43.2% | 0.356 / 0.231 | 1.4 | 8.5R |
| DOGE | 4h | boll_fade | short | 2.0x | 3.0x | 57/37 | 47.4% / 54.1% | 0.138 / 0.251 | 1.53 | 9.5R |
| DOGE | 2h | rsi_extreme | long | 1.0x | 3.0x | 37/18 | 35.1% / 38.9% | 0.246 / 0.359 | 1.54 | 4.9R |
| LDO | 4h | boll_fade | short | 1.0x | 1.0x | 63/52 | 57.1% / 63.5% | 0.095 / 0.207 | 1.54 | 4.6R |
| LDO | 4h | boll_fade | short | 1.0x | 3.0x | 60/52 | 31.7% / 32.7% | 0.22 / 0.207 | 1.29 | 18.2R |
| ETH | 4h | boll_fade | short | 3.0x | 2.0x | 53/39 | 69.8% / 76.9% | 0.139 / 0.235 | 1.99 | 2.4R |

## Highest win rate out-of-sample (>=75%)

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| ETH | 2h | rsi_extreme | short | 2.0x | 1.5x | 40/22 | 40.0% / 77.3% | -0.352 / 0.301 | 2.27 | 1.4R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 2.0x | 34/16 | 73.5% / 75.0% | 0.168 / 0.287 | 2.49 | 1.4R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 1.5x | 34/16 | 73.5% / 81.2% | 0.079 / 0.255 | 2.99 | 1.1R |
| ETH | 4h | boll_fade | short | 3.0x | 2.0x | 53/39 | 69.8% / 76.9% | 0.139 / 0.235 | 1.99 | 2.4R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 1.0x | 35/16 | 85.7% / 87.5% | 0.119 / 0.203 | 4.15 | 1.0R |
| LDO | 2h | rsi_extreme | long | 1.5x | 1.0x | 38/20 | 57.9% / 75.0% | -0.073 / 0.201 | 1.75 | 2.1R |
| ETH | 2h | rsi_extreme | short | 3.0x | 1.5x | 33/21 | 60.6% / 81.0% | -0.125 / 0.18 | 1.92 | 1.7R |
| LINK | 1h | rsi_extreme | long | 2.0x | 1.0x | 61/35 | 60.7% / 82.9% | -0.138 / 0.174 | 1.94 | 1.5R |
| DOGE | 2h | rsi_extreme | long | 1.0x | 0.5x | 37/18 | 62.2% / 83.3% | -0.138 / 0.171 | 1.97 | 1.1R |
| ETH | 4h | boll_fade | short | 3.0x | 1.5x | 53/40 | 73.6% / 80.0% | 0.079 / 0.169 | 1.83 | 2.6R |
| LDO | 2h | rsi_extreme | long | 3.0x | 1.5x | 30/16 | 66.7% / 81.2% | -0.019 / 0.166 | 1.85 | 1.1R |
| LDO | 4h | boll_fade | short | 2.0x | 0.75x | 58/49 | 81.0% / 85.7% | 0.091 / 0.154 | 2.05 | 2.0R |
| LDO | 4h | boll_fade | short | 3.0x | 0.75x | 56/46 | 82.1% / 93.5% | 0.011 / 0.152 | 3.29 | 1.1R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 0.75x | 35/17 | 85.7% / 94.1% | 0.048 / 0.15 | 3.47 | 1.0R |
| LDO | 2h | rsi_extreme | long | 2.0x | 1.0x | 36/19 | 63.9% / 78.9% | -0.07 / 0.148 | 1.67 | 2.2R |
| DOGE | 1h | rsi_extreme | long | 2.0x | 1.0x | 73/41 | 64.4% / 80.5% | -0.085 / 0.148 | 1.72 | 2.3R |
| DOGE | 2h | rsi_extreme | long | 2.0x | 0.5x | 35/18 | 80.0% / 94.4% | -0.036 / 0.141 | 3.48 | 1.0R |
| LINK | 2h | rsi_extreme | long | 3.0x | 1.0x | 37/16 | 75.7% / 87.5% | -0.013 / 0.14 | 2.08 | 1.1R |
| DOGE | 2h | rsi_extreme | long | 3.0x | 0.5x | 35/18 | 88.6% / 100.0% | 0.01 / 0.14 | None | 0.0R |
| DOGE | 2h | boll_fade | short | 3.0x | 1.5x | 108/70 | 63.0% / 78.6% | -0.084 / 0.139 | 1.63 | 3.7R |
| SOL | 4h | boll_fade | short | 3.0x | 1.5x | 53/41 | 66.0% / 78.0% | -0.03 / 0.138 | 1.61 | 5.4R |
| LDO | 4h | boll_fade | short | 3.0x | 1.0x | 55/45 | 78.2% / 86.7% | 0.027 / 0.135 | 1.99 | 1.8R |
| AVAX | 4h | boll_fade | short | 3.0x | 1.5x | 54/39 | 64.8% / 76.9% | -0.034 / 0.134 | 1.57 | 3.7R |
| LINK | 1h | rsi_extreme | long | 3.0x | 1.0x | 57/34 | 68.4% / 88.2% | -0.12 / 0.133 | 2.08 | 1.5R |
| DOGE | 2h | rsi_extreme | long | 1.5x | 0.5x | 35/18 | 77.1% / 88.9% | -0.019 / 0.133 | 2.15 | 1.1R |
| GOLD | 4h | boll_fade | short | 2.0x | 1.0x | 64/30 | 54.7% / 80.0% | -0.284 / 0.131 | 1.61 | 2.1R |
| DOGE | 1h | rsi_extreme | long | 3.0x | 1.0x | 68/40 | 73.5% / 87.5% | -0.053 / 0.127 | 1.98 | 1.5R |
| LDO | 4h | boll_fade | short | 2.0x | 1.0x | 58/48 | 75.9% / 77.1% | 0.114 / 0.125 | 1.53 | 2.8R |
| ETH | 2h | rsi_extreme | short | 2.0x | 1.0x | 40/23 | 60.0% / 78.3% | -0.152 / 0.122 | 1.54 | 1.8R |
| DOGE | 1h | rsi_extreme | long | 1.0x | 0.5x | 81/46 | 56.8% / 82.6% | -0.251 / 0.117 | 1.6 | 2.3R |
| DOGE | 1h | rsi_extreme | long | 2.0x | 0.75x | 74/41 | 71.6% / 85.4% | -0.066 / 0.115 | 1.74 | 2.5R |
| SOL | 4h | boll_fade | short | 2.0x | 0.75x | 63/49 | 66.7% / 83.7% | -0.115 / 0.114 | 1.67 | 4.3R |
| LDO | 4h | boll_fade | short | 1.5x | 0.75x | 59/51 | 79.7% / 76.5% | 0.164 / 0.114 | 1.47 | 3.9R |
| DOGE | 2h | rsi_extreme | long | 1.5x | 0.75x | 35/18 | 74.3% / 77.8% | 0.067 / 0.114 | 1.49 | 1.7R |
| LINK | 1h | rsi_extreme | long | 2.0x | 0.75x | 61/35 | 68.9% / 85.7% | -0.101 / 0.109 | 1.72 | 1.8R |
| DOGE | 1h | rsi_extreme | long | 1.5x | 0.5x | 77/46 | 67.5% / 89.1% | -0.168 / 0.107 | 1.91 | 2.0R |
| DOGE | 2h | rsi_extreme | long | 2.0x | 0.75x | 35/18 | 74.3% / 83.3% | -0.014 / 0.107 | 1.62 | 1.0R |
| DOGE | 4h | boll_fade | short | 3.0x | 1.0x | 57/34 | 71.9% / 85.3% | -0.06 / 0.107 | 1.71 | 2.9R |
| DOGE | 1h | rsi_extreme | long | 2.0x | 0.5x | 75/44 | 76.0% / 93.2% | -0.101 / 0.104 | 2.45 | 1.1R |
| LDO | 1h | rsi_extreme | long | 3.0x | 1.5x | 52/46 | 61.5% / 76.1% | -0.087 / 0.103 | 1.41 | 4.5R |

## The shipped rule: Bollinger fade short, SL 3x ATR, TP 1.5x ATR, every asset and time frame

| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |
|---|---|---|---|---|---|---|---|---|---|---|
| ADA | 4h | boll_fade | short | 3.0x | 1.5x | 45/42 | 71.1% / 69.0% | 0.059 / 0.013 | 1.04 | 4.8R |
| AVAX | 4h | boll_fade | short | 3.0x | 1.5x | 54/39 | 64.8% / 76.9% | -0.034 / 0.134 | 1.57 | 3.7R |
| BTC | 4h | boll_fade | short | 3.0x | 1.5x | 60/40 | 65.0% / 70.0% | -0.032 / 0.014 | 1.04 | 5.8R |
| DOGE | 4h | boll_fade | short | 3.0x | 1.5x | 56/32 | 67.9% / 75.0% | -0.001 / 0.089 | 1.35 | 6.1R |
| ETH | 4h | boll_fade | short | 3.0x | 1.5x | 53/40 | 73.6% / 80.0% | 0.079 / 0.169 | 1.83 | 2.6R |
| GOLD | 4h | boll_fade | short | 3.0x | 1.5x | 54/26 | 51.9% / 73.1% | -0.278 / 0.05 | 1.18 | 3.7R |
| JUP | 4h | boll_fade | short | 3.0x | 1.5x | 52/45 | 73.1% / 66.7% | 0.098 / -0.015 | 0.95 | 4.8R |
| LDO | 4h | boll_fade | short | 3.0x | 1.5x | 53/43 | 71.7% / 67.4% | 0.073 / 0.018 | 1.06 | 5.8R |
| LINK | 4h | boll_fade | short | 3.0x | 1.5x | 55/51 | 74.5% / 66.7% | 0.125 / -0.013 | 0.96 | 9.5R |
| SOL | 4h | boll_fade | short | 3.0x | 1.5x | 53/41 | 66.0% / 78.0% | -0.03 / 0.138 | 1.61 | 5.4R |
| XRP | 4h | boll_fade | short | 3.0x | 1.5x | 46/40 | 71.7% / 67.5% | 0.053 / -0.012 | 0.96 | 3.9R |
| ADA | 1h | boll_fade | short | 3.0x | 1.5x | 219/146 | 66.7% / 63.0% | -0.04 / -0.086 | 0.77 | 18.6R |
| ADA | 2h | boll_fade | short | 3.0x | 1.5x | 99/68 | 66.7% / 69.1% | -0.031 / 0.01 | 1.03 | 7.5R |
| AVAX | 1h | boll_fade | short | 3.0x | 1.5x | 229/139 | 66.4% / 71.2% | -0.048 / 0.024 | 1.08 | 9.7R |
| AVAX | 2h | boll_fade | short | 3.0x | 1.5x | 106/77 | 63.2% / 75.3% | -0.072 / 0.098 | 1.38 | 5.8R |
| BTC | 1h | boll_fade | short | 3.0x | 1.5x | 224/137 | 68.3% / 59.1% | -0.047 / -0.168 | 0.59 | 24.7R |
| BTC | 2h | boll_fade | short | 3.0x | 1.5x | 118/75 | 64.4% / 64.0% | -0.087 / -0.065 | 0.81 | 11.2R |
| DOGE | 1h | boll_fade | short | 3.0x | 1.5x | 231/149 | 64.5% / 64.4% | -0.069 / -0.073 | 0.8 | 15.6R |
| DOGE | 2h | boll_fade | short | 3.0x | 1.5x | 108/70 | 63.0% / 78.6% | -0.084 / 0.139 | 1.63 | 3.7R |
| ETH | 1h | boll_fade | short | 3.0x | 1.5x | 235/147 | 64.7% / 60.5% | -0.058 / -0.15 | 0.64 | 23.6R |
| ETH | 2h | boll_fade | short | 3.0x | 1.5x | 112/81 | 69.6% / 65.4% | 0.016 / -0.043 | 0.87 | 9.2R |
| GOLD | 1h | boll_fade | short | 3.0x | 1.5x | 188/110 | 61.2% / 69.1% | -0.199 / -0.033 | 0.89 | 7.2R |
| GOLD | 2h | boll_fade | short | 3.0x | 1.5x | 103/52 | 54.4% / 65.4% | -0.286 / -0.046 | 0.86 | 6.4R |
| JUP | 1h | boll_fade | short | 3.0x | 1.5x | 223/171 | 62.8% / 60.2% | -0.094 / -0.115 | 0.71 | 22.0R |
| JUP | 2h | boll_fade | short | 3.0x | 1.5x | 114/85 | 65.8% / 69.4% | -0.037 / 0.023 | 1.08 | 4.4R |
| LDO | 1h | boll_fade | short | 3.0x | 1.5x | 238/155 | 71.0% / 68.4% | 0.026 / -0.005 | 0.99 | 9.3R |
| LDO | 2h | boll_fade | short | 3.0x | 1.5x | 108/79 | 69.4% / 68.4% | 0.019 / -0.007 | 0.98 | 6.5R |
| LINK | 1h | boll_fade | short | 3.0x | 1.5x | 216/150 | 66.2% / 58.0% | -0.048 / -0.166 | 0.61 | 29.8R |
| LINK | 2h | boll_fade | short | 3.0x | 1.5x | 102/85 | 60.8% / 63.5% | -0.11 / -0.063 | 0.82 | 11.3R |
| SOL | 1h | boll_fade | short | 3.0x | 1.5x | 224/146 | 62.1% / 58.9% | -0.102 / -0.127 | 0.67 | 22.9R |
| SOL | 2h | boll_fade | short | 3.0x | 1.5x | 115/80 | 66.1% / 65.0% | -0.04 / -0.054 | 0.85 | 11.7R |
| XRP | 1h | boll_fade | short | 3.0x | 1.5x | 219/143 | 62.1% / 62.9% | -0.115 / -0.106 | 0.72 | 17.9R |
| XRP | 2h | boll_fade | short | 3.0x | 1.5x | 106/80 | 57.5% / 73.8% | -0.171 / 0.07 | 1.27 | 3.8R |
