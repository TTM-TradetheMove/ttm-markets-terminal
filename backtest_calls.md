# TTM Mid-Low TF Calls: 4h backtest

Exact rule from the LENS indicator (3 targets 40/30/30%, stop moves to entry after TP1). Fee 0.06%/side. Account test: $1,000 start, 4% risk, 5x max leverage, both ways, compounding.

Past results, not a promise. Sorted by account return. 'Out' = last 40% of the data (not used to pick anything).

| Coin | Days | Trades | Win % | Win % out | Avg R | PF | Hit TP1 % | All 3 TPs % | Account return | Max DD | Shorts only | Longs only |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| AAVE | 729 | 209 | 79 | 77 (83) | 0.05 | 1.21 | 79 | 33 | +45% | 20% | +49% | -3% |
| LDO | 729 | 200 | 78 | 80 (82) | 0.04 | 1.21 | 78 | 34 | +31% | 15% | +47% | -11% |
| INJ | 729 | 208 | 78 | 78 (80) | 0.04 | 1.28 | 78 | 34 | +30% | 17% | +17% | +12% |
| LINK | 729 | 210 | 76 | 71 (84) | 0.02 | 1.12 | 76 | 35 | +8% | 25% | +12% | -4% |
| SUI | 729 | 208 | 76 | 71 (86) | 0.01 | 1.15 | 76 | 33 | +3% | 35% | +23% | -16% |
| ETH | 729 | 217 | 76 | 79 (87) | 0.01 | 1.11 | 76 | 34 | +1% | 32% | +29% | -22% |
| ICP | 729 | 203 | 76 | 75 (81) | 0.00 | 1.04 | 76 | 27 | -3% | 25% | +19% | -19% |
| NEAR | 729 | 200 | 74 | 73 (75) | -0.00 | 1.03 | 74 | 34 | -9% | 31% | -9% | +0% |
| DOGE | 729 | 210 | 75 | 77 (77) | -0.00 | 1.02 | 75 | 34 | -9% | 33% | +19% | -24% |
| SOL | 729 | 215 | 75 | 77 (86) | -0.00 | 1.05 | 75 | 33 | -10% | 26% | +15% | -22% |
| XLM | 729 | 205 | 73 | 70 (80) | -0.01 | 0.93 | 73 | 37 | -11% | 39% | +8% | -17% |
| AVAX | 729 | 204 | 73 | 76 (85) | -0.01 | 0.93 | 73 | 37 | -16% | 32% | +8% | -22% |
| UNI | 729 | 211 | 73 | 72 (87) | -0.02 | 1.02 | 73 | 33 | -19% | 30% | +20% | -33% |
| ARB | 729 | 202 | 74 | 80 (85) | -0.04 | 0.91 | 74 | 30 | -29% | 39% | +8% | -34% |
| JUP | 729 | 217 | 71 | 71 (86) | -0.04 | 0.95 | 71 | 35 | -33% | 40% | -14% | -23% |
| FET | 729 | 205 | 71 | 74 (77) | -0.05 | 0.90 | 71 | 35 | -36% | 36% | +5% | -39% |
| ADA | 729 | 208 | 71 | 68 (84) | -0.05 | 0.84 | 71 | 33 | -37% | 38% | +12% | -44% |
| BTC | 729 | 222 | 73 | 74 (85) | -0.05 | 0.90 | 73 | 31 | -40% | 52% | -7% | -36% |
| XRP | 729 | 215 | 70 | 67 (87) | -0.06 | 0.90 | 70 | 33 | -46% | 52% | -4% | -43% |
| OP | 729 | 201 | 70 | 75 (88) | -0.08 | 0.74 | 70 | 26 | -52% | 58% | -8% | -49% |
| DOT | 729 | 203 | 67 | 63 (86) | -0.09 | 0.72 | 67 | 29 | -56% | 57% | -17% | -48% |
| APT | 729 | 205 | 67 | 71 (83) | -0.11 | 0.67 | 66 | 32 | -61% | 62% | -15% | -54% |

## Honest test: pick coins on the first 60%, trade them on the last 40%

Cut date 2026-02-24. A coin is picked if it made money in the first part. The second part was never used for choosing. One shared balance, $1,000, 4% risk, 5x max leverage.

### both

Picked (7 of 22): LDO, LINK, ICP, XLM, INJ, SUI, AAVE

