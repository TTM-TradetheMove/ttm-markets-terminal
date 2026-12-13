// TTM LENS closed-app alerts. Runs every 2 minutes (see supabase/lens_alerts.sql) with nobody signed in.
// It reads each member's saved "cloud watches" (indicator alerts on a coin + time frame) and their drawing alerts (lines, boxes, circles, triangles),
// pulls fresh candles from Bybit / Binance, and sends a phone alert through the same ttm_my_alerts table the open chart uses.
// Indicator alerts use the same message id as the chart, so a member with the chart open never gets the same alert twice.
// Keep Verify JWT OFF (the function checks the ENGINE_KEY secret, same as engine-tick). Uses SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
import {Row, DEF, NAMES, ALERT_NAME, SUPPORTED, NEEDS_DAILY, hits, alKind, drawVal} from "./calc.ts";

const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, ENGINE_KEY = Deno.env.get("ENGINE_KEY");
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const rest = (path: string, init: any = {}) => fetch(URL_ + "/rest/v1/" + path, {...init, headers: {...H, ...(init.headers || {})}});
const MAX_WATCH = 15, MAX_DRAW = 30, MAX_PAIRS = 400, T_BUDGET = 100000;

const BY: any = {"1m": "1", "5m": "5", "15m": "15", "30m": "30", "1h": "60", "4h": "240", "1d": "D", "1w": "W"};
const TFMS: any = {"1m": 6e4, "5m": 3e5, "15m": 9e5, "30m": 18e5, "1h": 36e5, "4h": 144e5, "1d": 864e5, "1w": 6048e5};
// same market first, then the sister exchange for the same market, in case one refuses this server's region
const CHAIN: any = {bybit_perp: ["bybit_perp", "binance_perp"], binance_perp: ["binance_perp", "bybit_perp"], bybit_spot: ["bybit_spot", "binance_spot"], binance_spot: ["binance_spot", "bybit_spot"]};
const gj = async (u: string) => { const r = await fetch(u, {headers: {"User-Agent": "Mozilla/5.0 TTM-lens-alerts"}}); if (!r.ok) throw new Error("http " + r.status); return r.json(); };
const num = (x: any) => +x;
async function klines(ex: string, sym: string, tf: string, n: number): Promise<Row[]> {
  const s = sym + "USDT";
  if (ex.startsWith("bybit")) {
    if (!BY[tf]) throw new Error("tf");
    const j = await gj(`https://api.bybit.com/v5/market/kline?category=${ex === "bybit_perp" ? "linear" : "spot"}&symbol=${s}&interval=${BY[tf]}&limit=${n}`);
    const L = j?.result?.list; if (!L || !L.length) throw new Error("empty");
    return L.map((x: any) => ({t: num(x[0]), o: num(x[1]), h: num(x[2]), l: num(x[3]), c: num(x[4]), v: num(x[5])})).sort((a: Row, b: Row) => a.t - b.t);
  }
  const base = ex === "binance_perp" ? "https://fapi.binance.com/fapi/v1/klines" : "https://api.binance.com/api/v3/klines";
  const L = await gj(`${base}?symbol=${s}&interval=${tf}&limit=${n}`); if (!Array.isArray(L) || !L.length) throw new Error("empty");
  return L.map((x: any) => ({t: num(x[0]), o: num(x[1]), h: num(x[2]), l: num(x[3]), c: num(x[4]), v: num(x[5])}));
}
const CC = new Map<string, Promise<Row[] | null>>();
function candles(ex: string, sym: string, tf: string, n: number): Promise<Row[] | null> {
  const k = ex + "|" + sym + "|" + tf + "|" + n;
  if (!CC.has(k)) CC.set(k, (async () => { for (const e of (CHAIN[ex] || [])) { try { return await klines(e, sym, tf, n); } catch (_e) { /* next */ } } return null; })());
  return CC.get(k)!;
}
const fx = (p: number) => Math.abs(p) >= 100 ? p.toFixed(2) : Math.abs(p) >= 1 ? p.toFixed(3) : p.toPrecision(4);
const jp = (s: any) => { try { return typeof s === "string" ? JSON.parse(s) : s; } catch (_e) { return null; } };

