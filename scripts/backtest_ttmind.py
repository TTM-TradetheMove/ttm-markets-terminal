#!/usr/bin/env python3
"""TTM indicators on 15m / 1h / 2h: which ones give a real trading edge on the top 50 coins? -> backtest_ttmind.json + backtest_ttmind.md

Each TTM LENS indicator that gives buy / sell signals from price and volume is turned into trades, ported from ttmind.js:
  ttmema   TTM EMA cloud + signals: EMA 9 crosses EMA 21 (Confirmed buy / Confirmed sell)
  conf_rev Trade with Confluence: momentum reversal (rB / rS)
  conf_div Trade with Confluence: RSI divergence (dB / dS)
  conf_vdv Trade with Confluence: volume divergence (vB / vS)
  conf_exh Trade with Confluence: oversold / overbought exhaustion (exB / exS)
  conf_wrn Trade with Confluence: exhaustion warning (wB / wS)
  fomo     Fomo Finder: score reaches -3 (Capitulation) or +3 (FOMO); 'fade' buys capitulation / sells FOMO, 'follow' does the opposite
  smo      Smart Money Oscillator: smart buy / smart sell (volume spike on a 5-bar low / high)
  sdbos    Supply / demand zones + BOS: a close breaks a supply zone (long) or a demand zone (short)
  pvsra    PVSRA 200% vector candle, 'follow' or 'fade'
  smastack SMA stack 13/21/50/100/200/300 lines up in order (all rising order = long, all falling = short)
  bbfade   TTM Mid-Low TF Calls (Bollinger re-entry), as a baseline

Every trade: market entry at the next candle open, 3 targets closing 40/30/30 %, stop moves to entry after TP1, stop checked first inside a candle,
closed at market after a time limit. Settings (stop size, targets, trend filter, fade/follow) are chosen on the FIRST 60% of the time only,
pooled over all coins, then judged on the LAST 40%, which was never used. Run twice: taker costs and cheaper maker-style costs.
Data: Coinbase Exchange public candles (15m about 1 year, 1h about 2 years, 2h built from 1h); Yahoo when Coinbase does not list a coin. Past results, not a promise."""
import json, os, sys, time, urllib.request, urllib.error
import numpy as np, pandas as pd

os.environ.setdefault("BT_TOP50", "1")
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import backtest_lowtf as L   # shared: simulate, account, stats, verdict, top-50 coin list (L.ASSETS)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = dict(list(L.ASSETS.items())[:int(os.environ.get("BT_N", 50))])
TOP20 = list(ASSETS)[:20]
TFS = ["15m", "1h", "2h"]
MAXB = {"15m": 96, "1h": 60, "2h": 48}
DAYS = {"15m": 365, "1h": 730}
COSTS = {"taker": (0.0006, 0.0003), "maker": (0.0002, 0.0)}
TPSETS = {"A": (1.0, 1.5, 2.5), "C": (1.5, 2.5, 4.0)}
UA = {"User-Agent": "Mozilla/5.0"}


# ----------------------------------------------------------------------------------------------- data
def coinbase(sym, gran, days):
    """Coinbase Exchange candles, walking back 300 candles a call. Returns a DataFrame (o, h, l, c, v) or None."""
    end = int(time.time()) // gran * gran; stop = end - days * 86400; rows = []; empty = 0
    while end > stop:
        st = max(stop, end - 300 * gran)
        u = f"https://api.exchange.coinbase.com/products/{sym}-USD/candles?granularity={gran}&start={st}&end={end}"
        for a in range(4):
            try:
                j = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read()); break
            except urllib.error.HTTPError as e:
                if e.code in (400, 404): return None if not rows else _df(rows)
                time.sleep(1.5 * (a + 1)); j = None
            except Exception:
                time.sleep(1.5 * (a + 1)); j = None
        if j is None: break
        if not j:
            empty += 1
            if empty >= 2: break
        else:
            empty = 0; rows += j
        end = st; time.sleep(0.12)
    return _df(rows) if rows else None


