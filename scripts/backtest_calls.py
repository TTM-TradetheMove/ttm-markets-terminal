#!/usr/bin/env python3
"""TTM Mid-Low TF Calls: 4h backtest of the exact rule in ttmind.js (id bbfade) -> backtest_calls.json + backtest_calls.md
Rule: Bollinger (20, 2) re-entry = call (short when a close above the upper band closes back inside; long for the lower band). Entry = next 4h open.
Stop 3x ATR(14). Targets 1x / 1.5x / 2.5x ATR close 40 / 30 / 30 %. Stop moves to entry after TP1. Max 48 bars. Stop checked first inside a bar. One trade at a time per side.
Fee 0.06% per side on the whole position. Account test: start 1000, risk % of balance per trade, leverage cap, both ways, compounding."""
import os, json, time, urllib.request, sys
import numpy as np, pandas as pd

ASSETS = {"BTC": "BTC-USD", "ETH": "ETH-USD", "SOL": "SOL-USD", "XRP": "XRP-USD", "AVAX": "AVAX-USD", "JUP": "JUP29210-USD", "LDO": "LDO-USD", "LINK": "LINK-USD",
          "DOGE": "DOGE-USD", "ADA": "ADA-USD", "FET": "FET-USD", "ICP": "ICP-USD", "XLM": "XLM-USD", "NEAR": "NEAR-USD", "INJ": "INJ-USD", "SUI": "SUI20947-USD",
          "APT": "APT21794-USD", "SEI": "SEI23149-USD", "AAVE": "AAVE-USD", "UNI": "UNI7083-USD", "DOT": "DOT-USD", "ARB": "ARB11841-USD", "OP": "OP-USD", "TIA": "TIA22861-USD"}
if os.environ.get("BT_TOP50"):   # BT_TOP50=1: test the 50 largest coins in top_coins.json instead of the fixed list (coins Yahoo has no data for are skipped)
    SKIP = {"USDT", "USDC", "USDE", "DAI", "FDUSD", "USD1", "PYUSD", "USDS", "FIGR_HELOC", "LEO", "WBT", "BTW", "CC", "GRAM", "EURSAFO", "OKB", "U", "OUSD", "RAIN", "PIEVERSE", "M", "JST", "HTX", "USDGO", "VVV", "SKY", "BGB", "MORPHO", "PEARL", "NIGHT", "USTB", "SOFID", "GHO", "GT", "KCS", "JAAA", "WBTC", "STETH", "WSTETH", "WEETH", "BSC-USD", "XAUT", "PAXG", "EUTBL", "币安人生", "PI", "LIT", "BDX"}
    _tc = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "top_coins.json")))["coins"]
    ASSETS = {c["s"]: c["s"] + "-USD" for c in _tc[:100] if c["s"] not in SKIP and "USD" not in c["s"]}
    ASSETS = dict(list(ASSETS.items())[:50])
FEE, SLM, TPM, TPP, MAXB = 0.0006, 3.0, [1.0, 1.5, 2.5], [0.4, 0.3, 0.3], 48
START, RISK, LEV = 1000.0, 0.04, 5.0
TAG = os.environ.get('BT_TAG', '')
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


def portfolio(T, risk=RISK, lev=LEV):
    """one shared balance across coins: each trade sized from the balance at its entry, both sides can overlap"""
    return account(sorted(T, key=lambda x: x['t0']), risk, lev)


def btc_regime():
    """BTC daily close vs its 200-day average, from btc_daily.json (in the repo). Returns {date: 'bull'|'bear'}; a trade uses the regime of the day BEFORE it opens (no look-ahead)."""
    b = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "btc_daily.json")))
    c = pd.Series(b["closes"], index=pd.date_range(b["first"], periods=len(b["closes"]), freq="D", tz="UTC")); sma = c.rolling(200).mean()
    return {d.date(): ("bull" if c[d] > sma[d] else "bear") for d in c.index if not np.isnan(sma[d])}


def reg_of(t, REG):
    return REG.get((t["t0"].normalize() - pd.Timedelta(days=1)).date())


