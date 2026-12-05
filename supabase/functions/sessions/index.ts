import webpush from "npm:web-push@3.6.7";
// TTM Sessions: Zoom bookings.
//  new        (signed-in member, right after requesting) -> phone alert to the admin(s)
//  decide     (admin) accept or decline a request. Accept creates a unique Zoom meeting (or uses a link you paste) and tells the member
//  event_new  (admin) a group or special-event session was created: makes its Zoom meeting and tells everyone with access
//  cancelled  (signed-in member, after cancelling) -> tells the admin and deletes the Zoom meeting
//  tick       (every 5 minutes, ENGINE_KEY) -> new-request alerts that were missed, and reminders 30 minutes before a session
// Secrets: ENGINE_KEY, VAPID_PUBLIC, VAPID_PRIVATE (same as the other functions), and for automatic Zoom links
//          ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET (a Zoom Server-to-Server OAuth app). Keep Verify JWT OFF.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-engine-key", "Access-Control-Allow-Methods": "POST, OPTIONS"};
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {...CORS, "Content-Type": "application/json"}});
const rest = (p: string, o: any = {}) => fetch(URL_ + "/rest/v1/" + p, {...o, headers: {...H, ...(o.headers || {})}});
const get = async (p: string) => { const r = await rest(p); const j = await r.json(); return Array.isArray(j) ? j : []; };
const patch = (p: string, body: unknown) => rest(p, {method: "PATCH", body: JSON.stringify(body)});

