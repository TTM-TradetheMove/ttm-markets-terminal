#!/usr/bin/env python3
"""TTM Mid-Low TF Calls: 4h backtest of the exact rule in ttmind.js (id bbfade) -> backtest_calls.json + backtest_calls.md
Rule: Bollinger (20, 2) re-entry = call (short when a close above the upper band closes back inside; long for the lower band). Entry = next 4h open.
Stop 3x ATR(14). Targets 1x / 1.5x / 2.5x ATR close 40 / 30 / 30 %. Stop moves to entry after TP1. Max 48 bars. Stop checked first inside a bar. One trade at a time per side.
Fee 0.06% per side on the whole position. Account test: start 1000, risk % of balance per trade, leverage cap, both ways, compounding."""
import json, time, urllib.request, sys
import numpy as np, pandas as pd

ASSETS = {"BTC": "BTC-USD", "ETH": "ETH-USD", "SOL": "SOL-USD", "XRP": "XRP-USD", "AVAX": "AVAX-USD", "JUP": "JUP29210-USD", "LDO": "LDO-USD", "LINK": "LINK-USD",
          "DOGE": "DOGE-USD", "ADA": "ADA-USD", "FET": "FET-USD", "ICP": "ICP-USD", "XLM": "XLM-USD", "NEAR": "NEAR-USD", "INJ": "INJ-USD", "SUI": "SUI20947-USD",
          "APT": "APT21794-USD", "SEI": "SEI23149-USD", "AAVE": "AAVE-USD", "UNI": "UNI7083-USD", "DOT": "DOT-USD", "ARB": "ARB11841-USD", "OP": "OP-USD", "TIA": "TIA22861-USD"}
FEE, SLM, TPM, TPP, MAXB = 0.0006, 3.0, [1.0, 1.5, 2.5], [0.4, 0.3, 0.3], 48
START, RISK, LEV = 1000.0, 0.04, 5.0
UA = {"User-Agent": "Mozilla/5.0"}


def fetch(sym):
    for host in ("query1", "query2"):
        try:
            u = f"https://{host}.finance.yahoo.com/v8/finance/chart/{sym}?interval=1h&range=730d"
            j = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read())
            r = j["chart"]["result"][0]; q = r["indicators"]["quote"][0]
            df = pd.DataFrame({"o": q["open"], "h": q["high"], "l": q["low"], "c": q["close"], "v": q["volume"]}, index=pd.to_datetime(r["timestamp"], unit="s", utc=True))
            return df.dropna(subset=["o", "h", "l", "c"])
        except Exception as e:
            print("fetch fail", sym, host, e); time.sleep(2)
    return None


def to4h(df):
    return df.resample("4h").agg({"o": "first", "h": "max", "l": "min", "c": "last", "v": "sum"}).dropna(subset=["o"])


def atr14(h, l, c):  # Wilder, seeded like the chart (first value = first TR)
    n = len(c); tr = np.empty(n); tr[0] = h[0] - l[0]
    for i in range(1, n): tr[i] = max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1]))
    a = np.full(n, np.nan); v = tr[0]
    for i in range(n):
        v = tr[0] if i == 0 else (v * 13 + tr[i]) / 14
        if i >= 13: a[i] = v
    return a


def trades(df):
    o, h, l, c = (df[k].values for k in "ohlc"); n = len(c); A = atr14(h, l, c)
    mid = pd.Series(c).rolling(20).mean().values; sd_ = pd.Series(c).rolling(20).std(ddof=0).values; up, lw = mid + 2 * sd_, mid - 2 * sd_
    out = []
    for side in ("s", "b"):
        sd = -1 if side == "s" else 1; busy = -1
        for i in range(20, n):
            if np.isnan(up[i - 1]) or np.isnan(A[i]): continue
            hit = (c[i - 1] > up[i - 1] and c[i] <= up[i]) if side == "s" else (c[i - 1] < lw[i - 1] and c[i] >= lw[i])
            if not hit: continue
            j = i + 1
            if j <= busy or j >= n: continue
            e = o[j]; sl = e - sd * SLM * A[i]; tps = [e + sd * m * A[i] for m in TPM]; done = [False] * 3; w = 0.0; part = 0.0; nh = 0; end = -1; first_tp = None
            for k in range(j, min(n, j + MAXB)):
                if (h[k] >= sl) if side == "s" else (l[k] <= sl):
                    part += (1 - w) * (sl - e); end = k; break
                for q in range(3):
                    if not done[q] and ((l[k] <= tps[q]) if side == "s" else (h[k] >= tps[q])):
                        done[q] = True; nh += 1; w += TPP[q]; part += TPP[q] * (tps[q] - e)
                        if q == 0: sl = e; first_tp = k
                if nh == 3: end = k; break
                if k == j + MAXB - 1: part += (1 - w) * (c[k] - e); end = k
            if end < 0: continue
            busy = end; slD = SLM * A[i] / e; ret = sd * part / e - 2 * FEE   # fraction of notional (fees on the whole position, both sides)
            out.append({"t0": df.index[j], "t1": df.index[end], "side": side, "ret": ret, "R": ret / slD, "slD": slD, "tp1": first_tp is not None, "alltp": nh == 3})
    out.sort(key=lambda x: x["t0"]); return out


