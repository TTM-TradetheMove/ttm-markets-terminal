#!/usr/bin/env python3
"""Stock ticker list for TTM LENS -> stock_list.json  {asof, us:[[sym,name,mcap,sector]], au:[[code,name,mcap,sector]]}
US comes from screener_us.json (rebuilt nightly by the screener job). ASX comes from the ASX company directory (markitdigital).
If the ASX download fails, the last good ASX list is kept."""
import csv, html, io, json, os, re, time, urllib.request
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "stock_list.json")
H = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36", "Origin": "https://www.asx.com.au", "Referer": "https://www.asx.com.au/"}
def clean(n):
    n = re.sub(r"\s+(Common Stock|Class [A-Z] Common Stock|Ordinary Shares?|American Depositary Shares?.*|Inc\.?|Corporation|Corp\.?)$", "", n or "", flags=re.I)
    return n.strip()[:48]
ETF_US = [["IBIT", "iShares Bitcoin Trust"], ["FBTC", "Fidelity Wise Origin Bitcoin"], ["ARKB", "ARK 21Shares Bitcoin"], ["BITB", "Bitwise Bitcoin ETF"], ["GBTC", "Grayscale Bitcoin Trust"], ["HODL", "VanEck Bitcoin ETF"], ["ETHA", "iShares Ethereum Trust"], ["FETH", "Fidelity Ethereum Fund"], ["ETHE", "Grayscale Ethereum Trust"], ["BITO", "ProShares Bitcoin Strategy"], ["SPY", "SPDR S&P 500 ETF"], ["VOO", "Vanguard S&P 500 ETF"], ["VTI", "Vanguard Total Market ETF"], ["QQQ", "Invesco QQQ (Nasdaq 100)"], ["IWM", "iShares Russell 2000"], ["DIA", "SPDR Dow Jones ETF"], ["GLD", "SPDR Gold Shares"], ["IAU", "iShares Gold Trust"], ["SLV", "iShares Silver Trust"], ["TLT", "iShares 20+ Year Treasury"], ["COPX", "Global X Copper Miners"], ["URA", "Global X Uranium ETF"], ["GDX", "VanEck Gold Miners"], ["SMH", "VanEck Semiconductor ETF"]]
ETF_AU = [["VAS", "Vanguard Australian Shares ETF"], ["VGS", "Vanguard MSCI Intl Shares ETF"], ["VTS", "Vanguard US Total Market ETF"], ["NDQ", "BetaShares Nasdaq 100 ETF"], ["IVV", "iShares S&P 500 ETF"], ["A200", "BetaShares Australia 200 ETF"], ["IOZ", "iShares Core S&P/ASX 200 ETF"], ["STW", "SPDR S&P/ASX 200 Fund"], ["ETHI", "BetaShares Global Sustainability Leaders"], ["QAU", "BetaShares Gold Bullion ETF (AUD hedged)"], ["GOLD", "Global X Physical Gold"], ["MVW", "VanEck Australian Equal Weight ETF"], ["IBIT", "iShares Bitcoin ETF"], ["VBTC", "VanEck Bitcoin ETF"], ["QBTC", "BetaShares Bitcoin ETF"], ["BTXX", "DigitalX Bitcoin ETF"], ["EBTC", "Global X 21Shares Bitcoin ETF"], ["IBTC", "Monochrome Bitcoin ETF"], ["EETH", "Global X 21Shares Ethereum ETF"], ["QETH", "BetaShares Ethereum ETF"],
          ["ETPMAG", "Global X Physical Silver"], ["PMGOLD", "Perth Mint Gold"], ["NUGG", "VanEck Gold Bullion ETF"], ["GLDN", "iShares Physical Gold ETF"], ["ETPMPT", "Global X Physical Platinum"], ["ETPMPD", "Global X Physical Palladium"], ["ETPMPM", "Global X Physical Precious Metals Basket"], ["WIRE", "Global X Copper Miners ETF"], ["SLVM", "Global X Silver Miners ETF"], ["GDX", "VanEck Gold Miners ETF"], ["MNRS", "BetaShares Global Gold Miners ETF"]]
