#!/usr/bin/env python3
"""Stock ticker list for TTM LENS -> stock_list.json  {asof, us:[[sym,name,mcap,sector]], au:[[code,name,mcap,sector]]}
US comes from screener_us.json (rebuilt nightly by the screener job). ASX comes from the ASX company directory (markitdigital).
If the ASX download fails, the last good ASX list is kept."""
import csv, io, json, os, re, time, urllib.request, zipfile
import xml.etree.ElementTree as ET
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "stock_list.json")
H = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36", "Origin": "https://www.asx.com.au", "Referer": "https://www.asx.com.au/"}
def clean(n):
    n = re.sub(r"\s+(Common Stock|Class [A-Z] Common Stock|Ordinary Shares?|American Depositary Shares?.*|Inc\.?|Corporation|Corp\.?)$", "", n or "", flags=re.I)
    return n.strip()[:48]
ETF_US = [["IBIT", "iShares Bitcoin Trust"], ["FBTC", "Fidelity Wise Origin Bitcoin"], ["ARKB", "ARK 21Shares Bitcoin"], ["BITB", "Bitwise Bitcoin ETF"], ["GBTC", "Grayscale Bitcoin Trust"], ["HODL", "VanEck Bitcoin ETF"], ["ETHA", "iShares Ethereum Trust"], ["FETH", "Fidelity Ethereum Fund"], ["ETHE", "Grayscale Ethereum Trust"], ["BITO", "ProShares Bitcoin Strategy"], ["SPY", "SPDR S&P 500 ETF"], ["VOO", "Vanguard S&P 500 ETF"], ["VTI", "Vanguard Total Market ETF"], ["QQQ", "Invesco QQQ (Nasdaq 100)"], ["IWM", "iShares Russell 2000"], ["DIA", "SPDR Dow Jones ETF"], ["GLD", "SPDR Gold Shares"], ["IAU", "iShares Gold Trust"], ["SLV", "iShares Silver Trust"], ["TLT", "iShares 20+ Year Treasury"], ["COPX", "Global X Copper Miners"], ["URA", "Global X Uranium ETF"], ["GDX", "VanEck Gold Miners"], ["SMH", "VanEck Semiconductor ETF"]]
ETF_AU = [["VAS", "Vanguard Australian Shares ETF"], ["VGS", "Vanguard MSCI Intl Shares ETF"], ["VTS", "Vanguard US Total Market ETF"], ["NDQ", "BetaShares Nasdaq 100 ETF"], ["IVV", "iShares S&P 500 ETF"], ["A200", "BetaShares Australia 200 ETF"], ["IOZ", "iShares Core S&P/ASX 200 ETF"], ["STW", "SPDR S&P/ASX 200 Fund"], ["ETHI", "BetaShares Global Sustainability Leaders"], ["QAU", "BetaShares Gold Bullion ETF (AUD hedged)"], ["GOLD", "Global X Physical Gold"], ["MVW", "VanEck Australian Equal Weight ETF"], ["IBIT", "iShares Bitcoin ETF"], ["VBTC", "VanEck Bitcoin ETF"], ["QBTC", "BetaShares Bitcoin ETF"], ["BTXX", "DigitalX Bitcoin ETF"], ["EBTC", "Global X 21Shares Bitcoin ETF"], ["IBTC", "Monochrome Bitcoin ETF"], ["EETH", "Global X 21Shares Ethereum ETF"], ["QETH", "BetaShares Ethereum ETF"]]
ETF_AU2 = [["ETPMAG", "Global X Physical Silver"], ["PMGOLD", "Perth Mint Gold"], ["NUGG", "VanEck Gold Bullion ETF"], ["GLDN", "iShares Physical Gold ETF"], ["ETPMPT", "Global X Physical Platinum"], ["ETPMPD", "Global X Physical Palladium"], ["ETPMPM", "Global X Physical Precious Metals Basket"], ["WIRE", "Global X Copper Miners ETF"], ["SLVM", "Global X Silver Miners ETF"], ["GDX", "VanEck Gold Miners ETF"], ["MNRS", "BetaShares Global Gold Miners ETF"]]
ETP_PAGE = "https://www.asx.com.au/issuers/investment-products/asx-investment-products-monthly-report"
ETP_DIR = "https://www.asx.com.au/content/dam/asx/issuers/asx-investment-products-reports/"
def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=H), timeout=60).read()
def xlsx_rows(blob):
    """Yields (sheet name, [cell text by column]) for every row of an .xlsx, standard library only."""
    z = zipfile.ZipFile(io.BytesIO(blob)); tag = lambda e: e.tag.rsplit("}", 1)[-1]
    text = lambda e: "".join(t.text or "" for t in e.iter() if tag(t) == "t")
    ss = [text(e) for e in ET.fromstring(z.read("xl/sharedStrings.xml")) if tag(e) == "si"] if "xl/sharedStrings.xml" in z.namelist() else []
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    for sh in (e for e in ET.fromstring(z.read("xl/workbook.xml")).iter() if tag(e) == "sheet"):
        t = rels.get(next((v for k, v in sh.attrib.items() if k.endswith("}id")), ""), "") or ""
        path = t.lstrip("/") if t.startswith("/") else "xl/" + t
        if path not in z.namelist() or "worksheet" not in path: continue
        for row in (e for e in ET.fromstring(z.read(path)).iter() if tag(e) == "row"):
            out = []
            for c in row:
                n = 0
                for ch in re.match(r"[A-Z]*", c.get("r") or "").group(): n = n * 26 + ord(ch) - 64
                while len(out) < (n or len(out) + 1): out.append("")
                v = next((x for x in c if tag(x) == "v"), None); k = c.get("t")
                val = text(c) if k == "inlineStr" else (v.text or "" if v is not None else "")
                out[-1] = re.sub(r"\s+", " ", ss[int(val)] if k == "s" and val else val).strip()
            yield sh.get("name"), out