let vapidOk = false;
const dbg: {to: number, subs: number, sent: number, vapid: boolean, errors: string[]} = {to: 0, subs: 0, sent: 0, vapid: true, errors: []};
async function userFrom(req: Request): Promise<string | null> {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /i, ""); if (!t) return null;
  const u = await fetch(URL_ + "/auth/v1/user", {headers: {apikey: KEY, Authorization: "Bearer " + t}}); if (!u.ok) return null;
  const j = await u.json(); return j && j.id ? String(j.id) : null;
}
const isAdmin = async (id: string | null) => { if (!id) return false; const p = await get(`ttm_profiles?select=is_admin&id=eq.${id}`); return !!(p[0] && p[0].is_admin); };
const engineCall = (req: Request) => { const s = Deno.env.get("ENGINE_KEY"); return !!s && req.headers.get("x-engine-key") === s; };
const adminIds = async (): Promise<string[]> => (await get("ttm_profiles?select=id&is_admin=eq.true")).map((x: any) => String(x.id));
async function accessIds(): Promise<string[]> {   // everyone who may open Sessions right now: admins/Team, plus the plan(s) ticked in the Admin access list
  const set = (await get("ttm_settings?select=value&key=eq.access"))[0], a: string[] = (set && set.value && set.value["c:sessions"]) || ["soon"];
  const staff = [...(await get("ttm_profiles?select=id&or=(is_admin.eq.true,team.eq.true)")), ...(await get("ttm_profiles?select=id&badges=cs.%7Bteam%7D"))];
  let plans: string[] = []; if (!a.includes("soon")) { const rk = a.includes("free") ? 0 : a.includes("premium") ? 1 : 2; plans = rk === 0 ? ["free", "premium", "pro", "crypto", "tradfi"] : rk === 1 ? ["premium", "pro", "crypto", "tradfi"] : ["pro"]; }
  const m = plans.length ? await get(`ttm_profiles?select=id,plan_until,plan&plan=in.(${plans.join(",")})`) : [];
  const ok = m.filter((x: any) => !x.plan_until || new Date(x.plan_until) > new Date() || x.plan === "free");
  return [...new Set([...staff, ...ok].map((x: any) => String(x.id)))];
}
async function pushTo(userIds: string[], title: string, body: string, url = "./sessions/index.html"): Promise<number> {
  dbg.to += userIds.length; if (!userIds.length) return 0;
  try {
    const pub = Deno.env.get("VAPID_PUBLIC"), priv = Deno.env.get("VAPID_PRIVATE"), subj = Deno.env.get("VAPID_SUBJECT") || "https://ttm.markets"; if (!pub || !priv) { dbg.vapid = false; return 0; }
    if (!vapidOk) { webpush.setVapidDetails(subj.startsWith("mailto:") || subj.startsWith("http") ? subj : "mailto:" + subj, pub, priv); vapidOk = true; }
    const subs = await get(`ttm_push_subs?select=*&user_id=in.(${userIds.join(",")})`); dbg.subs += subs.length;
    const payload = JSON.stringify({title, body, tag: "sess-" + Date.now(), url});
    let n = 0;
    await Promise.all(subs.map(async (s: any) => {
      try { await webpush.sendNotification({endpoint: s.endpoint, keys: {p256dh: s.p256dh, auth: s.auth}}, payload, {TTL: 6 * 3600, urgency: "high"}); n++; dbg.sent++; }
      catch (e: any) { dbg.errors.push(String(e && e.statusCode || e).slice(0, 60)); if (e.statusCode === 404 || e.statusCode === 410) await rest("ttm_push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), {method: "DELETE"}); }
    }));
    return n;
  } catch (e) { dbg.errors.push(String(e).slice(0, 80)); return 0; }
}
const cfg = async () => (await get("ttm_sess_cfg?select=*&id=eq.1"))[0] || {tz: "Australia/Sydney"};
const when = (iso: string, tz: string) => new Date(iso).toLocaleString("en-AU", {timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true});
const who = async (id: string) => { const p = (await get(`ttm_profiles?select=tg_handle,email&id=eq.${id}`))[0]; return p ? (p.tg_handle ? "@" + String(p.tg_handle).replace(/^@/, "") : (p.email || "A member")) : "A member"; };

// ---- Zoom (Server-to-Server OAuth). Returns null when the keys are not set, so the admin can paste a link instead.
async function zoomToken(): Promise<string | null> {
  const a = Deno.env.get("ZOOM_ACCOUNT_ID"), c = Deno.env.get("ZOOM_CLIENT_ID"), s = Deno.env.get("ZOOM_CLIENT_SECRET"); if (!a || !c || !s) return null;
  const r = await fetch(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(a)}`, {method: "POST", headers: {Authorization: "Basic " + btoa(c + ":" + s)}});
  const j = await r.json(); if (!r.ok || !j.access_token) throw new Error("Zoom sign-in failed: " + (j.reason || j.error || r.status)); return j.access_token;
}
async function zoomCreate(topic: string, startIso: string, minutes: number, agenda: string): Promise<{url: string, passcode: string, id: string} | null> {
  const tk = await zoomToken(); if (!tk) return null;
  const r = await fetch("https://api.zoom.us/v2/users/me/meetings", {method: "POST", headers: {Authorization: "Bearer " + tk, "Content-Type": "application/json"},
    body: JSON.stringify({topic: topic.slice(0, 200), type: 2, start_time: new Date(startIso).toISOString().replace(/\.\d+Z$/, "Z"), duration: minutes, timezone: "UTC", agenda: agenda.slice(0, 1000), settings: {join_before_host: false, waiting_room: true, mute_upon_entry: true, host_video: true, participant_video: true, approval_type: 2}})});
  const j = await r.json(); if (!r.ok || !j.join_url) throw new Error("Zoom could not create the meeting: " + (j.message || r.status));
  return {url: j.join_url, passcode: j.password || "", id: String(j.id)};
}
async function zoomDelete(id: string) { try { const tk = await zoomToken(); if (tk && id) await fetch(`https://api.zoom.us/v2/meetings/${id}`, {method: "DELETE", headers: {Authorization: "Bearer " + tk}}); } catch (_e) { /* best effort */ } }
async function defaultLink(): Promise<{url: string, passcode: string, id: string} | null> {   // the admin's own saved Zoom link (Availability tab)
  const z = (await get("ttm_sess_zoom?select=url,passcode&id=eq.1"))[0]; return z && z.url ? {url: z.url, passcode: z.passcode || "", id: ""} : null;
}
const saveLink = (kind: string, ref: number, l: {url: string, passcode: string, id: string}, auto: boolean) => rest("ttm_sess_links?on_conflict=kind,ref_id", {method: "POST", headers: {Prefer: "resolution=merge-duplicates"}, body: JSON.stringify({kind, ref_id: ref, url: l.url, passcode: l.passcode, zoom_id: l.id, auto})});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: CORS});
  dbg.to = 0; dbg.subs = 0; dbg.sent = 0; dbg.vapid = true; dbg.errors = [];
  let body: any = {}; try { body = await req.json(); } catch (_e) { /* no body */ }
  const act = String(body.action || "tick"), eng = engineCall(req), uid = eng ? null : await userFrom(req), adm = eng || await isAdmin(uid);
  if (!eng && !uid) return out({ok: false, error: "Sign in first."}, 401);
  const c = await cfg(), tz = c.tz || "Australia/Sydney";
  try {
    if (act === "new") {   // the member who just requested tells us; we alert the admin(s)
      const r = (await get(`ttm_sess_req?select=*&id=eq.${Number(body.id)}`))[0]; if (!r || (!adm && r.user_id !== uid)) return out({ok: false, error: "Not found."}, 404);
      if (r.notified_new || r.status !== "pending") return out({ok: true, skipped: true, dbg});
      const sent = await pushTo(await adminIds(), "📅 New Zoom request", `${await who(r.user_id)} · ${when(r.start_at, tz)} · ${r.minutes} min${r.topic ? " · " + String(r.topic).slice(0, 80) : ""}`);
      await patch(`ttm_sess_req?id=eq.${r.id}`, {notified_new: true}); return out({ok: true, sent, dbg});
    }
    if (act === "decide") {
      if (!adm) return out({ok: false, error: "Admin only."}, 403);
      const r = (await get(`ttm_sess_req?select=*&id=eq.${Number(body.id)}`))[0]; if (!r) return out({ok: false, error: "Request not found."}, 404);
      if (r.status !== "pending") return out({ok: false, error: "That request was already " + r.status + "."});
      if (body.decision === "decline") {
        const why = String(body.reason || "").slice(0, 300);
        await patch(`ttm_sess_req?id=eq.${r.id}`, {status: "declined", decline_reason: why, decided_at: new Date().toISOString()});
        const sent = await pushTo([r.user_id], "Zoom request declined", `${when(r.start_at, tz)} can't be done.${why ? " " + why : " Please pick another time."}`);
        return out({ok: true, sent, dbg});
      }
      let link: {url: string, passcode: string, id: string} | null = null, auto = false; const pasted = String(body.link || "").trim();
      if (pasted) { if (!/^https:\/\//i.test(pasted)) return out({ok: false, error: "The Zoom link must start with https://"}); link = {url: pasted, passcode: "", id: ""}; }
      else { try { link = await zoomCreate(`TTM Zoom with ${await who(r.user_id)}`, r.start_at, r.minutes, r.topic || "TTM session"); auto = !!link; } catch (e) { return out({ok: false, error: String(e).replace(/^Error: /, "")}); } }
      if (!link) link = await defaultLink();
      if (!link) return out({ok: false, error: "No Zoom link yet. Paste one in the box, or save your own Zoom link in the Availability tab so it is used every time."});
      await saveLink("req", r.id, link, auto);
      await patch(`ttm_sess_req?id=eq.${r.id}`, {status: "accepted", decided_at: new Date().toISOString()});
      const sent = await pushTo([r.user_id], "✅ Your Zoom is confirmed", `${when(r.start_at, tz)} · ${r.minutes} min. Open Sessions for your Zoom link.`);
      return out({ok: true, sent, auto, dbg});
    }
    if (act === "event_new") {
      if (!adm) return out({ok: false, error: "Admin only."}, 403);
      const e = (await get(`ttm_sess_events?select=*&id=eq.${Number(body.id)}`))[0]; if (!e) return out({ok: false, error: "Session not found."}, 404);
      let link: {url: string, passcode: string, id: string} | null = null, auto = false; const pasted = String(body.link || "").trim();
      if (pasted) { if (!/^https:\/\//i.test(pasted)) return out({ok: false, error: "The Zoom link must start with https://"}); link = {url: pasted, passcode: "", id: ""}; }
      else { try { link = await zoomCreate(e.title, e.start_at, e.minutes, e.description || e.title); auto = !!link; } catch (er) { return out({ok: false, error: String(er).replace(/^Error: /, "")}); } }
      if (!link) link = await defaultLink();
      if (!link) return out({ok: false, error: "The session was saved without a Zoom link. Paste a link, or save your own Zoom link in the Availability tab, then publish again."});
      await saveLink("event", e.id, link, auto);
      let sent = 0; if (!e.announced) { sent = await pushTo(await accessIds(), `🎥 New ${e.kind === "event" ? "special event" : "group session"}: ${e.title}`, `${when(e.start_at, tz)} · ${e.minutes} min${e.capacity ? " · " + e.capacity + " seats" : ""}. Open Sessions to join.`); await patch(`ttm_sess_events?id=eq.${e.id}`, {announced: true}); }
      return out({ok: true, sent, auto, dbg});
    }
    if (act === "event_cancel") {
      if (!adm) return out({ok: false, error: "Admin only."}, 403);
      const e = (await get(`ttm_sess_events?select=*&id=eq.${Number(body.id)}`))[0]; if (!e) return out({ok: false, error: "Session not found."}, 404);
      await patch(`ttm_sess_events?id=eq.${e.id}`, {cancelled: true});
      const l = (await get(`ttm_sess_links?select=zoom_id,auto&kind=eq.event&ref_id=eq.${e.id}`))[0]; if (l && l.auto) await zoomDelete(l.zoom_id);
      const who2 = (await get(`ttm_sess_rsvp?select=user_id&event_id=eq.${e.id}`)).map((x: any) => String(x.user_id));
      const sent = await pushTo(who2, "Session cancelled", `${e.title} on ${when(e.start_at, tz)} has been cancelled.`); return out({ok: true, sent, dbg});
    }
    if (act === "cancelled") {
      const r = (await get(`ttm_sess_req?select=*&id=eq.${Number(body.id)}`))[0]; if (!r || (!adm && r.user_id !== uid)) return out({ok: false, error: "Not found."}, 404);
      const l = (await get(`ttm_sess_links?select=zoom_id,auto&kind=eq.req&ref_id=eq.${r.id}`))[0]; if (l && l.auto) await zoomDelete(l.zoom_id);
      if (r.user_id === uid) await pushTo(await adminIds(), "Zoom booking cancelled", `${await who(r.user_id)} cancelled ${when(r.start_at, tz)}.`);
      else await pushTo([r.user_id], "Zoom booking cancelled", `${when(r.start_at, tz)} was cancelled by TTM. Please pick another time.`);
      return out({ok: true, dbg});
    }
    if (act === "test") { if (!uid) return out({ok: false, error: "Open this from the Sessions page while signed in."}); const sent = await pushTo([uid], "🔔 TTM Sessions test", "If you can see this, Sessions alerts reach this phone."); return out({ok: true, sent, dbg}); }
    // tick: every 5 minutes
    if (!adm) return out({ok: false, error: "not allowed"}, 401);
    let sent = 0; const log: string[] = [], now = Date.now();
    for (const r of await get("ttm_sess_req?select=*&status=eq.pending&notified_new=eq.false&created_at=lt." + encodeURIComponent(new Date(now - 60000).toISOString()))) {
      sent += await pushTo(await adminIds(), "📅 New Zoom request", `${await who(r.user_id)} · ${when(r.start_at, tz)} · ${r.minutes} min`); await patch(`ttm_sess_req?id=eq.${r.id}`, {notified_new: true}); log.push("req " + r.id);
    }
    const soon = new Date(now + 32 * 60000).toISOString(), from = new Date(now).toISOString();
    for (const r of await get(`ttm_sess_req?select=*&status=eq.accepted&reminded=eq.false&start_at=gt.${encodeURIComponent(from)}&start_at=lt.${encodeURIComponent(soon)}`)) {
      sent += await pushTo([r.user_id, ...(await adminIds())], "⏰ Zoom in 30 minutes", `${when(r.start_at, tz)} · ${r.minutes} min. Open Sessions for the link.`); await patch(`ttm_sess_req?id=eq.${r.id}`, {reminded: true}); log.push("remind " + r.id);
    }
    for (const e of await get(`ttm_sess_events?select=*&cancelled=eq.false&reminded=eq.false&start_at=gt.${encodeURIComponent(from)}&start_at=lt.${encodeURIComponent(soon)}`)) {
      const ids = (await get(`ttm_sess_rsvp?select=user_id&event_id=eq.${e.id}`)).map((x: any) => String(x.user_id));
      sent += await pushTo([...new Set([...ids, ...(await adminIds())])], `⏰ ${e.title} starts in 30 minutes`, "Open Sessions for the Zoom link."); await patch(`ttm_sess_events?id=eq.${e.id}`, {reminded: true}); log.push("event " + e.id);
    }
    return out({ok: true, sent, log, dbg});
  } catch (e) { return out({ok: false, error: String(e).slice(0, 200)}, 500); }
});
