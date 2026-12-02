#!/usr/bin/env python3
"""Per-company earnings history + next report date  ->  tradfi_earnings_hist.json (+ status)
Source: Nasdaq's public company endpoints (earnings-surprise = last 4 quarters of EPS vs consensus, earnings-date = next report).
Report time (before open / after close) and the EPS estimate for the next report come from tradfi_earnings.json when the company is in its 2-week window.
Covers the largest US companies in stock_list.json; a symbol that fails keeps its previous entry."""
import os, re, sys, json
from datetime import datetime, timezone
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tf_common as T

OUT, STATUS, TOP = "tradfi_earnings_hist.json", "tradfi_earnings_hist_status.json", int(os.environ.get("EH_TOP", "700"))
HDR = {"Accept": "application/json, text/plain, */*", "Origin": "https://www.nasdaq.com", "Referer": "https://www.nasdaq.com/"}
MON = {m: i + 1 for i, m in enumerate("jan feb mar apr may jun jul aug sep oct nov dec".split())}


def fnum(x):
    try:
        v = float(re.sub(r"[^0-9.\-]", "", str(x)) or "nan")
        return None if v != v else v
    except ValueError:
        return None


def us_date(s):  # 10/30/2026 -> 2026-10-30
    m = re.match(r"(\d{1,2})/(\d{1,2})/(\d{4})", str(s or ""))
    return f"{m.group(3)}-{int(m.group(1)):02d}-{int(m.group(2)):02d}" if m else None


def txt_date(s):  # "... Jan 29, 2027" -> 2027-01-29
    m = re.search(r"([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})", str(s or ""))
    return f"{m.group(3)}-{MON[m.group(1).lower()]:02d}-{int(m.group(2)):02d}" if m and m.group(1).lower() in MON else None


def one(sym):
    out = {}
    j = T.getj(f"https://api.nasdaq.com/api/company/{sym}/earnings-surprise", headers=HDR, tries=2)
    try:
        rows = j["data"]["earningsSurpriseTable"]["rows"] or []
    except Exception:
        rows = None
    if rows is not None:
        h = []
        for r in rows:
            d = us_date(r.get("dateReported"))
            if d:
                h.append({"d": d, "q": r.get("fiscalQtrEnd"), "eps": fnum(r.get("eps")), "est": fnum(r.get("consensusForecast")), "surp": fnum(r.get("percentageSurprise"))})
        out["h"] = sorted(h, key=lambda x: x["d"], reverse=True)
    k = T.getj(f"https://api.nasdaq.com/api/analyst/{sym}/earnings-date", headers=HDR, tries=2)
    try:
        dd = k["data"]
        raw = str(dd.get("announcement") or dd.get("reportText") or json.dumps(dd))
        d = txt_date(raw)
        if d:
            out["n"] = {"d": d, "est": "*" in raw}
    except Exception:
        pass
    return out or None


def main():
    lst = json.load(open("stock_list.json"))["us"]
    syms = [r[0] for r in sorted(lst, key=lambda r: -(r[2] or 0))[:TOP]]
    try:
        old = json.load(open(OUT)).get("s", {})
    except Exception:
        old = {}
    cal = {}
    try:
        for day in json.load(open("tradfi_earnings.json")).get("days", []):
            for r in day["rows"]:
                cal.setdefault(r["s"], []).append((day["date"], r))
    except Exception:
        pass
    res = T.parallel({s: (lambda s=s: one(s.replace(".", "-"))) for s in syms}, workers=5)
    new, ok = dict(old), 0
    today = datetime.now(timezone.utc).date().isoformat()
    for s in syms:
        v = res.get(s)
        if v:
            ok += 1
            new[s] = {**old.get(s, {}), **v}
        e = new.get(s)
        if e and s in cal:  # report time + EPS estimate from the 2-week calendar
            fut = [c for c in cal[s] if c[0] >= today]
            if fut:
                d, r = fut[0]
                e.setdefault("n", {}).update({"d": d, "t": r.get("t"), "epsF": r.get("epsF"), "q": r.get("q"), "est": False})
    if not ok and not old:
        T.keep_old("no data fetched", STATUS)
        return
    T.save(OUT, {"generated_at": T.now_iso(), "s": new}, STATUS, {"symbols": len(new), "fetched_now": ok, "tried": len(syms)})


if __name__ == "__main__":
    main()
