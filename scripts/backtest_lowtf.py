#!/usr/bin/env python3
"""TTM lower-timeframe calls: backtest of several strategies on 15m / 30m / 1h / 2h -> backtest_lowtf.json + backtest_lowtf.md

Strategies (all: market entry at the NEXT candle open, 3 targets closing 40/30/30 %, stop moves to entry after TP1, stop is checked first inside a candle):
  bbfade    Bollinger (20, 2) re-entry fade, same idea as the 4h Mid-Low TF Calls
  trendpull Join the trend (EMA50 vs EMA200) when price pulls back through EMA20 and closes back with the trend
  breakout  Donchian break in the direction of the EMA200 trend, with ADX showing a real move
  rangefade Detect a sideways range (low ADX, narrow Donchian box) and fade the edges: stop just outside, targets at mid / 75% / opposite edge

Honest testing: for every (strategy, timeframe) the settings are chosen on the FIRST 60% of the time only (pooled over all coins, never per coin),
then judged on the LAST 40% which was never used. A strategy only 'holds up' if it is profitable out of sample across most coins.
Costs: 0.06% fee + 0.03% slippage per side on the whole position (lower timeframes are very sensitive to costs).
Data: Yahoo Finance. 1h = about 730 days (2h is built from 1h). 15m and 30m = only about 60 days, so their evidence is much thinner. Past results, not a promise."""
import json, os, time, itertools, urllib.request, sys
import numpy as np, pandas as pd

ASSETS = {"BTC": "BTC-USD", "ETH": "ETH-USD", "SOL": "SOL-USD", "XRP": "XRP-USD", "AVAX": "AVAX-USD", "JUP": "JUP29210-USD", "LDO": "LDO-USD", "LINK": "LINK-USD",
          "DOGE": "DOGE-USD", "ADA": "ADA-USD", "FET": "FET-USD", "ICP": "ICP-USD", "XLM": "XLM-USD", "NEAR": "NEAR-USD", "INJ": "INJ-USD", "SUI": "SUI20947-USD",
          "APT": "APT21794-USD", "SEI": "SEI23149-USD", "AAVE": "AAVE-USD", "UNI": "UNI7083-USD", "DOT": "DOT-USD", "ARB": "ARB11841-USD", "OP": "OP-USD", "TIA": "TIA22861-USD"}
if os.environ.get("BT_TOP50"):   # BT_TOP50=1: test the 50 largest coins in top_coins.json instead of the fixed list (coins Yahoo has no data for are skipped)
    SKIP = {"USDT", "USDC", "USDE", "DAI", "FDUSD", "USD1", "PYUSD", "USDS", "FIGR_HELOC", "LEO", "WBT", "BTW", "CC", "GRAM", "EURSAFO", "OKB", "U", "OUSD", "RAIN", "PIEVERSE", "M", "JST", "HTX", "USDGO", "VVV", "SKY", "BGB", "MORPHO", "PEARL", "NIGHT", "USTB", "SOFID", "GHO", "GT", "KCS", "JAAA", "WBTC", "STETH", "WSTETH", "WEETH", "BSC-USD", "XAUT", "PAXG", "EUTBL", "币安人生", "PI", "LIT", "BDX"}
    _tc = json.load(open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "top_coins.json")))["coins"]
    ASSETS = {c["s"]: c["s"] + "-USD" for c in _tc[:100] if c["s"] not in SKIP and "USD" not in c["s"]}
    ASSETS = dict(list(ASSETS.items())[:50])
FEE, SLIP = float(os.environ.get("BT_FEE", 0.0006)), float(os.environ.get("BT_SLIP", 0.0003))   # BT_FEE / BT_SLIP / BT_TAG let the workflow rerun with cheaper maker-style costs
TAG = os.environ.get("BT_TAG", "")
COST = 2 * (FEE + SLIP)          # both sides, on the whole position
TPP = [0.4, 0.3, 0.3]
START, RISK, LEV = 1000.0, 0.04, 5.0
MAXB = {"15m": 96, "30m": 72, "1h": 60, "2h": 48}      # a trade is closed at market after this many candles (~24h, 36h, 60h, 96h)
UA = {"User-Agent": "Mozilla/5.0"}
TFS = ["15m", "30m", "1h", "2h"]
STRATS = ["bbfade", "trendpull", "breakout", "rangefade"]
TPSETS = {"A": (1.0, 1.5, 2.5), "B": (0.75, 1.25, 2.0), "C": (1.5, 2.5, 4.0)}


