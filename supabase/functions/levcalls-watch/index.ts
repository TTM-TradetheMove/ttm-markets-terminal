import webpush from "npm:web-push@3.6.7";
// TTM Lev Calls alerts: a new Lev Call is announced once to everyone with access (admins, Team switch, Team badge), and when the person who posted a Lev Call posts an update (TP1 hit and move the stop to entry, a note,
// stop hit, closed), everyone who copied that call gets a phone alert. Called by the Lev Calls page right after the update is saved.
// Also runs every 5 minutes on a schedule (x-engine-key, see levcalls.sql): it checks the price of every OPEN call against its entry, targets and stop, posts the update by itself
// (TP1 / TP2 / TP3 hit, stop hit, back at entry after TP1, all targets hit), closes the call when it is over and sends the phone alert to everyone who copied it.
// Secrets: ENGINE_KEY, VAPID_PUBLIC / VAPID_PRIVATE (the same ones the other functions use; VAPID_SUBJECT is optional). Keep Verify JWT OFF.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-engine-key", "Access-Control-Allow-Methods": "POST, OPTIONS"};
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {...CORS, "Content-Type": "application/json"}});
const rest = (p: string, o: any = {}) => fetch(URL_ + "/rest/v1/" + p, {...o, headers: {...H, ...(o.headers || {})}});
const get = async (p: string) => { const r = await rest(p); const j = await r.json(); return Array.isArray(j) ? j : []; };
let vapidOk = false; let PURL = "";   // set per request: ?p=coinm for Coin-M calls
const dbg: {to: number, subs: number, sent: number, vapid: boolean, errors: string[]} = {to: 0, subs: 0, sent: 0, vapid: true, errors: []};
async function callerId(req: Request): Promise<string | null> {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /i, ""); if (!t) return null;
  const u = await fetch(URL_ + "/auth/v1/user", {headers: {apikey: KEY, Authorization: "Bearer " + t}}); if (!u.ok) return null;
  const j = await u.json(); return j && j.id ? String(j.id) : null;
}
async function pushTo(userIds: string[], title: string, body: string, openUrl?: string): Promise<number> {
  dbg.to += userIds.length; if (!userIds.length) return 0;
  try {
    const pub = Deno.env.get("VAPID_PUBLIC"), priv = Deno.env.get("VAPID_PRIVATE"), subj = Deno.env.get("VAPID_SUBJECT") || "https://ttm.markets"; if (!pub || !priv) { dbg.vapid = false; return 0; }
    if (!vapidOk) { webpush.setVapidDetails(subj.startsWith("mailto:") || subj.startsWith("http") ? subj : "mailto:" + subj, pub, priv); vapidOk = true; }
    const subs = await get(`ttm_push_subs?select=*&user_id=in.(${userIds.join(",")})`); dbg.subs += subs.length;
    const payload = JSON.stringify({title, body, tag: "levcall-" + Date.now(), url: openUrl || ("./levcalls/index.html" + (typeof PURL === "string" ? PURL : ""))});
    let n = 0;
    await Promise.all(subs.map(async (s: any) => {
      try { await webpush.sendNotification({endpoint: s.endpoint, keys: {p256dh: s.p256dh, auth: s.auth}}, payload, {TTL: 6 * 3600, urgency: "high"}); n++; dbg.sent++; }
      catch (e: any) { dbg.errors.push(String(e && e.statusCode || e).slice(0, 60)); if (e.statusCode === 404 || e.statusCode === 410) await rest("ttm_push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), {method: "DELETE"}); }
    }));
    return n;
  } catch (e) { dbg.errors.push(String(e).slice(0, 80)); return 0; }
}
// everyone who may use Lev Calls (same people as Holds): admins, the Team switch, or the Team badge
async function accessIds(): Promise<string[]> {
  const now = new Date().toISOString();
  const a = await get("ttm_profiles?select=id&or=(is_admin.eq.true,team.eq.true,and(plan.eq.pro,or(plan_until.is.null,plan_until.gt." + now + ")))"), b = await get("ttm_profiles?select=id&badges=cs.%7Bteam%7D");
  return [...new Set([...a, ...b].map((x: any) => String(x.id)))];
}
// everyone else with a phone alert switched on: they get a teaser for a new call, with no levels, so the call itself stays a Pro and Team benefit
async function teaserIds(have: string[]): Promise<string[]> {
  const rows = await get("ttm_push_subs?select=user_id"), skip = new Set(have);
  return [...new Set(rows.map((x: any) => String(x.user_id)))].filter((i) => !skip.has(i));
}
const px = (v: number) => v >= 1000 ? Math.round(v).toLocaleString("en-US") : v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(3) : v.toPrecision(4);
const TITLE: Record<string, (s: string) => string> = {
  tp1: (s) => `🎯 ${s}: TP1 hit · move your stop to entry`, tp2: (s) => `🎯 ${s}: TP2 hit`, tp3: (s) => `🎯 ${s}: TP3 hit`, tp4: (s) => `🎯 ${s}: TP4 hit`, tp5: (s) => `🎯 ${s}: TP5 hit`, tp6: (s) => `🎯 ${s}: TP6 hit`, add: (s) => `➕ ${s}: add to your position`,
  sl: (s) => `⚠ ${s}: stop hit`, closed: (s) => `✅ ${s}: call closed`, note: (s) => `📝 ${s}: update`,
};

// ---- automatic watcher: price vs each open call ----
const gj = async (u: string) => { const r = await fetch(u, {headers: {"User-Agent": "Mozilla/5.0 TTM-levcalls-watch"}}); if (!r.ok) throw new Error("http " + r.status); return r.json(); };
// candles since fromMs, oldest first: [startMs, open, high, low, close]
async function candles(sym: string, fromMs: number): Promise<number[][]> {
  if (!/(USDT|USDC)$/i.test(sym)) sym = sym.toUpperCase() + "USDT";
  const age = Date.now() - fromMs, iv = age < 3 * 864e5 ? 5 : 60;
  try {
    const j = await gj(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${sym}&interval=${iv}&start=${Math.floor(fromMs)}&end=${Date.now()}&limit=1000`);
    const L = j?.result?.list; if (!L || !L.length) throw new Error("empty");
    return L.map((x: any) => [Number(x[0]), Number(x[1]), Number(x[2]), Number(x[3]), Number(x[4])]).reverse();
  } catch (_e) {
    try {
      const L = await gj(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${iv === 5 ? "5m" : "1h"}&startTime=${Math.floor(fromMs)}&limit=1000`);
      if (!Array.isArray(L) || !L.length) throw new Error("no data for " + sym);
      return L.map((x: any) => [Number(x[0]), Number(x[1]), Number(x[2]), Number(x[3]), Number(x[4])]);
    } catch (_e2) {
      // coins that only trade on Bitget
      const j = await gj(`https://api.bitget.com/api/v2/mix/market/candles?symbol=${sym}&productType=USDT-FUTURES&granularity=${iv === 5 ? "5m" : "1H"}&startTime=${Math.floor(fromMs)}&endTime=${Date.now()}&limit=1000`);
      const L = j?.data; if (!Array.isArray(L) || !L.length) throw new Error("no data for " + sym);
      return L.map((x: any) => [Number(x[0]), Number(x[1]), Number(x[2]), Number(x[3]), Number(x[4])]).sort((a: number[], b: number[]) => a[0] - b[0]);
    }
  }
}
async function tick(): Promise<any> {
  const calls = await get("ttm_lev_calls?select=*&status=eq.open&published=eq.true&order=id.asc&limit=200");
  const log: string[] = []; let sent = 0;
  for (const c of calls) {
    try {
      const ups = await get(`ttm_lev_updates?select=kind&call_id=eq.${c.id}`), kinds = new Set(ups.map((u: any) => u.kind));
      if (kinds.has("sl") || kinds.has("closed")) continue;   // the poster already closed it by hand
      const long = c.side === "long", ent = (c.entries || []).filter((e: any) => Number(e.p) > 0), tps = (c.tps || []).filter((t: any) => Number(t.p) > 0);
      if (!ent.length) continue;
      const wsum = ent.reduce((a: number, e: any) => a + (Number(e.pct) || 0), 0) || ent.length;
      const avgE = ent.reduce((a: number, e: any) => a + Number(e.p) * ((Number(e.pct) || 0) || 1), 0) / (ent.reduce((a: number, e: any) => a + ((Number(e.pct) || 0) || 1), 0) || wsum);
      const e0 = Number(ent[0].p), sl = Number(c.sl);
      let tpHit = Math.max(Number(c.tp_hit) || 0, ...["tp1", "tp2", "tp3", "tp4", "tp5", "tp6"].map((k, i) => kinds.has(k) ? i + 1 : 0));
      let entered = !!c.entered_at || c.entry_type === "market", enteredAt: string | null = c.entered_at || (c.entry_type === "market" ? c.created_at : null);
      const created = new Date(c.created_at).getTime(), from = Math.max(created, c.last_chk ? new Date(c.last_chk).getTime() : created);
      const cs = await candles(String(c.feed_sym || c.sym), from - 5 * 60e3);
      const sym0 = (c.product === "coinm" ? "Coin-M " : "") + String(c.sym) + " " + String(c.side), ev: {kind: string, text: string, at: number, title?: string}[] = []; let closed = "", lastT = from;
      for (const k of cs) {
        const [t, , h, l] = k; if (t + 5 * 60e3 <= created) continue; lastT = t;
        const wasEntered = entered;
        if (!entered) {
          if (long ? l <= e0 : h >= e0) { entered = true; enteredAt = new Date(Math.max(t, created)).toISOString(); }
          else if (long ? l <= sl : h >= sl) { ev.push({kind: "closed", at: t, text: `Price reached the stop level (${px(sl)}) before the entry (${px(e0)}) was filled, so the setup is off. Call closed, nothing to do if you had not entered.`}); closed = "Stop level reached before entry"; break; }
          else if (tps.length && (long ? h >= Number(tps[0].p) : l <= Number(tps[0].p))) { ev.push({kind: "closed", at: t, text: `Price reached target 1 (${px(Number(tps[0].p))}) before the entry (${px(e0)}) was filled, so the setup is missed. Call closed.`}); closed = "Target reached before entry"; break; }
          else continue;
        }
        const stopP = tpHit >= 1 ? avgE : sl, atEntry = long ? stopP >= avgE : stopP <= avgE, fillCandle = !wasEntered && c.entry_type !== "market";   // a stop moved to entry is not hit by the candle that filled the entry
        if ((long ? l <= stopP : h >= stopP) && !(atEntry && fillCandle)) {
          if (tpHit >= 1) { ev.push({kind: "closed", at: t, text: `Price came back to the entry (${px(avgE)}) after TP${tpHit}. If you moved your stop to entry you are out at about break-even on the rest. Call closed.`}); closed = `Back at entry after TP${tpHit}`; }
          else { ev.push({kind: "sl", at: t, text: `Stop loss hit at ${px(sl)}. Call closed.`}); closed = "Stop hit"; }
          break;
        }
        while (tpHit < tps.length && (long ? h >= Number(tps[tpHit].p) : l <= Number(tps[tpHit].p))) {
          const i = tpHit; tpHit++;
          const tpx = Number(tps[i].p), mv = (long ? 1 : -1) * (tpx / avgE - 1) * 100, lv = Number(c.max_lev) || 0, pr = (mv >= 0 ? "+" : "") + mv.toFixed(1) + "%";
          const roi = lv > 1 ? `, about ${(mv * lv >= 0 ? "+" : "") + (mv * lv).toFixed(0)}% on margin at ${lv}x` : "";
          ev.push({kind: "tp" + Math.min(tpHit, 6), at: t, title: `🎯 ${sym0}: TP${tpHit} hit · ${pr} profit`,
            text: `Target ${tpHit} hit at ${px(tpx)}: ${pr} price move from your entry${roi}. ` + (tpHit === 1 ? "Take your first profit and move your stop loss to your entry price." : "Make sure your stop loss is at your entry price.")});
        }
        if (tps.length && tpHit >= tps.length) { ev.push({kind: "closed", at: t, text: "All targets hit. Call closed."}); closed = "All targets hit"; break; }
      }
      PURL = c.product === "coinm" ? "?p=coinm" : "";
      const copiers = [...new Set((await get(`ttm_lev_copies?select=user_id&call_id=eq.${c.id}`)).map((x: any) => String(x.user_id)))];
      const sym = (c.product === "coinm" ? "Coin-M " : "") + String(c.sym) + " " + String(c.side);
      for (const e of ev) {
        const r = await rest("ttm_lev_updates", {method: "POST", headers: {Prefer: "return=representation"}, body: JSON.stringify({call_id: c.id, kind: e.kind, text: "Auto-detected: " + e.text, notified: true, at: new Date(e.at).toISOString(), posted_by: c.posted_by})});
        if (!r.ok) { log.push(sym + " update failed"); continue; }
        sent += await pushTo(copiers, e.title || (TITLE[e.kind] || TITLE.note)(sym), e.text.slice(0, 180)); log.push(sym + " " + e.kind);
      }
      const patch: any = {last_chk: new Date(lastT).toISOString(), tp_hit: tpHit};
      if (enteredAt && !c.entered_at) patch.entered_at = enteredAt;
      if (closed) { patch.status = "closed"; patch.closed_at = new Date().toISOString(); patch.result_note = closed + " (auto)"; }
      await rest(`ttm_lev_calls?id=eq.${c.id}`, {method: "PATCH", body: JSON.stringify(patch)});
    } catch (e) { log.push(String(c.sym) + " failed: " + String(e).slice(0, 80)); }
  }
  return {ok: true, checked: calls.length, sent, log, dbg};
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: CORS});
  dbg.to = 0; dbg.subs = 0; dbg.sent = 0; dbg.vapid = true; dbg.errors = [];
  { const ek = Deno.env.get("ENGINE_KEY"); if (ek && req.headers.get("x-engine-key") === ek) return out(await tick()); }   // the 5-minute schedule
  const me = await callerId(req); if (!me) return out({ok: false, error: "Sign in first."}, 401);
  let body: any = {}; try { body = await req.json(); } catch (_e) { /* no body */ }
  if (body && body.action === "tick") {   // the Lev Calls page asks for a check when a poster or admin opens it (so it works even before the 5-minute schedule is set up)
    if (!(await accessIds()).includes(me)) return out({ok: false, error: "No access."}, 403);
    return out(await tick());
  }
  if (body && body.action === "announce") {   // a new call: tell everyone with access, once
    const c = (await get(`ttm_lev_calls?select=*&id=eq.${Number(body.call_id)}`))[0]; if (!c) return out({ok: false, error: "Call not found."});
    const pr = (await get(`ttm_profiles?select=is_admin&id=eq.${me}`))[0];
    if (!(pr && pr.is_admin) && String(c.posted_by) !== me) return out({ok: false, error: "Only the person who posted this call can announce it."}, 403);
    if (c.announced) return out({ok: true, sent: 0, already: true});
    const e0 = (c.entries || [])[0], tp1 = (c.tps || [])[0];
    const txt = String(c.thesis || "").trim() || ((c.entry_type === "market" ? "Market " : "Limit ") + (c.side === "long" ? "buy" : "sell") + (e0 ? " " + px(Number(e0.p)) : "") + " · stop " + px(Number(c.sl)) + (tp1 ? " · TP1 " + px(Number(tp1.p)) : "") + " · up to " + c.max_lev + "×");
    PURL = c.product === "coinm" ? "?p=coinm" : "";
    let xmNote = ""; try { const us = await get(`ttm_lev_updates?select=text&call_id=eq.${c.id}`); let xm = 0; for (const x of us) { const m = /\[xm:([0-9.]+)\]\s*$/.exec(String(x.text || "")); if (m) xm += Number(m[1]); } if (xm > 0) xmNote = " · +" + +xm.toFixed(1) + "% extra margin"; } catch (_) {}
  const ids = await accessIds(), sent = await pushTo(ids, `${c.product === "coinm" ? "🪙 New Coin-M Call" : "⚡ New Lev Call"}: ${c.sym} ${c.side}`, (txt + xmNote).slice(0, 180));
    const tz = await pushTo(await teaserIds(ids), `${c.product === "coinm" ? "🪙 New Coin-M Call" : "⚡ New Lev Call"}: ${c.sym} ${c.side}`, "Entry, stop and targets are for Pro and Team members. Tap to see how to join.", "./index.html");
    await rest(`ttm_lev_calls?id=eq.${c.id}`, {method: "PATCH", body: JSON.stringify({announced: true})});
    return out({ok: true, people: ids.length, sent, teasers: tz, dbg});
  }
  const u = (await get(`ttm_lev_updates?select=*&id=eq.${Number(body.update_id)}`))[0]; if (!u) return out({ok: false, error: "Update not found."});
  const call = (await get(`ttm_lev_calls?select=*&id=eq.${u.call_id}`))[0]; if (!call) return out({ok: false, error: "Call not found."});
  const prof = (await get(`ttm_profiles?select=is_admin&id=eq.${me}`))[0];
  if (!(prof && prof.is_admin) && String(call.posted_by) !== me) return out({ok: false, error: "Only the person who posted this call can alert its followers."}, 403);
  if (u.notified) return out({ok: true, sent: 0, already: true});
  const ids = [...new Set((await get(`ttm_lev_copies?select=user_id&call_id=eq.${call.id}`)).map((x: any) => String(x.user_id)))];
  PURL = call.product === "coinm" ? "?p=coinm" : "";
  const sym = (call.product === "coinm" ? "Coin-M " : "") + String(call.sym) + " " + String(call.side);
  const tx0 = String(u.text || ""), ttl = /^Call cancelled/.test(tx0) ? `🚫 ${sym}: call cancelled` : /^Levels changed/.test(tx0) ? `✏️ ${sym}: levels changed` : /^Extra margin added/.test(tx0) ? `⚖️ ${sym}: extra margin added` : /^Stop moved to entry/.test(tx0) ? `🛡 ${sym}: move your stop to entry` : /^Stop moved/.test(tx0) ? `🛡 ${sym}: stop moved` : (TITLE[u.kind] || TITLE.note)(sym);
  // @tags: a tagged member (with access to Lev Calls) gets their own alert instead of the general one
  const handles = [...new Set([...tx0.matchAll(/(?:^|[\s(])@([A-Za-z0-9_]{2,32})/g)].map((x) => x[1].toLowerCase()))].slice(0, 8);
  let tagIds: string[] = []; const tagRes: {h: string; s: string}[] = [];
  if (handles.length) {
    const acc = await accessIds(), norm = (v: any) => String(v || "").replace(/^@/, "").toLowerCase();
    const tp = await get(`ttm_profiles?select=id,tg_handle&or=(${handles.map((h) => `tg_handle.ilike.${h},tg_handle.ilike.@${h}`).join(",")})`);
    const bodyTx = String(tx0).replace(/\s*\[(add|exit):[^\]]*\]\s*$/, "").slice(0, 180);
    for (const h of handles) {
      const p = tp.find((x: any) => norm(x.tg_handle) === h);
      if (!p) { tagRes.push({h, s: "no member with that name"}); continue; }
      if (!acc.includes(String(p.id))) { tagRes.push({h, s: "no Lev Calls access"}); continue; }
      const n = await pushTo([String(p.id)], `👋 ${sym}: you were tagged`, bodyTx);
      tagRes.push({h, s: n > 0 ? "alert sent" : "no phone alerts registered (or the push failed)"}); tagIds.push(String(p.id));
    }
  }
  const allIds = ids.filter((x) => !tagIds.includes(x));
  const sent = await pushTo(allIds, ttl, String((u.text || "").replace(/\s*\[add:[0-9.]+:[0-9.]+\]\s*$/, "").replace(/\s*\[exit:[0-9.e-]+:[0-9.]+\]\s*$/, "").replace(/\s*\[xm:[0-9.]+\]\s*$/, "") || (u.kind === "tp1" ? "Take your first profit and move your stop loss to your entry price." : "Open Lev Calls for the details.")).slice(0, 180));
  await rest(`ttm_lev_updates?id=eq.${u.id}`, {method: "PATCH", body: JSON.stringify({notified: true})});
  return out({ok: true, copiers: ids.length, sent, tags: tagRes, dbg});
});
