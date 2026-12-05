#!/usr/bin/env python3
"""
TTM Whale Activity Score. Builds whale_data.json from free public data:
  - Bitcoin on-chain transfer value and count (blockchain.com charts), the base for "Whale Transactions"
  - Daily BTC-USD candles (Coinbase Exchange), the base for "Exchange Activity" and "Price Turbulence"
Every sub-score is the percentile (0 to 100) of a 7-day average against the previous 730 days, so 50 is normal and 100 is the busiest
the market has been in two years. The overall score is the average of the sub-scores that have data for that day.
Whale Positioning (tracked wallets) is live-only and is read by the page straight from mm_positions.json.
"""
import json, sys, time, urllib.request
from bisect import bisect_left, insort
from datetime import datetime, timedelta, timezone

UA = {"User-Agent": "Mozilla/5.0 (compatible; TTMMarketsTerminalBot/1.0)"}
CB = "https://api.exchange.coinbase.com/products/BTC-USD/candles?granularity=86400&start={s}&end={e}"
BC = "https://api.blockchain.info/charts/{c}?timespan={n}days&sampled=false&format=json&cors=true"
DAYS = 3300        # days of history kept in the file (about nine years, so the 2018 low and the 2021 and 2025 highs are inside it)
WIN = 730          # percentile window
SMOOTH = 7         # days averaged before ranking


def getj(url, tries=3):
    err = None
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except Exception as e:  # noqa
            err = e; time.sleep(2 + i * 2)
    raise err


def day(ts):
    return datetime.fromtimestamp(ts, tz=timezone.utc).strftime("%Y-%m-%d")


def coinbase_daily(n):
    """{date: (low, high, close, btc_volume)} for the last n days, paged 290 days at a time."""
    out = {}; end = datetime.now(timezone.utc)
    while len(out) < n:
        start = end - timedelta(days=290)
        rows = getj(CB.format(s=start.strftime("%Y-%m-%dT%H:%M:%SZ"), e=end.strftime("%Y-%m-%dT%H:%M:%SZ")))
        if not rows: break
        for r in rows:
            if int(r[0]) < int(datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).timestamp()):  # skip today's unfinished candle
                out[day(r[0])] = (float(r[1]), float(r[2]), float(r[4]), float(r[5]))
        end = start - timedelta(days=1); time.sleep(0.4)
    return out


def blockchain(chart, n):
    j = getj(BC.format(c=chart, n=n))
    return {day(p["x"]): float(p["y"]) for p in j.get("values", []) if p.get("y") is not None}


def smooth(series, dates, k=SMOOTH):
    """trailing k-day mean; None until k values are present"""
    out = []; buf = []
    for d in dates:
        v = series.get(d); buf.append(v)
        w = [x for x in buf[-k:] if x is not None]
        out.append(sum(w) / len(w) if len(buf) >= k and len(w) >= k - 1 else None)
    return out


def pct_rank(vals, win=WIN, minn=90):
    """percentile (0 to 100) of each value against the previous `win` values (excluding itself)"""
    out = []; hist = []
    for i, v in enumerate(vals):
        if v is None: out.append(None); continue
        past = [x for x in vals[max(0, i - win):i] if x is not None]
        if len(past) < minn: out.append(None); continue
        s = sorted(past); r = bisect_left(s, v) / len(s)
        out.append(round(r * 100, 1))
    return out


def mean(*xs):
    w = [x for x in xs if x is not None]
    return round(sum(w) / len(w), 1) if w else None


def find_pivots(days, close, w=180, move=0.35):
    """Major cycle highs and lows found from the price itself: the highest or lowest close in a +/-180 day window,
    alternating, with at least a 35% swing between neighbours. The most recent 180 days cannot be confirmed yet."""
    n = len(close); raw = []
    for i in range(30, n - w):
        a, b = max(0, i - w), min(n, i + w + 1); seg = close[a:b]
        if close[i] == max(seg): raw.append({"i": i, "type": "high"})
        elif close[i] == min(seg): raw.append({"i": i, "type": "low"})
    out = []
    for p in raw:
        p["px"] = close[p["i"]]
        if out and out[-1]["type"] == p["type"]:
            if (p["type"] == "high" and p["px"] > out[-1]["px"]) or (p["type"] == "low" and p["px"] < out[-1]["px"]): out[-1] = p
            continue
        if out and abs(p["px"] / out[-1]["px"] - 1) < move: continue
        out.append(p)
    return [{"t": days[p["i"]], "type": p["type"], "px": p["px"]} for p in out]


