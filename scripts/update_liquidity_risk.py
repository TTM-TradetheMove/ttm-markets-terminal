#!/usr/bin/env python3
"""TTM Liquidity Risk Score  ->  liquidity_risk.json (+ status)

A 0-to-1 score for how tight or loose U.S. dollar liquidity is. Higher = tighter = usually less supportive for risk assets.
Built from five public inputs (FRED, monthly view from 2007):
  2-year Treasury yield (DGS2) .......... higher yield = tighter
  Policy rate, effective Fed funds (FEDFUNDS) ... higher = tighter
  Broad U.S. dollar index (DTWEXBGS) ..... stronger dollar = tighter
  M2 money supply growth, year on year (M2SL) ... slower growth = tighter
  Fed balance sheet growth, year on year (WALCL) ... slower growth = tighter
Each input becomes a 0-1 score = its percentile rank against its own history in the sample. The score is the weighted average.
This is TTM's own method (not a copy of any other site's) and is education only, not a forecast."""
import bisect, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tf_common as T

STATUS = "liquidity_risk_status.json"
FROM = "2007-01"
COMP = [  # key, name, weight, what it is
    ("y2", "2Y Treasury yield", 0.25),
    ("pr", "Policy rate", 0.20),
    ("usd", "Dollar index", 0.25),
    ("m2", "Money supply (M2)", 0.15),
    ("bs", "Fed balance sheet", 0.15),
]


def month_last(series):
    """[(date, v)] -> {'YYYY-MM': last v in month}"""
    out = {}
    for d, v in series:
        out[d[:7]] = v
    return out


def add_months(ym, n):
    y, m = int(ym[:4]), int(ym[5:7])
    t = y * 12 + (m - 1) + n
    return "%04d-%02d" % (t // 12, t % 12 + 1)


def yoy(mo):
    out = {}
    for k, v in mo.items():
        p = mo.get(add_months(k, -12))
        if p:
            out[k] = (v / p - 1) * 100
    return out


def pct_rank(sorted_vals, x):
    lo = bisect.bisect_left(sorted_vals, x)
    hi = bisect.bisect_right(sorted_vals, x)
    n = len(sorted_vals)
    return ((lo + hi) / 2.0) / n if n else 0.5


def build(raw, spx=None, btc=None):
    """raw: {'y2','pr','usd','m2','bs'} each {'YYYY-MM': value} (m2 and bs already year-on-year %). Returns the JSON document."""
    keys = [c[0] for c in COMP]
    months = sorted(set.intersection(*[set(k for k in raw[c] if k >= FROM) for c in keys]))
    if len(months) < 60:
        return None
    srt = {c: sorted(raw[c][m] for m in months) for c in keys}
    tight_high = {"y2": True, "pr": True, "usd": True, "m2": False, "bs": False}   # for m2 and bs a LOW growth rate means tight
    rows = []
    for m in months:
        sc = []
        for c in keys:
            r = pct_rank(srt[c], raw[c][m])
            sc.append(round(r if tight_high[c] else 1 - r, 4))
        tot = sum(s * w for s, (_, _, w) in zip(sc, COMP))
        row = {"d": m, "s": round(tot, 4), "c": sc}
        if spx and m in spx:
            row["spx"] = round(spx[m], 2)
        if btc and m in btc:
            row["btc"] = round(btc[m], 2)
        rows.append(row)
    last = rows[-1]
    comps = []
    for i, (k, name, w) in enumerate(COMP):
        share = last["c"][i] * w / last["s"] * 100 if last["s"] else 0
        comps.append({"k": k, "name": name, "w": w, "score": last["c"][i], "raw": round(raw[k][months[-1]], 3), "share": round(share, 1)})
    return {"generated_at": T.now_iso(), "from": months[0], "now": {"d": last["d"], "score": last["s"], "comps": comps}, "rows": rows,
            "method": "Each input is ranked against its own history since %s (0 = loosest, 1 = tightest). Score = weighted average." % months[0]}


def main():
    got = T.parallel({"y2": lambda: T.fred("DGS2", "2005-01-01"), "pr": lambda: T.fred("FEDFUNDS", "2005-01-01"),
                      "usd": lambda: T.fred("DTWEXBGS", "2005-01-01"), "m2": lambda: T.fred("M2SL", "2005-01-01"),
                      "bs": lambda: T.fred("WALCL", "2005-01-01"),
                      "spx": lambda: T.yahoo_daily("^GSPC", "25y"), "btc": lambda: T.yahoo_daily("BTC-USD", "max")})
    for k in ("y2", "pr", "usd", "m2", "bs"):
        if not got.get(k) or len(got[k]) < 100:
            return T.keep_old("FRED series %s missing or too short (%s rows)" % (k, len(got.get(k) or [])), STATUS)
    raw = {"y2": month_last(got["y2"]), "pr": month_last(got["pr"]), "usd": month_last(got["usd"]),
           "m2": yoy(month_last(got["m2"])), "bs": yoy(month_last(got["bs"]))}
    spx = month_last(got.get("spx") or [])
    btc = month_last(got.get("btc") or [])
    doc = build(raw, spx, btc)
    if not doc:
        return T.keep_old("not enough overlapping months", STATUS)
    T.save("liquidity_risk.json", doc, STATUS, {"rows": len(doc["rows"]), "score": doc["now"]["score"]})
    T.log("liquidity risk %.3f over %d months" % (doc["now"]["score"], len(doc["rows"])))


if __name__ == "__main__":
    main()
