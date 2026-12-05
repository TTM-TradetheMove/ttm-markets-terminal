import webpush from "npm:web-push@3.6.7";
// TTM Lev Calls alerts: a new Lev Call is announced once to everyone with access (admins, Team switch, Team badge), and when the person who posted a Lev Call posts an update (TP1 hit and move the stop to entry, a note,
// stop hit, closed), everyone who copied that call gets a phone alert. Called by the Lev Calls page right after the update is saved.
// Secrets: VAPID_PUBLIC / VAPID_PRIVATE (the same ones the other functions use; VAPID_SUBJECT is optional). Keep Verify JWT OFF.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS"};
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
async function pushTo(userIds: string[], title: string, body: string): Promise<number> {
  dbg.to += userIds.length; if (!userIds.length) return 0;
  try {
    const pub = Deno.env.get("VAPID_PUBLIC"), priv = Deno.env.get("VAPID_PRIVATE"), subj = Deno.env.get("VAPID_SUBJECT") || "https://ttm.markets"; if (!pub || !priv) { dbg.vapid = false; return 0; }
    if (!vapidOk) { webpush.setVapidDetails(subj.startsWith("mailto:") || subj.startsWith("http") ? subj : "mailto:" + subj, pub, priv); vapidOk = true; }
    const subs = await get(`ttm_push_subs?select=*&user_id=in.(${userIds.join(",")})`); dbg.subs += subs.length;
    const payload = JSON.stringify({title, body, tag: "levcall-" + Date.now(), url: "./levcalls/index.html" + (typeof PURL === "string" ? PURL : "")});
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
  const a = await get("ttm_profiles?select=id&or=(is_admin.eq.true,team.eq.true)"), b = await get("ttm_profiles?select=id&badges=cs.%7Bteam%7D");
  return [...new Set([...a, ...b].map((x: any) => String(x.id)))];
}
const px = (v: number) => v >= 1000 ? Math.round(v).toLocaleString("en-US") : v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(3) : v.toPrecision(4);
const TITLE: Record<string, (s: string) => string> = {
  tp1: (s) => `🎯 ${s}: TP1 hit · move your stop to entry`, tp2: (s) => `🎯 ${s}: TP2 hit`, tp3: (s) => `🎯 ${s}: final target hit`,
  sl: (s) => `⚠ ${s}: stop hit`, closed: (s) => `✅ ${s}: call closed`, note: (s) => `📝 ${s}: update`,
};
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: CORS});
  dbg.to = 0; dbg.subs = 0; dbg.sent = 0; dbg.vapid = true; dbg.errors = [];
  const me = await callerId(req); if (!me) return out({ok: false, error: "Sign in first."}, 401);
  let body: any = {}; try { body = await req.json(); } catch (_e) { /* no body */ }
  if (body && body.action === "announce") {   // a new call: tell everyone with access, once
    const c = (await get(`ttm_lev_calls?select=*&id=eq.${Number(body.call_id)}`))[0]; if (!c) return out({ok: false, error: "Call not found."});
    const pr = (await get(`ttm_profiles?select=is_admin&id=eq.${me}`))[0];
    if (!(pr && pr.is_admin) && String(c.posted_by) !== me) return out({ok: false, error: "Only the person who posted this call can announce it."}, 403);
    if (c.announced) return out({ok: true, sent: 0, already: true});
    const e0 = (c.entries || [])[0], tp1 = (c.tps || [])[0];
    const txt = String(c.thesis || "").trim() || ((c.entry_type === "market" ? "Market " : "Limit ") + (c.side === "long" ? "buy" : "sell") + (e0 ? " " + px(Number(e0.p)) : "") + " · stop " + px(Number(c.sl)) + (tp1 ? " · TP1 " + px(Number(tp1.p)) : "") + " · up to " + c.max_lev + "×");
    PURL = c.product === "coinm" ? "?p=coinm" : "";
  const ids = await accessIds(), sent = await pushTo(ids, `${c.product === "coinm" ? "🪙 New Coin-M Call" : "⚡ New Lev Call"}: ${c.sym} ${c.side}`, txt.slice(0, 180));
    await rest(`ttm_lev_calls?id=eq.${c.id}`, {method: "PATCH", body: JSON.stringify({announced: true})});
    return out({ok: true, people: ids.length, sent, dbg});
  }
  const u = (await get(`ttm_lev_updates?select=*&id=eq.${Number(body.update_id)}`))[0]; if (!u) return out({ok: false, error: "Update not found."});
  const call = (await get(`ttm_lev_calls?select=*&id=eq.${u.call_id}`))[0]; if (!call) return out({ok: false, error: "Call not found."});
  const prof = (await get(`ttm_profiles?select=is_admin&id=eq.${me}`))[0];
  if (!(prof && prof.is_admin) && String(call.posted_by) !== me) return out({ok: false, error: "Only the person who posted this call can alert its followers."}, 403);
  if (u.notified) return out({ok: true, sent: 0, already: true});
  const ids = [...new Set((await get(`ttm_lev_copies?select=user_id&call_id=eq.${call.id}`)).map((x: any) => String(x.user_id)))];
  PURL = call.product === "coinm" ? "?p=coinm" : "";
  const sym = (call.product === "coinm" ? "Coin-M " : "") + String(call.sym) + " " + String(call.side);
  const sent = await pushTo(ids, (TITLE[u.kind] || TITLE.note)(sym), String(u.text || (u.kind === "tp1" ? "Take your first profit and move your stop loss to your entry price." : "Open Lev Calls for the details.")).slice(0, 180));
  await rest(`ttm_lev_updates?id=eq.${u.id}`, {method: "PATCH", body: JSON.stringify({notified: true})});
  return out({ok: true, copiers: ids.length, sent, dbg});
});