def build(cb, vol_usd, ntx):
    dates = sorted(cb.keys())
    close = {d: cb[d][2] for d in dates}
    exch_usd = {d: cb[d][3] * cb[d][2] for d in dates}
    rng = {d: (cb[d][1] - cb[d][0]) / cb[d][2] * 100 for d in dates if cb[d][2]}
    avgtx = {d: vol_usd[d] / ntx[d] for d in dates if d in vol_usd and ntx.get(d)}
    s_vol, s_avg = smooth(vol_usd, dates), smooth(avgtx, dates)
    s_ex, s_rng = smooth(exch_usd, dates), smooth(rng, dates)
    p_vol, p_avg, p_ex, p_rng = pct_rank(s_vol), pct_rank(s_avg), pct_rank(s_ex), pct_rank(s_rng)
    whale = [mean(a, b) for a, b in zip(p_vol, p_avg)]
    overall = [mean(a, b, c) for a, b, c in zip(whale, p_ex, p_rng)]
    r = lambda xs, n=2: [None if x is None else round(x, n) for x in xs]
    K = -DAYS
    days = [int(datetime.strptime(d, "%Y-%m-%d").replace(tzinfo=timezone.utc).timestamp() * 1000) for d in dates][K:]
    btc = [round(close[d], 2) for d in dates][K:]
    return {
        "days": days, "btc": btc,
        "scores": {"whale": whale[K:], "exch": p_ex[K:], "turb": p_rng[K:]},
        "inputs": {"tx": p_vol[K:], "avg": p_avg[K:], "exch": p_ex[K:], "turb": p_rng[K:]},
        "overall": overall[K:],
        "raw": {"tx_usd": r(s_vol, 0)[K:], "avg_tx_usd": r(s_avg, 0)[K:], "exch_usd": r(s_ex, 0)[K:], "range_pct": r(s_rng, 2)[K:]},
        "pivots": find_pivots(days, btc),
    }


DIAG = []


