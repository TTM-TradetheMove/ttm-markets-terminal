import webpush from "npm:web-push@3.6.7";
import {Row, atrCalc, bbCalc} from "../lens-alerts/calc.ts";
// TTM Calls bot: paper trading (no exchange keys). Optional Bitget orders (live_mode = 'dry' logs what it WOULD send; 'live' sends real orders, see calls_bot_live.sql and calls_bot_bitget.sql). Runs every 5 minutes (see supabase/calls_bot.sql).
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

// ---------------- Bitget (Classic account, USDT-M futures, HEDGE position mode). Only used when live_mode = 'live'. ----------------
// Secrets (Supabase > Edge Functions > Secrets): BITGET_API_KEY, BITGET_SECRET_KEY, BITGET_PASSPHRASE. Optional BITGET_MAX_NOTIONAL = hard cap per trade in USDT (default 20).
const BG = "https://api.bitget.com", PT = "USDT-FUTURES";
const enc = (t: string) => new TextEncoder().encode(t);
async function bg(method: "GET" | "POST", path: string, data: Record<string, unknown> = {}): Promise<any> {
  const key = Deno.env.get("BITGET_API_KEY"), sec = Deno.env.get("BITGET_SECRET_KEY"), pass = Deno.env.get("BITGET_PASSPHRASE");
  if (!key || !sec || !pass) throw new Error("Bitget keys are not set in the Supabase secrets");
  const qs = method === "GET" && Object.keys(data).length ? "?" + new URLSearchParams(data as Record<string, string>).toString() : "", body = method === "POST" ? JSON.stringify(data) : "", ts = String(Date.now());
  const k = await crypto.subtle.importKey("raw", enc(sec), {name: "HMAC", hash: "SHA-256"}, false, ["sign"]);
  const sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign("HMAC", k, enc(ts + method + path + qs + body)))));
  const r = await fetch(BG + path + qs, {method, headers: {"ACCESS-KEY": key, "ACCESS-SIGN": sig, "ACCESS-TIMESTAMP": ts, "ACCESS-PASSPHRASE": pass, "Content-Type": "application/json", locale: "en-US"}, body: method === "POST" ? body : undefined});
  const j = await r.json().catch(() => ({})); if (j.code !== "00000") throw new Error(`${path}: ${j.code || r.status} ${j.msg || ""}`.trim()); return j.data;
}
async function bgContract(sym: string) {
  const r = await fetch(`${BG}/api/v2/mix/market/contracts?productType=${PT}&symbol=${sym}`), j = await r.json().catch(() => ({})), c = j && j.data && j.data[0];
  if (!c) throw new Error("Bitget has no USDT futures contract " + sym);
  return {vp: num(c.volumePlace), pp: num(c.pricePlace), min: num(c.minTradeNum), mult: num(c.sizeMultiplier) || 0};
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const bgHold = (p: any) => (p.side === "short" ? "short" : "long");
const bgClose = (p: any) => bg("POST", "/api/v2/mix/order/close-positions", {symbol: p.pair, productType: PT, holdSide: bgHold(p)});
const bgPlan = (p: any, planType: string, trigger: string, extra: Record<string, unknown>) => bg("POST", "/api/v2/mix/order/place-tpsl-order", {marginCoin: "USDT", productType: PT, symbol: p.pair, planType, triggerPrice: trigger, triggerType: planType === "profit_plan" ? "fill_price" : "mark_price", executePrice: "0", holdSide: bgHold(p), ...extra});
async function bgCancel(p: any, ids: string[], planType: string) {
  const L = ids.filter(Boolean).map((orderId) => ({orderId})); if (!L.length) return;
  await bg("POST", "/api/v2/mix/order/cancel-plan-order", {orderIdList: L, symbol: p.pair, productType: PT, marginCoin: "USDT", planType});
}
// Entry (market) + exchange-side stop + three partial take-profits. If the stop cannot be placed the position is closed again straight away.
async function bgOpen(p: any, wanted: number): Promise<{note: string, ex: any}> {
  const sym = p.pair, long = p.side !== "short", ct = await bgContract(sym), entry = num(p.entry);
  const acct = await bg("GET", "/api/v2/mix/account/account", {symbol: sym, productType: PT, marginCoin: "USDT"});
  if (acct && acct.posMode && acct.posMode !== "hedge_mode") throw new Error("the Bitget account is in one-way mode, this bot is built for hedge mode");
  const step = Math.max(ct.mult, 10 ** -ct.vp), dp = ct.vp, cap = num(Deno.env.get("BITGET_MAX_NOTIONAL") || 20), nt = Math.min(wanted, cap);
  const fl = (v: number) => Math.floor(v / step + 1e-9) * step, rd = (v: number) => Math.round(v / step) * step, total = fl(nt / entry), s1 = rd(total * TPP[0]), s2 = rd(total * TPP[1]), s3 = total - s1 - s2;
  if (Math.min(s1, s2, s3) < ct.min - 1e-12) throw new Error(`size too small to split into 3 targets (${total.toFixed(dp)} ${name(sym)}, each part must be at least ${ct.min}). Raise the live size`);
  const f = (v: number) => v.toFixed(dp), pf = (v: number) => v.toFixed(ct.pp), lev = Math.min(Math.max(1, Math.round(num(p.lev) || 5)), 10);
  try { await bg("POST", "/api/v2/mix/account/set-margin-mode", {symbol: sym, productType: PT, marginCoin: "USDT", marginMode: "isolated"}); } catch (_e) { /* already isolated, or something is open on this symbol */ }
  await bg("POST", "/api/v2/mix/account/set-leverage", {symbol: sym, productType: PT, marginCoin: "USDT", leverage: String(lev)});
  const o = await bg("POST", "/api/v2/mix/order/place-order", {symbol: sym, productType: PT, marginMode: "isolated", marginCoin: "USDT", size: f(total), side: long ? "buy" : "sell", tradeSide: "open", orderType: "market", clientOid: `ttm${p.id}e`});
  const ex: any = {size: f(total), entryId: (o && o.orderId) || "", stop: "", tps: [] as string[]}; let lastErr = "";
  for (let w = 0; w < 8; w++) {   // wait until Bitget shows the new position (error 43023 "insufficient position" means the stop was asked for before the fill had settled)
    await sleep(w ? 700 : 500);
    try { const ps = await bg("GET", "/api/v2/mix/position/single-position", {symbol: sym, productType: PT, marginCoin: "USDT"}); const mine = (Array.isArray(ps) ? ps : []).find((x: any) => String(x.holdSide).toLowerCase() === bgHold(p)); if (mine && num(mine.total ?? mine.available ?? 0) > 0) break; } catch (_e) { /* keep waiting */ }
  }
  for (let a = 0; a < 5 && !ex.stop; a++) {
    try { await sleep(a ? 1000 : 200); const sres = await bgPlan(p, "pos_loss", pf(num(p.sl0 ?? p.sl)), {clientOid: `ttm${p.id}s${a}`}); ex.stop = (sres && sres.orderId) || "ok"; } catch (e) { lastErr = String(e); }
  }
  if (!ex.stop) { try { await bgClose(p); } catch (_c) { /* ignore */ } throw new Error("the stop could not be placed so the position was closed again: " + lastErr.slice(0, 140)); }
  const warn: string[] = [];
  for (const [i, sz] of [s1, s2, s3].entries()) {
    try { const t = await bgPlan(p, "profit_plan", pf(num(p["tp" + (i + 1)])), {size: f(sz), clientOid: `ttm${p.id}t${i + 1}`}); ex.tps.push((t && t.orderId) || ""); }
    catch (e) { ex.tps.push(""); warn.push(`TP${i + 1} failed: ${String(e).slice(0, 90)}`); }
  }
  return {ex, note: `${long ? "BUY" : "SELL"} ${f(total)} ${name(sym)} at market (${lev}x isolated, about $${(total * entry).toFixed(2)}), stop ${pf(num(p.sl0 ?? p.sl))}, TP1 ${f(s1)} / TP2 ${f(s2)} / TP3 ${f(s3)}` + (warn.length ? ". WARNING: " + warn.join("; ") : "")};
}
// After TP1: stop to entry. New stop first, then the old one is removed, so the trade is never unprotected.
async function bgMoveStop(p: any, ex: any): Promise<{id: string, via: string}> {
  const ct = await bgContract(p.pair), trig = num(p.entry).toFixed(ct.pp);
  try { await bg("POST", "/api/v2/mix/order/modify-tpsl-order", {orderId: ex.stop, marginCoin: "USDT", productType: PT, symbol: p.pair, triggerPrice: trig, triggerType: "mark_price", executePrice: "0", size: ""}); return {id: ex.stop, via: "modified"}; } catch (_e1) { /* try replace */ }
  try { const n = await bgPlan(p, "pos_loss", trig, {clientOid: `ttm${p.id}b`}); try { await bgCancel(p, [ex.stop], "pos_loss"); } catch (_c) { /* old stop stays as a backup */ } return {id: (n && n.orderId) || ex.stop, via: "replaced"}; } catch (_e2) { /* try cancel first */ }
  await bgCancel(p, [ex.stop], "pos_loss");
  try { const n = await bgPlan(p, "pos_loss", trig, {clientOid: `ttm${p.id}c`}); return {id: (n && n.orderId) || "ok", via: "cancelled and re-placed"}; }
  catch (e3) { try { await bgClose(p); } catch (_c) { /* ignore */ } throw new Error("stop could not be moved, position closed: " + String(e3).slice(0, 120)); }
}
// Trade is over (stop / entry stop / timeout / TP3): remove what is left and flatten anything still open on that side of the symbol.
async function bgFinish(p: any, ex: any): Promise<string> {
  const bad: string[] = [];
  try { await bgCancel(p, ex.tps || [], "profit_plan"); } catch (e) { bad.push("TPs: " + String(e).slice(0, 60)); }
  try { await bgCancel(p, [ex.stop], "pos_loss"); } catch (e) { bad.push("stop: " + String(e).slice(0, 60)); }
  try { await bgClose(p); } catch (_e) { /* nothing left to close is fine */ }
  return bad.length ? "cleanup warnings: " + bad.join("; ") : "cleaned up and flat";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: CORS});
  if (!(await adminCall(req))) return out({ok: false, reason: "not allowed"}, 401);
  const cfg = (await get("ttm_cbot_config?select=*&id=eq.1"))[0]; if (!cfg) return out({ok: false, reason: "run calls_bot.sql first"}, 500);
  let reqBody: any = {}; try { reqBody = await req.json(); } catch (_e) { /* no body */ }
  if (reqBody && reqBody.action === "bitget_test") {   // admin button: reads the account only, places nothing
    try {
      const a = await bg("GET", "/api/v2/mix/account/accounts", {productType: PT}), u = (a || []).find((x: any) => String(x.marginCoin).toUpperCase() === "USDT") || (a || [])[0];
      const pm = await bg("GET", "/api/v2/mix/account/account", {symbol: "BTCUSDT", productType: PT, marginCoin: "USDT"});
      return out({ok: true, test: `Connected to Bitget. Futures USDT equity ${u ? num(u.accountEquity ?? u.usdtEquity ?? 0).toFixed(2) : "unknown"}, available ${u ? num(u.available ?? 0).toFixed(2) : "unknown"}. Position mode: ${(pm && pm.posMode) || "unknown"}${pm && pm.posMode && pm.posMode !== "hedge_mode" ? " (the bot needs hedge mode!)" : ""}.`});
    } catch (e) { return out({ok: false, error: String(e).slice(0, 220)}); }
  }
  if (reqBody && reqBody.action === "bitget_status") {   // admin page: read-only snapshot of the Bitget bot account (balance, open positions, stops/TPs, closed trades). Places nothing.
    const res: any = {ok: true, at: new Date().toISOString()};
    const tryIt = async (k: string, fn: () => Promise<any>) => { try { res[k] = await fn(); } catch (e) { res[k + "_err"] = String(e).slice(0, 160); } };
    await tryIt("account", async () => { const a = await bg("GET", "/api/v2/mix/account/accounts", {productType: PT}), u = (a || []).find((x: any) => String(x.marginCoin).toUpperCase() === "USDT") || (a || [])[0] || {}; return {equity: num(u.accountEquity ?? u.usdtEquity ?? 0), available: num(u.available ?? 0), upl: num(u.unrealizedPL ?? 0)}; });
    await tryIt("positions", async () => { const d = await bg("GET", "/api/v2/mix/position/all-position", {productType: PT, marginCoin: "USDT"}); return (Array.isArray(d) ? d : []).map((x: any) => ({symbol: x.symbol, side: x.holdSide, size: num(x.total), entry: num(x.openPriceAvg), mark: num(x.markPrice), upl: num(x.unrealizedPL), lev: num(x.leverage), liq: num(x.liquidationPrice), t: num(x.cTime)})); });
    await tryIt("plans", async () => { const d = await bg("GET", "/api/v2/mix/order/orders-plan-pending", {productType: PT, planType: "profit_loss"}), L = (d && (d.entrustedList || d.list)) || (Array.isArray(d) ? d : []); return L.map((x: any) => ({symbol: x.symbol, side: String(x.posSide || x.holdSide || ""), type: String(x.planType || ""), trigger: num(x.triggerPrice), size: num(x.size)})); });
    await tryIt("history", async () => { const d = await bg("GET", "/api/v2/mix/position/history-position", {productType: PT, limit: "50"}), L = (d && d.list) || []; return L.map((x: any) => ({symbol: x.symbol, side: x.holdSide, entry: num(x.openAvgPrice), exit: num(x.closeAvgPrice), pnl: num(x.netProfit ?? x.pnl ?? 0), t: num(x.utime ?? x.ctime ?? 0)})); });
    return out(res);
  }
  if (!cfg.enabled) return out({ok: true, skipped: "bot is switched off"});
  const now = Date.now(), fee = num(cfg.fee_pct) / 100, log: string[] = []; let err = "", changed = false;
  const start = num(cfg.start_balance), risk = num(cfg.risk_pct) / 100, maxLev = num(cfg.max_lev), dir = String(cfg.direction || "both");
  const liveMode = String(cfg.live_mode || "off"), livePairs: string[] = cfg.live_pairs || [], scale = num(cfg.live_scale_pct || 10) / 100;
  let autoCache: number | null = null;
  const autoScale = async (): Promise<number> => {
    if (autoCache != null) return autoCache;
    const a = await bg("GET", "/api/v2/mix/account/accounts", {productType: PT}), u = (a || []).find((x: any) => String(x.marginCoin).toUpperCase() === "USDT") || (a || [])[0] || {};
    const eq = num(u.accountEquity ?? u.usdtEquity ?? 0);
    const paperPnl = (await get("ttm_cbot_positions?select=pnl&status=eq.closed")).reduce((t: number, x: any) => t + num(x.pnl || 0), 0), paperBal = start + paperPnl;
    if (!(eq > 0) || !(paperBal > 0)) throw new Error("equity " + eq + ", paper balance " + paperBal);
    autoCache = Math.min(1, eq / paperBal); return autoCache;
  };
  let liveBlock = cfg.live_halt ? "Live trading is halted (" + (cfg.live_halt_reason || "switched off by you") + ")" : "";
  // DRY RUN (mode 'dry'): write down the order that would go to Bitget, send nothing. LIVE (mode 'live'): send it to Bitget and log the result.
  const intent = async (p: any, kind: string, price: number) => {
    if (liveMode === "off") return;
    const map: Record<string, [string, number | null]> = {entry: ["entry", 100], tp1: ["tp1", 40], tp2: ["tp2", 30], tp3: ["tp3", 30], sl: ["close", null], be: ["close", null], timeout: ["close", null]};
    const m = map[kind]; if (!m) return;
    let status = "dry", note = "", exData: any = null;
    if (!livePairs.includes(p.pair)) { status = "blocked"; note = name(p.pair) + " is not on the live list"; }
    else if (liveBlock && kind === "entry") { status = "blocked"; note = liveBlock; }   // a halt only stops NEW trades: trades already open keep being managed (stop to entry, closes)
    else if (kind === "entry") {
      const openLive = (await get("ttm_cbot_orders?select=pos_id&action=eq.entry&status=in.(dry,sent)")).length - (await get("ttm_cbot_orders?select=pos_id&action=eq.close&status=in.(dry,sent)")).length;
      if (openLive >= num(cfg.live_max_open)) { status = "blocked"; note = "Live max open trades reached (" + cfg.live_max_open + ")"; }
    }
    let useScale = scale;
    if (cfg.live_auto_scale && status === "dry") {   // AUTO SIZE: live size = your real Bitget equity / the paper account, so every trade risks the same % of the real balance as paper does, times live_risk_pct / risk_pct when you set a separate live risk
      try { useScale = await autoScale(); const lr = num(cfg.live_risk_pct), pr = num(cfg.risk_pct); if (lr > 0 && pr > 0) useScale = useScale * lr / pr; } catch (e) { status = "blocked"; note = "Auto size could not read the Bitget balance: " + String(e).slice(0, 100); }
    }
    const notional = num(p.notional) * useScale;
    let text = kind === "entry" ? `${String(p.side).toUpperCase()} ${name(p.pair)} market, size $${notional.toFixed(2)}, stop ${px(num(p.sl0 ?? p.sl))}, TP1 ${px(num(p.tp1))} / TP2 ${px(num(p.tp2))} / TP3 ${px(num(p.tp3))}`
      : kind.startsWith("tp") ? `Take ${m[1]}% of ${name(p.pair)} ${p.side} at ${px(price)}${kind === "tp1" ? ", then move the stop to entry " + px(num(p.entry)) : ""}`
      : `Close the rest of ${name(p.pair)} ${p.side} at about ${px(price)} (${kind === "sl" ? "stop" : kind === "be" ? "stopped at entry" : "48 candle timeout"})`;
    if (status === "dry" && liveMode === "live") {
      try {
        if (kind === "entry") { const r = await bgOpen(p, notional); exData = r.ex; text = r.note; status = "sent"; await alertTg("\u{1F4E4} Bitget order sent: " + name(p.pair) + " " + String(p.side).toUpperCase(), r.note.slice(0, 180)); }
        else {
          const er = (await get(`ttm_cbot_orders?select=id,ex&pos_id=eq.${p.id}&action=eq.entry&status=eq.sent&limit=1`))[0];
          if (!er || !er.ex) { status = "blocked"; note = "no live Bitget trade exists for this paper trade"; }
          else if (kind === "tp1") { const r = await bgMoveStop(p, er.ex); if (r.id !== er.ex.stop) await rest(`ttm_cbot_orders?id=eq.${er.id}`, {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({ex: {...er.ex, stop: r.id}})}); status = "sent"; text = "TP1 reached: stop moved to entry " + px(num(p.entry)) + " (" + r.via + "). The exchange TP1 order takes the profit itself"; }
          else if (kind === "tp2") { status = "sent"; text = "TP2 reached. The exchange TP2 order takes the profit itself, nothing to send"; }
          else { const r = await bgFinish(p, er.ex); status = "sent"; text = text + ". " + r; }
        }
      } catch (e) { status = "failed"; note = String(e).slice(0, 220); await alertTg("⚠ Bitget order FAILED: " + name(p.pair) + " " + kind, note.slice(0, 180)); }
    }
    const lead = status === "dry" ? "WOULD SEND: " : status === "sent" ? "SENT: " : status === "failed" ? "FAILED: " : "NOT SENT: ";
    await rest("ttm_cbot_orders", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({pos_id: p.id ?? null, pair: p.pair, side: p.side, action: m[0], qty_pct: m[1], price, notional, sl: kind === "entry" ? num(p.sl0 ?? p.sl) : kind === "tp1" ? num(p.entry) : null, mode: liveMode, status, ex: exData, note: lead + (note ? note + ". " : "") + (status === "sent" || status === "dry" ? text : "")})});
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
    if (liveMode !== "off" && !liveBlock) {   // daily loss limit. LIVE: real Bitget trades closed since 00:00 UTC lost more than the limit % of the real balance at the start of the day. DRY RUN: the paper trades (nothing real exists). Either way it halts NEW trades only
      const dayStart = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00Z"), pct = num(cfg.live_daily_loss_pct);
      let todayPnl = 0, base = 0, what = "";
      if (liveMode === "live") {
        try {
          const a = await bg("GET", "/api/v2/mix/account/accounts", {productType: PT}), u = (a || []).find((x: any) => String(x.marginCoin).toUpperCase() === "USDT") || (a || [])[0] || {}, eq = num(u.accountEquity ?? u.usdtEquity ?? 0);
          const h = await bg("GET", "/api/v2/mix/position/history-position", {productType: PT, startTime: String(dayStart.getTime()), endTime: String(now), limit: "100"}), L = (h && h.list) || [];
          todayPnl = L.filter((x: any) => num(x.utime ?? x.ctime ?? 0) >= dayStart.getTime()).reduce((t: number, x: any) => t + num(x.netProfit ?? x.pnl ?? 0), 0);
          base = eq - todayPnl - num(u.unrealizedPL ?? 0); what = "real Bitget trades";
        } catch (e) { log.push("daily loss check could not read Bitget: " + String(e).slice(0, 80)); base = 0; }
      } else {
        todayPnl = (await get("ttm_cbot_positions?select=pnl&status=eq.closed&closed_at=gte." + dayStart.toISOString())).reduce((t: number, x: any) => t + num(x.pnl || 0), 0);
        base = start; what = "paper trades (dry run)";
      }
      if (base > 0 && pct > 0 && todayPnl < -base * pct / 100) {
        liveBlock = "daily loss limit reached"; await rest("ttm_cbot_config?id=eq.1", {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({live_halt: true, live_halt_reason: "daily loss limit reached " + new Date().toISOString().slice(0, 16) + ": " + what + " lost $" + Math.abs(todayPnl).toFixed(2) + " today"})});
        await alertTg("\u26D4 Live trading halted", "Daily loss limit reached on " + what + ". No NEW trades open until you clear it; trades already open are still managed."); }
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
    // 4) publish the REAL Bitget results for the members' page: one row per closed live trade, as a % of the account balance just before it closed (cash you added or took out does not count as profit). Only percentages are stored in ttm_cbot_live_pub, never dollar amounts.
    if (liveMode === "live") {
      try {   // the live trades open on Bitget right now, as percentages only (replaced on every run, so a closed trade disappears)
        const ac2 = await bg("GET", "/api/v2/mix/account/accounts", {productType: PT}), u2 = (ac2 || []).find((x: any) => String(x.marginCoin).toUpperCase() === "USDT") || (ac2 || [])[0], eq2 = u2 ? num(u2.accountEquity ?? u2.usdtEquity ?? 0) - num(u2.unrealizedPL ?? 0) : 0;
        const ps2 = await bg("GET", "/api/v2/mix/position/all-position", {productType: PT, marginCoin: "USDT"}), op2 = (Array.isArray(ps2) ? ps2 : []).filter((x: any) => num(x.total) > 0).map((x: any) => ({key: x.symbol + "|" + String(x.holdSide).toLowerCase(), pair: String(x.symbol), side: String(x.holdSide).toLowerCase(), lev: num(x.leverage), entry: num(x.openPriceAvg), mark: num(x.markPrice), ret_pct: eq2 > 0 ? Math.round(num(x.unrealizedPL) / eq2 * 100000) / 1000 : 0, opened_at: new Date(num(x.cTime) || Date.now()).toISOString()}));
        await rest("ttm_cbot_live_open?key=neq.__none__", {method: "DELETE"});
        if (op2.length) await rest("ttm_cbot_live_open", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify(op2)});
      } catch (e) { log.push("could not publish open live positions: " + String(e).slice(0, 80)); }
      try {
        const first = await get("ttm_cbot_orders?select=ts&status=eq.sent&action=eq.entry&order=ts.asc&limit=1");
        if (!first.length) log.push("live results: no sent entry orders found");
        if (first.length) {
          const dp0 = (Array.isArray(cfg.live_deposits) ? cfg.live_deposits : []).map((d: any) => new Date(d.t).getTime()).filter((t: number) => t > 0), since = Math.max(new Date(first[0].ts).getTime() - 120000, dp0.length ? Math.min.apply(null, dp0) : 0);   // trades before the first cash deposit were tiny test trades: not counted
          const acc = await bg("GET", "/api/v2/mix/account/accounts", {productType: PT}), us = (acc || []).find((x: any) => String(x.marginCoin).toUpperCase() === "USDT") || (acc || [])[0];
          const hh = await bg("GET", "/api/v2/mix/position/history-position", {productType: PT, startTime: String(since), endTime: String(now), limit: "100"});
          const trs = ((hh && hh.list) || []).map((x: any) => ({symbol: String(x.symbol), side: String(x.holdSide).toLowerCase(), entry: num(x.openAvgPrice), exit: num(x.closeAvgPrice), pnl: num(x.netProfit ?? x.pnl ?? 0), t: num(x.utime ?? x.ctime ?? 0)})).filter((x: any) => x.t >= since).sort((p: any, q: any) => p.t - q.t);
          log.push("live results: Bitget gave " + (((hh && hh.list) || []).length) + " closed positions since the first live order, " + trs.length + " counted" + (us ? "" : ", no account found"));
          if (us && trs.length) {
            const eqNow = num(us.accountEquity ?? us.usdtEquity ?? 0) - num(us.unrealizedPL ?? 0), pnlAll = trs.reduce((t: number, x: any) => t + x.pnl, 0);
            const deps = (Array.isArray(cfg.live_deposits) ? cfg.live_deposits : []).map((d: any) => ({t: new Date(d.t).getTime(), a: num(d.a)})).filter((d: any) => d.t && d.a), depSum = deps.reduce((t: number, d: any) => t + d.a, 0);
            const evs: any[] = deps.map((d: any) => ({t: d.t, k: "d", a: d.a})).concat([{t: trs[0].t - 1, k: "d", a: eqNow - pnlAll - depSum}], trs.map((x: any) => ({t: x.t, k: "t", x}))).sort((p: any, q: any) => p.t - q.t || (p.k === "d" ? -1 : 1));
            const fails = await get("ttm_cbot_orders?select=pair,ts&status=eq.failed&action=eq.entry&ts=gte." + new Date(since).toISOString());   // an entry whose protective stop could not be placed is closed again straight away: mark it as a protection close
            let bl = 0; const rows: any[] = [];
            for (const e of evs) {
              if (e.k === "d") { bl += e.a; continue; }
              if (bl > 0) rows.push({key: e.x.symbol + "|" + e.x.t, pair: e.x.symbol, side: e.x.side, entry: e.x.entry, exit_price: e.x.exit, ret_pct: Math.round(e.x.pnl / bl * 100000) / 1000, closed_at: new Date(e.x.t).toISOString(), why: fails.some((f: any) => f.pair === e.x.symbol && e.x.t - new Date(f.ts).getTime() >= 0 && e.x.t - new Date(f.ts).getTime() <= 900000) ? "protect" : null});
              bl += e.x.pnl;
            }
            if (rows.length) { const w = await rest("ttm_cbot_live_pub?on_conflict=key", {method: "POST", headers: {Prefer: "resolution=merge-duplicates,return=minimal"}, body: JSON.stringify(rows)}); log.push(w.ok ? "live results saved: " + rows.length : "live results NOT saved (" + w.status + "): " + (await w.text()).slice(0, 120)); }
            else log.push("live results: no rows (balance before the trades could not be worked out)");
          }
        }
      } catch (e) { log.push("could not publish live results: " + String(e).slice(0, 80)); }
    }
  } catch (e) { err = String(e).slice(0, 300); }
  await rest("ttm_cbot_config?id=eq.1", {method: "PATCH", headers: {Prefer: "return=minimal"}, body: JSON.stringify({last_tick: new Date().toISOString(), last_error: err || null})});
  return out({ok: !err, error: err || undefined, log});
});
