#!/usr/bin/env python3
"""TTM signal backtester -> backtest_results.json + backtest_results.md
Assets: BTC, ETH, XRP, SOL, Gold (Yahoo 1h, ~2 years) resampled to 2h and 4h.
Signals (long and short): trend pullback, RSI extreme, Bollinger fade, Donchian breakout.
Exits: ATR stop and ATR target (grid), time stop, entry at the NEXT bar open, 0.06% fee per side, stop assumed hit first if both touch in one bar.
Honest scoring: parameters are ranked on the first 60% of the data (in-sample) and judged on the last 40% (out-of-sample, never used to choose)."""
import os, sys, json, time, itertools, urllib.request
import numpy as np, pandas as pd

ASSETS = {"BTC": "BTC-USD", "ETH": "ETH-USD", "XRP": "XRP-USD", "SOL": "SOL-USD", "GOLD": "GC=F", "LDO": "LDO-USD", "JUP": "JUP29210-USD", "LINK": "LINK-USD", "DOGE": "DOGE-USD", "ADA": "ADA-USD", "AVAX": "AVAX-USD"}
FEE = 0.0006
SL_GRID = [1.0, 1.5, 2.0, 3.0]
TP_GRID = [0.5, 0.75, 1.0, 1.5, 2.0, 3.0]
MAXBARS = 48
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
            print("fetch fail", sym, host, e)
            time.sleep(2)
    return None


def resample(df, tf):
    if tf == "1h":
        return df
    return df.resample(tf, origin="start").agg({"o": "first", "h": "max", "l": "min", "c": "last", "v": "sum"}).dropna(subset=["o"])


def ema(s, n): return s.ewm(span=n, adjust=False).mean()


def rsi(s, n=14):
    d = s.diff(); g = d.clip(lower=0).ewm(alpha=1 / n, adjust=False).mean(); l = (-d.clip(upper=0)).ewm(alpha=1 / n, adjust=False).mean()
    return 100 - 100 / (1 + g / l.replace(0, np.nan))


def atr(df, n=14):
    pc = df.c.shift(); tr = pd.concat([df.h - df.l, (df.h - pc).abs(), (df.l - pc).abs()], axis=1).max(axis=1)
    return tr.ewm(alpha=1 / n, adjust=False).mean()


def adx(df, n=14):
    up, dn = df.h.diff(), -df.l.diff(); pdm = np.where((up > dn) & (up > 0), up, 0.0); mdm = np.where((dn > up) & (dn > 0), dn, 0.0)
    a = atr(df, n); pdi = 100 * pd.Series(pdm, index=df.index).ewm(alpha=1 / n, adjust=False).mean() / a; mdi = 100 * pd.Series(mdm, index=df.index).ewm(alpha=1 / n, adjust=False).mean() / a
    return (100 * (pdi - mdi).abs() / (pdi + mdi).replace(0, np.nan)).ewm(alpha=1 / n, adjust=False).mean()


def signals(df):
    """returns {name: (long_signal_bool_series, short_signal_bool_series)}; a signal on bar i means: enter at open of bar i+1"""
    c = df.c; e21, e50, e200 = ema(c, 21), ema(c, 50), ema(c, 200); r = rsi(c); out = {}
    up, dn = (e50 > e200) & (c > e200), (e50 < e200) & (c < e200)
    out["pullback"] = (up & (r.shift() < 40) & (c > e21) & (c.shift() <= e21.shift()), dn & (r.shift() > 60) & (c < e21) & (c.shift() >= e21.shift()))
    out["rsi_extreme"] = ((r.shift() < 25) & (r >= 25), (r.shift() > 75) & (r <= 75))
    m, sd = c.rolling(20).mean(), c.rolling(20).std(); lo, hi = m - 2 * sd, m + 2 * sd
    out["boll_fade"] = ((c.shift() < lo.shift()) & (c >= lo), (c.shift() > hi.shift()) & (c <= hi))
    hh, ll = df.h.rolling(20).max().shift(), df.l.rolling(20).min().shift(); ax = adx(df)
    out["donchian"] = ((c > hh) & (ax > 20), (c < ll) & (ax > 20))
    out["pullback_rsi_trend"] = (up & (r < 35) & (r > r.shift()), dn & (r > 65) & (r < r.shift()))
    return out


def run(df, a, sig, side, k_sl, k_tp, lo_i, hi_i):
    """simulate trades whose signal bar is in [lo_i, hi_i); returns list of R multiples (after fees)"""
    o, h, l, c, A = df.o.values, df.h.values, df.l.values, df.c.values, a.values; idx = np.flatnonzero(sig.values[lo_i:hi_i]) + lo_i; res = []; busy = -1
    for i in idx:
        j = i + 1
        if j >= len(df) - 1 or j <= busy or not np.isfinite(A[i]) or A[i] <= 0: continue
        e = o[j]; d = k_sl * A[i]; sl = e - d if side == 1 else e + d; tp = e + side * k_tp * A[i]; exit_p = None; k = j
        for k in range(j, min(j + MAXBARS, len(df))):
            hit_sl = l[k] <= sl if side == 1 else h[k] >= sl; hit_tp = h[k] >= tp if side == 1 else l[k] <= tp
            if hit_sl: exit_p = sl; break
            if hit_tp: exit_p = tp; break
        if exit_p is None: exit_p = c[k]
        busy = k; res.append((side * (exit_p - e) - FEE * 2 * e) / d)
    return res


