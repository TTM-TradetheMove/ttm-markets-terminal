"""Diagnostic only (writes nothing to the repo): how complete is Yahoo's CME futures candle data?
For each symbol it fetches daily and hourly bars the same way the LENS relay does and prints:
 - bars with missing open/high/low, flat bars (O=H=L=C) and zero-volume bars
 - how many daily bars disagree with a daily bar rebuilt from the hourly bars (so we know if rebuilding from hourly would help)."""
import json, sys, urllib.parse
from datetime import datetime, timezone, timedelta
sys.path.insert(0, "scripts")
from tf_common import getj, log

SYMS = ["BTC=F", "ETH=F", "ES=F", "NQ=F", "GC=F", "CL=F", "6E=F", "ZN=F"]

def chart(sym, interval, rng):
    q = urllib.parse.quote(sym)
    for host in ("query1", "query2"):
        d = getj(f"https://{host}.finance.yahoo.com/v8/finance/chart/{q}?range={rng}&interval={interval}&includePrePost=false")
        try:
            r = d["chart"]["result"][0]
            qt = r["indicators"]["quote"][0]
            rows = []
            for i, t in enumerate(r["timestamp"]):
                rows.append((t, qt["open"][i], qt["high"][i], qt["low"][i], qt["close"][i], qt["volume"][i]))
            return rows, r.get("meta", {})
        except Exception:
            continue
    return [], {}

def stats(rows):
    n = len(rows)
    miss = sum(1 for r in rows if r[4] is not None and (r[1] is None or r[2] is None or r[3] is None))
    nocl = sum(1 for r in rows if r[4] is None)
    flat = sum(1 for r in rows if None not in r[1:5] and r[1] == r[2] == r[3] == r[4])
    zv = sum(1 for r in rows if not r[5])
    zero = sum(1 for r in rows if r[3] is not None and r[3] <= 0)
    return n, nocl, miss, flat, zv, zero

def day(t, off):
    return datetime.fromtimestamp(t + off, timezone.utc).strftime("%Y-%m-%d")

print(f"{'symbol':7} {'tf':4} {'bars':>5} {'noClose':>7} {'missOHL':>7} {'flat':>5} {'zeroVol':>7} {'zeroLow':>7}")
for s in SYMS:
    D, md = chart(s, "1d", "1y")
    H, mh = chart(s, "60m", "3mo")
    for tf, rows in (("1d", D), ("60m", H)):
        if rows:
            print(f"{s:7} {tf:4} " + " ".join(f"{v:>7}" for v in stats(rows)))
        else:
            print(f"{s:7} {tf:4} NO DATA")
    if D and H:
        offd = (md or {}).get("gmtoffset", 0) or 0
        okH = [r for r in H if None not in r[1:5]]
        # daily bars that contradict themselves (close/open outside the high-low range)
        badD = sum(1 for r in D if None not in r[1:5] and r[2] > 0 and (r[4] > r[2] * 1.0000001 or r[4] < r[3] * 0.9999999 or r[1] > r[2] * 1.0000001 or r[1] < r[3] * 0.9999999))
        lowEqOpen = sum(1 for r in D if None not in r[1:5] and r[2] > 0 and r[3] == r[1] and r[4] < r[1])
        print(f"{s:7} daily bars that contradict themselves (close/open outside high-low): {badD} of {len(D)}; low equal to open while close is lower: {lowEqOpen}")
        best = None
        for sh in range(0, 24):
            agg = {}
            for t, o, h, l, c, v in okH:
                k = day(t - sh * 3600, offd)
                a = agg.setdefault(k, [o, h, l, c]); a[1] = max(a[1], h); a[2] = min(a[2], l); a[3] = c
            bad = tot = 0
            for t, o, h, l, c, v in D[-60:]:
                k = day(t, offd)
                if k in agg and h and l:
                    tot += 1
                    if abs(agg[k][1] - h) / h > 0.002 or abs(agg[k][2] - l) / l > 0.002:
                        bad += 1
            if tot and (best is None or bad < best[0]):
                best = (bad, tot, sh)
        if best:
            print(f"{s:7} best hourly-to-daily grouping: shift {best[2]}h gives {best[0]} of {best[1]} daily bars differing by >0.2% in high or low")
    last = D[-3:] if D else []
    for t, o, h, l, c, v in last:
        print(f"          last daily {day(t, (md or {}).get('gmtoffset', 0) or 0)} O {o} H {h} L {l} C {c} V {v}")