ETP_URL = "https://www.asx.com.au/markets/trade-our-cash-market/asx-investment-products-directory/etps"
def parse_etps(page):
    """[[code, name]] from the tables on the ASX ETP directory page (columns: ASX code, type, fund name)."""
    out, seen = [], set()
    for tr in re.findall(r"<tr\b.*?</tr>", page, flags=re.S | re.I):
        c = [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", x)).replace("\u200b", "")).strip() for x in re.findall(r"<t[dh]\b[^>]*>(.*?)</t[dh]>", tr, flags=re.S | re.I)]
        if len(c) < 3: continue
        code = c[0].upper()
        if re.fullmatch(r"(?=.*[A-Z])[A-Z0-9]{3,6}", code) and re.fullmatch(r"[A-Z]{2,4}", c[1]) and c[2] and code not in seen:
            seen.add(code); out.append([code, c[2][:48]])
    return out
old = {}
try: old = json.load(open(OUT))
except Exception: pass
us = []
try:
    rows = json.load(open(os.path.join(ROOT, "screener_us.json")))["rows"]
    seen = set()
    for r in sorted(rows, key=lambda r: -(r.get("mc") or 0))[:3000]:
        s = (r.get("s") or "").upper().replace("/", "-").replace(".", "-")
        if s and s not in seen and re.fullmatch(r"[A-Z0-9\-]{1,10}", s):
            seen.add(s); us.append([s, clean(r.get("n")), int(r.get("mc") or 0), (r.get("sec") or "").strip()])
except Exception as e:
    print("US list failed:", e); us = old.get("us", [])
au = []
try:
    req = urllib.request.Request("https://asx.api.markitdigital.com/asx-research/1.0/companies/directory/file", headers=H)
    txt = urllib.request.urlopen(req, timeout=40).read().decode("utf-8", "replace")
    for r in csv.DictReader(io.StringIO(txt)):
        code = (r.get("ASX code") or "").strip().upper()
        if re.fullmatch(r"[A-Z0-9]{2,5}", code):
            try: mc = int(float(r.get("Market Cap") or 0))
            except Exception: mc = 0
            ik = next((k for k in r if k and "industry" in k.lower()), None)
            au.append([code, clean((r.get("Company name") or "").title()), mc, ((r.get(ik) if ik else "") or "").strip().title().replace(" And ", " & ")])
    au.sort(key=lambda x: -x[2])
except Exception as e:
    print("ASX list failed:", e); au = old.get("au", [])
# Every ASX ETF comes from the ASX ETP directory page. If it fails or looks cut short, last night's ETFs are kept.
etf_au = [[x[0], x[1]] for x in old.get("au", []) if len(x) > 3 and x[3] == "ETFs"]
try:
    page = urllib.request.urlopen(urllib.request.Request(ETP_URL, headers=H), timeout=40).read().decode("utf-8", "replace")
    got = parse_etps(page)
    print("ASX ETPs found:", len(got))
    if len(got) >= 250: etf_au = got
    else: print("ASX ETP page looks incomplete, keeping the last good ETFs")
except Exception as e:
    print("ASX ETP list failed:", e)
codes = {x[0] for x in etf_au}
etf_au += [x for x in ETF_AU if x[0] not in codes]
au = [x for x in au if x[3] != "ETFs" and x[0] not in {e[0] for e in etf_au}]   # a fund in both files is shown once, under ETFs
# ETFs are not in the screener or the ASX company directory, so they are added here (LENS charts any symbol Yahoo carries)
for lst, etfs in ((us, ETF_US), (au, etf_au)):
    have = {x[0] for x in lst}
    lst.extend([s_, n_, 0, "ETFs"] for s_, n_ in etfs if s_ not in have)
json.dump({"asof": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "us": us, "au": au}, open(OUT, "w"), separators=(",", ":"))
print("us", len(us), "au", len(au))