def _df(rows):
    a = np.array(rows, dtype=float); df = pd.DataFrame({"o": a[:, 3], "h": a[:, 2], "l": a[:, 1], "c": a[:, 4], "v": a[:, 5]}, index=pd.to_datetime(a[:, 0], unit="s", utc=True))
    return df[~df.index.duplicated()].sort_index()


def load(sym, yahoo):
    out = {}
    h1 = coinbase(sym, 3600, DAYS["1h"]); src1 = "coinbase"
    if h1 is None or len(h1) < 2000: h1 = L.fetch(yahoo, "1h", "730d"); src1 = "yahoo"
    m15 = coinbase(sym, 900, DAYS["15m"]); src15 = "coinbase"
    if m15 is None or len(m15) < 3000: m15 = L.fetch(yahoo, "15m", "60d"); src15 = "yahoo (60 days)"
    if h1 is not None and len(h1) >= 1500: out["1h"] = h1; out["2h"] = L.to2h(h1)
    if m15 is not None and len(m15) >= 1500: out["15m"] = m15
    return out, {"1h": src1, "15m": src15}


# ----------------------------------------------------------------------------------------------- the TTM maths, ported from ttmind.js
def emaJ(a, n):   # emaA: seeds on the first value, shows from index n-1
    k = 2 / (n + 1); o = [None] * len(a); e = None
    for i, v in enumerate(a):
        if v is None or (isinstance(v, float) and np.isnan(v)): continue
        e = v if e is None else v * k + e * (1 - k)
        if i >= n - 1: o[i] = e
    return o


def rsiJ(a, n=14):   # rsiA (Wilder)
    o = [None] * len(a); g = l = 0.0
    for i in range(1, len(a)):
        d = a[i] - a[i - 1]
        if i <= n:
            g += max(d, 0); l += max(-d, 0)
            if i == n: g /= n; l /= n; o[i] = 100 - 100 / (1 + (g / l if l else 1e9))
        else:
            g = (g * (n - 1) + max(d, 0)) / n; l = (l * (n - 1) + max(-d, 0)) / n; o[i] = 100 - 100 / (1 + (g / l if l else 1e9))
    return o


def smaJ(a, n):
    s = pd.Series(a, dtype=float).rolling(n).mean().values; return [None if np.isnan(x) else float(x) for x in s]


def atrJ(h, l, c, n):
    o = [None] * len(c); a = None
    for i in range(len(c)):
        tr = max(h[i] - l[i], abs(h[i] - c[i - 1]), abs(l[i] - c[i - 1])) if i else h[i] - l[i]
        a = tr if i == 0 else (a * (n - 1) + tr) / n
        if i >= n - 1: o[i] = a
    return o


def pivJ(a, n, hi):
    out = [None] * len(a)
    for i in range(len(a)):
        c = i - n
        if c < n or a[i] is None or a[c] is None: continue
        ok = True
        for k in range(c - n, c + n + 1):
            if k == c: continue
            if a[k] is None or (a[k] > a[c] if hi else a[k] < a[c]): ok = False; break
        if ok: out[i] = (c, a[c])
    return out


def divJ(src, lo_p, hi_p):
    lo, hi = pivJ(src, 5, False), pivJ(src, 5, True); bull, bear = set(), set(); pL = pH = None
    for i in range(len(src)):
        if lo[i]:
            c, v = lo[i]; pr = lo_p[c]
            if pL and 5 <= c - pL[0] <= 60 and pr < pL[2] and v > pL[1]: bull.add(i)
            pL = (c, v, pr)
        if hi[i]:
            c, v = hi[i]; pr = hi_p[c]
            if pH and 5 <= c - pH[0] <= 60 and pr > pH[2] and v < pH[1]: bear.add(i)
            pH = (c, v, pr)
    return bull, bear