def hl_post(body):
    req = urllib.request.Request("https://api.hyperliquid.xyz/info", data=json.dumps(body).encode(), headers={**UA, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read())


def backfill_positions(wallets, until_day):
    """Free backfill: rebuild each tracked wallet's past perp positions from its own Hyperliquid trade history (every fill carries the position before it).
    Hyperliquid only serves the 10,000 most recent fills per wallet, so how far back this goes depends on how active the wallet is.
    Positions in coins with no fill inside that window are unknown, so the early days can understate. Entries are marked as rebuilt (5th value = 1)."""
    import time as _t
    days = {}  # day_ms -> [long_usd, short_usd]
    for w in wallets:
        addr = w.get("address")
        if not addr:
            continue
        fills, start = [], int((datetime.now(timezone.utc).timestamp() - 400 * 86400) * 1000)
        for _ in range(8):
            try:
                part = hl_post({"type": "userFillsByTime", "user": addr, "startTime": start, "aggregateByTime": False})
                if not part and not fills:   # fall back to the plain recent-fills call
                    part = hl_post({"type": "userFills", "user": addr})
            except Exception as e:  # noqa
                print("fills failed for", addr[:8], e); DIAG.append("fills failed " + addr[:8] + ": " + str(e)[:160]); break
            if not part:
                break
            fills += part
            if len(part) < 2000:
                break
            start = max(int(f["time"]) for f in part) + 1
            _t.sleep(0.4)
        DIAG.append("%s: %d fills fetched, first %s" % (addr[:8], len(fills), min((int(f["time"]) for f in fills), default=0)))
        tl = {}
        for f in sorted(fills, key=lambda x: int(x["time"])):
            c = f.get("coin", "")
            if c.startswith("@") or "/" in c:
                continue  # spot
            try:
                after = float(f["startPosition"]) + (float(f["sz"]) if f["side"] == "B" else -float(f["sz"]))
                tl.setdefault(c, []).append((int(f["time"]), after, float(f["px"])))
            except Exception:  # noqa
                continue
        if not tl:
            continue
        first = min(v[0][0] for v in tl.values()); d = first - first % 86400000
        while d <= until_day:
            end = d + 86400000 - 1; lg = sh = 0.0
            for c, v in tl.items():
                last = None
                for x in v:
                    if x[0] <= end: last = x
                    else: break
                if last and abs(last[1]) > 0:
                    n = abs(last[1]) * last[2]
                    if last[1] > 0: lg += n
                    else: sh += n
            e = days.setdefault(d, [0.0, 0.0]); e[0] += lg; e[1] += sh
            d += 86400000
    return [[d, round(v[1] / (v[0] + v[1]) * 100, 1), round(v[0]), round(v[1]), 1] for d, v in sorted(days.items()) if v[0] + v[1] > 0]


def pos_history():
    """Whale Positioning has no free history, so keep our own: one snapshot a day (percent of tracked whale notional that is short),
    appended every run and carried over from the previous whale_data.json. The replay uses it from the day we started recording."""
    hist = []
    try:
        with open("whale_data.json") as f:
            hist = json.load(f).get("pos_hist") or []
    except Exception:
        hist = []
    try:
        with open("mm_positions.json") as f:
            j = json.load(f)
        l = sum(float(w.get("longs") or 0) for w in j.get("wallets", [])); sh = sum(float(w.get("shorts") or 0) for w in j.get("wallets", []))
        if l + sh > 0:
            day = int(datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).timestamp() * 1000)
            hist = [x for x in hist if x[0] != day] + [[day, round(sh / (l + sh) * 100, 1), round(l), round(sh)]]
    except Exception as e:  # noqa
        print("positioning snapshot skipped:", e)
    try:   # one-off free backfill of the days before we started recording
        recorded = [x for x in hist if len(x) < 5]; DIAG.append("recorded %d, rebuilt %d" % (len(recorded), len(hist) - len(recorded)))
        if len(recorded) and not any(len(x) >= 5 for x in hist):
            with open("mm_positions.json") as f:
                wl = json.load(f).get("wallets", [])
            first = min(x[0] for x in recorded)
            hist = [x for x in backfill_positions(wl, first - 86400000) if x[0] < first] + hist
            print("rebuilt", sum(1 for x in hist if len(x) >= 5), "days of positioning from trade history"); DIAG.append("rebuilt days: %d" % sum(1 for x in hist if len(x) >= 5))
    except Exception as e:  # noqa
        print("positioning backfill skipped:", e); DIAG.append("backfill error: " + repr(e)[:200])
    return sorted(hist, key=lambda x: x[0])[-1500:]


def main():
    cb = coinbase_daily(DAYS + WIN + 30)
    if len(cb) < 200:
        print("Not enough Coinbase candles:", len(cb)); sys.exit(1)
    try:
        vol_usd = blockchain("estimated-transaction-volume-usd", DAYS + WIN + 60); ntx = blockchain("n-transactions", DAYS + WIN + 60)
    except Exception as e:  # noqa
        print("blockchain.com failed, Whale Transactions will be empty:", e); vol_usd, ntx = {}, {}
    out = build(cb, vol_usd, ntx)
    out["updated"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    out["sources"] = ["blockchain.com charts", "Coinbase Exchange BTC-USD daily candles"]
    out["onchain_ok"] = bool(vol_usd)
    out["pos_hist"] = pos_history()
    out["pos_diag"] = DIAG[:10]
    with open("whale_data.json", "w") as f:
        json.dump(out, f, separators=(",", ":"))
    print("days", len(out["days"]), "overall now", out["overall"][-1], "onchain", out["onchain_ok"])


if __name__ == "__main__":
    main()
