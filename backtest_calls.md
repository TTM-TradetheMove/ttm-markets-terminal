# TTM Mid-Low TF Calls: 4h backtest

Exact rule from the LENS indicator (3 targets 40/30/30%, stop moves to entry after TP1). Fee 0.06%/side. Account test: $1,000 start, 4% risk, 5x max leverage, both ways, compounding.

Past results, not a promise. Sorted by account return. 'Out' = last 40% of the data (not used to pick anything).

| Coin | Days | Trades | Win % | Win % out | Avg R | PF | Hit TP1 % | All 3 TPs % | Account return | Max DD | Shorts only | Longs only |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| AAVE | 729 | 209 | 79 | 78 (83) | 0.05 | 1.20 | 79 | 33 | +46% | 20% | +46% | -0% |
| LDO | 729 | 202 | 79 | 80 (82) | 0.04 | 1.24 | 79 | 34 | +35% | 15% | +51% | -11% |
| INJ | 729 | 210 | 78 | 77 (84) | 0.04 | 1.30 | 78 | 34 | +32% | 17% | +16% | +13% |
| LINK | 729 | 210 | 77 | 74 (84) | 0.03 | 1.22 | 77 | 37 | +20% | 25% | +16% | +3% |
| SUI | 729 | 211 | 77 | 72 (88) | 0.02 | 1.19 | 77 | 34 | +11% | 35% | +27% | -13% |
| ETH | 729 | 215 | 76 | 78 (86) | 0.01 | 1.09 | 75 | 35 | +0% | 32% | +28% | -22% |
| ICP | 729 | 203 | 76 | 77 (81) | 0.00 | 1.04 | 76 | 27 | -2% | 25% | +19% | -18% |
| DOGE | 729 | 209 | 75 | 77 (78) | -0.00 | 1.01 | 75 | 34 | -8% | 34% | +21% | -24% |
| NEAR | 729 | 199 | 74 | 74 (76) | -0.00 | 1.04 | 74 | 34 | -8% | 31% | -12% | +5% |
| AVAX | 729 | 204 | 74 | 76 (85) | -0.00 | 0.98 | 74 | 38 | -9% | 32% | +10% | -18% |
| SOL | 729 | 214 | 75 | 77 (86) | -0.01 | 1.03 | 75 | 33 | -12% | 26% | +11% | -20% |
| UNI | 729 | 210 | 74 | 73 (86) | -0.01 | 1.06 | 73 | 34 | -13% | 30% | +22% | -29% |
| XLM | 729 | 204 | 73 | 68 (81) | -0.01 | 0.91 | 73 | 36 | -14% | 39% | +6% | -19% |
| FET | 729 | 203 | 71 | 75 (76) | -0.04 | 0.94 | 71 | 35 | -30% | 36% | +5% | -33% |
| JUP | 729 | 215 | 72 | 71 (86) | -0.04 | 0.95 | 72 | 34 | -32% | 40% | -14% | -22% |
| ARB | 729 | 202 | 73 | 80 (85) | -0.04 | 0.87 | 73 | 29 | -34% | 41% | +7% | -38% |
| ADA | 729 | 207 | 71 | 68 (85) | -0.04 | 0.85 | 71 | 33 | -35% | 38% | +10% | -40% |
| BTC | 729 | 222 | 73 | 75 (87) | -0.05 | 0.90 | 73 | 31 | -40% | 52% | -10% | -34% |
| XRP | 729 | 213 | 71 | 68 (87) | -0.06 | 0.94 | 71 | 32 | -42% | 52% | -6% | -39% |
| OP | 729 | 201 | 70 | 75 (88) | -0.07 | 0.78 | 70 | 27 | -48% | 58% | -6% | -46% |
| DOT | 729 | 203 | 67 | 64 (88) | -0.10 | 0.72 | 67 | 28 | -57% | 58% | -19% | -47% |
| APT | 729 | 204 | 67 | 72 (83) | -0.10 | 0.68 | 67 | 32 | -59% | 62% | -15% | -52% |

## Honest test: pick coins on the first 60%, trade them on the last 40%

Cut date 2026-02-13. A coin is picked if it made money in the first part. The second part was never used for choosing. One shared balance, $1,000, 4% risk, 5x max leverage.

### both

Picked (7 of 22): LDO, LINK, XLM, NEAR, INJ, SUI, AAVE

