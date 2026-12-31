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
        off = (mh or {}).get("gmtoffset", 0) or 0
        agg = {}
        for t, o, h, l, c, v in H:
            if None in (o, h, l, c):
                continue
            k = day(t - 6 * 3600 if "BTC" in s or "ETH" in s else t - 6 * 3600, off)  # session day approx (futures day starts 18:00 ET)
            a = agg.setdefault(k, [o, h, l, c, 0]); a[1] = max(a[1], h); a[2] = min(a[2], l); a[3] = c; a[4] += (v or 0)
        offd = (md or {}).get("gmtoffset", 0) or 0
        bad = tot = 0; ex = []
        for t, o, h, l, c, v in D[-60:]:
            k = day(t, offd)
            if k not in agg or None in (h, l):
                continue
            tot += 1
            a = agg[k]
            if abs(a[1] - h) / h > 0.002 or abs(a[2] - l) / l > 0.002:
                bad += 1
                if len(ex) < 3: ex.append(f"{k}: daily H/L {h:.1f}/{l:.1f} vs hourly H/L {a[1]:.1f}/{a[2]:.1f}")
        print(f"{s:7} compare last 60 daily bars to hourly rebuild: {bad} of {tot} differ by >0.2% in high or low" + ("".join("\n          " + e for e in ex)))
    last = D[-3:] if D else []
    for t, o, h, l, c, v in last:
        print(f"          last daily {day(t, (md or {}).get('gmtoffset', 0) or 0)} O {o} H {h} L {l} C {c} V {v}")
