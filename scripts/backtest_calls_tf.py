#!/usr/bin/env python3
"""TTM Mid-Low TF Calls on slower time frames: 4h vs 6h, 8h, 12h and 1d -> backtest_calls_tf.json + backtest_calls_tf.md
Same rule and targets as backtest_calls.py (stop 3x ATR, targets 1 / 1.5 / 2.5 ATR taking 40 / 30 / 30 %, stop to entry after TP1, closed after 48 candles).
4h-12h are built from about 730 days of 1h candles. 1d is shown twice: the same 2 years, and the longest daily history Yahoo has (more trades, older markets).
Rules compared: both ways, shorts only, longs only, and directional (longs only when BTC is above its 200-day average, shorts only below it).
The coin-picking test chooses coins on the first 60% of the time and trades them on the last 40%, which was never used. Past results, not a promise."""
import json, os, sys, time
import numpy as np, pandas as pd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import backtest_calls as B

TFS = ["4h", "6h", "8h", "12h", "1d"]
LIVE = ["JUP", "AVAX", "LINK", "INJ", "LDO", "AAVE"]; CORE = ["AAVE", "LDO", "INJ", "LINK"]


def rs(df, tf):
    return df.resample(tf.replace("d", "D")).agg({"o": "first", "h": "max", "l": "min", "c": "last", "v": "sum"}).dropna(subset=["o"])


def fetch_daily(sym):
    import urllib.request
    for host in ("query1", "query2"):
        try:
            u = f"https://{host}.finance.yahoo.com/v8/finance/chart/{sym}?interval=1d&range=max"
            j = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=B.UA), timeout=40).read()); r = j["chart"]["result"][0]; q = r["indicators"]["quote"][0]
            return pd.DataFrame({"o": q["open"], "h": q["high"], "l": q["low"], "c": q["close"], "v": q["volume"]}, index=pd.to_datetime(r["timestamp"], unit="s", utc=True)).dropna(subset=["o", "h", "l", "c"])
        except Exception as e:
            print("daily fail", sym, e); time.sleep(2)
    return None


def run_set(frames, REG):
    """frames: {coin: DataFrame}. Returns per-coin trades tagged with regime, plus the 60% cut time."""
    T = {k: [dict(x, reg=B.reg_of(x, REG)) for x in B.trades(df)] for k, df in frames.items() if len(df) >= 120}
    spans = [(frames[k].index[0], frames[k].index[-1]) for k in T]
    lo = max(s[0] for s in spans); hi = min(s[1] for s in spans); return T, lo + (hi - lo) * 0.6


RULES = {"both": lambda x: True, "shorts": lambda x: x["side"] == "s", "longs": lambda x: x["side"] == "b",
         "directional": lambda x: (x["reg"] == "bull" and x["side"] == "b") or (x["reg"] == "bear" and x["side"] == "s")}


def summarise(T, cut, days):
    out = {"days": days, "baskets": {}, "coins": {}, "wf": {}}
    for bn, grp in (("live", LIVE), ("core", CORE)):
        grp = [g for g in grp if g in T]
        for rn, fn in RULES.items():
            full = [x for g in grp for x in T[g] if x["reg"] and fn(x)]; last = [x for x in full if x["t0"] >= cut]
            F, Lr = B.portfolio(full), B.portfolio(last)
            yrs = max(days / 365.0, 0.1); ann = ((F[0] / B.START) ** (1 / yrs) - 1) * 100 if F[0] > 0 else -100
            out["baskets"][f"{bn}|{rn}"] = {"n": len(full), "ret": (F[0] / B.START - 1) * 100, "dd": F[1] * 100, "ann": ann, "last": (Lr[0] / B.START - 1) * 100, "last_dd": Lr[1] * 100, "st": B.stats(full)}
    for k, L in T.items():
        L2 = [x for x in L if x["reg"]]
        out["coins"][k] = {rn: (B.account([x for x in L2 if fn(x)])[0] / B.START - 1) * 100 for rn, fn in RULES.items()}; out["coins"][k]["n"] = len(L2)
    for rn in ("both", "directional"):   # honest coin picking: choose on the first 60%, trade the last 40%
        fn = RULES[rn]; first = {k: [x for x in L if x["reg"] and fn(x) and x["t0"] < cut] for k, L in T.items()}; second = {k: [x for x in L if x["reg"] and fn(x) and x["t0"] >= cut] for k, L in T.items()}
        picked = [k for k in T if (B.account(first[k])[0] / B.START - 1) > 0 and len(first[k]) >= 5]
        top5 = sorted(T, key=lambda k: -B.account(first[k])[0])[:5]
        P = B.portfolio([x for k in picked for x in second[k]]); P5 = B.portfolio([x for k in top5 for x in second[k]])
        st = B.stats([x for k in T for x in second[k]])
        out["wf"][rn] = {"picked": picked, "picked_ret": (P[0] / B.START - 1) * 100, "picked_dd": P[1] * 100, "top5": top5, "top5_ret": (P5[0] / B.START - 1) * 100, "top5_dd": P5[1] * 100, "all_last": st}
    return out