def prep(df):
    d = L.prep(df); o, h, l, c, v = (df[k].values.astype(float) for k in "ohlcv"); n = len(c); d["v"] = v
    cl = list(c); d["ema9"], d["ema21"] = np.array(emaJ(cl, 9), dtype=float), np.array(emaJ(cl, 21), dtype=float)
    rsi = rsiJ(cl, 14); d["rsi"] = np.array([np.nan if x is None else x for x in rsi])
    osc = emaJ(rsi, 5); slope = [None] + [osc[i] - osc[i - 1] if osc[i] is not None and osc[i - 1] is not None else None for i in range(1, n)]
    bf = [(c[i] - l[i]) / (h[i] - l[i]) if h[i] > l[i] else .5 for i in range(n)]
    bs, es = emaJ([v[i] * bf[i] for i in range(n)], 14), emaJ([v[i] * (1 - bf[i]) for i in range(n)], 14)
    vp = [bs[i] / (bs[i] + es[i]) * 100 if bs[i] is not None and es[i] is not None and bs[i] + es[i] > 0 else 50 for i in range(n)]
    dB, dS = divJ(osc, list(l), list(h)); vB, vS = divJ(vp, list(l), list(h)); oh3, ol3 = pivJ(osc, 3, True), pivJ(osc, 3, False)
    ev = {k: set() for k in ("exB", "exS", "wB", "wS", "rB", "rS")}
    for i in range(1, n):
        oo, s, sp = osc[i], slope[i], slope[i - 1]
        if oo is None or s is None: continue
        if 15 < oo < 30 and s < 0: ev["exB"].add(i)
        if 70 < oo < 85 and s > 0: ev["exS"].add(i)
        if s > 0 and sp is not None and s < sp and 70 < oo < 85 and (i in dS or oh3[i]): ev["wS"].add(i)
        if s < 0 and sp is not None and s > sp and 15 < oo < 30 and (i in dB or ol3[i]): ev["wB"].add(i)
        if oo < 40 and s > 0 and sp is not None and sp <= 0: ev["rB"].add(i)
        if oo > 60 and s < 0 and sp is not None and sp >= 0: ev["rS"].add(i)
    ev.update({"dB": dB, "dS": dS, "vB": vB, "vS": vS}); d["conf"] = ev
    # Fomo Finder score
    av20 = smaJ(list(v), 20); fs = np.full(n, np.nan)
    for i in range(20, n):
        if rsi[i] is None or av20[i] is None: continue
        pc = (c[i] - c[i - 5]) / c[i - 5] * 100
        sc = int(rsi[i] > 70) + int(pc > 5) + int(v[i] > av20[i] * 1.5) - int(rsi[i] < 30) - int(pc < -5) - int(v[i] < av20[i] / 1.5); fs[i] = max(-3, min(3, sc))
    d["fomo"] = fs
    # Smart Money Oscillator events
    smb, sms = set(), set()
    for i in range(n):
        if av20[i] is None: continue
        sp_ = v[i] > 1.5 * av20[i]; w = c[max(0, i - 4):i + 1]
        if sp_ and c[i] < o[i] and c[i] == w.min(): smb.add(i)
        if sp_ and c[i] > o[i] and c[i] == w.max(): sms.add(i)
    d["smb"], d["sms"] = smb, sms
    # PVSRA 200% vector candles
    hl = v * (h - l); vb, vs_ = set(), set()
    for i in range(10, n):
        if v[i] >= v[i - 10:i].mean() * 2 or hl[i] >= hl[i - 10:i].max():
            (vb if c[i] > o[i] else vs_).add(i)
    d["vb"], d["vs"] = vb, vs_
    # Supply / demand zones + BOS (N = 10, ATR 50, width 2.5)
    N, KEEP, WID = 10, 20, 2.5; a50 = atrJ(h, l, c, 50); Z = []; bu, bd = set(), set()
    for i in range(2 * N, n):
        cI = i - N; ph = pl = True
        for k in range(i - 2 * N, i + 1):
            if k == cI: continue
            if h[k] > h[cI] or (k < cI and h[k] == h[cI]): ph = False
            if l[k] < l[cI] or (k < cI and l[k] == l[cI]): pl = False
        a = a50[i] if a50[i] is not None else h[i] - l[i]; buf = a * WID / 10
        def add(tp, top, bot):
            poi = (top + bot) / 2
            if any(abs((z[2] + z[3]) / 2 - poi) <= a * 2 for z in Z): return
            Z.insert(0, (tp, cI, top, bot))
            if len(Z) > KEEP: Z.pop()
        if ph: add("s", h[cI], h[cI] - buf)
        elif pl: add("d", l[cI] + buf, l[cI])
        for k in range(len(Z) - 1, -1, -1):
            z = Z[k]
            if z[0] == "s" and c[i] >= z[2]: bu.add(i); Z.pop(k)
            elif z[0] == "d" and c[i] <= z[3]: bd.add(i); Z.pop(k)
    d["bosU"], d["bosD"] = bu, bd
    # SMA stack in order
    S = [np.array(smaJ(list(c), p), dtype=float) for p in (13, 21, 50, 100, 200, 300)]
    up = np.ones(n, bool); dn = np.ones(n, bool)
    for a_, b_ in zip(S, S[1:]): up &= a_ > b_; dn &= a_ < b_
    d["stk_up"], d["stk_dn"] = up, dn
    return d


