"""Regenerates scripts/scheduled_events.json: official release dates that the live feeds sometimes miss.

update_calendar.py merges these in ONLY where the feeds do not already have the event, so the calendar always shows
central bank decisions and the big US data releases for the next few months, even when the ForexFactory month pages
(Cloudflare) or the month-ahead API are unavailable.

Sources (checked 3 Dec 2026): federalreserve.gov FOMC calendars (revised 2027 schedule of 12 Nov 2026; minutes are
released 3 weeks after the decision), ecb.europa.eu meeting calendar, bankofengland.co.uk MPC dates, boj.or.jp
scheduled dates, bls.gov/schedule, census.gov retail release schedule, bea.gov release schedule.
Re-run and extend this file a couple of times a year (the other banks publish next year's dates around July-September).
"""
import json, os

E = []
def add(date, time, tz, cur, title, impact="High", match=None):
    E.append({"date": date, "time": time, "tz": tz, "currency": cur, "title": title, "impact": impact, "match": match or []})

# ---------- Fed (all 14:00 ET statement / 14:30 press conference / minutes 14:00 ET) ----------
FOMC = ["2026-12-09", "2027-01-27", "2027-03-17", "2027-04-28", "2027-06-09", "2027-07-28", "2027-09-15", "2027-11-17"]
for d in FOMC:
    add(d, "14:00", "America/New_York", "USD", "FOMC Statement", match=["fomcstatement"])
    add(d, "14:00", "America/New_York", "USD", "Federal Funds Rate", match=["federalfundsrate"])
    add(d, "14:30", "America/New_York", "USD", "FOMC Press Conference", match=["fomcpressconference"])
add("2026-12-09", "14:00", "America/New_York", "USD", "FOMC Economic Projections", match=["fomceconomicprojections"])
for d in ["2026-12-30", "2027-02-17", "2027-04-07", "2027-05-19", "2027-06-30", "2027-08-18", "2027-10-06"]:
    add(d, "14:00", "America/New_York", "USD", "FOMC Meeting Minutes", match=["fomcmeetingminutes"])

# ---------- ECB (decision 14:15 CET, press conference 14:45 CET) ----------
for d in ["2026-12-17", "2027-02-04", "2027-03-18", "2027-04-29", "2027-06-10", "2027-07-22", "2027-09-09"]:
    add(d, "14:15", "Europe/Berlin", "EUR", "Main Refinancing Rate", match=["mainrefinancingrate"])
    add(d, "14:15", "Europe/Berlin", "EUR", "Monetary Policy Statement", match=["monetarypolicystatement"])
    add(d, "14:45", "Europe/Berlin", "EUR", "ECB Press Conference", match=["ecbpressconference"])

# ---------- Bank of England (12:00 London) ----------
for d in ["2026-12-17", "2027-02-04", "2027-03-18", "2027-04-29", "2027-06-17", "2027-07-29", "2027-09-16", "2027-11-04", "2027-12-16"]:
    add(d, "12:00", "Europe/London", "GBP", "Official Bank Rate", match=["officialbankrate"])
    add(d, "12:00", "Europe/London", "GBP", "MPC Official Bank Rate Votes", match=["mpcofficialbankratevotes"])
    add(d, "12:00", "Europe/London", "GBP", "Monetary Policy Summary", match=["monetarypolicysummary"])
for d in ["2027-02-04", "2027-04-29", "2027-07-29", "2027-11-04"]:
    add(d, "12:00", "Europe/London", "GBP", "BOE Monetary Policy Report", match=["boemonetarypolicyreport"])

# ---------- Bank of Japan (meeting 17-18 Dec 2026; 21-22 Jan 2027). Statement time is tentative (~noon JST) ----------
for d in ["2026-12-18", "2027-01-22"]:
    add(d, "12:00", "Asia/Tokyo", "JPY", "BOJ Policy Rate", match=["bojpolicyrate"])
    add(d, "12:00", "Asia/Tokyo", "JPY", "Monetary Policy Statement", match=["monetarypolicystatement"])
    add(d, "15:30", "Asia/Tokyo", "JPY", "BOJ Press Conference", match=["bojpressconference"])
add("2026-12-28", "08:50", "Asia/Tokyo", "JPY", "BOJ Summary of Opinions", "Low", match=["bojsummaryofopinions"])

# ---------- US Bureau of Labor Statistics (08:30 ET) ----------
for d in ["2026-12-04", "2027-01-08", "2027-02-05", "2027-03-05"]:
    add(d, "08:30", "America/New_York", "USD", "Non-Farm Employment Change", match=["nonfarmemploymentchange"])
    add(d, "08:30", "America/New_York", "USD", "Unemployment Rate", match=["unemploymentrate"])
for d in ["2026-12-10", "2027-01-13", "2027-02-11"]:
    for t in ["CPI m/m", "Core CPI m/m", "CPI y/y", "Core CPI y/y"]:
        add(d, "08:30", "America/New_York", "USD", t, match=[t.lower().replace("/", "").replace(" ", "")])
for d in ["2026-12-15", "2027-01-14", "2027-02-12"]:
    for t in ["PPI m/m", "Core PPI m/m"]:
        add(d, "08:30", "America/New_York", "USD", t, match=[t.lower().replace("/", "").replace(" ", "")])

# ---------- Census retail sales (08:30 ET) ----------
for d in ["2026-12-16", "2027-01-15", "2027-02-17"]:
    add(d, "08:30", "America/New_York", "USD", "Retail Sales m/m", match=["retailsalesmm"])
    add(d, "08:30", "America/New_York", "USD", "Core Retail Sales m/m", match=["coreretailsalesmm"])

# ---------- BEA ----------
add("2026-12-23", "08:30", "America/New_York", "USD", "Prelim GDP q/q", match=["prelimgdpqq"])
add("2027-01-28", "08:30", "America/New_York", "USD", "Core PCE Price Index m/m", match=["corepceprice indexmm".replace(" ", "")])

E.sort(key=lambda r: (r["date"], r["time"]))
out = {"_note": "Official scheduled release dates. Merged by update_calendar.py only where the live feeds have no matching event. Regenerate with scripts/build_scheduled_events.py.",
       "events": E}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "scheduled_events.json")
json.dump(out, open(path, "w"), indent=1)
print(len(E), "events written to", path)