# ----------------------------------------------------------------------------------------------- data
def fetch(sym, interval, rng):
    for host in ("query1", "query2"):
        try:
            u = f"https://{host}.finance.yahoo.com/v8/finance/chart/{sym}?interval={interval}&range={rng}"
            j = json.loads(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read())
            r = j["chart"]["result"][0]; q = r["indicators"]["quote"][0]
            df = pd.DataFrame({"o": q["open"], "h": q["high"], "l": q["low"], "c": q["close"], "v": q["volume"]}, index=pd.to_datetime(r["timestamp"], unit="s", utc=True))
            return df.dropna(subset=["o", "h", "l", "c"])
        except Exception as e:
            print("fetch fail", sym, interval, host, e); time.sleep(2)
    return None


def to2h(df):
    return df.resample("2h").agg({"o": "first", "h": "max", "l": "min", "c": "last", "v": "sum"}).dropna(subset=["o"])


# ----------------------------------------------------------------------------------------------- indicators
def wilder(x, n):
    return np.array(pd.Series(x).ewm(alpha=1.0 / n, adjust=False).mean().values, dtype=float)


def prep(df):
    o, h, l, c = (df[k].values.astype(float) for k in "ohlc"); n = len(c)
    pc = np.r_[c[0], c[:-1]]; tr = np.maximum(h - l, np.maximum(np.abs(h - pc), np.abs(l - pc)))
    atr = wilder(tr, 14); atr[:13] = np.nan
    s = pd.Series(c); mid = s.rolling(20).mean().values; sd = s.rolling(20).std(ddof=0).values
    ema = lambda p: s.ewm(span=p, adjust=False).mean().values
    up_m = h - np.r_[h[0], h[:-1]]; dn_m = np.r_[l[0], l[:-1]] - l
    pdm = np.where((up_m > dn_m) & (up_m > 0), up_m, 0.0); mdm = np.where((dn_m > up_m) & (dn_m > 0), dn_m, 0.0)
    a14 = wilder(tr, 14); pdi = 100 * wilder(pdm, 14) / np.where(a14 == 0, np.nan, a14); mdi = 100 * wilder(mdm, 14) / np.where(a14 == 0, np.nan, a14)
    dx = 100 * np.abs(pdi - mdi) / np.where((pdi + mdi) == 0, np.nan, pdi + mdi); adx = wilder(np.nan_to_num(dx), 14); adx[:28] = np.nan
    hs, ls = pd.Series(h), pd.Series(l)
    d = {"o": o, "h": h, "l": l, "c": c, "n": n, "t": df.index, "atr": atr, "bb_up": mid + 2 * sd, "bb_lo": mid - 2 * sd, "bb_mid": mid,
         "e20": ema(20), "e50": ema(50), "e200": ema(200), "adx": adx}
    for N in (20, 30, 40):
        d[f"hh{N}"] = hs.rolling(N).max().shift(1).values; d[f"ll{N}"] = ls.rolling(N).min().shift(1).values   # prior N candles, excluding the signal candle
        d[f"rh{N}"] = hs.rolling(N).max().values; d[f"rl{N}"] = ls.rolling(N).min().values                     # including the signal candle (range box)
    return d