- Picked coins, first part (chosen on this, so flattering): +71%
- Picked coins, last 40% (unseen): **-35%**, max drawdown 73%
- Top 5 of the first part (SUI, AAVE, INJ, LINK, LDO), last 40% (unseen): **-9%**, max drawdown 58%
- All 22 coins together, last 40%: -100%, max drawdown 100%

| Coin | First 60% | Last 40% | DD last 40% |
|---|---|---|---|
| SUI | +38% | -25% | 30% |
| AAVE | +28% | +14% | 18% |
| INJ | +21% | +7% | 16% |
| LINK | +18% | -9% | 25% |
| LDO | +6% | +24% | 15% |
| ICP | +5% | -8% | 24% |
| XLM | +4% | -14% | 32% |
| NEAR | -0% | -9% | 28% |
| UNI | -3% | -16% | 30% |
| SOL | -9% | -1% | 26% |
| DOGE | -11% | +2% | 25% |
| ADA | -14% | -26% | 34% |
| ETH | -15% | +19% | 19% |
| AVAX | -16% | -0% | 18% |
| XRP | -18% | -34% | 40% |
| DOT | -23% | -44% | 49% |
| JUP | -24% | -12% | 23% |
| FET | -34% | -3% | 14% |
| BTC | -34% | -9% | 27% |
| ARB | -35% | +9% | 15% |
| OP | -45% | -14% | 28% |
| APT | -52% | -18% | 30% |

### shorts

Picked (13 of 22): ETH, XRP, LDO, LINK, ADA, FET, ICP, XLM, NEAR, INJ, SUI, AAVE, UNI

- Picked coins, first part (chosen on this, so flattering): +114%
- Picked coins, last 40% (unseen): **-29%**, max drawdown 87%
- Top 5 of the first part (UNI, AAVE, LINK, SUI, ICP), last 40% (unseen): **-7%**, max drawdown 67%
- All 22 coins together, last 40%: -76%, max drawdown 99%

| Coin | First 60% | Last 40% | DD last 40% |
|---|---|---|---|
| UNI | +33% | -10% | 24% |
| AAVE | +27% | +17% | 17% |
| LINK | +27% | -12% | 31% |
| SUI | +17% | +5% | 15% |
| ICP | +17% | +1% | 17% |
| INJ | +16% | +1% | 14% |
| LDO | +16% | +27% | 11% |
| ADA | +12% | -0% | 19% |
| XLM | +9% | -1% | 21% |
| FET | +8% | -3% | 12% |
| XRP | +7% | -11% | 21% |
| NEAR | +3% | -12% | 24% |
| ETH | +1% | +28% | 10% |
| DOT | -1% | -16% | 32% |
| AVAX | -2% | +10% | 14% |
| SOL | -2% | +18% | 19% |
| DOGE | -4% | +24% | 13% |
| JUP | -5% | -9% | 20% |
| ARB | -8% | +17% | 10% |
| OP | -10% | +3% | 15% |
| BTC | -11% | +5% | 20% |
| APT | -22% | +8% | 17% |


## Basket test (coins that were positive in both halves)

| Basket | Direction | Risk per trade | Full period | Last 40% only | Max DD full | Max DD last 40% |
|---|---|---|---|---|---|---|
| AAVE+LDO+INJ | both | 1% | +29% | +12% | 7% | 7% |
| AAVE+LDO+INJ | both | 2% | +61% | +24% | 15% | 15% |
| AAVE+LDO+INJ | both | 4% | +130% | +49% | 28% | 28% |
| AAVE+LDO+INJ | shorts | 1% | +28% | +11% | 10% | 10% |
| AAVE+LDO+INJ | shorts | 2% | +62% | +23% | 18% | 18% |
| AAVE+LDO+INJ | shorts | 4% | +150% | +49% | 34% | 34% |
| AAVE+LDO+INJ+LINK | both | 1% | +32% | +10% | 12% | 12% |
| AAVE+LDO+INJ+LINK | both | 2% | +64% | +18% | 23% | 23% |
| AAVE+LDO+INJ+LINK | both | 4% | +118% | +30% | 42% | 42% |
| AAVE+LDO+INJ+LINK | shorts | 1% | +32% | +8% | 14% | 14% |
| AAVE+LDO+INJ+LINK | shorts | 2% | +71% | +16% | 27% | 27% |
| AAVE+LDO+INJ+LINK | shorts | 4% | +168% | +28% | 47% | 47% |