// A key is claimed once in ttm_lens_fired; only the claimer sends. Returns true if this run owns the alert.
async function claim(uid: string, ukey: string): Promise<boolean> {
  const r = await rest("ttm_lens_fired?on_conflict=user_id,ukey", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=representation"}, body: JSON.stringify({user_id: uid, ukey})});
  if (!r.ok) return false; const j = await r.json(); return Array.isArray(j) && j.length > 0;
}
async function send(uid: string, ukey: string, title: string, body: string, link?: string) {
  await rest("ttm_my_alerts?on_conflict=user_id,ukey", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=minimal"}, body: JSON.stringify({user_id: uid, ukey: link ? ukey + "~" + link : ukey, title, body})});
}

Deno.serve(async (req) => {
  if (!ENGINE_KEY || req.headers.get("x-engine-key") !== ENGINE_KEY) return new Response("no", {status: 401});
  const t0 = Date.now(), stat: any = {users: 0, watches: 0, draws: 0, sent: 0, skipped: 0, nodata: 0};
  // 1) everyone who has a cloud watch or a drawing alert
  const users: any[] = [];
  for (let off = 0; off < 5000; off += 500) {
    const r = await rest(`ttm_user_data?select=user_id,srvw:data->lens->ttm_charts_srvw->>v,dal:data->lens->ttm_charts_dal->>v,indp:data->lens->ttm_charts_indp->>v&or=(data->lens->ttm_charts_srvw.not.is.null,data->lens->ttm_charts_dal.not.is.null)&limit=500&offset=${off}`);
    if (!r.ok) break; const b = await r.json(); users.push(...b); if (b.length < 500) break;
  }
  // 2) gather jobs
  type W = {uid: string, id: string, ex: string, sym: string, tf: string, on: string[], P: (id: string) => any};
  const watches: W[] = [], draws: any[] = [];
  users.forEach((u) => {
    stat.users++;
    const indp = jp(u.indp) || {}, P = (id: string) => Object.assign({}, DEF[id] || {}, indp[id] || {});
    const sw = jp(u.srvw); if (Array.isArray(sw)) sw.slice(0, MAX_WATCH).forEach((w: any) => {
      if (!w || !w.sym || !CHAIN[w.ex] || !TFMS[w.tf] || w.phone === false) return;
      const on = Object.keys(w.on || {}).filter((k) => w.on[k] && SUPPORTED.has(k.split(".")[0]));
      if (on.length) watches.push({uid: u.user_id, id: w.id || "", ex: w.ex, sym: String(w.sym).toUpperCase().replace(/[^A-Z0-9]/g, ""), tf: w.tf, on, P});
    });
    const dal = jp(u.dal); if (dal && typeof dal === "object") { let n = 0; Object.keys(dal).forEach((k) => (dal[k] || []).forEach((s: any) => { if (n >= MAX_DRAW) return; if (s && s.al && s.al.on && !s.al.done && s.al.phone !== false && alKind(s) && CHAIN[s.ex] && s.sym) { n++; draws.push({uid: u.user_id, s}); } })); }
  });
  stat.watches = watches.length; stat.draws = draws.length;
  const timeUp = () => Date.now() - t0 > T_BUDGET;
  const pool = async (jobs: (() => Promise<void>)[], n = 6) => { let i = 0; await Promise.all(Array.from({length: n}, async () => { while (i < jobs.length && !timeUp()) { const j = jobs[i++]; try { await j(); } catch (_e) { /* one bad job never stops the rest */ } } })); };

  // 3) indicator alerts (same rule as checkAlerts in ttmcharts.js: bar closed with the signal, looking back two bars)
  const wj = watches.slice(0, MAX_PAIRS).map((w) => async () => {
    const d = await candles(w.ex, w.sym, w.tf, 500); if (!d || d.length < 30) { stat.nodata++; return; }
    const c = d.length - 2; if (c < 1) return; const byInd: any = {}; w.on.forEach((k) => { const [id, a] = k.split("."); (byInd[id] = byInd[id] || []).push(a); });
    // the chart uses 'pu' for the moving averages' alert keys (no id prefix in the key list), so those are stored as e.g. ema50.pu
    const D = Object.keys(byInd).some((k) => NEEDS_DAILY.has(k)) ? await candles(w.ex, w.sym, "1d", 400) : null;   // the level alerts work from daily candles
    for (const id of Object.keys(byInd)) {
      const hs = hits(id, d, w.P, D || undefined).filter((h) => h.i >= c - 2 && h.i <= c && byInd[id].indexOf(h.k) >= 0);
      for (const h of hs) {
        const ukey = ["ttmv", w.sym, w.tf, id, h.k, d[h.i].t].join("-");
        if (!(await claim(w.uid, ukey))) { stat.skipped++; continue; }
        const nm = ALERT_NAME[id + "." + h.k] || ALERT_NAME[h.k] || (NAMES[id] + " signal");
        await send(w.uid, ukey, "🔔 " + w.sym + " " + w.tf + " · " + (NAMES[id] || id), nm + " · price " + fx(d[d.length - 1].c), [w.ex, w.sym, w.tf].join("~")); stat.sent++;
      }
    }
  });
  await pool(wj);

  // 4) drawing alerts: look at the last closed 1-minute bars, fire on the bar that crossed (only bars after the alert was made)
  const dj = draws.map((x) => async () => {
    const s = x.s, al = s.al, d = await candles(s.ex, String(s.sym).toUpperCase(), "1m", 40); if (!d || d.length < 5) { stat.nodata++; return; }
    const closed = d.slice(0, -1).slice(-20), line = alKind(s) === "line", t0a = al.t0 || 0;
    for (let i = 1; i < closed.length; i++) {
      const tp = closed[i - 1].t + 6e4, tc = closed[i].t + 6e4; if (tc <= t0a) continue;
      const pv = drawVal(s, tp, closed[i - 1].c), v = drawVal(s, tc, closed[i].c); if (v == null || pv == null) continue;
      let hit = false;
      if (line) { const up = pv < 0 && v >= 0, dn = pv > 0 && v <= 0; hit = al.cond === "up" ? up : al.cond === "dn" ? dn : (up || dn); }
      else { const en = pv < 0 && v > 0, ex = pv > 0 && v < 0; hit = al.cond === "en" ? en : al.cond === "ex" ? ex : (en || ex); }
      if (!hit) continue;
      const ukey = al.trig === "once" ? "ttmd-srv-" + al.id : "ttmd-srv-" + al.id + "-" + closed[i].t;
      if (!(await claim(x.uid, ukey))) { stat.skipped++; if (al.trig === "once") return; continue; }
      const nm: any = {tl: "trend line", ray: "ray", hl: "horizontal line", hr: "horizontal ray", cl: "cross line", rc: "box", tri: "triangle", el: "circle"}[s.k] || "drawing";
      const dirTxt = line ? (v >= 0 ? "crossed up" : "crossed down") : (v > 0 ? "entered" : "exited");
      await send(x.uid, ukey, "🔔 " + s.sym + " · " + nm, (al.msg ? al.msg + " · " : "") + "price " + dirTxt + " at " + fx(closed[i].c), [s.ex, String(s.sym).toUpperCase(), al.tf || ""].join("~")); stat.sent++;
      if (al.trig === "once") return;
    }
  });
  await pool(dj);
  stat.ms = Date.now() - t0;
  return new Response(JSON.stringify(stat), {headers: {"Content-Type": "application/json"}});
});
