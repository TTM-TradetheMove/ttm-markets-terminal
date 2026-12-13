#!/usr/bin/env python3
"""Presidential term return paths  ->  tradfi_terms.json (+ status)
Each US presidential term is rebased to 100 on inauguration day (20 Jan) and followed for four years, one point every 3 calendar days.
Prices from Yahoo Finance daily history. A term is only used for an asset if the asset's data starts before that term's inauguration."""
import os, sys, bisect
from datetime import date, timedelta
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tf_common as T

STATUS = "tradfi_terms_status.json"
STEP, DAYS = 3, 1461
TERMS = [("reagan1", "Ronald Reagan 1 (1981)", "R", "1981-01-20"), ("reagan2", "Ronald Reagan 2 (1985)", "R", "1985-01-20"), ("bush41", "George H. W. Bush (1989)", "R", "1989-01-20"),
         ("clinton1", "Bill Clinton 1 (1993)", "D", "1993-01-20"), ("clinton2", "Bill Clinton 2 (1997)", "D", "1997-01-20"), ("bush43a", "George W. Bush 1 (2001)", "R", "2001-01-20"),
         ("bush43b", "George W. Bush 2 (2005)", "R", "2005-01-20"), ("obama1", "Barack Obama 1 (2009)", "D", "2009-01-20"), ("obama2", "Barack Obama 2 (2013)", "D", "2013-01-20"),
         ("trump1", "Donald Trump 1 (2017)", "R", "2017-01-20"), ("biden", "Joe Biden (2021)", "D", "2021-01-20"), ("trump2", "Donald Trump 2 (2025)", "R", "2025-01-20")]
ASSETS = [("DX-Y.NYB", "DXY", "US Dollar Index"), ("^GSPC", "SPX", "S&P 500"), ("^IXIC", "NDX", "Nasdaq Composite"), ("^DJI", "DJI", "Dow Jones"), ("^RUT", "RUT", "Russell 2000"),
          ("GC=F", "GOLD", "Gold"), ("SI=F", "SILVER", "Silver"), ("CL=F", "OIL", "WTI crude oil"), ("BTC-USD", "BTC", "Bitcoin"), ("ETH-USD", "ETH", "Ethereum")]


def path(c, start, today):
    """c = [(YYYY-MM-DD, close)] oldest first. -> list of rebased values every STEP days (None-free, stops at the last available day) or None if the data starts after the term."""
    ds = [d for d, _ in c]
    if not ds or ds[0] > start:
        return None
    i0 = bisect.bisect_left(ds, start)
    if i0 >= len(ds):
        return None
    base = c[i0][1]
    if not base:
        return None
    s0 = date.fromisoformat(start); out = []
    for k in range(0, DAYS + 1, STEP):
        d = s0 + timedelta(days=k)
        if d > today:
            break
        j = bisect.bisect_right(ds, d.isoformat()) - 1
        if j < 0:
            break
        out.append(round(c[j][1] / base * 100, 2))
    return out if len(out) > 5 else None


def avg(paths):
    n = max((len(p) for p in paths), default=0); out = []
    for i in range(n):
        v = [p[i] for p in paths if len(p) > i]
        out.append(round(sum(v) / len(v), 2) if v else None)
    return out


def main():
    today = date.today(); assets = []
    for sym, short, name in ASSETS:
        c = T.yahoo_daily(sym, "max")
        if len(c) < 500:
            continue
        series = {}
        for tid, _, _, start in TERMS:
            p = path(c, start, today)
            if p:
                series[tid] = p
        if not series:
            continue
        party = {t[0]: t[2] for t in TERMS}
        full = {k: v for k, v in series.items() if len(v) >= DAYS // STEP}      # averages use finished terms only, so they are not skewed by a half-finished one
        a = {"all": avg(list(full.values()))}
        for p in ("R", "D"):
            xs = [v for k, v in full.items() if party[k] == p]
            if xs:
                a[p] = avg(xs)
        assets.append({"s": short, "y": sym, "n": name, "first": c[0][0], "series": series, "avg": a, "last": c[-1][0]})
    if not assets:
        T.keep_old("no term data available; kept previous file", STATUS)
        return
    T.save("tradfi_terms.json", {"generated_at": T.now_iso(), "step": STEP, "days": DAYS, "terms": [{"id": t[0], "n": t[1], "p": t[2], "start": t[3]} for t in TERMS], "assets": assets},
           STATUS, {"assets": [a["s"] for a in assets]})
    print("wrote tradfi_terms.json", len(assets), "assets")


if __name__ == "__main__":
    main()
