#!/usr/bin/env python3
"""BTC daily closes since the start of exchange data  ->  btc_daily.json

Feeds the BTC Cycle Curves chart. Same sources as update_btc_monthly.py (Bitstamp, else Coinbase).
Output: {"first": "YYYY-MM-DD", "closes": [one close per calendar day, gaps carried forward]}.
"""
import json, os, sys
from datetime import datetime, timezone, timedelta

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import update_btc_monthly as m  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def build(daily):
    by = {}
    for ts in sorted(daily):
        by[datetime.fromtimestamp(ts, timezone.utc).date()] = daily[ts][1]
    days = sorted(by)
    first, last = days[0], days[-1]
    closes, cur, prev = [], first, by[first]
    while cur <= last:
        prev = by.get(cur, prev)
        closes.append(round(prev, 2))
        cur += timedelta(days=1)
    return first, closes


def main():
    src, daily = None, {}
    for name, fn in (("Bitstamp", m.bitstamp), ("Coinbase", m.coinbase)):
        try:
            daily = fn()
            print(f"{name}: {len(daily)} daily candles")
            if len(daily) > 1000:
                src = name
                break
        except Exception as e:  # noqa
            print(f"{name} failed: {type(e).__name__}: {e}")
    if not src:
        raise SystemExit("no usable BTC history - not overwriting btc_daily.json")
    first, closes = build(daily)
    payload = {"generated_at": datetime.now(timezone.utc).replace(microsecond=0).isoformat(), "source": src,
               "first": first.isoformat(), "closes": closes}
    with open(os.path.join(ROOT, "btc_daily.json"), "w") as f:
        json.dump(payload, f, separators=(",", ":"))
    print(f"wrote {len(closes)} days from {first} from {src}")


if __name__ == "__main__":
    main()
