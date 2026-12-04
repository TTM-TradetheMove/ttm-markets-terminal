#!/usr/bin/env python3
"""TTM Risk charts  ->  risk_data.json

Our own versions of well-known public indicators, built from free data only:
  FRED (credit spread, yield curve, liquidity inputs), Coin Metrics community (BTC price), Yahoo/Stooq (S&P 500 overlay).
Scores are TTM scores from 0 (low risk) to 1 (high risk). Each is a percentile of its own past (expanding window, no look-ahead).
If a source fails, that chart is skipped and the old file's chart is kept.
"""
import csv, io, json, math, os, time, urllib.request
from datetime import date, datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "Mozilla/5.0 (compatible; TTMMarketsTerminalBot/1.0)"}
STATUS = {}
GENESIS = date(2009, 1, 3)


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


def fred(sid, start="1985-01-01"):
    t = fetch(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={sid}&cosd={start}", tries=3, timeout=90)
    out = []
    for row in csv.reader(io.StringIO(t)):
        if len(row) < 2 or not row[0][:1].isdigit():
            continue
        try:
            out.append((row[0], float(row[1])))
        except ValueError:
            pass
    if len(out) < 20:
        raise ValueError(f"FRED {sid}: too few rows")
    return out


def month_last(rows):
    """Last value of each month -> list of (YYYY-MM-01, value)."""
    m = {}
    for d, v in rows:
        m[d[:7]] = v
    return sorted((k + "-01", v) for k, v in m.items())


def month_avg(rows):
    s, n = {}, {}
    for d, v in rows:
        k = d[:7]
        s[k] = s.get(k, 0) + v
        n[k] = n.get(k, 0) + 1
    return sorted((k + "-01", s[k] / n[k]) for k in s)


def pct_expanding(vals, minn=36):
    """Percentile (0..1) of each value among all values up to and including it. None until minn values exist."""
    out, seen = [], []
    import bisect
    for v in vals:
        if v is None:
            out.append(None)
            continue
        bisect.insort(seen, v)
        out.append(None if len(seen) < minn else bisect.bisect_left(seen, v) / (len(seen) - 1 if len(seen) > 1 else 1))
    return out


def smooth(vals, n):
    out = []
    for i in range(len(vals)):
        w = [x for x in vals[max(0, i - n + 1):i + 1] if x is not None]
        out.append(sum(w) / len(w) if w and vals[i] is not None else None)
    return out


def yoy(rows, lag):
    out = []
    for i, (d, v) in enumerate(rows):
        out.append((d, (v / rows[i - lag][1] - 1) * 100) if i >= lag and rows[i - lag][1] else (d, None))
    return out


def series_of(dates, vals, nd=3):
    return [[d, round(v, nd)] for d, v in zip(dates, vals) if v is not None]


def trim(series, from_date):
    return [p for p in series if p[0] >= from_date]


def weekly(rows, days=400):
    """Keep one point per ISO week (the last) but every day of the last `days` days."""
    cut = (date.today() - timedelta(days=days)).isoformat()
    last = {}
    for d, v in rows:
        if d >= cut:
            last[d] = v
        else:
            y, w, _ = date.fromisoformat(d).isocalendar()
            last[(y, w)] = (d, v)
    out = [(k[0] if isinstance(k, tuple) else k, v) for k, v in last.items()]
    flat = []
    for k, v in last.items():
        flat.append((v[0], v[1]) if isinstance(k, tuple) else (k, v))
    return sorted(flat)


# ---------- overlays ----------
def sp500():
    try:
        j = json.loads(fetch("https://query1.finance.yahoo.com/v8/finance/chart/%5EGSPC?range=max&interval=1mo"))["chart"]["result"][0]
        ts, cl = j["timestamp"], j["indicators"]["quote"][0]["close"]
        rows = [(datetime.fromtimestamp(t, timezone.utc).strftime("%Y-%m-01"), c) for t, c in zip(ts, cl) if c]
        if len(rows) > 200:
            STATUS["sp500"] = "yahoo " + str(len(rows))
            return rows
    except Exception as e:  # noqa
        STATUS["sp500_yahoo"] = str(e)[:100]
    try:   # long history to 2023 (Shiller monthly, public dataset) + recent months from FRED SP500
        t = fetch("https://raw.githubusercontent.com/datasets/s-and-p-500/main/data/data.csv")
        rows = []
        for r in csv.DictReader(io.StringIO(t)):
            try:
                rows.append((r["Date"][:7] + "-01", float(r["SP500"])))
            except (KeyError, ValueError):
                pass
        rows.sort()
        if len(rows) > 500:
            last = rows[-1][0]
            try:
                rows += [(d, v) for d, v in month_avg(fred("SP500", "2015-01-01")) if d > last]
            except Exception as e:  # noqa
                STATUS["sp500_fred"] = str(e)[:100]
            STATUS["sp500"] = "shiller+fred " + str(len(rows))
            return rows
        STATUS["sp500_shiller"] = "rows " + str(len(rows))
    except Exception as e:  # noqa
        STATUS["sp500_shiller"] = str(e)[:100]
    return []


def btc_daily():
    txt = fetch("https://raw.githubusercontent.com/coinmetrics/data/master/csv/btc.csv", timeout=120)
    rows = []
    for r in csv.DictReader(io.StringIO(txt)):
        try:
            rows.append((r["time"][:10], float(r["PriceUSD"]), float(r.get("CapMrktCurUSD") or 0) or None, float(r.get("CapRealUSD") or 0) or None))
        except (KeyError, ValueError):
            pass
    # The CSV runs months behind. Fill with our own realized-price file (price + realized price), then the site's price file.
    sup = (rows[-1][2] / rows[-1][1]) if rows and rows[-1][2] else 19.9e6
    last_d = rows[-1][0]
    try:
        for d, pr, rp in json.load(open(os.path.join(ROOT, "btc_realized.json")))["series"]:
            if d > last_d:
                S = sup + 450 * (date.fromisoformat(d) - date.fromisoformat(last_d)).days
                rows.append((d, float(pr), float(pr) * S, float(rp) * S))
    except Exception as e:  # noqa
        STATUS["btc_fill"] = str(e)[:100]
    try:
        recent = json.load(open(os.path.join(ROOT, "btc_price_data.json")))["prices"]
        have = {r[0] for r in rows}
        rows += [(p["date"], float(p["price"]), None, None) for p in recent if p["date"] not in have and p["date"] > rows[-1][0]]
    except Exception as e:  # noqa
        STATUS["btc_fill2"] = str(e)[:100]
    rows.sort()
    if len(rows) < 3000:
        raise ValueError("BTC history too short")
    return rows


# ---------- charts ----------
MACRO_BANDS = ["Very Loose", "Loose", "Neutral", "Tight", "Very Tight"]
RISK_BANDS = ["Very low", "Low", "Medium", "High", "Very high"]


def chart_credit(spx):
    r = month_avg(fred("BAA10Y"))
    p = pct_expanding([v for _, v in r], 60)
    d = [x[0] for x in r]
    return {"id": "credit", "title": "Credit Spread Risk", "kind": "risk", "bands": ["Very calm", "Calm", "Neutral", "Stressed", "Very stressed"], "freq": "monthly",
            "sub": "Moody's Baa corporate yield minus the 10-year Treasury, as a percentile of its own history",
            "series": trim(series_of(d, p), "1991-01-01"), "overlay": {"name": "S&P 500", "log": True, "series": [[a, round(b, 2)] for a, b in spx if a >= "1991-01-01"]},
            "extra": {"name": "Spread (%)", "series": [[a, round(b, 2)] for a, b in r if a >= "1991-01-01"]},
            "desc": "How much extra yield investors demand to hold risky company debt instead of government bonds. When that gap widens fast, lenders are getting nervous and credit is tightening, which has come before most recessions and many equity and crypto drawdowns. High score = spreads wide for their own history.",
            "how": "Source: FRED BAA10Y (monthly average). Score = where the latest spread sits among every spread seen up to that month (0 = tightest ever, 1 = widest ever). No look-ahead."}


def chart_curve(spx):
    r = month_avg(fred("T10Y3M"))
    p = [1 / (1 + math.exp(2.2 * (v + 0.3))) for _, v in r]
    d = [x[0] for x in r]
    return {"id": "curve", "title": "Yield Curve Recession Risk", "kind": "risk", "bands": ["Very low", "Low", "Medium", "High", "Very high"], "freq": "monthly",
            "sub": "US 10-year minus 3-month Treasury yield; the more inverted it is, the higher the score",
            "series": trim(series_of(d, p), "1987-01-01"), "overlay": {"name": "S&P 500", "log": True, "series": [[a, round(b, 2)] for a, b in spx if a >= "1987-01-01"]},
            "extra": {"name": "10y minus 3m (%)", "series": [[a, round(b, 2)] for a, b in r if a >= "1987-01-01"]},
            "desc": "When short-term rates rise above long-term rates (an inverted curve) it has signalled a US recession ahead in every downturn since the 1970s, usually 6 to 18 months early. High score = curve inverted or very flat compared with its history.",
            "how": "Source: FRED T10Y3M (monthly average). Score = 1 / (1 + e^(2.2 × (spread + 0.3))): about 0.5 when the curve is slightly inverted (-0.3 points), above 0.8 when clearly inverted (-1 point), near 0.1 when it is a healthy +0.7. A warning gauge, not a timing tool."}


def chart_liquidity(spx):
    parts = {}
    z = fred("DFII10", "2003-01-01"); parts["real10"] = (month_avg(z), 1)                      # higher real yield = tighter
    try:
        z = fred("DTWEXBGS", "2005-06-01"); parts["usd"] = (month_avg(z), 1)                   # stronger dollar = tighter
    except Exception as e:  # noqa
        STATUS["usd"] = str(e)[:80]
    z = fred("BAA10Y", "2002-01-01"); parts["credit"] = (month_avg(z), 1)
    m2 = month_last(fred("M2SL", "2002-01-01")); parts["m2"] = ([(d, v) for d, v in yoy(m2, 12) if v is not None], -1)   # slower M2 = tighter
    walcl = dict(fred("WALCL", "2002-01-01")); tga = dict(fred("WTREGEN", "2002-01-01"))
    try:
        rrp = dict(fred("RRPONTSYD", "2002-01-01"))
    except Exception:  # noqa
        rrp = {}
    tga_scale = 1000.0 if (sorted(tga.values())[len(tga) // 2] if tga else 0) > 5000 else 1.0
    net, last_rrp = [], 0.0
    for d in sorted(walcl):
        last_rrp = rrp.get(d, last_rrp)
        net.append((d, walcl[d] / 1000.0 - (tga.get(d, 0) / tga_scale) - last_rrp))
    nm = month_last(net); parts["net"] = ([(d, v) for d, v in yoy(nm, 12) if v is not None], -1)      # shrinking net liquidity = tighter
    allm = sorted({d for lst, _ in parts.values() for d, _ in lst})
    pcts = {}
    for k, (lst, sign) in parts.items():
        mp = dict(lst)
        vals = [(sign * mp[d]) if d in mp else None for d in allm]
        pcts[k] = pct_expanding(vals, 36)
    comp = []
    for i in range(len(allm)):
        w = [pcts[k][i] for k in pcts if pcts[k][i] is not None]
        comp.append(sum(w) / len(w) if len(w) >= 3 else None)
    comp = smooth(comp, 3)
    return {"id": "liquidity", "title": "Liquidity Risk", "kind": "risk", "bands": MACRO_BANDS, "freq": "monthly",
            "sub": "How tight US money conditions are, as a percentile of their own history (0 loose, 1 very tight)",
            "series": trim(series_of(allm, comp), "2007-01-01"), "overlay": {"name": "S&P 500", "log": True, "series": [[a, round(b, 2)] for a, b in spx if a >= "2007-01-01"]},
            "desc": "Risk assets (stocks and crypto) tend to do best when money is loose and worst when it is tight. This score blends the 10-year real yield, the US dollar, credit spreads, money-supply (M2) growth and the Fed's net liquidity (balance sheet minus Treasury cash and reverse repos). High score = tight conditions, which are less supportive for risk assets.",
            "how": "Five inputs from FRED, each turned into its own percentile (past only), averaged, then smoothed over 3 months. Needs at least 3 inputs available. Net liquidity growth uses WALCL minus TGA minus reverse repo."}


def chart_btc(btc, spx_unused=None):
    import statistics
    d = [x[0] for x in btc]; p = [x[1] for x in btc]; mc = [x[2] for x in btc]; rc = [x[3] for x in btc]
    ln = [math.log(v) for v in p]
    xs = [math.log(max(1, (date.fromisoformat(x) - GENESIS).days)) for x in d]
    # log regression over the whole history (hindsight fit, shown as such)
    start = next(i for i, x in enumerate(d) if x >= "2011-01-01")
    X, Y = xs[start:], ln[start:]
    mx, my = sum(X) / len(X), sum(Y) / len(Y)
    b = sum((a - mx) * (c - my) for a, c in zip(X, Y)) / sum((a - mx) ** 2 for a in X); a0 = my - b * mx
    res = [c - (a0 + b * a) for a, c in zip(X, Y)]
    sd = statistics.pstdev(res)
    fitv = lambda day: a0 + b * math.log(max(1, day))
    # --- risk score
    ma = [None] * len(p)
    for i in range(len(p)):
        if i >= 1399:
            ma[i] = sum(p[i - 1399:i + 1]) / 1400
    a_dev = [(math.log(p[i] / ma[i]) if ma[i] else None) for i in range(len(p))]
    r_dev = [None] * len(p)
    for k, i in enumerate(range(start, len(p))):
        r_dev[i] = res[k]
    mvrv = [(mc[i] / rc[i]) if mc[i] and rc[i] else None for i in range(len(p))]
    z = [None] * len(p); n_, s1, s2 = 0, 0.0, 0.0
    for i in range(len(p)):
        if mc[i]:
            n_ += 1; s1 += mc[i]; s2 += mc[i] ** 2
        if mc[i] and rc[i] and n_ > 365:
            sdv = math.sqrt(max(s2 / n_ - (s1 / n_) ** 2, 1e-9)); z[i] = (mc[i] - rc[i]) / sdv
    halv = [(date(2012, 11, 28), 25.0), (date(2016, 7, 9), 12.5), (date(2020, 5, 11), 6.25), (date(2024, 4, 20), 3.125), (date(2028, 4, 20), 1.5625)]
    def subsidy(dt):
        sv = 50.0
        for hd, v in halv:
            if dt >= hd:
                sv = v
        return sv
    iss = [subsidy(date.fromisoformat(x)) * 144 * v for x, v in zip(d, p)]
    pu = [(iss[i] / (sum(iss[i - 364:i + 1]) / 365) if i >= 364 and d[i] >= "2011-06-01" else None) for i in range(len(iss))]
    P = {"ma200w": pct_expanding(a_dev, 365), "logreg": pct_expanding(r_dev, 365), "mvrv": pct_expanding(mvrv, 365), "mvrvz": pct_expanding(z, 365), "puell": pct_expanding(pu, 365)}
    names = {"ma200w": "Price vs 200-week average", "logreg": "Log regression", "mvrv": "MVRV", "mvrvz": "MVRV Z-Score", "puell": "Puell Multiple"}
    PS = {k: smooth(v, 7) for k, v in P.items()}
    comp = []
    for i in range(len(p)):
        w = [PS[k][i] for k in PS if PS[k][i] is not None]
        comp.append(sum(w) / len(w) if len(w) >= 3 else None)
    comp = smooth(comp, 7)
    rows = list(zip(d, comp))
    wk = weekly([(a, v) for a, v in rows if v is not None and a >= "2014-06-01"])
    wset = {a for a, _ in wk}
    parts = [{"k": k, "name": names[k], "series": [[a, round(v, 3)] for a, v in zip(d, PS[k]) if v is not None and a in wset]} for k in names]
    risk = {"id": "btcrisk", "title": "Bitcoin Risk", "kind": "risk", "bands": RISK_BANDS, "freq": "daily",
            "sub": "One 0 to 1 gauge of how stretched Bitcoin is, combining five valuation measures. You can change how much each counts.",
            "series": [[a, round(v, 3)] for a, v in wk],
            "parts": parts,
            "overlay": {"name": "BTC price", "log": True, "series": [[a, round(v, 2)] for a, v in weekly([(a, v) for a, v in zip(d, p) if a >= "2014-06-01"])]},
            "desc": "Low scores have been where Bitcoin was cheap against its own history; high scores where it was stretched. It says where we are in the cycle, not what happens next. Use the sliders to remove or down-weight any measure and see how the score changes.",
            "how": "Five measures, each turned into a percentile of its own past (no look-ahead) and smoothed over 7 days: price vs the 200-week average, price vs the log-regression trend, MVRV, MVRV Z-Score and the Puell Multiple. The score is their weighted average. Starts mid 2014 so there is enough history to rank."}
    # --- log regression chart
    end_day = (date.today() - GENESIS).days + 365
    lines = [{"n": "BTC price", "c": "#dba118", "w": 1.8, "s": [[a, round(v, 2)] for a, v in weekly(list(zip(d, p)), 1100) if a >= "2011-01-01"]}]
    for k, lab, col in [(2, "+2σ", "#e0554d"), (1, "+1σ", "#e08a4d"), (0, "Trend", "#9aa0aa"), (-1, "-1σ", "#4da3ff"), (-2, "-2σ", "#3fb47a")]:
        s = []
        day, dcut = (date(2011, 1, 1) - GENESIS).days, (date.today() - timedelta(days=1100) - GENESIS).days
        while day < end_day:
            dd = (GENESIS + timedelta(days=day)).isoformat()
            s.append([dd, round(math.exp(fitv(day) + k * sd), 4)])
            day += 14 if day < dcut else 1
        lines.append({"n": lab, "c": col, "w": 1.1 if k else 1.6, "dash": bool(k), "s": s})
    logreg = {"id": "logreg", "title": "Logarithmic Regression", "kind": "lines", "freq": "daily", "logY": True,
              "sub": f"Bitcoin price (weekly, daily for the last 3 years; use the 1y and 2y range buttons to zoom in) with a long-term trend line and bands at ±1 and ±2 standard deviations (fitted on all data since 2011; slope {b:.2f})",
              "lines": lines,
              "desc": "A straight line fitted through Bitcoin's price on log scales shows its long-term growth path. The bands show how far price has historically swung from that path. Price near the bottom band has been cheap and near the top band stretched. Growth has been slowing over time, so older fits overstate the future.",
              "how": "Least squares fit of ln(price) against ln(days since the genesis block, 3 Jan 2009), using daily prices from 2011. Bands are the standard deviation of the fit errors. This is fitted with hindsight on purpose: it is a map of the past, not a forecast."}
    # --- Puell (uses iss/pu above)
    puell = {"id": "puell", "title": "Puell Multiple", "kind": "ratio", "freq": "daily", "logY": True,
             "zones": [{"lo": 0, "hi": 0.5, "label": "Miner stress", "c": "63,180,122"}, {"lo": 4, "hi": 100, "label": "Miner euphoria", "c": "224,85,77"}],
             "sub": "Daily value of newly mined bitcoin divided by its 365-day average",
             "series": [[a, round(v, 3)] for a, v in weekly([(a, v) for a, v in zip(d, pu) if v is not None])],
             "overlay": {"name": "BTC price", "log": True, "series": [[a, round(v, 2)] for a, v in weekly([(a, v) for a, v in zip(d, p) if a >= "2012-01-01"])]},
             "desc": "Miners sell much of what they earn, so the dollar value of new coins is a pulse on miner income. Very low readings (below about 0.5) have lined up with miner capitulation and major cycle lows. Very high readings (above about 4) have lined up with euphoric tops.",
             "how": "Daily issuance (block reward from the halving schedule × 144 blocks) × price, divided by its 365-day average. Uses the reward only (not fees), as in the original definition. Halvings: Nov 2012, Jul 2016, May 2020, Apr 2024."}
    return [risk, logreg, puell]


def sig(x):
    return 1 / (1 + math.exp(-max(-30, min(30, x))))


def _spx_ov(spx, frm):
    return {"name": "S&P 500", "log": True, "series": [[a, round(b, 2)] for a, b in spx if a >= frm]}


def chart_employment(spx):
    r = month_last(fred("SAHMREALTIME", "1959-01-01"))
    p = [sig(6 * (v - 0.35)) for _, v in r]
    d = [x[0] for x in r]
    return {"id": "employment", "title": "Employment Recession Risk", "kind": "risk", "bands": ["Very low", "Low", "Medium", "High", "Very high"], "freq": "monthly",
            "sub": "The Sahm rule gauge: how far US unemployment has risen above its recent low",
            "series": trim(series_of(d, p), "1985-01-01"), "overlay": _spx_ov(spx, "1985-01-01"),
            "extra": {"name": "Sahm indicator (pts)", "series": [[a, round(b, 2)] for a, b in r if a >= "1985-01-01"]},
            "desc": "Rising unemployment is one of the most reliable signs that a recession has started. The Sahm rule fires when the 3-month average unemployment rate is 0.5 points above its lowest level of the past year; it has flagged every US recession since 1970. High score = unemployment is climbing fast.",
            "how": "Source: FRED SAHMREALTIME (monthly). Score = 1 / (1 + e^(-6 × (indicator - 0.35))): about 0.1 at 0, 0.5 at 0.35, above 0.7 once the 0.5 rule fires. A confirming gauge: it usually lights up after a recession has begun."}


def chart_production(spx):
    r = month_last(fred("INDPRO", "1959-01-01"))
    y = [(d, v) for d, v in yoy(r, 12) if v is not None]
    p = [sig(-1.0 * (v + 1.0)) for _, v in y]
    d = [x[0] for x in y]
    return {"id": "production", "title": "Production & Business Recession Risk", "kind": "risk", "bands": ["Very low", "Low", "Medium", "High", "Very high"], "freq": "monthly",
            "sub": "Year-on-year change in US industrial production; weak or falling output means higher risk",
            "series": trim(series_of(d, p), "1985-01-01"), "overlay": _spx_ov(spx, "1985-01-01"),
            "extra": {"name": "Output, year on year (%)", "series": [[a, round(b, 2)] for a, b in y if a >= "1985-01-01"]},
            "desc": "Factories, mines and utilities react early when demand fades. Industrial production falling year on year has accompanied most US recessions. High score = output is shrinking or growing very slowly.",
            "how": "Source: FRED INDPRO (monthly index), year-on-year change. Score = 1 / (1 + e^(1 × (growth + 1))): about 0.27 at 0% growth, 0.5 at -1%, above 0.85 when output is down 3% or more."}


def chart_gdp(spx):
    r = fred("A191RL1Q225SBEA", "1959-01-01")
    d = [x[0][:7] + "-01" for x in r]
    p = [sig(-1.2 * (v - 0.5)) for _, v in r]
    return {"id": "gdp", "title": "National Income & Product Recession Risk", "kind": "risk", "bands": ["Very low", "Low", "Medium", "High", "Very high"], "freq": "monthly",
            "sub": "US real GDP growth, quarterly (annualised); slow or negative growth means higher risk",
            "series": trim(series_of(d, p), "1985-01-01"), "overlay": _spx_ov(spx, "1985-01-01"),
            "extra": {"name": "Real GDP growth (%)", "series": [[a, round(b, 2)] for a, (_, b) in zip(d, r) if a >= "1985-01-01"]},
            "desc": "GDP is the broadest measure of the economy. Two quarters in a row of falling GDP is the common rule of thumb for a recession. High score = growth is slow or negative. It is published late and revised, so it confirms rather than predicts.",
            "how": "Source: FRED A191RL1Q225SBEA (real GDP, % change at annual rate, quarterly). Score = 1 / (1 + e^(1.2 × (growth - 0.5))): about 0.35 at 0%, 0.5 at +0.5%, above 0.9 at -2%."}


def chart_total():
    d0 = json.load(open(os.path.join(ROOT, "crypto_market_history.json")))
    t0, step, tot = d0["t0"], d0["step"], d0["s"]["TOTAL"]
    d = [datetime.fromtimestamp((t0 + i * step) / 1000, timezone.utc).strftime("%Y-%m-%d") for i in range(len(tot))]
    start = next(i for i, v in enumerate(tot) if v and v >= 0.05)
    d, v = d[start:], tot[start:]
    if len(v) < 1500:
        raise ValueError("TOTAL history too short")
    ln = [math.log(max(x, 1e-6)) for x in v]
    xs = [math.log(max(1, (date.fromisoformat(x) - GENESIS).days)) for x in d]
    mx, my = sum(xs) / len(xs), sum(ln) / len(ln)
    b = sum((a - mx) * (c - my) for a, c in zip(xs, ln)) / sum((a - mx) ** 2 for a in xs); a0 = my - b * mx
    res = [c - (a0 + b * a) for a, c in zip(xs, ln)]
    ma = [(sum(v[i - 1399:i + 1]) / 1400 if i >= 1399 else None) for i in range(len(v))]
    dev = [(math.log(v[i] / ma[i]) if ma[i] else None) for i in range(len(v))]
    P = {"ma200w": smooth(pct_expanding(dev, 365), 7), "logreg": smooth(pct_expanding(res, 365), 7)}
    names = {"ma200w": "Total cap vs 200-week average", "logreg": "Total cap vs log-regression trend"}
    comp = []
    for i in range(len(v)):
        w = [P[k][i] for k in P if P[k][i] is not None]
        comp.append(sum(w) / len(w) if len(w) == 2 else None)
    comp = smooth(comp, 7)
    wk = weekly([(a, c) for a, c in zip(d, comp) if c is not None and a >= "2014-06-01"]); wset = {a for a, _ in wk}
    parts = [{"k": k, "name": names[k], "series": [[a, round(x, 3)] for a, x in zip(d, P[k]) if x is not None and a in wset]} for k in names]
    return {"id": "totalrisk", "title": "Total Market Cap Risk", "kind": "risk", "bands": RISK_BANDS, "freq": "daily",
            "sub": "How stretched the whole crypto market is against its own long-term trend, as a percentile of its history",
            "series": [[a, round(x, 3)] for a, x in wk], "parts": parts,
            "overlay": {"name": "Total market cap ($B)", "log": True, "series": [[a, round(x, 2)] for a, x in weekly([(a, x) for a, x in zip(d, v) if a >= "2014-06-01"])]},
            "desc": "The same idea as Bitcoin Risk, applied to the total value of all crypto. Low scores have been where the market was cheap against its own history; high scores where it was stretched. It says where we are in the cycle, not what happens next.",
            "how": "Two measures, each a percentile of its own past (no look-ahead), smoothed over 7 days: total market cap against its 200-week average and against its log-regression trend. Source: TTM's market history (Coin Metrics and CoinGecko based). Starts mid 2014."}


VOL_BANDS = ["Very calm", "Calm", "Neutral", "Fearful", "Panic"]


def chart_vix(spx):
    r = month_avg(fred("VIXCLS", "1990-01-01"))
    p = pct_expanding([v for _, v in r], 60)
    d = [x[0] for x in r]
    return {"id": "vix", "title": "VIX Fear (Stocks)", "kind": "risk", "bands": VOL_BANDS, "freq": "monthly",
            "sub": "The VIX (expected 30-day S&P 500 volatility), as a percentile of its own history",
            "series": trim(series_of(d, p), "1991-01-01"), "overlay": _spx_ov(spx, "1991-01-01"),
            "extra": {"name": "VIX (monthly average)", "series": [[a, round(b, 2)] for a, b in r if a >= "1991-01-01"]},
            "desc": "The VIX shows how much movement options traders expect in the S&P 500 over the next month. It usually moves the opposite way to stocks: it jumps when prices fall fast and sinks when markets drift up calmly. Very high readings (panic) have often sat close to market lows, and very low readings (complacency) often come before sudden shocks. High score = more fear than usual.",
            "how": "Source: FRED VIXCLS (daily close, monthly average). Score = where the latest reading sits among every reading seen up to that month (0 = calmest ever, 1 = most fearful ever). No look-ahead."}


def deribit_dvol(cur="BTC"):
    import calendar
    end = int(time.time() * 1000)
    start = int(datetime(2021, 3, 1, tzinfo=timezone.utc).timestamp() * 1000)
    rows = {}
    for _ in range(12):
        j = json.loads(fetch(f"https://www.deribit.com/api/v2/public/get_volatility_index_data?currency={cur}&start_timestamp={start}&end_timestamp={end}&resolution=1D", tries=3, timeout=60))
        res = j.get("result") or {}
        for t, o, h, l, c in res.get("data", []):
            rows[datetime.fromtimestamp(t / 1000, timezone.utc).strftime("%Y-%m-%d")] = c
        cont = res.get("continuation")
        if not cont or cont >= end:
            break
        end = cont
    out = sorted(rows.items())
    if len(out) < 200:
        raise ValueError("DVOL: too few rows " + str(len(out)))
    return out


def chart_dvol():
    rows = deribit_dvol("BTC")
    p = pct_expanding([v for _, v in rows], 100)
    d = [x[0] for x in rows]
    btc = {a: b for a, b, *_ in btc_daily()}
    ov = weekly([(a, btc[a]) for a in d if a in btc])
    return {"id": "dvol", "title": "DVOL Fear (Bitcoin)", "kind": "risk", "bands": VOL_BANDS, "freq": "daily",
            "sub": "Deribit's Bitcoin volatility index (crypto's VIX), as a percentile of its own history",
            "series": series_of(d, p), "overlay": {"name": "BTC price", "log": True, "series": [[a, round(v, 2)] for a, v in ov]},
            "extra": {"name": "DVOL (annualised %)", "series": [[a, round(b, 1)] for a, b in rows]},
            "desc": "DVOL is the Bitcoin version of the VIX. It shows how much price movement Bitcoin options traders expect over the next 30 days. It tends to jump in sell-offs and shrink in quiet, steady trends. Extreme highs have often marked capitulation, while long stretches of very low readings have often come before big moves in either direction. High score = more fear than usual.",
            "how": "Source: Deribit public volatility index (daily close, since March 2021). Score = where the latest reading sits among every reading seen up to that day (0 = calmest, 1 = most fearful). It only has about five years of history, so extremes are judged against that window. No look-ahead."}


def chart_fng():
    """Crypto Fear & Greed index (alternative.me, daily since Feb 2018) as a 0-1 score, with BTC daily price as the overlay the page colours by it."""
    j = json.loads(fetch("https://api.alternative.me/fng/?limit=0&format=json", tries=3, timeout=90))
    rows = {}
    for r in j.get("data", []):
        try:
            rows[datetime.fromtimestamp(int(r["timestamp"]), timezone.utc).strftime("%Y-%m-%d")] = int(r["value"])
        except (KeyError, ValueError, TypeError):
            pass
    rows = sorted(rows.items())
    if len(rows) < 1500:
        raise ValueError("Fear & Greed: too few rows " + str(len(rows)))
    d = [a for a, _ in rows]
    btc = {a: b for a, b, *_ in btc_daily()}
    ov = [(a, btc[a]) for a in d if a in btc]
    return {"id": "fng", "title": "Bitcoin Price by Fear & Greed", "kind": "risk", "bands": ["Extreme fear", "Fear", "Neutral", "Greed", "Extreme greed"], "freq": "daily", "priceColor": True,
            "sub": "Bitcoin's price, coloured by the daily Crypto Fear & Greed index (0 = extreme fear, 100 = extreme greed)",
            "series": [[a, round(v / 100, 2)] for a, v in rows], "overlay": {"name": "BTC price", "log": True, "series": [[a, round(v, 2)] for a, v in ov]},
            "extra": {"name": "Fear & Greed index", "series": [[a, v] for a, v in rows]},
            "desc": "The Fear & Greed index blends volatility, momentum, social activity, dominance and trends into one daily number from 0 to 100. The price line takes the colour of that day's reading: green when the market is fearful, through to red when it is greedy. Deep fear has often shown up near bear-market lows, and long runs of greed near tops, but it can stay extreme for weeks and is not a timing signal.",
            "how": "Source: alternative.me Crypto Fear & Greed index (daily, since February 2018) and Bitcoin daily closes from Coin Metrics. Score = index / 100. Colours follow the other TTM risk charts: green = low (fear), red = high (greed). Bands are the index in fifths, so they differ slightly from alternative.me's own labels."}


HALVING = date(2024, 4, 20)
BP_BAND = 1.10  # "near or below the Balanced Price" = price at or under 110% of it


def load_balanced(out_dir):
    """TTM's own Balanced Price series ([date, value]) built by update_realized.py; no outside key needed."""
    try:
        return [(a, float(v)) for a, v in json.load(open(os.path.join(out_dir, "btc_realized.json"))).get("balanced", [])]
    except Exception:  # noqa
        return []


def compute_cycle(by_id, out_dir, live_px=None, backtest=None):
    """Combine the long-term cycle indicators into 'low zone' and 'top risk' votes and decide when a TTM-wide push is due.
    live_px: the latest BTC price (from --live runs). Price-based votes then use it against the latest daily bands,
    realised price and Balanced Price; the daily-only measures (Puell, TTM Risk) keep their last daily value."""
    def last(cid):
        c = by_id.get(cid) or {}
        if c.get("series"):
            return c["series"][-1]
        return None
    lr = by_id.get("logreg") or {}
    lines = {l["n"]: l["s"] for l in lr.get("lines", [])}
    px_rows = lines.get("BTC price") or []
    if not px_rows:
        raise ValueError("no BTC price in logreg")
    data_day, px = px_rows[-1]
    today = data_day
    if live_px:
        px, today = float(live_px), datetime.now(timezone.utc).date().isoformat()
    def band(n):
        for d, v in lines.get(n, []):
            if d == data_day:
                return v
        return None
    p1, m1, tr = band("+1σ"), band("-1σ"), band("Trend")
    try:
        rz = json.load(open(os.path.join(out_dir, "btc_realized.json")))
        realized = float(rz["realized"])
    except Exception:  # noqa
        realized = None
    mvrv = px / realized if realized else None
    risk, puell, tot = last("btcrisk"), last("puell"), last("totalrisk")
    bal = load_balanced(out_dir)
    bal = bal[-1][1] if bal and (date.fromisoformat(today) - date.fromisoformat(bal[-1][0])).days <= 14 else None
    since_halv = (date.fromisoformat(today) - HALVING).days / 30.44
    post = [(v, d) for d, v in px_rows if d >= HALVING.isoformat()]
    top_v, top_d = max(post) if post else (None, None)
    since_top = (date.fromisoformat(today) - date.fromisoformat(top_d)).days / 30.44 if top_d else None
    def vote(k, name, on, detail, short=None):
        return {"k": k, "name": name, "on": bool(on), "detail": detail, "short": short or name}
    low = [
        vote("lr", "Below the −1σ regression band", m1 is not None and px < m1, f"price ${px:,.0f} vs band ${m1:,.0f}" if m1 else "no data", "Regression Band"),
        vote("rp", "Below realised price", realized is not None and px < realized, f"price ${px:,.0f} vs realised ${realized:,.0f}" if realized else "no data", "Realised Price"),
        vote("pu", "Puell multiple below 0.5 (miner stress)", puell is not None and puell[1] < 0.5, f"Puell {puell[1]:.2f}" if puell else "no data", "Puell Multiple"),
        vote("rk", "TTM Bitcoin Risk below 0.20", risk is not None and risk[1] < 0.20, f"score {risk[1]:.2f}" if risk else "no data", "TTM Bitcoin Risk"),
        vote("tm", "11 to 15 months after the cycle high", since_top is not None and 11 <= since_top <= 15, f"{since_top:.1f} months since the high" if since_top is not None else "no data", f"{since_top:.0f} months after ATH" if since_top is not None else None),
        vote("bp", "Price within 10% of, or below, the Balanced Price", bal is not None and px <= bal * BP_BAND, f"price ${px:,.0f} vs Balanced ${bal:,.0f}" if bal else "no data", "Balanced Price"),
    ]
    top = [
        vote("lr", "Above the +1σ regression band", p1 is not None and px > p1, f"price ${px:,.0f} vs band ${p1:,.0f}" if p1 else "no data", "Regression Band"),
        vote("mv", "MVRV above 3.5 (price vs realised price)", mvrv is not None and mvrv > 3.5, f"MVRV {mvrv:.2f}" if mvrv else "no data", "MVRV"),
        vote("pu", "Puell multiple above 4 (miner euphoria)", puell is not None and puell[1] > 4, f"Puell {puell[1]:.2f}" if puell else "no data", "Puell Multiple"),
        vote("rk", "TTM Bitcoin Risk above 0.80", risk is not None and risk[1] > 0.80, f"score {risk[1]:.2f}" if risk else "no data", "TTM Bitcoin Risk"),
        vote("tm", "12 to 18 months after a halving", 12 <= since_halv <= 18, f"{since_halv:.1f} months since the halving", f"{since_halv:.0f} months after halving"),
        vote("tt", "TTM Total Market Risk above 0.80", tot is not None and tot[1] > 0.80, f"score {tot[1]:.2f}" if tot else "no data", "TTM Total Market Risk"),
    ]
    path = os.path.join(out_dir, "cycle_signals.json")
    try:
        old = json.load(open(path))
    except Exception:  # noqa
        old = {}
    def lvl(n):
        return 4 if n >= 5 else 3 if n == 4 else 2 if n == 3 else 1 if n == 2 else 0
    NAMES = {0: "None", 1: "Watch", 2: "Building", 3: "Strong", 4: "Extreme"}
    res, events = {}, list(old.get("events", []))
    for side, votes, icon, head in (("low", low, "🟢", "low zone"), ("top", top, "🔴", "top risk")):
        n = sum(1 for v in votes if v["on"]); lv = lvl(n)
        st = (old.get("state") or {}).get(side) or {}
        prev, last_ev, last_lv = int(st.get("level", 0)), st.get("last_event"), int(st.get("last_level", 0))
        days = (date.fromisoformat(today) - date.fromisoformat(last_ev)).days if last_ev else 9999
        fire = lv >= 1 and lv > prev and (days >= 30 or lv > last_lv)
        ns = {"level": lv, "last_event": last_ev, "last_level": last_lv}
        if fire:
            ids = f"{side}-{lv}-{today}"
            on = ", ".join(v["short"] for v in votes if v["on"])
            off = ", ".join(("Cycle timing" if v["k"] == "tm" else v["short"]) for v in votes if not v["on"])
            events.append({"id": ids, "side": side, "level": NAMES[lv], "at": today, "title": f"{icon} BTC cycle {head}: {NAMES[lv]} · {round(n / len(votes) * 100)}%", "body": f"{n} of {len(votes)} signals active: {on}" + (f" · Not yet: {off}" if off else "")})
            ns.update({"last_event": today, "last_level": lv})
        res[side] = {"n": n, "of": len(votes), "pct": round(n / len(votes) * 100), "level": NAMES[lv], "votes": votes, "state": ns}
    out = {"generated_at": datetime.now(timezone.utc).isoformat(), "as_of": today, "price": round(px, 2), "price_live": bool(live_px), "price_at": datetime.now(timezone.utc).isoformat() if live_px else None, "realized": realized, "cycle_high": {"price": top_v, "date": top_d}, "months_since_halving": round(since_halv, 1),
           "low": {k: v for k, v in res["low"].items() if k != "state"}, "top": {k: v for k, v in res["top"].items() if k != "state"},
           "state": {"low": res["low"]["state"], "top": res["top"]["state"]}, "events": events[-12:], "backtest": backtest if backtest is not None else _safe_bt(by_id)}
    json.dump(out, open(path, "w"), indent=1, ensure_ascii=False)
    return out


BT_EVENTS = [  # side, search window start, end, extreme
    ("low", "2014-12-01", "2015-03-01", "min"), ("low", "2018-11-01", "2019-02-01", "min"), ("low", "2022-10-15", "2023-01-15", "min"),
    ("high", "2013-11-15", "2014-01-15", "max"), ("high", "2017-11-20", "2018-01-10", "max"), ("high", "2021-03-20", "2021-05-10", "max"),
    ("high", "2021-10-20", "2021-12-10", "max"), ("high", "2025-09-15", "2025-11-15", "max"),
]
BT_HALVINGS = [date(2012, 11, 28), date(2016, 7, 9), date(2020, 5, 11), date(2024, 4, 20)]
BT_WINDOW = 120  # days either side of a cycle low or high in which a signal counts as "around" it


def compute_backtest(by_id):
    """Replays the same yes/no signals on past history to show which ones were on at each cycle low and high.
    Realised price / MVRV have no history in this data, so they are listed as untested."""
    import bisect
    lr = by_id.get("logreg") or {}
    lines = {l["n"]: l["s"] for l in lr.get("lines", [])}
    px = lines.get("BTC price") or []
    if len(px) < 200:
        return None
    def mk(rows):
        rows = [(a, v) for a, v in (rows or [])]
        return [a for a, _ in rows], [v for _, v in rows]
    S = {"p1": mk(lines.get("+1σ")), "m1": mk(lines.get("-1σ")), "rk": mk((by_id.get("btcrisk") or {}).get("series")),
         "tt": mk((by_id.get("totalrisk") or {}).get("series")), "pu": mk((by_id.get("puell") or {}).get("series")),
         "bp": mk(load_balanced(ROOT))}
    def asof(k, dt):
        ks, vs = S[k]
        i = bisect.bisect_right(ks, dt) - 1
        if i < 0 or (date.fromisoformat(dt) - date.fromisoformat(ks[i])).days > 10:
            return None
        return vs[i]
    dates = [a for a, _ in px]
    pxd = dict(px)
    # running high since the latest halving
    runmax = {}
    for hv in BT_HALVINGS:
        best = None
        for a, v in px:
            if a < hv.isoformat():
                continue
            if best is None or v > best[0]:
                best = (v, a)
            runmax[(hv, a)] = best[1]
    def lasthalv(D):
        h = [x for x in BT_HALVINGS if x <= D]
        return h[-1] if h else None
    LOWN = ["Regression Band", "Puell Multiple", "TTM Bitcoin Risk", "Cycle timing", "Balanced Price"]
    HIGHN = ["Regression Band", "Puell Multiple", "TTM Bitcoin Risk", "Cycle timing", "TTM Total Market Risk"]
    cache = {}
    def sig(dt):
        if dt in cache:
            return cache[dt]
        D, p = date.fromisoformat(dt), pxd[dt]
        hv = lasthalv(D)
        m1, p1, rk, tt, pu, bp = asof("m1", dt), asof("p1", dt), asof("rk", dt), asof("tt", dt), asof("pu", dt), asof("bp", dt)
        topd = runmax.get((hv, dt)) if hv else None
        since_top = (D - date.fromisoformat(topd)).days / 30.44 if topd else None
        sh = (D - hv).days / 30.44 if hv else None
        n = lambda c, v: None if v is None else bool(c(v))
        low = [n(lambda v: p < v, m1), n(lambda v: v < 0.5, pu), n(lambda v: v < 0.20, rk), n(lambda v: 11 <= v <= 15, since_top), n(lambda v: p <= v * BP_BAND, bp)]
        high = [n(lambda v: p > v, p1), n(lambda v: v > 4, pu), n(lambda v: v > 0.80, rk), n(lambda v: 12 <= v <= 18, sh), n(lambda v: v > 0.80, tt)]
        cache[dt] = (low, high)
        return cache[dt]
    cnt = lambda arr: (sum(1 for x in arr if x), sum(1 for x in arr if x is not None))
    events, xs = [], {"low": [], "high": []}
    for side, a0, a1, fn in BT_EVENTS:
        w = [(v, a) for a, v in px if a0 <= a <= a1]
        if not w:
            continue
        v, dt = (min(w) if fn == "min" else max(w))
        names, k = (LOWN, 0) if side == "low" else (HIGHN, 1)
        cur = sig(dt)[k]
        D = date.fromisoformat(dt)
        win = [x for x in dates if abs((date.fromisoformat(x) - D).days) <= BT_WINDOW]
        sg = []
        for i, nm in enumerate(names):
            hits = [x for x in win if sig(x)[k][i]]
            sg.append({"s": nm, "on": cur[i], "first": (date.fromisoformat(hits[0]) - D).days if hits else None, "last": (date.fromisoformat(hits[-1]) - D).days if hits else None})
        n_on, n_of = cnt(cur)
        events.append({"side": side, "date": dt, "price": round(v, 2), "n": n_on, "of": n_of, "signals": sg})
        xs[side].append(D)
    rates, mxo = {}, {}
    for side, k, names in (("low", 0, LOWN), ("high", 1, HIGHN)):
        tot, bad, mx = [0] * 5, [0] * 5, (0, None)
        for x in dates:
            near = any(abs((date.fromisoformat(x) - e).days) <= BT_WINDOW for e in xs[side])
            arr = sig(x)[k]
            for i, v in enumerate(arr):
                if v is None:
                    continue
                tot[i] += 1
                if v and not near:
                    bad[i] += 1
            if not near and cnt(arr)[0] > mx[0]:
                mx = (cnt(arr)[0], x)
        rates[side] = {nm: [bad[i], tot[i]] for i, nm in enumerate(names)}
        mxo[side] = {"n": mx[0], "date": mx[1]}
    series, last = [], None
    for a, v in px:
        if a < "2012-01-01":
            continue
        if last and (date.fromisoformat(a) - last).days < 7:
            continue
        last = date.fromisoformat(a)
        lo, hi = sig(a)
        ln, lof = cnt(lo)
        hn, hof = cnt(hi)
        series.append([a, round(v, 2), ln, lof, hn, hof])
    # use the exact turning-point days so the chart hover always matches the table rows
    evd = {e["date"] for e in events}
    series = [r for r in series if all(abs((date.fromisoformat(r[0]) - date.fromisoformat(d)).days) > 3 for d in evd)]
    for a, v in px:
        if a in evd:
            lo, hi = sig(a)
            (ln, lof), (hn, hof) = cnt(lo), cnt(hi)
            series.append([a, round(v, 2), ln, lof, hn, hof])
    series.sort()
    return {"events": events, "series": series, "rates": rates, "max_outside": mxo, "window_days": BT_WINDOW,
            "untested": ["Realised Price", "MVRV"], "from": series[0][0] if series else None}


def _safe_bt(by_id):
    try:
        return compute_backtest(by_id)
    except Exception as e:  # noqa
        STATUS["backtest"] = "failed: " + str(e)[:150]
        return None


def live_btc():
    """Latest BTC/USD spot from public tickers (first that answers)."""
    for url, pick in (("https://www.okx.com/api/v5/market/ticker?instId=BTC-USDT", lambda j: j["data"][0]["last"]),
                      ("https://api.coinbase.com/v2/prices/BTC-USD/spot", lambda j: j["data"]["amount"]),
                      ("https://api.kraken.com/0/public/Ticker?pair=XBTUSD", lambda j: list(j["result"].values())[0]["c"][0])):
        try:
            v = float(pick(json.loads(fetch(url, tries=2, timeout=20))))
            if v > 1000:
                return v
        except Exception as e:  # noqa
            print("ticker failed", url[:50], type(e).__name__)
    return None


def main_live():
    """Fast run (every 30 min): re-score the cycle signals with the live BTC price, using the charts from the last full run."""
    try:
        charts = json.load(open(os.path.join(ROOT, "risk_data.json"))).get("charts", [])
        old = json.load(open(os.path.join(ROOT, "cycle_signals.json")))
    except Exception as e:  # noqa
        print("no previous data, skipping", e); return
    px = live_btc()
    if not px:
        print("no live price, keeping the file"); return
    cyc = compute_cycle({c["id"]: c for c in charts}, ROOT, live_px=px, backtest=old.get("backtest"))
    print(f"live ${px:,.0f}: low {cyc['low']['n']}/{cyc['low']['of']} top {cyc['top']['n']}/{cyc['top']['of']}")


def main():
    out_path = os.path.join(ROOT, "risk_data.json")
    old = {}
    try:
        old = {c["id"]: c for c in json.load(open(out_path)).get("charts", [])}
    except Exception:  # noqa
        pass
    spx = sp500()
    new = {}
    for name, fn in (("liquidity", lambda: [chart_liquidity(spx)]), ("credit", lambda: [chart_credit(spx)]), ("curve", lambda: [chart_curve(spx)]), ("employment", lambda: [chart_employment(spx)]), ("production", lambda: [chart_production(spx)]), ("gdp", lambda: [chart_gdp(spx)]), ("total", lambda: [chart_total()]), ("vix", lambda: [chart_vix(spx)]), ("dvol", lambda: [chart_dvol()]), ("fng", lambda: [chart_fng()]), ("btc", lambda: chart_btc(btc_daily()))):
        try:
            for c in fn():
                new[c["id"]] = c
            STATUS[name] = "ok"
        except Exception as e:  # noqa
            STATUS[name] = "failed: " + str(e)[:150]
    order = ["liquidity", "credit", "curve", "employment", "production", "gdp", "btcrisk", "totalrisk", "logreg", "puell", "vix", "dvol", "fng"]
    charts = []
    for k in order:
        c = new.get(k) or old.get(k)
        if c:
            if k not in new:
                c["stale"] = True
            c["latest"] = (c.get("series") or [None])[-1] if c.get("series") else (c["lines"][0]["s"][-1] if c.get("lines") else None)
            lt = c.get("latest")
            if lt and c.get("freq") == "daily" and (date.today() - date.fromisoformat(lt[0])).days > 45:
                c["lag"] = lt[0]
            else:
                c.pop("lag", None)
            charts.append(c)
    if not charts:
        print("nothing built, keeping the old file", STATUS)
        raise SystemExit(0)
    json.dump({"generated_at": datetime.now(timezone.utc).isoformat(), "charts": charts}, open(out_path, "w"), separators=(",", ":"))
    try:
        cyc = compute_cycle({c["id"]: c for c in charts}, ROOT, live_px=live_btc())
        STATUS["cycle"] = f"ok low {cyc['low']['n']}/{cyc['low']['of']} top {cyc['top']['n']}/{cyc['top']['of']}"
    except Exception as e:  # noqa
        STATUS["cycle"] = "failed: " + str(e)[:150]
    json.dump({"generated_at": datetime.now(timezone.utc).isoformat(), "status": STATUS}, open(os.path.join(ROOT, "risk_data_status.json"), "w"), indent=1)
    print(json.dumps(STATUS, indent=1), "size", os.path.getsize(out_path))


if __name__ == "__main__":
    import sys
    main_live() if "--live" in sys.argv else main()
# refreshed after market history extension