# ----------------------------------------------------------------------------------------------- signals
def events(d, strat, p):
    """(i, side) pairs decided on candle i's close"""
    n = d["n"]; c = d["c"]; E = []
    if strat == "ttmema":
        f, s = d["ema9"], d["ema21"]
        for i in range(1, n):
            if np.isnan(f[i - 1]) or np.isnan(s[i - 1]): continue
            if f[i - 1] <= s[i - 1] and f[i] > s[i]: E.append((i, "b"))
            elif f[i - 1] >= s[i - 1] and f[i] < s[i]: E.append((i, "s"))
    elif strat.startswith("conf_"):
        kb, ks = {"conf_rev": ("rB", "rS"), "conf_div": ("dB", "dS"), "conf_vdv": ("vB", "vS"), "conf_exh": ("exB", "exS"), "conf_wrn": ("wB", "wS")}[strat]
        E = [(i, "b") for i in d["conf"][kb]] + [(i, "s") for i in d["conf"][ks]]
    elif strat == "fomo":
        fs = d["fomo"]
        for i in range(1, n):
            if np.isnan(fs[i]) or np.isnan(fs[i - 1]): continue
            if fs[i] == -3 and fs[i - 1] > -3: E.append((i, "b" if p["mode"] == "fade" else "s"))
            elif fs[i] == 3 and fs[i - 1] < 3: E.append((i, "s" if p["mode"] == "fade" else "b"))
    elif strat == "smo":
        E = [(i, "b") for i in d["smb"]] + [(i, "s") for i in d["sms"]]
    elif strat == "sdbos":
        E = [(i, "b") for i in d["bosU"]] + [(i, "s") for i in d["bosD"]]
    elif strat == "pvsra":
        f_ = p["mode"] == "follow"
        E = [(i, "b" if f_ else "s") for i in d["vb"]] + [(i, "s" if f_ else "b") for i in d["vs"]]
    elif strat == "smastack":
        u, w = d["stk_up"], d["stk_dn"]
        for i in range(301, n):
            if u[i] and not u[i - 1]: E.append((i, "b"))
            elif w[i] and not w[i - 1]: E.append((i, "s"))
    elif strat == "bbfade":
        E = [(s[0], s[1]) for s in L.sig_bbfade(d, {"slm": 1, "tp": (1, 1, 1)})]
    return sorted(E)


STRATS = ["ttmema", "conf_rev", "conf_div", "conf_vdv", "conf_exh", "conf_wrn", "fomo", "smo", "sdbos", "pvsra", "smastack", "bbfade"]
NAMES = {"ttmema": "TTM EMA cloud cross", "conf_rev": "Confluence: momentum reversal", "conf_div": "Confluence: RSI divergence", "conf_vdv": "Confluence: volume divergence",
         "conf_exh": "Confluence: exhaustion", "conf_wrn": "Confluence: exhaustion warning", "fomo": "Fomo Finder +3 / -3", "smo": "Smart Money Oscillator", "sdbos": "Supply / demand BOS",
         "pvsra": "PVSRA 200% vector candle", "smastack": "SMA stack lines up", "bbfade": "Mid-Low TF Calls (baseline)"}


