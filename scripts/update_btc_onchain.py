#!/usr/bin/env python3
"""BTC realized price (daily, from 2015) -> btc_onchain.json.
Source: Coin Metrics community API (free, no key): realized price = realized cap (CapRealUSD) / circulating supply (SplyCur).
Balanced price needs coin-days-destroyed data that is not in the free feed, so it is read from btc_balanced_manual.json
(a level typed in by hand from a published source, with its date) and passed through, clearly labelled as manual."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import tf_common as T

STATUS = "btc_onchain_status.json"
URL = ("https://community-api.coinmetrics.io/v4/timeseries/asset-metrics?assets=btc&metrics=CapRealUSD,SplyCur,PriceUSD"
       "&frequency=1d&start_time=2015-01-01&page_size=10000")


def parse(rows):
    out = []
    for r in rows:
        try:
            cap, sup, px = float(r["CapRealUSD"]), float(r["SplyCur"]), float(r["PriceUSD"])
            if sup > 0 and cap > 0 and px > 0:
                out.append([r["time"][:10], round(cap / sup, 2), round(px, 2)])
        except Exception:
            pass
    return out


def main():
    rows, url = [], URL
    for _ in range(6):
        j = T.getj(url)
        if not j or "data" not in j:
            break
        rows += j["data"]
        url = j.get("next_page_url")
        if not url:
            break
    d = parse(rows)
    if len(d) < 1000:
        return T.keep_old("Coin Metrics returned too little data (%d rows)" % len(d), STATUS)
    man = {}
    try:
        man = json.load(open(os.path.join(T.ROOT, "btc_balanced_manual.json")))
    except Exception:
        pass
    T.save("btc_onchain.json", {"generated_at": T.now_iso(), "src": "Coin Metrics community (realized cap / supply)", "d": d, "balanced": man},
           STATUS, {"rows": len(d), "last": d[-1]})
    T.log("realized price %s on %s, %d rows" % (d[-1][1], d[-1][0], len(d)))


if __name__ == "__main__":
    main()
