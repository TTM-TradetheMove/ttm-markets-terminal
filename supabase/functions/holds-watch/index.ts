import webpush from "npm:web-push@3.6.7";
// TTM Holds watcher: runs every hour. Updates each long-term call's price, then tells FOLLOWERS (phone push) when
//  - the price enters the accumulate zone,   - the last completed WEEKLY close is below the invalidation level,
//  - a target is hit,                         - an update was posted to the call's log.
// A newly posted call is announced once to everyone with Holds access (admins, Team switch, Team badge).
// Each alert is sent once (remembered in ttm_hold_state). Prices: Bybit spot (Binance spot if Bybit refuses this server) or Yahoo (gold, silver, stocks, ETFs).
// Secrets: ENGINE_KEY, VAPID_PUBLIC / VAPID_PRIVATE (the same ones the other functions use; VAPID_SUBJECT is optional). Keep Verify JWT OFF.
const URL_ = Deno.env.get("SUPABASE_URL")!, KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-engine-key", "Access-Control-Allow-Methods": "POST, OPTIONS"};
const out = (o: unknown, s = 200) => new Response(JSON.stringify(o), {status: s, headers: {...CORS, "Content-Type": "application/json"}});
const rest = (p: string, o: any = {}) => fetch(URL_ + "/rest/v1/" + p, {...o, headers: {...H, ...(o.headers || {})}});
const get = async (p: string) => { const r = await rest(p); const j = await r.json(); return Array.isArray(j) ? j : []; };
const num = (x: unknown) => Number(x);
const px = (v: number) => v >= 1000 ? Math.round(v).toLocaleString("en-US") : v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(3) : v.toPrecision(4);
const gj = async (u: string) => { const r = await fetch(u, {headers: {"User-Agent": "Mozilla/5.0 TTM-holds-watch"}}); if (!r.ok) throw new Error("http " + r.status); return r.json(); };

let vapidOk = false;
const dbg: {to: number, subs: number, sent: number, vapid: boolean, errors: string[]} = {to: 0, subs: 0, sent: 0, vapid: true, errors: []};   // shown in the response, so a quiet run can be explained
async function adminCall(req: Request): Promise<boolean> {
  const secret = Deno.env.get("ENGINE_KEY"); if (secret && req.headers.get("x-engine-key") === secret) return true;
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /i, ""); if (!t) return false;
  const u = await fetch(URL_ + "/auth/v1/user", {headers: {apikey: KEY, Authorization: "Bearer " + t}}); if (!u.ok) return false;
  const id = (await u.json()).id; const p = await get(`ttm_profiles?select=is_admin&id=eq.${id}`); return !!(p[0] && p[0].is_admin);
}

async function callerId(req: Request): Promise<string | null> {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer /i, ""); if (!t) return null;
  const u = await fetch(URL_ + "/auth/v1/user", {headers: {apikey: KEY, Authorization: "Bearer " + t}}); if (!u.ok) return null;
  const j = await u.json(); return j && j.id ? String(j.id) : null;
}
// everyone who may use Holds: admins, the Team switch, or the Team badge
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