def parse_etps(blob):
    """[[code, name, category]] of the exchange traded products in the monthly report: tables with an 'ASX Code' and a 'Type' column, ETP types only (listed companies, trusts and unlisted mFunds are skipped)."""
    out, seen, head, cur, types, cat = [], set(), None, None, {}, ""
    for sheet, r in xlsx_rows(blob):
        if sheet != cur: cur, head, cat = sheet, None, ""
        low = [x.lower() for x in r]
        if "asx code" in low and "type" in low:
            nm = next((k for k, x in enumerate(low) if "name" in x), None)
            head = (low.index("asx code"), low.index("type"), nm); print("ETP table on sheet", sheet, r[:6]); continue
        if not head or len(r) <= max(head[0], head[1], head[2] or 0): continue
        code, ty, name = r[head[0]].upper(), r[head[1]].upper(), r[head[2]] if head[2] is not None else ""
        if not ty:   # a heading row such as "Equity - Global Sectors": the category of the funds below it
            if re.match(r"[A-Za-z]", r[head[0]]) and len(r[head[0]]) < 50: cat = r[head[0]]
            continue
        types.setdefault(sheet, {}).setdefault(ty, []).append(code)
        if ty in ETP_TYPES and re.fullmatch(r"(?=.*[A-Z])[A-Z0-9]{3,6}", code) and code not in seen:
            seen.add(code); out.append([code, (name or code)[:48], cat])
    for sh, d in types.items(): print("types on", sh + ":", {k: (len(v), v[:8]) for k, v in d.items()})
    n = {}
    for x in out: n[x[2]] = n.get(x[2], 0) + 1
    print("categories:", n)
    return out
ETP_TYPES = {"ETF", "MF", "SP", "ETC", "ETMF", "ACTIVE", "ETP", "COMPLEX"}
def etp_report():
    """The newest monthly report that can be downloaded."""
    urls = []
    try:
        urls = [u if u.startswith("http") else "https://www.asx.com.au" + u for u in re.findall(r'["\']([^"\']*asx-investment-products-[^"\']*\.xlsx)', get(ETP_PAGE).decode("utf-8", "replace"))]
    except Exception as e: print("ETP report page failed:", e)
    y, m = time.gmtime()[:2]
    for _ in range(3):   # the usual file names, in case the page changes
        m -= 1
        if m == 0: y, m = y - 1, 12
        for a in dict.fromkeys((time.strftime("%b", (y, m, 1, 0, 0, 0, 0, 1, 0)).lower(), time.strftime("%B", (y, m, 1, 0, 0, 0, 0, 1, 0)).lower())):
            urls.append(f"{ETP_DIR}{y}/excel/asx-investment-products-{a}-{y}-abs.xlsx")
    for u in list(dict.fromkeys(urls))[:8]:
        try: b = get(u); print("ETP report:", u, len(b)); return b
        except Exception as e: print("ETP report not available:", u, e)
    raise RuntimeError("no monthly report could be downloaded")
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
# Every ASX ETF comes from the ASX monthly investment products report. If it fails or looks cut short, last night's ETFs are kept.
etf_au = [[x[0], x[1], x[4] if len(x) > 4 else ""] for x in old.get("au", []) + old.get("auf", []) if len(x) > 3 and x[3] == "ETFs"]
try:
    got = parse_etps(etp_report())
    print("ASX ETPs found:", len(got))
    if len(got) >= 250: etf_au = got
    else: print("ASX ETP report looks incomplete, keeping the last good ETFs")
except Exception as e:
    print("ASX ETP list failed:", e)
codes = {x[0] for x in etf_au}
print("added by hand:", [x[0] for x in ETF_AU + ETF_AU2 if x[0] not in codes])
etf_au += [[x[0], x[1], "Crypto Assets" if re.search("bitcoin|ethereum", x[1], re.I) else ""] for x in ETF_AU + ETF_AU2 if x[0] not in codes]
base = {x[0] for x in ETF_AU}
au = [x for x in au if x[3] != "ETFs"]
have_au = {x[0] for x in au}
cats = {c: k for c, n, k in etf_au}
auf = [[c, n, 0, "ETFs", k] for c, n, k in etf_au if c not in base and c not in have_au]   # the rest of the ASX ETFs, kept apart: LENS only shows them to the accounts allowed in ttmcharts.js (AX_WHO)
# ETFs are not in the screener or the ASX company directory, so they are added here (LENS charts any symbol Yahoo carries)
for lst, etfs in ((us, ETF_US), (au, ETF_AU)):
    have = {x[0] for x in lst}
    lst.extend([s_, n_, 0, "ETFs"] + ([cats.get(s_, "")] if lst is au else []) for s_, n_ in etfs if s_ not in have)
json.dump({"asof": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "us": us, "au": au, "auf": auf}, open(OUT, "w"), separators=(",", ":"))
print("us", len(us), "au", len(au), "extra ASX ETFs", len(auf))