def account(T, risk=RISK, lev=LEV):
    # equity at entry = START + pnl of trades already closed before this entry
    pending = []; bal = START; peak = START; dd = 0.0
    for t in T:
        for p in sorted([p for p in pending if p[0] <= t["t0"]], key=lambda z: z[0]):
            bal += p[1]; peak = max(peak, bal); dd = max(dd, (peak - bal) / peak)
        pending = [p for p in pending if p[0] > t["t0"]]
        notional = min(bal * risk / t["slD"], bal * lev); pending.append((t["t1"], notional * t["ret"]))
    for p in sorted(pending, key=lambda z: z[0]):
        bal += p[1]; peak = max(peak, bal); dd = max(dd, (peak - bal) / peak)
    return bal, dd


def stats(T):
    if not T: return {"n": 0}
    r = np.array([x["ret"] for x in T]); R = np.array([x["R"] for x in T]); pos, neg = r[r > 0].sum(), -r[r < 0].sum()
    return {"n": len(T), "win": float((r > 0).mean() * 100), "avgR": float(R.mean()), "pf": float(pos / neg) if neg > 0 else None, "tp1": float(np.mean([x["tp1"] for x in T]) * 100), "alltp": float(np.mean([x["alltp"] for x in T]) * 100)}


def main():
    res = {}
    for k, y in ASSETS.items():
        df = fetch(y)
        if df is None or len(df) < 600: print("skip", k); continue
        d4 = to4h(df); T = trades(d4); cut = d4.index[int(len(d4) * 0.6)]
        a, b = [x for x in T if x["t0"] < cut], [x for x in T if x["t0"] >= cut]
        bal, dd = account(T); balS, ddS = account([x for x in T if x["side"] == "s"]); balB, ddB = account([x for x in T if x["side"] == "b"])
        res[k] = {"days": int((d4.index[-1] - d4.index[0]).days), "all": stats(T), "in": stats(a), "out": stats(b), "short": stats([x for x in T if x["side"] == "s"]), "long": stats([x for x in T if x["side"] == "b"]),
                  "acct_ret": (bal / START - 1) * 100, "acct_dd": dd * 100, "acct_short_ret": (balS / START - 1) * 100, "acct_long_ret": (balB / START - 1) * 100}
        print(k, res[k]["all"], round(res[k]["acct_ret"], 1)); time.sleep(.5)
    json.dump({"rule": "TTM Mid-Low TF Calls 4h, stop 3x ATR, targets 1/1.5/2.5 ATR at 40/30/30%, stop to entry after TP1", "risk": RISK, "lev": LEV, "start": START, "assets": res}, open("backtest_calls.json", "w"), separators=(",", ":"))
    f = lambda v, d=1: "-" if v is None else f"{v:.{d}f}"
    md = ["# TTM Mid-Low TF Calls: 4h backtest", "", "Exact rule from the LENS indicator (3 targets 40/30/30%, stop moves to entry after TP1). Fee 0.06%/side. Account test: $1,000 start, 4% risk, 5x max leverage, both ways, compounding.", "",
          "Past results, not a promise. Sorted by account return. 'Out' = last 40% of the data (not used to pick anything).", "",
          "| Coin | Days | Trades | Win % | Win % out | Avg R | PF | Hit TP1 % | All 3 TPs % | Account return | Max DD | Shorts only | Longs only |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for k, v in sorted(res.items(), key=lambda kv: -kv[1]["acct_ret"]):
        s, o = v["all"], v["out"]
        md.append(f"| {k} | {v['days']} | {s['n']} | {f(s.get('win'),0)} | {f(o.get('win'),0)} ({o['n']}) | {f(s.get('avgR'),2)} | {f(s.get('pf'),2)} | {f(s.get('tp1'),0)} | {f(s.get('alltp'),0)} | {v['acct_ret']:+.0f}% | {v['acct_dd']:.0f}% | {v['acct_short_ret']:+.0f}% | {v['acct_long_ret']:+.0f}% |")
    open("backtest_calls.md", "w").write("\n".join(md) + "\n"); print("\n".join(md))


if __name__ == "__main__":
    main()