def grid(strat):
    g = [{"slm": s, "tpset": k, "tp": v, "trend": t} for s in (1.5, 2.5) for k, v in TPSETS.items() for t in (0, 1)]
    if strat in ("fomo", "pvsra"): g = [dict(x, mode=m) for x in g for m in ("fade", "follow")]
    return g


def signals(d, strat, p, ev):
    atr, e200, c = d["atr"], d["e200"], d["c"]; out = []
    for i, side in ev:
        if i >= d["n"] - 1 or np.isnan(atr[i]): continue
        if p["trend"] and (np.isnan(e200[i]) or i < 200 or (side == "b" and c[i] < e200[i]) or (side == "s" and c[i] > e200[i])): continue
        out.append((i, side, p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
    return out


# ----------------------------------------------------------------------------------------------- run
def judge(data, cost):
    L.COST = 2 * sum(cost); rows = []
    for tf in TFS:
        D = data[tf]
        if not D: continue
        for strat in STRATS:
            evc = {}; cache = []
            for p in grid(strat):
                per = {}
                for k, d in D.items():
                    key = (k, p.get("mode"))
                    if key not in evc: evc[key] = events(d, strat, p)
                    cut = int(d["n"] * 0.6); T = L.simulate(d, signals(d, strat, p, evc[key]), MAXB[tf])
                    per[k] = ([x for x in T if x["i"] < cut], [x for x in T if x["i"] >= cut])
                cache.append((p, per))
            best = max(cache, key=lambda z: (L.pooled([v[0] for v in z[1].values()]).get("avgR", -9) if L.pooled([v[0] for v in z[1].values()]).get("n", 0) >= 100 else -9))
            p, per = best
            ins = L.pooled([v[0] for v in per.values()]); oos = L.pooled([v[1] for v in per.values()])
            coin = {k: L.stats(v[1]) for k, v in per.items()}; judged = [k for k, s in coin.items() if s.get("n", 0) >= 5]
            pos = sum(1 for k in judged if coin[k]["sumR"] > 0) / len(judged) if judged else 0.0
            bal, dd = L.account([x for v in per.values() for x in v[1]])
            t20 = [x for k, v in per.items() if k in TOP20 for x in v[1]]; s20 = L.stats(t20); b20, d20 = L.account(t20)
            j20 = [k for k in judged if k in TOP20]; pos20 = sum(1 for k in j20 if coin[k]["sumR"] > 0) / len(j20) if j20 else 0.0
            lo = L.stats([x for v in per.values() for x in v[1] if x["side"] == "b"]); sh = L.stats([x for v in per.values() for x in v[1] if x["side"] == "s"])
            r = {"strategy": strat, "tf": tf, "params": {k: v for k, v in p.items() if k != "tp"}, "in": ins, "out": oos, "pos_share": pos, "verdict": L.verdict(oos, pos),
                 "ret": (bal / L.START - 1) * 100, "dd": dd * 100, "top20": s20, "top20_pos": pos20, "top20_verdict": L.verdict(s20, pos20), "top20_ret": (b20 / L.START - 1) * 100, "top20_dd": d20 * 100,
                 "longs": lo, "shorts": sh, "coins": len(per), "coin_out": coin}
            rows.append(r); print(tf, strat, r["params"], "IS", round(ins.get("avgR", 0), 3), "OOS", round(oos.get("avgR", 0) or 0, 3), r["verdict"], flush=True)
    return rows


def main(fetcher=None):
    data = {tf: {} for tf in TFS}; srcs = {}
    for k, y in ASSETS.items():
        try:
            dfs, srcs[k] = (fetcher or load)(k, y)
        except Exception as e:
            print("skip", k, e); continue
        for tf, df in dfs.items():
            try: data[tf][k] = prep(df)
            except Exception as e: print("prep fail", k, tf, e)
        print(k, {tf: (data[tf][k]["n"] if k in data[tf] else 0) for tf in TFS}, srcs[k], flush=True)
    res = {name: judge(data, cost) for name, cost in COSTS.items()}
    days = {tf: (max(int((d["t"][-1] - d["t"][0]).days) for d in data[tf].values()) if data[tf] else 0) for tf in TFS}
    json.dump({"generated": str(pd.Timestamp.utcnow())[:16], "costs": COSTS, "risk": L.RISK, "lev": L.LEV, "days": days, "sources": srcs, "top20": TOP20,
               "results": {k: [{kk: vv for kk, vv in r.items()} for r in v] for k, v in res.items()}}, open("backtest_ttmind.json", "w"), default=float)
    write_md(res, data, days, srcs)


def write_md(res, data, days, srcs):
    f = lambda v, dd=2: "-" if v is None else f"{v:.{dd}f}"
    order = {"Holds up": 0, "Marginal": 1, "Does not hold up": 2, "Too few trades to judge": 3}
    yahoo15 = [k for k, s in srcs.items() if s.get("15m", "").startswith("yahoo")]
    md = ["# TTM indicators on 15m, 1h and 2h: top 50 coins", "",
          f"Coins: {len(data['1h'])} on 1h / 2h ({days['1h']} days), {len(data['15m'])} on 15m ({days['15m']} days)." + (f" 15m for {', '.join(yahoo15)} only has 60 days (Yahoo)." if yahoo15 else ""), "",
          "Each indicator's buy / sell signal becomes a trade: entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1. "
          "Stop size, targets, an optional EMA 200 trend filter and fade / follow were chosen on the **first 60%** of the data, pooled over all coins. "
          "Everything below is the **last 40%**, never used to choose. 'Holds up' = average R above 0.03, profit factor at least 1.15 and most coins profitable. "
          f"Account: ${L.START:.0f}, {L.RISK * 100:.0f}% risk per trade, {L.LEV:.0f}x max, one shared balance. Past results, not a promise.", ""]
    for cname, rows in res.items():
        fee, slip = COSTS[cname]
        md += [f"## {'Taker costs' if cname == 'taker' else 'Maker-style costs'}: {fee * 100:.2f}% fee + {slip * 100:.2f}% slippage per side", "",
               "| Indicator | TF | Verdict (top 50) | Trades | Win % | Avg R | PF | Coins profitable | Account | Max DD | Top 20: verdict | Top 20: Avg R | Top 20: account | Longs Avg R | Shorts Avg R | Settings |",
               "|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|"]
        for r in sorted(rows, key=lambda r: (order[r["verdict"]], -(r["out"].get("avgR") or -9))):
            o, t = r["out"], r["top20"]; pr = r["params"]
            st = f"stop {pr['slm']} ATR, targets {pr['tpset']}" + (", trend filter" if pr["trend"] else "") + (f", {pr['mode']}" if "mode" in pr else "")
            md.append(f"| {NAMES[r['strategy']]} | {r['tf']} | **{r['verdict']}** | {o.get('n', 0)} | {f(o.get('win'), 0)} | {f(o.get('avgR'))} | {f(o.get('pf'))} | {r['pos_share'] * 100:.0f}% | {r['ret']:+.0f}% | {r['dd']:.0f}% | "
                      f"{r['top20_verdict']} | {f(t.get('avgR'))} | {r['top20_ret']:+.0f}% | {f(r['longs'].get('avgR'))} | {f(r['shorts'].get('avgR'))} | {st} |")
        md.append("")
        best = [r for r in sorted(rows, key=lambda r: -(r["out"].get("avgR") or -9)) if r["out"].get("n", 0) >= 150][:3]
        for r in best:
            md += [f"### {NAMES[r['strategy']]} on {r['tf']} ({cname}): coin by coin, last 40%", "", "| Coin | Top 20? | Trades | Win % | Avg R | PF |", "|---|---|---|---|---|---|"]
            for k, s in sorted(r["coin_out"].items(), key=lambda kv: -(kv[1].get("avgR") or -9)):
                if s.get("n", 0): md.append(f"| {k} | {'yes' if k in TOP20 else ''} | {s['n']} | {f(s['win'], 0)} | {f(s['avgR'])} | {f(s['pf'])} |")
            md.append("")
    md += ["Top 20 coins used: " + ", ".join(TOP20), ""]
    open("backtest_ttmind.md", "w").write("\n".join(md) + "\n")


if __name__ == "__main__":
    main()
