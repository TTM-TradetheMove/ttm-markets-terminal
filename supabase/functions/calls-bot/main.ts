import webpush from "npm:web-push@3.6.7";
import {Row, atrCalc, bbCalc} from "../lens-alerts/calc.ts";
// TTM Calls bot: paper trading (no exchange keys). Optional DRY-RUN Bitget order log (live_mode = 'dry', see calls_bot_live.sql): writes the orders it WOULD send, sends nothing. Runs every 5 minutes (see supabase/calls_bot.sql).
// Rule = the "TTM Mid-Low TF Calls" indicator on the 4h chart: Bollinger (20, 2) re-entry = call, entry at the next 4h open, stop 3x ATR,
// targets 1x / 1.5x / 2.5x ATR close 40 / 30 / 30 %, stop moves to entry after TP1, closed after 48 candles. Stop is checked first inside a candle.
// Open trades are watched on 15 minute candles. Secrets: ENGINE_KEY, and VAPID_PUBLIC / VAPID_PRIVATE / VAPID_SUBJECT for phone alerts (same ones engine-tick uses). Keep Verify JWT OFF.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-engine-key", "Access-Control-Allow-Methods": "POST, OPTIONS"};
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {...CORS, "Content-Type": "application/json"}});
const rest = (p: string, o: any = {}) => fetch(URL_ + "/rest/v1/" + p, {...o, headers: {...H, ...(o.headers || {})}});
const get = async (p: string) => { const r = await rest(p); const j = await r.json(); return Array.isArray(j) ? j : []; };
const num = (x: unknown) => Number(x);
const H4 = 4 * 3600000, M15 = 900000, MAXB = 48, SLM = 3, TPM = [1, 1.5, 2.5], TPP = [0.4, 0.3, 0.3], LATE = 3600000;
const px = (v: number) => v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(3) : v.toPrecision(4);
const money = (v: number) => (v < 0 ? "-$" : "+$") + Math.abs(v).toFixed(2);