// last price, the weekly closes for about two years (for the chart on the page), and the last COMPLETED weekly close (t = that candle's open time in ms)
type Q = {px: number, wk: number | null, wkT: number | null, hist: number[][]};
const fin = (hist: number[][], price: number): Q => { const i = hist.length - 2; return {px: price, wk: i >= 0 ? hist[i][1] : null, wkT: i >= 0 ? hist[i][0] : null, hist}; };
async function quote(src: string, sym: string): Promise<Q> {
  if (src !== "yahoo" && !/(USDT|USDC)$/i.test(sym)) sym = sym.toUpperCase() + "USDT";   // a crypto call saved as "BTC" is checked as BTCUSDT
  if (src === "yahoo") {
    const j = await gj(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1wk&range=2y`);
    const r = j?.chart?.result?.[0]; if (!r) throw new Error("no data for " + sym);
    const ts: number[] = r.timestamp || [], cl: (number | null)[] = r.indicators?.quote?.[0]?.close || [], hist: number[][] = [];
    ts.forEach((t, k) => { if (cl[k] != null) hist.push([t * 1000, num(cl[k])]); });
    const price = num(r.meta?.regularMarketPrice ?? (hist.length ? hist[hist.length - 1][1] : 0)); if (!(price > 0) || hist.length < 2) throw new Error("no price for " + sym);
    hist[hist.length - 1][1] = price;   // the last candle is the week still forming
    return fin(hist, price);
  }
  try {
    const j = await gj(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${sym}&interval=W&limit=110`);
    const L = j?.result?.list; if (!L || L.length < 2) throw new Error("empty");   // newest first
    const hist = L.map((x: any) => [num(x[0]), num(x[4])]).reverse(); return fin(hist, hist[hist.length - 1][1]);
  } catch (_e) {
    const L = await gj(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=1w&limit=110`); if (!Array.isArray(L) || L.length < 2) throw new Error("no data for " + sym);   // oldest first
    const hist = L.map((x: any) => [num(x[0]), num(x[4])]); return fin(hist, hist[hist.length - 1][1]);
  }
}

async function pushTo(userIds: string[], title: string, body: string, openUrl?: string): Promise<number> {
  dbg.to += userIds.length; if (!userIds.length) return 0;
  try {
    const pub = Deno.env.get("VAPID_PUBLIC"), priv = Deno.env.get("VAPID_PRIVATE"), subj = Deno.env.get("VAPID_SUBJECT") || "https://ttm.markets"; if (!pub || !priv) { dbg.vapid = false; return 0; }
    if (!vapidOk) { webpush.setVapidDetails(subj.startsWith("mailto:") || subj.startsWith("http") ? subj : "mailto:" + subj, pub, priv); vapidOk = true; }
    const subs = await get(`ttm_push_subs?select=*&user_id=in.(${userIds.join(",")})`); dbg.subs += subs.length;
    const payload = JSON.stringify({title, body, tag: "hold-" + Date.now(), url: openUrl || "./holds/index.html"});
    let n = 0;
    await Promise.all(subs.map(async (s: any) => {
      try { await webpush.sendNotification({endpoint: s.endpoint, keys: {p256dh: s.p256dh, auth: s.auth}}, payload, {TTL: 6 * 3600, urgency: "normal"}); n++; dbg.sent++; }
      catch (e: any) { dbg.errors.push(String(e && e.statusCode || e).slice(0, 60)); if (e.statusCode === 404 || e.statusCode === 410) await rest("ttm_push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), {method: "DELETE"}); }
    }));
    return n;
  } catch (e) { dbg.errors.push(String(e).slice(0, 80)); return 0; }
}

// Polls that have run out: the person who posted each one gets an alert with the final results (once; remembered in ttm_poll_done, see supabase/polls_end.sql).
async function pollsDone(): Promise<number> {
  const since = new Date(Date.now() - 45 * 864e5).toISOString();
  const msgs = (await get(`ttm_room_msgs?select=id,room,user_id,body,poll&poll=not.is.null&ts=gt.${since}&order=ts.desc&limit=200`)).filter((m: any) => m.poll && Number(m.poll.ends) > 0 && Number(m.poll.ends) <= Date.now());
  if (!msgs.length) return 0;
  const done = new Set((await get(`ttm_poll_done?select=msg_id&msg_id=in.(${msgs.map((m: any) => m.id).join(",")})`)).map((x: any) => x.msg_id));
  let n = 0;
  for (const m of msgs.filter((x: any) => !done.has(x.id))) {
    const votes = await get(`ttm_room_votes?select=user_id,opt&msg_id=eq.${m.id}`), opts: string[] = Array.isArray(m.poll.opts) ? m.poll.opts : [];
    const cnt = opts.map((_: any, i: number) => votes.filter((v: any) => v.opt === i).length), mx = Math.max(0, ...cnt), voters = new Set(votes.map((v: any) => v.user_id)).size;
    const lead = mx > 0 ? opts.filter((_: any, i: number) => cnt[i] === mx).join(" / ") : "", all = opts.map((o: string, i: number) => `${o} ${votes.length ? Math.round(cnt[i] / votes.length * 100) : 0}%`).join(" · ");
    const r = await rest("ttm_poll_done", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=minimal"}, body: JSON.stringify({msg_id: m.id})}); if (!r.ok) continue;
    n += await pushTo([String(m.user_id)], `📊 Poll closed: ${String(m.poll.q || m.body || "").slice(0, 60)}`, (lead ? `Top: ${lead}. ` : "No votes. ") + `${voters} voter${voters === 1 ? "" : "s"}. ${all}`.slice(0, 170), "./index.html");
  }
  return n;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", {headers: CORS});
  dbg.to = 0; dbg.subs = 0; dbg.sent = 0; dbg.vapid = true; dbg.errors = [];   // fresh counts for every run
  if (!(await adminCall(req))) return out({ok: false, reason: "not allowed"}, 401);
  let body: any = {}; try { body = await req.json(); } catch (_e) { /* no body */ }
  if (body && body.action === "quote") {   // the admin form asks for a price to check the symbol and fill in "called at"
    try { const q = await quote(String(body.src || "bybit"), String(body.feed_sym || "").trim()); return out({ok: true, px: q.px}); }
    catch (e) { return out({ok: false, error: String(e).slice(0, 160)}); }
  }
  if (body && body.action === "test") {   // a test alert to the person pressing the button, with the reason if it does not arrive
    const id = await callerId(req); if (!id) return out({ok: false, error: "Open this from the Holds page while signed in."});
    const sent = await pushTo([id], "🔔 TTM Holds test", "If you can see this, Holds alerts reach this phone."); return out({ok: true, sent, dbg});
  }
  if (body && body.action === "polls") {   // the terminal asks for the closed-poll results alert right after you close a poll
    let n = 0; try { n = await pollsDone(); } catch (e) { dbg.errors.push("polls " + String(e).slice(0, 60)); } return out({ok: true, polls: n, dbg});
  }
  if (body && body.action === "announce" && body.hold_id) {   // send the new-call alert now, to everyone with Holds access, whatever the log says
    const hh = (await get(`ttm_holds?select=*&id=eq.${Number(body.hold_id)}`))[0]; if (!hh) return out({ok: false, error: "That call was not found."});
    const ids0 = await accessIds(); let sent = await pushTo(ids0, `📌 New long-term call: ${hh.sym}`, String(hh.thesis || hh.name || "Open Holds for the plan.").slice(0, 160));
    sent += await pushTo(await teaserIds(ids0), `📌 New long-term call: ${hh.sym}`, "The plan, zone and targets are for Pro and Team members. Tap to see how to join.", "./index.html");
    await rest(`ttm_hold_updates?hold_id=eq.${hh.id}&kind=eq.call`, {method: "PATCH", body: JSON.stringify({notified: true})});
    return out({ok: true, sent, dbg});
  }
  let pollsSent = 0; try { pollsSent = await pollsDone(); } catch (e) { dbg.errors.push("polls " + String(e).slice(0, 60)); }
  const holds = await get("ttm_holds?select=*&published=eq.true");
  const log: string[] = []; let sent = 0, checked = 0;
  for (const h of holds) {
    try {
      const q = await quote(h.src, h.feed_sym); checked++;
      await rest(`ttm_holds?id=eq.${h.id}`, {method: "PATCH", body: JSON.stringify({last_px: q.px, last_px_at: new Date().toISOString(), hist: q.hist})});
      if (h.status === "Exited" || h.closed_at) continue;
      // outcome tracking for the win rate: first time in the zone, highest target reached, weekly close below invalidation
      const oc: any = {}, nowIso = new Date().toISOString();
      const hasZone = h.zone_lo != null && h.zone_hi != null, inZoneNow = hasZone && q.px >= num(h.zone_lo) && q.px <= num(h.zone_hi);
      if (!h.entered_at && inZoneNow) { oc.entered_at = nowIso; h.entered_at = nowIso; }
      let tpHi = Number(h.tp_hit) || 0;
      if (h.entered_at || !hasZone) for (const i of [1, 2, 3]) { const t = h["t" + i]; if (t != null && q.px >= num(t)) tpHi = Math.max(tpHi, i); }
      if (tpHi !== (Number(h.tp_hit) || 0)) oc.tp_hit = tpHi;
      if (!h.stopped_at && h.invalid != null && q.wk != null && q.wk < num(h.invalid)) oc.stopped_at = nowIso;
      if (Object.keys(oc).length) { try { await rest(`ttm_holds?id=eq.${h.id}`, {method: "PATCH", body: JSON.stringify(oc)}); } catch (_e) { /* outcome columns not added yet (run holds.sql) */ } }
      const fol = (await get(`ttm_hold_follows?select=user_id&hold_id=eq.${h.id}`)).map((f: any) => f.user_id);
      const st: Record<string, string> = {}; (await get(`ttm_hold_state?select=key,val&hold_id=eq.${h.id}`)).forEach((s: any) => { st[s.key] = s.val; });
      const save = (key: string, val: string) => rest("ttm_hold_state?on_conflict=hold_id,key", {method: "POST", headers: {Prefer: "resolution=merge-duplicates"}, body: JSON.stringify({hold_id: h.id, key, val, at: new Date().toISOString()})});
      const tell = async (title: string, text: string) => { sent += await pushTo(fol, title, text); };
      const name = h.sym;
      // 1. zone
      if (h.zone_lo != null && h.zone_hi != null) {
        const inz = q.px >= num(h.zone_lo) && q.px <= num(h.zone_hi), was = st["zone"];
        if (was === undefined) await save("zone", inz ? "in" : "out");   // first look: just remember it
        else if (inz && was !== "in") { await tell(`📍 ${name} is in the accumulate zone`, `Price ${px(q.px)}. Zone ${px(num(h.zone_lo))} to ${px(num(h.zone_hi))}. Open Holds for the plan.`); await save("zone", "in"); log.push(name + " zone in"); }
        else if (!inz && was === "in") await save("zone", "out");
      }
      // 2. invalidation: last completed weekly close below the level
      if (h.invalid != null && q.wk != null && q.wkT != null && q.wk < num(h.invalid) && st["inv"] !== String(q.wkT)) {
        await tell(`⚠ ${name}: weekly close below invalidation`, `Last weekly close ${px(q.wk)} is under ${px(num(h.invalid))}. Time to review the call.`); await save("inv", String(q.wkT)); log.push(name + " invalidation");
      }
      // 3. targets (once per target level)
      for (const k of ["t1", "t2", "t3", "t4", "t5"]) {
        const t = h[k]; if (t == null) continue;
        if (q.px >= num(t) && st[k] !== String(t)) { await tell(`🎯 ${name} hit target ${k.slice(1)}`, `Price ${px(q.px)} reached ${px(num(t))}. Check Holds for the plan.`); await save(k, String(t)); log.push(name + " " + k); }
      }
    } catch (e) { log.push(h.sym + " failed: " + String(e).slice(0, 80)); }
  }
  // 4. new log entries: a new call goes to everyone with access; status changes, level changes and notes go to followers. Each is sent once
  const ups = await get("ttm_hold_updates?select=*&notified=eq.false&order=at.asc&limit=50");
  for (const u of ups) {
    try {
      const h = holds.find((x: any) => x.id === u.hold_id);
      if (!h) {
        if (u.kind === "call" && (await get(`ttm_holds?select=id&id=eq.${u.hold_id}`)).length) continue;   // a draft: tell people when it is published
        await rest(`ttm_hold_updates?id=eq.${u.id}`, {method: "PATCH", body: JSON.stringify({notified: true})}); continue;
      }
      if (u.kind === "call") {   // a new long-term call: tell everyone who has access to Holds (admins, Team switch or Team badge), once
        const who = await accessIds();
        sent += await pushTo(who, `📌 New long-term call: ${h.sym}`, String(h.thesis || h.name || "Open Holds for the plan.").slice(0, 160));
        sent += await pushTo(await teaserIds(who), `📌 New long-term call: ${h.sym}`, "The plan, zone and targets are for Pro and Team members. Tap to see how to join.", "./index.html");
      } else {
        let fol = (await get(`ttm_hold_follows?select=user_id&hold_id=eq.${h.id}`)).map((f: any) => f.user_id);
        // @tags: a tagged member with access to Holds gets their own alert instead of the follower one
        const hs = [...new Set([...String(u.text || "").matchAll(/(?:^|[\s(])@([A-Za-z0-9_]{2,32})/g)].map((x) => x[1].toLowerCase()))].slice(0, 8);
        if (hs.length) {
          const acc = await accessIds(), norm = (v: any) => String(v || "").replace(/^@/, "").toLowerCase();
          const tp = await get(`ttm_profiles?select=id,tg_handle&or=(${hs.map((x) => `tg_handle.ilike.${x},tg_handle.ilike.@${x}`).join(",")})`);
          const tIds = tp.filter((p: any) => hs.includes(norm(p.tg_handle)) && acc.includes(String(p.id))).map((p: any) => String(p.id));
          if (tIds.length) { sent += await pushTo(tIds, `👋 ${h.sym}: you were tagged`, String(u.text).slice(0, 180)); fol = fol.filter((f: any) => !tIds.includes(String(f))); }
        }
        sent += await pushTo(fol, `📝 ${h.sym}: ${u.kind === "status" ? "status changed" : u.kind === "levels" ? "levels updated" : u.kind === "add" ? "adding to the position" : "update"}`, String(u.text).slice(0, 180));
      }
      await rest(`ttm_hold_updates?id=eq.${u.id}`, {method: "PATCH", body: JSON.stringify({notified: true})});
    } catch (_e) { /* try again next run */ }
  }
  return out({ok: true, polls: pollsSent, checked, sent, log, dbg});
});
