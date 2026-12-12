// One function for every phone push (spot moves, chat, live sessions, unlocks, new members, announcements).
//  - Database webhook on ttm_spot_feed (insert): Pro members get the spot move
//  - Database webhook on ttm_chat (insert): admin gets member messages, members get replies
//  - pg_cron tick every minute (table = "cron"): live sessions are announced, then reminded 15 minutes before;
//    every 3rd minute the Trade watch checks members' open tracker trades against exchange candles (fills, TPs, stops) and sends phone alerts
// Turn OFF "Verify JWT" for this function. It only ever acts on real rows in the database, and each row
// can fire only once, so a fake call cannot send anything.
import webpush from "npm:web-push@3.6.7";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
webpush.setVapidDetails("mailto:" + (Deno.env.get("VAPID_SUBJECT") || "tradethemove@icloud.com"),
  Deno.env.get("VAPID_PUBLIC")!, Deno.env.get("VAPID_PRIVATE")!);
const H = {apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json"};
const rest = (p: string, o: any = {}) => fetch(URL_ + "/rest/v1/" + p, {...o, headers: {...H, ...(o.headers || {})}});
const get = async (p: string) => { const r = await rest(p); const j = await r.json(); return Array.isArray(j) ? j : []; };
// mark a row as handled; only the first caller gets the row back, so nothing is sent twice
const claim = async (table: string, id: number, col: string) => {
  const r = await rest(`${table}?id=eq.${id}&${col}=eq.false`, {method: "PATCH", headers: {Prefer: "return=representation"}, body: JSON.stringify({[col]: true})});
  const j = await r.json(); return Array.isArray(j) && j.length ? j[0] : null;
};
const idsOf = (rows: any[]) => rows.map((p) => p.id).join(",");
const subsFor = async (ids: string | null) => ids === null ? await get("ttm_push_subs?select=*") : ids ? await get(`ttm_push_subs?select=*&user_id=in.(${ids})`) : [];
// members who switched this kind of alert off in their settings
const offFor = async (key: string) => new Set((await get(`ttm_prefs?select=user_id&prefs->>${key}=eq.false`)).map((x: any) => x.user_id));
async function send(subs: any[], payload: object, key?: string) {
  const before = subs.length;
  if (key) { const off = await offFor(key); subs = subs.filter((s: any) => !off.has(s.user_id)); }
  const body = JSON.stringify(payload); let sent = 0, failed = 0, dead = 0;
  await Promise.all(subs.map(async (s: any) => {
    try { await webpush.sendNotification({endpoint: s.endpoint, keys: {p256dh: s.p256dh, auth: s.auth}}, body, {TTL: 3600, urgency: "high"}); sent++; }
    catch (e: any) { if (e.statusCode === 404 || e.statusCode === 410) { dead++; await rest("ttm_push_subs?endpoint=eq." + encodeURIComponent(s.endpoint), {method: "DELETE"}); } else failed++; }
  }));
  // alert log (Admin -> Insights): what went out and how many devices it reached. Never allowed to break a send.
  if (before > 0) {
    try {
      const p: any = payload;
      await rest("ttm_alert_log", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({kind: key || String(p.tag || "").split("-")[0] || "other", title: String(p.title || "").slice(0, 120), devices: subs.length, sent, failed, dead, muted: before - subs.length})});
    } catch (_) { /* log table not set up yet */ }
  }
  return sent;
}
// same clock time in Sydney, a number of days later (so a weekly session stays at the same time across daylight saving)
const TZ = "Australia/Sydney";
const wall = (ms: number) => { const p: any = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"}).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute); };
const addDays = (iso: string, days: number) => { const base = new Date(iso).getTime(), target = wall(base) + days * 864e5; let g = base + days * 864e5; for (let i = 0; i < 3; i++) g += target - wall(g); return new Date(g).toISOString(); };
const when = (iso: string) => new Intl.DateTimeFormat("en-AU", {timeZone: "Australia/Melbourne", weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true}).format(new Date(iso)) + " Melbourne time";

// ---- market sessions: same core hours as the Trading Hours clocks (all exchanges of a region open together)
const EXCH: [string, string, number, number][] = [
  ["asia", "Australia/Sydney", 600, 960], ["asia", "Asia/Tokyo", 540, 930], ["asia", "Asia/Hong_Kong", 570, 960], ["asia", "Asia/Singapore", 540, 1020],
  ["ldn", "Europe/London", 480, 990], ["ldn", "Europe/Berlin", 540, 1050], ["ny", "America/New_York", 570, 960]];
const SESS: Record<string, {name: string; zone: string; icon: string}> = {asia: {name: "ASIA", zone: "Australia/Melbourne", icon: "🌏"}, ldn: {name: "London", zone: "Europe/London", icon: "🇬🇧"}, ny: {name: "US", zone: "America/New_York", icon: "🇺🇸"}};
const wz = (ms: number, zone: string) => { const p: any = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23"}).formatToParts(new Date(ms)).map((x) => [x.type, x.value])); return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute); };
const localToUtc = (day: number, min: number, zone: string) => { const want = day + min * 60000; let g = want; for (let i = 0; i < 3; i++) g += want - wz(g, zone); return g; };
function sessionEvents(now: number) {
  const out: {t: number; id: string; key: string; warn: boolean; wk: boolean; title: string; body: string}[] = [];
  for (const k of Object.keys(SESS)) {
    let spans: [number, number][] | null = null;
    for (const [kk, zone, o, c] of EXCH) {
      if (kk !== k) continue;
      const base = Math.floor(wz(now, zone) / 864e5) * 864e5, w: [number, number][] = [-1, 0, 1].map((d) => [localToUtc(base + d * 864e5, o, zone), localToUtc(base + d * 864e5, c, zone)]);
      spans = spans === null ? w : spans.flatMap(([a1, b1]) => w.map(([a2, b2]) => [Math.max(a1, a2), Math.min(b1, b2)] as [number, number]).filter(([a, b]) => a < b));
    }
    for (const [st, en] of spans || []) {
      const dow = new Date(wz(st, SESS[k].zone)).getUTCDay(), wk = dow === 0 || dow === 6;
      const day = new Date(wz(st, SESS[k].zone)).toISOString().slice(0, 10), s = SESS[k];
      out.push({t: st - 15 * 60000, id: `${k}-warnopen-${day}`, key: `s_${k}_open`, warn: true, wk, title: `${s.icon} ${s.name} opens in 15 min`, body: wk ? "Weekend crypto session about to start" : "Core market session about to start"});
      out.push({t: st, id: `${k}-open-${day}`, key: `s_${k}_open`, warn: false, wk, title: `${s.icon} ${s.name} session open`, body: wk ? "Weekend crypto session is now live" : "Core market session is now live"});
      out.push({t: en - 15 * 60000, id: `${k}-warnclose-${day}`, key: `s_${k}_close`, warn: true, wk, title: `${s.icon} ${s.name} closes in 15 min`, body: wk ? "Weekend crypto session ending soon" : "Core market session ending soon"});
      out.push({t: en, id: `${k}-close-${day}`, key: `s_${k}_close`, warn: false, wk, title: `${s.icon} ${s.name} session closed`, body: wk ? "Weekend crypto session has ended" : "Core market session has ended"});
    }
  }
  return out;
}
async function sessionAlerts(now: number) {
  for (const ev of sessionEvents(now)) {
    if (!(ev.t <= now && ev.t > now - 150000)) continue;
    const r = await rest("ttm_session_fired?on_conflict=ukey", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=representation"}, body: JSON.stringify({ukey: ev.id})});
    const j = await r.json(); if (!Array.isArray(j) || !j.length) continue;   // already sent
    const who = await get(`ttm_prefs?select=user_id&prefs->>${ev.key}=eq.true${ev.warn ? "&prefs->>s_warn=eq.true" : ""}${ev.wk ? "&or=(prefs->>s_wknd.is.null,prefs->>s_wknd.neq.false)" : ""}`);
    if (!who.length) continue;
    await send(await subsFor(idsOf(who.map((x: any) => ({id: x.user_id})))), {title: ev.title, body: ev.body, tag: "sess-" + ev.id, url: "./crypto/index.html#tradinghours"});
  }
}

// daily market brief: the GitHub Action writes daily_brief.json at 7am Melbourne; once the site serves today's file, everyone with phone alerts gets one push (members can switch it off: "brief")
async function briefAlert(now: number) {
  const site = Deno.env.get("SITE_URL") || "https://ttm-tradethemove.github.io/ttm-markets-terminal/";
  const r = await fetch(site + "daily_brief.json?t=" + now, {headers: {"User-Agent": "ttm-brief"}}); if (!r.ok) return;
  const b = await r.json(); const gen = Date.parse(b.generated_at); if (!b.date || !gen || now - gen > 4 * 3600000) return;
  const today = new Intl.DateTimeFormat("en-CA", {timeZone: "Australia/Melbourne"}).format(new Date(now)); if (b.date !== today) return;
  const c = await rest("ttm_session_fired?on_conflict=ukey", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=representation"}, body: JSON.stringify({ukey: "brief-" + b.date})});
  const j = await c.json(); if (!Array.isArray(j) || !j.length) return;   // already sent
  await send(await subsFor(null), {title: "☀️ " + b.title, body: b.headline || "Your morning market brief is ready", tag: "brief-" + b.date, url: "./crypto/index.html"}, "brief");
}

// BTC realized price: when live price crosses it, Premium and Pro members get one alert (0.5% buffer so a wobble around the line doesn't repeat)
async function realizedAlert(now: number) {
  const site = Deno.env.get("SITE_URL") || "https://ttm-tradethemove.github.io/ttm-markets-terminal/";
  const r = await fetch(site + "btc_realized.json?t=" + Math.floor(now / 600000)); if (!r.ok) return;
  const d = await r.json(); const rp = +d.realized; if (!(rp > 0)) return;
  let px = 0;
  for (const u of ["https://api.bybit.com/v5/market/tickers?category=linear&symbol=BTCUSDT", "https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT"]) {
    try { const q = await (await fetch(u)).json(); px = +(q?.result?.list?.[0]?.lastPrice ?? q?.price); if (px > 0) break; } catch (_) { /* try next */ }
  }
  if (!(px > 0)) return;
  const st = (await get("ttm_settings?select=value&key=eq.rp_state"))[0]?.value || null;
  const side = st?.side as string | undefined;
  const save = (s: string) => rest("ttm_settings?on_conflict=key", {method: "POST", headers: {Prefer: "resolution=merge-duplicates,return=minimal"}, body: JSON.stringify({key: "rp_state", value: {side: s, ts: now, rp, px}})});
  if (!side) { await save(px < rp ? "below" : "above"); return; }
  let next = side;
  if (side === "above" && px < rp * 0.995) next = "below"; else if (side === "below" && px > rp * 1.005) next = "above";
  if (next === side) return;
  await save(next);
  const f = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
  const iso = new Date().toISOString();
  const people = await get(`ttm_profiles?select=id&or=(is_admin.eq.true,and(plan.in.(premium,pro),plan_until.is.null),and(plan.in.(premium,pro),plan_until.gt.${iso}))`);
  const subs = await subsFor(idsOf(people));
  const payload = next === "below"
    ? {title: "BTC is below its realized price", body: `BTC ${f(px)} is under the realized price (${f(rp)}). Historically this is where bear-market lows form. Prep for the bear low buys now.`, tag: "realized-below", url: "./crypto/index.html#btcrealized"}
    : {title: "BTC reclaimed its realized price", body: `BTC ${f(px)} is back above the realized price (${f(rp)}). Often the first sign the bear-market low is behind.`, tag: "realized-above", url: "./crypto/index.html#btcrealized"};
  await send(subs, payload, "realized");
}

// Bitcoin cycle signals: the daily GitHub Action writes cycle_signals.json (low-zone and cycle-top votes). When it records a new event,
// the TTM Team (and admin) get one push. Each event id is claimed once, so nothing is sent twice. Members can switch it off ("cycle").
async function cycleAlert(now: number) {
  const site = Deno.env.get("SITE_URL") || "https://ttm-tradethemove.github.io/ttm-markets-terminal/";
  const r = await fetch(site + "cycle_signals.json?t=" + Math.floor(now / 600000)); if (!r.ok) return;
  const d = await r.json(); const evs: any[] = Array.isArray(d.events) ? d.events : [];
  for (const ev of evs) {
    if (!ev.id || !ev.at || now - Date.parse(ev.at) > 4 * 864e5) continue;
    const c = await rest("ttm_session_fired?on_conflict=ukey", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=representation"}, body: JSON.stringify({ukey: "cyc-" + ev.id})});
    const j = await c.json(); if (!Array.isArray(j) || !j.length) continue;   // already sent
    const people = await get("ttm_profiles?select=id&or=(is_admin.eq.true,team.eq.true)");
    await send(await subsFor(idsOf(people)), {title: ev.title, body: ev.body, tag: "cycle-" + ev.id, url: "./crypto/index.html#cyclesignals"}, "cycle");
  }
}

// token unlocks (beta): a heads-up 7 days and 24 hours before
async function unlockAlerts(now: number) {
  for (const [col, ms, label] of [["alerted7", 7 * 864e5, "7 days"], ["alerted1", 864e5, "24 hours"]] as [string, number, string][]) {
    const due = await get(`ttm_unlocks?select=*&${col}=eq.false&unlock_at=gt.${new Date(now).toISOString()}&unlock_at=lte.${new Date(now + ms).toISOString()}`);
    for (const u of due) {
      if (!(await claim("ttm_unlocks", u.id, col))) continue;
      if (col === "alerted7" && new Date(u.unlock_at).getTime() - now <= 864e5) continue;   // added late: only the 24 hour alert
      const people = await get("ttm_profiles?select=id&or=(is_admin.eq.true,beta.eq.true)");
      const bits = [u.pct != null ? Number(u.pct).toFixed(2) + "% of supply" : "", u.amount ? Number(u.amount).toLocaleString("en-US", {maximumFractionDigits: 0}) + " " + u.token : "", u.kind || ""].filter(Boolean).join(" · ");
      await send(await subsFor(idsOf(people)), {title: "🔓 " + String(u.token).toUpperCase() + " unlock in " + label, body: bits || "Scheduled token unlock", tag: "unlock-" + u.id + "-" + col, url: "./crypto/index.html#tokenunlocks"}, "vest");
    }
  }
}

// room message alerts: who has access to the room, then each member's own settings decide.
// A message sent to several rooms at once is saved once per room; everyone gets ONE alert for it, from the highest room they can use (Pro > Premium > Free).
const ROOM_RANK: Record<string, number> = {pro: 3, premium: 2, free: 1};
async function roomPush(ms: any[]) {
  const m = ms[0], rooms: string[] = [...new Set(ms.map((x: any) => String(x.room)))];
  const accRow = (await get("ttm_settings?select=value&key=eq.access"))[0];
  const dflt: Record<string, string[]> = {free: ["free", "premium", "pro"], premium: ["premium", "pro"], pro: ["pro"]};
  const allowedOf = (r: string): string[] => (accRow?.value && accRow.value["room:" + r]) || dflt[r] || [];
  const subs = (await get("ttm_push_subs?select=*")).filter((s: any) => s.user_id !== m.user_id);
  const ids = [...new Set(subs.map((s: any) => s.user_id))]; if (!ids.length) return;
  let profs = await get(`ttm_profiles?select=id,is_admin,beta,plan,plan_until,badges,rooms_view&id=in.(${ids.join(",")})`);
  if (!profs.length) profs = await get(`ttm_profiles?select=id,is_admin,beta,plan,plan_until&id=in.(${ids.join(",")})`);   // rooms_view column not added yet
  const teamDef = (await get("ttm_settings?select=value&key=eq.team_rooms"))[0]?.value;
  // team members (anyone with a tag, not admin) only get alerts for the rooms the admin ticked for them; admin and ordinary members are unaffected
  const staffSees = (p: any, r: string) => { if (p.is_admin || !Array.isArray(p.badges) || !p.badges.length) return true; const l = Array.isArray(p.rooms_view) ? p.rooms_view : Array.isArray(teamDef) ? teamDef : null; return !l || !l.length || l.includes(r); };
  const sender = (await get(`ttm_profiles?select=is_admin&id=eq.${m.user_id}`))[0];
  const prefs: Record<string, any> = {}; (await get(`ttm_prefs?select=user_id,prefs&user_id=in.(${ids.join(",")})`)).forEach((x: any) => { prefs[x.user_id] = x.prefs || {}; });
  const nowIso = new Date().toISOString();
  const planOf = (p: any) => { let plan = p.plan === "crypto" || p.plan === "tradfi" ? "premium" : (p.plan || "free"); if (plan !== "free" && p.plan_until && p.plan_until < nowIso) plan = "free"; return plan; };
  const canIn = (p: any, r: string) => { const al = allowedOf(r); return !!(p.is_admin || al.includes("free") || al.includes(planOf(p)) || (p.beta && al.includes("beta"))); };
  // the highest of the rooms this message went to that the member can use (and has not muted)
  const topRoom = (p: any, pr: any | null): string | null => {
    let best: string | null = null;
    for (const r of rooms) { if (!canIn(p, r)) continue; if (pr && pr["r_" + r] === false) continue; if (!staffSees(p, r)) continue; if (best === null || (ROOM_RANK[r] || 0) > (ROOM_RANK[best] || 0)) best = r; }
    return best;
  };
  const cap = (r: string) => r.charAt(0).toUpperCase() + r.slice(1);
  // @tags: the tagged member gets their own alert, whatever their room setting (unless they turned tags off)
  const tags = [...new Set([...String(m.body || "").matchAll(/(?:^|[\s(])@([A-Za-z0-9_]{2,32})/g)].map((x) => x[1].toLowerCase()))].slice(0, 5);
  const tagged = new Set<string>();
  if (tags.length) {
    const tp = await get(`ttm_profiles?select=id,is_admin,beta,plan,plan_until,tg_handle&tg_handle=in.(${tags.map((x) => '"' + x + '"').join(",")})`);
    const byLower = tp.filter((p: any) => tags.includes(String(p.tg_handle || "").toLowerCase()));
    const tIds = byLower.map((p: any) => p.id).filter((id: string) => id !== m.user_id);
    if (tIds.length) {
      const tprefs: Record<string, any> = {}; (await get(`ttm_prefs?select=user_id,prefs&user_id=in.(${tIds.join(",")})`)).forEach((x: any) => { tprefs[x.user_id] = x.prefs || {}; });
      const tsubs = await get(`ttm_push_subs?select=*&user_id=in.(${tIds.join(",")})`);
      const byRoom: Record<string, Set<string>> = {};
      byLower.forEach((p: any) => { if ((tprefs[p.id] || {}).mention === false) return; const r = topRoom(p, null); if (r) { (byRoom[r] = byRoom[r] || new Set()).add(p.id); tagged.add(p.id); } });
      for (const r of Object.keys(byRoom)) await send(tsubs.filter((s: any) => byRoom[r].has(s.user_id)), {title: (m.name || "Member") + " tagged you · " + cap(r) + " room", body: String(m.body).slice(0, 140), tag: "tag-" + m.id, url: "./crypto/index.html#community"});
    }
  }
  const dest = new Map<string, string>();   // member -> the one room their alert comes from
  for (const p of profs) {
    if (tagged.has(p.id)) continue;
    const pr = prefs[p.id] || {}, mode = pr.rooms || "ttm";
    if (mode === "off") continue;
    if (mode === "follow" && !(Array.isArray(pr.follow) && pr.follow.some((f: any) => f.id === m.user_id))) continue;
    if (mode !== "all" && mode !== "follow" && !sender?.is_admin) continue;
    const r = topRoom(p, pr); if (r) dest.set(p.id, r);
  }
  for (const r of new Set(dest.values())) {
    const list = subs.filter((s: any) => dest.get(s.user_id) === r); if (!list.length) continue;
    await send(list, {title: (m.name || "Member") + " · " + cap(r) + " room", body: m.img && !m.body ? "Sent an image" : String(m.body).slice(0, 140), tag: "room-" + r, url: "./crypto/index.html#community"});
  }
}


// ---- Trade watch: checks every member's open tracker trades against exchange candles, 24/7, and sends the same phone alerts the app sends.
// Uses the same alert keys as the app (tp:<id>:<n>, sl:<id>, filled:<id>), so nothing is ever sent twice. It does not change anyone's trades.
type Cd = {t: number, o: number, h: number, l: number, c: number};
const prFmt = (v: number) => v >= 1000 ? v.toLocaleString("en-US", {maximumFractionDigits: 2}) : v >= 1 ? v.toFixed(3) : v >= 0.01 ? v.toFixed(5) : Number(v.toPrecision(4)).toString();
const cdCache = new Map<string, Cd[] | null>();
const jget = async (u: string) => { const r = await fetch(u, {headers: {"User-Agent": "ttm-trade-watch"}}); if (!r.ok) throw new Error("http " + r.status); return r.json(); };
async function srvCandles(a: string, perp: boolean, iv: "5m" | "1h"): Promise<Cd[] | null> {
  const key = a + (perp ? "P" : "S") + iv; if (cdCache.has(key)) return cdCache.get(key)!;
  const okxBar = iv === "5m" ? "5m" : "1H";
  const tries: (() => Promise<Cd[] | null>)[] = [
    async () => { for (const inst of perp ? [a + "-USDT-SWAP", a + "-USDT"] : [a + "-USDT", a + "-USDT-SWAP"]) { try { const j = await jget(`https://www.okx.com/api/v5/market/candles?instId=${inst}&bar=${okxBar}&limit=300`); if (j.data && j.data.length) return j.data.filter((d: any) => d[8] !== "0").map((d: any) => ({t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4]})).reverse(); } catch (_) {} } return null; },
    async () => { const j = await jget(`https://api.bitget.com/api/v2/spot/market/candles?symbol=${a}USDT&granularity=${iv === "5m" ? "5min" : "1h"}&limit=300`); return (j.data || []).map((d: any) => ({t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4]})).sort((x: Cd, y: Cd) => x.t - y.t); },
    async () => { const j = await jget(`https://api.mexc.com/api/v3/klines?symbol=${a}USDT&interval=${iv === "5m" ? "5m" : "60m"}&limit=300`); return j.map((d: any) => ({t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4]})); },
    async () => { const j = await jget(`https://api.bybit.com/v5/market/kline?category=${perp ? "linear" : "spot"}&symbol=${a}USDT&interval=${iv === "5m" ? 5 : 60}&limit=300`); return j.result.list.map((d: any) => ({t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4]})).reverse(); },
    async () => { const j = await jget(`https://api.binance.com/api/v3/klines?symbol=${a}USDT&interval=${iv === "5m" ? "5m" : "1h"}&limit=300`); return j.map((d: any) => ({t: +d[0], o: +d[1], h: +d[2], l: +d[3], c: +d[4]})); },
  ];
  let rows: Cd[] | null = null;
  for (const f of tries) { try { const r = await f(); if (r && r.length > 3) { rows = r; break; } } catch (_) {} }
  cdCache.set(key, rows); return rows;
}
function replayTrade(x: any, rows: Cd[], step: number, now: number): {key: string, title: string, body: string}[] {
  const sn = x.snap, A = sn.asset, ev: {key: string, title: string, body: string}[] = [], recent = now - 12 * 3600000; // wide on purpose: every alert key is sent once only, so a late run still delivers a missed alert
  const ords: any[] = Array.isArray(x.orders) ? x.orders : [];
  let filled = ords.length ? ords.some((o) => o.filled) : x.fill !== "pending";
  let from = filled ? Math.max(x.filledAt || x.opened || x.t || 0, now - 24 * 3600000) : (x.t || now - 3600000);
  let fillEnd: number | null = filled ? from : null; const hit: boolean[] = (x.hit || []).slice();
  const side = x.side || (sn.long ? 1 : -1);
  for (const c of rows) {
    const end = c.t + step; if (c.t < from) continue; if (end > now) break;
    if (!filled) {
      let got = false;
      if (ords.length) { for (const o of ords) { const os = o.side != null ? o.side : side; if (!o.filled && (os > 0 ? c.l <= o.p : c.h >= o.p)) got = true; } }
      else got = side > 0 ? c.l <= sn.E : c.h >= sn.E;
      if (got) { filled = true; fillEnd = end; if (end >= recent) ev.push({key: "filled:" + x.id, title: A + " · Limit order filled", body: "Your limit order filled at " + prFmt(ords.length ? ords[0].p : sn.E)}); }
      continue;
    }
    if (fillEnd != null && c.t >= fillEnd) {
      if (!sn.noSL && (sn.long ? c.l <= sn.SL : c.h >= sn.SL)) { if (end >= recent) ev.push({key: "sl:" + x.id, title: A + " · SL hit", body: "Price touched your stop at " + prFmt(sn.SL)}); break; }
      (sn.tps || []).forEach((t: any, i: number) => {
        if (hit[i] || !(sn.long ? c.h >= t.P : c.l <= t.P)) return; hit[i] = true;
        if (end >= recent) { const last = i === sn.tps.length - 1; ev.push({key: "tp:" + x.id + ":" + i, title: A + " · " + (last ? "Full TP hit" : "Part TP hit"), body: last ? "All targets are in at " + prFmt(t.P) : "TP" + (i + 1) + " at " + prFmt(t.P) + (i === 0 && sn.SL !== sn.E ? " · move SL to entry" : " · trail your stop")}); }
      });
    }
  }
  return ev;
}
async function tradeWatch(now: number) {
  cdCache.clear();
  const subs = await get("ttm_push_subs?select=user_id"); const uids = [...new Set(subs.map((s: any) => s.user_id))]; if (!uids.length) return;
  const admins = new Set((await get("ttm_profiles?select=id&is_admin=eq.true")).map((a: any) => a.id));
  const docs = await get(`ttm_user_data?select=user_id,saved:data->saved&user_id=in.(${uids.join(",")})`);
  let budget = 120;
  for (const d of docs) {
    const list: any[] = Array.isArray(d.saved) ? d.saved : []; const out: any[] = [];
    for (const x of list) {
      if (!x || x.status !== "open" || !x.snap || !x.snap.asset || x.snap.mkt === "tradfi" || budget <= 0) continue;
      if (admins.has(d.user_id) && x.snap.mkt === "spot" && (x.snap.acc || "lev") === "spot") continue; // covered by the spot feed
      const pending = Array.isArray(x.orders) && x.orders.length ? x.orders.some((o: any) => !o.filled) : x.fill === "pending";
      const old = pending && now - (x.t || now) > 23 * 3600000; const iv: "5m" | "1h" = old ? "1h" : "5m";
      budget--; const rows = await srvCandles(String(x.snap.asset).toUpperCase(), x.snap.mkt !== "spot", iv); if (!rows) continue;
      for (const e of replayTrade(x, rows, iv === "5m" ? 3e5 : 36e5, now)) out.push({user_id: d.user_id, ukey: e.key, title: e.title, body: e.body});
    }
    if (out.length) await rest("ttm_my_alerts?on_conflict=user_id,ukey", {method: "POST", headers: {Prefer: "resolution=ignore-duplicates,return=minimal"}, body: JSON.stringify(out)});
  }
}
// chart alerts carry "~exchange~ticker~timeframe" on their key: tapping the alert opens that chart
const chartUrl = (k: any) => { const m = String(k || "").split("~"); if (m.length < 3 || !m[1] || !m[2]) return ""; return "./charts/index.html?ex=" + encodeURIComponent(m[1]) + "&sym=" + encodeURIComponent(m[2]) + (m[3] ? "&tf=" + encodeURIComponent(m[3]) : ""); };
const handler = async (req: Request): Promise<Response> => {
  let b: any = {}; try { b = await req.json(); } catch (_) {}
  const table = b.table || "cron", rec = b.record || {};
  const now = Date.now();

  if (table === "ttm_spot_feed") {
    const row = rec.id && await claim("ttm_spot_feed", rec.id, "pushed"); if (!row) return new Response("skip");
    const dir = /Short/.test(row.title) ? "Short" : "Long";
    const short: Record<string, string> = {buy: dir + " position opened", fill: dir + " limit order collected", tp: dir + " TP hit", part: "partial profit taken", sell: dir + " position closed", add: dir + " position added to"};
    const title = row.asset && short[row.kind] ? row.asset + (row.market === "tradfi" ? " (TradFi Spot) " : " (Spot) ") + short[row.kind] : row.title;
    const pros = await get(`ttm_profiles?select=id&or=(is_admin.eq.true,and(plan.eq.pro,or(plan_until.is.null,plan_until.gt.${new Date().toISOString()})))`);
    const n = await send(await subsFor(idsOf(pros)), {title, body: row.body || "TTM Spot portfolio", tag: "ttm-" + row.id, url: "./crypto/index.html"}, "spot");
    return new Response("spot " + n);
  }

  if (table === "ttm_my_alerts") {
    const row = rec.id && await claim("ttm_my_alerts", rec.id, "pushed"); if (!row) return new Response("skip");
    const n = await send(await subsFor(row.user_id), {title: row.title, body: row.body || "", tag: "my-" + row.id, url: chartUrl(row.ukey) || "./crypto/index.html#riskreward"}, "mytrade");
    return new Response("mine " + n);
  }

  if (table === "ttm_chat") {
    const row = rec.id && await claim("ttm_chat", rec.id, "pushed"); if (!row) return new Response("skip");
    const text = (String(row.body || "").slice(0, 140)) || "📷 Photo";
    if (row.from_admin) {
      const n = await send(await subsFor(row.member_id), {title: "TTM replied to you", body: text, tag: "chat-" + row.member_id, url: "./crypto/index.html#chat"}, "chat");
      return new Response("reply " + n);
    }
    const p = (await get(`ttm_profiles?select=email,tg_handle&id=eq.${row.member_id}`))[0] || {};
    const admins = await get("ttm_profiles?select=id&is_admin=eq.true");
    const n = await send(await subsFor(idsOf(admins)), {title: "Message from " + (p.tg_handle ? "@" + String(p.tg_handle).replace(/^@/, "") : p.email || "a member"), body: text, tag: "chat-" + row.member_id, url: "./crypto/index.html#chat"}, "inbox");
    return new Response("msg " + n);
  }

  if (Math.floor(now / 60000) % 60 === 7) { try { await rest("ttm_alert_log?ts=lt." + new Date(now - 45 * 864e5).toISOString(), {method: "DELETE"}); } catch (_) { /* ignore */ } }
  try { await realizedAlert(now); } catch (e) { console.log("realized alert failed:", String(e)); }
  try { await cycleAlert(now); } catch (e) { console.log("cycle alert failed:", String(e)); }
  try { await briefAlert(now); } catch (e) { console.log("brief alert failed:", String(e)); }
  try { await unlockAlerts(now); } catch (e) { console.log("unlock alerts failed:", String(e)); }
  // cron tick: market session alerts, new community room messages, then live sessions
  try { await sessionAlerts(now); } catch (e) { console.log("session alerts failed:", String(e)); }
  const fresh0 = new Date(now - 10 * 60000).toISOString();
  // one send to several rooms = several rows (same sender, text and time): handle them together so each member gets a single alert
  const roomRows = await get(`ttm_room_msgs?select=*&pushed=eq.false&ts=gt.${fresh0}&order=id.asc&limit=60`), groups: any[][] = [];
  for (const m of roomRows) {
    const g = groups.find((g) => g[0].user_id === m.user_id && String(g[0].body || "") === String(m.body || "") && String(g[0].img || "") === String(m.img || "") && String(g[0].audio || "") === String(m.audio || "") && Math.abs(Date.parse(g[0].ts) - Date.parse(m.ts)) <= 10000);
    if (g) g.push(m); else groups.push([m]);
  }
  for (const g of groups.slice(0, 20)) {
    const won: any[] = []; for (const m of g) { if (await claim("ttm_room_msgs", m.id, "pushed")) won.push(m); }
    if (won.length) await roomPush(won);
  }
  if (Math.floor(now / 60000) % 3 === 0) { try { await tradeWatch(now); } catch (e) { console.log("trade watch failed:", String(e)); } }
  // safety net: if a database webhook is missing or failed, pick up any spot move, chart alert or chat message that was never pushed
  for (const t of ["ttm_spot_feed", "ttm_my_alerts", "ttm_chat"]) {
    try {
      for (const r of await get(`${t}?select=id&pushed=eq.false&ts=gt.${fresh0}&order=id.asc&limit=20`)) {
        await handler(new Request("http://local/sweep", {method: "POST", body: JSON.stringify({table: t, record: {id: r.id}})}));
      }
    } catch (e) { console.log("sweep " + t + " failed:", String(e)); }
  }
  const soon = new Date(now + 15 * 60000).toISOString(), back = new Date(now - 10 * 60000).toISOString();
  // Zoom links are tier-gated: only members on the needed plan (or admins) get the push that carries the link
  const liveAud = async (s: any) => {
    const t = String(s.min_tier || "free");
    if (t === "free") return await subsFor(null);
    if (t === "team" || t === "beta") {   // Team-only or Beta-testers-only session (Beta also includes Team)
      const grp = await get(`ttm_profiles?select=id&or=(is_admin.eq.true,team.eq.true${t === "beta" ? ",beta.eq.true" : ""})`);
      return await subsFor(idsOf(grp));
    }
    const plans = t === "pro" ? "pro" : "premium,pro", iso = new Date().toISOString();
    const people = await get(`ttm_profiles?select=id&or=(is_admin.eq.true,and(plan.in.(${plans}),plan_until.is.null),and(plan.in.(${plans}),plan_until.gt.${iso}))`);
    return await subsFor(idsOf(people));
  };
  const due = await get(`ttm_live?select=*&reminded=eq.false&starts_at=lte.${soon}&starts_at=gt.${back}`);
  for (const s of due) {
    const c = await claim("ttm_live", s.id, "reminded"); if (!c) continue;
    await rest(`ttm_live?id=eq.${s.id}`, {method: "PATCH", body: JSON.stringify({announced: true})});
    const dows: number[] = Array.isArray(s.repeat_dow) ? s.repeat_dow : [];
    if (dows.length || s.repeat_days > 0) {
      let next = addDays(s.starts_at, s.repeat_days > 0 ? s.repeat_days : 7);
      if (dows.length) { for (let k = 1; k <= 7; k++) { const c = addDays(s.starts_at, k); if (dows.includes(new Date(wall(new Date(c).getTime())).getUTCDay())) { next = c; break; } } }
      if (!(await get(`ttm_live?select=id&starts_at=eq.${encodeURIComponent(next)}&title=eq.${encodeURIComponent(s.title)}`)).length)
        await rest("ttm_live", {method: "POST", headers: {Prefer: "return=minimal"}, body: JSON.stringify({title: s.title, starts_at: next, zoom_url: s.zoom_url, note: s.note, repeat_days: s.repeat_days || 7, repeat_dow: dows, announced: true, min_tier: s.min_tier || "free"})});
    }
    const mins = Math.max(1, Math.round((new Date(s.starts_at).getTime() - now) / 60000));
    await send(await liveAud(s), {title: "Live in " + mins + " minutes", body: s.title, tag: "live-" + s.id, url: s.zoom_url}, "live");
  }
  // "Live now": a second push when the session actually starts (needs supabase/live_now.sql once)
  try {
    const startedRows = await get(`ttm_live?select=*&live_sent=eq.false&starts_at=lte.${new Date(now + 30000).toISOString()}&starts_at=gt.${new Date(now - 10 * 60000).toISOString()}`);
    for (const s of startedRows) {
      const c = await claim("ttm_live", s.id, "live_sent"); if (!c) continue;
      await send(await liveAud(s), {title: "🔴 We are live now", body: s.title + " · tap to join on Zoom", tag: "live-now-" + s.id, url: s.zoom_url}, "live");
    }
  } catch (e) { console.log("live-now alert failed (run supabase/live_now.sql):", String(e)); }
  const fresh = await get(`ttm_live?select=*&announced=eq.false&starts_at=gt.${new Date(now).toISOString()}`);
  for (const s of fresh) {
    const c = await claim("ttm_live", s.id, "announced"); if (!c) continue;
    await send(s.min_tier === "team" || s.min_tier === "beta" ? await liveAud(s) : await subsFor(null), {title: "New live session", body: s.title + " · " + when(s.starts_at), tag: "live-new-" + s.id, url: "./crypto/index.html"}, "live");
  }
  // Eclipse alerts: a push 7 days before and another on the day, to admin, Team, beta testers and Pro members
  const ecAudience = async () => { let people; try { people = await get("ttm_profiles?select=id&or=(is_admin.eq.true,beta.eq.true,team.eq.true,plan.eq.pro)"); } catch (_) { people = await get("ttm_profiles?select=id&or=(is_admin.eq.true,beta.eq.true)"); } return await subsFor(idsOf(people)); };
  const ecDay = (t: string) => new Intl.DateTimeFormat("en-AU", {timeZone: "Australia/Melbourne", weekday: "short", day: "numeric", month: "short", year: "numeric"}).format(new Date(t));
  const luna = await get(`ttm_luna_alerts?select=*&notified=eq.false&starts_at=gt.${new Date(now).toISOString()}&starts_at=lte.${new Date(now + 7 * 864e5).toISOString()}`);
  for (const s of luna) {
    const c = await claim("ttm_luna_alerts", s.id, "notified"); if (!c) continue;
    await send(await ecAudience(), {title: (s.color === "green" ? "🟢 " : "🔴 ") + s.name, body: "Eclipse in 7 days · " + ecDay(s.starts_at), tag: "luna-" + s.id, url: "./crypto/index.html#lunacycles"}, "luna");
  }
  try {
    const today = await get(`ttm_luna_alerts?select=*&notified_day=eq.false&starts_at=lte.${new Date(now).toISOString()}&starts_at=gt.${new Date(now - 2 * 864e5).toISOString()}`);
    for (const s of today) {
      const c = await claim("ttm_luna_alerts", s.id, "notified_day"); if (!c) continue;
      await send(await ecAudience(), {title: (s.color === "green" ? "🟢 " : "🔴 ") + s.name, body: "Eclipse is happening today · " + ecDay(s.starts_at), tag: "luna-day-" + s.id, url: "./crypto/index.html#lunacycles"}, "luna");
    }
  } catch (e) { console.log("eclipse day alert failed (run supabase/eclipse_alerts.sql):", String(e)); }
  // one-off announcements: insert a row in ttm_announce (see supabase/announce.sql); it goes out within a minute, once
  try {
    for (const an of await get("ttm_announce?select=*&sent=eq.false&order=id.asc&limit=5")) {
      if (!(await claim("ttm_announce", an.id, "sent"))) continue;
      const aud = String(an.audience || "beta");
      const nowIso = encodeURIComponent(new Date().toISOString());
      const people = aud === "all" ? null : await get(aud === "admin" ? "ttm_profiles?select=id&is_admin=eq.true"
        : aud === "pro" ? `ttm_profiles?select=id&or=(is_admin.eq.true,and(plan.eq.pro,or(plan_until.is.null,plan_until.gt.${nowIso})))`   // Pro members (and you)
        : "ttm_profiles?select=id&or=(is_admin.eq.true,beta.eq.true)");
      const n = await send(await subsFor(people === null ? null : idsOf(people)), {title: an.title, body: an.body || "", tag: "ann-" + an.id, url: an.url || "./index.html", image: an.image || undefined});
      await rest(`ttm_announce?id=eq.${an.id}`, {method: "PATCH", body: JSON.stringify({sent_to: n || 0})});
    }
  } catch (e) { console.log("announce failed:", String(e)); }
  // new member: a phone alert to the admin with their name (needs supabase/team_join.sql run once)
  try {
    for (const m of await get("ttm_profiles?select=id,email,tg_handle&join_alerted=eq.false&is_admin=eq.false&order=created_at.asc&limit=10")) {
      if (!(await claim("ttm_profiles", m.id, "join_alerted"))) continue;
      const admins = await get("ttm_profiles?select=id&is_admin=eq.true");
      await send(await subsFor(idsOf(admins)), {title: "👋 New TTM member", body: String(m.tg_handle || m.email || "Someone") + " just joined", tag: "join-" + m.id, url: "./index.html#account"});
    }
  } catch (e) { console.log("new member alert failed:", String(e)); }
  return new Response("tick");
};
Deno.serve(handler);