let vapidOk = false;
async function alertTg(title: string, body: string) {
  try {
    const pub = Deno.env.get("VAPID_PUBLIC"), priv = Deno.env.get("VAPID_PRIVATE"), subj = Deno.env.get("VAPID_SUBJECT"); if (!pub || !priv || !subj) return;
    if (!vapidOk) { webpush.setVapidDetails(subj.startsWith("mailto:") || subj.startsWith("http") ? subj : "mailto:" + subj, pub, priv); vapidOk = true; }
    const admins = await get("ttm_profiles?select=id&is_admin=eq.true"); if (!admins.length) return;
    const subs = await get(`ttm_push_subs?select=*&user_id=in.(${admins.map((a: any) => a.id).join(",")})`);
    const payload = JSON.stringify({title, body, tag: "cbot-" + Date.now(), url: "./engine/index.html"});
    await Promise.all(subs.map(async (s: any) => {
      try { await webpush.sendNotification({endpoint: s.endpoint, keys: {p256dh: s.p256dh, auth: s.auth}}, payload, {TTL: 3600, urgency: "high"}); }
      catch (e: any) { if (e.statusCode === 404 || e.statusCode === 410) await rest("ttm_push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), {method: "DELETE"}); }
    }));
  } catch (_) { /* a failed alert never stops the bot */ }
}
async function adminCall(req: Request): Promise<boolean> {
  const secret = Deno.env.get("ENGINE_KEY"); if (secret && req.headers.get("x-engine-key") === secret) return true;
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /i, ""); if (!t) return false;
  const u = await fetch(URL_ + "/auth/v1/user", {headers: {apikey: KEY, Authorization: "Bearer " + t}}); if (!u.ok) return false;
  const id = (await u.json()).id; const p = await get(`ttm_profiles?select=is_admin&id=eq.${id}`); return !!(p[0] && p[0].is_admin);
}
const gj = async (u: string) => { const r = await fetch(u, {headers: {"User-Agent": "Mozilla/5.0 TTM-calls-bot"}}); if (!r.ok) throw new Error("http " + r.status); return r.json(); };
// Bybit futures first, Binance futures if Bybit refuses this server. Oldest first, last candle may still be forming.
async function klines(pair: string, tf: "4h" | "15m", n: number): Promise<Row[]> {
  try {
    const j = await gj(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${pair}&interval=${tf === "4h" ? "240" : "15"}&limit=${n}`);
    const L = j?.result?.list; if (!L || !L.length) throw new Error("empty");
    return L.map((x: any) => ({t: num(x[0]), o: num(x[1]), h: num(x[2]), l: num(x[3]), c: num(x[4]), v: num(x[5])})).sort((a: Row, b: Row) => a.t - b.t);
  } catch (_e) {
    const L = await gj(`https://fapi.binance.com/fapi/v1/klines?symbol=${pair}&interval=${tf}&limit=${n}`); if (!Array.isArray(L) || !L.length) throw new Error("no data for " + pair);
    return L.map((x: any) => ({t: num(x[0]), o: num(x[1]), h: num(x[2]), l: num(x[3]), c: num(x[4]), v: num(x[5])}));
  }
}
const name = (p: string) => p.replace(/USDT$/, "");

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: CORS});
  if (!(await adminCall(req))) return out({ok: false, reason: "not allowed"}, 401);
  const cfg = (await get("ttm_cbot_config?select=*&id=eq.1"))[0]; if (!cfg) return out({ok: false, reason: "run calls_bot.sql first"}, 500);
  if (!cfg.enabled) return out({ok: true, skipped: "bot is switched off"});
  const now = Date.now(), fee = num(cfg.fee_pct) / 100, log: string[] = []; let err = "", changed = false;
  const start = num(cfg.start_balance), risk = num(cfg.risk_pct) / 100, maxLev = num(cfg.max_lev), dir = String(cfg.direction || "both");
  const liveMode = String(cfg.live_mode || "off"), livePairs: string[] = cfg.live_pairs || [], scale = num(cfg.live_scale_pct || 10) / 100;
  let liveBlock = cfg.live_halt ? "Live trading is halted (" + (cfg.live_halt_reason || "switched off by you") + ")" : "";
  // DRY RUN: write down the order that would go to Bitget. Never contacts Bitget. 'live' is refused until the Bitget adapter exists.
  const intent = async (p: any, kind: string, price: number) => {
    if (liveMode === "off") return;
    const map: Record<string, [string, number | null]> = {entry: ["entry", 100], tp1: ["tp1", 40], tp2: ["tp2", 30], tp3: ["tp3", 30], sl: ["close", null], be: ["close", null], timeout: ["close", null]};
    const m = map[kind]; if (!m) return;
    let status = "dry", note = "";
    if (!livePairs.includes(p.pair)) { status = "blocked"; note = name(p.pair) + " is not on the live list"; }
    else if (liveBlock) { status = "blocked"; note = liveBlock; }
    else if (kind === "entry") {
      const openLive = (await get("ttm_cbot_orders?select=pos_id&action=eq.entry&status=eq.dry")).length - (await get("ttm_cbot_orders?select=pos_id&action=eq.close&status=eq.dry")).length;
      if (openLive >= num(cfg.live_max_open)) { status = "blocked"; note = "Live max open trades reached (" + cfg.live_max_open + ")"; }
    }
    const notional = num(p.notional) * scale;
    const text = kind === "entry" ? `${String(p.side).toUpperCase()} ${name(p.pair)} market, size $${notional.toFixed(2)}, stop ${px(num(p.sl0 ?? p.sl))}, TP1 ${px(num(p.tp1))} / TP2 ${px(num(p.tp2))} / TP3 ${px(num(p.tp3))}`
      : kind.startsWith("tp") ? `Take ${m[1]}% of ${name(p.pair)} ${p.side} at ${px(price)}${kind === "tp1" ? ", then move the stop to entry " + px(num(p.entry)) : ""}`
      : `Close the rest of ${name(p.pair)} ${p.side} at about ${px(price)} (${kind === "sl" ? "stop" : kind === "be" ? "stopped at entry" : "48 candle timeout"})`;
    await rest("ttm_cbot_orders", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({pos_id: p.id ?? null, pair: p.pair, side: p.side, action: m[0], qty_pct: m[1], price, notional, sl: kind === "entry" ? num(p.sl0 ?? p.sl) : kind === "tp1" ? num(p.entry) : null, mode: liveMode, status, note: (status === "dry" ? "WOULD SEND: " : "NOT SENT: ") + (note ? note + ". " : "") + text})});
  };
  const ev = async (p: any, kind: string, price: number, pnl: number | null, note: string) => { await rest("ttm_cbot_events", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({pos_id: p.id ?? null, pair: p.pair, side: p.side, kind, price, pnl, note})}); changed = true; try { await intent(p, kind, price); } catch (_e) { /* the order log never stops the paper bot */ } };
  try {
    const open: any[] = (await get("ttm_cbot_positions?select=*&status=eq.open&order=id.asc")).map((x: any) => ({...x, entry: num(x.entry), sl: num(x.sl), sl0: num(x.sl0), atr: num(x.atr), tp1: num(x.tp1), tp2: num(x.tp2), tp3: num(x.tp3), rem: num(x.rem), notional: num(x.notional), realised: num(x.realised), hits: num(x.hits), bar_t: num(x.bar_t), last_t: num(x.last_t)}));
    const pairs = [...new Set([...(cfg.pairs || []), ...open.map((p) => p.pair)])];
    const c4: Record<string, Row[]> = {}, c15: Record<string, Row[]> = {}, bad: string[] = [];
    await Promise.all(pairs.map(async (p) => { try { c4[p] = await klines(p, "4h", 300); } catch (_e) { bad.push(p); } }));
    await Promise.all([...new Set(open.map((p) => p.pair))].map(async (p) => { try { c15[p] = await klines(p, "15m", 1000); } catch (_e) { /* use 4h prices */ } }));
    if (bad.length) err = "No futures data for: " + bad.map(name).join(", ");
    const last = (p: string) => (c15[p] && c15[p].length ? c15[p][c15[p].length - 1].c : c4[p] && c4[p].length ? c4[p][c4[p].length - 1].c : 0);

    // 1) manage open trades on closed 15 minute candles: stop first, then targets in order
    const still: any[] = [];
    for (const p of open) {
      const sd = p.side === "short" ? -1 : 1, bars = (c15[p.pair] || []).filter((b) => b.t > p.last_t && b.t + M15 <= now); let closed = false, lastT = p.last_t;
      const pay = async (frac: number, price: number, kind: string, label: string) => {
        const pnl = p.notional * frac * (sd * (price - p.entry) / p.entry) - p.notional * frac * fee; p.realised += pnl; p.rem = Math.max(0, p.rem - frac);
        await ev(p, kind, price, pnl, label); return pnl; };
      for (const b of bars) {
        lastT = b.t;
        if (sd < 0 ? b.h >= p.sl : b.l <= p.sl) { const be = p.hits > 0; await pay(p.rem, p.sl, be ? "be" : "sl", be ? "Stopped at entry after TP1" : "Stop hit"); closed = true;
          p.close = {reason: be ? "be" : "sl", price: p.sl};
          await alertTg(`${be ? "\u{1F7E1}" : "\u{1F534}"} ${name(p.pair)} ${p.side.toUpperCase()} ${be ? "stopped at entry" : "stop hit"}`, `${be ? "TP1 was banked, the rest closed at entry. " : ""}Trade ${money(p.realised)} (paper)`); log.push(`${name(p.pair)} ${be ? "be" : "sl"}`); break; }
        const tps = [p.tp1, p.tp2, p.tp3];
        for (let q = p.hits; q < 3; q++) {
          if (sd < 0 ? b.l <= tps[q] : b.h >= tps[q]) { await pay(TPP[q], tps[q], "tp" + (q + 1), "TP" + (q + 1) + " hit"); p.hits = q + 1;
            if (q === 0) { p.sl = p.entry; }
            await alertTg(`\u{1F3AF} ${name(p.pair)} ${p.side.toUpperCase()} TP${q + 1} hit`, q === 0 ? `Took 40% profit at ${px(tps[q])}. Stop moved to entry ${px(p.entry)} (paper)` : `Took ${Math.round(TPP[q] * 100)}% profit at ${px(tps[q])} (paper)`); log.push(`${name(p.pair)} tp${q + 1}`);
          } else break; }
        if (p.hits >= 3) { closed = true; p.close = {reason: "tp", price: tps[2]}; break; }
      }
      if (!closed && now >= p.bar_t + MAXB * H4) { const price = last(p.pair) || p.entry; await pay(p.rem, price, "timeout", "Closed after 48 candles"); closed = true; p.close = {reason: "timeout", price}; await alertTg(`⏱ ${name(p.pair)} ${p.side.toUpperCase()} closed after 48 candles`, `Trade ${money(p.realised)} (paper)`); log.push(`${name(p.pair)} timeout`); }
      const lp = last(p.pair);
      const patch: any = {sl: p.sl, hits: p.hits, rem: p.rem, realised: p.realised, last_t: lastT, last_price: lp || null, last_price_at: new Date().toISOString()};
      if (closed) Object.assign(patch, {status: "closed", closed_at: new Date().toISOString(), exit_price: p.close.price, pnl: p.realised, close_reason: p.close.reason});
      await rest(`ttm_cbot_positions?id=eq.${p.id}`, {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify(patch)});
      if (!closed) still.push(p); else changed = true;
    }

    // 2) new calls on the latest CLOSED 4h candle
    const closedPnl = (await get("ttm_cbot_positions?select=pnl&status=eq.closed")).reduce((t: number, x: any) => t + num(x.pnl || 0), 0);
    let bal = start + closedPnl + still.reduce((t, p) => t + p.realised, 0), margins = still.reduce((t, p) => t + num(p.margin), 0);
    if (liveMode !== "off" && !liveBlock) {   // daily loss limit: paper trades closed since 00:00 UTC lose too much -> halt live orders until you switch them back on
      const dayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z").toISOString();
      const todayPnl = (await get("ttm_cbot_positions?select=pnl&status=eq.closed&closed_at=gte." + dayStart)).reduce((t: number, x: any) => t + num(x.pnl || 0), 0);
      if (todayPnl < -start * num(cfg.live_daily_loss_pct) / 100) {
        liveBlock = "daily loss limit reached"; await rest("ttm_cbot_config?id=eq.1", {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({live_halt: true, live_halt_reason: "daily loss limit reached " + new Date().toISOString().slice(0, 16)})});
        await alertTg("\u26D4 Live trading halted", "Daily loss limit reached. Dry-run/live orders are blocked until you switch them back on."); }
    }
    for (const pair of (cfg.pairs || [])) {
      const cs = c4[pair]; if (!cs || cs.length < 60) continue;
      const forming = cs[cs.length - 1].t + H4 > now, closedC = forming ? cs.slice(0, -1) : cs, n = closedC.length, i = n - 1, cur = forming ? cs[cs.length - 1] : null;
      const A = atrCalc(closedC, 14), bb = bbCalc(closedC, 20, 2), up = bb.up, lw = bb.lo; if (A[i] == null || up[i - 1] == null) continue;
      for (const side of ["short", "long"] as const) {
        if (dir !== "both" && dir !== side) continue;
        const hit = side === "short" ? (closedC[i - 1].c > up[i - 1] && closedC[i].c <= up[i]) : (closedC[i - 1].c < lw[i - 1] && closedC[i].c >= lw[i]); if (!hit) continue;
        if (still.some((p) => p.pair === pair && p.side === side)) continue;
        const signalT = closedC[i].t; if (!cur || cur.t !== signalT + H4) continue;        // the new candle must exist
        const dup = (await get(`ttm_cbot_positions?select=id&pair=eq.${pair}&side=eq.${side}&signal_t=eq.${signalT}&limit=1`)).length; if (dup) continue;
        if (now - cur.t > LATE) { await ev({pair, side}, "skip", cur.o, null, "Call seen too late (" + Math.round((now - cur.t) / 60000) + " min into the candle), skipped"); continue; }
        const sd = side === "short" ? -1 : 1, e = cur.o, slD = SLM * A[i] / e, notional = Math.min(bal * risk / slD, bal * maxLev), margin = notional / maxLev, riskUsd = notional * slD;
        if (!(bal > 0) || margin > bal - margins) { await ev({pair, side}, "skip", e, null, "Not enough free margin for this trade"); continue; }
        const row = {pair, side, signal_t: signalT, bar_t: cur.t, entry: e, sl0: e - sd * SLM * A[i], sl: e - sd * SLM * A[i], atr: A[i], tp1: e + sd * TPM[0] * A[i], tp2: e + sd * TPM[1] * A[i], tp3: e + sd * TPM[2] * A[i],
          notional, lev: maxLev, margin, risk_usd: riskUsd, realised: -notional * fee, last_t: cur.t - 1, last_price: e, last_price_at: new Date().toISOString()};
        const ins = await rest("ttm_cbot_positions", {method: "POST", headers: {Prefer: "return=representation"}, body: JSON.stringify(row)});
        if (!ins.ok) { log.push("could not open " + name(pair)); continue; }
        const rec = (await ins.json())[0]; if (!rec) continue; margins += margin; bal += row.realised;
        await ev(rec, "entry", e, row.realised, `${side.toUpperCase()} entry. Stop ${px(row.sl0)}, TP1 ${px(row.tp1)}, TP2 ${px(row.tp2)}, TP3 ${px(row.tp3)}`); log.push(`${name(pair)} ${side} entry`);
        await alertTg(`${side === "short" ? "\u{1F53B}" : "\u{1F7E2}"} ${name(pair)} ${side.toUpperCase()} call (paper)`, `Entry ${px(e)} · SL ${px(row.sl0)} · TP1 ${px(row.tp1)} · TP2 ${px(row.tp2)} · TP3 ${px(row.tp3)} · risk $${riskUsd.toFixed(2)}`);
        still.push({...rec, ...row, rem: 1, hits: 0, realised: row.realised, margin});
      }
    }

    // 3) equity snapshot (when something happened, or once an hour)
    const unreal = still.reduce((t, p) => { const lp = last(p.pair); if (!lp) return t; const sd = p.side === "short" ? -1 : 1; return t + p.notional * p.rem * (sd * (lp - p.entry) / p.entry); }, 0);
    const realAll = start + (await get("ttm_cbot_positions?select=pnl&status=eq.closed")).reduce((t: number, x: any) => t + num(x.pnl || 0), 0) + still.reduce((t, p) => t + p.realised, 0);
    const lastEq = (await get("ttm_cbot_equity?select=ts&order=ts.desc&limit=1"))[0];
    if (changed || !lastEq || now - new Date(lastEq.ts).getTime() > 3300000) await rest("ttm_cbot_equity", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({equity: realAll + unreal, cash: realAll - still.reduce((t, p) => t + num(p.margin), 0), unrealised: unreal})});
  } catch (e) { err = String(e).slice(0, 300); }
  await rest("ttm_cbot_config?id=eq.1", {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({last_tick: new Date().toISOString(), last_error: err || null})});
  return out({ok: !err, error: err || undefined, log});
});
