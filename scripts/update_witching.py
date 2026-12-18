#!/usr/bin/env python3
"""Triple witching history  ->  witching_history.json

For every US triple witching day (3rd Friday of Mar/Jun/Sep/Dec, or the Thursday before if the market was shut) since 2010:
  - what the S&P 500 index did over the 5 sessions heading in, that day (close to close, price only) and over the next 5 trading sessions
  - what Bitcoin did on the same calendar day (UTC day close to close) and over the next 5 days (BTC from btc_daily.json, Bitstamp)
S&P 500 daily data: Yahoo, else Stooq. If both fail the old file is kept. Nothing is made up: a missing number is written as null.
"""
import csv, io, json, os, sys, time, urllib.request
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "Mozilla/5.0 (compatible; TTMMarketsTerminalBot/1.0)"}
OUT = os.path.join(ROOT, "witching_history.json")


def fetch(url, tries=3, timeout=60):
    last = None
    for _ in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
                return r.read().decode()
        except Exception as e:  # noqa
            last = e
            time.sleep(3)
    raise last


def spx_yahoo():
    p1 = int(datetime(2009, 12, 1, tzinfo=timezone.utc).timestamp())
    p2 = int(time.time()) + 86400
    j = json.loads(fetch(f"https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?period1={p1}&period2={p2}&interval=1d"))["chart"]["result"][0]
    ts, cl = j["timestamp"], j["indicators"]["quote"][0]["close"]
    out = {}
    for t, c in zip(ts, cl):
        if c:
            out[datetime.fromtimestamp(t, timezone.utc).date().isoformat()] = float(c)
    return out


def spx_stooq():
    t = fetch("https://stooq.com/q/d/l/?s=%5Espx&i=d&d1=20091201&d2=" + date.today().strftime("%Y%m%d"))
    out = {}
    for row in csv.reader(io.StringIO(t)):
        if len(row) >= 5 and row[0][:1].isdigit():
            try:
                out[row[0]] = float(row[4])
            except ValueError:
                pass
    return out


def third_friday(y, m):
    d = date(y, m, 1)
    d += timedelta(days=(4 - d.weekday()) % 7)
    return d + timedelta(days=14)


def pct(a, b):
    return None if not a or not b else round((b / a - 1) * 100, 2)


def build(spx, btc_first, btc_closes, today=None):
    today = today or date.today()
    days = sorted(spx)
    idx = {d: i for i, d in enumerate(days)}
    bfirst = date.fromisoformat(btc_first)

    def btc_at(d):
        i = (d - bfirst).days
        return btc_closes[i] if 0 <= i < len(btc_closes) else None

    rows = []
    for y in range(2010, today.year + 1):
        for m in (3, 6, 9, 12):
            d = third_friday(y, m)
            if d >= today:
                continue
            k = d.isoformat()
            if k not in idx:  # market shut that Friday (Good Friday): expiry moves to Thursday
                d = d - timedelta(days=1)
                k = d.isoformat()
                if k not in idx:
                    continue
            i = idx[k]
            row = {"date": k, "spx_pre": pct(spx[days[i - 6]], spx[days[i - 1]]) if i > 5 else None,
                   "spx_day": pct(spx[days[i - 1]], spx[k]) if i > 0 else None,
                   "spx_5d": pct(spx[k], spx[days[i + 5]]) if i + 5 < len(days) else None,
                   "btc_pre": pct(btc_at(d - timedelta(days=6)), btc_at(d - timedelta(days=1))),
                   "btc_day": pct(btc_at(d - timedelta(days=1)), btc_at(d)),
                   "btc_5d": pct(btc_at(d), btc_at(d + timedelta(days=5)))}
            rows.append(row)
    return rows


def main():
    spx, src = None, ""
    for name, fn in (("yahoo", spx_yahoo), ("stooq", spx_stooq)):
        try:
            spx = fn()
            if len(spx) > 3000:
                src = name
                break
        except Exception as e:  # noqa
            print(name, "failed:", str(e)[:120])
    if not spx or len(spx) <= 3000:
        print("no S&P data, keeping the old file")
        return 0
    b = json.load(open(os.path.join(ROOT, "btc_daily.json")))
    rows = build(spx, b["first"], b["closes"])
    if len(rows) < 20:
        print("too few rows, keeping the old file")
        return 0
    json.dump({"generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"), "spx_source": src, "btc_source": b.get("source", "Bitstamp"),
               "note": "S&P 500 index price only (no dividends). BTC = UTC day close to close. pre = the 5 trading sessions (S&P) or 5 days (BTC) before the day, up to the close the day before; 5d = the next 5 trading sessions (S&P) or 5 days (BTC) after the day.",
               "rows": rows}, open(OUT, "w"), separators=(",", ":"))
    print("wrote", len(rows), "events from", src)
    return 0


if __name__ == "__main__":
    sys.exit(main())
