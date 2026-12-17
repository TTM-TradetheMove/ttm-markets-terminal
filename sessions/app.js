(function(){
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c])), app = $('app');
const A = (p, o) => window.ttmApi(p, o);
const DOW = [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']];
let ZL = {url: '', passcode: ''}, OK = null, ADMIN = false, ME = null, CFG = null, BUSY = [], EV = [], CNT = {}, MYRSVP = new Set(), REQ = [], LINKS = {}, BLK = [], NM = {}, push = '?', err = '';
let tab = 'book', dur = 0, dayKey = '', slot = 0, msg = '', W = {}, NOW = Date.now();
const VTZ = (() => { try{ return Intl.DateTimeFormat().resolvedOptions().timeZone; }catch(e){ return 'UTC'; } })();
const fmtT = ms => new Date(ms).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
const fmtD = ms => new Date(ms).toLocaleDateString(undefined, {weekday: 'short', day: 'numeric', month: 'short'});
const fmtDT = ms => new Date(ms).toLocaleString(undefined, {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
const fmtHost = (ms, tz) => new Date(ms).toLocaleString(undefined, {timeZone: tz, weekday: 'short', hour: 'numeric', minute: '2-digit'});
const dkey = ms => { const d = new Date(ms); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
// a clock time in the host's time zone -> the real moment (ms)
function zoned(y, m, d, hh, mi, tz){ let t = Date.UTC(y, m - 1, d, hh, mi); const want = t; for(let k = 0; k < 2; k++){ const p = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric'}).formatToParts(new Date(t)).reduce((a, x) => (a[x.type] = +x.value, a), {}); t += want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); } return t; }
const hostToday = tz => { const p = new Intl.DateTimeFormat('en-US', {timeZone: tz, year: 'numeric', month: 'numeric', day: 'numeric'}).formatToParts(new Date()).reduce((a, x) => (a[x.type] = +x.value, a), {}); return [p.year, p.month, p.day]; };
const hm = s => { const a = String(s).split(':'); return (+a[0]) * 60 + (+a[1] || 0); };

// every free start time for the chosen length, grouped by the member's own calendar day
function freeSlots(){
  const out = {}; if(!CFG || !dur) return out; const tz = CFG.tz, step = CFG.step_min, buf = CFG.buffer_min * 6e4, min = NOW + CFG.min_notice_h * 36e5, max = NOW + CFG.max_days * 864e5;
  let [y, m, d] = hostToday(tz);
  for(let i = 0; i <= CFG.max_days + 1; i++){
    const dt = new Date(Date.UTC(y, m - 1, d + i)), yy = dt.getUTCFullYear(), mm = dt.getUTCMonth() + 1, dd = dt.getUTCDate(), wins = (CFG.weekly || {})[String(dt.getUTCDay())] || [];
    wins.forEach(w => { const a = hm(w[0]), b = hm(w[1]); for(let s = a; s + dur <= b; s += step){ const st = zoned(yy, mm, dd, Math.floor(s / 60), s % 60, tz), en = st + dur * 6e4;
      if(st < min || st > max) continue; if(BUSY.some(x => st < x.e + buf && en + buf > x.s)) continue; (out[dkey(st)] = out[dkey(st)] || []).push(st); } });
  }
  Object.keys(out).forEach(k => out[k].sort((a, b) => a - b)); return out;
}
const fnCall = async body => { try{ const cfg = window.ttmCfg(), tk = await window.ttmWho().token(); const r = await fetch(cfg.url + '/functions/v1/sessions', {method: 'POST', headers: {apikey: cfg.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: JSON.stringify(body || {})}); return await r.json(); }catch(e){ return {ok: false, error: String(e)}; } };
const ics = (title, s, e, url) => { const f = t => new Date(t).toISOString().replace(/[-:]|\.\d+/g, ''); return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//TTM//Sessions//EN', 'BEGIN:VEVENT', 'UID:' + s + '@ttm', 'DTSTAMP:' + f(Date.now()), 'DTSTART:' + f(s), 'DTEND:' + f(e), 'SUMMARY:' + title, 'DESCRIPTION:Zoom ' + (url || ''), 'URL:' + (url || ''), 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')); };

async function load(){
  const w = window.ttmWho ? window.ttmWho() : {}; if(!w.user){ OK = w.ready ? false : null; paint(); return; }
  ME = w.id; ADMIN = !!w.admin; NOW = Date.now();
  const r = await A('/rest/v1/rpc/ttm_sess_ok', {method: 'POST', body: '{}'}); OK = !!(r.ok && r.json === true);
  if(!r.ok) err = 'Sessions is not set up yet. Run supabase/sessions.sql in the Supabase SQL editor.';
  if(!OK){ paint(); return; }
  const c = await A('/rest/v1/ttm_sess_cfg?select=*&id=eq.1'); if(!c.ok || !c.json || !c.json[0]){ OK = false; err = 'Sessions is not set up yet. Run supabase/sessions.sql in the Supabase SQL editor.'; paint(); return; }
  CFG = c.json[0]; if(!dur || !CFG.durations.includes(dur)) dur = CFG.durations[0];
  const to = new Date(Date.now() + (CFG.max_days + 2) * 864e5).toISOString(), fr = new Date(Date.now() - 864e5).toISOString();
  const [b, e, n, v, q, l, bl, zl] = await Promise.all([A('/rest/v1/rpc/ttm_sess_busy', {method: 'POST', body: JSON.stringify({from_ts: fr, to_ts: to})}), A('/rest/v1/ttm_sess_events?select=*&order=start_at.asc'), A('/rest/v1/rpc/ttm_sess_counts', {method: 'POST', body: '{}'}), A('/rest/v1/ttm_sess_rsvp?select=event_id'), A('/rest/v1/ttm_sess_req?select=*&order=start_at.desc&limit=150'), A('/rest/v1/ttm_sess_links?select=*'), ADMIN ? A('/rest/v1/ttm_sess_blocks?select=*&order=start_at.asc') : Promise.resolve({json: []}), ADMIN ? A('/rest/v1/ttm_sess_zoom?select=*&id=eq.1') : Promise.resolve({json: []})]);
  BUSY = (b.json || []).map(x => ({s: new Date(x.start_at).getTime(), e: new Date(x.end_at).getTime()}));
  EV = (e.json || []).filter(x => !x.cancelled); CNT = {}; (n.json || []).forEach(x => { CNT[x.event_id] = +x.n; }); MYRSVP = new Set((v.json || []).map(x => x.event_id));
  REQ = q.json || []; LINKS = {}; (l.json || []).forEach(x => { LINKS[x.kind + ':' + x.ref_id] = x; }); BLK = bl.json || []; ZL = (zl.json && zl.json[0]) || {url: '', passcode: ''};
  if(ADMIN){ const ids = [...new Set(REQ.map(x => x.user_id))]; NM = {}; if(ids.length){ const pr = await A('/rest/v1/ttm_profiles?select=id,email,tg_handle&id=in.(' + ids.join(',') + ')'); (pr.json || []).forEach(x => { NM[x.id] = x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') : (x.email || 'member'); }); } }
  W = JSON.parse(JSON.stringify(CFG.weekly || {}));
  try{ push = window.ttmPushState ? await window.ttmPushState() : 'off'; }catch(e2){ push = 'off'; }
  paint();
}

let calOff = 0;
function calHtml(fs){   // calendar of this month and next; each free day is a heat tile (more free times = brighter gold)
  const todayK = dkey(Date.now()), now = new Date(), cnt = Object.keys(fs).map(k => fs[k].length), mx = Math.max.apply(null, cnt.concat([1]));
  const lastT = Object.keys(fs).reduce((m, k) => Math.max(m, fs[k][fs[k].length - 1]), 0), lastD = new Date(lastT), maxOff = (lastD.getFullYear() - now.getFullYear()) * 12 + lastD.getMonth() - now.getMonth();
  const lv = n => { const r = n / mx; return r > .75 ? 4 : r > .5 ? 3 : r > .25 ? 2 : 1; };
  const month = off => { const m0 = new Date(now.getFullYear(), now.getMonth() + calOff + off, 1), y = m0.getFullYear(), m = m0.getMonth(), lead = (m0.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), pv = new Date(y, m, 0).getDate();
    const nav = off === 0 ? '<button class="mn" data-cal="-1" ' + (calOff <= 0 ? 'disabled' : '') + ' aria-label="Earlier">&#9650;</button>' : '<button class="mn" data-cal="1" ' + (calOff >= maxOff - 1 ? 'disabled' : '') + ' aria-label="Later">&#9660;</button>';
    let g = '<div class="mon"><div class="mh"><span>' + m0.toLocaleDateString(undefined, {month: 'long', year: 'numeric'}) + '</span>' + nav + '</div><div class="cal">' + ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(x => '<i>' + x + '</i>').join('');
    for(let i = lead - 1; i >= 0; i--) g += '<span class="no adj"><b>' + (pv - i) + '</b></span>';
    for(let d = 1; d <= n; d++){ const k = y + '-' + (m + 1) + '-' + d, f = fs[k], td = k === todayK ? ' td' : '';
      g += f ? '<button data-day="' + k + '" class="av l' + lv(f.length) + (k === dayKey ? ' on' : '') + td + '"><b>' + d + '</b><small>' + f.length + ' free</small></button>' : '<span class="no' + td + '"><b>' + d + '</b></span>'; }
    const tail = (7 - ((lead + n) % 7)) % 7; for(let i = 1; i <= tail; i++) g += '<span class="no adj"><b>' + i + '</b></span>';
    return g + '</div></div>'; };
  return '<div class="mons">' + month(0) + month(1) + '</div><div class="legend note"><span><i class="lg l1"></i>few times</span><span><i class="lg l4"></i>lots of times</span><span><i class="lg td2"></i>today</span><span>Tap a lit-up date</span></div>'
    + (dayKey && fs[dayKey] ? '<div class="note" style="margin:2px 0"><b style="color:var(--text)">' + fmtD(fs[dayKey][0]) + '</b> · pick a time</div>' : '');
}
function bookHtml(){
  const fs = freeSlots(), keys = Object.keys(fs).sort((a, b) => fs[a][0] - fs[b][0]); if(!keys.includes(dayKey)) dayKey = keys[0] || '';
  let h = '<div class="panel"><h2>Request a 1:1 Zoom</h2>' + (CFG.intro ? '<p class="note" style="margin:0">' + esc(CFG.intro) + '</p>' : '')
    + '<div class="chips">' + CFG.durations.map(m => '<button data-dur="' + m + '" class="' + (dur === m ? 'on' : '') + '">' + m + ' min</button>').join('') + '</div>';
  if(!keys.length) h += '<p class="note">No free times in the next ' + CFG.max_days + ' days. Check back soon.</p>';
  else {
    h += calHtml(fs);
    h += '<div class="slots">' + (fs[dayKey] || []).map(t => '<button data-slot="' + t + '" class="' + (slot === t ? 'on' : '') + '">' + fmtT(t) + '</button>').join('') + '</div>';
  }
  h += '<p class="note" style="margin:0">Times are in your time zone (' + esc(VTZ.replace('_', ' ')) + '). TTM is in ' + esc(CFG.tz.replace('_', ' ')) + '.</p>';
  if(slot && (fs[dayKey] || []).includes(slot)) h += '<div class="warn"><b>' + fmtDT(slot) + '</b> · ' + dur + ' min <span class="m">(' + fmtHost(slot, CFG.tz) + ' ' + esc(CFG.tz.split('/').pop().replace('_', ' ')) + ')</span></div><label class="note">What would you like to talk about? (optional)</label><div class="nt"><input id="topic" maxlength="300" placeholder="e.g. review my portfolio plan"></div><div class="bt"><button class="b1" id="reqGo">Request this time</button></div>';
  return h + '</div>';
}
const linkOf = (k, id) => LINKS[k + ':' + id];
function zlBtn(l){ return l ? '<a class="zl" href="' + esc(l.url) + '" target="_blank" rel="noopener">Join Zoom</a>' + (l.passcode ? '<span class="note">Passcode ' + esc(l.passcode) + '</span>' : '') : '<span class="note">Your Zoom link will appear here.</span>'; }
function mineHtml(){
  const mine = REQ.filter(r => r.user_id === ME), nowT = Date.now(), up = mine.filter(r => r.status !== 'cancelled' && r.status !== 'declined' && new Date(r.end_at) > nowT), past = mine.filter(r => !up.includes(r));
  const card = r => { const s = new Date(r.start_at).getTime(), e = new Date(r.end_at).getTime(), l = linkOf('req', r.id);
    return '<div class="cd"><div class="row2" style="justify-content:space-between"><h3>' + fmtDT(s) + '</h3><span class="pill2 ' + r.status + '">' + r.status.toUpperCase() + '</span></div><div class="note">' + r.minutes + ' min · 1:1' + (r.topic ? ' · ' + esc(r.topic) : '') + '</div>'
      + (r.status === 'declined' && r.decline_reason ? '<div class="note">' + esc(r.decline_reason) + '</div>' : '')
      + (r.status === 'accepted' ? '<div class="row2">' + zlBtn(l) + (l ? '<a class="btn2" style="text-decoration:none;display:inline-flex;align-items:center" href="' + ics('TTM Zoom', s, e, l.url) + '" download="ttm-zoom.ics">Add to calendar</a>' : '') + '</div>' : '')
      + (r.status === 'pending' || (r.status === 'accepted' && e > nowT) ? '<div class="bt"><button class="b2" data-cancel="' + r.id + '" style="color:#ff9a92;max-width:220px">Cancel</button></div>' : '') + '</div>'; };
  const joined = EV.filter(x => MYRSVP.has(x.id) && new Date(x.start_at).getTime() + x.minutes * 6e4 > nowT);
  const evc = x => { const s = new Date(x.start_at).getTime(), l = linkOf('event', x.id); return '<div class="cd"><div class="row2" style="justify-content:space-between"><h3>' + esc(x.title) + '</h3><span class="pill2 ' + x.kind + '">' + (x.kind === 'event' ? 'SPECIAL EVENT' : 'GROUP') + '</span></div><div class="note">' + fmtDT(s) + ' · ' + x.minutes + ' min</div><div class="row2">' + zlBtn(l) + (l ? '<a class="btn2" style="text-decoration:none;display:inline-flex;align-items:center" href="' + ics(x.title, s, s + x.minutes * 6e4, l.url) + '" download="ttm-zoom.ics">Add to calendar</a>' : '') + '</div></div>'; };
  let h = pushWarn() + '<div class="grid2">' + (up.length || joined.length ? up.map(card).join('') + joined.map(evc).join('') : '<div class="panel" style="grid-column:1/-1"><p class="note">Nothing booked yet. Pick a time on the Book tab, or join a group session.</p></div>') + '</div>';
  if(past.length) h += '<details style="margin-top:6px"><summary class="note" style="cursor:pointer">Past and cancelled (' + past.length + ')</summary><div class="grid2" style="margin-top:10px">' + past.map(card).join('') + '</div></details>';
  return h;
}
function pushWarn(){ return push === 'on' ? '' : '<div class="warn">' + (push === 'unsupported' ? 'This browser cannot send phone alerts. On iPhone, add TTM to your Home Screen and open it from there.' : push === 'denied' ? 'Notifications are blocked for TTM here. Allow them in your phone or browser settings to hear when a request is answered.' : 'Turn on phone alerts to hear straight away when your request is answered. <button class="btn2" id="pushOn" style="margin-left:6px;min-height:34px;padding:5px 12px">Turn on phone alerts</button>') + '</div>'; }
function eventsHtml(){
  const nowT = Date.now(), up = EV.filter(x => new Date(x.start_at).getTime() + x.minutes * 6e4 > nowT);
  if(!up.length) return '<div class="panel"><p class="note">No group sessions or special events are scheduled right now. You will get a phone alert when one is announced.</p></div>';
  return '<div class="grid2">' + up.map(x => { const s = new Date(x.start_at).getTime(), n = CNT[x.id] || 0, left = x.capacity ? Math.max(0, x.capacity - n) : null, mine = MYRSVP.has(x.id), l = linkOf('event', x.id);
    return '<div class="cd"><div class="row2" style="justify-content:space-between"><h3>' + esc(x.title) + '</h3><span class="pill2 ' + x.kind + '">' + (x.kind === 'event' ? 'SPECIAL EVENT' : 'GROUP') + '</span></div><div class="note">' + fmtDT(s) + ' · ' + x.minutes + ' min</div>' + (x.description ? '<div style="font-size:13.5px;line-height:1.55;color:#cfcfd6;white-space:pre-line">' + esc(x.description) + '</div>' : '')
      + '<div class="note">' + (left == null ? n + ' going' : left === 0 ? 'Full' : left + ' of ' + x.capacity + ' seats left') + '</div>'
      + (mine ? '<div class="row2">' + zlBtn(l) + '</div><div class="bt"><button class="b2" data-leave="' + x.id + '" style="max-width:220px">Leave this session</button></div>' : '<div class="bt"><button class="' + (left === 0 ? 'b2' : 'b1') + '" data-join="' + x.id + '"' + (left === 0 ? ' disabled' : '') + ' style="max-width:260px">' + (left === 0 ? 'Full' : 'Join this session') + '</button></div>')
      + (ADMIN ? '<div class="bt"><button class="b2" data-evcancel="' + x.id + '" style="color:#ff9a92;max-width:220px">Cancel this session</button></div>' : '') + '</div>'; }).join('') + '</div>';
}
function reqsHtml(){
  const nowT = Date.now(), pend = REQ.filter(r => r.status === 'pending' && new Date(r.end_at) > nowT), acc = REQ.filter(r => r.status === 'accepted' && new Date(r.end_at) > nowT).sort((a, b) => new Date(a.start_at) - new Date(b.start_at));
  let h = '<div class="panel"><h2>Requests waiting (' + pend.length + ')</h2>' + (pend.length ? pend.map(r => { const s = new Date(r.start_at).getTime();
    return '<div class="cd"><div class="row2" style="justify-content:space-between"><h3>' + esc(NM[r.user_id] || 'member') + '</h3><span class="note">' + fmtDT(s) + ' · ' + r.minutes + ' min</span></div>' + (r.topic ? '<div class="note">' + esc(r.topic) + '</div>' : '')
      + '<div class="nt"><input id="lk_' + r.id + '" placeholder="Zoom link (optional, your saved link is used if blank)"></div><div class="nt"><input id="dr_' + r.id + '" maxlength="250" placeholder="Reason if declining (optional)"></div>'
      + '<div class="bt"><button class="b1" data-acc="' + r.id + '">Accept</button><button class="b2" data-dec="' + r.id + '" style="color:#ff9a92">Decline</button></div></div>'; }).join('<div style="height:8px"></div>') : '<p class="note">No requests waiting.</p>') + '</div>';
  h += '<div class="panel"><h2>Coming up (' + acc.length + ')</h2>' + (acc.length ? acc.map(r => { const l = linkOf('req', r.id); return '<div class="row" style="align-items:center;flex-wrap:wrap"><span>' + fmtDT(new Date(r.start_at).getTime()) + ' · ' + esc(NM[r.user_id] || 'member') + ' · ' + r.minutes + ' min</span><span class="row2">' + (l ? '<a class="b2" style="padding:6px 12px;border-radius:8px;text-decoration:none;color:var(--text);border:1px solid #33333b" href="' + esc(l.url) + '" target="_blank" rel="noopener">Zoom</a>' : '') + '<button class="b2" data-cancel="' + r.id + '" style="color:#ff9a92;min-height:34px;padding:5px 12px">Cancel</button></span></div>'; }).join('') : '<p class="note">Nothing accepted yet.</p>') + '</div>';
  return h + '<div class="bt"><button class="b2" id="testPush" style="max-width:240px">Send me a test alert</button></div>';
}
function availHtml(){
  const rows = DOW.map(d => '<div class="wk"><b>' + d[1] + '</b><div>' + ((W[d[0]] || []).map((w, i) => '<div class="win"><input type="time" data-w="' + d[0] + ':' + i + ':0" value="' + esc(w[0]) + '"> to <input type="time" data-w="' + d[0] + ':' + i + ':1" value="' + esc(w[1]) + '"><button class="x" data-wdel="' + d[0] + ':' + i + '">Remove</button></div>').join('') || '<span class="note">Not available</span>') + '<div><button class="btn2" data-wadd="' + d[0] + '" style="min-height:32px;padding:4px 12px;font-size:12px">+ Add hours</button></div></div></div>').join('');
  return '<div class="panel"><h2>Your Zoom link</h2><p class="note" style="margin:0">Save your own Zoom meeting link here (for example your Personal Meeting Room from the Zoom app). It is sent automatically whenever you accept a request or publish a session without pasting a different one. Only people booked in can see it.</p><div class="form"><label class="w2">Zoom link<input id="z_url" placeholder="https://zoom.us/j/..." value="' + esc(ZL.url || '') + '"></label><label>Passcode (optional)<input id="z_pass" value="' + esc(ZL.passcode || '') + '"></label></div><div class="bt"><button class="b1" id="zoomSave" style="max-width:240px">Save Zoom link</button></div></div>'
    + '<div class="panel"><h2>Your availability</h2><p class="note" style="margin:0">Members can only request times inside these hours, in ' + esc(CFG.tz) + '. Already-booked times are hidden automatically.</p>' + rows
    + '<div class="form"><label>Session lengths (minutes, comma separated)<input id="c_dur" value="' + esc(CFG.durations.join(', ')) + '"></label><label>Start times every (minutes)<input id="c_step" inputmode="numeric" value="' + CFG.step_min + '"></label><label>Gap between sessions (minutes)<input id="c_buf" inputmode="numeric" value="' + CFG.buffer_min + '"></label><label>Minimum notice (hours)<input id="c_notice" inputmode="numeric" value="' + CFG.min_notice_h + '"></label><label>Book up to (days ahead)<input id="c_max" inputmode="numeric" value="' + CFG.max_days + '"></label><label>Your time zone<input id="c_tz" value="' + esc(CFG.tz) + '"></label><label class="w2">Message shown above the calendar<input id="c_intro" maxlength="300" value="' + esc(CFG.intro || '') + '"></label></div>'
    + '<div class="bt"><button class="b1" id="availSave" style="max-width:240px">Save availability</button></div></div>'
    + '<div class="panel"><h2>Time off</h2><p class="note" style="margin:0">Block a day or hours so nobody can book them.</p><div class="form"><label>From<input id="b_from" type="datetime-local"></label><label>To<input id="b_to" type="datetime-local"></label><label>Note (only you see it)<input id="b_note" maxlength="100"></label></div><div class="bt"><button class="b2" id="blkAdd" style="max-width:200px">Block this time</button></div>'
    + (BLK.length ? BLK.map(b => '<div class="row"><span>' + fmtDT(new Date(b.start_at).getTime()) + ' to ' + fmtDT(new Date(b.end_at).getTime()) + (b.note ? ' · ' + esc(b.note) : '') + '</span><button class="x" data-blkdel="' + b.id + '">Remove</button></div>').join('') : '') + '</div>';
}
function newEvHtml(){
  return '<div class="panel"><h2>New group session or special event</h2><p class="note" style="margin:0">It is announced to everyone who has Sessions access, and members join from the Group &amp; events tab. Your saved Zoom link is used (or paste a different one).</p><div class="form"><label>Title<input id="e_title" maxlength="120" placeholder="Monthly members Q&amp;A"></label><label>Type<select id="e_kind"><option value="group">Group session</option><option value="event">Special event</option></select></label><label>Starts<input id="e_start" type="datetime-local"></label><label>Length (minutes)<input id="e_min" inputmode="numeric" value="60"></label><label>Seats (blank = unlimited)<input id="e_cap" inputmode="numeric"></label><label>Zoom link (optional)<input id="e_link" placeholder="https://zoom.us/j/..."></label><label class="w2">What it covers<textarea id="e_desc" maxlength="800"></textarea></label></div><div class="bt"><button class="b1" id="evGo" style="max-width:240px">Publish and announce</button></div><p class="note" id="e_msg"></p></div>';
}
function paint(){
  if(OK === null){ app.innerHTML = '<div class="sk" style="height:120px"></div><div class="sk" style="height:300px"></div>'; return; }
  const w = window.ttmWho ? window.ttmWho() : {};
  if(!w.user){ app.innerHTML = '<div class="panel"><h2>TTM Sessions</h2><p class="note">Sign in to book a Zoom session.</p><div class="bt"><button class="b1" id="signIn">Sign in</button></div></div>'; return; }
  if(!OK){ app.innerHTML = '<div class="panel"><h2>TTM Sessions</h2><p class="note">' + (err ? esc(err) : 'TTM Sessions is for paying members (Premium or Pro). Upgrade from your Account card to book a Zoom with TTM.') + '</p></div>'; return; }
  const pend = REQ.filter(r => r.status === 'pending' && new Date(r.end_at) > Date.now()).length;
  const tabs = [['book', 'Book 1:1'], ['events', 'Group & events'], ['mine', 'My sessions']].concat(ADMIN ? [['reqs', 'Requests' + (pend ? ' (' + pend + ')' : '')], ['avail', 'Availability'], ['newev', 'New session']] : []); if(!tabs.some(t => t[0] === tab)) tab = 'book';
  const body = tab === 'book' ? bookHtml() : tab === 'events' ? eventsHtml() : tab === 'mine' ? mineHtml() : tab === 'reqs' ? reqsHtml() : tab === 'avail' ? availHtml() : newEvHtml();
  app.innerHTML = '<div><div class="tag">TTM SESSIONS</div><h1>Book a Zoom</h1><div class="note" style="max-width:640px;margin-top:4px">One-to-one sessions from the times that are free, plus group sessions and special events. Zoom links are private to the people booked in.</div></div>'
    + (msg ? '<div class="warn">' + esc(msg) + '</div>' : '') + '<div class="tabs">' + tabs.map(t => '<button data-tab="' + t[0] + '" class="' + (tab === t[0] ? 'on' : '') + '">' + t[1] + '</button>').join('') + '</div>' + body
    + '<div class="disc">Sessions are general education and conversation. They are not personal financial advice and do not take your situation into account. Zoom links are for the people booked in only, so please do not share them.</div>';
}
const say = (t, top) => { msg = t; paint(); if(top) window.scrollTo({top: 0, behavior: 'smooth'}); };
async function wrap(btn, fn){ if(btn) btn.disabled = true; try{ await fn(); }catch(e){ say('Something went wrong: ' + e, true); } }
const num = id => { const v = parseInt(($(id).value || '').trim(), 10); return isFinite(v) ? v : null; };
const dtLocal = id => { const v = $(id).value; return v ? new Date(v).toISOString() : null; };

app.addEventListener('change', ev => {   // keep unsaved hour edits so a repaint or error never wipes them
  const i = ev.target; if(!i || !i.dataset || !i.dataset.w) return; const [k, n, p] = i.dataset.w.split(':'); if(W[k] && W[k][+n]) W[k][+n][+p] = i.value;
});
app.addEventListener('click', async ev => {
  const t = ev.target.closest('button,a'); if(!t) return; const d = t.dataset || {};
  if(d.tab){ tab = d.tab; msg = ''; paint(); return; }
  if(d.dur){ dur = +d.dur; slot = 0; paint(); return; }
  if(d.cal){ calOff = Math.max(0, calOff + +d.cal); paint(); return; }
  if(d.day){ dayKey = d.day; slot = 0; paint(); return; }
  if(d.slot){ slot = +d.slot; paint(); const g = $('reqGo'); if(g) g.scrollIntoView({behavior: 'smooth', block: 'center'}); return; }
  if(t.id === 'signIn'){ if(window.ttmSignIn) window.ttmSignIn(); return; }
  if(t.id === 'pushOn'){ t.disabled = true; const e = window.ttmPushOn ? await window.ttmPushOn() : 'Phone alerts are not available here.'; msg = e || ''; try{ push = await window.ttmPushState(); }catch(x){} paint(); return; }
  if(t.id === 'reqGo'){ await wrap(t, async () => { const topic = ($('topic') || {}).value || '';
    const r = await A('/rest/v1/rpc/ttm_sess_request', {method: 'POST', body: JSON.stringify({p_start: new Date(slot).toISOString(), p_minutes: dur, p_topic: topic.trim()})});
    if(!r.ok){ slot = 0; await load(); say((r.json && r.json.message) || 'That time could not be booked. Please pick another.', true); return; }
    fnCall({action: 'new', id: r.json}); slot = 0; tab = 'mine'; await load(); say('Request sent. You will get a phone alert as soon as it is answered.', true); }); return; }
  if(d.cancel){ if(!d.sure){ d.sure = 1; const was = t.textContent; t.textContent = 'Tap again to cancel'; setTimeout(() => { if(t.isConnected){ delete t.dataset.sure; t.textContent = was; } }, 4000); return; }
    await wrap(t, async () => { const r = await A('/rest/v1/rpc/ttm_sess_cancel', {method: 'POST', body: JSON.stringify({p_id: +d.cancel})}); if(r.ok && r.json) fnCall({action: 'cancelled', id: +d.cancel}); await load(); say(r.ok && r.json ? 'Cancelled.' : 'That could not be cancelled.', true); }); return; }
  if(d.join){ await wrap(t, async () => { const r = await A('/rest/v1/rpc/ttm_sess_join', {method: 'POST', body: JSON.stringify({p_event: +d.join})}); await load(); say(r.ok ? 'You are in. The Zoom link is on this card and under My sessions.' : ((r.json && r.json.message) || 'Could not join.'), true); }); return; }
  if(d.leave){ await wrap(t, async () => { await A('/rest/v1/rpc/ttm_sess_leave', {method: 'POST', body: JSON.stringify({p_event: +d.leave})}); await load(); say('You left the session.', true); }); return; }
  if(!ADMIN) return;
  if(d.acc || d.dec){ const id = +(d.acc || d.dec); await wrap(t, async () => { const link = ($('lk_' + id) || {}).value || '', reason = ($('dr_' + id) || {}).value || ''; say(d.acc ? 'Accepting and creating the Zoom link…' : 'Declining…');
    const r = await fnCall({action: 'decide', id, decision: d.acc ? 'accept' : 'decline', link: link.trim(), reason: reason.trim()}); await load(); say(!r.ok ? (r.error || 'Could not do that.') : d.acc ? 'Accepted. ' + (r.auto ? 'A Zoom meeting was created and ' : '') + 'the member has been told.' : 'Declined. The member has been told.', true); }); return; }
  if(d.evcancel){ if(!d.sure){ d.sure = 1; t.textContent = 'Tap again to cancel for everyone'; setTimeout(() => { if(t.isConnected){ delete t.dataset.sure; t.textContent = 'Cancel this session'; } }, 4000); return; }
    await wrap(t, async () => { const r = await fnCall({action: 'event_cancel', id: +d.evcancel}); await load(); say(r.ok ? 'Session cancelled. Anyone who had joined was told.' : (r.error || 'Could not cancel.'), true); }); return; }
  if(t.id === 'testPush'){ t.disabled = true; const r = await fnCall({action: 'test'}), x = (r && r.dbg) || {}; say(!r || r.ok === false ? 'Could not run the function. ' + ((r && r.error) || 'Check it is deployed.') : x.vapid === false ? 'The alert keys are missing on the sessions function (VAPID_PUBLIC and VAPID_PRIVATE).' : x.subs === 0 ? 'No phone is registered for alerts. Turn phone alerts on first.' : x.sent > 0 ? 'Test alert sent.' : 'Phones refused the alert. Turn phone alerts off and on again in the app.'); return; }
  if(d.wadd){ const k = d.wadd; (W[k] = W[k] || []).push(['09:00', '12:00']); paint(); return; }
  if(d.wdel){ const [k, i] = d.wdel.split(':'); W[k].splice(+i, 1); if(!W[k].length) delete W[k]; paint(); return; }
  if(t.id === 'zoomSave'){ await wrap(t, async () => { const u = ($('z_url').value || '').trim(); if(u && !/^https:\/\//i.test(u)){ say('The Zoom link must start with https://', true); return; }
    const r = await A('/rest/v1/ttm_sess_zoom?id=eq.1', {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({url: u, passcode: ($('z_pass').value || '').trim()})}); await load(); say(r.ok ? (u ? 'Zoom link saved. It is used whenever you accept without pasting one.' : 'Zoom link cleared.') : 'Could not save. Run the latest supabase/sessions.sql first.', true); }); return; }
  if(t.id === 'availSave'){ await wrap(t, async () => {
    const weekly = {}; app.querySelectorAll('[data-w]').forEach(i => { const [k, n, p] = i.dataset.w.split(':'); (weekly[k] = weekly[k] || [])[+n] = (weekly[k][+n] || ['', '']); weekly[k][+n][+p] = i.value; });
    for(const k in weekly){ for(const w of weekly[k]) if(!w || !w[0] || !w[1]){ say('One of your hours is missing a start or end time. Fill both (for example 9:00 PM to 10:00 PM) or press Remove.', true); return; }
      for(const w of weekly[k]) if(hm(w[1]) <= hm(w[0])){ const dn = (DOW.find(x => x[0] === k) || [0, 'that day'])[1]; say(dn + ': the end time must be after the start. Change the end time first (for example 10:00 PM), then the start.', true); return; } if(!weekly[k].length) delete weekly[k]; }
    const durs = ($('c_dur').value || '').split(/[ ,]+/).map(x => parseInt(x, 10)).filter(x => x > 0 && x <= 480); if(!durs.length){ say('Add at least one session length.', true); return; }
    const row = {weekly, durations: durs, step_min: Math.max(5, num('c_step') || 30), buffer_min: Math.max(0, num('c_buf') || 0), min_notice_h: Math.max(0, num('c_notice') || 0), max_days: Math.min(180, Math.max(1, num('c_max') || 45)), tz: ($('c_tz').value || '').trim() || 'Australia/Sydney', intro: ($('c_intro').value || '').trim()};
    try{ new Intl.DateTimeFormat('en-US', {timeZone: row.tz}); }catch(e){ say('That time zone name is not valid. Use a name like Australia/Sydney.', true); return; }
    const r = await A('/rest/v1/ttm_sess_cfg?id=eq.1', {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(row)}); await load(); say(r.ok ? 'Availability saved. Members now see these times.' : 'Could not save.', true); }); return; }
  if(t.id === 'blkAdd'){ await wrap(t, async () => { const a = dtLocal('b_from'), b = dtLocal('b_to'); if(!a || !b || b <= a){ say('Pick a start and a later end.', true); return; }
    const r = await A('/rest/v1/ttm_sess_blocks', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({start_at: a, end_at: b, note: ($('b_note').value || '').trim()})}); await load(); say(r.ok ? 'Time blocked.' : 'Could not block that time.', true); }); return; }
  if(d.blkdel){ await wrap(t, async () => { await A('/rest/v1/ttm_sess_blocks?id=eq.' + d.blkdel, {method: 'DELETE'}); await load(); }); return; }
  if(t.id === 'evGo'){ await wrap(t, async () => { const m = $('e_msg'), title = ($('e_title').value || '').trim(), start = dtLocal('e_start'), mins = num('e_min') || 60, cap = num('e_cap');
    if(!title || !start){ m.textContent = 'Add a title and a start time.'; t.disabled = false; return; } if(new Date(start) < Date.now()){ m.textContent = 'That start time is in the past.'; t.disabled = false; return; }
    m.textContent = 'Publishing…';
    const r = await A('/rest/v1/ttm_sess_events', {method: 'POST', headers: {Prefer: 'return=representation'}, body: JSON.stringify({title, kind: $('e_kind').value, description: ($('e_desc').value || '').trim(), start_at: start, minutes: mins, capacity: cap > 0 ? cap : null})});
    if(!r.ok || !r.json || !r.json[0]){ m.textContent = 'Could not save. ' + ((r.json && r.json.message) || ''); t.disabled = false; return; }
    const f = await fnCall({action: 'event_new', id: r.json[0].id, link: ($('e_link').value || '').trim()}); tab = 'events'; await load();
    say(f.ok ? 'Published and announced. ' + (f.auto ? 'A Zoom meeting was created.' : '') : 'The session was saved but: ' + (f.error || 'no link was made.'), true); }); return; }
});
window.addEventListener('focus', () => { if(OK && document.visibilityState === 'visible' && tab !== 'avail' && tab !== 'newev') load(); });
let tries = 0; const boot = setInterval(() => { const w = window.ttmWho ? window.ttmWho() : null; tries++; if(w && w.user && w.ready){ clearInterval(boot); load(); } else if(tries === 50){ OK = false; paint(); } else if(tries > 400) clearInterval(boot); }, 150);
})();