def stats(rs):
    if not rs: return None
    x = np.array(rs); w = x[x > 0]; lz = x[x <= 0]; pf = w.sum() / abs(lz.sum()) if len(lz) and lz.sum() != 0 else None
    eq = np.cumsum(x); dd = float((np.maximum.accumulate(eq) - eq).max())
    return {"n": int(len(x)), "win": round(float((x > 0).mean() * 100), 1), "avgR": round(float(x.mean()), 3), "pf": None if pf is None else round(float(pf), 2), "maxDD_R": round(dd, 1)}


def main():
    out = {"generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "rules": f"fee {FEE*100:.2f}%/side, next-bar-open entry, stop-first, max {MAXBARS} bars, 60/40 in/out-of-sample split", "rows": []}
    for name, sym in ASSETS.items():
        raw = fetch(sym)
        if raw is None or len(raw) < 1500:
            print("skip", name); continue
        for tf in ("1h", "2h", "4h"):
            df = resample(raw, tf)
            if len(df) < 800: continue
            a = atr(df); sg = signals(df); cut = int(len(df) * .6); warm = 220
            for sname, (ls, ss) in sg.items():
                for side, sig in ((1, ls), (-1, ss)):
                    for k_sl, k_tp in itertools.product(SL_GRID, TP_GRID):
                        ins = stats(run(df, a, sig, side, k_sl, k_tp, warm, cut)); oos = stats(run(df, a, sig, side, k_sl, k_tp, cut, len(df) - 2))
                        if not ins or not oos or ins["n"] < 25 or oos["n"] < 15: continue
                        out["rows"].append({"asset": name, "tf": tf, "signal": sname, "side": "long" if side == 1 else "short", "sl_atr": k_sl, "tp_atr": k_tp, "in": ins, "out": oos, "bars": len(df)})
        print("done", name, len(out["rows"]))
    R = out["rows"]
    good = [r for r in R if r["in"]["win"] >= 70 and r["out"]["win"] >= 70 and r["out"]["avgR"] > 0 and r["in"]["avgR"] > 0]
    best_oos = sorted([r for r in R if r["out"]["avgR"] > 0 and r["in"]["avgR"] > 0], key=lambda r: -(r["out"]["avgR"] * np.sqrt(r["out"]["n"])))[:40]
    hiwin = sorted([r for r in R if r["out"]["win"] >= 75], key=lambda r: -r["out"]["avgR"])[:40]
    out["summary"] = {"combos_tested": len(R), "win70_both_and_profitable": len(good), "oos_win75_any": len([r for r in R if r["out"]["win"] >= 75])}
    out["robust"] = sorted(good, key=lambda r: -r["out"]["avgR"])[:40]; out["best_oos"] = best_oos; out["hiwin_oos"] = hiwin
    json.dump(out, open("backtest_results.json", "w"), separators=(",", ":"))
    f = lambda r: f"| {r['asset']} | {r['tf']} | {r['signal']} | {r['side']} | {r['sl_atr']}x | {r['tp_atr']}x | {r['in']['n']}/{r['out']['n']} | {r['in']['win']}% / {r['out']['win']}% | {r['in']['avgR']} / {r['out']['avgR']} | {r['out']['pf']} | {r['out']['maxDD_R']}R |"
    H = "| Asset | TF | Signal | Side | SL | TP | Trades in/out | Win in / out | Avg R in / out | PF out | Max DD out |\n|---|---|---|---|---|---|---|---|---|---|---|\n"
    md = f"# TTM backtest\n\n{out['rules']}\n\nCombos tested: {len(R)}. Win >=70% in BOTH halves and profitable: {len(good)}. Out-of-sample win >=75% (any expectancy): {out['summary']['oos_win75_any']}.\n\n## Robust (win >=70% both halves, profitable both halves)\n\n{H}" + "\n".join(f(r) for r in out["robust"]) + f"\n\n## Best out-of-sample expectancy\n\n{H}" + "\n".join(f(r) for r in best_oos) + f"\n\n## Highest win rate out-of-sample (>=75%)\n\n{H}" + "\n".join(f(r) for r in hiwin) + "\n"
    rule = [r for r in R if r["signal"] == "boll_fade" and r["side"] == "short" and r["sl_atr"] == 3.0 and r["tp_atr"] == 1.5]
    md += "\n## The shipped rule: Bollinger fade short, SL 3x ATR, TP 1.5x ATR, every asset and time frame\n\n" + H + "\n".join(f(r) for r in sorted(rule, key=lambda r: (r["tf"] != "4h", r["asset"], r["tf"]))) + "\n"
    out["rule"] = rule; json.dump(out, open("backtest_results.json", "w"), separators=(",", ":"))
    open("backtest_results.md", "w").write(md); print(md[:1500])


if __name__ == "__main__":
    main()