- Picked coins, first part (chosen on this, so flattering): +80%
- Picked coins, last 40% (unseen): **-30%**, max drawdown 70%
- Top 5 of the first part (SUI, AAVE, INJ, LINK, XLM), last 40% (unseen): **-31%**, max drawdown 64%
- All 22 coins together, last 40%: -100%, max drawdown 100%

| Coin | First 60% | Last 40% | DD last 40% |
|---|---|---|---|
| SUI | +42% | -22% | 30% |
| AAVE | +23% | +18% | 17% |
| INJ | +23% | +7% | 16% |
| LINK | +20% | +0% | 25% |
| XLM | +12% | -23% | 36% |
| LDO | +10% | +23% | 15% |
| NEAR | +1% | -9% | 28% |
| ICP | -1% | -1% | 24% |
| UNI | -3% | -10% | 30% |
| DOGE | -10% | +3% | 25% |
| ETH | -11% | +12% | 19% |
| AVAX | -11% | +2% | 18% |
| SOL | -12% | +0% | 26% |
| ADA | -13% | -25% | 34% |
| XRP | -14% | -32% | 40% |
| JUP | -20% | -15% | 23% |
| DOT | -27% | -41% | 49% |
| FET | -31% | +1% | 13% |
| BTC | -34% | -10% | 27% |
| ARB | -38% | +7% | 15% |
| OP | -40% | -14% | 28% |
| APT | -52% | -15% | 30% |

### shorts

Picked (15 of 22): ETH, XRP, AVAX, LDO, LINK, DOGE, ADA, FET, ICP, XLM, NEAR, INJ, SUI, AAVE, UNI

- Picked coins, first part (chosen on this, so flattering): +52%
- Picked coins, last 40% (unseen): **-43%**, max drawdown 90%
- Top 5 of the first part (UNI, LINK, AAVE, SUI, LDO), last 40% (unseen): **+17%**, max drawdown 63%
- All 22 coins together, last 40%: -84%, max drawdown 99%

| Coin | First 60% | Last 40% | DD last 40% |
|---|---|---|---|
| UNI | +33% | -8% | 24% |
| LINK | +29% | -10% | 31% |
| AAVE | +26% | +16% | 17% |
| SUI | +23% | +3% | 15% |
| LDO | +19% | +27% | 11% |
| INJ | +16% | -0% | 14% |
| XLM | +16% | -9% | 25% |
| ADA | +15% | -4% | 19% |
| ICP | +15% | +4% | 17% |
| FET | +13% | -7% | 12% |
| XRP | +6% | -11% | 21% |
| AVAX | +5% | +5% | 14% |
| NEAR | +4% | -16% | 24% |
| ETH | +3% | +24% | 10% |
| DOGE | +0% | +21% | 13% |
| DOT | -1% | -18% | 32% |
| JUP | -2% | -12% | 20% |
| SOL | -5% | +17% | 19% |
| OP | -8% | +3% | 15% |
| ARB | -8% | +17% | 10% |
| BTC | -15% | +6% | 20% |
| APT | -21% | +8% | 17% |


## Basket test (coins that were positive in both halves)

| Basket | Direction | Risk per trade | Full period | Last 40% only | Max DD full | Max DD last 40% |
|---|---|---|---|---|---|---|
| AAVE+LDO+INJ | both | 1% | +30% | +13% | 7% | 7% |
| AAVE+LDO+INJ | both | 2% | +65% | +27% | 15% | 15% |
| AAVE+LDO+INJ | both | 4% | +142% | +54% | 28% | 28% |
| AAVE+LDO+INJ | shorts | 1% | +28% | +11% | 10% | 10% |
| AAVE+LDO+INJ | shorts | 2% | +62% | +22% | 18% | 18% |
| AAVE+LDO+INJ | shorts | 4% | +148% | +45% | 34% | 34% |
| AAVE+LDO+INJ+LINK | both | 1% | +37% | +13% | 12% | 12% |
| AAVE+LDO+INJ+LINK | both | 2% | +78% | +26% | 23% | 23% |
| AAVE+LDO+INJ+LINK | both | 4% | +159% | +48% | 42% | 42% |
| AAVE+LDO+INJ+LINK | shorts | 1% | +34% | +8% | 14% | 14% |
| AAVE+LDO+INJ+LINK | shorts | 2% | +74% | +16% | 27% | 27% |
| AAVE+LDO+INJ+LINK | shorts | 4% | +177% | +28% | 47% | 47% |