def main():
    res = {}; ALLT = {}; spans = []
    for k, y in ASSETS.items():
        df = fetch(y)
        if df is None or len(df) < 600: print("skip", k); continue
        d4 = to4h(df); T = trades(d4); cut = d4.index[int(len(d4) * 0.6)]; ALLT[k] = T; spans.append((d4.index[0], d4.index[-1]))
        a, b = [x for x in T if x["t0"] < cut], [x for x in T if x["t0"] >= cut]
        bal, dd = account(T); balS, ddS = account([x for x in T if x["side"] == "s"]); balB, ddB = account([x for x in T if x["side"] == "b"])
        res[k] = {"days": int((d4.index[-1] - d4.index[0]).days), "all": stats(T), "in": stats(a), "out": stats(b), "short": stats([x for x in T if x["side"] == "s"]), "long": stats([x for x in T if x["side"] == "b"]),
                  "acct_ret": (bal / START - 1) * 100, "acct_dd": dd * 100, "acct_short_ret": (balS / START - 1) * 100, "acct_long_ret": (balB / START - 1) * 100}
        print(k, res[k]["all"], round(res[k]["acct_ret"], 1)); time.sleep(.5)
    # walk-forward: choose coins using ONLY the first 60% of the time, then trade that choice on the last 40% (never seen when choosing)
    t_lo = max(x[0] for x in spans); t_hi = min(x[1] for x in spans); cutT = t_lo + (t_hi - t_lo) * 0.6; wf = {}
    for mode, sides in (("both", ("s", "b")), ("shorts", ("s",))):
        first = {k: [x for x in T if x["t0"] < cutT and x["side"] in sides] for k, T in ALLT.items()}; second = {k: [x for x in T if x["t0"] >= cutT and x["side"] in sides] for k, T in ALLT.items()}
        rows = []
        for k in ALLT:
            b1, _ = account(first[k]); b2, d2 = account(second[k]); rows.append((k, (b1 / START - 1) * 100, (b2 / START - 1) * 100, d2 * 100))
        picked = [r[0] for r in rows if r[1] > 0]
        top = [r[0] for r in sorted(rows, key=lambda r: -r[1])[:5]]
        out = {"rows": rows, "picked": picked, "top5": top}
        for name, group in (("picked", picked), ("top5", top)):
            pf = portfolio([x for k in group for x in second[k]]); out[name + "_oos_ret"] = (pf[0] / START - 1) * 100; out[name + "_oos_dd"] = pf[1] * 100
            pf1 = portfolio([x for k in group for x in first[k]]); out[name + "_is_ret"] = (pf1[0] / START - 1) * 100
        allg = list(ALLT); pf = portfolio([x for k in allg for x in second[k]]); out["all_oos_ret"] = (pf[0] / START - 1) * 100; out["all_oos_dd"] = pf[1] * 100
        wf[mode] = out
    json.dump({"rule": "TTM Mid-Low TF Calls 4h, stop 3x ATR, targets 1/1.5/2.5 ATR at 40/30/30%, stop to entry after TP1", "risk": RISK, "lev": LEV, "start": START, "assets": res, "walkforward": wf, "cut": str(cutT)}, open(f"backtest_calls{TAG}.json", "w"), separators=(",", ":"))
    f = lambda v, d=1: "-" if v is None else f"{v:.{d}f}"
    md = ["# TTM Mid-Low TF Calls: 4h backtest", "", "Exact rule from the LENS indicator (3 targets 40/30/30%, stop moves to entry after TP1). Fee 0.06%/side. Account test: $1,000 start, 4% risk, 5x max leverage, both ways, compounding.", "",
          "Past results, not a promise. Sorted by account return. 'Out' = last 40% of the data (not used to pick anything).", "",
          "| Coin | Days | Trades | Win % | Win % out | Avg R | PF | Hit TP1 % | All 3 TPs % | Account return | Max DD | Shorts only | Longs only |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
    for k, v in sorted(res.items(), key=lambda kv: -kv[1]["acct_ret"]):
        s, o = v["all"], v["out"]
        md.append(f"| {k} | {v['days']} | {s['n']} | {f(s.get('win'),0)} | {f(o.get('win'),0)} ({o['n']}) | {f(s.get('avgR'),2)} | {f(s.get('pf'),2)} | {f(s.get('tp1'),0)} | {f(s.get('alltp'),0)} | {v['acct_ret']:+.0f}% | {v['acct_dd']:.0f}% | {v['acct_short_ret']:+.0f}% | {v['acct_long_ret']:+.0f}% |")
    md += ["", "## Honest test: pick coins on the first 60%, trade them on the last 40%", "", f"Cut date {str(cutT)[:10]}. A coin is picked if it made money in the first part. The second part was never used for choosing. One shared balance, $1,000, 4% risk, 5x max leverage.", ""]
    for mode, o in wf.items():
        md += [f"### {mode}", "", f"Picked ({len(o['picked'])} of {len(o['rows'])}): {', '.join(o['picked']) or 'none'}", "",
               f"- Picked coins, first part (chosen on this, so flattering): {o['picked_is_ret']:+.0f}%", f"- Picked coins, last 40% (unseen): **{o['picked_oos_ret']:+.0f}%**, max drawdown {o['picked_oos_dd']:.0f}%",
               f"- Top 5 of the first part ({', '.join(o['top5'])}), last 40% (unseen): **{o['top5_oos_ret']:+.0f}%**, max drawdown {o['top5_oos_dd']:.0f}%", f"- All {len(o['rows'])} coins together, last 40%: {o['all_oos_ret']:+.0f}%, max drawdown {o['all_oos_dd']:.0f}%", "",
               "| Coin | First 60% | Last 40% | DD last 40% |", "|---|---|---|---|"] + [f"| {r[0]} | {r[1]:+.0f}% | {r[2]:+.0f}% | {r[3]:.0f}% |" for r in sorted(o['rows'], key=lambda r: -r[1])] + [""]
    # candidate baskets that were positive in BOTH halves, at different risk per trade (shared balance)
    md += ["", "## Basket test (coins that were positive in both halves)", "", "| Basket | Direction | Risk per trade | Full period | Last 40% only | Max DD full | Max DD last 40% |", "|---|---|---|---|---|---|---|"]
    for bname, grp in (("AAVE+LDO+INJ", ["AAVE", "LDO", "INJ"]), ("AAVE+LDO+INJ+LINK", ["AAVE", "LDO", "INJ", "LINK"])):
        grp = [g for g in grp if g in ALLT]
        for dname, sides in (("both", ("s", "b")), ("shorts", ("s",))):
            for rk in (0.01, 0.02, 0.04):
                full = [x for g in grp for x in ALLT[g] if x["side"] in sides]; last = [x for x in full if x["t0"] >= cutT]
                f = portfolio(full, rk); l = portfolio(last, rk)
                md.append(f"| {bname} | {dname} | {rk*100:.0f}% | {(f[0]/START-1)*100:+.0f}% | {(l[0]/START-1)*100:+.0f}% | {f[1]*100:.0f}% | {l[1]*100:.0f}% |")
    # ---- market regime: BTC above / below its 200-day average. Should the bot only go long in a bull market and only short in a bear market? ----
    fm = lambda v, d=1: "-" if v is None else f"{v:.{d}f}"
    REG = btc_regime(); RT = {k: [dict(x, reg=reg_of(x, REG)) for x in T] for k, T in ALLT.items()}
    allr = [x for T in RT.values() for x in T if x["reg"]]
    nb = sum(1 for d, v in REG.items() if v == "bull" and pd.Timestamp(d, tz="UTC") >= t_lo); nr = sum(1 for d, v in REG.items() if v == "bear" and pd.Timestamp(d, tz="UTC") >= t_lo)
    md += ["", "## Bull vs bear: should the bot go directional?", "", f"Regime = BTC daily close above (bull) or below (bear) its 200-day average, taken from the day before each trade opens. In the test window: {nb} bull days, {nr} bear days.", "",
           "### Every trade on every coin, split by regime", "", "| Regime | Side | Trades | Win % | Avg R | Profit factor |", "|---|---|---|---|---|---|"]
    for rg in ("bull", "bear"):
        for sd, nm in (("b", "long"), ("s", "short")):
            st = stats([x for x in allr if x["reg"] == rg and x["side"] == sd])
            md.append(f"| {rg} | {nm} | {st['n']} | {fm(st.get('win'),0)} | {fm(st.get('avgR'),3)} | {fm(st.get('pf'),2)} |")
    rules = (("Both ways, always (now)", lambda x: True), ("Directional: longs in bull, shorts in bear", lambda x: (x["reg"] == "bull" and x["side"] == "b") or (x["reg"] == "bear" and x["side"] == "s")),
             ("Shorts always", lambda x: x["side"] == "s"), ("Longs always", lambda x: x["side"] == "b"), ("Both in bull, shorts only in bear", lambda x: x["reg"] == "bull" or x["side"] == "s"))
    baskets = (("Live list (JUP, AVAX, LINK, INJ, LDO, AAVE)", ["JUP", "AVAX", "LINK", "INJ", "LDO", "AAVE"]), ("AAVE+LDO+INJ+LINK", ["AAVE", "LDO", "INJ", "LINK"]), (f"All {len(RT)} coins", list(RT)))
    md += ["", "### Account results by rule (one shared balance, $1,000, 4% risk, 5x)", "", "| Coins | Rule | Trades | Full period | Max DD | Last 40% only | Max DD last 40% |", "|---|---|---|---|---|---|---|"]
    for bn, grp in baskets:
        grp = [g for g in grp if g in RT]
        for rn, fn in rules:
            full = [x for g in grp for x in RT[g] if x["reg"] and fn(x)]; last = [x for x in full if x["t0"] >= cutT]; F = portfolio(full); L = portfolio(last)
            md.append(f"| {bn} | {rn} | {len(full)} | {(F[0]/START-1)*100:+.0f}% | {F[1]*100:.0f}% | {(L[0]/START-1)*100:+.0f}% | {L[1]*100:.0f}% |")
    md += ["", "### Per coin: both ways vs directional (full period, own $1,000 each)", "", "| Coin | Both ways | Directional | Longs in bull | Shorts in bear | Shorts in bull | Longs in bear |", "|---|---|---|---|---|---|---|"]
    for k, T in sorted(RT.items()):
        T = [x for x in T if x["reg"]]; r = lambda fn: (account([x for x in T if fn(x)])[0] / START - 1) * 100
        md.append(f"| {k} | {r(lambda x: True):+.0f}% | {r(rules[1][1]):+.0f}% | {r(lambda x: x['reg']=='bull' and x['side']=='b'):+.0f}% | {r(lambda x: x['reg']=='bear' and x['side']=='s'):+.0f}% | {r(lambda x: x['reg']=='bull' and x['side']=='s'):+.0f}% | {r(lambda x: x['reg']=='bear' and x['side']=='b'):+.0f}% |")
    open(f"backtest_calls{TAG}.md", "w").write("\n".join(md) + "\n"); print("\n".join(md))


if __name__ == "__main__":
    main()