# ----------------------------------------------------------------------------------------------- signals
# every signal = (i, side, sl, [tp1, tp2, tp3]) decided on candle i's close; entry is the open of candle i+1, so sl/tp are given as offsets and fixed at entry
def sig_bbfade(d, p):
    c, up, lo, atr = d["c"], d["bb_up"], d["bb_lo"], d["atr"]; out = []
    for i in range(21, d["n"] - 1):
        if np.isnan(up[i - 1]) or np.isnan(atr[i]): continue
        if c[i - 1] > up[i - 1] and c[i] <= up[i]: out.append((i, "s", p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
        elif c[i - 1] < lo[i - 1] and c[i] >= lo[i]: out.append((i, "b", p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
    return out


def sig_trendpull(d, p):
    """trend = EMA50 vs EMA200 with ADX showing a trend. Pullback = the previous candle closed through EMA20 but stayed on the right side of EMA50; the signal candle closes back with the trend."""
    c, e20, e50, e200, atr, adx = d["c"], d["e20"], d["e50"], d["e200"], d["atr"], d["adx"]; out = []
    for i in range(210, d["n"] - 1):
        if np.isnan(atr[i]) or np.isnan(adx[i]) or adx[i] < p["adx"]: continue
        if e50[i] > e200[i] and c[i] > e20[i] and c[i - 1] <= e20[i - 1] and c[i - 1] > e50[i - 1]:
            out.append((i, "b", p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
        elif e50[i] < e200[i] and c[i] < e20[i] and c[i - 1] >= e20[i - 1] and c[i - 1] < e50[i - 1]:
            out.append((i, "s", p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
    return out


def sig_breakout(d, p):
    c, hh, ll, e200, atr, adx = d["c"], d[f"hh{p['n']}"], d[f"ll{p['n']}"], d["e200"], d["atr"], d["adx"]; out = []
    for i in range(210, d["n"] - 1):
        if np.isnan(hh[i]) or np.isnan(atr[i]) or np.isnan(adx[i]) or adx[i] < p["adx"]: continue
        if c[i] > hh[i] and c[i - 1] <= hh[i - 1] and c[i] > e200[i]: out.append((i, "b", p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
        elif c[i] < ll[i] and c[i - 1] >= ll[i - 1] and c[i] < e200[i]: out.append((i, "s", p["slm"] * atr[i], [m * atr[i] for m in p["tp"]]))
    return out


def sig_rangefade(d, p):
    """range = low ADX and the box of the last N candles is no taller than `rw` ATR. Fade a touch of the outer 12% of the box that closes back inside.
    Stop 1 ATR outside the box. Targets: mid, 75% of the way across, the opposite edge (minus 5% so it can fill). Needs reward >= 1.2x risk to the mid. Levels are absolute prices."""
    c, l, h, atr, adx = d["c"], d["l"], d["h"], d["atr"], d["adx"]; N = p["n"]; rh, rl = d[f"rh{N}"], d[f"rl{N}"]; out = []
    for i in range(max(N + 30, 60), d["n"] - 1):
        if np.isnan(atr[i]) or np.isnan(adx[i]) or np.isnan(rh[i - 1]): continue
        top, bot = rh[i - 1], rl[i - 1]; w = top - bot
        if adx[i] > p["adx"] or w <= 0 or w > p["rw"] * atr[i] or w < 2.5 * atr[i]: continue
        z = 0.12 * w; mid = bot + 0.5 * w; e = c[i]
        if l[i] <= bot + z and c[i] > bot and c[i] >= c[i - 1]:
            sl = bot - atr[i]
            if e - sl <= 0 or (mid - e) < 1.2 * (e - sl): continue
            out.append((i, "b", sl, [mid, bot + 0.75 * w, top - 0.05 * w], True))
        elif h[i] >= top - z and c[i] < top and c[i] <= c[i - 1]:
            sl = top + atr[i]
            if sl - e <= 0 or (e - mid) < 1.2 * (sl - e): continue
            out.append((i, "s", sl, [mid, bot + 0.25 * w, bot + 0.05 * w], True))
    return out


SIGS = {"bbfade": sig_bbfade, "trendpull": sig_trendpull, "breakout": sig_breakout, "rangefade": sig_rangefade}


def grid(strat):
    tp = list(TPSETS.items())
    if strat == "bbfade": return [{"slm": s, "tpset": k, "tp": v} for s in (2.0, 3.0) for k, v in tp]
    if strat == "trendpull": return [{"slm": s, "tpset": k, "tp": v, "adx": a} for s in (1.5, 2.5) for k, v in tp for a in (18, 25)]
    if strat == "breakout": return [{"slm": s, "tpset": k, "tp": v, "adx": a, "n": n} for s in (1.5, 2.5) for k, v in tp for a in (22, 28) for n in (20, 40)]
    return [{"n": n, "rw": r, "adx": a, "tpset": "box"} for n in (30, 40) for r in (6.0, 9.0) for a in (20, 25)]


# ----------------------------------------------------------------------------------------------- simulation
def simulate(d, sig, maxb):
    """Offset signals are measured from the ENTRY price (next open), so levels follow the real fill; absolute signals keep their prices. One trade per coin at a time."""
    o, h, l, c, n, T = d["o"], d["h"], d["l"], d["c"], d["n"], d["t"]; out = []; busy = -1
    for sg in sig:
        i, side = sg[0], sg[1]; j = i + 1
        if j <= busy or j >= n: continue
        sd = 1 if side == "b" else -1; e = o[j]
        if len(sg) == 5: sl = sg[2]; tps = list(sg[3])          # absolute prices (range strategy)
        else: sl = e - sd * sg[2]; tps = [e + sd * x for x in sg[3]]
        sl_off = abs(e - sl)
        if side == "b" and not (sl < e < tps[0] < tps[1] < tps[2]): continue
        if side == "s" and not (sl > e > tps[0] > tps[1] > tps[2]): continue
        w = 0.0; part = 0.0; hits = 0; cur = sl; end = None
        for k in range(j, min(n, j + maxb)):
            if (l[k] <= cur) if sd == 1 else (h[k] >= cur):
                part += (1 - w) * sd * (cur - e) / e; end = k; break
            while hits < 3 and ((h[k] >= tps[hits]) if sd == 1 else (l[k] <= tps[hits])):
                part += TPP[hits] * sd * (tps[hits] - e) / e; w += TPP[hits]; hits += 1
                if hits == 1: cur = e
            if hits == 3: end = k; break
        if end is None:
            end = min(n, j + maxb) - 1; part += (1 - w) * sd * (c[end] - e) / e
        busy = end; sl_d = sl_off / e; ret = part - COST
        out.append({"i": j, "t0": T[j], "t1": T[end], "side": side, "ret": ret, "R": ret / sl_d, "slD": sl_d, "tp1": hits >= 1, "alltp": hits == 3})
    return out


def account(Tr, risk=RISK, lev=LEV):
    pending = []; bal = START; peak = START; dd = 0.0
    for t in sorted(Tr, key=lambda x: x["t0"]):
        for p in sorted([p for p in pending if p[0] <= t["t0"]], key=lambda z: z[0]):
            bal += p[1]; peak = max(peak, bal); dd = max(dd, (peak - bal) / peak)
        pending = [p for p in pending if p[0] > t["t0"]]
        pending.append((t["t1"], min(bal * risk / t["slD"], bal * lev) * t["ret"]))
    for p in sorted(pending, key=lambda z: z[0]):
        bal += p[1]; peak = max(peak, bal); dd = max(dd, (peak - bal) / peak)
    return bal, dd


def stats(Tr):
    if not Tr: return {"n": 0}
    R = np.array([x["R"] for x in Tr]); r = np.array([x["ret"] for x in Tr]); pos, neg = R[R > 0].sum(), -R[R < 0].sum()
    return {"n": len(Tr), "win": float((r > 0).mean() * 100), "avgR": float(R.mean()), "sumR": float(R.sum()), "pf": float(pos / neg) if neg > 0 else None,
            "tp1": float(np.mean([x["tp1"] for x in Tr]) * 100), "alltp": float(np.mean([x["alltp"] for x in Tr]) * 100)}


def pooled(lists):
    return stats([x for L in lists for x in L])


# ----------------------------------------------------------------------------------------------- main
def verdict(oos, pos_share):
    if oos.get("n", 0) < 150: return "Too few trades to judge"
    pf = oos.get("pf") or 0
    if oos["avgR"] > 0.03 and pf >= 1.15 and pos_share >= 0.6: return "Holds up"
    if oos["avgR"] > 0 and pf > 1.05 and pos_share >= 0.5: return "Marginal"
    return "Does not hold up"


def main(assets=None, fetcher=None):
    assets = assets or ASSETS; fetcher = fetcher or fetch
    data = {tf: {} for tf in TFS}
    for k, y in assets.items():
        h1 = fetcher(y, "1h", "730d"); time.sleep(.4)
        m15 = fetcher(y, "15m", "60d"); time.sleep(.4)
        m30 = fetcher(y, "30m", "60d"); time.sleep(.4)
        for tf, df in (("15m", m15), ("30m", m30), ("1h", h1), ("2h", to2h(h1) if h1 is not None else None)):
            if df is not None and len(df) >= 500: data[tf][k] = prep(df)
        print(k, {tf: (len(data[tf][k]["c"]) if k in data[tf] else 0) for tf in TFS}, flush=True)
    res = {}; rows = []
    for tf in TFS:
        for strat in STRATS:
            cache = {}
            for gi, p in enumerate(grid(strat)):
                per = {}
                for k, d in data[tf].items():
                    cut = int(d["n"] * 0.6); T = simulate(d, SIGS[strat](d, p), MAXB[tf])
                    per[k] = ([x for x in T if x["i"] < cut], [x for x in T if x["i"] >= cut], T)
                cache[gi] = (p, per)
            if not cache: continue
            # settings chosen on the in-sample part only, pooled over all coins
            best = None
            for gi, (p, per) in cache.items():
                s = pooled([v[0] for v in per.values()])
                if s.get("n", 0) >= 60 and (best is None or s["avgR"] > best[0]): best = (s["avgR"], gi)
            if best is None: best = (0, 0)
            p, per = cache[best[1]]
            ins = pooled([v[0] for v in per.values()]); oos = pooled([v[1] for v in per.values()])
            coin_oos = {k: stats(v[1]) for k, v in per.items()}; coin_all = {k: stats(v[2]) for k, v in per.items()}
            judged = [k for k, s in coin_oos.items() if s.get("n", 0) >= 5]
            pos_share = (sum(1 for k in judged if coin_oos[k]["sumR"] > 0) / len(judged)) if judged else 0.0
            bal, dd = account([x for v in per.values() for x in v[1]])
            days = {k: int((d["t"][-1] - d["t"][0]).days) for k, d in data[tf].items()}
            res[f"{strat}|{tf}"] = {"strategy": strat, "tf": tf, "params": {k: v for k, v in p.items() if k != "tp"}, "tp": list(p.get("tp", [])), "in": ins, "out": oos, "pos_share": pos_share,
                                    "verdict": verdict(oos, pos_share), "oos_portfolio_ret": (bal / START - 1) * 100, "oos_portfolio_dd": dd * 100, "coins": len(per), "days": max(days.values()) if days else 0,
                                    "coin_out": coin_oos, "coin_all": coin_all}
            rows.append(res[f"{strat}|{tf}"]); print(strat, tf, p.get("tpset"), "IS", ins.get("avgR"), "OOS", oos, res[f"{strat}|{tf}"]["verdict"], flush=True)
    json.dump({"fee": FEE, "slip": SLIP, "risk": RISK, "lev": LEV, "results": res, "generated": str(pd.Timestamp.utcnow())[:16]}, open(f"backtest_lowtf{TAG}.json", "w"), default=float)
    write_md(rows)


def write_md(rows):
    f = lambda v, dd=2: "-" if v is None else f"{v:.{dd}f}"
    md = ["# TTM lower-timeframe calls: backtest" + (" (" + TAG.strip("_") + " costs)" if TAG else ""), "",
          f"Four strategies on 15m, 30m, 1h and 2h, many coins. Each trade: market entry at the next candle open, 3 targets closing 40/30/30%, stop to entry after TP1, stop checked first inside a candle. "
          f"Costs {FEE * 100:.2f}% fee + {SLIP * 100:.2f}% slippage per side. Account test: ${START:.0f} start, {RISK * 100:.0f}% risk per trade, {LEV:.0f}x max leverage, shared balance across coins.", "",
          "**How to read this.** For each strategy and timeframe the settings were chosen on the first 60% of the data only, pooled over all coins. The table shows the last 40%, which was never used to choose anything. "
          "'Holds up' needs a positive average R and profit factor of at least 1.15 out of sample, with most coins profitable. 15m and 30m only have about 60 days of data, so treat them as hints, not proof. Past results, not a promise.", "",
          "| Strategy | Timeframe | Verdict | Trades (out) | Win % | Avg R | Profit factor | Coins profitable | Account return (out) | Max DD | Avg R in-sample |", "|---|---|---|---|---|---|---|---|---|---|---|"]
    order = {"Holds up": 0, "Marginal": 1, "Does not hold up": 2, "Too few trades to judge": 3}
    for r in sorted(rows, key=lambda r: (order[r["verdict"]], -(r["out"].get("avgR") or -9))):
        o, i = r["out"], r["in"]
        md.append(f"| {r['strategy']} | {r['tf']} | **{r['verdict']}** | {o.get('n', 0)} | {f(o.get('win'), 0)} | {f(o.get('avgR'))} | {f(o.get('pf'))} | {r['pos_share'] * 100:.0f}% | {r['oos_portfolio_ret']:+.0f}% | {r['oos_portfolio_dd']:.0f}% | {f(i.get('avgR'))} |")
    md += ["", "## Settings chosen (first 60% of the data)", "", "| Strategy | Timeframe | Settings | Targets (ATR or box) |", "|---|---|---|---|"]
    for r in rows:
        md.append(f"| {r['strategy']} | {r['tf']} | {', '.join(f'{k}={v}' for k, v in r['params'].items())} | {', '.join(f'{x:g}' for x in r['tp']) or 'range mid / 75% / edge'} |")
    for r in sorted(rows, key=lambda r: (order[r["verdict"]], -(r["out"].get("avgR") or -9)))[:4]:
        md += ["", f"## {r['strategy']} on {r['tf']}: coin by coin (last 40%, unseen)", "", "| Coin | Trades | Win % | Avg R | Profit factor |", "|---|---|---|---|---|"]
        for k, s in sorted(r["coin_out"].items(), key=lambda kv: -(kv[1].get("avgR") or -9)):
            if s.get("n", 0): md.append(f"| {k} | {s['n']} | {f(s['win'], 0)} | {f(s['avgR'])} | {f(s['pf'])} |")
    open(f"backtest_lowtf{TAG}.md", "w").write("\n".join(md) + "\n")


if __name__ == "__main__":
    main()