def main():
    REG = B.btc_regime(); h1 = {}; dly = {}
    for k, y in B.ASSETS.items():
        df = B.fetch(y)
        if df is not None and len(df) >= 600: h1[k] = df
        dd = fetch_daily(y)
        if dd is not None and len(dd) >= 400: dly[k] = dd
        print(k, len(df) if df is not None else 0, len(dd) if dd is not None else 0, flush=True); time.sleep(.4)
    res = {}
    for tf in TFS:
        fr = {k: rs(df, tf) for k, df in h1.items()}; T, cut = run_set(fr, REG)
        days = int(max((f.index[-1] - f.index[0]).days for f in fr.values())); res[tf] = summarise(T, cut, days); res[tf]["cut"] = str(cut)[:10]; print(tf, "done", flush=True)
    T, cut = run_set(dly, REG); days = int(max((f.index[-1] - f.index[0]).days for f in dly.values()))
    res["1d long"] = summarise(T, cut, days); res["1d long"]["cut"] = str(cut)[:10]
    json.dump(res, open("backtest_calls_tf.json", "w"), default=float, separators=(",", ":"))
    md = ["# TTM Mid-Low TF Calls: which time frame compounds best?", "",
          "Same rule on every time frame: Bollinger (20, 2) re-entry, stop 3x ATR(14), targets 1x / 1.5x / 2.5x ATR taking 40 / 30 / 30 %, stop to entry after TP1, closed after 48 candles. "
          "Fee 0.06% per side. One shared balance: $1,000, 4% risk per trade, 5x max leverage, compounding. Directional = longs only when BTC is above its 200-day average, shorts only below. "
          "'1d long' uses the full daily history Yahoo has for each coin. Past results, not a promise.", ""]
    for bn, label in (("core", "AAVE + LDO + INJ + LINK"), ("live", "Your live list (JUP, AVAX, LINK, INJ, LDO, AAVE)")):
        md += [f"## {label}", "", "| Time frame | Rule | Trades | Win % | Avg R | Return | Per year | Max DD | Last 40% | Max DD last 40% |", "|---|---|---|---|---|---|---|---|---|---|"]
        for tf, R in res.items():
            for rn in ("both", "directional", "shorts", "longs"):
                b = R["baskets"][f"{bn}|{rn}"]; s = b["st"]
                md.append(f"| {tf} ({R['days']}d) | {rn} | {b['n']} | {s.get('win', 0):.0f} | {s.get('avgR', 0):.3f} | {b['ret']:+.0f}% | {b['ann']:+.0f}% | {b['dd']:.0f}% | {b['last']:+.0f}% | {b['last_dd']:.0f}% |")
        md.append("")
    md += ["## Honest coin picking (choose on the first 60%, trade the unseen last 40%)", "", "| Time frame | Rule | Coins picked | Picked coins, last 40% | Max DD | Top 5, last 40% | Max DD | All coins: avg R last 40% | PF |", "|---|---|---|---|---|---|---|---|---|"]
    for tf, R in res.items():
        for rn, w in R["wf"].items():
            s = w["all_last"]
            md.append(f"| {tf} | {rn} | {len(w['picked'])}: {', '.join(w['picked'][:10])} | {w['picked_ret']:+.0f}% | {w['picked_dd']:.0f}% | {w['top5_ret']:+.0f}% ({', '.join(w['top5'])}) | {w['top5_dd']:.0f}% | {s.get('avgR', 0):.3f} | {(s.get('pf') or 0):.2f} |")
    md += ["", "## Every coin, both ways (own $1,000 each)", "", "| Coin | " + " | ".join(res) + " |", "|---|" + "---|" * len(res)]
    for k in sorted(set().union(*[R["coins"] for R in res.values()])):
        md.append(f"| {k} | " + " | ".join(f"{res[tf]['coins'][k]['both']:+.0f}%" if k in res[tf]["coins"] else "-" for tf in res) + " |")
    md += ["", "## Every coin, directional (own $1,000 each)", "", "| Coin | " + " | ".join(res) + " |", "|---|" + "---|" * len(res)]
    for k in sorted(set().union(*[R["coins"] for R in res.values()])):
        md.append(f"| {k} | " + " | ".join(f"{res[tf]['coins'][k]['directional']:+.0f}%" if k in res[tf]["coins"] else "-" for tf in res) + " |")
    open("backtest_calls_tf.md", "w").write("\n".join(md) + "\n"); print("\n".join(md))


if __name__ == "__main__":
    main()
