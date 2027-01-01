/* TTM accounts: optional sign-in (Supabase), plans, per-section access, cloud sync, admin. Shared by the landing page, crypto and TradFi terminals. */
(function(){
const $ = id => document.getElementById(id);
const TERM = (document.body && document.body.dataset.terminal) || 'home';
const BASE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : './';
try{ const fs = document.createElement('script'); fs.src = BASE + 'festive.js?v=30030'; fs.defer = true; document.head.appendChild(fs); }catch(e){}
const AK = 'ttm_auth_v1', SYNCK = 'ttm_sync_meta_v1', DATAKEYS = ['ttm_rr_saved_v1', 'ttm_rr_bals_v1'];
const PLANS = [['free', 'Free'], ['premium', 'Premium'], ['pro', 'Pro']];
const GRID = PLANS.concat([['beta', 'Beta testers'], ['team', 'Team'], ['soon', 'Coming soon (you only)'], ['new', 'NEW badge (30 days)']]);   // the Admin grid also has a Beta column
const normPlan = p => (p === 'crypto' || p === 'tradfi') ? 'premium' : p;   // older Crypto / TradFi plans are now Premium
const pname = id => id === 'lens' ? 'TTM LENS pass' : (PLANS.find(p => p[0] === id) || [0, id])[1];
// what can be locked: key, label, plans that get it by default (Pro always gets everything)
const CAT = [
  ['c:holdings', 'Crypto · TTM Spot (spot portfolio, % only)', ['free']], ['c:pension', 'Crypto · TTM Pension / Super (long-term portfolio, % only)', ['beta'], 'off'], ['c:ttmcharts', 'Crypto · TTM LENS - Charting Tools (full-screen live charts, drawing tools, indicators, replay)', ['team'], 'off'], ['c:chartpro', 'Crypto · Chart popup with drawing tools and post-to-chat (limit orders list)', ['beta'], 'off'], ['t:propertycycle', 'TradFi · 18-year property cycle (US, AU, UK and more)', ['beta'], 'off'], ['t:rotation', 'TradFi · Sector Rotation (new: 11 US sectors, rotation score and stages)', ['team'], 'off'], ['t:holdings', 'TradFi · TTM Spot (invested, % only)', ['free']],
  ['c:calendar', 'Crypto · Macro Watch', ['free']], ['c:tradinghours', 'Crypto · Trading Hours', ['free']], ['c:fomo', 'Crypto · FOMO Finder & RSI Chart', ['free']],
  ['c:btcmonthly', 'Crypto · BTC Monthly (with cycle tops)', ['free']], ['c:btccurves', 'Crypto · BTC Cycle Curves (this year against past cycles)', ['free']], ['c:btcbirthday', 'Crypto · Bitcoin Birthday (3 January against the cycle)', ['premium']], ['c:education', 'Crypto · Education (video lessons; each lesson sets its own plan)', ['free']], ['c:btcrealized', 'Crypto · BTC Realized Price (chart + alert)', ['free']], ['c:tokenevents', 'Crypto · Token Events', []], ['c:library', 'Crypto · Reports library', []], ['c:building', 'Crypto · Who\'s Been Building (bear-market builder ranking, one-page reports)', ['pro']], ['c:highrisk', 'Crypto · High Risk / High R2R (ranked high-risk spot coins, reports, ladder calculator)', ['pro', 'team']], ['c:transparency', 'Crypto · Transparency Watch', ['free']],
  ['c:marketpulse', 'Crypto · Market Pulse (liquidations, funding, open interest)', ['premium']], ['c:marketmakers', 'Crypto · Market Makers (Wintermute and others: long/short positions and wallet moves)', ['premium']], ['c:etfflows', 'Crypto · ETF Flows (spot ETF inflows and outflows, pipeline)', ['soon'], 'off'], ['c:setups', 'Crypto · Trade Setups (posted trade charts, delayed by plan, emoji reactions)', ['team'], 'off'], ['c:cyclesignals', 'Crypto · Cycle Signals (Bitcoin low-zone and cycle-top checklist and alert history, Team)', ['team'], 'off'], ['t:riskcharts', 'TradFi · Risk Charts (liquidity, credit spread, yield curve, jobs, production, GDP, VIX)', ['premium']], ['c:riskcharts', 'Crypto · Risk Charts (Bitcoin risk, Total Market Risk, log regression, Puell, DVOL, macro backdrop)', ['soon'], 'off'], ['c:lensflow', 'Crypto · LENS Order Flow Bubbles (live big-trade bubbles indicator, Bybit or Binance)', ['beta'], 'off'], ['c:lensmetals', 'Crypto · TTM LENS: Metals source (gold, silver, platinum, copper, miners ETFs, ratios, 24/7 gold)', ['soon'], 'off'], ['c:stabledom', 'Crypto · Stablecoins and Dominance (dominance, stablecoin share and supply, alts against Bitcoin)', ['free']], ['c:cycleoverlay', 'Crypto · Cycle Overlay (this cycle against past cycles, halving returns)', ['premium']], ['c:cyclesbs', 'Crypto · Cycles Side by Side (every Bitcoin cycle on one chart)', ['pro'], 'off'], ['c:ttmrisk', 'Crypto · TTM Risk Metric (Bitcoin 0 to 1 risk)', ['premium']], ['c:riskpro', 'Crypto · TTM Risk Metric: Ethereum tab (Pro)', ['pro'], 'off'], ['c:pairrisk', 'Crypto · Pair Risk (any coin, dollar or Bitcoin, risk board)', ['pro'], 'off'], ['c:whalemoves', 'Crypto · Whale Moves (Hyperliquid top traders, large Bitcoin transfers)', ['premium']], ['c:mooneclipse', 'Crypto · Moon and Eclipse Lab (moons and eclipses against crypto highs and lows, Team)', ['team'], 'off'], ['c:askai', 'Crypto · Ask TTM AI (token assessment and market assessment, costs us per report)', ['team']], ['c:rsimap', 'Crypto · RSI Heatmap', ['premium']], ['c:community', 'Crypto · Community chat rooms (section)', ['free']], ['room:free', 'Chat room · Free (read and write)', ['free', 'premium']], ['room:premium', 'Chat room · Premium (read and write)', ['premium']], ['room:pro', 'Chat room · Pro (read and write)', []],
  ['c:lunacycles', 'Crypto · Eclipse (BTC and the eclipse cycles)', ['pro']],  ['c:whalescore', 'Crypto · Whale Score (whale activity 0 to 100, with cycle high and low backtest)', ['pro']], ['c:sessions', 'Sessions · Zoom bookings (1:1 requests, group sessions and special events)', ['premium'], 'off'], ['c:cryptorotation', 'Crypto · Crypto Rotation (10 sectors vs Bitcoin, rotation score, cycle ladder)', ['pro'], 'off'], ['c:painzones', 'Crypto · Pain Zones (any coin: average cost, support / resistance, RSI)', [], 'off'], ['c:maxpain', 'Crypto · Max Pain (options, with RSI confluence)', ['premium']], ['c:volume', 'Crypto · Volume Heatmap', ['premium']], ['c:socialpulse', 'Crypto · Social Pulse', ['premium']],
  ['c:riskreward', 'Crypto · Risk / Reward calculator', ['premium']], ['c:tradejournal', 'Crypto · Trade Tracker & win ratio', []], ['c:pnlcal', 'Crypto · P&L Calendar', []], ['c:portfolio', 'Crypto · Portfolio Forecast', []],
  ['t:calendar', 'TradFi · Macro Watch', ['free']], ['t:riskgauge', 'TradFi · Risk On / Off gauge', ['free']], ['t:heatmap', 'TradFi · Sector Heatmap (US + ASX)', ['free']], ['t:asx', 'TradFi · ASX Snapshot', ['free']], ['t:tradinghours', 'TradFi · Trading Hours', ['free']], ['t:congress', 'TradFi · Congress Watch', []],
  ['t:globalmarkets', 'TradFi · Global Markets', ['premium']], ['t:bonds', 'TradFi · Bonds & Rates', ['premium']], ['t:macrointel', 'TradFi · Macro Intel', ['premium']], ['t:newsrisk', 'TradFi · News & Risk', ['premium']], ['t:tfcalc', 'TradFi · Risk / Reward calculator', ['premium']], ['t:earnings', 'TradFi · Earnings calendar & reactions', ['pro']], ['t:liquidity', 'TradFi · Liquidity dashboard', ['pro']], ['t:crypto', 'TradFi · Crypto vs TradFi', ['pro']], ['t:commodities', 'TradFi · Commodities & energy', ['pro']], ['t:terms', 'TradFi · Presidential terms', ['pro']], ['t:screener', 'TradFi · Stock screener (US stocks scored on profit, cash, stability, value and growth)', ['pro']], ['h:engine', 'Home · TTM Trading Engine (automated trading)', ['soon'], 'off'],
  ['indicators', 'TTM indicators on TradingView', []], ['sync', 'Cloud sync of trades', []], ['excel', 'Excel export', []], ['coach', 'TTM Trade Coach (AI review of your journal)', ['premium']]
];
// Free means "everyone who is signed in or not"; paid lists add the plan (Crypto items are also in Pro, etc.)
const DEF = {}; CAT.forEach(c => { DEF[c[0]] = c[2].slice(); if(DEF[c[0]].indexOf('pro') < 0 && c[3] !== 'off') DEF[c[0]].push('pro'); });   // Pro has its own tick boxes; default is everything on
let CFG = {url: '', key: '', tv: [], plans: {}}, USER = null, PROF = null, SYNC = {state: 'off', at: 0};
let SET = {charging: false, wall: false, track: true, newSince: {}, access: JSON.parse(JSON.stringify(DEF))};
const ls = (k, d) => { try{ const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }catch(e){ return d; } };
const lw = (k, v) => { try{ localStorage.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } };
const e = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const on = () => !!(CFG.url && CFG.key);
const css = document.createElement('style');
css.textContent = `.acct-btn{background:var(--gold,#e8b038);border:1px solid var(--gold,#e8b038);color:#0b0b0c;padding:7px 12px;border-radius:999px;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.acct-btn:hover{background:var(--gold2,#e8b038);border-color:var(--gold2,#e8b038)}
section.locked>.wrap>*:not(.lock-panel){display:none !important}.lock-panel{border:1px solid var(--gold,#e8b038);background:rgba(232,176,56,.08);border-radius:14px;padding:26px 22px;max-width:640px;margin:30px auto}.lock-panel h3{margin:0 0 8px;color:var(--gold2,#e8b038);font-size:20px}.lock-panel p{margin:0 0 14px;color:var(--text,#e8e6e1);font-size:14.5px;line-height:1.55}
.beta-badge{display:inline-block;margin-left:8px;font-size:10.5px;font-weight:800;letter-spacing:.08em;background:var(--gold,#e8b038);color:#111;border-radius:5px;padding:2px 7px;vertical-align:middle}.beta-fb{border:1px dashed var(--gold,#e8b038);background:rgba(232,176,56,.05);border-radius:14px;padding:18px;margin:26px 0 0}.beta-fb h3,#fbAdmin h3{margin:0 0 6px}.fb-list{max-height:320px;overflow:auto;margin-bottom:10px}.fb-m{border:1px solid var(--line,#2b2b30);border-radius:10px;padding:10px 12px;margin:0 0 8px;font-size:14px;line-height:1.45;background:rgba(255,255,255,.02)}.fb-h{font-size:12px;color:var(--mute,#9a978f);margin-bottom:4px}.fb-r{border-left:3px solid var(--gold,#e8b038);margin-top:8px;padding:2px 0 2px 10px}.fb-in{width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid var(--line,#2b2b30);color:var(--text,#fff);border-radius:8px;padding:9px 10px;font:inherit}#ttmToasts{position:fixed;right:14px;bottom:70px;z-index:2900;display:flex;flex-direction:column;gap:10px;max-width:340px;width:calc(100vw - 28px)}.ttm-toast{position:relative;background:var(--card,#16161a);border:1px solid var(--gold,#e8b038);border-radius:12px;padding:12px 34px 10px 14px;box-shadow:0 8px 30px rgba(0,0,0,.6);animation:ttmIn .35s ease}.ttm-toast button{position:absolute;top:4px;right:8px;background:none;border:0;color:var(--mute,#9a978f);font-size:20px;cursor:pointer}.tt-h{font-weight:800;font-size:14px;margin-bottom:3px}.tt-b{font-size:13px;line-height:1.4}.tt-f{font-size:11px;color:var(--mute,#9a978f);margin-top:6px}@keyframes ttmIn{from{transform:translateY(14px);opacity:0}to{opacity:1}}@keyframes ttmTop{from{transform:translateY(-16px);opacity:0}to{opacity:1}}@media (max-width:760px){#ttmToasts{top:calc(env(safe-area-inset-top,0px) + 8px);bottom:auto;right:10px;left:10px;width:auto;max-width:none;z-index:3500}.ttm-toast{animation:ttmTop .35s ease;padding:12px 38px 10px 14px}.tt-h{font-size:15px}}a[data-lk]::before{content:'🔒 '}.up-btn{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:auto;padding:10px 14px;border-radius:10px;background:var(--gold2,#e8b038);color:#111 !important;font:800 13.5px system-ui,sans-serif;letter-spacing:0;text-transform:none;text-align:center}a.menu-tile:has(.up-btn){display:flex;flex-direction:column}a.menu-tile:has(.up-btn)>:nth-last-child(2){margin-bottom:14px}a.menu-tile:hover .up-btn{filter:brightness(1.08)}a[data-hid]{display:none !important}.ttm-btn{background:var(--gold,#e8b038);color:#111;border:none;border-radius:8px;padding:10px 16px;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.ttm-btn.ghost{background:transparent;color:var(--gold2,#e8b038);border:1px solid var(--gold,#e8b038)}
#authModal{position:fixed;inset:0;z-index:3000;display:none;background:rgba(0,0,0,.78);overflow:auto;padding:6vh 14px}#authModal.open{display:block}#authBody{max-width:460px;margin:0 auto;background:var(--card,#16161a);border:1px solid var(--gold,#e8b038);border-radius:14px;padding:20px 22px;color:var(--text,#e8e6e1)}#authBody h3{margin:0 0 10px;color:var(--gold,#e8b038);font-size:14px;letter-spacing:1.2px;text-transform:uppercase}#authBody input{width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid var(--line,#2b2b30);color:inherit;border-radius:8px;padding:10px;font:inherit;margin:4px 0 12px}#authBody .row{display:flex;gap:8px;flex-wrap:wrap}#authBody small{color:var(--mute,#8b8f9a)}
.plan-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:start}@media (max-width:760px){.plan-grid{grid-template-columns:1fr}}@media (max-width:520px){.plan-grid{grid-template-columns:1fr}}.plan-card{border:1px solid var(--line,#2b2b30);border-radius:12px;padding:14px;background:rgba(255,255,255,.02)}.plan-card.me{border-color:var(--gold,#e8b038)}.plan-card h4{margin:0;color:var(--gold2,#e8b038);font-size:17px}.plan-card .pr{font-size:13px;color:var(--mute,#8b8f9a);margin:4px 0 8px}.plan-card ul{margin:8px 0 0;padding-left:18px;font-size:13px;line-height:1.55;display:none}.plan-card.open ul{display:block}.plan-tog{width:100%;display:flex;justify-content:space-between;align-items:center;background:rgba(255,255,255,.04);border:1px solid var(--line,#2b2b30);color:var(--text,#eee);border-radius:9px;padding:9px 12px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}.plan-tog i{font-style:normal;transition:transform .15s;color:var(--gold2,#e8b038)}.plan-card.open .plan-tog i{transform:rotate(180deg)}.plan-card.open .plan-tog{border-color:var(--gold,#e8b038)}`;
document.head.appendChild(css);
const modal = document.createElement('div'); modal.id = 'authModal'; modal.innerHTML = '<div id="authBody"></div>'; document.body.appendChild(modal);

// magic-link return: tokens arrive in the URL fragment
(function(){ const h = location.hash || ''; if(h.indexOf('access_token=') < 0) return; const p = new URLSearchParams(h.slice(1));
  if(p.get('access_token')) lw(AK, {access: p.get('access_token'), refresh: p.get('refresh_token'), exp: Date.now() + (+p.get('expires_in') || 3600) * 1000});
  try{ history.replaceState(null, '', location.pathname + location.search + ''); window.dispatchEvent(new HashChangeEvent('hashchange')); }catch(err){} })();

async function raw(path, opt, token){
  const h = Object.assign({apikey: CFG.key, 'Content-Type': 'application/json'}, (opt && opt.headers) || {}); if(token) h.Authorization = 'Bearer ' + token; else if(CFG.key.indexOf('eyJ') === 0) h.Authorization = 'Bearer ' + CFG.key;
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), (opt && opt.timeout) || 20000);   // a request that hangs must fail, not freeze the page
  let r; try{ r = await fetch(CFG.url.replace(/\/$/, '') + path, Object.assign({}, opt, {headers: h, signal: ac.signal})); } finally { clearTimeout(tm); }
  let j = null; try{ j = await r.json(); }catch(err){} return {ok: r.ok, status: r.status, json: j};
}
let REFRESHING = null;
async function token(){
  const s = ls(AK, null); if(!s) return null;
  if(s.exp - 60000 > Date.now()) return s.access; if(!s.refresh) return null;
  if(REFRESHING) return REFRESHING;   // one refresh at a time on this page (a used refresh token cannot be reused)
  REFRESHING = (async () => {
    const doIt = async () => {
      const cur = ls(AK, null); if(cur && cur.exp - 60000 > Date.now()) return cur.access;   // another tab already refreshed
      const r = await raw('/auth/v1/token?grant_type=refresh_token', {method: 'POST', body: JSON.stringify({refresh_token: (cur || s).refresh})});
      if(r.ok && r.json && r.json.access_token){ lw(AK, {access: r.json.access_token, refresh: r.json.refresh_token, exp: Date.now() + (r.json.expires_in || 3600) * 1000}); return r.json.access_token; }
      // only a definite "this session is no longer valid" signs you out; a dropped connection or a server hiccup keeps you signed in
      if(r.status === 400 || r.status === 401 || r.status === 403){ const again = ls(AK, null); if(again && again.refresh !== (cur || s).refresh && again.exp - 60000 > Date.now()) return again.access; try{ localStorage.removeItem(AK); }catch(err){} }
      return null;
    };
    try{ return navigator.locks && navigator.locks.request ? await navigator.locks.request('ttm_refresh', doIt) : await doIt(); }catch(err){ return null; }
  })();
  try{ return await REFRESHING; } finally { REFRESHING = null; }
}
async function api(path, opt){ return raw(path, opt, await token()); }
window.ttmToken = token;   // used by gate.js to attach the sign-in to paid data requests


// ---------- anonymous usage tracking (what is opened and clicked, never what is typed). Off for admins, Do Not Track and ?notrack=1.
(function(){ try{ const q = new URLSearchParams(location.search).get('notrack'); if(q === '1') localStorage.setItem('ttm_no_track', '1'); else if(q === '0') localStorage.removeItem('ttm_no_track'); }catch(err){} })();
const TRACKING = true;   // master switch for anonymous usage tracking
const TRK = {q: [], ready: false, sec: '', t0: Date.now(), secT: Date.now(), errs: 0, lastClick: '', lastAt: 0};
const trkOff = () => { if(!TRACKING) return true; try{ if(localStorage.getItem('ttm_no_track') === '1') return true; }catch(err){} return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true || navigator.webdriver === true || !SET.track; };
const rid = () => Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
const VID = (() => { try{ let v = localStorage.getItem('ttm_vid_v1'); if(!v){ v = rid(); localStorage.setItem('ttm_vid_v1', v); } return v; }catch(err){ return rid(); } })();
const SID = (() => { try{ let s = sessionStorage.getItem('ttm_sid_v1'); if(!s){ s = rid(); sessionStorage.setItem('ttm_sid_v1', s); let n = +localStorage.getItem('ttm_visits_v1') || 0; localStorage.setItem('ttm_visits_v1', String(n + 1)); } return s; }catch(err){ return rid(); } })();
const VISITS = (() => { try{ return +localStorage.getItem('ttm_visits_v1') || 1; }catch(err){ return 1; } })();
const DEV = (() => { const w = Math.min(screen.width || 1024, window.innerWidth || 1024); return w < 700 ? 'mobile' : w < 1100 ? 'tablet' : 'desktop'; })();
function track(ev, tg, p){
  if(!on() || trkOff()) return;
  if(ev === 'lock' || ev === 'lock_click') p = Object.assign({plan: PROF ? (PROF.plan || 'free') : (USER ? '?' : 'anon')}, p || {});
  TRK.q.push({vid: VID, sid: SID, uid: USER ? USER.id : null, pg: TERM, ev, tg: tg == null ? null : String(tg).slice(0, 110), dv: DEV, p: p || {}});
  if(TRK.q.length > 300) TRK.q.shift();
}
window.ttmTrack = (ev, name, p) => track(ev, TERM + '|' + name, p);
async function trkFlush(unload){
  if(!TRK.ready || !TRK.q.length || !on()) return;
  const rows = TRK.q.splice(0, 100); let tk = null;
  try{ if(unload){ const s = ls(AK, null); tk = s && s.exp - 30000 > Date.now() ? s.access : null; } else tk = await token(); }catch(err){}
  rows.forEach(r => { if(!tk) r.uid = null; });
  try{ const r = await fetch(CFG.url.replace(/\/$/, '') + '/rest/v1/ttm_events', {method: 'POST', keepalive: true, headers: {apikey: CFG.key, 'Content-Type': 'application/json', Prefer: 'return=minimal', ...(tk ? {Authorization: 'Bearer ' + tk} : {})}, body: JSON.stringify(rows)}); if(!r.ok && r.status >= 500 && TRK.q.length < 100) TRK.q.unshift(...rows); }catch(err){ if(TRK.q.length < 100) TRK.q.unshift(...rows); }
}
const secNow = () => { const o = new URLSearchParams(location.search).get('only'); const h = (location.hash || '').slice(1); return h.indexOf('access_token') >= 0 ? TRK.sec : (TERM === 'home' ? 'home' : (o || h || 'menu')); };
function trkDwell(){ const s = Math.round((Date.now() - TRK.secT) / 1000); if(TRK.sec && s >= 1 && s < 7200) track('dwell', TERM + '|' + TRK.sec, {s}); TRK.secT = Date.now(); }
function trkSection(){
  const id = secNow(); if(id === TRK.sec) return; trkDwell(); TRK.sec = id; track('view', TERM + '|' + id);
  setTimeout(() => { const el = document.getElementById(id); if(el && el.classList && el.classList.contains('locked')) track('lock', TERM + '|' + id); }, 500);
}
// "Who was here" (Admin only card on the front page): signed-in members leave a last-seen time per area (terminal / lens / pills), at most every 15 minutes.
async function seenPing(){
  try{
    if(!USER || !PROF || !on()) return;
    if(!SET.track || navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true) return;
    const area = TERM === 'charts' ? 'lens' : TERM === 'pills' ? 'pills' : 'terminal', k = 'ttm_seen_' + area;
    const last = +localStorage.getItem(k) || 0; if(Date.now() - last < 15 * 60000) return;
    localStorage.setItem(k, String(Date.now()));
    await api('/rest/v1/ttm_seen?on_conflict=user_id,area', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify({user_id: USER.id, area, ts: new Date().toISOString()})});
  }catch(err){}
}
let SEENT = null, SEENP = null;
async function seenCard(){
  const el = document.getElementById('seenCard'); if(!el || TERM !== 'home' || !PROF || !PROF.is_admin){ if(el) el.style.display = 'none'; return; }
  const RNG = [['1', '24 hours', 'the last 24 hours'], ['7', '7 days', 'the last 7 days'], ['30', '30 days', 'the last 30 days']];
  const page = async (path, max) => { let out = [], last = null; for(let o = 0; o < (max || 10000); o += 1000){ const r = await api(path, {headers: {Range: o + '-' + (o + 999), 'Range-Unit': 'items'}}); last = r; if(!r.ok || !Array.isArray(r.json)) return {ok: false, status: r.status, json: out}; out = out.concat(r.json); if(r.json.length < 1000) break; } return {ok: true, status: 200, json: out}; };
  const paint = async () => {
    try{
      let rg = '1'; try{ rg = localStorage.getItem('ttm_seen_rng') || '1'; }catch(err){} if(!RNG.some(x => x[0] === rg)) rg = '1';
      const days = +rg, since = new Date(Date.now() - days * 864e5).toISOString(), rl = RNG.find(x => x[0] === rg)[2];
      const r = await page('/rest/v1/ttm_seen?select=user_id,area,ts&ts=gte.' + encodeURIComponent(since) + '&order=ts.desc', 5000);
      if(!r.ok){ el.style.display = ''; el.innerHTML = '<h3>Active members</h3><div class="seen-note">' + (r.status === 404 || r.status === 400 ? 'Not set up yet. Run <b>seen.sql</b> in Supabase (SQL Editor), then refresh.' : 'Could not load (' + r.status + ').') + '</div>'; return; }
      // Extra sources: the usage log (signed-in and anonymous "start" events for every page it records) and past LENS users (members with LENS settings saved, by last save)
      let rows = r.json.slice(); const AN = {terminal: new Set(), lens: new Set(), pills: new Set()}, AREA = {home: 'terminal', crypto: 'terminal', tradfi: 'terminal', charts: 'lens', pills: 'pills'};
      try{ const ev = await page('/rest/v1/ttm_events?select=uid,vid,pg,ts&ev=eq.start&ts=gte.' + encodeURIComponent(since) + '&order=ts.desc', 20000);
        if(ev.ok){ const known = new Set(ev.json.filter(x => x.uid).map(x => x.vid)), seenU = {}; rows.forEach(x => { seenU[x.area + '|' + x.user_id] = 1; });
          ev.json.forEach(x => { const ar = AREA[x.pg]; if(!ar) return; if(x.uid){ const k = ar + '|' + x.uid; if(!seenU[k]){ seenU[k] = 1; rows.push({user_id: x.uid, area: ar, ts: x.ts}); } } else if(!known.has(x.vid)) AN[ar].add(x.vid); }); } }catch(err){}
      try{ const lu = await api('/rest/v1/rpc/ttm_lens_users', {method: 'POST', body: JSON.stringify({p_from: since})}); if(lu.ok && Array.isArray(lu.json)){ const have = {}; rows.forEach(x => { if(x.area === 'lens') have[x.user_id] = 1; }); lu.json.forEach(x => { if(!have[x.user_id]){ have[x.user_id] = 1; rows.push({user_id: x.user_id, area: 'lens', ts: x.updated_at}); } }); } }catch(err){}
      const ids = [...new Set(rows.map(x => x.user_id))]; let profs = [];
      for(let k = 0; k < ids.length; k += 80){ const q = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle,is_admin&id=in.(' + ids.slice(k, k + 80).join(',') + ')'); if(q.ok && Array.isArray(q.json)) profs = profs.concat(q.json); }
      const P = {}; profs.forEach(p => { P[p.id] = p; });
      const nm = p => p ? (p.tg_handle ? '@' + String(p.tg_handle).replace(/^@/, '') : (p.email || 'Member')) : 'Member';
      const hid = id => { const p = P[id]; return !p || p.is_admin || /^@?(ttm|stokey)/i.test(String(p.tg_handle || '').trim()); };
      const A = {terminal: [], lens: [], pills: []}, H = new Set();
      rows.forEach(x => { if(!A[x.area]) return; if(hid(x.user_id)){ H.add(x.user_id); return; } A[x.area].push({n: nm(P[x.user_id]), t: new Date(x.ts)}); });
      const ago = t => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? m + 'm ago' : m < 2880 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
      const box = (key, label) => { const L = A[key].sort((a, b) => b.t - a.t), an = AN[key].size; return '<div class="seen-b" tabindex="0" data-seen="' + key + '"><div class="seen-n">' + L.length + '</div><div class="seen-l">' + label + '</div><div class="seen-a">' + (an ? '+ ' + an + ' not signed in' : '&nbsp;') + '</div><div class="seen-tip">' + (L.length ? L.map(x => '<div><b>' + e(x.n) + '</b> <small>' + ago(x.t) + '</small></div>').join('') : '<div><small>Nobody yet</small></div>') + '</div></div>'; };
      const hn = [...H].map(id => nm(P[id])).sort();
      const shown = localStorage.getItem('ttm_seen_show') !== '0';
      el.style.display = '';
      el.innerHTML = '<h3 style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin:0' + (shown ? ' 0 12px' : '') + '">Active in ' + rl + ' <span style="display:flex;align-items:center;gap:12px"><span class="seen-rg">' + RNG.map(x => '<button type="button" data-seenrg="' + x[0] + '"' + (x[0] === rg ? ' class="on"' : '') + '>' + x[1] + '</button>').join('') + '</span><label style="display:flex;align-items:center;gap:8px;font-size:11px;letter-spacing:0;text-transform:none;color:#b7b3a8;font-weight:600">' + (shown ? 'Hide' : 'Show') + '<input type="checkbox" class="pf-sw sm" id="seenSw"' + (shown ? ' checked' : '') + '></label></span></h3><div id="seenBody"' + (shown ? '' : ' style="display:none"') + '><div class="seen-row">' + box('terminal', 'Terminal') + box('lens', 'LENS') + box('pills', 'Pills') + '</div><div class="seen-note">Members only. Hover (or tap) a number to see who. Counts are people. "Not signed in" counts browsers, so one person on two devices counts twice. Past LENS users are found from saved LENS settings, so people who only looked at charts may be missing. Left out: ' + (hn.length ? e(hn.join(', ')) : 'admins, TTM and Stokey') + '.</div></div>';
    }catch(err){}
  };
  SEENP = paint; await paint(); if(!SEENT) SEENT = setInterval(() => { if(document.visibilityState === 'visible') paint(); }, 300000);
}
document.addEventListener('click', ev => { const g = ev.target.closest && ev.target.closest('[data-seenrg]'); if(g){ try{ localStorage.setItem('ttm_seen_rng', g.dataset.seenrg); }catch(err){} if(SEENP) SEENP(); } });
document.addEventListener('change', ev => { if(ev.target && ev.target.id === 'seenSw'){ try{ localStorage.setItem('ttm_seen_show', ev.target.checked ? '1' : '0'); }catch(err){} const b = document.getElementById('seenBody'), h = ev.target.closest('h3'); if(b) b.style.display = ev.target.checked ? '' : 'none'; if(h){ h.style.marginBottom = ev.target.checked ? '12px' : '0'; ev.target.parentNode.firstChild.textContent = ev.target.checked ? 'Hide' : 'Show'; } } });
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('.seen-b'); document.querySelectorAll('.seen-b.open').forEach(x => { if(x !== b) x.classList.remove('open'); }); if(b) b.classList.toggle('open'); });
function trkStart(){
  if(TRK.started) return; TRK.started = true;
  TRK.ready = true;
  if(PROF && PROF.is_admin){ try{ localStorage.setItem('ttm_no_track', '1'); }catch(err){} TRK.q.length = 0; return; }
  if(trkOff()){ TRK.q.length = 0; return; }
  let ref = ''; try{ const u = new URL(document.referrer); if(u.host && u.host !== location.host) ref = u.host.replace(/^www\./, ''); }catch(err){}
  let tz = ''; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(err){}
  track('start', null, {n: VISITS, ref, tz, lang: (navigator.language || '').slice(0, 8), w: Math.round((window.innerWidth || 0) / 100) * 100});
  trkSection(); trkFlush();
}
// Back button: return to whichever page you opened Insights from (Admin if unknown).
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('#insBack,#insBack2'); if(!b) return; ev.preventDefault(); const t = INS.from && INS.from !== '#insights' ? INS.from : '#admin'; location.hash = t; window.scrollTo(0, 0); });
window.addEventListener('hashchange', ev => { try{ const o = new URL(ev.oldURL).hash; if(o && o !== '#insights') INS.from = o; }catch(err){} });
window.addEventListener('hashchange', () => { if(TRK.ready) trkSection(); });
document.addEventListener('click', ev => {
  if(!TRK.ready && !on()) return; const t = ev.target && ev.target.closest ? ev.target.closest('button, a, .menu-tile, .filter-chip, summary') : null; if(!t || t.closest('#authBody input')) return;
  let name = '';
  if(t.id) name = t.id;
  else if(t.classList.contains('filter-chip')) name = 'chip:' + ((t.parentElement && t.parentElement.id) || '') + ':' + (t.dataset.v || t.dataset.a || t.textContent.trim().slice(0, 20));
  else if(t.tagName === 'A'){ const h = t.getAttribute('href') || ''; try{ const u = new URL(h, location.href); name = u.host && u.host !== location.host ? 'ext:' + u.host.replace(/^www\./, '') : (h.charAt(0) === '#' ? h : 'link:' + u.pathname.replace(/^.*ttm-markets-terminal\//, '') + u.hash); }catch(err){ name = h.slice(0, 40); } }
  else name = (t.dataset.j || t.dataset.m || t.dataset.d || t.dataset.a || t.textContent.trim().slice(0, 30));
  if(!name) return; const now = Date.now(); if(name === TRK.lastClick && now - TRK.lastAt < 400) return; TRK.lastClick = name; TRK.lastAt = now;
  track('click', TERM + '|' + name);
}, true);
document.addEventListener('change', ev => { const t = ev.target; if(!t || t.tagName !== 'SELECT' || !(t.id || t.name) || t.closest('#admin, #authBody')) return; track('choice', TERM + '|' + (t.id || t.name) + '=' + String(t.value).slice(0, 30)); }, true);
window.addEventListener('error', ev => { if(TRK.errs++ < 5) track('error', String(ev.message || 'error').slice(0, 100), {pg: TERM}); });
const trkEnd = () => { if(!TRK.ready || TRK.ended) return; TRK.ended = true; trkDwell(); track('end', null, {dur: Math.round((Date.now() - TRK.t0) / 1000)}); trkFlush(true); };
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden'){ trkDwell(); trkFlush(true); } else { TRK.secT = Date.now(); } });
window.addEventListener('pagehide', trkEnd);
window.TTM_CHATPOLL = true;   // chat only: while a chat is open and the tab is showing, it checks for new messages (room every 5s, private every 10s). Set to false to stop it.
window.TTM_NOPOLL = true;   // Supabase went over its free quota (Dec 2026): background polling is OFF. Set to false to bring live updates back.
setInterval(() => { if(!window.TTM_NOPOLL && !document.hidden) trkFlush(); }, 8000);
document.addEventListener('click', ev => { const t = ev.target; if(t && t.id === 'ttmTrkToggle'){ ev.preventDefault(); try{ if(localStorage.getItem('ttm_no_track') === '1') localStorage.removeItem('ttm_no_track'); else localStorage.setItem('ttm_no_track', '1'); }catch(err){} trkNote(); } });
function trkNote(){ const n = document.getElementById('ttmTrkNote'); if(!n) return; const off = trkOff(); n.innerHTML = 'We count which pages and buttons are used, never what you type, to improve the terminal. Tracking is currently <b>' + (off ? 'off' : 'on') + '</b> for this device. <a href="#" id="ttmTrkToggle" style="color:var(--gold2)">' + (off ? 'Turn on' : 'Turn off') + '</a>'; }

let BOOTED = false;
async function boot(){ try{ await boot1(); } finally { BOOTED = true; } }
async function boot1(){
  try{ const r = await fetch(BASE + 'ttm_config.json?t=' + Date.now(), {cache: 'no-store'}); if(r.ok){ const c = await r.json(); CFG = {url: c.supabase_url || '', key: c.supabase_anon_key || '', tv: c.tradingview || [], plans: c.plans || {}, vapid_public: c.vapid_public || '', giphy_key: c.giphy_key || ''}; } }catch(err){}
  if(on()){
    try{ const r = await raw('/rest/v1/ttm_settings?select=key,value'); if(r.ok && Array.isArray(r.json)) r.json.forEach(x => { if(x.key === 'charging') SET.charging = x.value === true || x.value === 'true'; if(x.key === 'team_rooms' && Array.isArray(x.value)) SET.teamRooms = x.value; if(x.key === 'wall') SET.wall = x.value === true || x.value === 'true'; if(x.key === 'track') SET.track = !(x.value === false || x.value === 'false'); if(x.key === 'access' && x.value && typeof x.value === 'object'){ const hasPro = x.value._pro === true; Object.keys(x.value).forEach(k => { if(k === '_new'){ SET.newSince = x.value[k] || {}; return; } if(k === '_pro') return; const a = (x.value[k] || []).map(normPlan); if(!hasPro) a.push('pro'); SET.access[k] = a.filter((v, i) => a.indexOf(v) === i); }); } }); }catch(err){}
    // new sections not yet saved in the Admin access list start at their built-in default (not open to everyone)
    ['c:building', 'c:cyclesbs', 'c:highrisk'].forEach(k => { if(!SET.access[k] && DEF[k]) SET.access[k] = DEF[k].slice(); });
    const t = await token();
    if(t){ const u = await raw('/auth/v1/user', {}, t); if(u.ok && u.json && u.json.id){ USER = {id: u.json.id, email: u.json.email}; let p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email,plan_until,beta,team,tg_handle,badges,rooms_view`); if(!p.ok) p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email,plan_until,beta,team,tg_handle,badges`); if(!p.ok) p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email,plan_until,beta,tg_handle,badges`); if(!p.ok) p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email,plan_until,beta,tg_handle`); if(!p.ok) p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email,plan_until,beta`); if(!p.ok) p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email,plan_until`); if(!p.ok) p = await api(`/rest/v1/ttm_profiles?id=eq.${USER.id}&select=plan,is_admin,email`); PROF = (p.ok && p.json && p.json[0]) || {plan: 'free', is_admin: false}; PROF.plan = normPlan(PROF.plan); if(PROF.plan_until && !PROF.is_admin && new Date(PROF.plan_until) < new Date()){ PROF.expiredPlan = PROF.plan; PROF.plan = 'free'; PROF.plan_until = null; api('/rest/v1/rpc/ttm_expire_me', {method: 'POST', body: '{}'}).catch(() => {}); } } }
  }
  BOOTED = true; ui(); billLoad(); if(USER){ lensLoad(); refLoad(); syncInit(); tgInit(); fbLoad(true); prefLoad(); discCheck(); } if(USER) setTimeout(wnAuto, 3500); trkStart(); trkNote(); seenPing(); seenCard();
}
// access: does the current visitor get this section or feature?
let LENSS = null, LENSLOADED = false;
const freeHide = () => !!(USER && PROF && !PROF.is_admin && !PROF.beta && !PROF.team && (PROF.plan || 'free') === 'free');
const rmRO = () => false;   // Free members can post and reply in the Free room (Admin > Chat room ticks decide who gets which room)
const lensOK = () => !!(PROF && (PROF.is_admin || (PROF.team && PROF.plan === 'pro'))) || !!(LENSS && LENSS.active);
function can(key){
  if(key === 'c:ttmcharts' && on()) return lensOK();
  if(!on() || !SET.charging) return true;
  if(PROF && PROF.is_admin) return true;
  if(SET.wall && !USER) return false;
  const a = SET.access[key]; if(!a) return true;
  if(a.indexOf('soon') >= 0) return false;   // Coming soon: only the admin (handled above) can open it
  if(key.indexOf('room:') === 0 && USER){   // chat rooms follow the plan ladder: a plan can enter its own room and every room below it
    const rk = p => p === 'pro' ? 2 : (!p || p === 'free') ? 0 : 1, lst = a.filter(x => x === 'free' || x === 'premium' || x === 'pro'), need = lst.length ? Math.min.apply(null, lst.map(rk)) : 2;
    let mine = rk(PROF && PROF.plan); if(PROF && PROF.plan_until && new Date(PROF.plan_until) < new Date()) mine = 0;
    if(mine >= need) return true;
  }
  const plan = PROF ? PROF.plan : 'free';
  if(PROF && PROF.beta && a.indexOf('beta') >= 0) return true;
  if(PROF && PROF.team && a.indexOf('team') >= 0) return true;
  return a.indexOf(plan) >= 0 || a.indexOf('free') >= 0;
}
const buyBtn = key => { if(!USER && key === 'c:ttmcharts') return '<button class="ttm-btn" id="lockSignIn" data-k="' + key + '">Sign in to get TTM LENS</button> '; if(!USER || !BILL) return ''; const p = key === 'c:ttmcharts' ? 'lens' : (needText(key).split(' or ')[0] === 'Premium' ? 'premium' : 'pro'); return `<button class="ttm-btn" id="lockBuy" data-k="${key}" data-p="${p}">${p === 'lens' ? 'Get TTM LENS' : 'Upgrade to ' + (p === 'pro' ? 'Pro' : 'Premium')}</button> `; };
const needText = key => { const a = (SET.access[key] || []).filter(x => x === 'free' || x === 'premium'); const l = a.length ? a.map(pname) : []; return (l.length ? l.join(' or ') + ' or ' : '') + 'Pro'; };
function upsell(key){
  track('lock', TERM + '|feat:' + key);
  const label = (CAT.find(c => c[0] === key) || [0, key, 0])[1].replace(/^(Crypto|TradFi) · /, '');
  if(SET.wall && !USER){ openAuth('<p>Sign in to continue. It is free and takes a minute.</p>' + signInForm()); return; }
  openAuth(USER ? `<p><b>${e(label)}</b> ${key === 'c:ttmcharts' ? 'is for members with a TTM LENS pass.' : 'is included with the <b>' + e(needText(key)) + '</b> plan.'} You are on <b>${e(pname(PROF.plan))}</b>. ${BILL ? '' : 'Paid plans are not open for self-sign-up yet. '}Send TTM a direct message to ask.</p><div class="row">${buyBtn(key)}<button class="ttm-btn ghost" id="lockDm">Direct Message TTM</button><button class="ttm-btn ghost" id="authClose">Close</button></div>`
    : `<p><b>${e(label)}</b> is included with the <b>${e(needText(key))}</b> plan. Sign in to continue.</p>` + signInForm());
}
window.ttmMyPush = async (key, title, body) => { if(!USER) return false; const r = await api('/rest/v1/ttm_my_alerts?on_conflict=user_id,ukey', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, body: JSON.stringify({user_id: USER.id, ukey: key, title, body})}); return r.ok; };
window.ttmFeedPost = async row => { if(!(PROF && PROF.is_admin)) return false; const r = await api('/rest/v1/ttm_spot_feed?on_conflict=ukey', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, body: JSON.stringify(row)}); if(r.ok){ try{ toast(Object.assign({ts: new Date().toISOString()}, row)); }catch(err){} } return r.ok; };
window.ttmFeedList = async n => { const r = await api('/rest/v1/ttm_spot_feed?select=*&order=ts.desc&limit=' + (n || 30)); return r.ok && Array.isArray(r.json) ? r.json : []; };
// Phone lock-screen alerts (web push) for Pro members
const isPro = () => !!(PROF && (PROF.is_admin || PROF.plan === 'pro'));
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64u = v => { const p = '='.repeat((4 - v.length % 4) % 4), r = atob((v + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
const abU = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function pushState(){ try{ if(!pushOK()) return 'unsupported'; if(Notification.permission === 'denied') return 'denied'; const reg = await navigator.serviceWorker.getRegistration(BASE + 'sw.js') || await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription(); return sub ? 'on' : 'off'; }catch(err){ return 'off'; } }
async function pushOn(){
  if(!pushOK()) return 'This browser cannot do phone alerts. On iPhone, add TTM to your Home Screen first, then open it from there.';
  const key = (CFG && CFG.vapid_public) || ''; if(!key) return 'Phone alerts are not set up yet.';
  const perm = await Notification.requestPermission(); if(perm !== 'granted') return 'Alerts were blocked. Allow notifications for TTM in your phone settings.';
  const reg = await navigator.serviceWorker.register(BASE + 'sw.js'); await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(key)});
  const j = sub.toJSON();
  const r = await api('/rest/v1/ttm_push_subs?on_conflict=endpoint', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify({endpoint: j.endpoint, user_id: USER.id, p256dh: j.keys.p256dh, auth: j.keys.auth})});
  try{ localStorage.setItem('ttm_push_was_on', '1'); localStorage.removeItem('ttm_push_off'); }catch(x){}
  return r.ok ? '' : 'Could not save this phone. Ask TTM to run the push setup.';
}
async function pushOff(){ try{ localStorage.setItem('ttm_push_off', '1'); localStorage.removeItem('ttm_push_was_on'); }catch(x){} try{ const reg = await navigator.serviceWorker.getRegistration(BASE + 'sw.js'); const sub = reg && await reg.pushManager.getSubscription(); if(sub){ await api('/rest/v1/ttm_push_subs?endpoint=eq.' + encodeURIComponent(sub.endpoint), {method: 'DELETE'}); await sub.unsubscribe(); } }catch(err){} }
// Keeps phone alerts on for members who already had them on. Nothing about an update turns alerts off, but a phone can drop its push registration (or TTM can clear a dead one),
// so each time a signed-in member opens the terminal this re-saves their phone, and quietly re-registers it if the phone lost it. It never asks again and never turns alerts back on for someone who pressed Turn off.
async function pushHeal(){ try{
  if(!USER || !pushOK() || Notification.permission !== 'granted') return;
  let off = '', was = ''; try{ off = localStorage.getItem('ttm_push_off') || ''; was = localStorage.getItem('ttm_push_was_on') || ''; }catch(x){} if(off) return;
  const key = (CFG && CFG.vapid_public) || ''; if(!key) return;
  let reg = await navigator.serviceWorker.getRegistration(BASE + 'sw.js') || await navigator.serviceWorker.getRegistration(); let sub = reg && await reg.pushManager.getSubscription();
  if(!sub){ if(!was) return; reg = reg || await navigator.serviceWorker.register(BASE + 'sw.js'); await navigator.serviceWorker.ready; sub = await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(key)}); }
  const j = sub.toJSON(); if(!j.endpoint || !j.keys) return;
  await api('/rest/v1/ttm_push_subs?on_conflict=endpoint', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify({endpoint: j.endpoint, user_id: USER.id, p256dh: j.keys.p256dh, auth: j.keys.auth})});
  try{ localStorage.setItem('ttm_push_was_on', '1'); }catch(x){}
}catch(err){} }
// Pro members: live pop-ups for TTM's spot moves (buys, sells, limit orders, part take-profits)
let FEEDT = null, FEEDBUSY = false; const FEEDSHOWN = new Set();
async function feedPoll(first){
  if(FEEDBUSY) return; FEEDBUSY = true; try{ await feedPoll2(first); }finally{ FEEDBUSY = false; }
}
async function feedPoll2(first){
  if(!USER || !PROF || PROF.plan !== 'pro' || PROF.is_admin || !on()) return;
  let last = Math.max(ls('ttm_feed_seen', 0), +(PREFS && PREFS.feedseen) || 0); if(!last){ lw('ttm_feed_seen', Date.now()); return; }   // first time on this device/account: start from now, never replay old moves const done = ls('ttm_feed_ids', []);
  const r = await api('/rest/v1/ttm_spot_feed?select=*&order=ts.asc&limit=20&ts=gt.' + encodeURIComponent(new Date(last).toISOString()));
  if(!r.ok || !Array.isArray(r.json) || !r.json.length){ if(first && !ls('ttm_feed_seen', 0)) lw('ttm_feed_seen', Date.now()); return; }
  r.json.forEach(ev => { if(ev.id != null && (FEEDSHOWN.has(ev.id) || done.indexOf(ev.id) >= 0)) return; FEEDSHOWN.add(ev.id); done.push(ev.id); if(Date.now() - new Date(ev.ts || 0).getTime() > 30 * 60e3) return; toast(ev); }); lw('ttm_feed_ids', done.slice(-60)); try{ const mx = Math.max.apply(null, r.json.map(z => new Date(z.ts || 0).getTime()).concat([0])); if(mx > (+PREFS.feedseen || 0)){ PREFS.feedseen = mx; syncPrefs(); } }catch(err){} lw('ttm_feed_seen', Math.max(last, new Date(r.json[r.json.length - 1].ts).getTime() + 2));
}
function toast(ev){
  let box = $('ttmToasts'); if(!box){ box = document.createElement('div'); box.id = 'ttmToasts'; document.body.appendChild(box); }
  const ic = {buy: '🟢', add: '➕', lo: '🕒', fill: '✅', tp: '🎯', sell: '🔴', part: '🟠'}[ev.kind] || '📣', d = document.createElement('div'); d.className = 'ttm-toast';
  d.innerHTML = `<button aria-label="Dismiss">×</button><div class="tt-h">${ic} ${e(ev.title)}</div>${ev.body ? `<div class="tt-b">${e(ev.body)}</div>` : ''}<div class="tt-f">TTM spot move · ${new Date(ev.ts).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}</div>`;
  d.querySelector('button').onclick = () => d.remove(); box.appendChild(d); setTimeout(() => { if(d.parentNode) d.remove(); }, 90000);
  track('feat', 'feed_toast');
}
setInterval(() => { if(!window.TTM_NOPOLL) feedPoll(false); }, 45000); setTimeout(() => feedPoll(true), 4000);

// @name suggestions: typing @ and a few letters in any box marked data-at="1" lists matching members; the pick fills in "@name ".
// Admin sees every member with a handle; everyone else sees the names that have posted in the chat rooms.
(function(){
  let LIST = null, LT = 0, pop = null, cur = null, items = [], sel = 0;
  const names = async () => {
    if(LIST && Date.now() - LT < 600000) return LIST;
    let out = [];
    try{
      if(PROF && PROF.is_admin){ const r = await api('/rest/v1/ttm_profiles?select=tg_handle&tg_handle=not.is.null&order=tg_handle.asc&limit=2000'); if(r.ok && Array.isArray(r.json)) out = r.json.map(x => String(x.tg_handle || '').replace(/^@/, '')); }
      if(out.length < 5){ const r = await api('/rest/v1/ttm_room_msgs?select=name&order=id.desc&limit=400'); if(r.ok && Array.isArray(r.json)) out = out.concat(r.json.map(x => String(x.name || '').replace(/^@/, ''))); }
    }catch(e){}
    const seen = new Set(); LIST = out.filter(n => /^[A-Za-z0-9_]{2,32}$/.test(n) && !seen.has(n.toLowerCase()) && seen.add(n.toLowerCase())).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase())); LT = Date.now(); return LIST;
  };
  const close = () => { if(pop){ pop.remove(); pop = null; } items = []; };
  const pick = n => { if(!cur) return; const v = cur.value, c = cur.selectionStart == null ? v.length : cur.selectionStart, m = /(^|\s)@([A-Za-z0-9_]{0,32})$/.exec(v.slice(0, c)); if(!m) return close();
    const start = c - m[2].length - 1, ins = '@' + n + ' '; cur.value = v.slice(0, start) + ins + v.slice(c); const pos = start + ins.length; try{ cur.setSelectionRange(pos, pos); }catch(e){} cur.focus(); close(); cur.dispatchEvent(new Event('input', {bubbles: true})); };
  const show = async el => {
    cur = el; const v = el.value, c = el.selectionStart == null ? v.length : el.selectionStart, m = /(^|\s)@([A-Za-z0-9_]{0,32})$/.exec(v.slice(0, c)); if(!m) return close();
    const q = m[2].toLowerCase(), all = await names(); if(cur !== el) return;
    items = all.filter(n => n.toLowerCase().startsWith(q)).concat(all.filter(n => !n.toLowerCase().startsWith(q) && n.toLowerCase().includes(q))).slice(0, 6); sel = 0;
    if(!items.length) return close();
    if(!pop){ pop = document.createElement('div'); pop.style.cssText = 'position:fixed;z-index:99999;background:#14171d;border:1px solid #2a3040;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.5);padding:4px;min-width:160px;max-width:260px;font:14px system-ui,sans-serif;color:#eee'; document.body.appendChild(pop);
      pop.addEventListener('mousedown', e => { const b = e.target.closest('[data-pn]'); if(b){ e.preventDefault(); pick(b.dataset.pn); } });
      pop.addEventListener('touchstart', e => { const b = e.target.closest('[data-pn]'); if(b){ e.preventDefault(); pick(b.dataset.pn); } }, {passive: false}); }
    pop.innerHTML = items.map((n, i) => '<div data-pn="' + n + '" style="padding:8px 10px;border-radius:7px;cursor:pointer;' + (i === sel ? 'background:rgba(232,176,56,.22)' : '') + '">@' + n + '</div>').join('');
    const r = el.getBoundingClientRect(), h = pop.offsetHeight; pop.style.left = Math.max(6, Math.min(r.left, innerWidth - 270)) + 'px'; pop.style.top = (r.top - h - 6 > 6 ? r.top - h - 6 : r.bottom + 6) + 'px';
  };
  document.addEventListener('input', e => { const t = e.target; if(t && t.matches && t.matches('[data-at]')) show(t); });
  document.addEventListener('keydown', e => { if(!pop || !items.length || !cur || e.target !== cur) return;
    if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length; Array.from(pop.children).forEach((d, i) => { d.style.background = i === sel ? 'rgba(232,176,56,.22)' : ''; }); }
    else if(e.key === 'Enter' || e.key === 'Tab'){ e.preventDefault(); e.stopPropagation(); pick(items[sel]); }
    else if(e.key === 'Escape') close(); }, true);
  document.addEventListener('click', e => { if(pop && !e.target.closest('[data-pn]') && e.target !== cur) close(); });
  document.addEventListener('focusout', () => setTimeout(() => { if(document.activeElement !== cur) close(); }, 200));
})();
window.ttmHasName = () => !!(PROF && PROF.tg_handle && String(PROF.tg_handle).replace(/^@/, '').trim()); window.ttmRefCode = () => (REF && REF.code && !REF.paused ? String(REF.code) : ''); window.ttmApi = api; window.ttmCfg = () => CFG; window.ttmWho = () => ({user: !!USER, id: USER ? USER.id : null, handle: USER ? (PROF && PROF.tg_handle ? '@' + String(PROF.tg_handle).replace(/^@/, '') : 'Member') : '', ready: !USER || !!PROF, admin: !!(PROF && PROF.is_admin), mod: !!(PROF && Array.isArray(PROF.badges) && PROF.badges.indexOf('mod') >= 0), team: !!(PROF && PROF.team), lens: lensOK(), lensReady: LENSLOADED || !USER, tester: isTester(), token: token});
window.ttmPushState = pushState; window.ttmPushOn = pushOn; window.ttmLocalCur = localCur; window.ttmCharging = () => !!(on() && SET.charging); window.ttmCan = can; window.ttmUpsell = upsell; window.ttmIsAdmin = () => !!(PROF && PROF.is_admin);
window.ttmMyTier = () => myTier(); window.ttmBuy = p => payOpen(p); window.ttmSignIn = () => openAuth(); window.ttmBillOn = () => !!BILL;
window.ttmHoldings = async () => { const r = await raw('/rest/v1/ttm_settings?key=eq.holdings&select=value'); if(!r.ok || !Array.isArray(r.json)) return undefined; return r.json[0] ? r.json[0].value : null; };   // undefined = could not load, null = nothing published
window.ttmReady = () => BOOTED ? 2 : on() ? 1 : 0;   // 0 = still starting, 1 = settings loaded, 2 = sign-in checked too
window.ttmPublishHoldings = async part => { if(!(PROF && PROF.is_admin)) return false; let g = null; try{ g = await api('/rest/v1/ttm_settings?key=eq.holdings&select=value'); }catch(err){} if(!g || !g.ok || !Array.isArray(g.json)) return false;   /* could not read the current record: skip this save, or it would wipe the other portfolios */ const cur = (g.json[0] && g.json[0].value) || {}, v = Object.assign({}, cur, part, {t: Date.now()}); const r = await api('/rest/v1/ttm_settings', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'}, body: JSON.stringify([{key: 'holdings', value: v}])}); return r.ok; };

// ---------- sign-in modal
function refStored(){ try{ const c = localStorage.getItem('ttm_ref') || '', at = +localStorage.getItem('ttm_ref_at') || 0; if(c && at && Date.now() - at > 30 * 864e5){ localStorage.removeItem('ttm_ref'); localStorage.removeItem('ttm_ref_at'); return ''; } return c; }catch(err){ return ''; } }
document.addEventListener('click', ev => { const a = ev.target && ev.target.closest && ev.target.closest('#authRefClear'); if(!a) return; ev.preventDefault(); try{ localStorage.removeItem('ttm_ref'); localStorage.removeItem('ttm_ref_at'); }catch(err){} const i = $('authRef'); if(i) i.value = ''; const n = $('authRefNote'); if(n) n.textContent = ''; });
function signInForm(){ return on() ? `<label for="authEmail"><small>Email</small></label><input id="authEmail" type="email" autocomplete="email" placeholder="you@example.com"><label for="authTg" style="display:block;margin-top:10px"><small><b>Your name in TTM</b> (required to create an account). Use your X name, or whatever you want to be known as. Letters, numbers and _ only. Your email stays private.</small></label><input id="authTg" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@yourname"><label for="authRef" style="display:block;margin-top:10px"><small>Referral code (optional)</small></label><input id="authRef" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="e.g. K7M2QXB" value="${e(refStored())}"><small id="authRefNote" style="display:block;color:var(--mute);margin-top:3px">${refStored() ? 'Filled in from an invite link opened on this device. <a href="#" id="authRefClear" style="color:var(--gold2)">Clear it</a>' : ''}</small><label for="authPw" style="display:block;margin-top:10px"><small>Password (8 or more characters)</small></label><input id="authPw" type="password" autocomplete="current-password" placeholder="Password"><div class="row"><button class="ttm-btn" id="authPwIn">Sign in</button><button class="ttm-btn ghost" id="authPwUp">Create account</button><button class="ttm-btn ghost" id="authClose">Cancel</button></div><div class="row"><button class="ttm-btn ghost" id="authSend">Email me a sign-in link instead</button><button class="ttm-btn ghost" id="authForgot">Forgot password</button></div><p id="authNote" style="margin:12px 0 0"><small>Creating an account is free. Tip: on a phone Home Screen app, use your password.</small></p>` : '<p>Accounts are coming soon. The terminal stays free and open in the meantime.</p><div class="row"><button class="ttm-btn ghost" id="authClose">Close</button></div>'; }
function codePanel(em, type, intro){ return `<h3>Check your email</h3><p>${intro} <b>${e(em)}</b>. <b>Type the code from the email here.</b> You do not need to open the link, so this works inside the TTM app. (If the email has no code, press and hold the link, tap <b>Copy Link</b> and paste it here.)</p><input id="authCode" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" inputmode="numeric" placeholder="Code from the email"><div class="row"><button class="ttm-btn" id="authVerify" data-em="${e(em)}" data-type="${e(type)}">Confirm and sign in</button><button class="ttm-btn ghost" id="authResend" data-em="${e(em)}" data-type="${e(type)}">Send a new code</button><button class="ttm-btn ghost" id="authClose">Close</button></div><p id="authNote" style="margin:12px 0 0"><small>Nothing arrived? Check spam, or press Send a new code.</small></p>`; }
function openAuth(html){ track('auth_open', TERM); $('authBody').innerHTML = '<h3>TTM account</h3>' + (html || signInForm()); modal.classList.add('open'); }
const closeAuth = () => modal.classList.remove('open');
function lockClick(btn, t){ try{ const k = t && t.dataset && t.dataset.k; track('lock_click', TERM + '|' + (k ? 'feat:' + k : (TRK.sec || 'menu')), {btn, need: (t && t.dataset && t.dataset.p) || undefined}); }catch(x){} }
document.addEventListener('click', async ev => {
  const t = ev.target; if(!t || !t.id && !t.closest) return;
  if(t.id === 'acctBtn'){ if(!USER) openAuth(); else if(TERM === 'home'){ const a = $('account'); if(a) a.scrollIntoView({behavior: 'smooth'}); } else location.href = BASE + 'index.html#account'; }
  else if(t.id === 'lockBuy'){ lockClick('upgrade', t); closeAuth(); payOpen(t.dataset.p || 'premium'); }
  else if(t.id === 'lockDm'){ lockClick('dm', t); closeAuth(); const cb = $('ttmChatBtn'); if(cb) cb.click(); }
  else if(t.id === 'authClose' || t === modal) closeAuth();
  else if(t.id === 'memSignIn' || t.id === 'lockSignIn' || t.id === 'wallSignIn'){ if(t.id !== 'memSignIn') lockClick('signin', t); openAuth(); }
  else if(t.id === 'ttmChatBtn' || t.closest && t.closest('#ttmChatBtn')){ chatToggle(!CH.open); }
  else if(t.id === 'chX'){ chatToggle(false); }
  else if(t.id === 'chBack'){ if(CH.pick && !CH.sel){ CH.pick = false; CH.q = ''; } CH.sel = null; chatPaint(); }
  else if(t.id === 'chNew'){ CH.pick = true; CH.q = ''; chatPaint(); if(!CH.members){ const r = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle&order=email.asc&limit=1000'); CH.members = r.ok && Array.isArray(r.json) ? r.json : []; chatPaint(); } }
  else if(t.dataset && t.dataset.chnew){ const m = (CH.members || []).find(z => z.id === t.dataset.chnew); CH.who[t.dataset.chnew] = m ? (m.tg_handle ? '@' + String(m.tg_handle).replace(/^@/, '') : m.email) : 'Member'; CH.pick = false; CH.sel = t.dataset.chnew; chatPaint(); const i = $('chIn'); if(i) i.focus(); }
  else if(t.dataset && t.dataset.chc){ CH.sel = t.dataset.chc; chatPaint(); chatSeen(); }
  else if(t.id === 'chSend'){ chatSend(); }
  else if(t.id === 'chImg'){ const f = $('chFile'); if(f) f.click(); }
  else if(t.id === 'chPrevX'){ CH.pend = null; chPrev(); }
  else if(t.dataset && t.dataset.chdel){ if(!armTap(t)) return; if(await delRow('/rest/v1/ttm_chat?id=eq.' + t.dataset.chdel)) chatLoad(); else alert('Could not delete this message. Run the community update SQL in Supabase, then try again.'); }
  else if(t.id === 'lvAdd'){ lvAdd(); }
  else if(t.id === 'lvCancel'){ lvReset(); const m = $('lvNoteMsg'); if(m) m.textContent = ''; }
  else if(t.id === 'lvDaily' || t.id === 'lvNone'){ document.querySelectorAll('.lvDow').forEach(c => { c.checked = t.id === 'lvDaily'; }); }
  else if(t.dataset && t.dataset.lved){ lvEdit(t.dataset.lved); }
  else if(t.dataset && t.dataset.lvdel){ if(!confirm('Delete this live session?')) return; await api('/rest/v1/ttm_live?id=eq.' + t.dataset.lvdel, {method: 'DELETE'}); lvLoad(); LIVE.rows = LIVE.rows.filter(x => String(x.id) !== t.dataset.lvdel); liveBanner(); }
  else if(t.dataset && t.dataset.rmtab){ rmPick(t.dataset.rmtab); }
  else if(t.id === 'rmSend'){ rmSend(); }
  else if(t.id === 'rmImgBtn'){ const f = $('rmFile'); if(f) f.click(); }
  else if(t.id === 'rmClrImg'){ RM.pend = null; rmPrev(); }
  else if(t.id === 'rmMicBtn'){ rmMic(); }
  else if(t.id === 'rmRecStop'){ rmRecStop(); }
  else if(t.id === 'rmClrVoice'){ rmRecDrop(); }
  else if(t.id === 'rmToAll'){ document.querySelectorAll('.rmToBox').forEach(c => { c.checked = true; }); }
  else if(t.dataset && t.dataset.rmedit){ const box = t.closest('.rm-m'), m = (RM.rows || []).find(x => String(x.id) === t.dataset.rmedit); if(!box || !m || RM.editing) return; RM.editing = m.id; const bd = box.querySelector('.rm-bd'); if(bd) bd.style.display = 'none';
    const ed = document.createElement('div'); ed.className = 'rm-ed'; ed.innerHTML = `<textarea id="rmEdIn" rows="3" maxlength="1000"></textarea><div style="display:flex;gap:8px;margin-top:6px"><button class="rr-btn sm" id="rmEdSave" data-id="${m.id}">Save</button><button class="rr-btn ghost sm" id="rmEdCancel">Cancel</button></div>`; box.insertBefore(ed, bd.nextSibling); const ta = ed.querySelector('textarea'); ta.value = m.body || ''; ta.focus(); rmEdRooms(m, ed); }
  else if(t.id === 'rmEdCancel'){ RM.editing = null; rmLoad(true); }
  else if(t.id === 'rmEdSave'){ const ta = $('rmEdIn'), n = $('rmNote'); if(!ta) return; t.disabled = true; const r = await api('/rest/v1/ttm_room_msgs?id=eq.' + t.dataset.id, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({body: ta.value.trim()})});
    if(r.ok){ const X = RM.edX || {}, add = [...document.querySelectorAll('.rmEdAdd:checked')].map(c => c.value), txt = ta.value.trim(); RM.edX = null;
      let note = ''; if(X.same && X.same.length && document.getElementById('rmEdSync') && document.getElementById('rmEdSync').checked){ let ok = 0; for(const o of X.same){ const q = await api('/rest/v1/ttm_room_msgs?id=eq.' + o.id, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({body: txt})}); if(q.ok) ok++; } note += 'Edited in ' + ok + ' other room' + (ok === 1 ? '' : 's') + '. '; }
      if(add.length){ if(n) n.textContent = 'Posting to ' + add.map(rmRoomName).join(', ') + '…'; const res = await rmPostMulti(add, () => X.img ? {body: txt, img: X.img} : {body: txt}, m2 => { if(n) n.textContent = m2; }); note += rmPostSummary(res); }
      RM.editing = null; if(n) n.textContent = note; rmLoad(true); } else { t.disabled = false; const mm = JSON.stringify(r.json || ''); if(n) n.textContent = /empty/i.test(mm) ? 'A message cannot be empty. Cancel, or delete the message instead.' : /muted|policy|permission/i.test(mm) ? 'You cannot edit this message (muted, or not your message).' : 'Could not save the edit. The chat edit database step may not be set up yet.'; } }
  else if(t.dataset && t.dataset.rmseen){ const box = $('rmSn' + t.dataset.rmseen); if(!box) return; if(box.dataset.open){ box.dataset.open = ''; box.innerHTML = ''; return; } box.dataset.open = '1'; box.innerHTML = '<small style="color:var(--mute)">Loading…</small>';
    const r = await api('/rest/v1/rpc/ttm_seen_by', {method: 'POST', body: JSON.stringify({msg_id: +t.dataset.rmseen})}); const rows = r.ok && Array.isArray(r.json) ? r.json : [];
    box.innerHTML = rows.length ? `<small style="color:var(--mute)">Read by ${rows.length}:</small> ` + rows.map(x => `<span class="rm-sw">${e(x.name)}</span>`).join('') : '<small style="color:var(--mute)">Nobody has read this yet.</small>'; }
  else if(t.dataset && t.dataset.rmreply){ RM.reply = {id: t.dataset.rmreply, name: t.dataset.n || 'Member', snip: t.dataset.s || ''}; rmReplyBar(); const i = $('rmIn'); if(i){ const tag = '@' + String(RM.reply.name).replace(/\s+/g, '') + ' '; if(!i.value.includes(tag)) i.value = tag + i.value; i.focus(); } }
  else if(t.closest && t.closest('.rm-q')){ const q = t.closest('.rm-q'), L = $('rmList'); let box = q.dataset.rmq ? document.querySelector('.rm-m[data-mid="' + q.dataset.rmq + '"]') : null;
    if(!box && L){ const sn = (q.dataset.rmqs || '').slice(0, 40); box = [...L.querySelectorAll('.rm-m')].find(b => b !== q.closest('.rm-m') && sn && (b.textContent || '').replace(/\s+/g, ' ').indexOf(sn) >= 0) || null; }
    if(box){ box.scrollIntoView({behavior: 'smooth', block: 'center'}); box.style.transition = 'background .4s'; box.style.background = 'rgba(232,176,56,.28)'; setTimeout(() => { box.style.background = ''; }, 1600); }
    else { const n = $('rmNote'); if(n){ n.textContent = 'That message is further back than the messages loaded.'; setTimeout(() => { if(n.textContent.indexOf('further back') === 0) n.textContent = ''; }, 3000); } } }
  else if(t.id === 'rmReplyX'){ RM.reply = null; rmReplyBar(); }
  else if(t.dataset && t.dataset.rmdel){ if(!armTap(t)) return; if(await delRow('/rest/v1/ttm_room_msgs?id=eq.' + t.dataset.rmdel)) rmLoad(true); else { const n = $('rmNote'); if(n) n.textContent = 'Could not delete this message. Run the community update SQL in Supabase, then try again.'; } }
  else if(t.dataset && t.dataset.rmmute){ if(!armTap(t, 'tap again to mute')) return; await rmMute(t.dataset.rmmute, 'all'); const n = $('rmNote'); if(n) n.textContent = 'Member muted in every room. Unmute them in Admin.'; }
  else if(t.id === 'rmMuteBtn'){ await rmMuteForm(); }
  else if(t.dataset && t.dataset.rmunmute){ await api('/rest/v1/ttm_room_mutes?user_id=eq.' + t.dataset.rmunmute + '&room=eq.' + (t.dataset.rmroom || 'all'), {method: 'DELETE'}); rmMutesLoad(); }
  else if(t.id === 'rmGifBtn'){ const b = $('rmGifBox'); if(!b) return; const open = b.style.display === 'none'; b.style.display = open ? 'block' : 'none'; if(open) gifPanel(); }
  else if(t.dataset && t.dataset.ttmgif){ const i = $('rmIn'); if(i){ const had = !!(i.value || '').trim(); i.value = (i.value ? i.value + ' ' : '') + t.dataset.ttmgif; $('rmGifBox').style.display = 'none'; if(had) i.focus(); else rmSend(); } }
  else if(t.dataset && t.dataset.gtab){ GL.tab = t.dataset.gtab; gifPanel(); }
  else if(t.dataset && t.dataset.gfup){ gfUpload(); }
  else if(t.dataset && t.dataset.gfdel){ if(!confirm('Delete this GIF from the library? Messages that already used it will stop showing it.')) return; const g = (GL.list || []).find(x => String(x.id) === t.dataset.gfdel); await api('/rest/v1/ttm_gifs?id=eq.' + encodeURIComponent(t.dataset.gfdel), {method: 'DELETE'}); if(g && g.url){ try{ await fetch(CFG.url + '/storage/v1/object/ttm-gifs/' + g.url.split('/ttm-gifs/')[1], {method: 'DELETE', headers: {apikey: CFG.key, Authorization: 'Bearer ' + await token()}}); }catch(x){} } gfLoad(); }
  else if(t.dataset && t.dataset.gif){ const i = $('rmIn'); if(i){ i.value = (i.value ? i.value + ' ' : '') + 'https://media.giphy.com/media/' + t.dataset.gif + '/giphy.gif'; i.focus(); $('rmGifBox').style.display = 'none'; } }
  else if(t.id === 'rmPollBtn'){ pollForm(); }
  else if(t.id === 'rmPoAdd'){ const c = $('rmPopts'); if(c && c.children.length < 10){ const i = document.createElement('input'); i.placeholder = 'Option ' + (c.children.length + 1); i.maxLength = 100; i.autocomplete = 'off'; i.style.cssText = 'width:100%;box-sizing:border-box;margin-bottom:6px'; c.appendChild(i); } }
  else if(t.id === 'rmPoGo'){ await pollCreate(); }
  else if(t.dataset && t.dataset.schc){ await api('/rest/v1/ttm_room_sched?id=eq.' + t.dataset.schc, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({status: 'cancelled'})}); schedLoad(); }
  else if(t.dataset && t.dataset.schn){ await api('/rest/v1/ttm_room_sched?id=eq.' + t.dataset.schn, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({send_at: new Date().toISOString()})}); const nn = $('rmNote'); if(nn) nn.textContent = 'It goes out within a minute.'; setTimeout(schedLoad, 1000); }
  else if(t.dataset && t.dataset.pwho){ await pollWho(t.dataset.pwho); RM.sig = ''; rmLoad(true); }
  else if(t.dataset && t.dataset.vote){ const t2 = t.closest('[data-vote]') || t, [mid, op] = t2.dataset.vote.split('|'), mine = (RM.votes[mid] || []).some(v => v.user_id === USER.id && v.opt === +op);
    if(mine) await api('/rest/v1/ttm_room_votes?msg_id=eq.' + mid + '&user_id=eq.' + USER.id + '&opt=eq.' + op, {method: 'DELETE'});
    else { const r = await api('/rest/v1/ttm_room_votes', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, body: JSON.stringify({msg_id: +mid, opt: +op})}); if(!r.ok){ const n = $('rmNote'); if(n) n.textContent = 'You cannot vote here (muted, or the polls step is missing).'; } }
    RM.sig = ''; rmLoad(true); }
  else if(t.dataset && t.dataset.rxopen){ RM.rxpick = +t.dataset.rxopen; RM.sig = ''; rmLoad(true); }
  else if(t.dataset && t.dataset.rx){ const [mid, em] = t.dataset.rx.split('|'), mine = (RM.rx[mid] || []).some(x => x.user_id === USER.id && x.emoji === em); RM.rxpick = null;
    if(mine) await api('/rest/v1/ttm_room_reacts?msg_id=eq.' + mid + '&user_id=eq.' + USER.id + '&emoji=eq.' + encodeURIComponent(em), {method: 'DELETE'});
    else { const r = await api('/rest/v1/ttm_room_reacts', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, body: JSON.stringify({msg_id: +mid, emoji: em})}); if(!r.ok){ const n = $('rmNote'); if(n) n.textContent = 'You cannot react here (muted, or the reactions step is missing).'; } }
    RM.sig = ''; rmLoad(true); }
  else if(t.id === 'rmEmoBtn'){ const b = $('rmEmoBox'); if(b) b.style.display = b.style.display === 'none' ? 'flex' : 'none'; }
  else if(t.dataset && t.dataset.emo){ const i = $('rmIn'); if(i && !i.disabled){ i.value += t.dataset.emo; i.focus(); } }
  else if(t.dataset && t.dataset.rmf){ PREFS.rfilter = t.dataset.rmf === 'follow' ? 'follow' : 'all'; RM.sig = ''; rmFiltPaint(); prefSave(); rmLoad(true); }
  else if(t.dataset && t.dataset.rmat){ const i = $('rmIn'); if(i && !i.disabled){ i.value = (i.value + (i.value && !/\s$/.test(i.value) ? ' ' : '') + '@' + t.dataset.rmat.replace(/^@/, '') + ' '); i.focus(); } }
  else if(t.dataset && t.dataset.rmfollow){ const id = t.dataset.rmfollow, f = PREFS.follow || [], i = f.findIndex(x => x.id === id); if(i >= 0) f.splice(i, 1); else f.push({id, n: t.dataset.n || 'Member'}); PREFS.follow = f.slice(0, 50); await prefSave(); RM.sig = ''; rmLoad(true); }
  else if(t.id === 'prefTestPush'){ const nt = $('prefNote'); if(nt) nt.textContent = 'Sending…'; const ok = await window.ttmMyPush('test:' + Date.now(), '🔔 TTM test alert', 'If you can see this, phone alerts are working on this device.'); if(nt) nt.textContent = ok ? 'Sent. It should arrive within a minute on every phone or browser with alerts on. If nothing arrives, check your phone Settings > Notifications > TTM.' : 'Could not send. Check you are signed in and try again.'; }
  else if(t.dataset && t.dataset.unfollow){ PREFS.follow = (PREFS.follow || []).filter(x => x.id !== t.dataset.unfollow); await prefSave(); ui(); }
  else if(t.id === 'authPwIn' || t.id === 'authPwUp'){ const em = ($('authEmail').value || '').trim(), pw = ($('authPw').value || ''), up = t.id === 'authPwUp';
    if(!/^\S+@\S+\.\S+$/.test(em)){ $('authNote').textContent = 'Enter a valid email address.'; return; }
    if(pw.length < 8){ $('authNote').textContent = 'Password needs 8 or more characters.'; return; }
    if(up && !tgClean(($('authTg') || {}).value)){ $('authNote').textContent = 'Please add your name in TTM above (your X name, or whatever you want to be known as), then press Create account again.'; const i0 = $('authTg'); if(i0){ i0.focus(); i0.style.borderColor = '#e0554d'; } return; }
    if(up && tgTTM(($('authTg') || {}).value)){ $('authNote').textContent = 'Names with TTM in them are kept for the TTM team. Please choose a different X name above, then press Create account again.'; const i = $('authTg'); if(i){ i.focus(); i.style.borderColor = '#e0554d'; } return; }
    t.disabled = true; $('authNote').textContent = 'Working…'; { const h2 = tgPick(($('authTg') || {}).value); if(h2) lw('ttm_tg_pending', h2); refKeep(); }
    const r = up ? await raw('/auth/v1/signup', {method: 'POST', body: JSON.stringify({email: em, password: pw})}) : await raw('/auth/v1/token?grant_type=password', {method: 'POST', body: JSON.stringify({email: em, password: pw})}); t.disabled = false;
    if(r.ok && r.json && r.json.access_token){ lw(AK, {access: r.json.access_token, refresh: r.json.refresh_token, exp: Date.now() + (r.json.expires_in || 3600) * 1000}); track('auth_ok', TERM); closeAuth(); await boot(); }
    else if(r.ok && up && r.json && Array.isArray(r.json.identities) && !r.json.identities.length) $('authNote').textContent = 'That email already has an account. Tap Sign in.';
    else if(r.ok && up){ track('auth_sent', TERM); $('authBody').innerHTML = codePanel(em, 'signup', 'Almost there. We emailed a confirmation code to'); }
    else if(!up && r.json && /not confirmed/i.test(String(r.json.msg || r.json.error_description || r.json.message || ''))){ const rs = await raw('/auth/v1/resend', {method: 'POST', body: JSON.stringify({type: 'signup', email: em})}); $('authBody').innerHTML = codePanel(em, 'signup', rs.ok ? 'Your email is not confirmed yet. We sent a code to' : 'Your email is not confirmed yet. Press Send a new code for'); }
    else { const m = r.json && (r.json.msg || r.json.error_description || r.json.message) || ''; $('authNote').textContent = up ? (/registered|exists/i.test(m) ? 'That email already has an account. Tap Sign in.' : 'Could not create the account. ' + m) : /not confirmed/i.test(m) ? 'Please confirm your email first. Press Send me a code below.' : 'Wrong email or password. If you have never set a password, tap Create account with the same email, or email yourself a link.'; } }
  else if(t.id === 'authForgot'){ const em = ($('authEmail').value || '').trim(); if(!/^\S+@\S+\.\S+$/.test(em)){ $('authNote').textContent = 'Enter your email above first.'; return; }
    const r = await raw('/auth/v1/recover?redirect_to=' + encodeURIComponent(location.origin + location.pathname), {method: 'POST', body: JSON.stringify({email: em})}); $('authNote').textContent = r.ok ? 'We emailed a link. Open it in Safari, then set a new password in your Account card.' : 'Could not send the email.'; }
  else if(t.id === 'memPwSave'){ const pw = ($('memPwIn') || {}).value || '', n = $('memPwNote'); if(pw.length < 8){ n.textContent = '8 or more characters.'; return; } n.textContent = 'Saving…'; const r = await api('/auth/v1/user', {method: 'PUT', body: JSON.stringify({password: pw})}); const em = r.json && (r.json.msg || r.json.message || r.json.error_description) || ''; n.textContent = r.ok ? 'Password saved.' : (/same|different/i.test(em) ? 'That is the same as your current password. Pick a different one.' : /weak|easy|guess|pwned|character|short|least/i.test(em) ? 'Too easy to guess. Use 10+ characters with letters, numbers and a symbol.' : /reauth|recent|nonce/i.test(em) ? 'For security, sign out, sign back in with the emailed link, then set the password straight away.' : 'Could not save' + (em ? ': ' + em : '.')); if(r.ok) $('memPwIn').value = ''; }
  else if(t.id === 'authSend'){ const em = ($('authEmail').value || '').trim(); if(!/^\S+@\S+\.\S+$/.test(em)){ $('authNote').textContent = 'Enter a valid email address.'; return; }
    if(tgTTM(($('authTg') || {}).value)){ $('authNote').textContent = 'Names with TTM in them are kept for the TTM team. Please choose a different X name above, then try again.'; const i = $('authTg'); if(i){ i.focus(); i.style.borderColor = '#e0554d'; } return; }
    t.disabled = true; $('authNote').textContent = 'Sending…'; { const h = tgPick(($('authTg') || {}).value); if(h) lw('ttm_tg_pending', h); refKeep(); }
    const r = await raw('/auth/v1/otp?redirect_to=' + encodeURIComponent(location.origin + location.pathname), {method: 'POST', body: JSON.stringify({email: em, create_user: true})}); t.disabled = false;
    if(r.ok) track('auth_sent', TERM);
    if(r.ok) $('authBody').innerHTML = `<h3>Check your email</h3><p>We sent a sign-in email to <b>${e(em)}</b>. In the TTM app, do not tap the link. Press and hold it, tap <b>Copy Link</b>, then paste it here (or type the code if the email has one):</p><input id="authCode" autocomplete="one-time-code" autocapitalize="off" spellcheck="false" placeholder="Paste link or code"><div class="row"><button class="ttm-btn" id="authVerify" data-em="${e(em)}">Sign in</button><button class="ttm-btn ghost" id="authClose">Close</button></div><p id="authNote" style="margin:12px 0 0"><small>Nothing arrived? Check spam, or try again in a minute.</small></p>`;
    else $('authNote').textContent = 'Could not send the email' + (r.json && (r.json.msg || r.json.error_description) ? ': ' + (r.json.msg || r.json.error_description) : '.'); }
  else if(t.id === 'authResend'){ const n = $('authNote'); t.disabled = true; if(n) n.textContent = 'Sending\u2026'; const ty = t.dataset.type || 'signup'; const r = ty === 'signup' ? await raw('/auth/v1/resend', {method: 'POST', body: JSON.stringify({type: 'signup', email: t.dataset.em})}) : await raw('/auth/v1/otp', {method: 'POST', body: JSON.stringify({email: t.dataset.em})}); t.disabled = false; if(n) n.textContent = r.ok ? 'A new code is on its way. Use the newest email.' : 'Could not send it just now. Wait a minute and try again.'; }
  else if(t.id === 'authVerify'){ const code = ($('authCode').value || '').trim(), em = t.dataset.em; if(!code) return;
    let vb = {type: t.dataset.type || 'email', email: em, token: code.replace(/\s+/g, '')};
    if(/^https?:/i.test(code)){ try{ const u = new URL(code), h = new URLSearchParams(u.hash.replace(/^#/, '')); if(h.get('access_token')){ lw(AK, {access: h.get('access_token'), refresh: h.get('refresh_token'), exp: Date.now() + (+h.get('expires_in') || 3600) * 1000}); track('auth_ok', TERM); closeAuth(); await boot(); return; } const tk = u.searchParams.get('token') || u.searchParams.get('token_hash'); if(!tk){ $('authNote').textContent = 'That link is not a sign-in link. Copy the link from the email.'; return; } vb = {type: u.searchParams.get('type') || 'magiclink', token_hash: tk}; }catch(err){ $('authNote').textContent = 'That link did not paste correctly. Try again.'; return; } }
    const r = await raw('/auth/v1/verify', {method: 'POST', body: JSON.stringify(vb)});
    if(r.ok && r.json && r.json.access_token){ lw(AK, {access: r.json.access_token, refresh: r.json.refresh_token, exp: Date.now() + (r.json.expires_in || 3600) * 1000}); track('auth_ok', TERM); closeAuth(); await boot(); }
    else $('authNote').textContent = 'That did not work. The link or code may have expired. Request a new email and try again.'; }
  else if(t.id === 'memDelete'){
    const ok = prompt('This permanently deletes your account and the trades saved to the cloud. Trades stored in this browser stay on this device. Type DELETE to confirm.'); if(ok !== 'DELETE') return;
    const r = await api('/rest/v1/rpc/ttm_delete_me', {method: 'POST', body: '{}'});
    if(r.ok){ try{ localStorage.removeItem(AK); localStorage.removeItem(SYNCK); }catch(err){} USER = PROF = null; SYNC = {state: 'off', at: 0}; ui(); const m = $('memAcct'); if(m) m.innerHTML = '<h3>Account</h3><p style="margin:0">Your account has been deleted.</p>'; }
    else alert('Could not delete the account: ' + ((r.json && (r.json.message || r.json.hint)) || 'delete-account.sql has not been run in Supabase yet.'));
  }
  else if(t.dataset && t.dataset.delu){
    if(!confirm('Delete ' + t.dataset.em + '? This removes their account and cloud-saved data and cannot be undone.')) return;
    const r = await api('/rest/v1/rpc/ttm_admin_delete_user', {method: 'POST', body: JSON.stringify({p_id: t.dataset.delu})});
    if(r.ok) adminUi(); else alert('Could not delete: ' + ((r.json && (r.json.message || r.json.hint)) || 'delete-account.sql has not been run in Supabase yet.'));
  }
  else if(t.id === 'memPullDraw'){
    if(!confirm('This replaces the chart drawings on THIS device with the copy saved in your account (only where the cloud copy has drawings). A backup of what is here now is kept on this device. Continue?')) return;
    t.disabled = true; t.textContent = 'Restoring…'; let n = 0, ok = false;
    try{ const cur = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=data`), lens = (cur.ok && cur.json && cur.json[0] && cur.json[0].data && cur.json[0].data.lens) || {}, tm = JSON.parse(localStorage.getItem(LT) || '{}'); ok = !!cur.ok;
      Object.keys(lens).forEach(k => { if(!/^ttm_charts_draw_/.test(k) || /_p\d$/.test(k)) return; const r = lens[k]; let cv; try{ cv = JSON.parse(r.v); }catch(err){ return; } if(!Array.isArray(cv) || !cv.length || localStorage.getItem(k) === r.v) return; const old = localStorage.getItem(k); if(old && old !== '[]') localStorage.setItem('ttm_bak_' + k, old); localStorage.setItem(k, r.v); tm[k] = r.t || 0; n++; });
      localStorage.setItem(LT, JSON.stringify(tm)); if(n && window.ttmLensRefresh) window.ttmLensRefresh();
    }catch(err){ ok = false; }
    t.disabled = false; t.textContent = !ok ? 'Could not reach the cloud' : n ? 'Restored ' + n + ' drawing set' + (n === 1 ? '' : 's') + ' ✓' : 'Already the same as the cloud';
  }
  else if(t.id === 'memSyncNow'){ t.disabled = true; t.textContent = 'Syncing…'; try{ BFD = 0; await drawBackfill(); await pushNow(); await pullLens(); }catch(err){} t.disabled = false; t.textContent = SYNC.state === 'ok' ? 'Synced ✓' : 'Sync now'; if(window.ttmLensRefresh) try{ window.ttmLensRefresh(); }catch(err){} }
  else if(t.id === 'memSignOut'){ try{ await api('/auth/v1/logout', {method: 'POST'}); }catch(err){} try{ localStorage.removeItem(AK); localStorage.removeItem(SYNCK); }catch(err){} USER = PROF = null; SYNC = {state: 'off', at: 0}; ui(); }
});

// ---------- cloud sync of tracker data (your private keys are never included)
const LT = 'ttm_charts__t';
function lensLocal(){ const o = {}; try{ const t = JSON.parse(localStorage.getItem(LT) || '{}'); Object.keys(t).forEach(k => { const v = localStorage.getItem(k); if(v != null) o[k] = {v, t: t[k]}; }); }catch(err){} return o; }
const localDoc = () => ({saved: ls(DATAKEYS[0], []), bals: ls(DATAKEYS[1], {}), lens: lensLocal()});
const emptyDoc = d => !(d.saved && d.saved.length) && !(d.bals && Object.keys(d.bals).length) && !(d.lens && Object.keys(d.lens).length);
function mergeDocs(a, b){ const rank = x => x.status === 'closed' ? 2 : x.status === 'open' ? 1 : 0, m = {};
  (b.saved || []).concat(a.saved || []).forEach(x => { if(!x) return; const k = x.id || (x.name + '|' + x.t), o = m[k]; if(!o || rank(x) > rank(o)) m[k] = x; });
  return {saved: Object.keys(m).map(k => m[k]).sort((p, q) => (q.t || 0) - (p.t || 0)), bals: Object.assign({}, a.bals || {}, b.bals || {}), lens: mergeLens(a.lens, b.lens)}; }
function mergeLens(a, b){ const m = Object.assign({}, a || {}); Object.keys(b || {}).forEach(k => { if(!m[k] || (b[k].t || 0) > (m[k].t || 0)) m[k] = b[k]; }); return m; }
function applyDoc(d){ try{ localStorage.setItem(DATAKEYS[0], JSON.stringify(d.saved || [])); localStorage.setItem(DATAKEYS[1], JSON.stringify(d.bals || {})); }catch(err){}
  let ch = false; try{ const t = JSON.parse(localStorage.getItem(LT) || '{}'); Object.keys(d.lens || {}).forEach(k => { const r = d.lens[k]; if(k.indexOf('ttm_charts_') === 0 && r && typeof r.v === 'string' && (r.t || 0) > (t[k] || 0)){ localStorage.setItem(k, r.v); t[k] = r.t; ch = true; } }); if(ch) localStorage.setItem(LT, JSON.stringify(t)); }catch(err){}
  if(window.ttmRR) window.ttmRR.refresh(); if(ch && window.ttmLensRefresh) window.ttmLensRefresh(); }
let dirtyT = null, pushing = false;
async function pushNow(){
  if(!USER || !can('sync') || pushing) return; pushing = true; SYNC.state = 'saving'; ui();
  try{ const meta = ls(SYNCK, {}), cur = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=data,updated_at`); let doc = localDoc();
    if(cur.ok && cur.json && cur.json[0] && Date.parse(cur.json[0].updated_at) > (meta.ts || 0) + 1500){ doc = mergeDocs(doc, cur.json[0].data || {}); applyDoc(doc); }
    const now = new Date().toISOString(), r = await api('/rest/v1/ttm_user_data', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'}, body: JSON.stringify({user_id: USER.id, data: doc, updated_at: now})});
    if(r.ok){ lw(SYNCK, {uid: USER.id, ts: Date.parse(now)}); SYNC = {state: 'ok', at: Date.now()}; } else SYNC.state = 'error';
  }catch(err){ SYNC.state = 'error'; } pushing = false; ui();
}
async function pullLens(){ if(!USER || !can('sync') || pushing) return; try{ const meta = ls(SYNCK, {}), cur = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=data,updated_at`), row = cur.ok && cur.json && cur.json[0]; if(row && Date.parse(row.updated_at) > (meta.ts || 0) + 1500){ applyDoc(mergeDocs(localDoc(), row.data || {})); lw(SYNCK, {uid: USER.id, ts: Date.parse(row.updated_at)}); } }catch(err){} }
window.ttmSync = {pull: pullLens, dirty(){ if(!USER || !can('sync')) return; clearTimeout(dirtyT); dirtyT = setTimeout(() => { dirtyT = null; pushNow(); }, 1500); }};
// Drawings made before cloud sync existed (or on a device that never pushed them) have no sync stamp, so they never left that device and a newer empty copy could even replace them.
// Once per page load: stamp any such non-empty drawing set that the cloud does not hold yet, so it uploads and shows on your other devices.
// Sync check (LENS > Hide menu): what this device sees for one chart key, next to what the cloud holds, so a mismatch can be read off a screenshot
window.ttmSyncCheck = async key => {
  const o = {site: location.origin, installedApp: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches), signedIn: !!USER, account: USER ? (USER.email || String(USER.id).slice(0, 8)) : null, syncAllowed: !!(USER && can('sync')), syncState: SYNC.state + (SYNC.at ? ' (last ' + new Date(SYNC.at).toLocaleTimeString() + ')' : ''), key};
  try{ const v = localStorage.getItem(key), tm = JSON.parse(localStorage.getItem(LT) || '{}'); o.thisDevice = {size: v ? v.length : 0, stamp: tm[key] ? new Date(tm[key]).toISOString() : 'none'}; }catch(err){ o.thisDevice = 'unreadable'; }
  if(USER){ try{ const r = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=data,updated_at`), row = r.ok && r.json && r.json[0]; if(row){ const c = row.data && row.data.lens && row.data.lens[key]; o.cloud = {size: c && c.v ? c.v.length : 0, stamp: c && c.t ? new Date(c.t).toISOString() : 'none', cloudUpdated: row.updated_at}; } else o.cloud = r.ok ? 'no cloud row yet' : 'could not read (' + r.status + ')'; }catch(err){ o.cloud = 'error: ' + err; } }
  return o; };
let BFD = 0;
async function drawBackfill(){
  if(BFD || !USER) return; BFD = 1;
  try{ const t = JSON.parse(localStorage.getItem(LT) || '{}'), miss = [];
    for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(!/^ttm_charts_draw_/.test(k) || /_p\d$/.test(k) || t[k]) continue; let v; try{ v = JSON.parse(localStorage.getItem(k)); }catch(err){ continue; } if(Array.isArray(v) && v.length) miss.push(k); }
    if(!miss.length) return;
    const cur = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=data`), lens = (cur.ok && cur.json && cur.json[0] && cur.json[0].data && cur.json[0].data.lens) || {}; let n = 0;
    miss.forEach(k => { let has = false; try{ const cv = lens[k] && JSON.parse(lens[k].v); has = Array.isArray(cv) && cv.length > 0; }catch(err){} if(!has){ t[k] = Date.now(); n++; } });
    if(n){ localStorage.setItem(LT, JSON.stringify(t)); window.ttmSync.dirty(); }
  }catch(err){}
}
async function syncInit(){
  if(!can('sync')){ SYNC.state = 'locked'; ui(); return; }
  try{ await drawBackfill(); }catch(err){}
  try{ const meta = ls(SYNCK, {});
    /* cheap check first: the whole data blob is only downloaded when the cloud copy is newer (it was downloaded every 90 seconds before, which was most of the data transfer) */
    if(meta.uid === USER.id){ const chk = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=updated_at`), r0 = chk.ok && chk.json && chk.json[0]; if(r0 && !(Date.parse(r0.updated_at) > (meta.ts || 0) + 1500)){ SYNC = {state: 'ok', at: Date.now()}; ui(); return; } }
    const cur = await api(`/rest/v1/ttm_user_data?user_id=eq.${USER.id}&select=data,updated_at`), local = localDoc(), row = cur.ok && cur.json && cur.json[0];
    if(!row){ if(!emptyDoc(local)) await pushNow(); else SYNC = {state: 'ok', at: Date.now()}; }
    else if(meta.uid !== USER.id){ if(emptyDoc(local)) applyDoc(row.data || {}); else applyDoc(mergeDocs(local, row.data || {})); await pushNow(); }
    else if(Date.parse(row.updated_at) > (meta.ts || 0) + 1500){ applyDoc(row.data || {}); lw(SYNCK, {uid: USER.id, ts: Date.parse(row.updated_at)}); SYNC = {state: 'ok', at: Date.now()}; }
    else SYNC = {state: 'ok', at: Date.now()};
  }catch(err){ SYNC.state = 'error'; } ui();
}
setInterval(() => { if(!window.TTM_NOPOLL && USER && !document.hidden && can('sync') && !dirtyT) syncInit(); }, 90000);


// ---------- level badges: shows on every section link which plan unlocks it (from the admin access ticks)
const LVLCSS = document.createElement('style');
LVLCSS.textContent = '.lvl{display:inline-block;font-size:9px;font-weight:800;letter-spacing:.06em;border-radius:4px;padding:1px 6px;margin-left:6px;vertical-align:middle;line-height:1.5;white-space:nowrap;text-transform:uppercase}nav .lvl,a .lvl{font-size:8px;padding:1px 4px}'
  + '.lvl-free{background:linear-gradient(135deg,#d9a066,#a8693a);color:#1a0f06}.lvl-premium{background:linear-gradient(135deg,#f1f3f6,#aab1bd);color:#10131a}.lvl-pro{background:#e8b038;color:#1a1300}.lvl-lens{background:#111;color:#e8b038;box-shadow:0 0 0 1px #e8b038 inset}'
  + '.lvl-team{background:#fff;color:#000;box-shadow:0 0 0 1px #000 inset}.lvl-beta{background:#1fb8a6;color:#021a17}.lvl-soon{background:transparent;color:var(--gold2,#e8b038);box-shadow:0 0 0 1px var(--gold,#e8b038) inset}.lvl-off{background:#444;color:#ddd}.lvl-new{background:#e0554d;color:#fff}'
  + '.lvl-head{grid-column:1/-1;margin:14px 0 2px;font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--mute,#9a968c);display:flex;align-items:center;gap:10px}.lvl-head::after{content:"";flex:1;height:1px;background:var(--line,#2a2a2e)}.lvl-head:first-child{margin-top:0}.lvl-head em{font-style:normal;color:var(--gold2,#e8b038);font-size:10px;letter-spacing:.06em}';
document.head.appendChild(LVLCSS);
function lvlOf(key){
  const a = SET.access[key] || DEF[key]; if(!a) return ['FREE', 'free'];
  if(key === 'c:ttmcharts') return ['LENS PASS', 'lens'];   // sold separately: always shown to everyone
  if(a.indexOf('soon') >= 0) return ['COMING SOON', 'soon'];
  const l = a.filter(x => x !== 'beta' && x !== 'new');
  if(l.indexOf('free') >= 0) return ['FREE', 'free'];
  if(l.indexOf('premium') >= 0) return ['PREMIUM', 'premium'];
  if(l.indexOf('pro') >= 0) return ['PRO', 'pro'];
  if(l.indexOf('team') >= 0) return ['TEAM · DEV', 'team'];
  if(a.indexOf('beta') >= 0) return ['BETA', 'beta'];
  return ['COMING SOON', 'soon'];
}
const isNewKey = key => { const a = SET.access[key] || [], d = (SET.newSince || {})[key]; return a.indexOf('new') >= 0 && !!d && (Date.now() - new Date(d + 'T00:00:00').getTime()) <= 30 * 864e5; };
const LVLRANK = {free: 0, premium: 1, pro: 2, lens: 2.5, team: 3, beta: 4, soon: 5, off: 5}, LVLHEAD = {free: 'Free plan', premium: 'Premium plan', pro: 'Pro plan', lens: 'TTM LENS pass', team: 'Team · in development', beta: 'Beta testing', soon: 'Coming soon'}, LVLSUB = {premium: 'everything in Free, plus', pro: 'everything above, plus'};
function lvlBadges(){
  if(TERM !== 'crypto' && TERM !== 'tradfi') return; const pre = TERM === 'crypto' ? 'c:' : 't:', show = on() && SET.charging;
  document.querySelectorAll('.lvl, .lvl-head').forEach(x => x.remove());
  let grid = (Array.from(document.querySelectorAll('#menuHome h2')).find(h => /choose a section/i.test(h.textContent)) || {}).nextElementSibling; if(grid && grid.id === 'msBox') grid = grid.nextElementSibling;   /* skip the section search box */
  if(grid && TERM === 'crypto'){ const gs = Array.from(document.querySelectorAll('#menuHome .menu-grid')); if(gs.length > 1 && !grid.dataset.merged){ let o = 0; gs.filter(g => g !== grid).concat([grid]).forEach(g => Array.from(g.querySelectorAll(':scope > .menu-tile')).forEach(x => { if(x.dataset.ord == null || g !== grid) x.dataset.ord = o; o++; if(g !== grid) grid.appendChild(x); })); grid.dataset.merged = 1; gs.forEach(g => { if(g === grid) return; const h = g.previousElementSibling; if(h && h.tagName === 'H2' && !h.classList.contains('mkt-h2')) h.style.display = 'none'; g.style.display = 'none'; }); } }
  if(grid){ const t = Array.from(grid.querySelectorAll(':scope > .menu-tile')); t.forEach((x, i) => { if(x.dataset.ord == null) x.dataset.ord = i; }); t.sort((x, y) => x.dataset.ord - y.dataset.ord).forEach(x => grid.appendChild(x)); }
  if(!show) return;
  const mk = (t, c) => { const s = document.createElement('small'); s.className = 'lvl lvl-' + c; s.textContent = t; return s; };
  document.querySelectorAll('body > section[id]').forEach(sec => { const key = pre + sec.id, k2 = lvlOf(key), both = (SET.access[key] || []).indexOf('beta') >= 0 && k2[1] !== 'beta' && k2[1] !== 'soon', nw = isNewKey(key);
    document.querySelectorAll(`.menu-tile[href="#${sec.id}"], a[href="#${sec.id}"]:not(#ttmCommBtn):not(.ttm-no-lvl)`).forEach(link => {
      link.querySelectorAll('small').forEach(s => { if(/^(PRO|TEAM|ADMIN|BETA|NEW|FREE|PREMIUM)$/.test((s.textContent || '').trim())) s.remove(); });
      const host = link.querySelector('b') || link;
      host.appendChild(mk(k2[0], k2[1])); if(both) host.appendChild(mk('BETA', 'beta')); if(nw) host.appendChild(mk('NEW', 'new')); }); });
  if(grid){ const t = Array.from(grid.querySelectorAll(':scope > .menu-tile')), lv = x => { if(x.hasAttribute('data-engine')) return lvlOf('h:engine')[1]; const m = (x.getAttribute('href') || '').match(/^#(.+)$/); return m ? lvlOf(pre + m[1])[1] : 'free'; };
    t.sort((x, y) => (LVLRANK[lv(x)] - LVLRANK[lv(y)]) || (x.dataset.ord - y.dataset.ord)); let cur = null; const mine = PROF && PROF.plan || 'free';
    t.forEach(x => { const l = lv(x), g = l === 'off' ? 'soon' : l; if(g !== cur){ cur = g; const h = document.createElement('div'); h.className = 'lvl-head'; h.dataset.g = g; h.innerHTML = e(LVLHEAD[g]) + (LVLSUB[g] ? ` <span style="font-weight:600;text-transform:none;letter-spacing:0">· ${e(LVLSUB[g])}</span>` : '') + (USER && g === mine ? ' <em>YOUR PLAN</em>' : ''); grid.appendChild(h); } grid.appendChild(x); });
    grid.querySelectorAll('.lvl-head').forEach(h => { let n = h.nextElementSibling, vis = false; while(n && !n.classList.contains('lvl-head')){ if(getComputedStyle(n).display !== 'none') vis = true; n = n.nextElementSibling; } h.style.display = vis ? '' : 'none'; }); }
}
window.ttmLvl = lvlBadges;
// ---------- locking sections, links and tool parts
// what TTM LENS looks like, shown to anyone who has not got it yet
function lensShowcase(){
  const u = f => new URL('img/' + f, BASE).href, f = ['Live candles for every coin on Bybit, Binance and Bitget (spot and perp), plus US stocks', 'Drawing tools: trend line, ray, Fib, box, path and measure', 'TTM indicators: SMA stack, PVSRA candles and volume, Fomo Finder, Trade with Confluence, Monday and weekend highs and lows', 'Chart alerts on indicators and drawings', 'Bar replay: pick a candle, press play and watch the chart unfold', 'Paper trading and competitions', 'Works on your phone'], im = (file, alt) => `<a href="${u(file)}" target="_blank" rel="noopener"><img src="${u(file)}" alt="${alt}" style="width:100%;height:auto !important;border-radius:10px;border:1px solid #2a2a2e;display:block" loading="lazy"></a>`;
  return `<div class="lens-show" style="margin-top:18px;text-align:left"><div style="display:grid;grid-template-columns:1fr;gap:12px">${im('lens-preview-btc.png', 'TTM LENS on BTC/USDT daily with the TTM indicators')}${im('lens-preview-stock.png', 'TTM LENS on Microsoft (MSFT) daily with the TTM indicators')}</div><p style="font-size:11px;color:var(--mute,#9a978f);margin:6px 0 10px">Real TTM LENS screenshots: Bitcoin (Bybit perp) and Microsoft. Tap to enlarge.</p><ul style="margin:0;padding-left:18px;font-size:13.5px;line-height:1.7">${f.map(x => '<li>' + x + '</li>').join('')}</ul></div>`;
}
window.ttmLensShowcase = lensShowcase;
function applyGates(){
  if(TERM !== 'crypto' && TERM !== 'tradfi') return; const pre = TERM === 'crypto' ? 'c:' : 't:';
  document.querySelectorAll('body > section[id]').forEach(sec => { const key = pre + sec.id; if(!(key in SET.access) && !(key in DEF)) return;
    const lock = !can(key), wrap = sec.querySelector(':scope > .wrap'); if(!wrap) return;
    sec.classList.toggle('locked', lock); let lp = wrap.querySelector(':scope > .lock-panel');
    if(lock){ const title = (sec.querySelector('h2') || {}).textContent || 'This section';
      if(!lp){ lp = document.createElement('div'); lp.className = 'lock-panel'; wrap.insertBefore(lp, wrap.firstChild); }
      lp.innerHTML = SET.wall && !USER ? `<h3>Sign in to continue</h3><p>Create a free TTM account, or sign in, to open the terminal.</p><button class="ttm-btn" id="lockSignIn">Sign in / create free account</button>`
        : `<h3>🔒 ${e(title)}</h3><p>${key === 'c:ttmcharts' ? 'TTM LENS is for members with a TTM LENS pass, or members TTM has given access to.' : 'This section is included with the <b>' + e(needText(key)) + '</b> plan.'}${USER ? ` You are on <b>${e(pname(PROF.plan))}</b>.${BILL ? '' : ' Paid plans are not open for self-sign-up yet.'}` : ' Sign in to see what your plan includes.'}</p>${USER ? buyBtn(key) + '<button class="ttm-btn ghost" id="lockDm">Direct Message TTM</button>' : '<button class="ttm-btn" id="lockSignIn">Sign in / create free account</button>'}`; }
    else if(lp) lp.remove();
    betaMark(sec, key, wrap, !lock && betaKey(key));
    const isSoon = (SET.access[key] || []).indexOf('soon') >= 0, offAll = lock && !isSoon && (SET.access[key] || []).filter(x => x !== 'beta' && x !== 'new' && !(key === 'c:highrisk' && x === 'team')).length === 0; document.querySelectorAll(`a[href="#${sec.id}"]`).forEach(a => { if(lock) a.setAttribute('data-lk', '1'); else a.removeAttribute('data-lk'); if(offAll) a.setAttribute('data-hid', '1'); else a.removeAttribute('data-hid'); { const pl = a.querySelector(':scope > .up-btn'); if(lock && !offAll && !isSoon && a.classList.contains('menu-tile')){ if(!pl){ const sp = document.createElement('span'); sp.className = 'up-btn'; sp.innerHTML = 'Upgrade to unlock <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'; a.appendChild(sp); } } else if(pl) pl.remove(); } });
    if(offAll || (lock && isSoon)){ const l2 = wrap.querySelector(':scope > .lock-panel'); if(l2) l2.innerHTML = '<h3>Coming soon</h3><p>This section is being built and is not open yet.</p>'; } });
  lvlBadges();
  try{ const lp = document.querySelector('#ttmcharts .lock-panel'); if(lp && !lp.querySelector('.lens-show')) lp.insertAdjacentHTML('beforeend', lensShowcase()); }catch(x){}
  // the crypto calculator without the tracker: hide the parts that need it
  const rr = $('riskreward'); if(rr) rr.classList.toggle('no-tracker', !can('c:tradejournal'));
}

// ---------- local currency (from the device's time zone / language); USDT is treated as 1 USD
const TZC = {'Australia': 'AUD', 'Pacific/Auckland': 'NZD', 'Europe/London': 'GBP', 'Europe/Dublin': 'EUR', 'Asia/Tokyo': 'JPY', 'Asia/Seoul': 'KRW', 'Asia/Singapore': 'SGD', 'Asia/Hong_Kong': 'HKD', 'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR', 'Asia/Dubai': 'AED', 'Asia/Manila': 'PHP', 'Asia/Bangkok': 'THB', 'Asia/Jakarta': 'IDR', 'Asia/Kuala_Lumpur': 'MYR', 'Asia/Ho_Chi_Minh': 'VND', 'Asia/Shanghai': 'CNY', 'Asia/Taipei': 'TWD', 'Asia/Istanbul': 'TRY', 'Europe/Istanbul': 'TRY', 'Europe/Zurich': 'CHF', 'Europe/Stockholm': 'SEK', 'Europe/Oslo': 'NOK', 'Europe/Copenhagen': 'DKK', 'Europe/Warsaw': 'PLN', 'Europe/Prague': 'CZK', 'Europe/Moscow': 'RUB', 'America/Toronto': 'CAD', 'America/Vancouver': 'CAD', 'America/Edmonton': 'CAD', 'America/Halifax': 'CAD', 'America/Winnipeg': 'CAD', 'America/Sao_Paulo': 'BRL', 'America/Mexico_City': 'MXN', 'America/Argentina': 'ARS', 'America/Bogota': 'COP', 'America/Santiago': 'CLP', 'Africa/Johannesburg': 'ZAR', 'Africa/Lagos': 'NGN', 'Africa/Nairobi': 'KES', 'Africa/Cairo': 'EGP', 'Asia/Jerusalem': 'ILS'};
const REG = {AU: 'AUD', NZ: 'NZD', GB: 'GBP', US: 'USD', CA: 'CAD', JP: 'JPY', KR: 'KRW', SG: 'SGD', HK: 'HKD', IN: 'INR', AE: 'AED', PH: 'PHP', TH: 'THB', ID: 'IDR', MY: 'MYR', VN: 'VND', CN: 'CNY', TW: 'TWD', TR: 'TRY', CH: 'CHF', SE: 'SEK', NO: 'NOK', DK: 'DKK', PL: 'PLN', CZ: 'CZK', RU: 'RUB', BR: 'BRL', MX: 'MXN', AR: 'ARS', CO: 'COP', CL: 'CLP', ZA: 'ZAR', NG: 'NGN', KE: 'KES', EG: 'EGP', IL: 'ILS', DE: 'EUR', FR: 'EUR', ES: 'EUR', IT: 'EUR', NL: 'EUR', IE: 'EUR', PT: 'EUR', AT: 'EUR', BE: 'EUR', FI: 'EUR', GR: 'EUR'};
function localCur(){
  let tz = ''; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; }catch(err){}
  if(TZC[tz]) return TZC[tz]; const k = Object.keys(TZC).find(x => tz.indexOf(x + '/') === 0); if(k) return TZC[k];
  if(tz.indexOf('Europe/') === 0) return 'EUR';
  let reg = ''; try{ const m = (navigator.language || '').match(/[-_]([A-Za-z]{2})$/); reg = m ? m[1].toUpperCase() : ''; }catch(err){}
  return REG[reg] || (tz.indexOf('America/') === 0 ? 'USD' : '');
}
let FX = null;
async function fxLoad(){
  const cur = localCur(); if(!cur || cur === 'USD') return;
  const c = ls('ttm_fx_v1', null); if(c && c.cur === cur && Date.now() - c.t < 12 * 36e5){ FX = c; return; }
  let rate = null;
  try{ const r = await fetch('https://open.er-api.com/v6/latest/USD'); const j = await r.json(); if(j && j.rates && j.rates[cur]) rate = j.rates[cur]; }catch(err){}
  if(!rate){ try{ const r = await fetch('https://api.frankfurter.app/latest?from=USD&to=' + cur); const j = await r.json(); if(j && j.rates && j.rates[cur]) rate = j.rates[cur]; }catch(err){} }
  if(rate){ FX = {cur, rate, t: Date.now()}; lw('ttm_fx_v1', FX); } else if(c && c.cur === cur) FX = c;
}
function fxTxt(usd){
  if(!FX || !isFinite(usd)) return '';
  try{ return ` <span style="color:var(--mute)">≈ ${new Intl.NumberFormat(navigator.language || 'en', {style: 'currency', currency: FX.cur, currencyDisplay: 'code', maximumFractionDigits: 0}).format(usd * FX.rate)}</span>`; }catch(err){ return ''; }
}
// ---------- UI
function untilTxt(){
  if(PROF && PROF.plan_until && PROF.plan !== 'free'){ const d = new Date(PROF.plan_until), left = Math.max(0, Math.ceil((d - Date.now()) / 864e5)); return ` <span style="color:var(--gold2)">until ${d.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})} (${left} ${left === 1 ? 'day' : 'days'} left)</span><br><span class="calendar-note">After that your account returns to Free. Your saved data is kept.</span>`; }
  if(PROF && PROF.expiredPlan) return ` <span class="calendar-note">Your ${e(pname(PROF.expiredPlan))} access has ended and you are back on Free. <a href="#" data-pay="${e(PROF.expiredPlan)}" style="color:var(--gold2)">Renew</a> to get it back.</span>`;
  return '';
}
function planBadge(){ return PROF ? `<span class="rr-pill be">${e(pname(PROF.plan))}${PROF.is_admin ? ' · admin' : ''}</span>` : ''; }
function planCards(){
  const inPlan = (k, p) => { const a = SET.access[k] || []; return a.indexOf(p) >= 0; }, free = CAT.filter(c => inPlan(c[0], 'free')), lab = c => c[1].replace(/ \(.*\)$/, '');
  const only = p => CAT.filter(c => inPlan(c[0], p) && !inPlan(c[0], 'free'));
  const pro = CAT.filter(c => inPlan(c[0], 'pro') && !inPlan(c[0], 'free') && !inPlan(c[0], 'premium'));
  const payBtn = p => (p !== 'free' && BILL && (SET.charging || (PROF && PROF.is_admin))) ? `<button type="button" class="rr-btn sm" data-pay="${p}" style="margin-top:8px">${PROF && PROF.plan === p ? 'Renew' : 'Subscribe'}</button>${bundleInfo(p) ? ` <button type="button" class="rr-btn sm" data-pay="${p}" data-bundle="1" style="margin-top:8px;background:var(--gold,#e8b038);color:#111">${e(bundleInfo(p).name)}: with LENS ${money(bundleInfo(p).price)}/yr${bundleInfo(p).left != null ? ' · only ' + bundleInfo(p).left + ' left' : ''}</button>` : ''}` : '';
  const rampNote = p => { const r = rampOn() && (p === 'premium' || p === 'pro') ? rampPrice(p, 'year') : null; if(!r){ return '<div style="font-size:11px;color:var(--gold2);margin-top:2px">Yearly = 10 months, 2 months free</div>'; } const rm = rampPrice(p, 'month'), dt = r.ends ? new Date(r.ends).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}) : '', save = rm ? r2(rm.now * 12 - r.now) : 0; return `<div style="font-size:11px;color:var(--gold2);margin-top:4px;line-height:1.45">${r.lens ? '<b>Includes TTM LENS.</b> ' : ''}</div>`; };
  const price = p => { if(BILL && p !== 'free'){ const one = t => { const x = priceOf(p, t); return x ? `${x.pct ? `<s style="color:var(--mute)">${money(x.list)}</s> ` : ''}<b>${money(x.final)} USDT</b> / ${t === 'year' ? 'year' : 'month'}${fxTxt(x.final)}${rampOn() && (p === 'premium' || p === 'pro') ? (t === 'month' ? ` <span style="color:var(--mute);font-size:11px">(${money(x.final * 12)} a year)</span>` : (() => { const mo = priceOf(p, 'month'), fm = mo ? freeMo(mo.final, x.final) : ''; return ` <span style="color:var(--gold2);font-size:11px">upfront${fm ? ', ' + fm : ''}</span>`; })()) : ''}${x.locked ? ' <span style="color:var(--gold2);font-size:11px">🔒 your locked price</span>' : ''}` : ''; }; return one('month') + '<br>' + one('year') + rampNote(p) + capNote() + foundNote(p); }
    const x = (CFG.plans || {})[p]; if(!(x && (x.monthly || x.annual))) return p === 'free' ? 'Free' : 'Price to be confirmed';
    const one = (v, t) => `<b>${e(v)} USDT</b> / ${t}${fxTxt(+v)}`; return [x.monthly ? one(x.monthly, 'month') : '', x.annual ? one(x.annual, 'year') : ''].filter(Boolean).join('<br>'); };
  const CHATP = {pro: ['⚡ Instant', 'All community messages, the moment they are posted, including Pro-only', '#e8b038'], premium: ['⏱ 30 min later', 'Every message except the Pro-only ones', '#8fb0ff'], free: ['⏱ 1 hour later', 'Free messages only', '#3fb97a']};
  const chatBox = p => { const c = CHATP[p]; return `<div class="plan-chat" style="border:1px solid ${c[2]}55;background:${c[2]}12;border-radius:9px;padding:8px 10px;margin:2px 0 8px;font-size:12.5px;line-height:1.45"><div style="font-size:10.5px;font-weight:800;letter-spacing:.07em;color:var(--mute)">COMMUNITY CHAT</div><b style="color:${c[2]};font-size:14px">${c[0]}</b><div style="color:var(--text,#ddd)">${c[1]}</div></div>`; };
  const card = (p, head, items) => `<div class="plan-card ${PROF && PROF.plan === p ? 'me' : ''}"><h4>${pname(p)}</h4><div class="pr">${price(p)}${PROF && PROF.plan === p ? ' · <b style="color:var(--gold2)">your plan</b>' : ''}${payBtn(p)}</div><div style="font-size:12px;color:var(--mute);margin-bottom:4px">${head}</div>${chatBox(p)}<button type="button" class="plan-tog" data-ptog="1" aria-expanded="false"><span>What you get (${items.length})</span><i>▾</i></button><ul>${items.map(c => `<li>${e(lab(c))}</li>`).join('') || '<li>—</li>'}</ul></div>`;
  return `<div class="plan-grid">${card('free', 'Includes', free)}${card('premium', 'Everything in Free, plus (Crypto and TradFi together)', only('premium'))}${card('pro', 'Everything in Premium, plus', pro)}</div>`;
}
function guideLink(){ const f = document.querySelector('footer'); if(!f || f.querySelector('#ttmGuideLink')) return; const p = document.createElement('p'); p.style.cssText = 'text-align:center;margin:10px 0 0'; p.innerHTML = `<a id="ttmShopLink" href="https://ttm-shop.fourthwall.com" target="_blank" rel="noopener" style="color:var(--gold2)">TTM Shop</a> &nbsp;·&nbsp; <a id="ttmGuideLink" href="${BASE}phone-guide.html" target="_blank" rel="noopener" style="color:var(--gold2)">Add TTM to your phone</a><span id="ttmLensGuideSep" style="display:none"> &nbsp;·&nbsp; </span><a id="ttmLensGuideLink" href="${BASE}lens-guide.html" target="_blank" rel="noopener" style="color:var(--gold2);display:none">Add TTM LENS to your phone (Team + Pro)</a>`; f.appendChild(p); try{ tviewInit(); }catch(x){} }
const X_HANDLE = 'tradethemove';
window.ttmShareX = (text, url) => { window.open('https://x.com/intent/post?text=' + encodeURIComponent(text || '') + (url ? '&url=' + encodeURIComponent(url) : ''), '_blank', 'noopener'); try{ track('share_x', (text || '').slice(0, 40)); }catch(err){} };
function xBtn(){ try{ if($('ttmXBtn')) return; const a = document.createElement('a'); a.id = 'ttmXBtn'; a.className = 'acct-btn'; a.href = 'https://x.com/' + X_HANDLE; a.target = '_blank'; a.rel = 'noopener'; a.title = 'Follow @' + X_HANDLE + ' on X'; a.style.cssText = 'margin-right:8px;text-decoration:none;display:inline-flex;align-items:center;gap:6px;font-weight:800'; a.innerHTML = '<span style="font-size:15px;line-height:1">𝕏</span><span class="xtx">Follow</span>'; a.addEventListener('click', () => { try{ track('follow_x', 'header'); }catch(err){} }); const shop = $('ttmShopBtn'), ac = $('acctBtn'); if(shop) shop.insertAdjacentElement('afterend', a); else if(ac) ac.insertAdjacentElement('beforebegin', a); }catch(err){} }
// ---------- What's new: a pop-up for members listing new releases and the plan each one needs
const WN = {items: null}, WNK = () => 'ttm_wn_seen_' + (USER ? USER.id : 'anon');
const WNT = {free: ['FREE', '#3fb97a', '#0f2a1c'], premium: ['PREMIUM', '#8fb0ff', '#16213f'], pro: ['PRO', '#e8b038', '#2b2105'], lens: ['TTM LENS', '#ff9a3c', '#2d1a08'], team: ['TEAM', '#bbb', '#222']};
function wnOk(t){ if(!(on() && SET.charging)) return true; if(t === 'free') return true; if(t === 'premium') return myTier() >= 1; if(t === 'pro') return myTier() >= 2; if(t === 'lens') return lensOK(); return !!(PROF && (PROF.is_admin || PROF.team)); }
async function wnLoad(){ if(WN.items) return WN.items; try{ const r = await fetch(BASE + 'whatsnew.json?t=' + Math.floor(Date.now() / 3e5), {cache: 'no-store'}); if(r.ok){ const j = await r.json(); WN.items = (j.items || []).filter(x => x && x.id && x.title).sort((a, b) => String(b.date).localeCompare(String(a.date))); } }catch(err){} return WN.items || []; }
function wnSeen(){ try{ const u = JSON.parse(localStorage.getItem(WNK()) || 'null'), g = JSON.parse(localStorage.getItem('ttm_wn_seen_anon') || 'null'); return (u || g) ? Array.from(new Set((u || []).concat(g || []))) : null; }catch(err){ return null; } }
function wnUnseen(items){ const s = wnSeen(), first = !s, set = new Set(s || []); return items.filter(x => !set.has(x.id) && (!first || Date.now() - new Date(x.date + 'T00:00:00').getTime() <= 45 * 864e5)); }
function wnClose(){ const m = $('ttmWn'); if(m) m.remove(); try{ const s = new Set(wnSeen() || []); (WN.items || []).forEach(x => s.add(x.id)); localStorage.setItem(WNK(), JSON.stringify(Array.from(s))); if(USER) localStorage.setItem('ttm_wn_seen_anon', JSON.stringify(Array.from(s))); }catch(err){} wnDot(); }
async function wnDot(){ const b = $('ttmNewsBtn'); if(!b) return; const n = wnUnseen(await wnLoad()).length; const d = b.querySelector('.wn-dot'); if(d) d.style.display = n ? 'inline-block' : 'none'; }
async function wnShow(all){
  const items = await wnLoad(), list = all ? items.slice(0, 12) : wnUnseen(items).slice(0, 6); if(!list.length && !all) return; if($('ttmWn')) return;
  const m = document.createElement('div'); m.id = 'ttmWn'; m.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:14px';
  const card = x => { const t = WNT[x.tier] || WNT.free, ok = wnOk(x.tier), fresh = Date.now() - new Date(x.date + 'T00:00:00').getTime() <= 14 * 864e5, href = /^https?:/i.test(x.link || '') ? x.link : BASE + (x.link || '');
    return `<div style="background:#17171a;border:1px solid #2a2a2e;border-radius:12px;padding:12px 14px;margin-top:10px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><span style="font-size:10.5px;font-weight:800;letter-spacing:.08em;color:${t[1]};background:${t[2]};border:1px solid ${t[1]}66;border-radius:999px;padding:2px 9px">${t[0]}</span>${fresh ? '<span style="font-size:12px;font-weight:900;letter-spacing:.06em;color:#000;background:#ffc93c;border-radius:999px;padding:3px 11px;line-height:1.2;text-shadow:none;-webkit-font-smoothing:antialiased">NEW</span>' : ''}<b style="font-size:15px">${e(x.title)}</b></div>${x.img ? `<img src="${e(BASE + x.img)}" alt="" style="height:30px;margin-top:8px;display:block">` : ''}<div style="margin:6px 0 8px;color:#bdbab2;font-size:13px;line-height:1.55">${e(x.blurb)}</div><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><a href="${e(href)}" style="background:#e8b038;color:#1a1300;font-weight:800;font-size:13px;padding:7px 14px;border-radius:9px;text-decoration:none">Open</a>${ok ? '<span style="font-size:12px;color:#3fb97a">✓ Included for you</span>' : `<button type="button" data-wnu="${e(x.id)}" style="background:#1c1c1f;color:#e8e6e1;border:1px solid #e8b038;border-radius:9px;padding:6px 12px;font-weight:700;font-size:12.5px;cursor:pointer">🔒 Unlock ${e(t[0] === 'TTM LENS' ? 'with a LENS pass' : t[0].charAt(0) + t[0].slice(1).toLowerCase())}</button>`}</div></div>`; };
  m.innerHTML = `<div style="background:#121214;border:1px solid #e8b038;border-radius:16px;max-width:560px;width:100%;max-height:90vh;overflow:auto;padding:18px 20px;color:#e8e6e1;font-family:inherit;text-shadow:none;filter:none;-webkit-font-smoothing:antialiased"><div style="display:flex;align-items:center;gap:10px"><h3 style="margin:0;font-size:20px">What's new in TTM</h3><button type="button" id="ttmWnX" aria-label="Close" style="margin-left:auto;background:none;border:0;color:#9a978f;font-size:26px;cursor:pointer">×</button></div><div style="color:#9a978f;font-size:12.5px;margin-top:2px">The badge shows which plan each one is on.</div>${list.map(card).join('') || '<p style="color:#9a978f">Nothing new yet.</p>'}<button type="button" id="ttmWnOk" style="margin-top:14px;width:100%;background:#1c1c1f;color:#e8e6e1;border:1px solid #2a2a2e;border-radius:10px;padding:10px;font-weight:800;cursor:pointer">Got it</button></div>`;
  document.body.appendChild(m);
  m.addEventListener('click', ev => { const t = ev.target; if(t === m || t.id === 'ttmWnX' || t.id === 'ttmWnOk'){ wnClose(); return; } const u = t.closest && t.closest('[data-wnu]'); if(u){ const x = items.find(z => z.id === u.dataset.wnu); wnClose(); if(x){ if(x.cat) upsell(x.cat); else payOpen(x.tier === 'lens' ? 'lens' : x.tier === 'pro' ? 'pro' : 'premium'); } } else if(t.closest && t.closest('a[href]')){ wnClose(); } });
  track('whatsnew_open', all ? 'all' : 'auto');
}
async function wnAuto(){ try{ if(!USER || window.top !== window || !['crypto', 'tradfi', 'home'].includes(TERM) || (modal && modal.classList.contains('open'))) return; await wnShow(false); }catch(err){} }
function newsBtn(){ try{ if($('ttmNewsBtn')) return; const b = document.createElement('button'); b.id = 'ttmNewsBtn'; b.type = 'button'; b.className = 'acct-btn'; b.title = "What's new in TTM"; b.style.cssText = 'margin-right:8px;display:inline-flex;align-items:center;gap:6px;font-weight:800;position:relative'; b.innerHTML = '<span class="xtx">New</span><i class="wn-dot" style="display:none;width:8px;height:8px;border-radius:50%;background:#e5534b;position:absolute;top:-2px;right:-2px"></i>'; b.addEventListener('click', () => wnShow(true)); const x = $('ttmXBtn'), ac = $('acctBtn'); if(x) x.insertAdjacentElement('beforebegin', b); else if(ac) ac.insertAdjacentElement('beforebegin', b); wnDot(); }catch(err){} }
window.ttmWhatsNew = () => wnShow(true);
function ui(){ try{ xBtn(); newsBtn(); wnDot(); chatUi(); liveBanner(); sessPending(); commBtn(); guideLink(); engineInit(); }catch(err){}
  const b = $('acctBtn'); if(b){ b.textContent = USER ? (PROF && PROF.tg_handle ? '@' + PROF.tg_handle : 'Account') : 'Sign in'; b.title = USER ? (PROF && PROF.tg_handle ? '@' + PROF.tg_handle + ' · ' : '') + 'Plan: ' + pname(PROF.plan) : 'Sign in or create a free account'; }
  const na = $('navAdmin'); if(na) na.style.display = PROF && PROF.is_admin ? '' : 'none';
  applyGates();
  const lw2 = $('landWall'); if(lw2){ const w = on() && SET.wall && !USER && SET.charging; lw2.style.display = w ? '' : 'none'; document.querySelectorAll('.chooser').forEach(c => { c.style.display = w ? 'none' : ''; }); }
  const m = $('memAcct');
  if(m){
    if(!on()) m.innerHTML = '<h3>Account</h3><p style="margin:0">Free accounts are <b>coming soon</b>: sign in with your email to sync your trades across your phone, iPad and computer, and to unlock your plan. The terminal and every tool stay free and open in the meantime.</p>';
    else if(!USER) m.innerHTML = '<h3>Account</h3><p style="margin:0 0 12px">Create a free account with just your email (no password).</p><div class="rr-acts" style="margin:0"><button class="rr-btn" id="memSignIn">Sign in / create free account</button></div>';
    else m.innerHTML = `<h3>Account <span style="float:right">${planBadge()}</span></h3><p style="margin:0 0 6px"><b>Signed in</b> · plan <b>${e(pname(PROF.plan))}</b>${PROF.beta ? ' · <span style="color:var(--gold2)">beta tester</span>' : ''}${untilTxt()}</p><div class="ac-prof">${'tg_handle' in PROF ? `<div class="ac-r"><small style="color:var(--mute)">X name</small><input id="memTgIn" value="${e(PROF.tg_handle || '')}" placeholder="@yourname" autocapitalize="off" spellcheck="false" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 10px;font:inherit;width:170px"><button class="rr-btn ghost sm" id="memTgSave">Save</button><span id="memTgNote" class="calendar-note"></span></div>` : ''}<div class="ac-r"><small style="color:var(--mute)">Password</small><input id="memPwIn" type="password" autocomplete="new-password" placeholder="Set or change" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 10px;font:inherit;width:170px"><button class="rr-btn ghost sm" id="memPwSave">Save</button><span id="memPwNote" class="calendar-note"></span></div>${USER ? `<div class="ac-r"><small style="color:var(--mute)">Phone alerts</small><button class="rr-btn ghost sm" id="memPush">Checking…</button><span id="memPushNote" class="calendar-note"></span></div>` : ''}</div>${USER ? prefsHtml() : ''}<div class="ac-links"><a href="https://ttm-shop.fourthwall.com" target="_blank" rel="noopener">🛍 TTM Shop: branded items</a><a href="${BASE}phone-guide.html" target="_blank" rel="noopener">📱 Add TTM to your phone: step-by-step guide</a></div><p class="calendar-note" style="margin:0 0 12px">Cloud sync: ${can('sync') ? ({ok: 'on' + (SYNC.at ? ', last synced ' + new Date(SYNC.at).toLocaleTimeString() : ''), saving: 'saving…', error: 'could not reach the cloud, will retry', off: 'starting…', locked: 'not included in your plan'})[SYNC.state] || 'on' : 'included with the ' + needText('sync') + ' plan'}. ${can('sync') ? '<button type="button" class="rr-btn ghost sm" id="memSyncNow" style="margin-left:8px">Sync now</button> <button type="button" class="rr-btn ghost sm" id="memPullDraw" style="margin-left:4px" title="Replaces this device\'s chart drawings with the copy saved in your account. A backup of the current ones is kept on this device.">Restore drawings from cloud</button>' : ''}</p><div class="ac-foot"><button class="rr-btn ghost sm" id="memSignOut">Sign out</button>${PROF.is_admin ? `<a class="rr-btn sm" style="text-decoration:none" href="${BASE}crypto/index.html#admin">Admin</a>` : ''}<span class="sp"></span><button class="rr-btn ghost sm" id="memDelete" style="border-color:#e0554d;color:#e0554d">Delete my account</button></div>`;
  }
  const pb = $('memPush'); if(pb){ pushState().then(v => { pb.textContent = v === 'on' ? 'Turn off' : v === 'off' ? 'Turn on' : 'Not available'; pb.disabled = v === 'unsupported' || v === 'denied'; const n = $('memPushNote'); if(n) n.textContent = v === 'on' ? 'On for this phone.' : v === 'unsupported' ? 'On iPhone, open TTM from your Home Screen.' : v === 'denied' ? 'Blocked in phone settings.' : 'Get live session reminders and TTM updates on your lock screen.'; }); }
  const tv = $('memTv');
  if(tv){ const ok = can('indicators'); tv.innerHTML = ok ? (CFG.tv && CFG.tv.length ? CFG.tv : [{name: 'TTM Indicator Suite', desc: 'Trend, momentum and cycle tools built for the TTM method.'}, {name: 'TTM Signals & Alerts', desc: 'Chart overlays that line up with the terminal.'}, {name: 'TTM Risk Tools', desc: 'Position-sizing helpers on the chart.'}]).map(x => `<div class="mem-card"><b>${e(x.name)}</b><p>${e(x.desc || '')}</p>${x.url ? `<a class="rr-btn sm" style="text-decoration:none;display:inline-block" href="${e(x.url)}" target="_blank" rel="noopener noreferrer">Open on TradingView ↗</a>` : '<span class="rr-pill be">Coming soon</span>'}</div>`).join('')
    : `<div class="mem-card" style="grid-column:1/-1"><b>🔒 TTM indicators on TradingView</b><p>The TTM TradingView indicators are included with the <b>${e(needText('indicators'))}</b> plan. They are coming soon.</p></div>`; }
  const pl = $('memPlans'); if(pl) pl.innerHTML = (!on() || !SET.charging ? '<p style="margin:0 0 12px">Everything in the terminal is <b>free right now</b>. These are the planned plans; they will be announced before anything changes.</p>' : '') + planCards();
  adminUi(true); insUi(); try{ refPaint(); }catch(err){}
}

// ---------- USDT payments, renewals and sales
let BILL = null, PAY = null, CAP = null, MYLOCK = null;
const capNote = () => CAP && CAP.full ? '<div style="margin-top:8px;padding:8px 10px;border:1px solid #e0554d;border-radius:8px;font-size:12px"><b>Memberships are full.</b> We cap paid membership at ' + e(CAP.cap) + '. Tap Message TTM to join the waiting list.</div>' : '';
const r2 = x => Math.round(x * 100) / 100, money = x => (+x).toFixed(2);
let BLEFT = null;
function bundleNow(p){ if(rampOn()) return null; const x = BILL && BILL.bundle; if(BLEFT && BLEFT.limit != null && BLEFT.left <= 0) return null; if(!(x && x.on && (!x.starts || new Date(x.starts) <= new Date()) && (!x.ends || new Date(x.ends) > new Date()))) return null; const v = p ? +x[p] : 1; return v > 0 ? x : null; }
function bundleInfo(p){ const x = bundleNow(p); if(!x) return null; const plan = priceOf(p, 'year'), lens = priceOf('lens', 'year'), worth = plan && lens ? r2(plan.final + lens.final) : 0; return {left: BLEFT && BLEFT.limit != null ? BLEFT.left : null, limit: BLEFT ? BLEFT.limit : null, price: r2(+x[p]), worth, save: worth > +x[p] ? r2(worth - +x[p]) : 0, name: x.name || 'Bundle special', ends: x.ends}; }
// Daily price ramp (supabase/price_ramp.sql): Premium and Pro rise a little each Sydney day from a start price to a full price, then hold.
const syd = t => { const x = new Date(t).toLocaleDateString('en-CA', {timeZone: 'Australia/Sydney'}).split('-'); return Date.UTC(+x[0], +x[1] - 1, +x[2]) / 864e5; };
function rampOn(){ const r = BILL && BILL.ramp; return !!(r && r.on && (!r.starts || new Date(r.starts) <= new Date())); }
function rampPrice(plan, term){ const r = BILL && BILL.ramp; if(!r || !r.full) return null; const k = plan + '_' + term, fl = +r.full[k]; if(!(fl > 0)) return null; let fr = r.from && r.from[k] != null && r.from[k] !== '' ? +r.from[k] : null; if(fr == null){ fr = term === 'year' ? (BILL.bundle && +BILL.bundle[plan] > 0 ? +BILL.bundle[plan] : +BILL[plan] * (+BILL.year_months || 10)) : +BILL[plan]; } const s0 = syd(r.starts || Date.now()), e0 = syd(r.ends || Date.now()), n = Math.max(1, e0 - s0 + 1), d = Math.min(n, Math.max(0, syd(Date.now()) - s0) + 1); return {now: r2(fr + (fl - fr) * d / n), full: r2(fl), from: r2(fr), ends: r.ends, lens: !!r.lens}; }
const freeMo = (mo, yr) => { if(!(mo > 0) || !(yr > 0)) return ''; const n = Math.round((mo * 12 - yr) / mo * 10) / 10; return n > 0 ? (n % 1 ? n.toFixed(1) : n) + ' month' + (n === 1 ? '' : 's') + ' free' : ''; };
const rampLens = plan => rampOn() && (plan === 'premium' || plan === 'pro') && !!(BILL.ramp && BILL.ramp.lens);
function saleNow(){ const x = BILL && BILL.sale; return x && x.on && (!x.starts || new Date(x.starts) <= new Date()) && (!x.ends || new Date(x.ends) > new Date()) && +x.pct > 0 ? x : null; }
// Founding-member notice. Change FOUND to edit the wording, or set until to '' to hide it.
const FOUND = {limit: 50, rise: 120, until: '2027-02-01'};
function foundNote(p){ try{ const rr = BILL && BILL.ramp; if(rr && rr.on && (p === 'premium' || p === 'pro') && rr.full){ const fy = +rr.full[p + '_year'], fm = +rr.full[p + '_month'], dt = rr.ends ? new Date(rr.ends).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}) : '', go = rr.starts && new Date(rr.starts) > new Date() ? ' once the Christmas specials end' : ''; if(!(fy > 0)) return ''; return `<div style="margin-top:8px;padding:8px 10px;border:1px solid var(--gold,#e8b038);border-radius:8px;font-size:12px;line-height:1.45;color:var(--text)"><b style="color:var(--gold2)">⭐ Prices increase every day after the Christmas specials</b>, up to <b>${money(fy)} USDT / year</b>${dt ? ' by ' + e(dt) : ''}. Paying monthly: <b>${fm > 0 ? money(fm) : '–'} USDT / month</b>${fm > 0 ? ' (' + money(fm * 12) + ' a year)' : ''}. Paying the year upfront: <b>${money(fy)} USDT</b>${fm > 0 && freeMo(fm, fy) ? ', ' + freeMo(fm, fy) : ''}. Join early to lock in a lower price: it is yours for as long as you renew on time.</div>`; } if(!FOUND.until || Date.now() >= new Date(FOUND.until + 'T00:00:00+11:00').getTime() || (CAP && CAP.founding_open === false)) return ''; const x = priceOf(p, 'month'), base = x ? x.list : 0; const norm = base ? base * (1 + FOUND.rise / 100) : 0, sl = saleNow(), tot = sl && norm && x ? Math.round((1 - x.final / norm) * 100) : 0, sale = tot > 0 ? `<div style="margin-bottom:6px;padding:6px 8px;background:rgba(232,176,56,.16);border-radius:6px;color:var(--gold2);font-weight:800">🔥 ${sl.name ? e(sl.name) : 'Sale'} ${Math.round(+sl.pct)}% off on top of the founding price = ${tot}% off the normal price (${norm.toFixed(2)} USDT / month)</div>` : '', nu = base ? ' (about ' + norm.toFixed(2) + ' USDT / month)' : '', left = CAP && CAP.founders != null ? Math.max(0, FOUND.limit - CAP.founders) : null; return `<div style="margin-top:8px;padding:8px 10px;border:1px solid var(--gold,#e8b038);border-radius:8px;font-size:12px;line-height:1.45;color:var(--text)">${sale}<b style="color:var(--gold2)">⭐ Founding member price, first ${FOUND.limit} members only${left != null ? ' · ' + left + ' left' : ''}.</b> Prices rise ${FOUND.rise}% when the ${FOUND.limit} spots are gone, or on 1 Feb 2027 at the latest${nu}. This price will never be offered again.</div>`; }catch(err){ return ''; } }
function priceOf(plan, term){ if(plan === 'lens' && BILL){ const act = PROF && (PROF.plan === 'premium' || PROF.plan === 'pro') && !(PROF.plan_until && new Date(PROF.plan_until) < new Date()), v = r2(act && PROF.plan === 'pro' ? (+BILL.lens_price_pro || 200) : act ? (+BILL.lens_price_premium || 350) : (+BILL.lens_price || 500)); return {list: v, final: v, pct: 0}; } if(!BILL || BILL[plan] == null) return null; let base = +BILL[plan] * (term === 'year' ? (+BILL.year_months || 10) : 1), rp = rampOn() ? rampPrice(plan, term) : null; if(rp) base = rp.now; let lockd = 0; const lkv = MYLOCK && MYLOCK.active && MYLOCK.locks ? +MYLOCK.locks[plan + '_' + term] : 0; if(lkv > 0 && lkv < base){ base = lkv; lockd = 1; } const sl = saleNow(), pct = sl ? Math.min(90, +sl.pct) : 0; return {list: r2(base), final: r2(base * (1 - pct / 100)), pct, ramp: rp, locked: lockd}; }
async function billLoad(){ if(!on()) return; const r = await raw('/rest/v1/ttm_billing?id=eq.main&select=cfg'); if(r.ok && Array.isArray(r.json) && r.json[0]) BILL = r.json[0].cfg || null; try{ const cr = await raw('/rest/v1/rpc/ttm_member_cap', {method: 'POST', body: '{}'}); if(cr.ok && cr.json && cr.json.cap) CAP = cr.json; }catch(e3){} try{ const bl = await raw('/rest/v1/rpc/ttm_bundle_left', {method: 'POST', body: '{}'}); if(bl.ok && bl.json && typeof bl.json === 'object') BLEFT = bl.json; }catch(e4){} try{ MYLOCK = null; if(USER){ const lk = await raw('/rest/v1/rpc/ttm_my_locks', {method: 'POST', body: '{}'}); if(lk.ok && lk.json && lk.json.locks) MYLOCK = lk.json; } }catch(e5){} try{ saleBanner(); bundleBanner(); countBanner(); offerPop(); renewBanner(); try{ lensPaint(); }catch(e2){} const pl = $('memPlans'); if(pl && BILL) pl.innerHTML = (!SET.charging ? '<p style="margin:0 0 12px">Everything in the terminal is <b>free right now</b>. These are the planned plans; they will be announced before anything changes.</p>' : '') + planCards(); }catch(err){} }
// Christmas countdown banner (noticeable, dismissible for the day). Before the ramp starts it counts down to the end of the Christmas specials and warns about the daily rise;
// while the daily ramp is running it shows how many days are left at today's prices. Numbers come from the price ramp in Admin, so nothing is hard-coded.
function xmasEnd(){ const r = BILL && BILL.ramp, b = BILL && BILL.bundle, sl = BILL && BILL.sale; const t = [r && r.on && r.starts, b && b.on && b.ends, sl && sl.on && sl.ends].filter(Boolean).map(x => +new Date(x)).filter(x => x > Date.now()).sort((a, c) => a - c); return t.length ? t[0] : 0; }
function rampPct(){ const r = BILL && BILL.ramp; if(!r || !r.on || !r.full || !r.ends || !r.starts) return null; const n = Math.max(1, syd(r.ends) - syd(r.starts) + 1), xs = ['premium_year', 'pro_year'].map(k => { const x = rampPrice(k.split('_')[0], 'year'); return x && x.from > 0 ? (x.full - x.from) / n / x.from * 100 : null; }).filter(v => v != null && v > 0); if(!xs.length) return null; const a = Math.min.apply(null, xs), c = Math.max.apply(null, xs), f = v => +v.toFixed(1); return f(a) === f(c) ? String(f(a)) : f(a) + ' to ' + f(c); }
function countBanner(){
  let b = $('ttmCount'); const off = () => { if(b) b.remove(); };
  try{ if(!BILL || !SET.charging){ off(); return; }
    if(PROF && (PROF.plan === 'premium' || PROF.plan === 'pro') && !(PROF.plan_until && new Date(PROF.plan_until) < new Date()) && !PROF.is_admin){ off(); return; }
    const day = new Date().toLocaleDateString('en-CA', {timeZone: 'Australia/Sydney'}); let gone = ''; try{ gone = localStorage.getItem('ttm_count_off') || ''; }catch(x){} if(gone === day){ off(); return; }
    const rr = BILL.ramp, ends = xmasEnd(), pct = rampPct(), rEnd = rr && rr.ends ? new Date(rr.ends).toLocaleDateString(undefined, {day: 'numeric', month: 'long'}) : '';
    if(!rampOn()){ off(); return; }
    if(!b){ b = document.createElement('div'); b.id = 'ttmCount'; const live = $('ttmLive'); document.body.insertBefore(b, live ? live.nextSibling : document.body.firstChild); }
    let html;
    { const px2 = ['premium', 'pro'].map(pl => { const z = rampPrice(pl, 'year'); return z ? pname(pl) + ' ' + money(z.now) + ' USDT' : ''; }).filter(Boolean).join(' · '), left = rr && rr.ends ? Math.max(0, syd(rr.ends) - syd(Date.now())) : 0;
      html = `<div class="xc-t"><b>⏳ Full pricing starts in</b><span class="xc-n">${left > 0 ? left + ' day' + (left === 1 ? '' : 's') : 'today'}</span></div><div class="xc-w">Prices rise ${pct ? '<b>about ' + e(pct) + '% every day</b>' : '<b>every day</b>'}${rEnd ? ' until ' + e(rEnd) : ''}. ${px2 ? 'Today (per year): <b>' + e(px2) + '</b>. ' : ''}Join today, because tomorrow costs more.</div><a href="#" data-pay="premium">Join today</a>`; }
    b.innerHTML = html + '<button type="button" class="xc-x" id="xcX" aria-label="Dismiss for today" title="Hide for today">&times;</button>'; xcTick();
  }catch(x){ off(); } }
function xcTick(){ const n = $('xcN'); if(!n) return; const left = Math.max(0, +n.dataset.to - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4), sc = Math.floor(left % 6e4 / 1e3), z = v => String(v).padStart(2, '0'); n.textContent = (d ? d + 'd ' : '') + z(h) + ':' + z(m) + ':' + z(sc); if(left === 0) countBanner(); }
document.addEventListener('click', ev => { if(ev.target && ev.target.id === 'xcX'){ try{ localStorage.setItem('ttm_count_off', new Date().toLocaleDateString('en-CA', {timeZone: 'Australia/Sydney'})); }catch(x){} const b = $('ttmCount'); if(b) b.remove(); } });
setInterval(() => { try{ xcTick(); }catch(x){} }, 1000);
(function(){ const c = document.createElement('style'); c.textContent = '#ttmCount{position:relative;padding:10px 44px 10px 16px;display:flex;gap:6px 16px;align-items:center;justify-content:center;flex-wrap:wrap;text-align:center;font-size:14px;color:var(--text,#eee);background:linear-gradient(90deg,rgba(229,83,75,.32),rgba(232,176,56,.26));border-bottom:2px solid #e8b038}#ttmCount .xc-t{display:flex;gap:10px;align-items:center;flex-wrap:wrap;justify-content:center;font-size:15px}#ttmCount .xc-n{font:800 17px/1 ui-monospace,Menlo,Consolas,monospace;background:rgba(0,0,0,.42);color:#ffd36b;border-radius:8px;padding:5px 10px}#ttmCount .xc-w{font-size:13px}#ttmCount a{background:var(--gold,#e8b038);color:#111;border-radius:8px;padding:6px 14px;font-weight:800;text-decoration:none}#ttmCount .xc-x{position:absolute;right:8px;top:50%;transform:translateY(-50%);background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.25);color:#fff;border-radius:50%;width:28px;height:28px;font-size:18px;line-height:1;cursor:pointer}'; document.head.appendChild(c); })();
function saleBanner(){
  let b = $('ttmSale'); const sl = saleNow();
  if(!sl || !SET.charging){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement('div'); b.id = 'ttmSale'; const live = $('ttmLive'); document.body.insertBefore(b, live ? live.nextSibling : document.body.firstChild); }
  const left = sl.ends ? Math.max(0, new Date(sl.ends) - Date.now()) : 0, d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4);
  b.innerHTML = `<b>🔥 ${e(sl.name || 'Sale')}: ${e(+sl.pct)}% off every plan</b>${sl.ends ? `<span>ends in ${d ? d + 'd ' : ''}${h}h ${m}m</span>` : ''}<a href="#" data-pay="premium">Get the deal</a>`;
}
function bundleBanner(){
  let b = $('ttmBundle'); const xs = ['premium', 'pro'].map(p => ({p, i: bundleInfo(p)})).filter(x => x.i);
  if(!xs.length || !(SET.charging || (PROF && PROF.is_admin))){ if(b) b.remove(); return; }
  if(!b){ b = document.createElement('div'); b.id = 'ttmBundle'; const a = $('ttmSale') || $('ttmLive'); document.body.insertBefore(b, a ? a.nextSibling : document.body.firstChild); }
  const i0 = xs[0].i, ends = i0.ends, left = ends ? Math.max(0, new Date(ends) - Date.now()) : 0, d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4);
  b.innerHTML = `<b>🎄 ${e(i0.name)}: plan + 12 months of TTM LENS</b>${i0.left != null ? `<span class="bl-n">Only <b>${i0.left}</b> of ${i0.limit} left</span>` : ''}${ends ? `<span>ends in ${d ? d + 'd ' : ''}${h}h ${m}m</span>` : ''}${xs.map(x => `<a href="#" data-pay="${x.p}" data-bundle="1">${x.p === 'pro' ? 'Pro' : 'Premium'} + LENS ${money(x.i.price)}${x.i.save ? ' <s style="opacity:.7;font-weight:600">' + money(x.i.worth) + '</s>' : ''}</a>`).join('')}`;
}
async function bundleLeftPoll(){ if(!BILL || !BILL.bundle || !BILL.bundle.on) return; try{ const bl = await raw('/rest/v1/rpc/ttm_bundle_left', {method: 'POST', body: '{}'}); if(bl.ok && bl.json && typeof bl.json === 'object') BLEFT = bl.json; }catch(x){} try{ bundleBanner(); }catch(x){} }
function renewBanner(){
  let b = $('ttmRenew'); const show = () => { if(b) b.remove(); };
  if(!USER || !PROF || PROF.is_admin || !SET.charging) return show();
  const until = PROF.plan !== 'free' && PROF.plan_until ? new Date(PROF.plan_until) : null, days = until ? Math.ceil((until - Date.now()) / 864e5) : null;
  let txt = '', key = '';
  if(until && days <= 7 && days >= 0){ txt = `Your <b>${e(pname(PROF.plan))}</b> plan ${days <= 0 ? 'ends today' : days === 1 ? 'ends tomorrow' : 'ends in ' + days + ' days'} (${until.toLocaleDateString(undefined, {day: 'numeric', month: 'short'})}). Renew to keep access.`; key = 'r' + PROF.plan_until + new Date().toDateString(); }
  else if(PROF.expiredPlan){ txt = `Your <b>${e(pname(PROF.expiredPlan))}</b> access has ended. Renew to get it back.`; key = 'x' + PROF.expiredPlan + new Date().toDateString(); }
  if(!txt || ls('ttm_renew_dismiss', '') === key) return show();
  if(!b){ b = document.createElement('div'); b.id = 'ttmRenew'; const a = $('ttmSale') || $('ttmLive'); document.body.insertBefore(b, a ? a.nextSibling : document.body.firstChild); }
  b.innerHTML = `<span>${txt}</span><a href="#" data-pay="${e(PROF.plan !== 'free' ? PROF.plan : (PROF.expiredPlan || 'premium'))}">Renew now</a><button type="button" id="ttmRenewX" aria-label="Dismiss">×</button>`; b.dataset.k = key;
}
function payClose(){ if(PAY && PAY.t) clearInterval(PAY.t); if(PAY && PAY.p) clearInterval(PAY.p); PAY = null; const m = $('ttmPay'); if(m) m.remove(); }
function payOpen(plan, term, bundle){
  if(!USER){ openAuth(); return; }
  track('pay_view', plan + '|' + (term || 'month'));
  if(!BILL){ alert('Payments are not set up yet.'); return; }
  payClose(); PAY = {plan: plan === 'pro' ? 'pro' : plan === 'lens' ? 'lens' : 'premium', term: plan === 'lens' || bundle ? 'year' : (term || 'month'), bundle: !!bundle && plan !== 'lens' && !!bundleNow(plan === 'pro' ? 'pro' : 'premium'), order: null, err: ''};
  const m = document.createElement('div'); m.id = 'ttmPay'; document.body.appendChild(m); payPaint();
}
function payPaint(){
  const m = $('ttmPay'); if(!m || !PAY) return; const o = PAY.order;
  const tabs = (key, opts) => `<div class="pay-tabs">${opts.map(x => `<button type="button" class="${PAY[key] === x[0] ? 'on' : ''}" data-ppick="${key}:${x[0]}">${x[1]}</button>`).join('')}</div>`;
  let body = '';
  if(!o){
    if(PAY.term !== 'year' || !bundleNow(PAY.plan)) PAY.bundle = false;
    const bi = PAY.plan !== 'lens' && PAY.term === 'year' ? bundleInfo(PAY.plan) : null, pr = PAY.bundle && bi ? {list: bi.worth || bi.price, final: bi.price, pct: bi.worth > bi.price ? 1 : 0} : priceOf(PAY.plan, PAY.term), mo = priceOf(PAY.plan, 'month'), yr = priceOf(PAY.plan, 'year'), saved = mo && yr ? r2(mo.final * 12 - yr.final) : 0;
    body = `<h3>${PAY.plan === 'lens' ? 'TTM LENS pass · 12 months' : 'Subscribe'}</h3>${PAY.plan === 'lens' ? '' : tabs('plan', [['premium', 'Premium'], ['pro', 'Pro']]) + tabs('term', [['month', 'Monthly'], ['year', rampOn() && PAY.plan !== 'lens' ? (() => { const a = priceOf(PAY.plan, 'month'), b = priceOf(PAY.plan, 'year'), f = a && b ? freeMo(a.final, b.final) : ''; return 'Yearly' + (f ? ' · ' + f : ''); })() : 'Yearly · 2 months free']])}${bi ? `<div class="pay-tabs"><button type="button" class="${PAY.bundle ? '' : 'on'}" data-ppick="bundle:">Plan only</button><button type="button" class="${PAY.bundle ? 'on' : ''}" data-ppick="bundle:1">+ TTM LENS · ${e(bi.name)}</button></div>${bi.left != null ? `<div class="pay-sale" style="color:#e8b038">🔥 Only <b>${bi.left}</b> of ${bi.limit} bundle spots left</div>` : ''}` : ''}
      <div class="pay-price">${pr.pct ? `<s>${money(pr.list)}</s> ` : ''}<b>${money(pr.final)}</b> USDT <span>/ ${PAY.term === 'year' ? 'year' : 'month'}</span>${fxTxt(pr.final)}</div>${pr.locked ? '<div class="pay-sale">🔒 This is your locked price. Keep it by renewing before your plan ends.</div>' : ''}
      ${PAY.bundle && bi ? `<div class="pay-sale">${e(bi.name)}: ${e(pname(PAY.plan))} for 12 months <b>plus</b> a 12 month TTM LENS pass${bi.save ? ' · you save ' + money(bi.save) + ' USDT' : ''}${bi.ends ? ' · ends ' + e(new Date(bi.ends).toLocaleDateString(undefined, {day: 'numeric', month: 'short'})) : ''}</div>` : pr.pct ? `<div class="pay-sale">${e((saleNow() || {}).name || 'Sale')}: ${pr.pct}% off</div>` : ''}${!PAY.bundle && PAY.plan !== 'lens' && PAY.term === 'year' && saved > 0 ? `<div class="pay-sale">You save ${money(saved)} USDT compared with paying monthly.</div>` : ''}
      <ul class="pay-ul"><li>Pay in <b>USDT on the TRON network (TRC20)</b> from any exchange or wallet.</li><li>Your plan switches on by itself, usually within a few minutes of the payment.</li>${PAY.plan !== 'lens' && !PAY.bundle ? '<li><b>Your price is locked in.</b> Renew before your plan ends and you keep today\'s price. Miss the date and the next payment is at the price then.</li>' : ''}${rampLens(PAY.plan) ? `<li><b>TTM LENS is included</b> for the same ${PAY.term === 'year' ? '12 months' : 'month'}.</li>` : ''}${rampOn() && priceOf(PAY.plan, PAY.term) && priceOf(PAY.plan, PAY.term).ramp && priceOf(PAY.plan, PAY.term).ramp.now < priceOf(PAY.plan, PAY.term).ramp.full ? '<li>This price goes up a little every day. Pay now to lock it in.</li>' : ''}<li>${PAY.term === 'year' ? '12 months of access' : '1 month of access'}, then it ends automatically unless you renew. We remind you 7 days before.</li><li><b>All memberships are non-refundable.</b> Once a payment is made it can't be refunded or cancelled early. You keep access until your period ends.</li></ul>
      ${PAY.err ? `<div class="rr-warn y">${e(PAY.err)}</div>` : ''}<div class="pay-acts"><button type="button" class="rr-btn" data-pgo="1">Continue to payment</button><button type="button" class="rr-btn ghost" data-pclose="1">Cancel</button></div>`;
  } else if(o.status === 'paid'){
    body = `<h3>✅ Payment received</h3><p style="margin:6px 0 14px">Thank you. Your <b>${e(pname(o.plan))}</b> plan ${o.bundle || rampLens(o.plan) ? 'and your <b>TTM LENS</b> access are' : 'is'} now active.</p><div class="pay-acts"><button type="button" class="rr-btn" data-pdone="1">Done</button></div>`;
  } else if(new Date(o.expires_at) < new Date() || o.status === 'expired' || o.status === 'cancelled'){
    body = `<h3>This payment window has ended</h3><p style="margin:6px 0 14px">If you already sent the payment, tap the message button (bottom right) and send us the transaction ID and we will switch you on. Otherwise start again.</p><div class="pay-acts"><button type="button" class="rr-btn" data-pagain="1">Start again</button><button type="button" class="rr-btn ghost" data-pclose="1">Close</button></div>`;
  } else {
    const left = Math.max(0, new Date(o.expires_at) - Date.now()), mm = Math.floor(left / 60000), ss = String(Math.floor(left % 60000 / 1000)).padStart(2, '0'), addr = (BILL && BILL.address) || '';
    body = `<h3>Send ${e(pname(o.plan))}${o.bundle ? ' + TTM LENS' : ''} · ${o.term === 'year' ? 'yearly' : 'monthly'}</h3>
      <div class="pay-lab">Send exactly</div><div class="pay-big"><b id="payAmt">${money(o.amount)}</b> USDT <button type="button" class="pay-cp" data-pcopy="${money(o.amount)}">Copy</button></div>
      <div class="pay-lab">Network</div><div class="pay-net">TRON (TRC20)</div>
      <div class="pay-lab">To this address</div><div class="pay-addr"><code>${e(addr)}</code> <button type="button" class="pay-cp" data-pcopy="${e(addr)}">Copy</button></div>
      <div id="payQr" style="margin:12px 0 0;text-align:center"></div><div class="calendar-note" style="text-align:center;margin:4px 0 0">Scan with your wallet or exchange app to fill in the address. Then type the amount above yourself.</div>
      <div class="rr-warn y" style="margin:12px 0"><b>Use TRC20 only.</b> Sending on any other network (ERC20, BEP20…) loses the money. Make sure the amount that <b>arrives</b> is exactly ${money(o.amount)}: some exchanges take their fee out of what you send, so add the fee on top. The exact cents are how we know it is you.</div>
      ${addr.length > 12 ? `<div class="rr-warn" style="margin:12px 0"><b>Check the address after you paste it.</b> It must start <b>${e(addr.slice(0, 6))}</b> and end <b>${e(addr.slice(-6))}</b>. If it doesn't, stop: something on your device changed it. TTM will never ask for your seed phrase or ask you to connect your wallet.</div>` : ''}
      <div class="calendar-note" style="text-align:center;margin:0 0 8px">Memberships are non-refundable.</div>
      <div class="pay-wait"><span class="pay-dot"></span> Waiting for your payment… <b id="payLeft">${mm}:${ss}</b> left</div>
      <div class="pay-acts"><button type="button" class="rr-btn ghost" data-pclose="1">Close (we keep watching)</button></div>`;
  }
  m.innerHTML = `<div class="pay-box"><button type="button" class="pay-x" data-pclose="1" aria-label="Close">×</button>${body}</div>`;
  payQr();
}
function payQr(){
  const box = $('payQr'), addr = (BILL && BILL.address) || ''; if(!box || !addr) return;
  const draw = () => { const b = $('payQr'); if(b && window.ttmQRsvg) b.innerHTML = window.ttmQRsvg(addr, 180); };
  if(window.ttmQRsvg){ draw(); return; }
  if(!window.__ttmQrLoading){ window.__ttmQrLoading = true; const sc = document.createElement('script'); sc.src = BASE + 'qr.js'; sc.onload = draw; sc.onerror = () => { window.__ttmQrLoading = false; }; document.head.appendChild(sc); }
  else setTimeout(draw, 600);
}
async function payGo(){
  PAY.err = ''; const r = await api('/rest/v1/rpc/ttm_new_order', {method: 'POST', body: JSON.stringify(PAY.bundle ? {p_plan: PAY.plan, p_term: PAY.term, p_bundle: true} : {p_plan: PAY.plan, p_term: PAY.term})});
  if(r.ok && r.json && r.json.id) track('pay_order', PAY.plan + '|' + PAY.term + (PAY.bundle ? '|bundle' : ''), {amount: r.json.amount}); else track('pay_fail', PAY.plan + '|' + PAY.term);
  if(!r.ok || !r.json || !r.json.id){ PAY.err = r.json && r.json.message ? r.json.message : 'Could not start the payment. Run supabase/payments.sql first, or try again.'; payPaint(); return; }
  PAY.order = r.json; payPaint();
  PAY.t = setInterval(() => { const o = PAY && PAY.order; if(!o || o.status !== 'open'){ return; } if(new Date(o.expires_at) < new Date()){ payPaint(); return; } const l = $('payLeft'); if(l){ const left = Math.max(0, new Date(o.expires_at) - Date.now()); l.textContent = Math.floor(left / 60000) + ':' + String(Math.floor(left % 60000 / 1000)).padStart(2, '0'); } }, 1000);
  PAY.p = setInterval(async () => { const o = PAY && PAY.order; if(!o || o.status === 'paid') return; const q = await api(`/rest/v1/ttm_orders?id=eq.${o.id}&select=status,expires_at`); if(q.ok && q.json && q.json[0] && q.json[0].status !== o.status){ o.status = q.json[0].status; if(o.status === 'paid') track('pay_paid', PAY.plan + '|' + PAY.term, {amount: o.amount}); payPaint(); } }, 8000);
}
document.addEventListener('click', ev => {
  const t = ev.target.closest && ev.target.closest('[data-pay],[data-ppick],[data-pgo],[data-pclose],[data-pdone],[data-pagain],[data-pcopy],#ttmRenewX'); if(!t) return;
  if(t.dataset.pay){ ev.preventDefault(); payOpen(t.dataset.pay, null, !!t.dataset.bundle); }
  else if(t.dataset.ppick){ const [k, v] = t.dataset.ppick.split(':'); if(PAY && !PAY.order){ PAY[k] = k === 'bundle' ? !!v : v; payPaint(); } }
  else if(t.dataset.pgo) payGo();
  else if(t.dataset.pclose) payClose();
  else if(t.dataset.pdone){ payClose(); location.reload(); }
  else if(t.dataset.pagain){ const pl = PAY.plan, tm = PAY.term; payClose(); payOpen(pl, tm); }
  else if(t.dataset.pcopy){ try{ navigator.clipboard.writeText(t.dataset.pcopy); const o0 = t.textContent; t.textContent = 'Copied'; setTimeout(() => { t.textContent = o0; }, 1500); }catch(err){} }
  else if(t.id === 'ttmRenewX'){ const b = $('ttmRenew'); if(b){ try{ localStorage.setItem('ttm_renew_dismiss', JSON.stringify(b.dataset.k)); }catch(err){} b.remove(); } }
});
setInterval(() => { try{ saleBanner(); bundleBanner(); countBanner(); }catch(err){} }, 60000); setInterval(() => { if(!window.TTM_NOPOLL) bundleLeftPoll(); }, 30000); setInterval(() => { if(!window.TTM_NOPOLL) billLoad(); }, 600000);
(function(){ const c = document.createElement('style'); c.textContent = `#ttmSale,#ttmRenew,#ttmBundle{padding:9px 16px;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:14px;color:var(--text,#eee);text-align:center}#ttmSale{background:linear-gradient(90deg,rgba(229,83,75,.28),rgba(232,176,56,.2));border-bottom:1px solid #e5534b}#ttmRenew{background:linear-gradient(90deg,rgba(142,162,255,.22),rgba(142,162,255,.08));border-bottom:1px solid #8ea2ff}#ttmBundle{background:linear-gradient(90deg,rgba(232,176,56,.13),rgba(232,176,56,.04));border-bottom:1px solid rgba(232,176,56,.35);padding:6px 14px;font-size:12.5px;gap:10px}#ttmBundle a{padding:4px 10px;font-size:12px}#ttmBundle .bl-n{background:rgba(0,0,0,.35);border-radius:999px;padding:2px 10px;color:#ffd36b}#ttmSale a,#ttmRenew a,#ttmBundle a{background:var(--gold,#e8b038);color:#111;border-radius:8px;padding:5px 12px;font-weight:800;text-decoration:none}#ttmRenewX{background:none;border:0;color:inherit;font-size:20px;cursor:pointer;opacity:.7}
#ttmPay{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.72);display:flex;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 14px}.pay-box{position:relative;background:#141416;border:1px solid var(--line,#333);border-radius:18px;max-width:470px;width:100%;padding:22px 20px;box-shadow:0 20px 60px rgba(0,0,0,.6);margin:auto}.pay-box h3{margin:0 0 12px;font-size:20px}.pay-x{position:absolute;right:12px;top:8px;background:none;border:0;color:var(--mute,#999);font-size:26px;cursor:pointer}.pay-tabs{display:flex;gap:6px;margin:0 0 10px}.pay-tabs button{flex:1;padding:10px 6px;border-radius:10px;border:1px solid var(--line,#333);background:rgba(255,255,255,.04);color:var(--text,#eee);font:inherit;font-weight:700;cursor:pointer}.pay-tabs button.on{background:var(--gold,#e8b038);color:#111;border-color:var(--gold,#e8b038)}.pay-price{font-size:15px;margin:12px 0 4px}.pay-price b{font-size:34px;letter-spacing:-.02em}.pay-price span{color:var(--mute,#999)}.pay-price s{color:var(--mute,#999)}.pay-sale{color:#3fb97a;font-size:13px;font-weight:700;margin:2px 0}.pay-ul{margin:12px 0;padding-left:18px;font-size:13px;color:var(--mute,#aaa);line-height:1.5}.pay-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.pay-acts .rr-btn{flex:1}.pay-lab{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute,#999);margin:12px 0 4px}.pay-big{font-size:18px}.pay-big b{font-size:40px;letter-spacing:-.02em;color:var(--gold2,#e8b038)}.pay-net{font-weight:800;font-size:16px}.pay-addr{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.pay-addr code{word-break:break-all;font-size:13px;background:rgba(255,255,255,.06);padding:8px 10px;border-radius:8px;flex:1;min-width:200px}.pay-cp{background:rgba(255,255,255,.08);border:1px solid var(--line,#333);color:var(--text,#eee);border-radius:8px;padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}.pay-wait{display:flex;gap:8px;align-items:center;font-size:14px;margin-top:6px}.pay-dot{width:10px;height:10px;border-radius:50%;background:#3fb97a;animation:payP 1.2s ease-out infinite}@keyframes payP{0%{box-shadow:0 0 0 0 rgba(63,185,122,.7)}100%{box-shadow:0 0 0 12px transparent}}`; document.head.appendChild(c); })();


// ---------- TTM LENS access: BTCC affiliate check OR a yearly USDT pass
async function lensLoad(){
  if(!on() || !USER){ LENSLOADED = true; return; }
  const r = await api('/rest/v1/rpc/ttm_lens_status', {method: 'POST', body: '{}'});
  LENSS = r.ok && r.json && typeof r.json === 'object' ? r.json : null; LENSLOADED = true;
  try{ lensPaint(); tviewInit(); }catch(err){}
}
function lensPaint(){
  const pl = $('memPlans'); if(!pl || !USER || !on() || !BILL) return;
  let b = $('memLens'); if(!b){ b = document.createElement('div'); b.id = 'memLens'; b.className = 'rr-card'; b.style.marginTop = '14px'; pl.insertAdjacentElement('afterend', b); }
  const L = LENSS || {}, price = money(+BILL.lens_price || 350), mn = +(BILL.lens_min_volume || L.min || 10000), link = BILL.lens_btcc_link || '', adm = PROF && PROF.is_admin;
  const until = L.until ? new Date(L.until) : null, forever = until && until.getFullYear() >= 2090;
  if(L.active && !adm){
    b.innerHTML = `<h3>TTM LENS</h3><div class="rr-warn" style="margin:0 0 10px;border-color:#3fb97a"><b>✅ You have TTM LENS access</b> (${L.via === 'btcc' ? 'BTCC member' : 'LENS pass'}${until && !forever ? ' until ' + e(until.toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'})) : ''}).</div><a class="rr-btn sm" href="${e(new URL('charts/index.html', BASE).href)}" target="_blank" rel="noopener">Open TTM LENS</a>${L.via === 'usdt' ? ` <button type="button" class="rr-btn sm ghost" data-pay="lens">Add 12 more months</button>` : ''}`; return;
  }
  const std = r2(+BILL.lens_price || 500), mine = priceOf('lens', 'year').final, disc = mine < std;
  b.innerHTML = `<h3>TTM LENS</h3><p style="margin:0 0 10px;font-size:14px">TTM's own charting terminal: drawing tools, indicators, paper trading and competitions. One pass gives you <b>12 months</b> of access.</p>
    <div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><span style="font-size:26px;font-weight:800">${money(mine)} USDT</span><span style="color:var(--mute)">/ year</span>${disc ? `<s style="color:var(--mute)">${money(std)}</s><span style="background:var(--gold,#e8b038);color:#111;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:800">${PROF.plan === 'pro' ? 'PRO' : 'PREMIUM'} MEMBER PRICE</span>` : ''}</div>
    <div style="margin-top:12px"><button type="button" class="rr-btn sm" data-pay="lens">Pay with USDT</button></div>`;
}
document.addEventListener('click', ev => { const t = ev.target.closest && ev.target.closest('[data-xshare]'); if(t) window.ttmShareX('Join me on Trade The Move: crypto and global markets research, tools and a trading community. Free to join.', t.dataset.xshare); });
document.addEventListener('click', async ev => {
  const t = ev.target; if(!t || t.id !== 'lensSend') return;
  const v = ($('lensUid') || {}).value || '', m = $('lensMsg'); if(!v.trim()){ m.textContent = 'Type your BTCC UID first.'; return; }
  t.disabled = true; m.textContent = 'Checking…';
  const r = await api('/rest/v1/rpc/ttm_lens_request', {method: 'POST', body: JSON.stringify({p_uid: v})}); t.disabled = false;
  if(!r.ok){ m.textContent = (r.json && r.json.message) || 'Could not save. Ask TTM to run supabase/payments.sql.'; return; }
  LENSS = r.json; lensPaint(); if(LENSS && LENSS.active) { try{ tviewInit(); }catch(err){} }
});
// ---------- Referrals (only PAID referrals earn the reward)
(function(){ try{ const P = new URLSearchParams(location.search), q = P.get('ref'); if(q){ localStorage.setItem('ttm_ref', q.replace(/[^A-Za-z0-9]/g, '').slice(0, 12).toUpperCase()); localStorage.setItem('ttm_ref_at', String(Date.now())); } if(P.get('join') === '1') setTimeout(() => { try{ if(!USER && typeof openAuth === 'function') openAuth(); }catch(err){} }, 2200); }catch(err){} })();
let REF = null;
async function refLoad(){
  if(!USER || !on()) return;
  let c = ''; try{ c = localStorage.getItem('ttm_ref') || ''; }catch(err){}
  if(c){ await api('/rest/v1/rpc/ttm_use_referral', {method: 'POST', body: JSON.stringify({p_code: c})}); try{ localStorage.removeItem('ttm_ref'); }catch(err){} }
  const r = await api('/rest/v1/rpc/ttm_my_referral', {method: 'POST', body: '{}'});
  if(r.ok && r.json && r.json.paid_only){ REF = null; const o = $('memRef'); if(o) o.remove(); } else if(r.ok && r.json && r.json.code){ REF = r.json; refPaint(); try{ const changed = PROF && (REF.plan !== PROF.plan || Math.abs(new Date(REF.plan_until || 0) - new Date(PROF.plan_until || 0)) > 120000); if(changed && !sessionStorage.getItem('ttm_ref_rl')){ sessionStorage.setItem('ttm_ref_rl', '1'); location.reload(); } else if(!changed) sessionStorage.removeItem('ttm_ref_rl'); }catch(err){} }
}
function refPaint(){ try{ const o = $('memRefHold'); if(o) o.remove(); }catch(err){}
  const pl = $('memPlans'); if(!pl || !REF || !USER || !(SET.charging || (PROF && PROF.is_admin))) return;
  let b = $('memRef'); if(!b){ b = document.createElement('div'); b.id = 'memRef'; b.className = 'rr-card'; b.style.marginTop = '14px'; pl.insertAdjacentElement('afterend', b); }
  const PR = !!REF.promo, PRON = PR && REF.promo_on !== false, PRU = REF.promo_until ? new Date(REF.promo_until) : null, PRD = PRU ? new Date(PRU.getTime() - 60000).toLocaleDateString(undefined, {day: 'numeric', month: 'short'}) : '25 Dec';
  const hold = !(BILL && BILL.ref_open) && !PR;
  if(REF.paused && !(PROF && PROF.is_admin)){ b.innerHTML = `<h3 style="margin:0;letter-spacing:.06em;font-size:13px;text-transform:uppercase">TTM referral program</h3><div style="text-align:center;padding:20px 8px"><div style="font-size:30px">⏸️</div><div style="font-size:18px;font-weight:800;margin-top:6px">Referring paused</div><p style="color:var(--mute);font-size:13px;max-width:420px;margin:8px auto 0">Your invite link is paused for now. Referrals you already earned still count. Message TTM if you have a question.</p></div>`; return; }
  if(hold && !(PROF && PROF.is_admin)){ b.innerHTML = `<h3 style="margin:0;letter-spacing:.06em;font-size:13px;text-transform:uppercase">TTM referral program</h3><div style="text-align:center;padding:22px 8px"><div style="font-size:34px">🎁</div><div style="font-size:20px;font-weight:800;color:var(--gold2);margin-top:6px">Coming next week</div><p style="color:var(--mute);font-size:13px;max-width:420px;margin:8px auto 0">Invite friends and earn free Premium or Pro. Your personal invite link will be released here very soon.</p></div>`; return; }
  const link = new URL(BASE, location.href).href.replace(/[#?].*$/, '') + '?ref=' + REF.code;
  const gp = REF.grant_plan, gu = REF.grant_until ? new Date(REF.grant_until).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: 'numeric'}) : '';
  const isPro = ((REF.plan || (PROF && PROF.plan)) === 'pro'), tot = +REF.active || 0, act = tot < 4 ? tot : (tot % 4 === 0 ? 4 : tot % 4), apro = Math.min(4, +REF.active_pro || 0), left = tot < 4 ? 4 - tot : 0, nextN = tot < 4 ? 4 : (Math.floor(tot / 4) + 1) * 4, link2 = 'https://ttm.markets/invite/' + '?ref=' + REF.code;
  let head = gp ? (gp === 'pro' ? 'Pro is unlocked' : 'Premium is unlocked') : left === 0 ? 'Reward earned. Keep inviting, it keeps counting' : left === 4 ? (isPro ? 'Invite 4 Pro members and keep Pro free' : 'Invite 4 paying members and earn free Premium, or free Pro if they all join Pro') : left === 1 ? 'One more paying referral unlocks ' + (isPro ? 'free Pro' : 'free Premium') : left + ' more paying referrals unlock ' + (isPro ? 'free Pro' : 'free Premium');
  let sub = gp ? (gp === 'pro' ? 'All 4 of your referrals are on Pro. Keep them active to keep Pro free.' : 'Keep your qualifying referrals active to maintain your reward.' + (apro < 4 ? ' Get all 4 onto Pro and yours upgrades to Pro.' : '')) : 'Only paying Premium or Pro members count. Keep your qualifying referrals active to maintain your reward.';
  if(PR){ head = gp ? (gp === 'pro' ? 'Free Pro unlocked' : 'Free Premium unlocked') : left === 0 ? 'Reward earned' : left === 4 ? 'Refer 4 annual members and earn a free membership' : left === 1 ? 'One more annual member unlocks your free membership' : left + ' more annual members unlock your free membership'; sub = gp ? 'Keep your 4 annual members active to keep your reward.' : 'Only yearly Premium or Pro sign-ups count. If all 4 join Pro you get Pro. A mix of Premium and Pro gets you Premium.'; }
  const msg = 'Join me on Trade The Move: crypto and global markets research, tools and a trading community. Free to join: ' + link2;
  b.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0;letter-spacing:.06em;font-size:13px;text-transform:uppercase">Your TTM referral progress</h3><span style="background:${gp ? 'rgba(63,185,122,.16);color:#3fb97a;border:1px solid #3fb97a' : 'rgba(232,176,56,.14);color:var(--gold2);border:1px solid var(--gold)'};border-radius:999px;padding:2px 10px;font-size:11px;font-weight:800">${gp ? 'REWARD ACTIVE' : 'IN PROGRESS'}</span></div>
    <div style="font-size:42px;font-weight:800;color:#3fb97a;margin:10px 0 0;line-height:1">${tot} <span style="color:var(--mute);font-size:26px">/ ${nextN}</span></div>
    <div style="font-size:13px;color:var(--mute);margin:4px 0 10px">${PR ? 'Annual members referred' : 'Paying members referred'}</div>
    <div style="display:flex;gap:7px">${[0, 1, 2, 3].map(i => `<div style="flex:1;height:11px;border-radius:99px;background:${i < act ? (i < apro ? 'linear-gradient(90deg,#f0c14b,#e8b038)' : 'linear-gradient(90deg,#e8b038,#b8860b)') : 'rgba(255,255,255,.08)'};${i < act ? 'box-shadow:0 0 12px rgba(232,176,56,.45)' : ''}"></div>`).join('')}</div>
    <div style="font-size:12px;color:var(--mute);margin-top:6px">Gold = paying. Brighter gold = on Pro (${apro}/4 on Pro).</div>
    ${PR ? '' : `<div style="font-size:13px;margin-top:10px;padding:9px 12px;border:1px solid var(--line);border-radius:10px;background:rgba(232,176,56,.07)"><b style="color:var(--gold2)">It keeps counting.</b> After your first 4, every extra 4 paying members adds more free time: <b>+1 year</b> for 4 yearly members, <b>+1 month</b> for 4 monthly members. There is no limit.${+REF.earned_months > 0 ? ` Bonus time earned so far: <b>${+REF.earned_months} month${+REF.earned_months === 1 ? '' : 's'}</b>.` : ''}</div>`}
    <div style="margin:16px 0 0"><div style="font-size:17px;font-weight:700">${e(head)}</div><div style="font-size:13px;color:var(--mute);margin-top:2px">${e(sub)}</div></div>
    <div style="margin:16px 0 0;display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(250px,1fr))">${(PR ? [
        ['CHRISTMAS OFFER', '4 annual Premium referrals', 'You get <b>Premium free</b> while all 4 stay.', 'Yearly sign-ups only · link open until ' + PRD, true],
        ['UPGRADE', 'All 4 annual sign-ups are Pro', 'You get <b>Pro free</b> instead.', 'A mix of Premium and Pro gets you Premium', false]
      ] : isPro ? [
        ['YOUR DEAL', 'Pro member · 4 Pro referrals', 'Your <b>Pro stays free</b> while all 4 stay on Pro.', '<b>Monthly</b> referrals: 1 month free · <b>Annual</b> referrals: 12 months free', true],
        ['BONUS', '4 Premium referrals', 'Premium sign-ups still earn you time on Pro.', '<b>Monthly</b>: 1 month free · <b>Annual</b>: 6 months free', false]
      ] : [
        ['YOUR DEAL', 'Premium member · 4 Premium referrals', 'Your <b>Premium is free</b> while all 4 stay.', '<b>Monthly</b> referrals: 1 month free · <b>Annual</b> referrals: 12 months free', true],
        ['UPGRADE', 'All 4 sign up to Pro', 'You are <b>upgraded to Pro</b> for the same period.', '<b>Monthly</b>: 1 month of Pro · <b>Annual</b>: 12 months of Pro', false]
      ]).map(d => `<div style="border:1px solid ${d[4] ? 'var(--gold,#e8b038)' : 'var(--line)'};border-radius:12px;padding:12px;background:${d[4] ? 'linear-gradient(180deg,rgba(232,176,56,.14),rgba(255,255,255,.02))' : 'rgba(255,255,255,.02)'}"><span style="font-size:10px;font-weight:800;letter-spacing:.12em;color:${d[4] ? '#111' : 'var(--gold2)'};background:${d[4] ? 'var(--gold,#e8b038)' : 'transparent'};border:1px solid var(--gold,#e8b038);border-radius:99px;padding:1px 8px">${d[0]}</span><div style="font-weight:800;margin:8px 0 2px">${d[1]}</div><div style="font-size:13px">${d[2]}</div><div style="font-size:12px;color:var(--mute);margin-top:6px">${d[3]}</div></div>`).join('')}</div>
    ${PR ? `<div class="rr-warn" style="margin:12px 0 0;border-color:var(--gold,#e8b038)"><b>🎄 Christmas referral offer</b> ${PRON ? 'Your link is open until the end of ' + e(PRD) + '.' : 'The offer has ended, so new sign-ups no longer attach to your link.'} Refer 4 people who join on a <b>yearly</b> plan to earn a free membership, no payment from you.</div>` : ''}
    ${gp ? `<div class="rr-warn" style="margin:12px 0 0;border-color:#3fb97a"><b>🎉 Free ${e(pname(gp))} is active</b> while your paying referrals stay (currently until ${e(gu)}). Your own paid time is paused, never lost.</div>` : ''}
    <div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 6px;font-size:13px;color:var(--mute)"><span>Your personal invitation link</span><span style="background:rgba(63,185,122,.14);color:#3fb97a;border-radius:999px;padding:1px 9px;font-size:11px;font-weight:700">${PR && !PRON ? 'Closed' : 'Active'}</span></div>
    <div class="pay-addr"><code>${e(link2)}</code> <button type="button" class="pay-cp" data-pcopy="${e(link2)}">Copy</button></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button type="button" class="rr-btn" data-pcopy="${e(msg)}" style="flex:1;min-width:200px">Copy share message</button>${navigator.share ? `<button type="button" class="rr-btn ghost" data-pshare="${e(link2)}">Share</button>` : ''}<button type="button" class="rr-btn ghost" data-xshare="${e(link2)}">Share on 𝕏</button><a class="rr-btn ghost" href="${e(link2)}" target="_blank" rel="noopener">Preview invite page</a></div>
    <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:14px;font-size:13px;color:var(--mute)"><span>Joined with your link: <b style="color:var(--text)">${+REF.signed || 0}</b></span><span>${PR ? 'Annual members' : 'Paying now'}: <b style="color:var(--text)">${act}/4</b></span><span>Time bonuses earned: <b style="color:var(--gold2)">${+REF.earned_months || 0} mo</b></span></div>
    ${PR ? `<details style="margin-top:12px;font-size:13px;color:var(--mute)"><summary style="cursor:pointer">How the Christmas offer works</summary><p style="margin:8px 0 0">Share your link with friends who are new to TTM. When <b>4 of them join on a yearly Premium or Pro plan</b> you get <b>Premium free</b>, or <b>Pro free</b> if all 4 chose Pro. If it is a mix you get the lower plan (Premium). Monthly sign-ups do not count towards this offer. Your reward lasts while those 4 yearly members stay active. Friends must sign up through your link by the end of ${e(PRD)}.</p></details>` : ''}<details style="margin-top:12px;font-size:13px;color:var(--mute);${PR ? 'display:none' : ''}"><summary style="cursor:pointer">How the rewards work</summary><p style="margin:8px 0 0">When <b>4 people you refer are paying members</b>, you get <b>Premium free</b> for as long as they stay. If all 4 are on <b>Pro</b>, you get <b>Pro free</b>. If one leaves or drops down, the count falls by 1 and your free plan steps down or ends. A Pro member with 4 Premium referrals gets 1 month free (6 months on yearly). Only paying referrals count.</p></details>
    ${REF.can_enter ? `<div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="refIn" placeholder="Got a code from a friend?" style="width:210px;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:8px 10px;font:inherit"><button type="button" class="rr-btn sm" id="refApply">Apply</button><span id="refMsg" class="calendar-note"></span></div>` : ''}`;
  b.insertAdjacentHTML('beforeend', '<p class="ins-sub" style="margin:12px 0 0;font-size:11.5px">By sharing your link you agree to: no spam, no false claims about returns or profits, and no pretending to be TTM. TTM can pause referring on any account that breaks these.</p>');
}
document.addEventListener('click', async ev => {
  const t = ev.target.closest && ev.target.closest('#refApply,[data-pshare]'); if(!t) return;
  if(t.dataset.pshare){ try{ await navigator.share({title: 'TTM', text: 'Join me on Trade The Move', url: t.dataset.pshare}); }catch(err){} return; }
  const v = ($('refIn').value || '').trim(); if(!v) return;
  const r = await api('/rest/v1/rpc/ttm_use_referral', {method: 'POST', body: JSON.stringify({p_code: v})});
  $('refMsg').textContent = r.ok && r.json === true ? 'Code applied. Thank you!' : 'That code was not accepted (wrong code, your own code, or you joined more than 7 days ago).'; if(r.ok && r.json === true) refLoad();
});

// ---------- Admin: billing (prices, sale, unmatched payments)

// ---------- Who has paid (admin): totals per member from paid orders and manually assigned deposits
let PAIDM = {}, PAYEV = [];
async function paidLoad(){
  const [o, p] = await Promise.all([api('/rest/v1/ttm_orders?select=user_id,plan,term,amount,paid_at&status=eq.paid&order=paid_at.desc&limit=3000'), api('/rest/v1/ttm_payments?select=user_id,amount,seen_at,note,status&status=eq.assigned&order=seen_at.desc&limit=3000')]);
  const m = {}; PAYEV = []; const add = (uid, amt, when, what, days) => { if(!uid) return; PAYEV.push({uid, amt: +amt || 0, when, days: days || 30}); const x = m[uid] || (m[uid] = {total: 0, n: 0, last: null, what: []}); x.total += +amt || 0; x.n++; if(when && (!x.last || new Date(when) > new Date(x.last))) x.last = when; if(what && x.what.indexOf(what) < 0) x.what.push(what); };
  (o.ok && Array.isArray(o.json) ? o.json : []).forEach(r => add(r.user_id, r.amount, r.paid_at, pname(r.plan) + (r.term === 'year' ? ' yearly' : ' monthly'), r.plan === 'lens' || r.term === 'year' ? 365 : 30));
  (p.ok && Array.isArray(p.json) ? p.json : []).forEach(r => add(r.user_id, r.amount, r.seen_at, String(r.note || 'manual').replace(/ \(manual\)/, '')));
  PAIDM = m; return m;
}

// ---------- Revenue dashboard (admin): monthly income, churn, who renews. Built from the same paid orders and assigned deposits as "Who has paid".
async function revProfs(){ const ids = [...new Set(PAYEV.map(x => x.uid))]; if(!ids.length) return []; const q = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle,plan,plan_until&id=in.(' + ids.join(',') + ')'); return q.ok && Array.isArray(q.json) ? q.json : []; }
function revHtml(profs){
  const DAY = 864e5, now = Date.now(), ev = PAYEV.filter(x => x.when).map(x => ({...x, t: new Date(x.when).getTime()})).sort((a, b) => a.t - b.t);
  const mk = t => { const d = new Date(t); return d.getFullYear() * 12 + d.getMonth(); }, cur = mk(now), months = [];
  for(let i = 11; i >= 0; i--){ const k = cur - i, d = new Date(Math.floor(k / 12), k % 12, 1); months.push({k, label: d.toLocaleDateString(undefined, {month: 'short'}) + (d.getMonth() === 0 || i === 11 ? " '" + String(d.getFullYear()).slice(2) : ''), v: 0, n: 0}); }
  ev.forEach(x => { const m = months.find(q => q.k === mk(x.t)); if(m){ m.v += x.amt; m.n++; } });
  const thisM = months[11].v, lastM = months[10].v, tot12 = months.reduce((q, m) => q + m.v, 0), max = Math.max(1, ...months.map(m => m.v));
  const chg = lastM ? Math.round((thisM - lastM) / lastM * 100) : null;
  // terms: each payment covers days; a term "came due" when it ended; renewed if the same member paid again on or before 7 days after it ended
  const byU = {}; ev.forEach(x => { (byU[x.uid] || (byU[x.uid] = [])).push(x); });
  let due = 0, renewed = 0; const lapsed = [];
  Object.keys(byU).forEach(uid => { const L = byU[uid]; L.forEach((x, i) => { const end = x.t + x.days * DAY; if(end > now - 30 * DAY && end <= now){ due++; const nx = L[i + 1]; if(nx && nx.t <= end + 7 * DAY) renewed++; else if(!nx || nx.t < end + 7 * DAY) { /* not renewed */ } } }); });
  const P = {}; (profs || []).forEach(p => { P[p.id] = p; });
  const act = p => p && (p.plan === 'premium' || p.plan === 'pro') && p.plan_until && new Date(p.plan_until) > now;
  const rows = Object.keys(byU).map(uid => { const L = byU[uid], p = P[uid] || {}, last = L[L.length - 1], end = p.plan_until ? new Date(p.plan_until).getTime() : last.t + last.days * DAY; return {uid, p, n: L.length, total: L.reduce((q, x) => q + x.amt, 0), end, active: act(p) || end > now}; });
  const soon = rows.filter(r => r.active && r.end - now <= 30 * DAY).sort((a, b) => a.end - b.end);
  const gone = rows.filter(r => !r.active && now - r.end <= 60 * DAY).sort((a, b) => b.end - a.end);
  const payingNow = rows.filter(r => r.active).length, repeat = rows.filter(r => r.n > 1).length, notRen = due - renewed;
  const churn = due ? Math.round(notRen / due * 100) : null;
  const nm = r => e((r.p.tg_handle ? '@' + String(r.p.tg_handle).replace(/^@/, '') + ' · ' : '') + (r.p.email || r.uid));
  const tile = (t, v, sub) => `<div style="background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:12px;padding:8px 14px;min-width:130px"><small style="color:var(--mute)">${t}</small><div style="font-size:22px;font-weight:800">${v}</div>${sub ? `<div class="ins-sub">${sub}</div>` : ''}</div>`;
  const dl = r => { const d = Math.ceil((r.end - now) / DAY); return d <= 0 ? 'today' : d + 'd'; };
  const tbl = (list, kind) => list.length ? `<div class="rr-wrap"><table class="rr-tbl ins-cards"><thead><tr><th>Member</th><th>Plan</th><th>${kind === 'soon' ? 'Ends' : 'Ended'}</th><th>Times paid</th><th>Total paid</th></tr></thead><tbody>${list.map(r => `<tr><td>${nm(r)}</td><td>${e(r.p.plan || '–')}</td><td>${e(new Date(r.end).toLocaleDateString(undefined, {day: 'numeric', month: 'short'}))} <span class="ins-sub">${kind === 'soon' ? 'in ' + dl(r) : Math.floor((now - r.end) / DAY) + 'd ago'}</span></td><td>${r.n}${r.n > 1 ? ' 🔁' : ''}</td><td><b>${money(r.total)}</b></td></tr>`).join('')}</tbody></table></div>` : '<p style="margin:0;color:var(--mute)">Nobody.</p>';
  return `<div class="rr-card"><h3>Revenue</h3>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">${tile('This month', money(thisM) + ' <small>USDT</small>', chg == null ? '' : (chg >= 0 ? '▲ ' : '▼ ') + Math.abs(chg) + '% vs last month')}${tile('Last month', money(lastM))}${tile('Last 12 months', money(tot12), 'avg ' + money(tot12 / 12) + ' / month')}${tile('Paying now', payingNow, repeat + ' have paid more than once')}${tile('Churn (30 days)', churn == null ? '–' : churn + '%', due ? notRen + ' of ' + due + ' ended without renewing' : 'nothing came due yet')}</div>
    <div style="display:flex;align-items:flex-end;gap:6px;height:130px;margin-bottom:6px">${months.map(m => `<div title="${e(m.label)}: ${money(m.v)} USDT, ${m.n} payments" style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%"><small class="ins-sub" style="margin-bottom:2px">${m.v ? Math.round(m.v) : ''}</small><div style="width:100%;max-width:34px;height:${Math.max(m.v ? 3 : 1, m.v / max * 90)}%;background:${m.k === cur ? 'var(--gold2)' : 'rgba(232,176,56,.45)'};border-radius:5px 5px 0 0"></div></div>`).join('')}</div>
    <div style="display:flex;gap:6px;margin-bottom:14px">${months.map(m => `<small class="ins-sub" style="flex:1;text-align:center;font-size:10px">${e(m.label)}</small>`).join('')}</div>
    <h4 style="margin:6px 0">Renews in the next 30 days (${soon.length})</h4>${tbl(soon, 'soon')}
    <h4 style="margin:14px 0 6px">Lapsed in the last 60 days (${gone.length})</h4>${tbl(gone, 'gone')}
    <div class="calendar-note" style="margin-top:8px">Income counts paid orders and deposits you assigned (gifts are not payments). A payment covers 30 days (yearly orders and LENS passes 365). A member counts as renewed if they paid again within 7 days of the end. Monthly figures are in USDT.</div></div>`;
}
let LENSM = {}, REFM = {};
const leftTxt = d => { const ms = new Date(d) - Date.now(); if(ms <= 0) return ''; const h = Math.floor(ms / 36e5); return h >= 48 ? Math.floor(h / 24) + 'd left' : h >= 1 ? h + 'h left' : Math.max(1, Math.floor(ms / 6e4)) + 'm left'; };
const endCell = (d, note) => d ? (new Date(d) < new Date() ? '<span style="color:#e0554d">ended ' : '<span style="color:var(--gold2)">') + new Date(d).toLocaleString(undefined, {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) + '</span>' + (leftTxt(d) ? ' <span class="ins-sub">' + leftTxt(d) + '</span>' : '') + (note ? ' <span class="ins-sub">' + e(note) + '</span>' : '') : '<span class="ins-sub">no end</span>';
const lensCell = id => { const x = LENSM[id]; return x && x.lens_until ? endCell(x.lens_until, x.lens_via === 'gift' ? 'gift' : x.lens_via === 'usdt' ? 'paid' : x.lens_via === 'btcc' ? 'BTCC' : x.lens_via) : '<span class="ins-sub">none</span>'; };
const paidCell = id => { const x = PAIDM[id]; return x ? `<b style="color:#3fb97a">${money(x.total)}</b> <span class="ins-sub">${x.n}× · ${e(new Date(x.last).toLocaleDateString(undefined, {day: 'numeric', month: 'short', year: '2-digit'}))}</span>` : '<span class="ins-sub">—</span>'; };
async function billAdminLoad(){
  const host = $('admBody'); if(!host || !PROF || !PROF.is_admin) return;
  let box = $('admBill'); if(!box){ box = document.createElement('div'); box.id = 'admBill'; host.insertBefore(box, host.firstChild); }
  const b = await api('/rest/v1/ttm_billing?id=eq.main&select=cfg');
  if(!b.ok || !b.json || !b.json[0]){ box.innerHTML = '<div class="rr-warn y"><b>One database step is missing.</b> In Supabase open SQL Editor, New query, paste the contents of supabase/payments.sql and press Run, then refresh.</div>'; return; }
  const c = b.json[0].cfg || {}, bd = c.bundle || {}, bsOn = !!bd.on, bdEnd = bd.ends ? new Date(new Date(bd.ends).getTime() - new Date(bd.ends).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '', sl = c.sale || {}, rp = c.ramp || {}, rpF = rp.full || {}, rpT = rp.from || {}, rpLoc = v => v ? new Date(new Date(v).getTime() - new Date(v).getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '', inp = (id, v, w) => `<input id="${id}" value="${e(v == null ? '' : v)}" style="width:${w || 110}px;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit">`;
  let refHtml = '';
  try{ const rq = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle,plan,plan_until,plan_note,referred_by,ref_paid,ref_code,ref_grant_plan,ref_grant_until,created_at&or=(referred_by.not.is.null,ref_grant_plan.not.is.null)&limit=1000');
    if(rq.ok && Array.isArray(rq.json)){
      const all = rq.json, ids = [...new Set(all.map(x => x.referred_by).filter(Boolean))], byId = {};
      let ref = []; if(ids.length){ const r2 = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle,plan,plan_until,plan_note,ref_code,ref_grant_plan,ref_grant_until&id=in.(' + ids.join(',') + ')'); ref = r2.ok && Array.isArray(r2.json) ? r2.json : []; }
      ref.forEach(x => { byId[x.id] = x; }); const nm = x => (x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') : '') + (x.email ? (x.tg_handle ? ' · ' : '') + x.email : ''), nowD = Date.now();
      const act = x => x.ref_paid && (x.plan === 'premium' || x.plan === 'pro') && x.plan_until && new Date(x.plan_until) > nowD && /^USDT/.test(x.plan_note || '');
      const groups = ids.map(id => { const kids = all.filter(x => x.referred_by === id).sort((a, b) => (act(b) - act(a)) || (new Date(b.created_at) - new Date(a.created_at))); return {r: byId[id] || {id, email: '(unknown)'}, kids, paying: kids.filter(act).length, pro: kids.filter(x => act(x) && x.plan === 'pro').length}; }).sort((a, b) => b.paying - a.paying || b.kids.length - a.kids.length);
      const tot = all.filter(x => x.referred_by).length, totPay = groups.reduce((q, g) => q + g.paying, 0), rewarded = groups.filter(g => g.r.ref_grant_plan).length;
      const pill = (t, c) => `<span style="background:${c};border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700">${t}</span>`;
      refHtml = `<div class="rr-card"><h3>Referrals: who referred who</h3>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px">${[['Referrers', groups.length], ['People referred', tot], ['Paying now', totPay], ['Rewards active', rewarded]].map(t => `<div style="background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:12px;padding:8px 14px;min-width:120px"><small style="color:var(--mute)">${t[0]}</small><div style="font-size:22px;font-weight:800">${t[1]}</div></div>`).join('')}</div>
        ${groups.length ? groups.map(g => `<details style="border:1px solid var(--line);border-radius:12px;margin-bottom:8px;padding:8px 12px"><summary style="cursor:pointer;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><b>${e(nm(g.r))}</b> ${pill(e(g.r.plan || 'free'), 'rgba(255,255,255,.08)')} <span style="color:var(--mute);font-size:12px">code ${e(g.r.ref_code || '–')}</span><span style="margin-left:auto">${g.paying}/4 paying${g.pro ? ' · ' + g.pro + ' on Pro' : ''} · ${g.kids.length} joined</span>${g.r.ref_grant_plan ? pill('FREE ' + e(String(g.r.ref_grant_plan).toUpperCase()) + (g.r.ref_grant_until ? ' until ' + e(new Date(g.r.ref_grant_until).toLocaleDateString()) : ''), 'rgba(63,185,122,.22);color:#3fb97a') : ''}</summary>
          <div class="rr-wrap" style="margin-top:8px"><table class="rr-tbl"><thead><tr><th>Referred member</th><th>Plan</th><th>Paying</th><th>Plan ends</th><th>Joined</th></tr></thead><tbody>${g.kids.map(k => `<tr><td>${e(nm(k))}</td><td>${e(k.plan || 'free')}</td><td>${act(k) ? '✅ yes' : (k.plan === 'free' || !k.plan ? 'no (free)' : /^USDT/.test(k.plan_note || '') ? 'lapsed' : 'gifted, not counted')}</td><td>${k.plan_until ? e(new Date(k.plan_until).toLocaleDateString()) : '–'}</td><td>${e(new Date(k.created_at).toLocaleDateString())}</td></tr>`).join('')}</tbody></table></div></details>`).join('') : '<p class="calendar-note" style="margin:0">Nobody has joined through a referral link yet.</p>'}</div>`;
    } }catch(err){}
  const [pay, ord] = await Promise.all([api('/rest/v1/ttm_payments?select=*&order=seen_at.desc&limit=300'), api('/rest/v1/ttm_orders?select=id,user_id,plan,term,amount,status,created_at,paid_at&order=created_at.desc&limit=200')]); await paidLoad();
  const omem = {}; { const ids = [...new Set((ord.json || []).map(x => x.user_id).concat((pay.json || []).map(x => x.user_id), Object.keys(PAIDM)).filter(Boolean))]; if(ids.length){ const mq = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle&id=in.(' + ids.join(',') + ')'); (mq.json || []).forEach(m => { omem[m.id] = m; }); } }
  const un = (pay.json || []).filter(x => x.status === 'unmatched'), done = (pay.json || []).filter(x => x.status !== 'unmatched').slice(0, 8);
  const ends = sl.ends ? new Date(sl.ends) : null, loc = ends ? new Date(ends - ends.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '', st = sl.starts ? new Date(sl.starts) : null, locS = st ? new Date(st - st.getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '', nowD = new Date(), sstat = !sl.on ? 'Off' : st && st > nowD ? 'Scheduled: starts ' + st.toLocaleString() : ends && ends < nowD ? 'Ended' : 'Live now';
  box.innerHTML = `<div class="rr-card"><h3>Billing</h3>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin-bottom:10px">
      <label style="font-size:12px;color:var(--mute)">Premium / month (USDT)<br>${inp('bPrem', c.premium)}</label><label style="font-size:12px;color:var(--mute)">Pro / month (USDT)<br>${inp('bPro', c.pro)}</label><label style="font-size:12px;color:var(--mute)">Yearly = monthly ×<br>${inp('bYm', c.year_months, 70)}</label><label style="font-size:12px;color:var(--mute)">Order window (min)<br>${inp('bMin', c.order_minutes, 70)}</label></div>
    <label style="font-size:12px;color:var(--mute)">USDT (TRC20) deposit address<br>${inp('bAddr', c.address, 380)}</label>
    <h3 class="adm-sub" style="font-size:15px">TTM LENS access</h3>
    <label class="adm-sw"><span><b>Release referral links to members</b><small>Off = members see "Coming next week" instead of their link. You always see yours.</small></span><input type="checkbox" class="pf-sw" id="bRefOpen" ${c.ref_open ? 'checked' : ''}></label>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end"><label style="font-size:12px;color:var(--mute)">Standard / year (USDT)<br>${inp('bLPrice', c.lens_price == null ? 500 : c.lens_price, 90)}</label><label style="font-size:12px;color:var(--mute)">Premium members / year<br>${inp('bLPrem', c.lens_price_premium == null ? 350 : c.lens_price_premium, 90)}</label><label style="font-size:12px;color:var(--mute)">Pro members / year<br>${inp('bLPro', c.lens_price_pro == null ? 200 : c.lens_price_pro, 90)}</label></div><p class="calendar-note" style="margin:6px 0 0">Members who buy a LENS pass get LENS for 12 months. Premium and Pro members see their own lower price; Free members only see the standard price.</p>
    <h3 class="adm-sub" style="font-size:15px">Bundle special: plan + TTM LENS <span style="font-size:12px;font-weight:600;color:var(--gold2);margin-left:6px">${bsOn ? 'ON' : 'off'}</span></h3>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end"><label style="font-size:12px;color:var(--mute)">Name<br>${inp('bBName', bd.name, 170)}</label><label style="font-size:12px;color:var(--mute)">Premium + LENS / year (USDT)<br>${inp('bBPrem', bd.premium, 90)}</label><label style="font-size:12px;color:var(--mute)">Pro + LENS / year (USDT)<br>${inp('bBPro', bd.pro, 90)}</label><label style="font-size:12px;color:var(--mute)">Spots (empty = unlimited)<br>${inp('bBLim', bd.limit, 70)}</label><label style="font-size:12px;color:var(--mute)">Ends (your time, empty = no end)<br><input id="bBEnd" type="datetime-local" value="${bdEnd}" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit"></label><span class="adm-sws"><label class="adm-chip"><input type="checkbox" class="pf-sw" id="bBOn" ${bsOn ? 'checked' : ''}> <b>Bundle is on</b></label><label class="adm-chip"><input type="checkbox" class="pf-sw" id="bBReset"> Restart the count on save</label></span></div><p class="calendar-note" style="margin:6px 0 0"><b>${BLEFT && BLEFT.limit != null ? BLEFT.sold + ' sold, ' + BLEFT.left + ' left of ' + BLEFT.limit : (BLEFT ? BLEFT.sold + ' sold so far (no limit set)' : '')}</b>. Members see a live "only N left" countdown and the bundle closes by itself at zero. Spots held by an unpaid order count for its payment window, so it cannot be oversold. Yearly only. Members who pay get 12 months of the plan and a 12 month LENS pass together. It sits beside the normal prices, so it does not touch the sale below. Run supabase/bundle.sql once before switching it on.</p>
    <h3 class="adm-sub" style="font-size:15px">Price ramp: daily price rise <span style="font-size:12px;font-weight:600;color:var(--gold2);margin-left:6px">${rp.on ? (new Date(rp.starts) > new Date() ? 'Scheduled' : 'LIVE') : 'off'}</span></h3>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin-bottom:8px"><label style="font-size:12px;color:var(--mute)">Starts (your time)<br><input id="bRStart" type="datetime-local" value="${rpLoc(rp.starts)}" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit"></label><label style="font-size:12px;color:var(--mute)">Full price reached on (your time)<br><input id="bREnd" type="datetime-local" value="${rpLoc(rp.ends)}" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit"></label><span class="adm-sws"><label class="adm-chip"><input type="checkbox" class="pf-sw" id="bROn" ${rp.on ? 'checked' : ''}> <b>Ramp is on</b></label><label class="adm-chip"><input type="checkbox" class="pf-sw" id="bRLens" ${rp.lens ? 'checked' : ''}> Plans include TTM LENS</label></span></div>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end;margin-bottom:6px">${[['premium_month', 'Premium / month'], ['premium_year', 'Premium / year'], ['pro_month', 'Pro / month'], ['pro_year', 'Pro / year']].map(q => `<label style="font-size:12px;color:var(--mute)">${q[1]}: start price<br>${inp('bRF_' + q[0], rpT[q[0]], 90)}</label><label style="font-size:12px;color:var(--mute)">full price<br>${inp('bRP_' + q[0], rpF[q[0]], 90)}</label>`).join('<span style="width:10px"></span>')}</div>
    <p class="calendar-note" style="margin:6px 0 0">${rp.on && rampPrice ? 'Today: ' + ['premium', 'pro'].map(pl => ['month', 'year'].map(t => { const z = rampPrice(pl, t); return z ? pname(pl) + ' ' + (t === 'year' ? 'yearly' : 'monthly') + ' <b>' + money(z.now) + '</b>' : ''; }).join(', ')).join(' · ') + '. ' : ''}Each Sydney day the price steps up evenly from the start price to the full price, then holds at full. Start price = the promo price you are leaving. The first day is already one step up. When the ramp is on, the bundle special and the old "+120% on 1 Feb" founding rise stop, and sales still apply on top. Run supabase/price_ramp.sql once before switching it on. Prices must also be saved here: members and the payment checker both read these numbers.</p>
    <h3 class="adm-sub" style="font-size:15px">Sale <span style="font-size:12px;font-weight:600;color:var(--gold2);margin-left:6px">${e(sstat)}</span></h3>
    <div style="display:flex;gap:14px;flex-wrap:wrap;align-items:flex-end"><label style="font-size:12px;color:var(--mute)">Name (shown on the banner)<br>${inp('bSName', sl.name, 190)}</label><label style="font-size:12px;color:var(--mute)">% off<br>${inp('bSPct', sl.pct, 60)}</label><label style="font-size:12px;color:var(--mute)">Starts (your time, leave empty = now)<br><input id="bSStart" type="datetime-local" value="${locS}" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit"></label><label style="font-size:12px;color:var(--mute)">Ends (your time)<br><input id="bSEnd" type="datetime-local" value="${loc}" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit"></label><span class="adm-sws"><label class="adm-chip"><input type="checkbox" class="pf-sw" id="bSOn" ${sl.on ? 'checked' : ''}> <b>Sale is on</b></label></span></div>
    <div class="rr-acts" style="margin-top:14px"><button class="rr-btn" id="bSave">Save billing</button><span id="bMsg" class="calendar-note"></span></div>
    <div class="calendar-note" style="margin-top:8px">Tick Sale is on and set a start to schedule it in advance: nothing shows until the start time, then the banner and prices switch on by themselves, and switch off at the end. Sale prices apply to monthly and yearly. Members always pay the sale price shown on the Pay screen minus a few cents (that is how we tell payments apart), never more.</div></div>
    ${refHtml}
    <div class="rr-card"><h3>Unmatched USDT payments (${un.length})</h3>${un.length ? `<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>When</th><th>Amount</th><th>From</th><th>Who might this be?</th><th>Give to member</th><th></th></tr></thead><tbody>${un.map(x => { const who = m => { const q = omem[m] || {}; return (q.tg_handle ? '@' + String(q.tg_handle).replace(/^@/, '') + ' · ' : '') + (q.email || m); }, prev = (pay.json || []).find(z => z.user_id && z.from_addr && z.from_addr === x.from_addr), tx = new Date(x.tx_time).getTime(), near = (ord.json || []).filter(o => o.status !== 'paid' && Math.abs(o.amount - x.amount) <= Math.max(1, x.amount * 0.05) && tx >= new Date(o.created_at).getTime() - 36e5 && tx <= new Date(o.created_at).getTime() + 7 * 864e5).sort((a, b) => Math.abs(a.amount - x.amount) - Math.abs(b.amount - x.amount)).slice(0, 3), hint = (prev ? `<div><b style="color:#3fb97a">Same wallet as ${e(who(prev.user_id))}</b></div>` : '') + near.map(o => `<div>${e(who(o.user_id))} <span class="ins-sub">${e(pname(o.plan))} ${o.term === 'year' ? 'yearly' : 'monthly'} · ordered ${money(o.amount)} (${e(o.status)})</span></div>`).join(''); return `<tr><td>${e(new Date(x.tx_time).toLocaleString())}</td><td><b>${money(x.amount)}</b></td><td style="font-size:11px;word-break:break-all">${e(String(x.from_addr || '').slice(0, 12))}…</td><td style="font-size:12px">${hint || '<span class="ins-sub">No matching order or known wallet. A deposit has no name on it, so check the amount and time against the member.</span>'}</td><td><input data-ae="${e(x.txid)}" placeholder="member email" style="width:170px;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:6px 8px;font:inherit"> <select data-ap2="${e(x.txid)}"><option value="premium">Premium</option><option value="pro">Pro</option></select> <select data-at2="${e(x.txid)}"><option value="month">Monthly</option><option value="year">Yearly</option></select></td><td><button class="rr-btn sm" data-aas="${e(x.txid)}">Give access</button> <button class="rr-btn sm ghost" data-aig="${e(x.txid)}">Ignore</button></td></tr>`; }).join('')}</tbody></table></div>` : '<p style="margin:0;color:var(--mute)">None. Every deposit so far matched an order.</p>'}</div>
    ${revHtml(await revProfs())}
    <div class="rr-card"><h3>Who has paid (${Object.keys(PAIDM).length})</h3><p class="calendar-note" style="margin:0 0 8px">Total received so far: <b>${money(Object.keys(PAIDM).reduce((q, k) => q + PAIDM[k].total, 0))} USDT</b>. Counts paid orders and deposits you assigned by hand. Gifts and giveaways are not payments, so they are not listed.</p>${Object.keys(PAIDM).length ? `<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Member</th><th>What they bought</th><th>Total paid</th><th>Payments</th><th>Last paid</th></tr></thead><tbody>${Object.keys(PAIDM).sort((a, b) => new Date(PAIDM[b].last) - new Date(PAIDM[a].last)).map(k => { const q = omem[k] || {}, x = PAIDM[k]; return `<tr><td>${e((q.tg_handle ? '@' + String(q.tg_handle).replace(/^@/, '') + ' · ' : '') + (q.email || k))}</td><td>${e(x.what.join(', '))}</td><td><b>${money(x.total)}</b></td><td>${x.n}</td><td>${e(new Date(x.last).toLocaleString())}</td></tr>`; }).join('')}</tbody></table></div>` : '<p style="margin:0;color:var(--mute)">Nobody has paid yet.</p>'}</div>
    <div class="rr-card"><h3>Recent orders and deposits</h3><p class="calendar-note" style="margin:0 0 8px"><b>Open</b> = the member pressed "Pay with USDT" and was given an amount and address, but no money has arrived. It is not a purchase. It turns <b>paid</b> when the deposit is matched, or <b>expired</b> after the order window.</p><div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Created</th><th>Member</th><th>Plan</th><th>Amount</th><th>Status</th><th>Paid</th></tr></thead><tbody>${(ord.json || []).slice(0, 15).map(x => { const m = omem[x.user_id] || {}, who = (m.tg_handle ? '@' + String(m.tg_handle).replace(/^@/, '') : '') + (m.email ? (m.tg_handle ? ' · ' : '') + m.email : '') || x.user_id, col = x.status === 'paid' ? '#3fb97a' : x.status === 'open' ? 'var(--gold2)' : 'var(--mute)'; return `<tr><td>${e(new Date(x.created_at).toLocaleString())}</td><td>${e(who)}</td><td>${e(pname(x.plan))}${x.bundle ? ' + LENS' : ''} · ${x.term === 'year' ? 'yearly' : 'monthly'}</td><td>${money(x.amount)}</td><td style="color:${col};font-weight:700">${x.status === 'open' ? 'open (not paid)' : e(x.status)}</td><td>${x.paid_at ? e(new Date(x.paid_at).toLocaleString()) : '–'}</td></tr>`; }).join('') || '<tr><td colspan="6" style="color:var(--mute)">No orders yet.</td></tr>'}</tbody></table></div>${done.length ? `<div class="calendar-note" style="margin-top:8px">Latest deposits: ${done.map(x => `${money(x.amount)} (${e(x.status)})`).join(' · ')}</div>` : ''}</div>`;
}
document.addEventListener('click', async ev => {
  const t = ev.target.closest && ev.target.closest('#bSave,[data-aas],[data-aig],#lensImp,[data-lens]'); if(!t) return;
  if(t.id === 'lensImp'){ const rows = ($('lensCsv').value || '').split(/\r?\n/).map(l => l.split(/[,;\t]/).map(z => z.trim())).filter(a => a[0] && /\d/.test(a[0])).map(a => ({uid: a[0], volume: parseFloat(String(a[1] || '0').replace(/[^0-9.\-]/g, '')) || 0})); if(!rows.length){ $('lensImpMsg').textContent = 'Nothing to import.'; return; } t.disabled = true; const r = await api('/rest/v1/rpc/ttm_lens_import', {method: 'POST', body: JSON.stringify({p_rows: rows})}); t.disabled = false; $('lensImpMsg').textContent = r.ok ? 'Imported ' + r.json.imported + ' rows. Newly switched on: ' + r.json.approved + '.' : ((r.json && r.json.message) || 'Could not import. Run supabase/payments.sql first.'); if(r.ok) setTimeout(billAdminLoad, 1500); return; }
  if(t.dataset.lens){ const [a, id] = t.dataset.lens.split(':'); const r = await api('/rest/v1/rpc/ttm_lens_admin', {method: 'POST', body: JSON.stringify({p_user: id, p_action: a})}); if(r.ok) billAdminLoad(); else alert((r.json && r.json.message) || 'Could not update.'); return; }
  if(t.id === 'bSave'){
    const v = id => $(id).value.trim(), num = (id, d) => { const n = parseFloat(v(id)); return isFinite(n) ? n : d; };
    const cfg = Object.assign({}, BILL || {}, {ref_open: !!($('bRefOpen') && $('bRefOpen').checked)}, {lens_price: num('bLPrice', 500), lens_price_premium: num('bLPrem', 350), lens_price_pro: num('bLPro', 200)}, {premium: num('bPrem', 19.95), pro: num('bPro', 65), year_months: num('bYm', 10), order_minutes: Math.max(15, Math.round(num('bMin', 60))), address: v('bAddr'), bundle: {on: $('bBOn').checked, name: v('bBName'), premium: num('bBPrem', 0), pro: num('bBPro', 0), limit: v('bBLim') === '' ? null : Math.max(0, Math.round(num('bBLim', 0))), since: $('bBReset').checked || !((BILL || {}).bundle || {}).since ? new Date().toISOString() : BILL.bundle.since, starts: null, ends: $('bBEnd').value ? new Date($('bBEnd').value).toISOString() : null}, ramp: (() => { const o = {on: $('bROn').checked, lens: $('bRLens').checked, starts: $('bRStart').value ? new Date($('bRStart').value).toISOString() : null, ends: $('bREnd').value ? new Date($('bREnd').value).toISOString() : null, full: {}, from: {}}; ['premium_month', 'premium_year', 'pro_month', 'pro_year'].forEach(k => { const f = parseFloat(v('bRP_' + k)), t = parseFloat(v('bRF_' + k)); if(isFinite(f)) o.full[k] = f; if(isFinite(t)) o.from[k] = t; }); return o; })(), sale: {on: $('bSOn').checked, name: v('bSName'), pct: Math.min(90, Math.max(0, num('bSPct', 0))), starts: $('bSStart').value ? new Date($('bSStart').value).toISOString() : null, ends: $('bSEnd').value ? new Date($('bSEnd').value).toISOString() : null}});
    if(cfg.sale.starts && cfg.sale.ends && new Date(cfg.sale.ends) <= new Date(cfg.sale.starts)){ $('bMsg').textContent = 'The end must be after the start.'; return; }
    if(cfg.ramp.on && (!cfg.ramp.starts || !cfg.ramp.ends || new Date(cfg.ramp.ends) <= new Date(cfg.ramp.starts))){ $('bMsg').textContent = 'Price ramp: set a start and an end, and the end must be after the start.'; return; }
    if(cfg.ramp.on && ['premium_month', 'premium_year', 'pro_month', 'pro_year'].some(k => !(cfg.ramp.full[k] > 0) || !(cfg.ramp.from[k] > 0))){ $('bMsg').textContent = 'Price ramp: fill in a start price and a full price for all four.'; return; }
    if(!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(cfg.address)){ $('bMsg').textContent = 'That does not look like a TRON address (starts with T, 34 characters).'; return; }
    const r = await api('/rest/v1/ttm_billing?id=eq.main', {method: 'PATCH', body: JSON.stringify({cfg, updated_at: new Date().toISOString()})}); $('bMsg').textContent = r.ok ? 'Saved.' : 'Could not save.'; if(r.ok){ BILL = cfg; try{ const bl = await api('/rest/v1/rpc/ttm_bundle_left', {method: 'POST', body: '{}'}); if(bl.ok && bl.json) BLEFT = bl.json; }catch(err){} try{ saleBanner(); bundleBanner(); }catch(err){} }
  } else if(t.dataset.aas){
    const id = t.dataset.aas, em = document.querySelector(`[data-ae="${id}"]`).value.trim(); if(!em){ alert('Type the member email first.'); return; }
    const r = await api('/rest/v1/rpc/ttm_admin_assign_payment', {method: 'POST', body: JSON.stringify({p_txid: id, p_email: em, p_plan: document.querySelector(`[data-ap2="${id}"]`).value, p_term: document.querySelector(`[data-at2="${id}"]`).value})});
    if(!r.ok){ alert((r.json && r.json.message) || 'Could not assign.'); return; } billAdminLoad();
  } else if(t.dataset.aig){ const r = await api('/rest/v1/rpc/ttm_admin_ignore_payment', {method: 'POST', body: JSON.stringify({p_txid: t.dataset.aig})}); if(r.ok) billAdminLoad(); }
});

// ---------- X name (stored in the tg_handle column)
const FBSQL = `-- TTM: X name on accounts + beta tester feedback. Safe to run more than once.

-- 1. X name on each profile (people set it through a function, never directly)
alter table public.ttm_profiles add column if not exists tg_handle text;

create or replace function public.ttm_set_tg(p_handle text) returns void
language sql security definer set search_path = public as $$
  update public.ttm_profiles
     set tg_handle = nullif(left(regexp_replace(coalesce(p_handle,''), '[^A-Za-z0-9_]', '', 'g'), 32), '')
   where id = auth.uid();
$$;
grant execute on function public.ttm_set_tg(text) to authenticated;

-- 2. Beta testers (profiles with beta = true) and admins
alter table public.ttm_profiles add column if not exists beta boolean not null default false;

create or replace function public.ttm_is_tester() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select beta or is_admin from public.ttm_profiles where id = auth.uid()), false)
$$;
grant execute on function public.ttm_is_tester() to authenticated;

-- 3. Feedback from beta sections: message, read tick and reply from you
create table if not exists public.ttm_feedback (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  section     text not null,
  who         text,
  message     text not null check (char_length(message) between 1 and 4000),
  created_at  timestamptz not null default now(),
  read_at     timestamptz,
  reply       text,
  replied_at  timestamptz
);
create index if not exists ttm_feedback_section_idx on public.ttm_feedback (section, created_at);
alter table public.ttm_feedback enable row level security;

drop policy if exists p_fb_sel on public.ttm_feedback;
create policy p_fb_sel on public.ttm_feedback for select
  using (user_id = auth.uid() or public.ttm_is_tester());
drop policy if exists p_fb_ins on public.ttm_feedback;
create policy p_fb_ins on public.ttm_feedback for insert
  with check (user_id = auth.uid() and public.ttm_is_tester());
drop policy if exists p_fb_upd on public.ttm_feedback;
create policy p_fb_upd on public.ttm_feedback for update
  using (public.ttm_is_admin()) with check (public.ttm_is_admin());
drop policy if exists p_fb_del on public.ttm_feedback;
create policy p_fb_del on public.ttm_feedback for delete
  using (public.ttm_is_admin());

grant select, insert, update, delete on public.ttm_feedback to authenticated;
`;
const tgPick = v => tgClean(v);
const tgTTM = v => /ttm/.test(String(v || '').toLowerCase().replace(/[^a-z]/g, ''));
const refKeep = () => { try{ const v = String(($('authRef') || {}).value || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); if(v) localStorage.setItem('ttm_ref', v); }catch(err){} };
const tgClean = v => String(v || '').trim().replace(/^@+/, '').replace(/[^A-Za-z0-9_]/g, '').slice(0, 32);
let TGERR = '';
async function tgSave(h){ TGERR = ''; if(h && tgTTM(h) && !(PROF && PROF.is_admin) && !(USER && /^gro-coaching@outlook\.com$/i.test(USER.email || ''))){ TGERR = 'Names with TTM in them are kept for the TTM team. Please pick another name.'; return false; } const r = await api('/rest/v1/rpc/ttm_set_tg', {method: 'POST', body: JSON.stringify({p_handle: h})}); if(r.ok && PROF) PROF.tg_handle = h || null;
  if(!r.ok){ const m = JSON.stringify(r.json || ''); TGERR = /name_ttm/.test(m) ? 'Names with TTM in them are kept for the TTM team. Please pick another name.' : /name_taken/.test(m) ? 'That name is already taken. Please pick another one.' : ''; }
  return r.ok; }
function nameShow(msg){
  const ex = $('ttmNameGate'); if(ex){ const n0 = $('tgGateNote'); if(n0 && msg) n0.textContent = msg; return; }
  const d = document.createElement('div'); d.id = 'ttmNameGate';
  d.style.cssText = 'position:fixed;inset:0;z-index:9400;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  d.innerHTML = `<div style="max-width:460px;width:100%;background:var(--card,#16161a);border:1px solid var(--gold,#e8b038);border-radius:16px;padding:24px;color:var(--text,#e8e6e1);font-size:14.5px;line-height:1.55;box-shadow:0 20px 60px rgba(0,0,0,.7)"><div style="font-weight:800;letter-spacing:.14em;font-size:11px;color:var(--mute,#9a978f);margin-bottom:6px">TRADE THE MOVE</div><h3 style="margin:0 0 8px">What should we call you?</h3><p style="margin:0 0 12px">Everyone in TTM uses a name, shown in the chat, on trade cards and at the top of the terminal. Use your X name, or whatever you want to be known as. Your email stays private.</p><input id="tgGateIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@yourname" maxlength="33" style="width:100%;box-sizing:border-box"><small style="display:block;margin:4px 0 0;color:var(--mute,#9a978f)">Letters, numbers and _ only. You can change it later in your Account card.</small><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button class="ttm-btn" id="tgGateSave">Save and continue</button><button class="ttm-btn ghost" id="tgGateOut">Sign out</button></div><p id="tgGateNote" style="margin:10px 0 0;font-size:13px;color:#e0554d"></p></div>`;
  document.body.appendChild(d); const n = $('tgGateNote'); if(n && msg) n.textContent = msg; const i = $('tgGateIn'); if(i){ i.addEventListener('keydown', ev => { if(ev.key === 'Enter'){ const b = $('tgGateSave'); if(b) b.click(); } }); setTimeout(() => { try{ i.focus(); }catch(err){} }, 50); }
}
async function tgInit(){
  if(!USER || !PROF || !('tg_handle' in PROF) || PROF.tg_handle) return;
  const pend = ls('ttm_tg_pending', ''); if(pend){ const okp = await tgSave(pend); try{ localStorage.removeItem('ttm_tg_pending'); }catch(err){} if(okp){ ui(); return; } nameShow(TGERR); return; }
  nameShow('');
}
document.addEventListener('click', async ev => { const t = ev.target; if(!t || !t.id) return;
  if(t.id === 'tgGateOut'){ try{ await api('/auth/v1/logout', {method: 'POST'}); }catch(err){} try{ localStorage.removeItem(AK); localStorage.removeItem(SYNCK); }catch(err){} location.reload(); }
  else if(t.id === 'tgGateSave'){ const h = tgClean(($('tgGateIn') || {}).value), n = $('tgGateNote'); if(!h){ n.textContent = 'Please type the name you want to be known as in TTM.'; return; } t.disabled = true; n.textContent = 'Saving\u2026'; if(await tgSave(h)){ const g = $('ttmNameGate'); if(g) g.remove(); ui(); } else { t.disabled = false; n.textContent = TGERR || 'Could not save it yet. Please try again.'; } }
  else if(t.id === 'memPush'){ const n = $('memPushNote'); t.disabled = true; n.textContent = 'Working…'; const was = t.textContent === 'Turn off'; let er = ''; try{ if(was) await pushOff(); else er = await pushOn(); }catch(err){ er = 'Could not set up alerts on this device.'; } t.disabled = false; if(er){ n.textContent = er; } else { t.textContent = was ? 'Turn on' : 'Turn off'; n.textContent = was ? 'Off.' : 'On for this phone.'; } }
  else if(t.id === 'secScan'){ const n = $('secNote'), o = $('secOut'); if(n) n.textContent = 'Scanning\u2026'; const r = await api('/rest/v1/rpc/ttm_security_scan', {method: 'POST', body: '{}'});
    if(!r.ok || !r.json){ if(n) n.textContent = 'The scan is not switched on yet. Run supabase/security_hardening.sql first.'; return; } const fl = r.json.flagged || []; window.__secIds = fl.map(x => x.id);
    if(n) n.textContent = 'Scanned ' + r.json.scanned + ' accounts, ' + fl.length + ' flagged.';
    if(o) o.innerHTML = fl.length ? '<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Email</th><th>Joined</th><th>Plan</th><th>Why it was flagged</th></tr></thead><tbody>' + fl.map(x => '<tr><td>' + e(x.email) + '</td><td>' + e(new Date(x.created_at).toLocaleString()) + '</td><td>' + e(x.plan) + '</td><td style="white-space:normal">' + (x.why || []).map(w => e(w)).join('<br>') + '</td></tr>').join('') + '</tbody></table></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="rr-btn ghost sm" id="secCopy">Copy delete SQL for these</button></div><p class="calendar-note" style="margin:8px 0 0">Check the list first: a flag is a hint, not proof. The delete SQL is for the Supabase SQL editor and cannot be undone.</p>' : '<p class="calendar-note">Nothing looks suspicious.</p>'; }
  else if(t.id === 'secCopy'){ const ids = (window.__secIds || []).filter(x => /^[0-9a-f-]{36}$/i.test(x)); if(!ids.length) return; const sql = "delete from auth.users where id in (\n  " + ids.map(x => "'" + x + "'").join(",\n  ") + "\n);"; try{ await navigator.clipboard.writeText(sql); t.textContent = 'Copied. Paste it into the Supabase SQL editor.'; }catch(err){ window.prompt('Copy this SQL:', sql); } }
  else if(t.id === 'memTgSave'){ const h = tgClean(($('memTgIn') || {}).value), n = $('memTgNote'); n.textContent = 'Saving…'; if(await tgSave(h)){ n.textContent = 'Saved.'; ui(); } else n.textContent = TGERR || 'Could not save.'; }
});

// ---------- beta sections: badge for testers, feedback thread, admin inbox
let FB = {rows: [], at: 0, err: false};
const FBL = k => { const c = CAT.find(x => x[0] === k); return c ? c[1] : k; };
const isTester = () => !!(USER && PROF && (PROF.beta || PROF.team || PROF.is_admin));
const betaKey = key => { const a = SET.access[key]; if(!(on() && SET.charging && a && a.indexOf('beta') >= 0)) return false; if(PROF && PROF.is_admin) return true; return !!(PROF && PROF.beta && a.indexOf(PROF.plan) < 0 && a.indexOf('free') < 0); };
async function fbLoad(force){
  if(!isTester() || !on()) return; if(!force && Date.now() - FB.at < 20000) return; FB.at = Date.now();
  const r = await api('/rest/v1/ttm_feedback?select=*&order=created_at.asc&limit=1000');
  if(r.ok && Array.isArray(r.json)){ FB.rows = r.json; FB.err = false; } else FB.err = PROF && PROF.is_admin;
  fbPaint();
}
const fbDate = d => new Date(d).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
function fbThread(key){
  const rows = FB.rows.filter(r => r.section === key);
  return rows.length ? rows.map(r => `<div class="fb-m"><div class="fb-h"><b>${e(r.who || 'Tester')}</b> · ${fbDate(r.created_at)}${USER && r.user_id === USER.id ? ' · <span style="color:var(--gold2)">you</span>' : ''}${r.read_at ? ' · <span style="color:#3fb47a">✓ read by TTM</span>' : ''}</div><div>${e(r.message)}</div>${r.reply ? `<div class="fb-r"><div class="fb-h"><b style="color:var(--gold2)">TTM replied</b> · ${fbDate(r.replied_at || r.created_at)}</div><div>${e(r.reply)}</div></div>` : ''}</div>`).join('') : '<p class="calendar-note" style="margin:0 0 10px">No feedback yet. Be the first.</p>';
}
function fbPaint(){
  document.querySelectorAll('.beta-fb').forEach(b => { const key = b.dataset.fbk, box = b.querySelector('.fb-list'); if(box){ box.innerHTML = fbThread(key); box.scrollTop = box.scrollHeight; } });
  const ad = $('fbAdmin'); if(ad && !Array.from(ad.querySelectorAll('[data-fbrt]')).some(i => i.value)) ad.outerHTML = fbAdminHtml();
}
function betaMark(sec, key, wrap, show){
  let bd = sec.querySelector('.beta-badge'), pn = wrap.querySelector(':scope > .beta-fb');
  document.querySelectorAll(`a[href="#${sec.id}"]`).forEach(a => { if(show) a.setAttribute('data-bt', '1'); else a.removeAttribute('data-bt'); });
  if(!show){ if(bd) bd.remove(); if(pn) pn.remove(); return; }
  if(!bd){ const tg = sec.querySelector('.tag'); if(tg){ bd = document.createElement('span'); bd.className = 'beta-badge'; bd.textContent = 'BETA'; tg.insertAdjacentElement('afterend', bd); } }
  if(!pn){ pn = document.createElement('div'); pn.className = 'beta-fb'; pn.dataset.fbk = key; const title = (sec.querySelector('.tag') || sec.querySelector('h2') || {}).textContent || 'This section';
    pn.innerHTML = `<h3>Beta feedback</h3><p class="calendar-note" style="margin:0 0 10px">${e(title)} is in beta testing. Tell TTM what works, what breaks and what you would change. Everyone testing this section can see this thread, and TTM's replies show here.</p><div class="fb-list"></div><textarea class="fb-in" rows="3" maxlength="4000" placeholder="Your feedback…"></textarea><div class="rr-acts" style="margin:8px 0 0;align-items:center"><button class="rr-btn sm" data-fbsend="${e(key)}">Send feedback</button><span class="calendar-note fb-note"></span></div>`; wrap.appendChild(pn); fbPaint(); fbLoad(false); }
}
function fbAdminHtml(){
  const rows = FB.rows.slice().reverse(), un = rows.filter(r => !r.read_at).length;
  return `<div class="rr-card" id="fbAdmin"><h3>Beta feedback ${un ? `<span class="rr-pill open">${un} unread</span>` : ''}</h3>${FB.err ? '<p class="calendar-note" style="margin:0">Feedback is not set up yet; run the database step below.</p>' : !rows.length ? '<p class="calendar-note" style="margin:0">Nothing yet. When a beta tester sends feedback from a beta section it appears here.</p>' : rows.map(r => `<div class="fb-m"><div class="fb-h"><b>${e(r.who || 'Tester')}</b> · ${e(FBL(r.section))} · ${fbDate(r.created_at)} <label style="margin-left:8px;cursor:pointer"><input type="checkbox" data-fbread="${r.id}" ${r.read_at ? 'checked' : ''} style="width:auto"> read</label> <button class="rr-btn ghost sm" data-fbdel="${r.id}" style="padding:2px 8px;border-color:#e0554d;color:#e0554d">Delete</button></div><div>${e(r.message)}</div>${r.reply ? `<div class="fb-r"><div class="fb-h"><b style="color:var(--gold2)">Your reply</b> · ${fbDate(r.replied_at || r.created_at)}</div><div>${e(r.reply)}</div></div>` : ''}<div style="display:flex;gap:8px;margin-top:8px"><input data-fbrt="${r.id}" placeholder="${r.reply ? 'Change your reply…' : 'Reply to this tester…'}" style="flex:1;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 10px;font:inherit"><button class="rr-btn sm" data-fbreply="${r.id}">Reply</button></div></div>`).join('')}</div>`;
}
document.addEventListener('click', async ev => { const t = ev.target.closest ? ev.target.closest('button') : null; if(!t || !t.dataset) return;
  if(t.dataset.fbsend){ const box = t.closest('.beta-fb'), ta = box.querySelector('.fb-in'), n = box.querySelector('.fb-note'), msg = ta.value.trim(); if(!msg){ n.textContent = 'Write something first.'; return; }
    t.disabled = true; n.textContent = 'Sending…'; const r = await api('/rest/v1/ttm_feedback', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({user_id: USER.id, section: t.dataset.fbsend, who: PROF.tg_handle ? '@' + PROF.tg_handle : 'Tester', message: msg.slice(0, 4000)})}); t.disabled = false;
    if(r.ok){ ta.value = ''; n.textContent = 'Sent, thank you.'; track('feat', 'beta_feedback'); await fbLoad(true); } else n.textContent = 'Could not send. TTM needs to run the beta database step first.'; }
  else if(t.dataset.fbreply){ const inp = document.querySelector(`[data-fbrt="${t.dataset.fbreply}"]`), v = inp.value.trim(); if(!v) return; t.disabled = true;
    const r = await api(`/rest/v1/ttm_feedback?id=eq.${t.dataset.fbreply}`, {method: 'PATCH', body: JSON.stringify({reply: v.slice(0, 4000), replied_at: new Date().toISOString(), read_at: new Date().toISOString()})}); if(r.ok) await fbLoad(true); else { t.disabled = false; alert('Could not save the reply.'); } }
  else if(t.dataset.fbdel){ if(!confirm('Delete this feedback?')) return; const r = await api(`/rest/v1/ttm_feedback?id=eq.${t.dataset.fbdel}`, {method: 'DELETE'}); if(r.ok) await fbLoad(true); }
});
document.addEventListener('change', async ev => { const t = ev.target; if(!t.dataset || !t.dataset.fbread) return;
  const r = await api(`/rest/v1/ttm_feedback?id=eq.${t.dataset.fbread}`, {method: 'PATCH', body: JSON.stringify({read_at: t.checked ? new Date().toISOString() : null})}); if(!r.ok){ t.checked = !t.checked; alert('Could not save.'); } else { const row = FB.rows.find(x => String(x.id) === t.dataset.fbread); if(row) row.read_at = t.checked ? new Date().toISOString() : null; } });
async function adminUi(auto){ { const b0 = $('admBody'); if(auto && b0 && b0.dataset.done === '1') return; }  // background refreshes must not rebuild the admin page while you are typing
  await fbLoad(true);
  const a = $('admBody'); if(!a || !$('admin').classList.contains('active')) return;
  if(!PROF || !PROF.is_admin){ a.innerHTML = '<div class="rr-card"><p style="margin:0">Admins only.</p></div>'; return; }
  await paidLoad();
  try{ const rr = await api('/rest/v1/ttm_profiles?select=id,ref_paused,ref_code&ref_code=not.is.null&limit=2000'); REFM = {}; if(rr.ok && Array.isArray(rr.json)) rr.json.forEach(x => { REFM[x.id] = x; }); }catch(err){}
  try{ const lr = await api('/rest/v1/ttm_profiles?select=id,lens_until,lens_via&lens_until=not.is.null&limit=1000'); LENSM = {}; if(lr.ok && Array.isArray(lr.json)) lr.json.forEach(x => { LENSM[x.id] = x; }); }catch(err){}
  let r = await api('/rest/v1/ttm_profiles?select=id,email,plan,is_admin,created_at,plan_until,plan_note,beta,team,tg_handle,badges&order=created_at.desc&limit=500'); const hasTeam = r.ok; ADMB = {}; if(r.ok) (r.json || []).forEach(u => { ADMB[u.id] = u.badges || []; }); if(!r.ok) r = await api('/rest/v1/ttm_profiles?select=id,email,plan,is_admin,created_at,plan_until,plan_note,beta,tg_handle&order=created_at.desc&limit=500'); let noTg = false; if(!r.ok){ noTg = true; r = await api('/rest/v1/ttm_profiles?select=id,email,plan,is_admin,created_at,plan_until,plan_note,beta&order=created_at.desc&limit=500'); } let noBeta = false; if(!r.ok){ noBeta = true; r = await api('/rest/v1/ttm_profiles?select=id,email,plan,is_admin,created_at,plan_until,plan_note&order=created_at.desc&limit=500'); } let noTrials = false; if(!r.ok){ noTrials = true; r = await api('/rest/v1/ttm_profiles?select=id,email,plan,is_admin,created_at&order=created_at.desc&limit=500'); } const users = (r.ok && Array.isArray(r.json)) ? r.json : [];
  const rvq = await api('/rest/v1/ttm_profiles?select=id,rooms_view&limit=500'); const hasRV = rvq.ok; ADMR = {}; if(hasRV) (rvq.json || []).forEach(u => { ADMR[u.id] = Array.isArray(u.rooms_view) ? u.rooms_view : null; });
  const sel = (attr, v) => `<select ${attr} style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit">${PLANS.map(p => `<option value="${p[0]}" ${p[0] === v ? 'selected' : ''}>${p[1]}</option>`).join('')}</select>`;
  const cell = (k, p) => `<td class="ac-c ac-${p}" style="text-align:center"><input type="checkbox" class="pf-sw sm" data-ak="${k}" data-ap="${p}" ${(SET.access[k] || []).indexOf(p) >= 0 ? 'checked' : ''}></td>`;
  const gOf = c => { const m = /^(Crypto|TradFi)\s/.exec(c[1]); return m ? m[1] : 'Other'; }, ACG = ['Crypto', 'TradFi', 'Other'], gCount = g => CAT.filter(c => gOf(c) === g).length;
  let _seen = 0; try{ _seen = +localStorage.getItem('ttm_adm_seen') || 0; }catch(_x){}
  if(!window.__admNewFrom) window.__admNewFrom = _seen || (Date.now() - 864e5);   // kept for this visit, so a background refresh does not empty the list; reset when you leave Admin
  const _from = window.__admNewFrom, _t = Date.now(), _nm = users.filter(u => !u.is_admin && u.created_at && new Date(u.created_at).getTime() > _from), _ago = ms => { const m = Math.floor(ms / 6e4); return m < 60 ? Math.max(1, m) + ' min ago' : m < 1440 ? Math.floor(m / 60) + ' h ago' : Math.floor(m / 1440) + ' d ago'; };
  const newCard = `<div class="rr-card" id="admNew"><h3>New members <span class="rr-pill be">${_nm.length}</span></h3><p class="calendar-note" style="margin:0 0 10px">${_seen ? 'Joined since you last checked (' + new Date(_from).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}) + ').' : 'Joined in the last 24 hours.'} This list clears once you have looked at it. Everyone is in the full list further down.</p>${_nm.length ? `<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Joined</th><th>Member</th><th>Plan</th></tr></thead><tbody>${_nm.slice(0, 100).map(u => `<tr><td>${new Date(u.created_at).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})} <small style="color:var(--muted)">(${_ago(_t - new Date(u.created_at).getTime())})</small></td><td>${e(u.tg_handle ? '@' + String(u.tg_handle).replace(/^@/, '') : u.email)}${u.tg_handle ? ' <small style="color:var(--muted)">' + e(u.email) + '</small>' : ''}</td><td>${e(u.plan || 'free')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="calendar-note">No new members.</p>'}</div>`;
  try{ localStorage.setItem('ttm_adm_seen', String(_t)); }catch(_x){}
  a.innerHTML = newCard + `<div class="rr-card"><h3>Switches</h3>
    <label class="adm-sw"><span><b>Plans on</b><small>When off, every section and feature is open to everyone.</small></span><input type="checkbox" class="pf-sw" id="admCharge" ${SET.charging ? 'checked' : ''}></label>
    <label class="adm-sw"><span><b>Collect usage data</b><small>Switch off to pause all tracking instantly (also blocks the database from accepting new events).</small></span><input type="checkbox" class="pf-sw" id="admTrack" ${SET.track ? 'checked' : ''}></label>
    <label class="adm-sw"><span><b>Require sign-in</b><small>Visitors must sign in before anything opens (only applies when plans are on).</small></span><input type="checkbox" class="pf-sw" id="admWall" ${SET.wall ? 'checked' : ''}></label></div>
    <div class="rr-card"><h3>What each plan sees</h3><div class="accf-bar" id="accgBar"><span class="accf-l">Show</span><button type="button" class="accf on" data-accg="all">Everything <b>${CAT.length}</b></button>${ACG.filter(g => gCount(g)).map(g => `<button type="button" class="accf" data-accg="${g}">${g} <b>${gCount(g)}</b></button>`).join('')}</div><div class="accf-bar" id="accfBar"><span class="accf-l">Who has it</span><button type="button" class="accf on" data-accf="all">All <b>${CAT.length}</b></button>${GRID.map(p => `<button type="button" class="accf ac-${p[0]}" data-accf="${p[0]}">${p[1].replace(/ \(.*\)/, '')} <b>${CAT.filter(c => (SET.access[c[0]] || []).indexOf(p[0]) >= 0).length}</b></button>`).join('')}<button type="button" class="accf" data-accf="off">Off for all <b>${CAT.filter(c => !(SET.access[c[0]] || []).some(x => ['free', 'premium', 'pro', 'beta', 'team'].indexOf(x) >= 0)).length}</b></button><span class="accf-n" id="accfN"></span></div><div class="rr-wrap"><table class="rr-tbl acc-grid"><thead><tr><th>Section or feature</th>${GRID.map(p => (p[0] === 'beta' ? '<th class="ac-sp"></th>' : '') + `<th class="ac-c ac-${p[0]}" style="text-align:center">${p[1]}</th>`).join('')}</tr></thead><tbody>${ACG.filter(g => gCount(g)).map(g => `<tr class="accg" data-gh="${g}"><td colspan="${GRID.length + 2}"><span class="accg-a">▾</span> ${g.toUpperCase()} <small>${gCount(g)} sections</small></td></tr>` + CAT.filter(c => gOf(c) === g).map(c => `<tr data-g="${g}"><td>${e(c[1].replace(/^(Crypto|TradFi) · /, ''))}</td>${GRID.map(p => (p[0] === 'beta' ? '<td class="ac-sp"></td>' : '') + cell(c[0], p[0])).join('')}</tr>`).join('')).join('')}</tbody></table></div>
    <div class="rr-acts"><button class="rr-btn sm" id="admSaveSet">Save</button><button class="rr-btn ghost sm" id="admReset">Reset to the planned defaults</button></div><p class="calendar-note" id="admNote" style="margin:8px 0 0">Switch a plan on to give it the section; switch it off everywhere to hide it until it is ready (you, as admin, still see everything). Switching Free on also switches on Premium and Pro, and switching Premium on also switches on Pro; switching Pro off switches the others off. Beta testers: switch a section on under Beta to open it only for members you mark as beta testers (below), whatever their plan. Free means open to everyone, signed in or not. Locks work in the browser, so they hide and block what the page shows; the site is static and its code and data files are public, so real protection for paid content needs that content moved behind the backend. Prices are set in ttm_config.json.</p></div>
    ${noTrials || noBeta ? `<div class="rr-warn y"><b>One database step is missing.</b> In Supabase open SQL Editor, New query, paste the line below and press Run, then refresh this page. ${noTrials ? 'It adds the plan end date and the beta switch.' : 'It adds the beta switch.'}<pre style="white-space:pre-wrap;margin:8px 0 0;user-select:all">alter table public.ttm_profiles add column if not exists plan_until timestamptz, add column if not exists plan_note text, add column if not exists beta boolean not null default false;</pre></div>` : ''}
    <div class="rr-card"><h3>Give people a plan for a limited time</h3><p class="calendar-note" style="margin:0 0 10px">For giveaways, trials or "paid until" dates. Paste the emails of people who have already created an account (one per line). When the time is up they go back to Free on their own. If they pay, set their plan from the Members table below to remove the end date.</p>
      <textarea id="grEmails" rows="4" placeholder="winner1@example.com&#10;winner2@example.com" style="width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"></textarea>
      <div class="rr-acts" style="margin:10px 0 0;align-items:center">${sel('id="grPlan"', 'pro')}<select id="grDays" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit">${[7, 14, 30, 60, 90, 365].map(d => `<option value="${d}" ${d === 30 ? 'selected' : ''}>${d} days</option>`).join('')}</select><input id="grNote" value="giveaway" maxlength="20" style="width:120px;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit" title="A label shown next to the end date"><button class="rr-btn sm" id="grGo">Grant access</button><button class="rr-btn ghost sm" id="grExpire">Revert expired now</button><button class="rr-btn ghost sm" id="grBeta">Make beta testers</button><button class="rr-btn ghost sm" id="grBetaOff">Remove beta</button></div>
      <p class="calendar-note" id="grNote2" style="margin:8px 0 0"></p></div>
    <div class="rr-card"><h3>Give TTM LENS for a limited time</h3><p class="calendar-note" style="margin:0 0 10px">Same idea as the plan giveaway, but for TTM LENS only. Paste the emails of people who already have an account (one per line), pick how long, and press Give. It switches off by itself when the time is up. Someone who already has longer (paid, or a longer gift) is left alone.</p>
      <textarea id="lgEmails" rows="3" placeholder="winner1@example.com&#10;winner2@example.com" style="width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"></textarea>
      <div class="rr-acts" style="margin:10px 0 0;align-items:center"><select id="lgHours" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit">${[[24, '24 hours'], [72, '3 days'], [120, '5 days'], [168, '7 days'], [336, '2 weeks'], [720, '30 days'], [1440, '60 days'], [2160, '90 days'], [8760, '1 year']].map(d => `<option value="${d[0]}" ${d[0] === 168 ? 'selected' : ''}>${d[1]}</option>`).join('')}</select><button class="rr-btn sm" id="lgGo">Give LENS access</button><button class="rr-btn ghost sm" id="lgRevoke">Take back gifted access</button><button class="rr-btn ghost sm" id="lgShow">Who has a gift now</button></div>
      <p class="calendar-note" id="lgNote" style="margin:8px 0 0"></p><div id="lgList"></div></div>
    ${noTg || FB.err ? `<div class="rr-warn y"><b>One database step is missing.</b> In Supabase open SQL Editor, New query, paste this and press Run, then refresh. It adds the X name and the beta feedback box.<pre style="white-space:pre-wrap;margin:8px 0 0;user-select:all;max-height:240px;overflow:auto">${e(FBSQL)}</pre></div>` : ''}
    ${lvAdminHtml()}
    ${gifAdminHtml()}
    ${rmAdminHtml()}
    ${discAdminHtml()}
    ${fbAdminHtml()}
    <div class="rr-card"><h3>Founding Member badge</h3><p class="calendar-note" style="margin:0 0 10px">Gives the <b>Founding Member</b> badge to the first people who signed up. Use the Badges buttons on a member below to add or remove any badge one by one. The TTM badge is automatic for admins.</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><span>First</span><input id="bdgN" type="number" min="1" value="100" style="width:90px"><span>sign-ups</span><button class="rr-btn sm" id="bdgFound">Give Founding Member</button></div><p class="calendar-note" id="bdgNote" style="margin:8px 0 0"></p></div>
    <div class="rr-card"><h3>Team chat rooms</h3><p class="calendar-note" style="margin:0 0 6px">Which chat rooms team members (anyone with a tag) see and get alerts for. This is the default. You can set different rooms for one person in the Members table (Badges column). You always see all three. Ordinary members only see the room for their plan.</p><div class="adm-sws">${['free', 'premium', 'pro'].map(k => `<label class="adm-chip"><input type="checkbox" class="pf-sw" data-rvdef="${k}" ${(SET.teamRooms || ['free', 'premium', 'pro']).indexOf(k) >= 0 ? 'checked' : ''}> ${k[0].toUpperCase() + k.slice(1)}</label>`).join('')}</div></div>
    <div class="rr-card"><h3>Security scan</h3><p class="calendar-note" style="margin:0 0 10px">Looks through every account for ones that seem fake: made-up or throwaway email domains, confirmed instantly without an email link, random-looking names, and bursts of sign-ups. It only lists them. Nothing is deleted. Needs <b>security_hardening.sql</b> to have been run.</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="rr-btn" id="secScan">Run scan</button><span id="secNote" class="calendar-note" style="margin:0"></span></div><div id="secOut" style="margin-top:10px"></div></div>
    <div class="rr-card"><h3>Members (${users.length})</h3><div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Email</th><th>X name</th><th>Joined</th><th>Plan</th><th>Terminal ends</th><th>LENS ends</th><th>Referring</th><th>Paid</th><th>Beta</th><th title="Your own team">Team</th><th title="Shown next to their name in the chat rooms">Badges</th><th></th></tr></thead><tbody>${users.map(u => `<tr><td>${e(u.email)}${u.is_admin ? ' <span class="rr-pill be">admin</span>' : ''}</td><td>${u.tg_handle ? '@' + e(u.tg_handle) : '<span class="ins-sub">—</span>'}</td><td>${new Date(u.created_at).toLocaleDateString()}</td><td>${sel('data-uid="' + u.id + '"', normPlan(u.plan))}</td><td style="white-space:nowrap">${u.plan_until ? endCell(u.plan_until, u.plan_note) : '<span class="ins-sub">no end</span>'}</td><td style="white-space:nowrap">${lensCell(u.id)}</td><td style="white-space:nowrap">${REFM[u.id] ? (REFM[u.id].ref_paused ? '<span style="color:#e0554d">paused</span> <button class="rr-btn ghost sm" data-refp="' + e(u.id) + '" data-to="0">Restore</button>' : '<span class="ins-sub">' + e(REFM[u.id].ref_code) + '</span> <button class="rr-btn ghost sm" data-refp="' + e(u.id) + '" data-to="1">Pause</button>') : '<span class="ins-sub">no link</span>'}</td><td style="white-space:nowrap">${paidCell(u.id)}</td><td style="text-align:center"><input type="checkbox" class="pf-sw sm" data-beta="${u.id}" ${u.beta ? 'checked' : ''}></td><td style="text-align:center"><input type="checkbox" class="pf-sw sm" data-team="${u.id}" ${u.team ? 'checked' : ''}></td><td style="min-width:210px">${u.is_admin ? '<span class="rr-pill be">TTM</span> ' : ''}${BDG.map(b => `<button type="button" class="bdg-chip ${(u.badges || []).indexOf(b[0]) >= 0 ? 'on' : ''}" data-bu="${u.id}" data-bk="${b[0]}" ${hasTeam ? '' : 'disabled title="Run supabase/badges2.sql first"'}>${b[2]}</button>`).join('')}${(!u.is_admin && (u.badges || []).length) ? `<div style="margin-top:5px;font-size:11px;color:var(--mute)">Chat rooms they see: ${['free', 'premium', 'pro'].map(k => { const l = ADMR[u.id] || SET.teamRooms || ['free', 'premium', 'pro']; return `<label style="margin-left:6px;cursor:pointer"><input type="checkbox" class="pf-sw sm" data-rvu="${u.id}" data-rvk="${k}" ${l.indexOf(k) >= 0 ? 'checked' : ''} ${hasRV ? '' : 'disabled'}> ${k}</label>`; }).join('')}${ADMR[u.id] ? '' : ' <i>(team default)</i>'}</div>` : ''}</td><td>${USER && u.id === USER.id ? '' : `<button class="rr-btn ghost sm" data-delu="${e(u.id)}" data-em="${e(u.email)}" style="border-color:#e0554d;color:#e0554d">Delete</button>`}</td></tr>`).join('') || '<tr><td colspan="8" style="color:var(--mute)">No members yet.</td></tr>'}</tbody></table></div></div>
    <div class="rr-card"><h3>Usage insights</h3><p class="calendar-note" style="margin:0 0 10px">An executive summary of what people open and click: trends against the previous period, what is useful and what is not, where visitors are, and charts you can click into.</p><a class="rr-btn" style="text-decoration:none;display:inline-block" href="#insights">Open Insights →</a></div>`;
  lvLoad(); gfLoad(); rmMutesLoad(); discAdminLoad(); billAdminLoad(); try{ accfApply(); }catch(_e){} a.dataset.done = '1';
}

// ---------- Insights page (admin only): #insights
let INS = {days: '7', data: null, busy: false, detail: null};
const BTN = {rrOpen: 'Open trade', rrSave: 'Save as plan', rrXlsx: 'Download Excel', jXlsx: 'Download Excel (tracker)', rrLive: 'Use live price as entry', rrExport: 'Backup JSON', rrImportBtn: 'Restore JSON', tgSave: 'X name save', tgTest: 'X name test', bhTab: 'Bias history tab', rrConfirm: 'Confirm trade result', acctBtn: 'Sign in / account button', admSaveSet: 'Admin save', rrCopy: 'Copy order ticket'};
function uLabel(tg){
  const i = String(tg).indexOf('|'), pg = i > 0 ? tg.slice(0, i) : '', th = i > 0 ? tg.slice(i + 1) : tg, P = {crypto: 'Crypto', tradfi: 'TradFi', home: 'Home'}[pg] || pg;
  let name = th; const cat = CAT.find(c => c[0] === (pg === 'tradfi' ? 't:' : 'c:') + th); if(cat) name = cat[1].replace(/^(Crypto|TradFi) · /, ''); else if(BTN[th]) name = BTN[th]; else if(th === 'menu') name = 'Terminal menu'; else if(th === 'home') name = 'Front page'; else if(th.indexOf('feat:') === 0){ const c2 = CAT.find(c => c[0] === th.slice(5)); name = 'Locked feature: ' + (c2 ? c2[1] : th.slice(5)); }
  return e(name) + (P ? ` <span style="color:var(--mute);font-size:11px">${e(P)}</span>` : '');
}
function regionOf(tz){
  tz = String(tz || ''); if(!tz || tz === 'unknown') return 'Unknown';
  if(/^(Australia|Pacific\/(Auckland|Chatham|Fiji))/.test(tz)) return 'Australia & NZ';
  if(/^Europe\/(London|Dublin|Belfast|Jersey|Guernsey|Isle_of_Man)|^GB$/.test(tz)) return 'UK & Ireland';
  if(/^(Europe|Atlantic\/(Reykjavik|Azores|Madeira|Faroe|Canary))/.test(tz)) return tz === 'Europe/Istanbul' ? 'Middle East' : 'Europe';
  if(/^America\/(Sao_Paulo|Argentina|Buenos_Aires|Bogota|Lima|Santiago|Caracas|Montevideo|Asuncion|La_Paz|Guayaquil|Mexico_City|Panama|Costa_Rica|Guatemala|El_Salvador|Havana|Santo_Domingo|Puerto_Rico|Bahia|Fortaleza|Manaus|Recife)/.test(tz)) return 'Latin America';
  if(/^(America|US|Canada|Pacific\/Honolulu)/.test(tz)) return 'US & Canada';
  if(/^Asia\/(Dubai|Riyadh|Tehran|Qatar|Kuwait|Baghdad|Jerusalem|Tel_Aviv|Beirut|Amman|Muscat|Bahrain|Baku|Tbilisi|Yerevan)/.test(tz)) return 'Middle East';
  if(/^Asia\/(Kolkata|Calcutta|Colombo|Karachi|Dhaka|Kathmandu)/.test(tz)) return 'India & South Asia';
  if(/^(Asia|Indian)/.test(tz)) return 'Asia';
  if(/^Africa/.test(tz)) return 'Africa';
  return 'Other';
}
const uShort = n => String(n).replace(/\s*\(.*$/, '');
const uPct = (a, b) => b ? Math.round(a / b * 100) : 0;
const uDur = s => s == null ? '—' : s >= 60 ? Math.floor(s / 60) + 'm ' + (s % 60) + 's' : s + 's';
const uChg = (c, p, prevOn) => { if(!prevOn) return ''; c = +c || 0; p = +p || 0; if(!p && !c) return '<span class="ins-chg">–</span>'; if(!p) return '<span class="ins-chg up">new</span>'; const x = Math.round((c - p) / p * 100); return `<span class="ins-chg ${x > 2 ? 'up' : x < -2 ? 'dn' : ''}">${x > 0 ? '▲' : x < 0 ? '▼' : '='} ${Math.abs(x)}%</span>`; };
const uMap = (rows, key) => { const m = {}; (rows || []).forEach(r => { m[r[key || 'tg']] = r; }); return m; };
function uRows(rows, key, ev, prev, prevOn, fmt, limit){
  rows = (rows || []).slice(0, limit || 12); if(!rows.length) return '<p class="calendar-note" style="margin:0">Nothing yet.</p>';
  const mx = Math.max(1, ...rows.map(r => +r[key] || 0)), pm = uMap(prev);
  return '<div class="rr-wrap"><table class="rr-tbl"><tbody>' + rows.map(r => `<tr ${ev ? `class="ins-row" data-dev="${ev}" data-dtg="${e(r.tg)}" title="Click for the detail"` : ''}><td>${fmt ? fmt(r) : uLabel(r.tg)}</td><td style="width:34%"><div class="ins-bar"><div style="width:${Math.round((+r[key] || 0) / mx * 100)}%"></div></div></td><td style="text-align:right;white-space:nowrap"><b>${(+r[key] || 0).toLocaleString()}</b>${r.visitors != null ? ` <span class="ins-sub">· ${r.visitors} ${r.visitors == 1 ? 'person' : 'people'}</span>` : ''}</td><td style="text-align:right;white-space:nowrap">${uChg(r[key], pm[r.tg] && pm[r.tg][key], prevOn)}</td></tr>`).join('') + '</tbody></table></div>';
}
function uDaily(d, hourly){
  if(!d.length) return '<p class="calendar-note" style="margin:0">No visits in this range yet.</p>';
  const W = 760, H = 160, pl = 30, n = d.length, bw = Math.max(3, Math.min(26, (W - pl) / n - 3)), mx = Math.max(1, ...d.map(x => x.visitors)), step = (W - pl) / n;
  const lab = x => x.day.length > 10 ? x.day.slice(11) + 'h' : x.day.slice(5);
  let g = `<line x1="${pl}" y1="${H - 18}" x2="${W}" y2="${H - 18}" stroke="#2a2a2e"/><text x="2" y="12" font-size="10" fill="#9a978f">${mx}</text>`;
  d.forEach((x, i) => { const h = Math.round(x.visitors / mx * (H - 34)), s = Math.round(x.sessions / mx * (H - 34)), cx = pl + i * step + step / 2, t = `${x.day.replace('T', ' ')}${x.day.length > 10 ? ':00' : ''} · ${x.visitors} people, ${x.sessions} visits, ${x.views} page views, ${x.actions || 0} actions`;
    g += `<g class="insbar" data-t="${e(t)}" style="cursor:pointer"><title>${e(t)}</title><rect x="${cx - step / 2}" y="0" width="${step}" height="${H - 18}" fill="transparent"/><rect x="${cx - bw / 2}" y="${H - 18 - h}" width="${bw}" height="${h}" rx="2" fill="#e8b038"/><rect x="${cx - bw / 2}" y="${H - 18 - s}" width="${bw}" height="2" fill="#e8b038"/></g>`;
    if(n <= 14 || i % Math.ceil(n / 10) === 0) g += `<text x="${cx}" y="${H - 4}" font-size="9" text-anchor="middle" fill="#9a978f">${lab(x)}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block">${g}</svg><p class="calendar-note insread" style="margin:4px 0 0">Tap a bar for its numbers. Gold bar = people, thin line on top = visits.</p>`;
}
function uHours(h){
  const grid = Array.from({length: 7}, () => Array(24).fill(0)); h.forEach(x => { if(x.dow >= 0 && x.dow < 7) grid[x.dow][x.hr] = x.n; }); const mx = Math.max(1, ...h.map(x => x.n)), DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return '<div class="rr-wrap"><table style="border-collapse:separate;border-spacing:2px;font-size:10px;color:var(--mute)"><tr><td></td>' + Array.from({length: 24}, (_, i) => `<td style="text-align:center">${i % 3 === 0 ? i : ''}</td>`).join('') + '</tr>' +
    grid.map((row, d) => `<tr><td style="padding-right:6px">${DN[d]}</td>${row.map((v, hr) => `<td title="${DN[d]} ${hr}:00 · ${v} visits" style="width:18px;height:16px;border-radius:3px;background:${v ? `rgba(232,176,56,${(0.12 + 0.88 * v / mx).toFixed(2)})` : 'rgba(255,255,255,.04)'}"></td>`).join('')}</tr>`).join('') + '</table></div>';
}
function uRegions(zones, pz, prevOn, sel){
  const R = {}, add = (z, key) => { const rg = regionOf(z.tg); (R[rg] = R[rg] || {n: 0, p: 0, z: []}); R[rg][key] += +z.n || 0; if(key === 'n') R[rg].z.push(z); };
  (zones || []).forEach(z => add(z, 'n')); (pz || []).forEach(z => add(z, 'p'));
  const rows = Object.keys(R).map(k => ({tg: k, n: R[k].n, p: R[k].p, z: R[k].z})).sort((a, b) => b.n - a.n), tot = rows.reduce((s, r) => s + r.n, 0), mx = Math.max(1, ...rows.map(r => r.n));
  if(!rows.length) return '<p class="calendar-note" style="margin:0">No visits yet.</p>';
  return '<div class="rr-wrap"><table class="rr-tbl"><tbody>' + rows.map(r => `<tr class="ins-row" data-reg="${e(r.tg)}" title="Click to see the time zones"><td>${e(r.tg)}</td><td style="width:34%"><div class="ins-bar"><div style="width:${Math.round(r.n / mx * 100)}%"></div></div></td><td style="text-align:right;white-space:nowrap"><b>${r.n}</b> <span class="ins-sub">· ${uPct(r.n, tot)}%</span></td><td style="text-align:right">${uChg(r.n, r.p, prevOn)}</td></tr>` +
    (sel === r.tg ? `<tr><td colspan="4" style="padding:2px 0 10px 14px"><span class="ins-sub">${r.z.map(z => e(String(z.tg).replace(/^.*\//, '').replace(/_/g, ' ')) + ' <b>' + z.n + '</b>').join(' · ')}</span></td></tr>` : '')).join('') + '</tbody></table></div>';
}
// plain-English findings
function uStory(D){
  const c = D.cur, p = D.prev, prevOn = !!p, k = c.kpi || {}, out = [], V = k.visitors || 0, thin = V < 20;
  const per = D.days == null ? 'overall' : D.days === 1 ? 'in the last 24 hours' : 'in the last ' + D.days + ' days';
  const pk = p ? p.kpi || {} : {}, chg = (a, b) => b ? Math.round((a - b) / b * 100) : null;
  if(!V){ out.push({t: 'info', x: `No visitors recorded ${per} yet. Once people use the terminal this page fills in on its own.`}); return out; }
  out.push({t: 'info', x: `${(k.members || 0).toLocaleString()} signed-in ${k.members === 1 ? 'member' : 'members'} and ${(k.anon || 0).toLocaleString()} ${k.anon === 1 ? 'visitor' : 'visitors'} who were not signed in (${V.toLocaleString()} devices in all) visited ${per}, making ${(k.sessions || 0).toLocaleString()} visits and ${(k.views || 0).toLocaleString()} page views.`});
  if(prevOn){ const x = chg(V, pk.visitors || 0); if(x == null) out.push({t: 'up', x: pk.visitors === 0 && V ? 'Audience is new compared with the period before.' : ''}); else out.push({t: x > 5 ? 'up' : x < -5 ? 'dn' : 'info', x: `Audience is ${x > 5 ? 'growing' : x < -5 ? 'shrinking' : 'steady'}: ${x > 0 ? '+' : ''}${x}% people against the previous ${D.days === 1 ? '24 hours' : D.days + ' days'}.`}); }
  if(thin) out.push({t: 'warn', x: `Small sample (${V} ${V === 1 ? 'device' : 'devices'}). Treat the findings below as early hints, not proof.`});
  const sm = uMap(c.sections), psm = uMap(p && p.sections), cat = CAT.filter(x => /^[ct]:/.test(x[0]));
  const rows = cat.map(x => { const tg = (x[0][0] === 't' ? 'tradfi|' : 'crypto|') + x[0].slice(2), r = sm[tg] || {views: 0, visitors: 0}; return {tg, name: uShort(x[1].replace(/^(Crypto|TradFi) · /, '')), views: +r.views || 0, people: +r.visitors || 0, avg: r.avg_s, prev: psm[tg] ? +psm[tg].views || 0 : 0}; });
  const top = rows.slice().sort((a, b) => b.people - a.people)[0];
  if(top && top.people) out.push({t: 'up', x: `Most used section: ${top.name}, opened on ${top.people} ${top.people === 1 ? 'device' : 'devices'} (${uPct(top.people, V)}% of devices).`});
  const rise = rows.filter(r => prevOn && r.views >= 5 && r.prev && (r.views - r.prev) / r.prev >= .4).sort((a, b) => b.views / (b.prev || 1) - a.views / (a.prev || 1)).slice(0, 3);
  if(rise.length) out.push({t: 'up', x: 'Rising: ' + rise.map(r => `${r.name} (+${Math.round((r.views - r.prev) / r.prev * 100)}%)`).join(', ') + '.'});
  const fall = rows.filter(r => prevOn && r.prev >= 5 && (r.views - r.prev) / r.prev <= -.4).sort((a, b) => a.views / a.prev - b.views / b.prev).slice(0, 3);
  if(fall.length) out.push({t: 'dn', x: 'Falling: ' + fall.map(r => `${r.name} (${Math.round((r.views - r.prev) / r.prev * 100)}%)`).join(', ') + '.'});
  const unused = rows.filter(r => !r.views); if(unused.length && !thin) out.push({t: 'dn', x: `Not opened by anyone ${per}: ${unused.map(r => r.name).join(', ')}. Candidates to leave alone, merge or promote.`});
  const quick = rows.filter(r => r.people >= 3 && r.avg != null && r.avg < 8); if(quick.length) out.push({t: 'warn', x: `People leave quickly from ${quick.map(r => r.name).join(', ')} (under 8 seconds). It may not be what they expected or the data may be slow to load.`});
  const lk = (c.locks || [])[0]; if(lk) out.push({t: 'info', x: `Most wanted locked item: ${String(lk.tg).replace(/^[^|]*\|/, '').replace(/^feat:/, '')} (${lk.visitors} ${lk.visitors == 1 ? 'person' : 'people'} tried it). Good guide for what people would pay for.`});
  const f = c.funnel || {}; if(f.auth_open) out.push({t: f.auth_ok ? 'up' : 'warn', x: `Sign-in: ${f.auth_open} opened it, ${f.auth_sent || 0} asked for a link, ${f.auth_ok || 0} signed in.`});
  const feats = (c.features || [])[0]; if(feats) out.push({t: 'info', x: `Most used feature: ${String(feats.tg).replace(/^[^|]*\|/, '')} (${feats.n} times).`});
  const R = {}; (c.zones || []).forEach(z => { const rg = regionOf(z.tg); R[rg] = (R[rg] || 0) + (+z.n || 0); }); const rg = Object.keys(R).sort((a, b) => R[b] - R[a]); if(rg.length){ const tot = Object.values(R).reduce((a, b) => a + b, 0); out.push({t: 'info', x: `Audience is mostly ${rg[0]} (${uPct(R[rg[0]], tot)}%)${rg[1] ? ', then ' + rg[1] + ' (' + uPct(R[rg[1]], tot) + '%)' : ''}. Region is a guess from the device time zone.`}); }
  const hr = {}; (c.hours || []).forEach(x => { hr[x.hr] = (hr[x.hr] || 0) + x.n; }); const bh = Object.keys(hr).sort((a, b) => hr[b] - hr[a])[0]; if(bh != null && !thin) out.push({t: 'info', x: `Busiest hour is ${String(bh).padStart(2, '0')}:00 your time.`});
  const ret = c.returning || 0; if(V >= 10) out.push({t: ret / V >= .3 ? 'up' : 'info', x: `${uPct(ret, V)}% of visitors came back more than once.`});
  if((c.errors || []).length) out.push({t: 'dn', x: `${c.errors.length} page error type${c.errors.length === 1 ? '' : 's'} recorded. See Page errors below.`});
  return out.filter(o => o.x);
}
function uScore(D){
  const c = D.cur, p = D.prev, prevOn = !!p, V = (c.kpi || {}).visitors || 0, sm = uMap(c.sections), psm = uMap(p && p.sections);
  const rows = CAT.filter(x => /^[ct]:/.test(x[0])).map(x => { const tg = (x[0][0] === 't' ? 'tradfi|' : 'crypto|') + x[0].slice(2), r = sm[tg] || {}, pr = psm[tg] || {}, views = +r.views || 0, people = +r.visitors || 0, pv = +pr.views || 0; let v = ['Steady', 'be'];
    if(!views) v = ['Unused', 'dn']; else if(prevOn && views >= 5 && pv && (views - pv) / pv >= .4) v = ['Rising', 'up']; else if(prevOn && pv >= 5 && (views - pv) / pv <= -.4) v = ['Falling', 'dn']; else if(uPct(people, V) >= 30) v = ['Popular', 'up']; else if(V >= 10 && uPct(people, V) < 5) v = ['Rarely used', 'dn'];
    return {tg, name: uShort(x[1]), views, people, mem: +r.members || 0, avg: r.avg_s, pv, v}; }).sort((a, b) => b.people - a.people || b.views - a.views);
  return `<div class="rr-wrap"><table class="rr-tbl ins-cards"><thead><tr><th>Section or tool</th><th>Members</th><th>Devices</th><th>% of visitors</th><th>Views</th><th>Avg time</th><th>vs before</th><th>Verdict</th></tr></thead><tbody>${rows.map(r => `<tr class="ins-row" data-dev="view" data-dtg="${e(r.tg)}"><td>${e(r.name)}</td><td data-l="Members">${r.mem}</td><td data-l="Devices">${r.people}</td><td data-l="Of visitors">${uPct(r.people, V)}%</td><td data-l="Views">${r.views}</td><td data-l="Avg time">${r.avg != null ? uDur(+r.avg) : '—'}</td><td data-l="Trend">${uChg(r.views, r.pv, prevOn)}</td><td><span class="ins-tag ${r.v[1]}">${r.v[0]}</span></td></tr>`).join('')}</tbody></table></div>`;
}
function lockCard(L){
  const body = !L ? '<p class="calendar-note">Loading…</p>' : L.err ? `<p class="calendar-note">${e(L.err)}</p>` : (() => {
    const nm = tg => { const m = String(tg || '').match(/^feat:(.+)$/); if(m){ const c = CAT.find(x => x[0] === m[1]); return c ? uShort(c[1]) : m[1]; } try{ return uLabel((String(tg).indexOf('|') < 0 ? 'crypto|' : '') + tg); }catch(x){ return tg; } };
    const A = L.areas || [], W = L.who || [], N = L.anon || [], t = d => d ? new Date(d).toLocaleString() : '–';
    return `<p class="calendar-note" style="margin:0 0 8px">Every time someone opened a locked section or tapped a locked feature, and whether they then pressed Upgrade. Signed-in members are named; visitors not signed in are grouped.</p>
    <div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Locked area</th><th>Tries</th><th>People</th><th>Members</th><th>Pressed Upgrade</th><th>Last</th></tr></thead><tbody>${A.map(a => `<tr><td>${e(nm(a.area))}</td><td data-l="Tries">${a.tries}</td><td data-l="People">${a.people}</td><td data-l="Members">${a.members}</td><td data-l="Upgrade">${a.upgrade_clicks}</td><td>${e(t(a.last))}</td></tr>`).join('') || '<tr><td colspan="6" style="color:var(--mute)">No locked areas tried in this period.</td></tr>'}</tbody></table></div>
    <h4 style="margin:14px 0 6px">Who (members)</h4><div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Member</th><th>Plan then</th><th>Locked area</th><th>Tries</th><th>Upgrade</th><th>Sign-in</th><th>Message</th><th>Last</th></tr></thead><tbody>${W.map(x => `<tr><td>${e((x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') + ' · ' : '') + x.who)}</td><td data-l="Plan">${e(pname(x.plan))}</td><td>${e(nm(x.area))}</td><td data-l="Tries">${x.tries}</td><td data-l="Upgrade">${x.upgrade_clicks || '–'}</td><td data-l="Sign-in">${x.signin_clicks || '–'}</td><td data-l="Message">${x.dm_clicks || '–'}</td><td>${e(t(x.last))}</td></tr>`).join('') || '<tr><td colspan="8" style="color:var(--mute)">No signed-in members yet.</td></tr>'}</tbody></table></div>
    ${N.length ? `<p class="calendar-note" style="margin:10px 0 0"><b>Not signed in:</b> ${N.map(x => e(nm(x.area)) + ' ×' + x.tries).join(' · ')}</p>` : ''}`; })();
  return `<div class="rr-card" id="insLockCard"><h3>Locked areas: who tried what</h3>${body}</div>`;
}
// Christmas offer pop-up: shown once per sign-in session to every signed-in member who is not already on Pro. Buy / Remind me (tomorrow) / Dismiss (never again) are logged
// to ttm_offer_log (supabase/offer_log.sql) so Admin can see who did what. The admin sees it as a preview and nothing of theirs is logged.
const OFFER = 'xmas26';
async function offerLog(act, plan){ if(!USER || (PROF && PROF.is_admin)) return; try{ await api('/rest/v1/ttm_offer_log', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({offer: OFFER, act, plan: plan || null})}); }catch(x){} }
async function offerPop(){ return; /* Christmas pop-up retired 26 Dec 2026 */ try{
  if(!(USER && PROF && BILL && SET.charging) || document.getElementById('ttmOffer')) return;
  const adm = !!PROF.is_admin; if(!adm && PROF.plan === 'pro' && !(PROF.plan_until && new Date(PROF.plan_until) < new Date())) return;
  const ends = xmasEnd(), ramp = rampOn(); if(!ends && !ramp) return;
  const sk = 'ttm_offer_s_' + OFFER + USER.id; try{ if(sessionStorage.getItem(sk)) return; }catch(x){}
  if(!adm){ const r = await api('/rest/v1/ttm_offer_log?select=act,ts&offer=eq.' + OFFER + '&uid=eq.' + USER.id + '&order=ts.desc&limit=30'); if(r.ok && Array.isArray(r.json)){ if(r.json.some(x => x.act === 'dismiss')) return; const rm = r.json.find(x => x.act === 'remind'); if(rm && Date.now() - new Date(rm.ts) < 20 * 36e5) return; } else if(!r.ok && r.status !== 404){ /* table missing: still show, nothing logged */ } }
  try{ sessionStorage.setItem(sk, '1'); }catch(x){}
  const bi = bundleInfo('pro'), pr = priceOf('pro', 'year'), rp = ramp ? rampPrice('pro', 'year') : null, rr = BILL.ramp, pct = rampPct(), rEnd = rr && rr.ends ? new Date(rr.ends).toLocaleDateString(undefined, {day: 'numeric', month: 'long'}) : '';
  const price = bi ? bi.price : rp ? rp.now : pr ? pr.final : 0, full = rp ? rp.full : (rr && rr.full && +rr.full.pro_year > 0 ? +rr.full.pro_year : 0);
  const o = document.createElement('div'); o.id = 'ttmOffer'; o.style.cssText = 'position:fixed;inset:0;z-index:100020;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:14px';
  const snow = Array.from({length: 14}, (_, k) => `<span class="sn" style="left:${4 + k * 7}%;animation-duration:${4 + k % 5}s;animation-delay:-${k % 7}s">${k % 3 ? '\u2744' : '\u2745'}</span>`).join('');
  o.innerHTML = `<div class="of-b" role="dialog" aria-label="Christmas special"><div class="of-lt"></div>${snow}<button type="button" class="of-x" id="ofX" aria-label="Remind me tomorrow" title="Remind me tomorrow">&times;</button><div class="of-h">🎄 TTM Christmas Special 🎁</div>${ends ? `<div class="of-l">Ends in</div><div class="of-c" id="ofN" data-to="${ends}"></div>` : `<div class="of-l">Prices rise every day until ${e(rEnd || 'the full price')}</div>`}
    <div class="of-p"><small>Pro · 12 months${bi ? ' + TTM LENS' : ''}</small><b>${money(price)} USDT</b>${bi && bi.save ? `<s>${money(bi.worth)}</s>` : ''}</div>
    <div class="of-w">⚠️ ${ends ? 'After Christmas' : 'Every day'}, prices go up ${pct ? '<b>about ' + e(pct) + '% a day</b>' : '<b>every day</b>'}${rEnd ? ' until ' + e(rEnd) : ''}${full ? ', to <b>' + money(full) + ' USDT</b> for Pro' : ''}. Buy now to lock in today's price.</div>
    <button type="button" class="of-buy" id="ofBuy">Buy Pro ${bi ? '+ LENS ' : ''}now</button><div class="of-r"><button type="button" id="ofRem">Remind me tomorrow</button><button type="button" id="ofNo">Don't remind me</button></div></div>`;
  document.body.appendChild(o); xcTick(); ofTick(); offerLog('shown', 'pro');
  const close = () => o.remove();
  $('ofBuy').onclick = () => { offerLog('buy', 'pro'); close(); payOpen('pro', 'year', !!bi); };
  $('ofRem').onclick = $('ofX').onclick = () => { offerLog('remind'); close(); }; $('ofNo').onclick = () => { offerLog('dismiss'); close(); };
}catch(x){} }
function ofTick(){ const n = $('ofN'); if(!n) return; const left = Math.max(0, +n.dataset.to - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4), sc = Math.floor(left % 6e4 / 1e3), z = v => String(v).padStart(2, '0'); n.innerHTML = `<span><b>${d}</b><i>days</i></span><span><b>${z(h)}</b><i>hrs</i></span><span><b>${z(m)}</b><i>min</i></span><span><b>${z(sc)}</b><i>sec</i></span>`; }
setInterval(() => { try{ ofTick(); }catch(x){} }, 1000);
(function(){ const c = document.createElement('style'); c.textContent = '#ttmOffer .of-b{position:relative;overflow:hidden;max-width:380px;width:100%;text-align:center;color:#fff;border-radius:18px;padding:18px 16px 14px;background:linear-gradient(160deg,#8f1d1d 0%,#5b0f12 55%,#0f4d2e 100%);box-shadow:0 0 0 2px #e8b038,0 0 0 5px rgba(63,185,122,.55),0 10px 50px rgba(0,0,0,.7),0 0 70px rgba(229,83,75,.4);font:14px/1.45 system-ui,sans-serif;animation:ofIn .5s ease-out}@keyframes ofIn{from{opacity:0;transform:scale(.94) translateY(8px)}to{opacity:1;transform:none}}#ttmOffer .of-h{font-size:20px;font-weight:900;color:#ffe08a;text-shadow:0 2px 8px rgba(0,0,0,.5);margin-top:6px}#ttmOffer .of-l{margin-top:8px;font-size:12px;letter-spacing:.12em;text-transform:uppercase;opacity:.85}#ttmOffer .of-c{display:flex;gap:7px;justify-content:center;margin:6px 0 8px}#ttmOffer .of-c span{background:rgba(0,0,0,.4);border:1px solid rgba(255,224,138,.5);border-radius:10px;min-width:62px;padding:8px 0}#ttmOffer .of-c b{display:block;font:800 26px/1 ui-monospace,Menlo,Consolas,monospace;color:#ffe08a}#ttmOffer .of-c i{font-style:normal;font-size:10px;opacity:.8;text-transform:uppercase}#ttmOffer .of-p{margin:6px 0 8px;padding:9px;border-radius:12px;background:rgba(0,0,0,.3);border:1px solid rgba(255,224,138,.45)}#ttmOffer .of-p small{display:block;opacity:.85}#ttmOffer .of-p b{font-size:26px;color:#fff}#ttmOffer .of-p s{margin-left:8px;opacity:.6}#ttmOffer .of-w{font-size:12.5px;margin-bottom:10px}#ttmOffer .of-buy{width:100%;background:linear-gradient(#ffd96a,#e8b038);color:#2a1200;border:0;border-radius:10px;padding:12px;font:900 16px system-ui;cursor:pointer}#ttmOffer .of-r{display:flex;gap:8px;margin-top:8px}#ttmOffer .of-r button{flex:1;background:rgba(0,0,0,.35);color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:9px;padding:9px 6px;cursor:pointer;font:inherit;font-size:13px}#ttmOffer .of-x{position:absolute;right:8px;top:8px;z-index:3;width:26px;height:26px;border-radius:50%;border:2px solid #fff;background:#e5231b;color:#fff;font:900 16px/1 system-ui;cursor:pointer;display:grid;place-items:center;padding:0;box-shadow:0 2px 8px rgba(0,0,0,.5)}#ttmOffer .of-lt{position:absolute;left:0;right:0;top:0;height:10px;background:radial-gradient(circle at 10px 5px,#ff5a4d 3px,transparent 4px) 0 0/40px 10px,radial-gradient(circle at 30px 5px,#ffd96a 3px,transparent 4px) 0 0/40px 10px;animation:ofL 1.2s steps(2) infinite}@keyframes ofL{50%{filter:hue-rotate(80deg) brightness(1.25)}}#ttmOffer .sn{position:absolute;top:-12px;color:#fff;opacity:.85;pointer-events:none;animation:ofS linear infinite;font-size:12px}@keyframes ofS{to{transform:translateY(380px) rotate(200deg)}}'; document.head.appendChild(c); })();
function offerCard(O){
  const t = d => d ? new Date(d).toLocaleString() : '–', L = {shown: 'Saw it', buy: 'Pressed Buy', remind: 'Remind me', dismiss: "Said don't remind me"};
  const body = !O ? '<p class="calendar-note">Loading…</p>' : O.err ? `<p class="calendar-note">${e(O.err)}</p>` : !O.rows.length ? '<p class="calendar-note">Nobody has seen the pop-up yet.</p>' : (() => { const c = {}; O.rows.forEach(x => { c[x.act] = (c[x.act] || 0) + 1; });
    return `<p class="calendar-note" style="margin:0 0 8px">${Object.keys(L).map(k => '<b>' + (c[k] || 0) + '</b> ' + L[k].toLowerCase()).join(' · ')} (your own views are not counted).</p><div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Member</th><th>Plan</th><th>What they did</th><th>When</th></tr></thead><tbody>${O.rows.slice(0, 80).map(x => { const m = x.ttm_profiles || {}; return `<tr><td>${e(m.tg_handle ? '@' + String(m.tg_handle).replace(/^@/, '') : m.email || 'Member')}</td><td>${e(m.plan || 'free')}</td><td><b>${e(L[x.act] || x.act)}</b></td><td>${e(t(x.ts))}</td></tr>`; }).join('')}</tbody></table></div>`; })();
  return `<div class="rr-card" id="insOfferCard"><h3>Christmas offer pop-up: who did what</h3>${body}</div>`;
}
async function insOfferLoad(){
  try{ const r = await api('/rest/v1/ttm_offer_log?select=act,ts,uid,ttm_profiles(email,tg_handle,plan)&offer=eq.' + OFFER + '&order=ts.desc&limit=300');
    INS.offer = r.ok && Array.isArray(r.json) ? {rows: r.json} : {err: 'Run supabase/offer_log.sql once in Supabase to switch this on.'};
  }catch(x){ INS.offer = {err: 'Could not load.'}; }
  const c = $('insOfferCard'); if(c) c.outerHTML = offerCard(INS.offer);
}
function alertCard(A){
  const t = d => d ? new Date(d).toLocaleString() : '–';
  const body = !A ? '<p class="calendar-note">Loading…</p>' : A.err ? `<p class="calendar-note">${e(A.err)}</p>` : `<p class="calendar-note" style="margin:0 0 8px">Every phone alert TTM sends, and how many devices it reached. <b>Reached</b> = accepted by the phone's push service (it still depends on the phone being online, notifications allowed, and on iPhone the app added to the Home Screen). <b>Removed</b> = devices that were no longer registered and have been cleaned out. <b>Alerts off</b> = devices skipped because the member switched that alert off. Kept for 45 days.</p><div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>When</th><th>Type</th><th>Alert</th><th>Aimed at</th><th>Reached</th><th>Failed</th><th>Removed</th><th>Alerts off</th></tr></thead><tbody>${A.rows.map(x => `<tr><td>${e(t(x.ts))}</td><td>${e(x.kind || '')}</td><td>${e(x.title || '')}</td><td data-l="Aimed at">${x.devices}</td><td data-l="Reached">${x.sent}</td><td data-l="Failed">${x.failed || '–'}</td><td data-l="Removed">${x.dead || '–'}</td><td data-l="Alerts off">${x.muted || '–'}</td></tr>`).join('') || '<tr><td colspan="8" style="color:var(--mute)">No alerts logged yet.</td></tr>'}</tbody></table></div>`;
  return `<div class="rr-card" id="insAlertCard"><h3>Phone alerts sent</h3>${body}</div>`;
}
async function insAlertLoad(){
  try{ const r = await api('/rest/v1/ttm_alert_log?select=*&order=ts.desc&limit=80');
    INS.alog = r.ok && Array.isArray(r.json) ? {rows: r.json} : {err: 'Run supabase/alert_log.sql once in Supabase, and update the push function, to switch this on.'};
  }catch(x){ INS.alog = {err: 'Could not load.'}; }
  const c = $('insAlertCard'); if(c) c.outerHTML = alertCard(INS.alog);
}
async function insLockLoad(){
  try{ const r = await api('/rest/v1/rpc/ttm_lock_log', {method: 'POST', body: JSON.stringify({p_days: INS.days === 'all' ? null : +INS.days})});
    INS.lock = r.ok && r.json && r.json.areas ? r.json : {err: (r.json && r.json.message) || 'Run supabase/lock_log.sql once in Supabase to switch this on.'};
  }catch(x){ INS.lock = {err: 'Could not load.'}; }
  const c = $('insLockCard'); if(c) c.outerHTML = lockCard(INS.lock);
}
function uInsRender(D){
  const c = D.cur, p = D.prev, prevOn = !!p, k = c.kpi || {}, pk = p ? p.kpi || {} : {}, V = k.visitors || 0;
  const tile = (l, v, pv, tip) => `<div><small>${l}</small><strong>${v}</strong>${prevOn ? `<br>${uChg(typeof v === 'string' ? parseFloat(v) : v, pv, true)}` : ''}</div>`;
  const label = D.days == null ? 'All time' : D.days === 1 ? 'Last 24 hours' : 'Last ' + D.days + ' days', plabel = D.days === 1 ? 'the 24 hours before' : 'the ' + D.days + ' days before';
  const story = uStory(D), ic = {up: '▲', dn: '▼', warn: '!', info: '•'};
  let h = `<div class="rr-card"><h3>Executive summary · ${label}</h3><ul class="ins-story">${story.map(s => `<li class="${s.t}"><span>${ic[s.t]}</span>${e(s.x)}</li>`).join('')}</ul>${prevOn ? `<p class="calendar-note" style="margin:8px 0 0">Arrows compare with ${plabel}.</p>` : ''}</div>`;
  h += `<div class="rr-card"><h3>The numbers</h3><div class="rr-out c4">${tile('Members signed in', (k.members || 0).toLocaleString(), pk.members)}${tile('Not signed in', (k.anon || 0).toLocaleString(), pk.anon)}${tile('Devices (browsers)', V.toLocaleString(), pk.visitors)}${tile('Visits', (k.sessions || 0).toLocaleString(), pk.sessions)}${tile('Page views', (k.views || 0).toLocaleString(), pk.views)}${tile('Actions (clicks and features)', ((c.daily || []).reduce((s, x) => s + (+x.actions || 0), 0)).toLocaleString(), (p && p.daily || []).reduce((s, x) => s + (+x.actions || 0), 0))}${tile('Average visit', uDur(c.avg_dur), p && p.avg_dur)}${tile('Came back', uPct(c.returning || 0, V) + '%', p ? uPct(p.returning || 0, pk.visitors || 0) : 0)}${tile('Data since', k.first ? new Date(k.first).toLocaleDateString() : '—')}</div></div>`;
  const ms = c.member_stats || {}, pms = (p && p.member_stats) || {}, mt = (l, v, pv, sub) => `<div><small>${l}</small><strong>${(+v || 0).toLocaleString()}</strong>${sub ? `<br><span class="ins-sub">${sub}</span>` : (prevOn && pv != null ? `<br>${uChg(+v || 0, pv, true)}` : '')}</div>`;
  h += `<div class="rr-card"><h3>Member retention</h3><p class="calendar-note" style="margin:0 0 8px">Real accounts only, not devices. Came back = signed in on more than one visit. Lapsed = joined over 14 days ago and not seen in the last 14 days.</p><div class="rr-out c4">${mt('Active members', ms.active, pms.active)}${mt('Came back', ms.returning, pms.returning, uPct(ms.returning, ms.active) + '% of active')}${mt('Active on 2+ days', ms.multiday, pms.multiday, uPct(ms.multiday, ms.active) + '% of active')}${mt('New sign-ups', ms.new, pms.new)}${mt('Total members', ms.total, null, 'all accounts')}${mt('Lapsed', ms.lapsed, null, uPct(ms.lapsed, ms.total) + '% of members')}</div></div>`;
  h += `<div class="rr-card"><h3>Visitors ${c.hourly ? 'per hour' : 'per day'}</h3>${uDaily(c.daily || [], c.hourly)}</div>`;
  h += `<div class="rr-card"><h3>What is useful and what is not</h3><p class="calendar-note" style="margin:0 0 8px">Every section and tool scored on how many people open it. Click a row for the detail.</p>${uScore(D)}</div>`;
  const P = p || {}, rrow = (ttl, rows, key, ev, prev, note) => `<div class="rr-card"><h3>${ttl}</h3>${uRows(rows, key, ev, prev, prevOn)}${note ? `<p class="calendar-note" style="margin:8px 0 0">${note}</p>` : ''}</div>`;
  h += `<div class="rr-grid" style="align-items:start"><div>${rrow('Most clicked buttons and links', c.clicks, 'n', 'click', P.clicks)}${rrow('Features used', c.features, 'n', 'feat', P.features, 'Trades opened and closed, exports, alerts, the History drawer. Only the kind of action is recorded, never amounts or prices.')}${rrow('Wanted but locked', c.locks, 'n', 'lock', P.locks, 'People who tried a section or feature their plan does not include: a good guide for what goes in which plan.')}</div>
  <div><div class="rr-card"><h3>Where people are (by time zone)</h3><p class="calendar-note" style="margin:0 0 8px">Region is a guess from the device time zone (US, UK, Australia, Asia…). No country or location is ever stored. A VPN shows its own zone. Click a region to see its zones.</p>${uRegions(c.zones, P.zones, prevOn, INS.reg)}</div>
  ${rrow('Devices', c.devices, 'n', null, P.devices)}
  ${rrow('Where people came from', (c.referrers || []), 'n', null, P.referrers)}
  ${rrow('Dropdown choices (account, time frame, exchange, leverage)', c.choices, 'n', null, P.choices)}</div></div>`;
  h += `<div class="rr-card"><h3>When people visit (your time zone)</h3>${uHours(c.hours || [])}</div>`;
  const f = c.funnel || {}, ft = (l, v, s) => `<div><small>${l}</small><strong>${v}</strong>${s ? `<br><span class="ins-sub">${s}</span>` : ''}</div>`;
  h += `<div class="rr-card"><h3>Sign-up funnel (people)</h3><div class="rr-out c5">${ft('Visited', f.visitors || 0)}${ft('Saw a locked item', f.lock_seen || 0, uPct(f.lock_seen, f.visitors) + '% of visitors')}${ft('Opened sign-in', f.auth_open || 0, uPct(f.auth_open, f.visitors) + '%')}${ft('Asked for a link', f.auth_sent || 0, uPct(f.auth_sent, f.auth_open) + '% of those')}${ft('Signed in', f.auth_ok || 0, uPct(f.auth_ok, f.auth_sent) + '% of those')}</div></div>`;
  h += lockCard(INS.lock);
  h += alertCard(INS.alog);
  h += offerCard(INS.offer);
  h += `<div class="rr-card"><h3>Signed-in members</h3>${(c.members || []).length ? `<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Member</th><th>Plan</th><th>Visits</th><th>Actions</th><th>Favourite section</th><th>Last seen</th><th>Last login</th></tr></thead><tbody>${c.members.map(m => `<tr><td>${e(m.email)}</td><td data-l="Plan">${e(pname(m.plan))}</td><td data-l="Visits">${m.sessions}</td><td data-l="Actions">${m.events}</td><td data-l="Favourite">${m.top ? uLabel(m.top) : '—'}</td><td data-l="Last seen">${new Date(m.last).toLocaleString()}</td><td data-l="Last login">${m.last_login ? new Date(m.last_login).toLocaleString() : '—'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="calendar-note" style="margin:0">No signed-in activity in this range.</p>'}</div>`;
  if((c.errors || []).length) h += rrow('Page errors (things to fix)', c.errors, 'n', null, null);
  h += '<div class="rr-acts"><a class="rr-btn ghost sm" href="#admin" id="insBack2" style="text-decoration:none">← Back</a></div>';
  if(c.ignored > 0) h += `<p class="calendar-note">${c.ignored} browser${c.ignored === 1 ? '' : 's'} with bot-like activity ${c.ignored === 1 ? 'was' : 'were'} left out of these numbers.</p>`;
  return h;
}
const insCss = `<style>.ins-bar{background:rgba(232,176,56,.15);border-radius:4px;height:8px}.ins-bar>div{background:var(--gold);height:8px;border-radius:4px}.ins-sub{color:var(--mute);font-size:11px}.ins-chg{font-size:11px;color:var(--mute)}.ins-chg.up{color:#3fb47a}.ins-chg.dn{color:#e0554d}.ins-row{cursor:pointer}.ins-row:hover td{background:rgba(232,176,56,.06)}.ins-tag{font-size:11px;border-radius:999px;padding:2px 8px;border:1px solid var(--line);color:var(--mute);white-space:nowrap}.ins-tag.up{color:#3fb47a;border-color:#3fb47a}.ins-tag.dn{color:#e0554d;border-color:#e0554d}.ins-story{list-style:none;margin:0;padding:0}.ins-story li{display:flex;gap:10px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px;line-height:1.45}.ins-story li:last-child{border:0}.ins-story li>span{width:16px;flex:none;color:var(--mute)}.ins-story li.up>span{color:#3fb47a}.ins-story li.dn>span{color:#e0554d}.ins-story li.warn>span{color:var(--gold)}.ins-top{display:flex;gap:10px;flex-wrap:wrap;align-items:center}.ins-pane{position:fixed;inset:0;background:rgba(0,0,0,.6);z-index:900;display:flex;justify-content:flex-end}.ins-cards{width:100%}.rr-grid>*{min-width:0}@media(max-width:900px){.rr-grid{grid-template-columns:minmax(0,1fr)!important}}@media(max-width:640px){.ins-cards thead{display:none}.ins-cards,.ins-cards tbody,.ins-cards tr,.ins-cards td{display:block;width:auto}.ins-cards tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 10px;padding:10px 0;border-bottom:1px solid var(--line)}.ins-cards td{border:0;padding:0;font-size:13px}.ins-cards td:first-child{grid-column:1/-1;font-weight:700;font-size:14px;margin-bottom:2px}.ins-cards td[data-l]::before{content:attr(data-l) ' ';display:block;color:var(--mute);font-size:10.5px;text-transform:uppercase;letter-spacing:.04em}.ins-cards td:last-child{grid-column:1/-1}.ins-story li{font-size:14px}.ins-top{gap:8px}}.ins-pane>div{background:var(--bg,#0e0e10);border-left:1px solid var(--line);width:min(560px,100%);height:100%;overflow:auto;padding:18px}</style>`;
function uDetail(d, ev, tg){
  const tot = d.people || 0, rgs = {}; (d.zones || []).forEach(z => { const r = regionOf(z.tg); rgs[r] = (rgs[r] || 0) + (+z.n || 0); });
  const reg = Object.keys(rgs).map(k => ({tg: k, n: rgs[k]})).sort((a, b) => b.n - a.n), nxt = (d.next || []).map(x => ({tg: x.tg, n: x.n, visitors: x.people, ev: x.ev}));
  const daily = (d.daily || []).map(x => ({day: x.day, visitors: x.people, sessions: x.people, views: x.n, actions: x.n}));
  const evn = {view: 'opened', click: 'clicked', feat: 'used', lock: 'tried (locked)'}[ev] || ev;
  return `<div class="ins-top"><h3 style="margin:0;flex:1">${uLabel(tg)}</h3><button class="rr-btn ghost sm" id="insClose">Close ✕</button></div>
  <p style="margin:10px 0">${(d.total || 0).toLocaleString()} times ${evn} by <b>${tot}</b> ${tot === 1 ? 'person' : 'people'}.</p>
  <div class="rr-card"><h3>Over time</h3>${uDaily(daily)}</div>
  <div class="rr-card"><h3>Who (by region)</h3>${uRows(reg, 'n', null, null, false)}</div>
  <div class="rr-card"><h3>Devices</h3>${uRows(d.devices, 'n', null, null, false, r => e(r.tg))}</div>
  <div class="rr-card"><h3>What those visits did as well</h3>${uRows(nxt, 'n', null, null, false)}</div>
  <div class="rr-card"><h3>When</h3>${uHours(d.hours || [])}</div>`;
}
async function insUi(force){
  const root = $('insBody'); if(!root || !$('insights') || !$('insights').classList.contains('active')) return;
  if(!force && root.dataset.ready) return;   /* background refreshes must not redraw the page while it is being read */
  if(!PROF || !PROF.is_admin){ root.innerHTML = '<div class="rr-card"><p style="margin:0">Admins only. Sign in with an admin account.</p></div>'; return; }
  if(INS.busy) return;
  const sel = `<select id="usgRange" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:7px 9px;font:inherit">${[['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']].map(o => `<option value="${o[0]}" ${o[0] === INS.days ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  const head = `${insCss}<div class="rr-card"><div class="ins-top"><a class="rr-btn ghost sm" href="#admin" id="insBack" style="text-decoration:none">← Back</a>${sel}<button class="rr-btn ghost sm" id="usgRefresh">Refresh</button><button class="rr-btn ghost sm" id="usgCsv">Export CSV</button><button class="rr-btn ghost sm" id="usgClearOld">Clear older than 90 days</button><button class="rr-btn ghost sm" id="usgClearAll" style="border-color:#e0554d;color:#e0554d">Clear ALL</button></div><p class="calendar-note" id="usgNote" style="margin:8px 0 0">Anonymous counts of what is opened and clicked, never what is typed. Your own visits are not counted. Data stays until you clear it.</p></div>`;
  root.innerHTML = head + '<p class="calendar-note">Loading…</p>'; INS.busy = true;
  let tz = 'UTC'; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }catch(err){}
  try{ const r = await api('/rest/v1/rpc/ttm_usage_report', {method: 'POST', body: JSON.stringify({p_days: INS.days === 'all' ? null : +INS.days, p_tz: tz})});
    if(r.ok && r.json && r.json.cur){ INS.data = r.json; INS.head = head; root.dataset.ready = '1'; INS.lock = null; INS.alog = null; INS.offer = null; root.innerHTML = head + uInsRender(r.json) + '<div id="insPane"></div>'; insLockLoad(); insAlertLoad(); insOfferLoad(); }
    else root.innerHTML = head + `<div class="rr-warn y">Usage data is not set up yet (or this account is not an admin). In Supabase open SQL Editor, run supabase/usage.sql from the repo, then press Refresh.${r.json && r.json.message ? ' (' + e(r.json.message) + ')' : ''}</div>`;
  }catch(err){ root.innerHTML = head + '<div class="rr-warn y">Could not load usage data.</div>'; }
  INS.busy = false;
}
document.addEventListener('change', ev => { if(ev.target.id === 'usgRange'){ INS.days = ev.target.value; insUi(true); } });
document.addEventListener('click', async ev => {
  const g = ev.target.closest && ev.target.closest('.insbar'); if(g){ const t = g.closest('.rr-card').querySelector('.insread'); if(t) t.textContent = g.dataset.t; return; }
  const row = ev.target.closest && ev.target.closest('.ins-row');
  if(row && row.dataset.reg){ INS.reg = INS.reg === row.dataset.reg ? null : row.dataset.reg; const sc = window.scrollY; if(INS.data){ $('insBody').innerHTML = INS.head + uInsRender(INS.data) + '<div id="insPane"></div>'; window.scrollTo(0, sc); } return; }
  if(row && row.dataset.dev){
    const pane = $('insPane'); if(!pane) return; pane.innerHTML = '<div class="ins-pane"><div><p class="calendar-note">Loading…</p></div></div>';
    let tz = 'UTC'; try{ tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'; }catch(err){}
    const r = await api('/rest/v1/rpc/ttm_usage_detail', {method: 'POST', body: JSON.stringify({p_ev: row.dataset.dev, p_tg: row.dataset.dtg, p_days: INS.days === 'all' ? null : +INS.days, p_tz: tz})});
    pane.innerHTML = '<div class="ins-pane" id="insShade"><div>' + (r.ok && r.json ? uDetail(r.json, row.dataset.dev, row.dataset.dtg) : '<p class="calendar-note">Could not load the detail.</p><button class="rr-btn ghost sm" id="insClose">Close</button>') + '</div></div>'; return; }
  if(ev.target.id === 'insClose' || ev.target.id === 'insShade'){ const pn = $('insPane'); if(pn) pn.innerHTML = ''; return; }
});
document.addEventListener('click', async ev => {
  const id = ev.target.id, note = txt => { const n = $('usgNote'); if(n) n.textContent = txt; };
  if(id === 'usgRefresh') insUi(true);
  else if(id === 'usgClearAll' || id === 'usgClearOld'){
    const old = id === 'usgClearOld'; if(!confirm(old ? 'Delete usage data older than 90 days? This cannot be undone.' : 'Delete ALL usage data? This cannot be undone. Export a CSV first if you want a copy.')) return;
    const q = old ? 'ts=lt.' + encodeURIComponent(new Date(Date.now() - 90 * 864e5).toISOString()) : 'id=gt.0';
    const r = await api('/rest/v1/ttm_events?' + q, {method: 'DELETE', headers: {Prefer: 'count=exact,return=minimal'}});
    note(r.ok ? 'Cleared.' : 'Could not clear (are you signed in as admin?).'); if(r.ok) insUi(true);
  } else if(id === 'usgCsv'){
    note('Preparing the file…'); let rows = [], from = 0;
    for(let i = 0; i < 200; i++){ const r = await api('/rest/v1/ttm_events?select=*&order=id.asc', {headers: {Range: from + '-' + (from + 999), 'Range-Unit': 'items'}}); if(!r.ok || !Array.isArray(r.json)){ note('Could not export.'); return; } rows = rows.concat(r.json); if(r.json.length < 1000) break; from += 1000; }
    const cols = ['id', 'ts', 'vid', 'sid', 'uid', 'pg', 'ev', 'tg', 'dv', 'p'], esc2 = v => { v = v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    const csv = cols.join(',') + '\n' + rows.map(r => cols.map(c => esc2(r[c])).join(',')).join('\n'), a2 = document.createElement('a');
    a2.href = URL.createObjectURL(new Blob([csv], {type: 'text/csv'})); a2.download = 'ttm-usage-' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a2); a2.click(); a2.remove(); note('Exported ' + rows.length.toLocaleString() + ' rows.');
  }
});
document.addEventListener('click', async ev => { const t = ev.target.closest ? ev.target.closest('button') : null; if(!t) return;
  if(t.dataset && t.dataset.bu){ const uid = t.dataset.bu, k = t.dataset.bk, cur = ADMB[uid] || [], nxt = cur.indexOf(k) >= 0 ? cur.filter(x => x !== k) : cur.concat([k]); const r = await api(`/rest/v1/ttm_profiles?id=eq.${uid}`, {method: 'PATCH', body: JSON.stringify({badges: nxt})}); if(r.ok){ ADMB[uid] = nxt; t.classList.toggle('on', nxt.indexOf(k) >= 0); } else alert('Could not save. Run supabase/badges2.sql in the Supabase SQL editor first.'); return; }
  if(t.id === 'bdgFound'){ const n = Math.max(1, Math.min(5000, +($('bdgN').value) || 100)), r = await api('/rest/v1/rpc/ttm_grant_founding', {method: 'POST', body: JSON.stringify({n})}); $('bdgNote').textContent = r.ok ? `Done. Founding Member added to ${r.json} member${r.json === 1 ? '' : 's'} (the first ${n} sign-ups). Refresh to see the ticks.` : 'Could not save. Run supabase/badges2.sql first.'; return; }
});
document.addEventListener('change', async ev => { const t = ev.target;
  if(t.dataset && t.dataset.beta){ const r = await api(`/rest/v1/ttm_profiles?id=eq.${t.dataset.beta}`, {method: 'PATCH', body: JSON.stringify({beta: t.checked})}); t.style.outline = r.ok ? '' : '2px solid #e0554d'; if(!r.ok){ t.checked = !t.checked; alert('Could not save the beta switch. Run the database step shown in the yellow box at the top of Admin, then try again.'); } return; }
  if(t.dataset && t.dataset.team){ const r = await api(`/rest/v1/ttm_profiles?id=eq.${t.dataset.team}`, {method: 'PATCH', body: JSON.stringify({team: t.checked})}); t.style.outline = r.ok ? '' : '2px solid #e0554d'; if(!r.ok){ t.checked = !t.checked; alert('Could not save the Team switch. Run supabase/team_join.sql in the Supabase SQL editor first, then try again.'); } return; }
  if(t.dataset && t.dataset.uid){ const r = await api(`/rest/v1/ttm_profiles?id=eq.${t.dataset.uid}`, {method: 'PATCH', body: JSON.stringify({plan: t.value, plan_until: null, plan_note: null})}); t.style.borderColor = r.ok ? '#3fb47a' : '#e0554d'; } });
document.addEventListener('change', ev => {
  const t = ev.target; if(!(t.dataset && t.dataset.ak)) return; const row = t.closest('tr'), box = p => row.querySelector(`input[data-ap="${p}"]`);
  if(t.dataset.ap === 'free' && t.checked){ box('premium').checked = true; box('pro').checked = true; }
  else if(t.dataset.ap === 'premium'){ if(t.checked) box('pro').checked = true; else box('free').checked = false; }
  else if(t.dataset.ap === 'pro' && !t.checked){ box('premium').checked = false; box('free').checked = false; }
});
document.addEventListener('click', async ev => {
  const gid = ev.target.id, gn = txt => { const n = $('grNote2'); if(n) n.textContent = txt; };
  if(gid === 'grGo'){
    const em = ($('grEmails').value || '').split(/[\s,;]+/).map(x => x.trim()).filter(x => /@/.test(x)); if(!em.length){ gn('Paste at least one email address.'); return; }
    const plan = $('grPlan').value, days = +$('grDays').value; if(plan === 'free' && !confirm('Set these people to Free?')) return;
    gn('Working…'); const r = await api('/rest/v1/rpc/ttm_grant_plan', {method: 'POST', body: JSON.stringify({p_emails: em, p_plan: plan, p_days: days, p_note: ($('grNote').value || 'giveaway').slice(0, 20)})});
    if(!r.ok || !r.json || !r.json.granted){ gn('Could not grant. Run supabase/trials.sql in Supabase first, and check you are signed in as admin.' + (r.json && r.json.message ? ' (' + r.json.message + ')' : '')); return; }
    const g = r.json.granted, m = r.json.no_account || []; const msg = `${g.length} ${pname(plan)} for ${days} days, ending ${new Date(r.json.until).toLocaleDateString()}.` + (m.length ? ` No account yet for: ${m.join(', ')}. Ask them to register first, then grant again.` : ''); await adminUi(); gn(msg); return; }
  const rp = ev.target.closest && ev.target.closest('[data-refp]');
  if(rp){ const pause = rp.dataset.to === '1'; if(pause && !confirm('Pause referring for this member? Referrals they already earned stay counted.')) return; rp.disabled = true; const r = await api('/rest/v1/rpc/ttm_ref_pause', {method: 'POST', body: JSON.stringify({p_user: rp.dataset.refp, p_paused: pause})}); if(!r.ok){ rp.disabled = false; alert('Could not change it. Run supabase/payments.sql in Supabase first.'); return; } await adminUi(); return; }
  if(gid === 'lgGo' || gid === 'lgRevoke' || gid === 'lgShow'){
    const ln = t => { const n = $('lgNote'); if(n) n.textContent = t; }, em = ($('lgEmails').value || '').split(/[\s,;]+/).map(x => x.trim()).filter(x => /@/.test(x));
    if(gid === 'lgShow'){ ln('Loading…'); const r = await api('/rest/v1/ttm_profiles?select=email,lens_until&lens_via=eq.gift&lens_until=gt.' + encodeURIComponent(new Date().toISOString()) + '&order=lens_until.asc&limit=200'); if(!r.ok){ ln('Could not load. Run supabase/payments.sql first.'); return; } const rows = r.json || []; $('lgList').innerHTML = rows.length ? `<div class="rr-wrap" style="margin-top:10px"><table class="rr-tbl"><thead><tr><th>Member</th><th>LENS ends</th></tr></thead><tbody>${rows.map(x => `<tr><td>${e(x.email)}</td><td>${e(new Date(x.lens_until).toLocaleString([], {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}))}</td></tr>`).join('')}</tbody></table></div>` : ''; ln(rows.length ? rows.length + ' member' + (rows.length === 1 ? '' : 's') + ' with gifted LENS.' : 'Nobody has gifted LENS access right now.'); return; }
    if(!em.length){ ln('Paste at least one email address.'); return; }
    if(gid === 'lgRevoke'){ if(!confirm('Take back gifted LENS access from these people?')) return; ln('Working…'); const r = await api('/rest/v1/rpc/ttm_revoke_lens', {method: 'POST', body: JSON.stringify({p_emails: em})}); ln(r.ok ? r.json + ' gifted access removed.' : 'Could not remove. Run supabase/payments.sql first.'); return; }
    const hrs = +$('lgHours').value; ln('Working…'); const r = await api('/rest/v1/rpc/ttm_grant_lens', {method: 'POST', body: JSON.stringify({p_emails: em, p_hours: hrs, p_note: 'giveaway'})});
    if(!r.ok || !r.json || !r.json.granted){ ln('Could not give access. Run supabase/payments.sql in Supabase first, and check you are signed in as admin.' + (r.json && r.json.message ? ' (' + r.json.message + ')' : '')); return; }
    const g = r.json.granted, k = r.json.kept || [], m = r.json.no_account || []; ln(`${g.length} given LENS until ${new Date(r.json.until).toLocaleString([], {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'})}.` + (k.length ? ` Already have the same or longer, left alone: ${k.join(', ')}.` : '') + (m.length ? ` No account yet for: ${m.join(', ')}. Ask them to register first, then give again.` : '')); return; }
  if(gid === 'grBeta' || gid === 'grBetaOff'){
    const em = ($('grEmails').value || '').split(/[\s,;]+/).map(x => x.trim().toLowerCase()).filter(x => /@/.test(x)); if(!em.length){ gn('Paste at least one email address.'); return; }
    const onv = gid === 'grBeta', r = await api('/rest/v1/ttm_profiles?email=in.(' + em.map(x => '"' + x.replace(/["\\]/g, '') + '"').join(',') + ')&is_admin=eq.false', {method: 'PATCH', headers: {Prefer: 'return=representation'}, body: JSON.stringify({beta: onv})});
    if(!r.ok){ gn('Could not update. Run supabase/trials.sql in Supabase first (it adds the beta switch).'); return; }
    const got = (r.json || []).map(x => String(x.email).toLowerCase()), miss = em.filter(x => got.indexOf(x) < 0); await adminUi(); gn(`${got.length} ${onv ? 'now beta testers' : 'removed from beta'}.` + (miss.length ? ` No account yet for: ${miss.join(', ')}.` : '')); return; }
  if(gid === 'grExpire'){ const r = await api('/rest/v1/rpc/ttm_expire_plans', {method: 'POST', body: '{}'}); const msg2 = r.ok ? `${r.json} expired plan${r.json === 1 ? '' : 's'} moved back to Free.` : 'Could not run. Run supabase/trials.sql first.'; await adminUi(); gn(msg2); return; }
  if(ev.target.id === 'admReset'){ SET.access = JSON.parse(JSON.stringify(DEF)); adminUi(); const n = $('admNote'); if(n) n.textContent = 'Defaults restored. Press Save to apply.'; return; }
  if(ev.target.id !== 'admSaveSet') return;
  const acc = {_pro: true}; CAT.forEach(c => { acc[c[0]] = []; }); document.querySelectorAll('#admBody input[data-ak]').forEach(i => { if(i.checked) acc[i.dataset.ak].push(i.dataset.ap); });
  const nws = {}, today = new Date().toISOString().slice(0, 10); CAT.forEach(c => { if(acc[c[0]].indexOf('new') >= 0) nws[c[0]] = (SET.newSince || {})[c[0]] || today; }); acc._new = nws;
  const ch = $('admCharge').checked, wall = $('admWall').checked;
  const r = await api('/rest/v1/ttm_settings', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'}, body: JSON.stringify([{key: 'charging', value: ch}, {key: 'wall', value: wall}, {key: 'track', value: $('admTrack').checked}, {key: 'access', value: acc}])});
  if(r.ok){ SET.charging = ch; SET.wall = wall; SET.track = $('admTrack').checked; SET.newSince = nws; delete acc._new; SET.access = acc; $('admNote').textContent = 'Saved.'; const sb = $('admSaveSet'); if(sb){ sb.textContent = 'Save'; sb.style.boxShadow = ''; } ui(); } else $('admNote').textContent = 'Could not save (are you an admin?).'; });
window.addEventListener('hashchange', () => { try{ const b = $('insBody'); if(b && location.hash !== '#insights') delete b.dataset.ready; }catch(err){} setTimeout(() => { adminUi(); insUi(); ui(); }, 80); });

// ---------- Message TTM (every signed-in member, private) and live sessions ----------
const css2 = document.createElement('style');
css2.textContent = `@media(max-width:700px){#ttmChatBtn,#ttmCommBtn.fab{width:42px;height:42px;padding:0!important;font-size:0!important;border-radius:50%;display:flex;align-items:center;justify-content:center;position:fixed;bottom:calc(12px + env(safe-area-inset-bottom,0px));opacity:.92;box-shadow:0 4px 14px rgba(0,0,0,.5)}#ttmChatBtn{right:10px}#ttmCommBtn.fab{left:10px}#ttmChatBtn::before{content:'\\2709';font-size:19px;line-height:1}#ttmCommBtn.fab::before{content:'\\1F4AC';font-size:19px;line-height:1}#ttmChatBtn i,#ttmCommBtn.fab i{position:absolute;top:-4px;right:-4px;margin:0;font-size:10px;padding:1px 5px;line-height:1.3}#ttmChat{bottom:calc(62px + env(safe-area-inset-bottom,0px))}}
#ttmChatBtn{position:fixed;right:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2600;background:var(--gold,#e8b038);color:#111;border:0;border-radius:999px;padding:11px 16px;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.5)}#ttmChatBtn i{font-style:normal;background:#e0554d;color:#fff;border-radius:999px;padding:1px 7px;margin-left:8px;font-size:12px}
#ttmChat{position:fixed;right:16px;bottom:calc(70px + env(safe-area-inset-bottom,0px));z-index:2700;width:360px;max-width:calc(100vw - 24px);height:480px;max-height:calc(100vh - 110px);background:var(--card,#16161a);border:1px solid var(--gold,#e8b038);border-radius:14px;display:none;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,.65);color:var(--text,#e8e6e1)}#ttmChat.open{display:flex}
#ttmChat .ch-h{display:flex;align-items:center;gap:8px;padding:11px 14px;border-bottom:1px solid var(--line,#2a2a2e);font-weight:800;color:var(--gold2,#e8b038)}#ttmChat .ch-h b{flex:1;font-size:14px;letter-spacing:.04em;text-transform:uppercase}#ttmChat .ch-h button{background:none;border:0;color:var(--text,#e8e6e1);font-size:20px;cursor:pointer;line-height:1}
#ttmChat .ch-b{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:8px}#ttmChat .ch-m{max-width:84%;padding:8px 11px;border-radius:12px;font-size:14px;line-height:1.45;white-space:pre-wrap;word-break:break-word;background:rgba(255,255,255,.07);align-self:flex-start}#ttmChat .ch-m.me{align-self:flex-end;background:rgba(232,176,56,.22)}#ttmChat .ch-m small{display:block;margin-top:3px;font-size:10.5px;color:var(--mute,#9a978f)}#ttmChat .ch-m u{float:right;margin-left:8px;cursor:pointer;color:var(--mute,#9a978f);font-size:11px;text-decoration:none}
#ttmChat .ch-f{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line,#2a2a2e)}#ttmChat .ch-f textarea{flex:1;resize:none;background:rgba(255,255,255,.05);border:1px solid var(--line,#2a2a2e);color:var(--text,#e8e6e1);border-radius:10px;padding:9px 10px;font:inherit;font-size:14px;height:66px;min-height:66px;max-height:170px;line-height:1.4;overflow-y:auto}#ttmChat .ch-f button{background:var(--gold,#e8b038);color:#111;border:0;border-radius:10px;padding:0 16px;font:inherit;font-weight:800;cursor:pointer}
#ttmChat .ch-c{display:flex;justify-content:space-between;gap:8px;padding:10px 12px;border:1px solid var(--line,#2a2a2e);border-radius:10px;cursor:pointer;background:rgba(255,255,255,.03)}#ttmChat .ch-c i{font-style:normal;background:#e0554d;color:#fff;border-radius:999px;padding:0 7px;font-size:12px;height:18px}
#ttmLive{background:linear-gradient(90deg,rgba(232,176,56,.22),rgba(232,176,56,.1));border-bottom:1px solid var(--gold,#e8b038);padding:9px 16px;display:flex;gap:12px;align-items:center;justify-content:center;flex-wrap:wrap;font-size:14px;color:var(--text,#e8e6e1);position:relative;z-index:50}#ttmLive b{color:var(--gold2,#e8b038);letter-spacing:.06em;font-size:12px}#ttmLive a{background:var(--gold,#e8b038);color:#111;border-radius:999px;padding:5px 14px;font-weight:800;text-decoration:none}`;
document.head.appendChild(css2);
const CH = {open: false, msgs: [], sel: null, who: {}, t: null, ready: false};
const isAdm = () => !!(PROF && PROF.is_admin), chatOK = () => on() && !!USER;
// Pro / Team / admin message TTM directly; everyone else writes to the TTM Mod group. Moderators (badge) answer that group from an Inbox; the admin sees both.
const isMod = () => !!(PROF && !PROF.is_admin && Array.isArray(PROF.badges) && PROF.badges.indexOf('mod') >= 0), isInb = () => isAdm() || isMod();
const canDm = () => !!(PROF && (PROF.is_admin || PROF.team || (Array.isArray(PROF.badges) && PROF.badges.indexOf('team') >= 0) || (PROF.plan === 'pro' && !(PROF.plan_until && new Date(PROF.plan_until) < new Date()))));
const chLabel = () => isInb() ? 'Inbox' : canDm() ? 'Message TTM' : 'Message a Mod';
const chUnread = () => CH.msgs.filter(m => !m.seen && (isAdm() ? !m.from_admin : m.from_admin)).length;
function chatUi(){
  let b = $('ttmChatBtn');
  if(!chatOK()){ if(b) b.remove(); const p = $('ttmChat'); if(p) p.remove(); clearInterval(CH.t); CH.t = null; return; }
  if(!b){ b = document.createElement('button'); b.id = 'ttmChatBtn'; document.body.appendChild(b);
    const p = document.createElement('div'); p.id = 'ttmChat'; p.innerHTML = '<div class="ch-h"><button id="chBack" style="display:none" aria-label="Back">‹</button><b id="chTitle">Message TTM</b><button id="chX" aria-label="Close">×</button></div><div class="ch-b" id="chBody"></div><div id="chPrev" style="display:none;padding:6px 10px 0;border-top:1px solid var(--line,#2a2a2e)"></div><div id="chEmo" style="display:none;flex-wrap:wrap;gap:2px;padding:6px 8px;border-top:1px solid var(--line,#2a2a2e);max-height:96px;overflow:auto"></div><div class="ch-f" id="chFoot"><button id="chEmoBtn" title="Emoji" style="padding:0 10px;font-size:17px">😊</button><button id="chImg" title="Add a photo or screenshot" style="padding:0 11px;font-size:17px">📷</button><input type="file" id="chFile" accept="image/*" style="display:none"><textarea id="chIn" maxlength="2000" placeholder="Write a message"></textarea><button id="chSend">Send</button></div>'; document.body.appendChild(p); { const fi = p.querySelector('#chFile'), ti = p.querySelector('#chIn'); fi.addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if(f) chPick(f); }); ti.addEventListener('paste', ev => { const it = Array.from((ev.clipboardData || {}).items || []).find(x => x.type && x.type.indexOf('image/') === 0); if(it){ ev.preventDefault(); chPick(it.getAsFile()); } }); }
    $('chIn').addEventListener('input', ev => { const z = ev.target; z.style.height = 'auto'; z.style.height = Math.min(170, Math.max(66, z.scrollHeight + 2)) + 'px'; });   // the box grows as you type
    $('chIn').addEventListener('keydown', ev => { if(ev.key === 'Enter' && !ev.shiftKey){ ev.preventDefault(); chatSend(); } });
    { const eb = $('chEmo'); eb.innerHTML = EMO.map(k => `<button type="button" data-ce="${k}" style="background:none;border:0;font-size:19px;cursor:pointer;padding:2px 3px">${k}</button>`).join('');
      $('chEmoBtn').addEventListener('click', () => { eb.style.display = eb.style.display === 'none' ? 'flex' : 'none'; });
      eb.addEventListener('click', ev => { const k = ev.target.closest && ev.target.closest('[data-ce]'); if(!k) return; const ti = $('chIn'), e0 = k.dataset.ce, a = ti.selectionStart == null ? ti.value.length : ti.selectionStart, z = ti.selectionEnd == null ? a : ti.selectionEnd; ti.value = ti.value.slice(0, a) + e0 + ti.value.slice(z); ti.focus(); ti.selectionStart = ti.selectionEnd = a + e0.length; }); } }

  const n = chUnread(); b.innerHTML = chLabel() + (n ? `<i>${n}</i>` : '');
  if(!CH.t){ CH.t = setInterval(() => { if(!document.hidden && (!window.TTM_NOPOLL || (window.TTM_CHATPOLL && CH.open))) chatLoad(); }, 10000); chatLoad(); }
  if(location.hash === '#chat'){ try{ history.replaceState(null, '', location.pathname + location.search); }catch(err){} chatToggle(true); }
}
const css5 = document.createElement('style');
const cssM = document.createElement('style');
cssM.textContent = '@media(max-width:640px){header.top .inner,.site-inner{flex-wrap:wrap;gap:8px;padding:10px 12px;align-items:center}header.top .brandname,.site-inner .brandname{display:none}'
  + 'header.top img.logo,.site-inner img.logo{height:38px;flex:0 0 auto}header.top .inner>img.logo{margin-right:auto}.site-inner>img.logo{margin:0 auto}'
  + '.site-inner>.back-link{flex:0 0 auto;color:#f5f3ee;border-color:#e8b038;background:#1a1a1d;font-size:13px;font-weight:700;padding:7px 11px}'
  + '.eye-btn{flex:0 0 auto!important;width:38px;height:38px;padding:0!important;display:inline-flex;align-items:center;justify-content:center;border-radius:50%;margin:0!important}'
  + 'header.top .inner>.acct-btn,header.top .inner>a.acct-btn,.site-inner>.acct-btn,.site-inner>.tg-btn,.site-inner>#ttmCommBtn,.site-inner>.hdr,header.top .inner>#ttmCommBtn{flex:1 1 calc(25% - 8px);max-width:none!important;min-width:0;text-align:center;justify-content:center;font-size:12px;padding:7px 4px;overflow:visible;text-overflow:clip;margin:0!important;line-height:1.3}}@media(max-width:640px){.rr-wrap,.tf-scroll,.bm-wrap{overflow-x:auto;-webkit-overflow-scrolling:touch}.rr-tbl:not(.ins-cards) th:first-child,.rr-tbl:not(.ins-cards) td:first-child,.bm-tbl th:first-child,.bm-tbl td:first-child{position:sticky;left:0;z-index:2;background:var(--card,#17171a);box-shadow:3px 0 6px rgba(0,0,0,.45)}.rr-tbl:not(.ins-cards) td,.rr-tbl:not(.ins-cards) th,.tf-table td,.tf-table th{padding-left:8px;padding-right:8px}.tf-table,.rr-tbl:not(.ins-cards){font-size:13px}}';
document.head.appendChild(cssM);
css5.textContent = `#ttmCommBtn{text-decoration:none;font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap}#ttmCommBtn i{font-style:normal;background:#e0554d;color:#fff;border-radius:999px;padding:1px 7px;margin-left:8px;font-size:12px}#ttmCommBtn.hdr{display:inline-flex;align-items:center;border:1px solid var(--gold,#e8b038);color:#0b0b0c;border-radius:999px;padding:7px 14px;margin-right:8px;background:var(--gold,#e8b038)}#ttmCommBtn.hdr:hover{background:var(--gold2,#e8b038)}#ttmCommBtn.fab{position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:2600;background:var(--gold,#e8b038);color:#111;border-radius:999px;padding:11px 16px;box-shadow:0 6px 22px rgba(0,0,0,.5);font-size:13.5px}`;
document.head.appendChild(css5);
const RMU = {};
// read state is kept in the member's settings too, so a room read on the phone is not "new" on the desktop (and the other way round)
let SYNCT = null; const syncPrefs = () => { clearTimeout(SYNCT); SYNCT = setTimeout(() => { try{ if(USER && on() && typeof prefSave === 'function') prefSave(); }catch(err){} }, 2500); };
const rmSeenGet = r => { let a = null; try{ const v = localStorage.getItem('ttm_rmseen_' + r); a = v == null ? null : +v; }catch(err){} const b = PREFS && PREFS.rmseen && PREFS.rmseen[r] != null ? +PREFS.rmseen[r] : null; return a == null ? b : b == null ? a : Math.max(a, b); };
const rmSeenSet = (r, id) => { try{ localStorage.setItem('ttm_rmseen_' + r, String(id)); }catch(err){} if(!PREFS.rmseen) PREFS.rmseen = {}; if(!(+PREFS.rmseen[r] >= +id)){ PREFS.rmseen[r] = +id; syncPrefs(); } };
async function rmUnread(){
  if(!on() || !USER) return;
  for(const r of ROOMS){ const k = r[0]; if(!rmCan(k) || !rmVis(k)){ RMU[k] = 0; continue; }
    const x = await api(`/rest/v1/ttm_room_msgs?select=id,user_id&room=eq.${k}&order=id.desc&limit=30`); if(!x.ok || !Array.isArray(x.json)) continue;
    const top = x.json.length ? x.json[0].id : 0, seen = rmSeenGet(k), viewing = rmLive() && RM.room === k && !document.hidden;
    if(seen == null || viewing){ rmSeenSet(k, top); RMU[k] = 0; } else RMU[k] = x.json.filter(m => m.id > seen && m.user_id !== USER.id).length; }
  commBtn(); rmTabs();
}
setInterval(() => { if(!window.TTM_NOPOLL && !document.hidden) rmUnread(); }, 30000); setTimeout(rmUnread, 3000);
function commHref(){ return TERM === 'crypto' ? '#community' : BASE + 'crypto/index.html' + (window.innerWidth >= 1100 ? '?dock=1' : '#community'); }
function commBtn(){
  let b = $('ttmCommBtn'); if(!b){ b = document.createElement('a'); b.id = 'ttmCommBtn'; document.body.appendChild(b); }
  { const n = Object.keys(RMU).reduce((t, k) => t + RMU[k], 0), h = 'Community Chat' + (n ? `<i>${n > 99 ? '99+' : n}</i>` : ''); if(b.innerHTML !== h) b.innerHTML = h; }
  b.href = commHref();
  const wide = window.innerWidth > 760, ac = $('acctBtn');
  if(wide && ac && ac.parentNode){ b.className = 'hdr'; if(b.nextSibling !== ac) ac.parentNode.insertBefore(b, ac); }
  else { b.className = 'fab'; if(b.parentNode !== document.body) document.body.appendChild(b); }
}
window.addEventListener('resize', () => { try{ commBtn(); }catch(err){} });
function chatToggle(v){ const p = $('ttmChat'); if(!p) return; CH.open = v; p.classList.toggle('open', v); if(v){ chatPaint(); chatSeen(); } }
function armTap(t, txt){ if(t.dataset.arm === '1') return true; t.dataset.arm = '1'; const old = t.textContent; t.textContent = txt || 'tap again to delete'; t.style.color = '#e0554d'; setTimeout(() => { t.dataset.arm = ''; t.textContent = old; t.style.color = ''; }, 3500); return false; }
async function delRow(path){ const r = await api(path, {method: 'DELETE', headers: {Prefer: 'return=representation'}}); return r.ok && Array.isArray(r.json) && r.json.length > 0; }
async function chatLoad(){
  if(!chatOK()) return;
  const r = await api(isInb() ? '/rest/v1/ttm_chat?select=*&order=ts.desc&limit=400' : `/rest/v1/ttm_chat?select=*&member_id=eq.${USER.id}&order=ts.desc&limit=200`);
  if(!r.ok || !Array.isArray(r.json)) return;
  const old = JSON.stringify(CH.msgs.map(m => [m.id, m.seen])); CH.msgs = r.json.slice().reverse();
  if(isInb()){ const need = [...new Set(CH.msgs.map(m => m.member_id))].filter(id => !CH.who[id]); if(need.length){ const p = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle&id=in.(' + need.join(',') + ')'); if(p.ok && Array.isArray(p.json)) p.json.forEach(x => { CH.who[x.id] = x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') : x.email; }); }  CH.msgs.forEach(m => { if(!CH.who[m.member_id] && m.who) CH.who[m.member_id] = m.who; }); }
  if(JSON.stringify(CH.msgs.map(m => [m.id, m.seen])) !== old){ const b = $('ttmChatBtn'); const n = chUnread(); if(b) b.innerHTML = chLabel() + (n ? `<i>${n}</i>` : ''); if(CH.open){ chatPaint(); chatSeen(); } }
}
function chatPaint(){
  const body = $('ttmChat') && $('chBody'); if(!body) return; const adm = isInb(), list = adm && !CH.sel;
  $('chBack').style.display = adm && CH.sel ? '' : 'none'; $('chFoot').style.display = list ? 'none' : ''; $('chTitle').textContent = adm ? (CH.sel ? (CH.who[CH.sel] || 'Member') : (isMod() ? 'Mod inbox' : 'Inbox')) : (canDm() ? 'Message TTM' : 'Message a Mod');
  const tm = t => new Date(t).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'}); const atBottom = body.scrollHeight - body.scrollTop - body.clientHeight < 60;
  if(list && CH.pick){ $('chTitle').textContent = 'New message'; $('chBack').style.display = '';
    const q = (CH.q || '').toLowerCase(), M = (CH.members || []).filter(m => !q || ((m.email || '') + ' ' + (m.tg_handle || '')).toLowerCase().indexOf(q) >= 0).slice(0, 80);
    body.innerHTML = `<input id="chFind" value="${e(CH.q || '')}" placeholder="Search members by name or email" autocomplete="off" style="width:100%;margin:0 0 8px;padding:8px;border-radius:8px;border:1px solid var(--line,#333);background:#0f0f12;color:inherit">` + (CH.members ? (M.length ? M.map(m => `<div class="ch-c" data-chnew="${e(m.id)}"><span style="pointer-events:none"><b>${e(m.tg_handle ? '@' + String(m.tg_handle).replace(/^@/, '') : (m.email || 'Member'))}</b><br><small style="color:var(--mute)">${e(m.email || '')}</small></span></div>`).join('') : '<p style="color:var(--mute);font-size:13px">No match.</p>') : '<p style="color:var(--mute);font-size:13px">Loading members…</p>'); return; }
  if(list){
    const g = {}; CH.msgs.forEach(m => { (g[m.member_id] = g[m.member_id] || []).push(m); });
    const ids = Object.keys(g).sort((a, b) => new Date(g[b][g[b].length - 1].ts) - new Date(g[a][g[a].length - 1].ts));
    body.innerHTML = (isAdm() ? '<button id="chNew" style="width:100%;margin:0 0 8px;padding:9px;border-radius:8px;border:1px solid var(--gold,#e8b038);background:transparent;color:var(--gold,#e8b038);font-weight:800;cursor:pointer">＋ New message to a member</button>' : '') + (ids.length ? ids.map(id => { const l = g[id], last = l[l.length - 1], un = l.filter(m => !m.from_admin && !m.seen).length; const md = l.some(m => m.chan === 'mod'); return `<div class="ch-c" data-chc="${e(id)}"><span style="pointer-events:none"><b>${e(CH.who[id] || 'Member')}</b>${isAdm() ? (md ? ' <small style="color:#9ab8ff;font-weight:700">· Mod group</small>' : ' <small style="color:var(--gold,#e8b038);font-weight:700">· Pro</small>') : ''}<br><small style="color:var(--mute)">${e((last.from_admin ? 'You: ' : '') + (last.body ? last.body.slice(0, 60) : '\U0001F4F7 Photo'))}</small></span>${un ? `<i style="pointer-events:none">${un}</i>` : ''}</div>`; }).join('') : '<p style="color:var(--mute);font-size:13px;margin:6px 2px">No messages yet. Pro members write to you directly; everyone else writes to the Mod group. You see both here.</p>');
  } else {
    const l = CH.msgs.filter(m => adm ? m.member_id === CH.sel : true);
    body.innerHTML = l.length ? l.map(m => { const me = adm ? m.from_admin : !m.from_admin; return `<div class="ch-m ${me ? 'me' : ''}">${adm || !m.from_admin ? `<u data-chdel="${m.id}" title="Delete">delete</u>` : ''}${m.body ? e(m.body) : ''}${rmImgOk(m.img) ? `<a href="${e(m.img)}" target="_blank" rel="noopener noreferrer"><img class="rm-img" loading="lazy" src="${e(m.img)}" alt="Photo"></a>` : ''}<small>${me ? 'You' : (adm ? e(CH.who[CH.sel] || 'Member') : 'TTM')} · ${tm(m.ts)}${me && adm ? (m.seen ? ' · read' : '') : (me && m.seen ? ' · read' : '')}</small></div>`; }).join('') : '<p style="color:var(--mute);font-size:13px;margin:6px 2px">' + (canDm() ? 'Write a private message to TTM. You get a notification on your phone when TTM replies (turn on Phone alerts in your Account card).' : 'Write to the TTM Mod team. A moderator will reply here, and you get a notification on your phone when they do (turn on Phone alerts in your Account card). Direct messages to TTM are included with the Pro plan.') + '</p>';
    if(atBottom || CH.force){ body.scrollTop = body.scrollHeight; CH.force = false; }
  }
}
async function chatSeen(){
  if(!CH.open) return; const adm = isInb(); let q = null;
  if(adm){ if(CH.sel) q = `member_id=eq.${CH.sel}&from_admin=eq.false&seen=eq.false`; } else q = `member_id=eq.${USER.id}&from_admin=eq.true&seen=eq.false`;
  if(!q || !CH.msgs.some(m => !m.seen && (adm ? !m.from_admin && m.member_id === CH.sel : m.from_admin))) return;
  await api('/rest/v1/ttm_chat?' + q, {method: 'PATCH', body: JSON.stringify({seen: true}), headers: {Prefer: 'return=minimal'}});
  CH.msgs.forEach(m => { if(adm ? (!m.from_admin && m.member_id === CH.sel) : m.from_admin) m.seen = true; }); chatUi();
}
function chPrev(){ const d = $('chPrev'); if(!d) return; if(!CH.pend){ d.style.display = 'none'; d.innerHTML = ''; return; } d.style.display = ''; d.innerHTML = `<div style="position:relative;display:inline-block"><img src="${CH.pend.url}" alt="" style="max-height:90px;max-width:160px;border-radius:8px;display:block"><button id="chPrevX" title="Remove" style="position:absolute;top:-6px;right:-6px;width:20px;height:20px;border-radius:50%;border:0;background:#e0554d;color:#fff;font-size:13px;line-height:1;cursor:pointer;padding:0">×</button></div>`; }
async function chPick(file){
  const b = $('chBody'), msg = t => { if(b) b.insertAdjacentHTML('beforeend', '<p style="color:#e0554d;font-size:12.5px">' + e(t) + '</p>'); };
  if(!file || file.type.indexOf('image/') !== 0){ msg('Pick an image file.'); return; }
  if(file.type === 'image/gif'){ if(file.size > 2e6){ msg('That GIF is over 2 MB.'); return; } CH.pend = {blob: file, url: URL.createObjectURL(file)}; chPrev(); return; }
  try{ const bmp = await createImageBitmap(file), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)); if(blob && blob.size > 1.9e6) blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.6));
    if(!blob || blob.size > 2e6){ msg('That image is too large. Try a smaller screenshot.'); return; }
    CH.pend = {blob, url: URL.createObjectURL(blob)}; chPrev(); }catch(err){ msg('Could not read that image.'); }
}
async function chatSend(){
  const i = $('chIn'), txt = (i.value || '').trim(); if(!txt && !CH.pend) return; const adm = isInb(); if(adm && !CH.sel) return;
  const sb = $('chSend'), b = $('chBody'), fail = t => { if(b) b.insertAdjacentHTML('beforeend', '<p style="color:#e0554d;font-size:12.5px">' + e(t) + '</p>'); if(sb) sb.disabled = false; };
  if(sb) sb.disabled = true; let img = null;
  if(CH.pend){
    const t = await token(), mime = CH.pend.blob.type === 'image/gif' ? 'image/gif' : 'image/jpeg', path = USER.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + (mime === 'image/gif' ? '.gif' : '.jpg');
    const up = await fetch(CFG.url + '/storage/v1/object/room-pending/' + path, {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': mime}, body: CH.pend.blob});
    if(!up.ok){ fail('Could not upload the photo. It must be under 2 MB.'); return; }
    let sc = null; try{ const r = await fetch(CFG.url + '/functions/v1/scan-image', {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'}, body: JSON.stringify({path, type: mime})}); sc = await r.json(); }catch(x){}
    if(!sc || !sc.ok){ fail(sc && sc.reason ? 'Photo blocked: ' + sc.reason + '.' : 'Could not check the photo, so it was not sent. Try again.'); CH.pend = null; chPrev(); return; }
    img = sc.url;
  }
  i.value = ''; i.style.height = ''; CH.force = true;
  const row = {member_id: adm ? CH.sel : USER.id, from_admin: adm, body: txt}; if(img) row.img = img;
  const r = await api('/rest/v1/ttm_chat', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(row)});
  if(!r.ok){ i.value = txt; fail(img ? 'Could not send the photo. The "dm_images.sql" database step may still be missing.' : 'Could not send. The database step dm_mod_group.sql may still be missing.'); return; }
  CH.pend = null; chPrev(); if(sb) sb.disabled = false;
  await chatLoad(); chatPaint();
}
// live sessions
const LIVE = {rows: [], t: 0};
const LVCOLS = 'id,title,starts_at,note,announced,reminded,repeat_days,repeat_dow', LVT = ['free', 'premium', 'pro'], LVTN = {free: 'Free', premium: 'Premium', pro: 'Pro', team: 'the TTM Team', beta: 'Beta testers'};
const myTier = () => { if(!PROF) return 0; if(PROF.is_admin) return 2; if(PROF.plan_until && new Date(PROF.plan_until) < new Date()) return 0; return PROF.plan === 'pro' ? 2 : PROF.plan === 'premium' ? 1 : 0; };
const lvNeed = s => Math.max(0, LVT.indexOf(s && s.min_tier || 'free'));
const lvGrp = s => s && (s.min_tier === 'team' || s.min_tier === 'beta') ? s.min_tier : null;
const lvOpen = s => { const g = lvGrp(s); if(g) return !!(PROF && (PROF.is_admin || PROF.team || (g === 'beta' && PROF.beta))); return myTier() >= lvNeed(s); };
async function liveSel(q){ let r = await api('/rest/v1/ttm_live?select=' + LVCOLS + ',min_tier,ended_at&' + q); if(!r.ok) r = await api('/rest/v1/ttm_live?select=' + LVCOLS + ',min_tier&' + q); if(!r.ok) r = await api('/rest/v1/ttm_live?select=' + LVCOLS + '&' + q); return r; }   // second try works before live_tiers.sql has been run
async function liveLoad(){ if(!on() || !USER) return; const r = await liveSel('starts_at=gt.' + encodeURIComponent(new Date(Date.now() - 6 * 3600e3).toISOString()) + '&order=starts_at.asc&limit=20'); if(r.ok && Array.isArray(r.json)){ LIVE.rows = r.json; liveBanner(); } }
async function liveJoin(id){
  const s = LIVE.rows.find(x => String(x.id) === String(id)); if(!s) return;
  const need = lvNeed(s);
  if(lvGrp(s) && !lvOpen(s)){ openAuth(`<p><b>${e(s.title)}</b> is a live session for <b>${e(LVTN[lvGrp(s)])}</b> only.</p><div class="row"><button class="ttm-btn ghost" id="authClose">Close</button></div>`); return; }
  if(!lvGrp(s) && myTier() < need){ openAuth(`<p><b>${e(s.title)}</b> is a live session for <b>${e(LVTN[LVT[need]])}</b> members${need === 1 ? ' and above' : ''}. You are on <b>${e(pname(PROF ? PROF.plan : 'free'))}</b>, so you need to be a ${e(LVTN[LVT[need]])} member to join this one.</p><div class="row"><button class="ttm-btn" id="lockDm">Ask TTM about upgrading</button><button class="ttm-btn ghost" id="authClose">Close</button></div>`); return; }
  const w = window.open('', '_blank'); const r = await api('/rest/v1/rpc/ttm_live_link', {method: 'POST', body: JSON.stringify({p_id: +s.id})});
  const u = r.ok && typeof r.json === 'string' ? r.json : (r.ok && r.json && r.json.ttm_live_link) || '';
  if(/^https?:\/\//i.test(u)){ if(w) w.location.href = u; else location.href = u; } else { if(w) w.close(); openAuth('<p>Your plan does not include this live session, or the link is not available yet. Try again in a moment.</p><div class="row"><button class="ttm-btn ghost" id="authClose">Close</button></div>'); }
}
// Admin: pending TTM Session requests pop up when the terminal opens (or the tab is shown again), so one you have not accepted from your phone is not missed.
// Checked on load and when the tab comes back into view only (no polling). "Later" hides it for this browser session; the requests show again next time.
let SESSPOP_AT = 0;
async function sessPending(force){ try{
  if(!(USER && PROF && PROF.is_admin) || !on()) return; const now = Date.now(); if(!force && now - SESSPOP_AT < 120000) return; SESSPOP_AT = now;
  const r = await api('/rest/v1/ttm_sess_req?select=id,user_id,start_at,minutes,topic,created_at&status=eq.pending&end_at=gt.' + encodeURIComponent(new Date().toISOString()) + '&order=start_at.asc&limit=20'); if(!r.ok || !Array.isArray(r.json) || !r.json.length) return;
  let seen = []; try{ seen = JSON.parse(sessionStorage.getItem('ttm_sesspop') || '[]'); }catch(e){} const fresh = r.json.filter(x => seen.indexOf(x.id) < 0); if(!fresh.length || document.getElementById('ttmSessPop')) return;
  const who = {}; try{ const ids = [...new Set(fresh.map(x => x.user_id))].join(','); const pr = await api('/rest/v1/ttm_profiles?select=id,tg_handle,email&id=in.(' + ids + ')'); if(pr.ok && Array.isArray(pr.json)) pr.json.forEach(x => { who[x.id] = x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') : String(x.email || 'Member').split('@')[0]; }); }catch(e){}
  const fmt = t => new Date(t).toLocaleString(undefined, {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const o = document.createElement('div'); o.id = 'ttmSessPop'; o.style.cssText = 'position:fixed;inset:0;z-index:100010;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:14px';
  o.innerHTML = '<div style="max-width:420px;width:100%;max-height:86vh;overflow:auto;background:#17171c;border:1px solid #e8b038;border-radius:14px;padding:16px;color:#e6e6ea;font:14px/1.45 system-ui,sans-serif"><div style="font-size:16px;font-weight:800;color:#e8b038;margin-bottom:4px">🎥 ' + (fresh.length === 1 ? 'A session request is waiting' : fresh.length + ' session requests are waiting') + '</div><div style="color:#9a9aa5;font-size:12.5px;margin-bottom:10px">Not accepted yet. Open Sessions to accept or decline.</div>'
    + fresh.map(x => '<div style="border:1px solid #33333b;border-radius:10px;padding:9px 11px;margin-bottom:8px"><b>' + e(who[x.user_id] || 'A member') + '</b> <span style="color:#9a9aa5">· ' + e(String(x.minutes)) + ' min</span><div style="color:#e8b038;font-weight:700">' + e(fmt(x.start_at)) + '</div>' + (x.topic ? '<div style="color:#b7bac4;font-size:13px;margin-top:2px">' + e(String(x.topic).slice(0, 160)) + '</div>' : '') + '</div>').join('')
    + '<a href="' + BASE + 'sessions/index.html" style="display:block;text-align:center;background:linear-gradient(#f0c24a,#e8b038);color:#111;border-radius:9px;padding:10px;font-weight:800;text-decoration:none;margin-top:4px">Open Sessions</a><button type="button" id="ttmSessLater" style="width:100%;margin-top:8px;background:#16161b;color:#cfcfd6;border:1px solid #33333b;border-radius:9px;padding:9px;cursor:pointer;font:inherit">Later</button></div>';
  const later = () => { try{ sessionStorage.setItem('ttm_sesspop', JSON.stringify(seen.concat(fresh.map(x => x.id)))); }catch(e){} o.remove(); };
  o.addEventListener('click', ev => { if(ev.target === o || ev.target.id === 'ttmSessLater') later(); }); document.body.appendChild(o);
}catch(e){} }
document.addEventListener('visibilitychange', () => { if(!document.hidden) sessPending(); });
function liveBanner(){
  let b = $('ttmLive'); const now = Date.now(), s = LIVE.rows.find(x => !x.ended_at && new Date(x.starts_at).getTime() > now - 6 * 3600e3 && new Date(x.starts_at).getTime() < now + 7 * 864e5);
  if(!USER || !s){ if(b) b.remove(); try{ if(window.ttmSessPlace) window.ttmSessPlace(); }catch(x){} return; }
  if(!b){ b = document.createElement('div'); b.id = 'ttmLive'; document.body.insertBefore(b, document.body.firstChild); }
  const t = new Date(s.starts_at).getTime(), mins = Math.round((t - now) / 60000), when = new Date(t).toLocaleString([], {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'});
  const st = mins <= 0 ? 'LIVE NOW' : mins <= 60 ? 'LIVE IN ' + mins + ' MIN' : 'LIVE SESSION';
  const need = lvNeed(s), lock = !lvOpen(s), grp = lvGrp(s);
  b.innerHTML = `<b>${st}</b><span>${e(s.title)} · ${e(when)}${grp ? ` · ${grp === 'team' ? 'Team only' : 'Beta testers only'}` : need ? ` · ${e(LVTN[LVT[need]])}${need === 1 ? '+' : ' only'}` : ''}</span><a href="#" data-lvjoin="${e(s.id)}">${lock ? '🔒 Join on Zoom' : 'Join on Zoom'}</a>${PROF && PROF.is_admin && mins <= 15 ? `<a href="#" data-lvend="${e(s.id)}" style="margin-left:10px;opacity:.85">End session</a>` : ''}`;
  try{ if(window.ttmSessPlace) window.ttmSessPlace(); }catch(x){}
  if(!b.dataset.wired){ b.dataset.wired = '1'; b.addEventListener('click', async ev => { const z = ev.target.closest('[data-lvend]'); if(z){ ev.preventDefault(); const id = z.dataset.lvend, r = await api('/rest/v1/ttm_live?id=eq.' + id, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({ended_at: new Date().toISOString()})}); if(r.ok){ const row = LIVE.rows.find(x => String(x.id) === String(id)); if(row) row.ended_at = new Date().toISOString(); liveBanner(); } else alert('Could not end the session. Run supabase/live_end.sql in Supabase first.'); return; } const a = ev.target.closest('[data-lvjoin]'); if(!a) return; ev.preventDefault(); liveJoin(a.dataset.lvjoin); }); }
}
setInterval(() => { if(!window.TTM_NOPOLL) liveLoad(); }, 60000); setInterval(liveBanner, 30000); setTimeout(liveLoad, 2500);
const LVD = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']], LV = {edit: null};
const lvDays = () => Array.from(document.querySelectorAll('.lvDow')).filter(c => c.checked).map(c => +c.value);
const lvDowOf = x => Array.isArray(x.repeat_dow) && x.repeat_dow.length ? x.repeat_dow : x.repeat_days ? [new Date(x.starts_at).getDay()] : [];
function lvReset(){ LV.edit = null; ['lvTitle', 'lvWhen', 'lvUrl', 'lvNote'].forEach(i => { if($(i)) $(i).value = ''; }); if($('lvTier')) $('lvTier').value = 'free'; document.querySelectorAll('.lvDow').forEach(c => { c.checked = false; }); if($('lvAdd')) $('lvAdd').textContent = 'Add session'; if($('lvCancel')) $('lvCancel').style.display = 'none'; }
async function lvEdit(id){ const x = LIVE.rows.find(r => String(r.id) === String(id)); if(!x) return; LV.edit = x.id; const d = new Date(x.starts_at), z = n => String(n).padStart(2, '0');
  let zu = x.zoom_url || ''; if(!zu){ const q = await api('/rest/v1/rpc/ttm_live_link', {method: 'POST', body: JSON.stringify({p_id: +x.id})}); zu = q.ok ? (typeof q.json === 'string' ? q.json : '') : ''; }
  $('lvTier').value = x.min_tier || 'free';
  $('lvTitle').value = x.title; $('lvWhen').value = d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()) + 'T' + z(d.getHours()) + ':' + z(d.getMinutes()); $('lvUrl').value = zu; $('lvNote').value = x.note || '';
  const ds = lvDowOf(x); document.querySelectorAll('.lvDow').forEach(c => { c.checked = ds.indexOf(+c.value) >= 0; }); $('lvAdd').textContent = 'Save changes'; $('lvCancel').style.display = ''; $('lvTitle').scrollIntoView({block: 'center', behavior: 'smooth'}); $('lvNoteMsg').textContent = 'Editing. This changes the next session, and the series carries on from it.'; }
function lvAdminHtml(){ return `<div class="rr-card"><h3>Live sessions (Zoom)</h3><p class="calendar-note" style="margin:0 0 10px">Add a session and members see it in the live sessions list, and get a reminder 15 minutes before it starts. Tick the days it repeats on and the next date is created by itself after each reminder. Press Edit on the upcoming one to change the name, time, link or days; delete it to stop the series. Every member with Phone alerts on gets a notification both times. Times use your own clock. Repeating sessions skip your Time off (Sessions page): a date inside it is dropped and the next free date is shown.</p>
  <div style="display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))"><input id="lvTitle" placeholder="Title, e.g. Weekly market live" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"><input id="lvWhen" type="datetime-local" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"><input id="lvUrl" placeholder="Zoom link" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"><input id="lvNote" placeholder="Short note (optional)" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"><label style="display:flex;flex-direction:column;gap:3px;font-size:11px;color:var(--mute)">Who can open the Zoom link<select id="lvTier" style="background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--text);border-radius:8px;padding:9px 10px;font:inherit"><option value="free">Everyone (Free, Premium and Pro)</option><option value="premium">Premium and Pro</option><option value="pro">Pro only</option><option value="beta">Beta testers only (and Team)</option><option value="team">Team only</option></select></label><div id="lvDays" style="grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap;align-items:center"><small style="color:var(--mute);margin-right:4px">Repeat on</small>${LVD.map(d => `<label style="display:inline-flex;gap:4px;align-items:center;padding:6px 9px;border:1px solid var(--line);border-radius:8px;cursor:pointer"><input type="checkbox" class="lvDow" value="${d[0]}">${d[1]}</label>`).join('')}<button type="button" class="rr-btn ghost sm" id="lvDaily">Every day</button><button type="button" class="rr-btn ghost sm" id="lvNone">None</button></div></div>
  <div class="rr-acts" style="margin:10px 0 0"><button class="rr-btn sm" id="lvAdd">Add session</button><button class="rr-btn ghost sm" id="lvCancel" style="display:none">Cancel edit</button></div><p class="calendar-note" id="lvNoteMsg" style="margin:8px 0 0"></p><div id="lvList"></div></div>`; }
async function lvLoad(){ const l = $('lvList'); if(!l) return; const r = await liveSel('order=starts_at.asc&limit=30&starts_at=gt.' + encodeURIComponent(new Date(Date.now() - 864e5).toISOString()));
  if(!r.ok){ l.innerHTML = '<div class="rr-warn y" style="margin-top:10px"><b>One database step is missing.</b> Run supabase/messaging.sql in the Supabase SQL editor, then refresh.</div>'; return; }
  LIVE.rows = r.json || []; l.innerHTML = LIVE.rows.length ? `<div class="rr-wrap" style="margin-top:10px"><table class="rr-tbl"><thead><tr><th>Session</th><th>Link for</th><th>When</th><th>Posted</th><th>Reminded</th><th></th></tr></thead><tbody>${LIVE.rows.map(x => `<tr><td>${e(x.title)}${lvDowOf(x).length ? ` <small style="color:var(--mute)">(repeats ${lvDowOf(x).length === 7 ? 'daily' : LVD.filter(d => lvDowOf(x).indexOf(d[0]) >= 0).map(d => d[1]).join(', ')})</small>` : ''}</td><td>${x.min_tier === 'team' ? 'Team only' : x.min_tier === 'beta' ? 'Beta testers + Team' : x.min_tier === 'pro' ? 'Pro only' : x.min_tier === 'premium' ? 'Premium + Pro' : 'Everyone'}</td><td>${e(new Date(x.starts_at).toLocaleString([], {weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}))}</td><td>${x.announced ? 'Yes' : 'Waiting'}</td><td>${x.reminded ? 'Yes' : 'Waiting'}</td><td style="white-space:nowrap"><button class="rr-btn ghost sm" data-lved="${x.id}">Edit</button> <button class="rr-btn ghost sm" data-lvdel="${x.id}">Delete</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="calendar-note" style="margin:10px 0 0">No upcoming sessions.</p>'; liveBanner(); }
async function lvAdd(){ const n = $('lvNoteMsg'), title = ($('lvTitle').value || '').trim(), w = $('lvWhen').value, url = ($('lvUrl').value || '').trim();
  if(!title || !w || !/^https?:\/\//i.test(url)){ n.textContent = 'Add a title, a date and time, and a Zoom link starting with https://'; return; }
  const t = new Date(w); if(!(t.getTime() > Date.now())){ n.textContent = 'Pick a time in the future.'; return; }
  const ds = lvDays(), body = {title, starts_at: t.toISOString(), zoom_url: url, note: ($('lvNote').value || '').trim() || null, repeat_days: ds.length ? 7 : 0, repeat_dow: ds, min_tier: $('lvTier').value || 'free'}; n.textContent = 'Saving…';
  let off = false; try{ const bk = await api('/rest/v1/ttm_sess_blocks?select=id&limit=1&start_at=lte.' + encodeURIComponent(t.toISOString()) + '&end_at=gt.' + encodeURIComponent(t.toISOString())); off = !!(bk.ok && Array.isArray(bk.json) && bk.json.length); }catch(x){}
  if(off && !ds.length && !confirm('That time is inside your Time off (Sessions). Members will still see this session. Add it anyway?')){ n.textContent = ''; return; }
  let r;
  if(LV.edit){ if(t.getTime() > Date.now() + 16 * 60000){ body.reminded = false; body.live_sent = false; } r = await api('/rest/v1/ttm_live?id=eq.' + LV.edit, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(body)}); if(!r.ok && 'live_sent' in body){ delete body.live_sent; r = await api('/rest/v1/ttm_live?id=eq.' + LV.edit, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(body)}); } if(r.ok){ lvReset(); n.textContent = 'Saved.'; lvLoad(); } else n.textContent = 'Could not save. Run supabase/live_days.sql and supabase/live_tiers.sql first.'; return; }
  r = await api('/rest/v1/ttm_live', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(body)});
  if(r.ok){ n.textContent = off ? 'Added. That date is inside your Time off, so within a minute it is replaced by the next free date in the series (run supabase/live_timeoff.sql once if it is not).' : 'Added. Members get a phone alert when it is announced and again before it starts.'; lvReset(); lvLoad(); } else n.textContent = 'Could not save. Run supabase/live_days.sql and supabase/live_tiers.sql first.'; }

// ---------- Community chat rooms (Free / Premium / Pro) ----------
let ADMB = {}, ADMR = {};
const BDG = [['team', 'TTM Team', 'Team'], ['alpha', 'Alpha', 'Alpha'], ['mindset', 'Mindset', 'Mindset'], ['mod', 'Moderator', 'Mod'], ['founding', 'Founding Member', 'Founder']], BDGL = {ttm: 'TTM'}; BDG.forEach(b => { BDGL[b[0]] = b[1]; });
const bdgHtml = m => { const l = Array.isArray(m.badges) && m.badges.length ? m.badges : (m.badge === 'TTM' ? ['ttm'] : m.badge === 'TTM Team' ? ['team'] : []); return l.filter(k => BDGL[k]).map(k => `<em class="rm-badge ${k}">${BDGL[k]}</em>`).join(''); };
const RXS = ['👍', '🔥', '🚀', '😂', '❤️', '👀', '💎', '🐂', '🐻', '🎯', '💯', '🙏', '😱', '🤡', '🎉', '💀', '🤚', '✋', '🖐️', '🖖', '👋', '🤙', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '👈', '👉', '👆', '👇', '☝️', '🫵', '👊', '✊', '🤛', '🤜', '🙌', '🫶', '👏', '🤲', '🫱', '🫲', '🤝', '✍️', '💅', '🫳', '🫴', '👐', '💪'], EMO = ['😀', '😂', '🤣', '😊', '😍', '😎', '🤔', '😅', '😭', '😡', '👍', '👎', '👏', '🙏', '💪', '🔥', '🚀', '🌙', '💎', '🐂', '🐻', '📈', '📉', '💰', '🎯', '✅', '❌', '⚠️', '👀', '🤝', '😁', '😆', '🥳', '🤩', '😴', '🥵', '🥶', '😬', '🙄', '😤', '🤯', '😱', '🤑', '🤡', '💀', '🫡', '🫶', '🙌', '✌️', '🤞', '🫠', '❤️', '💚', '💔', '💯', '🎉', '🍀', '☕', '🍻', '🌊', '🌋', '⚡', '🐳', '🦈', '🐋', '🦍', '🐸', '🦅', '🪙', '💵', '💸', '🏆', '👑', '🧠', '🔒', '🔓', '🔔', '⏰', '⛔', '🛑', '🟢', '🔴', '🟡', '⬆️', '⬇️', '↗️', '↘️', '🏁', '🧨', '🩸', '🪂', '🎢', '🤚', '✋', '🖐️', '🖖', '👋', '🤙', '👌', '🤌', '🤏', '✌️', '🤞', '🫰', '🤟', '🤘', '👈', '👉', '👆', '👇', '☝️', '🫵', '👊', '✊', '🤛', '🤜', '🙌', '🫶', '👏', '🤲', '🫱', '🫲', '🤝', '🙏', '✍️', '💅', '🖕', '🫳', '🫴', '👐', '💪'];
const RM = {votes: {}, rx: {}, rxpick: null, room: null, sig: '', pend: null, muted: false, timer: null, built: false, busy: false, voice: null, rec: null, editing: null, seen: {}, rp: {}};
const ROOMS = [['free', 'Free'], ['premium', 'Premium'], ['pro', 'Pro']];
const rmTag = () => !!(PROF && (PROF.is_admin || (Array.isArray(PROF.badges) && PROF.badges.length > 0)));
const rmCan = r => !!USER && (can('room:' + r) || rmTag());
// Members only see the room for the plan they pay for (their highest room). Admin and tagged staff see all three. Posts sent to several rooms then show once to each member.
const rmTop = () => (ROOMS.slice().reverse().find(r => rmCan(r[0])) || ['free'])[0];
// Rooms a member sees: ordinary members only the room for their plan; admin all; team / tagged staff the rooms the admin ticked for them (Admin > Members), or the team default.
const ROOMKEYS = ['free', 'premium', 'pro'];
const rmVis = r => { if(PROF && PROF.is_admin) return true; if(rmTag()){ const l = Array.isArray(PROF.rooms_view) ? PROF.rooms_view : Array.isArray(SET.teamRooms) ? SET.teamRooms : ROOMKEYS; return l.length ? l.indexOf(r) >= 0 : true; } return r === rmTop(); };
const rmAudOk = u => typeof u === 'string' && CFG.url && u.indexOf(CFG.url + '/storage/v1/object/public/room-voice/') === 0;
const rmImgOk = u => typeof u === 'string' && CFG.url && u.indexOf(CFG.url + '/storage/v1/object/public/room-images/') === 0;
async function rmReadPing(room, id){ if(!USER || !id || PREFS.online === false) return; if((RM.rp[room] || 0) >= id) return; RM.rp[room] = id;
  await api('/rest/v1/ttm_room_reads?on_conflict=user_id,room', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify({user_id: USER.id, room, last_id: id, ts: new Date().toISOString()})}); }
function rmReplyLink(m){ if(rmRO()) return ''; const raw = String(m.body || '').replace(/^>> [^\n]*\n?/, '').replace(/\s+/g, ' ').trim(), sn = raw ? raw.slice(0, 100) : (m.img ? '[image]' : m.audio ? '[voice note]' : m.poll ? '[poll]' : ''); return `<u data-rmreply="${m.id}" data-n="${e(m.name || 'Member')}" data-s="${e(sn)}">reply</u>`; }
function rmReplyBar(){ let b = $('rmReplyBar'); if(!RM.reply){ if(b) b.remove(); return; } const anchor = $('rmPrev'); if(!anchor) return; if(!b){ b = document.createElement('div'); b.id = 'rmReplyBar'; b.style.cssText = 'display:flex;align-items:center;gap:8px;padding:6px 12px;border-top:1px solid var(--line);font-size:13px;background:rgba(232,176,56,.08)'; anchor.parentNode.insertBefore(b, anchor); } b.innerHTML = `<span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">\u21a9 Replying to <b>${e(RM.reply.name)}</b>: ${e(RM.reply.snip)}</span><button class="rr-btn ghost sm" id="rmReplyX">\u2715</button>`; }
function rmFmt(m){
  const gifs = [], gifHide = {}; (String(m.body || '').match(/https?:\/\/[^\s<]+/g) || []).forEach(u => { let g = null; const gm = u.match(/^https:\/\/giphy\.com\/gifs\/(?:[^\/?#]*-)?([A-Za-z0-9]{8,24})(?:[\/?#]|$)/); if(gm) g = 'https://media.giphy.com/media/' + gm[1] + '/giphy.gif'; else if(CFG.url && u.indexOf(CFG.url + '/storage/v1/object/public/ttm-gifs/') === 0) g = u; else if(/^https:\/\/(?:media\d*\.giphy\.com|i\.giphy\.com|media\.tenor\.com|c\.tenor\.com)\/[^\s?#]+\.(?:gif|webp)(?:\?[^\s]*)?$/.test(u)) g = u; if(g && gifs.indexOf(g) < 0) gifs.push(g); if(g && gifs.indexOf(g) < 2) gifHide[u] = 1; });
  const PXB = {cJh9epkb: ['TTM XLM Bot', 'xlm'], rlbHNsb5: ['TTM BIO Bot', 'bio'], SuJuurfm: ['TTM ONDO Bot', 'ondo'], rBXdhaQA: ['TTM FET Bot', 'fet']};   // each Pionex bot link gets its own banner and name; other Pionex links show the Futures Grid Bot card
  const imgs = []; let t = e(m.body || '').replace(/(^|[\s(:·\/])([+\u2212-])(\d[\d,]*(?:\.\d+)?%)(?![\w%])/g, (a, b, sg, v) => b + '<b style="color:' + (sg === '+' ? '#2ebd85' : '#f6465d') + '">' + sg + v + '</b>').replace(/(^|[\s(])@([A-Za-z0-9_]{2,32})/g, '$1<b class="rm-at">@$2</b>').replace(/https?:\/\/[^\s<]+/g, u => { const c = u.replace(/&amp;/g, '&'); if(gifHide[c]) return ''; if(/^https:\/\/share\.pionex\.com\/s\/[A-Za-z0-9_-]{4,24}(\?[^\s<]*)?$/.test(c)){ const pb = PXB[(c.match(/\/s\/([A-Za-z0-9_-]+)/) || [])[1]] || ['TTM Futures Grid Bot', 'bot']; return `<span style="display:block;margin:8px 0;max-width:340px;border:1px solid rgba(232,176,56,.45);border-radius:14px;background:linear-gradient(160deg,#1a1a20,#101014);padding:14px 14px 12px;white-space:normal"><a href="${e(c)}" target="_blank" rel="noopener noreferrer" style="display:block;margin:0 0 12px"><img src="/img/announce/ttm-pionex-${pb[1]}.png?v=1" alt="${pb[0]} on Pionex. Tap to view." loading="lazy" style="display:block;width:100%;height:auto;border-radius:10px;border:1px solid rgba(232,176,56,.4)"></a><span style="display:flex;align-items:center;gap:10px"><img src="/favicon.png" alt="" width="38" height="38" style="border-radius:50%;flex:none"><span><b style="display:block;font-size:15px;color:#f4f4f6">${pb[0]}</b><span style="font-size:12px;color:#9a9aa6">Run by TTM on Pionex</span></span></span><a href="${e(c)}" target="_blank" rel="noopener noreferrer" style="display:block;margin:12px 0 8px;text-align:center;padding:10px 12px;border-radius:10px;background:linear-gradient(90deg,#ff7a2f,#ff4a6b);color:#fff;font-weight:700;text-decoration:none">View the bot on Pionex &rarr;</a><span style="display:block;font-size:11px;line-height:1.45;color:#8c8c98">Copy trading can lose money, and past results do not predict future ones. If you copy this bot, TTM earns a share of profits (shown on the Pionex page) and may receive a referral benefit. General information only, not personal financial advice.</span></span>`; } const tv = c.match(/^https:\/\/(?:www\.)?tradingview\.com\/x\/([A-Za-z0-9]{5,14})/); if(tv) imgs.push(tv[1]); return `<a href="${e(c)}" target="_blank" rel="noopener noreferrer">${e(c.length > 48 ? c.slice(0, 45) + '…' : c)}</a>`; }).replace(/\n/g, '<br>');
  let rq = ''; { const qm = String(m.body || '').match(/^>> (?:#(\d+) )?([^|\n]{1,40}) \| ([^\n]{0,140})\n?/); if(qm){ rq = `<div class="rm-q" data-rmq="${e(qm[1] || '')}" data-rmqs="${e(qm[3])}" title="Tap to jump to the original message" style="cursor:pointer"><b>${e(qm[2])}</b> ${e(qm[3])}</div>`; t = t.replace(/^&gt;&gt; [^\n]*?(<br>|$)/, ''); } }
  let big = 0; try{ const raw = String(m.body || '').replace(/^>> (?:#\d+ )?[^|\n]{1,40} \| [^\n]{0,140}\n?/, '').replace(/\s+/g, ''); if(raw && raw.length <= 60 && !gifs.length && !m.poll && /^(?:[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200D\uFE0F\u{1F1E6}-\u{1F1FF}])+$/u.test(raw)){ const n = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter(undefined, {granularity: 'grapheme'}).segment(raw)].length : (raw.match(/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]{2}/gu) || []).length; if(n >= 1 && n <= 5) big = n; } }catch(x){}
  let h = (rq || '') + (t ? (big ? `<div class="rm-big" style="font-size:${big === 1 ? 46 : big === 2 ? 40 : big === 3 ? 34 : 28}px;line-height:1.2">${t}</div>` : `<div>${t}</div>`) : '');
  imgs.forEach(id => { const src = 'https://s3.tradingview.com/snapshots/' + id[0].toLowerCase() + '/' + id + '.png'; h += `<a href="https://www.tradingview.com/x/${e(id)}/" target="_blank" rel="noopener noreferrer"><img class="rm-img" loading="lazy" referrerpolicy="no-referrer" src="${e(src)}" alt="TradingView chart" onerror="this.style.display='none'"></a>`; });
  gifs.slice(0, 2).forEach(g => { h += `<a href="${e(g)}" target="_blank" rel="noopener noreferrer"><img class="rm-img" loading="lazy" referrerpolicy="no-referrer" src="${e(g)}" alt="GIF" onerror="this.style.display='none'"></a>`; });
  if(m.poll) h = pollHtml(m) + h;
  if(rmAudOk(m.audio)) h += `<div class="rm-vn">🎤 <audio controls preload="metadata" src="${e(m.audio)}" onerror="if(!this.dataset.x){this.dataset.x=1;this.insertAdjacentHTML('afterend',' <a href=&quot;'+this.src+'&quot; target=&quot;_blank&quot; rel=&quot;noopener&quot;>Open</a> <small>(this phone cannot play it here)</small>')}"></audio>${m.audio_secs ? `<small>${Math.floor(m.audio_secs / 60)}:${String(m.audio_secs % 60).padStart(2, '0')}</small>` : ''}</div>`;
  if(rmImgOk(m.img)) h += `<a href="${e(m.img)}" target="_blank" rel="noopener noreferrer"><img class="rm-img" loading="lazy" src="${e(m.img)}" alt="Screenshot"></a>`;
  return h;
}
const pollLeft = ms => { const d = Math.max(0, ms - Date.now()), dd = Math.floor(d / 864e5), hh = Math.floor(d % 864e5 / 36e5), mm = Math.floor(d % 36e5 / 6e4); return dd ? dd + 'd ' + hh + 'h' : hh ? hh + 'h ' + mm + 'm' : Math.max(1, mm) + 'm'; };
function pollHtml(m){
  const p = m.poll || {}, shut = +p.ends > 0 && Date.now() >= +p.ends, opts = Array.isArray(p.opts) ? p.opts : [], vs = RM.votes[m.id] || [], voters = new Set(vs.map(v => v.user_id)).size, total = vs.length || 0;
  const mine = new Set(vs.filter(v => USER && v.user_id === USER.id).map(v => v.opt));
  return `<div class="rm-poll"><div class="rm-pq">📊 ${e(p.q || m.body || 'Poll')}</div><div class="rm-pm">${shut ? '🔒 Closed · final results' : (p.multi ? 'Pick one or more' : 'Pick one')} · ${voters} vote${voters === 1 ? '' : 'rs'}${+p.ends > 0 && !shut ? ' · ends in ' + pollLeft(+p.ends) : ''}</div>` + opts.map((o, i) => { const c = vs.filter(v => v.opt === i).length, pc = total ? Math.round(c / total * 100) : 0, top = shut && c > 0 && opts.every((_, j) => vs.filter(v => v.opt === j).length <= c);
    return `<button class="rm-po${mine.has(i) ? ' me' : ''}"${shut ? ' disabled style="cursor:default;opacity:1"' : ` data-vote="${m.id}|${i}"`}><span class="rm-pb" style="width:${pc}%"></span><span class="rm-pt">${top ? '🏆 ' : ''}${e(String(o))}</span><span class="rm-pn">${c ? pc + '% · ' + c : ''}</span></button>`; }).join('') + (PROF && PROF.is_admin ? `<div style="margin-top:6px"><select data-pend="${m.id}" title="Change when this poll closes" style="width:auto;font-size:12px"><option value="">⏱ Change timeline (admin)…</option>${shut ? '' : '<option value="now">Close now</option>'}<option value="1">${shut ? 'Re-open for' : 'Close in'} 1 day</option><option value="3">${shut ? 'Re-open for' : 'Close in'} 3 days</option><option value="5">${shut ? 'Re-open for' : 'Close in'} 5 days</option><option value="7">${shut ? 'Re-open for' : 'Close in'} 1 week</option><option value="14">${shut ? 'Re-open for' : 'Close in'} 2 weeks</option><option value="none">No end (stays open)</option></select></div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button class="rr-btn ghost sm" type="button" data-ptool="edit|${m.id}">✏️ Edit poll</button><button class="rr-btn ghost sm" type="button" data-ptool="post|${m.id}">Post to other rooms</button><button class="rr-btn ghost sm" type="button" data-ptool="notify|${m.id}">🔔 Notify all members</button></div><button class="rr-btn ghost sm" data-pwho="${m.id}" style="margin-top:6px">${RM.pwho && RM.pwho[m.id] ? 'Hide who voted' : 'Who voted (admin)'}</button>${RM.pwho && RM.pwho[m.id] ? RM.pwho[m.id] : ''}` : '') + `</div>`;
}
async function pollWho(mid){
  RM.pwho = RM.pwho || {}; if(RM.pwho[mid]){ delete RM.pwho[mid]; return; }
  const m = (RM.rows || []).find(x => String(x.id) === String(mid)), opts = m && m.poll && Array.isArray(m.poll.opts) ? m.poll.opts : [];
  const vr = await api('/rest/v1/ttm_room_votes?select=user_id,opt&msg_id=eq.' + mid + '&limit=2000'), vs = vr.ok && Array.isArray(vr.json) ? vr.json : [];
  const ids = [...new Set(vs.map(v => v.user_id))], who = {};
  if(ids.length){ const pr = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle,plan&id=in.(' + ids.join(',') + ')'); (pr.ok && pr.json || []).forEach(x => { who[x.id] = (x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') + ' · ' : '') + (x.email || x.id) + ' (' + pname(x.plan) + ')'; }); }
  RM.pwho[mid] = `<div class="calendar-note" style="margin-top:8px;text-align:left">${opts.map((o, i) => { const l = vs.filter(v => v.opt === i).map(v => e(who[v.user_id] || v.user_id)); return `<div style="margin:4px 0"><b>${e(String(o))}</b> (${l.length})${l.length ? '<br>' + l.join('<br>') : ''}</div>`; }).join('')}</div>`;
}
const GL = {list: null, tab: ''};
async function gifLib(){ if(GL.list) return GL.list; let r = null; try{ r = await api('/rest/v1/ttm_gifs?select=id,name,tags,url&order=id.desc&limit=500'); }catch(x){} GL.list = r && r.ok && Array.isArray(r.json) ? r.json : []; return GL.list; }
async function gifPanel(){
  const box = $('rmGifBox'); if(!box) return; const lib = await gifLib(), key = CFG.giphy_key;
  if(!lib.length && !key){ box.innerHTML = '<p class="calendar-note" style="margin:0">Paste a <b>Giphy</b> or <b>Tenor</b> link into your message and it shows as a GIF. You can also upload a GIF file with the Image button (up to 2 MB).</p>'; return; }
  if(!GL.tab || (GL.tab === 'ttm' && !lib.length) || (GL.tab === 'giphy' && !key)) GL.tab = lib.length ? 'ttm' : 'giphy';
  const tb = (k, t) => `<button type="button" data-gtab="${k}" style="padding:4px 12px;border-radius:999px;border:1px solid ${GL.tab === k ? '#e8b038' : 'var(--line)'};background:${GL.tab === k ? 'rgba(232,176,56,.15)' : 'transparent'};color:inherit;cursor:pointer;font-size:12px">${t}</button>`;
  box.innerHTML = (lib.length && key ? `<div style="display:flex;gap:6px;margin-bottom:8px">${tb('ttm', 'TTM GIFs')}${tb('giphy', 'Giphy')}</div>` : '') + '<input id="rmGifQ" placeholder="Search GIFs" autocomplete="off" style="width:100%;box-sizing:border-box;margin-bottom:8px"><div id="rmGifRes" style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-height:260px;overflow:auto"></div>' + (GL.tab === 'giphy' ? '<p class="calendar-note" style="margin:6px 0 0">Powered by GIPHY</p>' : ''); gifSearch('');
}
async function gifSearch(q){
  const res = $('rmGifRes'); if(!res) return;
  if(GL.tab === 'ttm'){ const ql = String(q || '').toLowerCase().split(/\s+/).filter(Boolean), l = (GL.list || []).filter(g => ql.every(w => (g.name + ' ' + g.tags).toLowerCase().indexOf(w) >= 0));
    res.innerHTML = l.map(g => `<img src="${e(g.url)}" data-ttmgif="${e(g.url)}" title="${e(g.name)}" loading="lazy" alt="" style="width:100%;height:90px;object-fit:cover;border-radius:6px;cursor:pointer">`).join('') || '<p class="calendar-note">No GIFs found.</p>'; return; }
  if(!CFG.giphy_key) return;
  try{ const r = await fetch('https://api.giphy.com/v1/gifs/' + (q ? 'search' : 'trending') + '?api_key=' + encodeURIComponent(CFG.giphy_key) + '&limit=18&rating=pg' + (q ? '&q=' + encodeURIComponent(q) : '')); const j = await r.json();
    res.innerHTML = (j.data || []).map(g => `<img src="${e(g.images.fixed_height_small.url)}" data-gif="${e(g.id)}" alt="" style="width:100%;height:90px;object-fit:cover;border-radius:6px;cursor:pointer">`).join('') || '<p class="calendar-note">No GIFs found.</p>'; }catch(err){ res.innerHTML = '<p class="calendar-note">GIF search is not available right now.</p>'; }
}
document.addEventListener('dragover', ev => { const z = ev.target.closest && ev.target.closest('#gfDrop'); if(z){ ev.preventDefault(); z.style.borderColor = '#e8b038'; z.style.background = 'rgba(232,176,56,.08)'; } });
document.addEventListener('dragleave', ev => { const z = ev.target.closest && ev.target.closest('#gfDrop'); if(z){ z.style.borderColor = '#6b5320'; z.style.background = ''; } });
document.addEventListener('drop', ev => { const z = ev.target.closest && ev.target.closest('#gfDrop'); if(!z) return; ev.preventDefault(); z.style.borderColor = '#6b5320'; z.style.background = ''; const fs = Array.from(ev.dataTransfer && ev.dataTransfer.files || []); if(fs.length) gfUpload(fs); });
// Admin: GIF library. Files go to the public ttm-gifs bucket and each gets a row in ttm_gifs (name + tags for search). Members pick them from the TTM GIFs tab in chat.
function gifAdminHtml(){ return `<div class="rr-card"><h3>GIF library (chat)</h3><p class="calendar-note" style="margin:0 0 10px">GIFs you add here show up for members in the chat GIF picker, on the TTM GIFs tab, and members can search them by name or tag. GIF or WebP files up to 3 MB.</p>
  <div id="gfDrop" style="border:2px dashed #6b5320;border-radius:12px;padding:22px 12px;text-align:center;margin-bottom:10px;color:#cdb676;font-size:14px">Drag and drop GIF files here (as many as you like). Each is added straight away, named from its file name.</div>
  <div class="rr-acts" style="margin:0;align-items:center;flex-wrap:wrap"><input type="file" id="gfFile" accept="image/gif,image/webp" multiple><input id="gfName" placeholder="Name (one file) or leave blank to use file names" style="flex:1;min-width:180px"><input id="gfTags" placeholder="Tags, e.g. moon, pump, celebrate" style="flex:1;min-width:160px"><button class="rr-btn" data-gfup="1">Upload</button></div>
  <p class="calendar-note" id="gfNote" style="margin:8px 0 0"></p><div id="gfList" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px"></div></div>`; }
async function gfLoad(){ const l = $('gfList'); if(!l) return; GL.list = null; const lib = await gifLib();
  l.innerHTML = lib.map(g => `<div style="position:relative"><img src="${e(g.url)}" loading="lazy" alt="" style="width:100%;height:90px;object-fit:cover;border-radius:6px"><div style="font-size:11px;opacity:.8;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${e(g.name + (g.tags ? ' · ' + g.tags : ''))}">${e(g.name)}</div><button data-gfdel="${g.id}" title="Delete" style="position:absolute;top:3px;right:3px;padding:0 6px;border-radius:5px;border:1px solid #555;background:rgba(0,0,0,.7);color:#fff;cursor:pointer">✕</button></div>`).join('') || '<p class="calendar-note">No GIFs yet.</p>'; }
const gfNice = f => String(f).replace(/\.(gif|webp)$/i, '').replace(/^ttm[-_ ]+/i, '').replace(/[-_]+/g, ' ').trim();
async function gfUpload(list){
  const n = $('gfNote'), fs = list || Array.from(($('gfFile') || {}).files || []); if(!fs.length){ if(n) n.textContent = 'Choose one or more GIF files first.'; return; }
  const nm = list ? '' : ($('gfName').value || '').trim(), tg0 = ($('gfTags').value || '').trim(), t = await token(); let ok = 0, bad = [];
  for(const f of fs){
    if(!/^image\/(gif|webp)$/.test(f.type)){ bad.push(f.name + ' (not a GIF or WebP)'); continue; } if(f.size > 3145728){ bad.push(f.name + ' (over 3 MB)'); continue; }
    if(n) n.textContent = 'Uploading ' + (ok + bad.length + 1) + ' of ' + fs.length + '…';
    const path = Date.now() + '-' + Math.random().toString(36).slice(2, 8) + (f.type === 'image/webp' ? '.webp' : '.gif');
    try{ const up = await fetch(CFG.url + '/storage/v1/object/ttm-gifs/' + path, {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': f.type}, body: f}); if(!up.ok){ bad.push(f.name + ' (upload failed ' + up.status + ')'); continue; }
      const r = await api('/rest/v1/ttm_gifs', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({name: (fs.length === 1 && nm ? nm : gfNice(f.name)).slice(0, 80), tags: [tg0, gfNice(f.name)].filter(Boolean).join(', ').slice(0, 200), url: CFG.url + '/storage/v1/object/public/ttm-gifs/' + path, path})});
      if(r.ok) ok++; else bad.push(f.name + ' (could not save: ' + (r.json && r.json.message || r.status) + ')'); }catch(x){ bad.push(f.name + ' (network error)'); }
  }
  if(n) n.textContent = ok + ' added.' + (bad.length ? ' Not added: ' + bad.join('; ') + '. If every upload failed, run supabase/gif_library.sql once.' : ''); $('gfFile').value = ''; if(ok) gfLoad();
}
// Admin: polls you posted that have closed show their results once when you open the terminal (the alert to your phone comes from the holds-watch function).
let PDC = false;
async function pollDoneCheck(){
  if(PDC || !USER || !PROF || !PROF.is_admin) return; PDC = true;
  try{
    const r = await api('/rest/v1/ttm_room_msgs?select=id,room,body,poll,ts&poll=not.is.null&user_id=eq.' + USER.id + '&order=ts.desc&limit=40'); if(!r.ok || !Array.isArray(r.json)) return;
    let seen = []; try{ seen = JSON.parse(localStorage.getItem('ttm_pollseen_v1') || '[]'); }catch(x){}
    const cl = r.json.filter(m => m.poll && +m.poll.ends > 0 && +m.poll.ends <= Date.now() && seen.indexOf(m.id) < 0); if(!cl.length) return;
    const d = await api('/rest/v1/ttm_poll_done?select=msg_id&seen=eq.true&msg_id=in.(' + cl.map(m => m.id).join(',') + ')'); const done = new Set(d.ok && Array.isArray(d.json) ? d.json.map(x => x.msg_id) : []);
    const fresh = cl.filter(m => !done.has(m.id)).slice(0, 6); if(!fresh.length) return;
    const v = await api('/rest/v1/ttm_room_votes?select=msg_id,user_id,opt&msg_id=in.(' + fresh.map(m => m.id).join(',') + ')'), V = {}; if(v.ok && Array.isArray(v.json)) v.json.forEach(x => { (V[x.msg_id] = V[x.msg_id] || []).push(x); });
    const card = m => { const o = Array.isArray(m.poll.opts) ? m.poll.opts : [], vs = V[m.id] || [], n = new Set(vs.map(x => x.user_id)).size, cnt = o.map((_, i) => vs.filter(x => x.opt === i).length), mx = Math.max.apply(null, cnt.concat([0]));
      return '<div style="border:1px solid var(--line,#333);border-radius:10px;padding:10px 12px;margin-bottom:10px"><div style="font-weight:700;margin-bottom:2px">📊 ' + e(m.poll.q || m.body || 'Poll') + '</div><div style="font-size:12px;color:var(--mute);margin-bottom:8px">' + e(String(m.room || '')) + ' · closed ' + new Date(+m.poll.ends).toLocaleDateString() + ' · ' + n + ' voter' + (n === 1 ? '' : 's') + '</div>'
        + o.map((t, i) => { const pc = vs.length ? Math.round(cnt[i] / vs.length * 100) : 0; return '<div style="position:relative;border-radius:6px;overflow:hidden;margin-bottom:4px;background:rgba(255,255,255,.05);padding:5px 8px;font-size:13px"><span style="position:absolute;left:0;top:0;bottom:0;width:' + pc + '%;background:rgba(232,176,56,' + (cnt[i] === mx && mx > 0 ? '.35' : '.15') + ')"></span><span style="position:relative">' + (cnt[i] === mx && mx > 0 ? '🏆 ' : '') + e(String(t)) + '</span><span style="position:relative;float:right">' + (cnt[i] ? pc + '% · ' + cnt[i] : '0') + '</span></div>'; }).join('') + '</div>'; };
    const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:14px';
    ov.innerHTML = '<div style="background:var(--card,#16171b);color:var(--text,#eee);border:1px solid var(--line,#333);border-radius:14px;max-width:480px;width:100%;max-height:85vh;overflow:auto;padding:16px"><h3 style="margin:0 0 10px">Your poll' + (fresh.length > 1 ? 's have' : ' has') + ' closed</h3>' + fresh.map(card).join('') + '<button class="rr-btn sm" id="pdOk" style="width:100%">Got it</button></div>';
    document.body.appendChild(ov);
    $('pdOk').onclick = async () => { ov.remove(); try{ seen = seen.concat(fresh.map(m => m.id)).slice(-200); localStorage.setItem('ttm_pollseen_v1', JSON.stringify(seen)); }catch(x){} api('/rest/v1/ttm_poll_done?on_conflict=msg_id', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify(fresh.map(m => ({msg_id: m.id, seen: true})))}).catch(() => {}); };
  }catch(x){} finally{ PDC = false; }
}
document.addEventListener('change', async ev => { const t = ev.target; if(!t || !t.dataset || !t.dataset.pend || !t.value) return; const id = +t.dataset.pend, v = t.value, n = $('rmNote');
  if(v === 'now' && !confirm('Close this poll now? Nobody will be able to vote any more.')){ t.value = ''; return; }
  const ends = v === 'now' ? 0 : v === 'none' ? null : Date.now() + (+v) * 864e5; let ids = [id];
  let nSame = -1; { const nq = x => String(x || '').replace(/^\s*📊\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase(), me = (RM.rows || []).find(x => String(x.id) === String(id)), box = t.closest('.rm-poll'), q0 = nq((me && me.poll && me.poll.q) || (box && box.querySelector('.rm-pq') ? box.querySelector('.rm-pq').textContent : ''));
    if(q0){ const o = await api('/rest/v1/ttm_room_msgs?select=id,room,poll&poll=not.is.null&order=ts.desc&limit=300'); const same = o.ok && Array.isArray(o.json) ? o.json.filter(x => String(x.id) !== String(id) && x.poll && nq(x.poll.q) === q0) : []; nSame = same.length;
      if(same.length && confirm('The same poll ("' + q0.slice(0, 60) + '") is also in ' + same.map(x => (ROOMS.find(z => z[0] === x.room) || [0, x.room])[1]).join(', ') + '. Apply this change to those as well?')) ids = ids.concat(same.map(x => x.id)); } }
  let r = {ok: true}; for(const pid of ids){ r = await api('/rest/v1/rpc/ttm_poll_set_end', {method: 'POST', body: JSON.stringify({p_id: pid, p_ends: ends})}); if(!r.ok) break; }
  if(!r.ok){ if(n) n.textContent = 'Could not change the poll. Run supabase/polls_end.sql in Supabase (the newest version).'; t.value = ''; return; }
  if(n) n.textContent = v === 'now' ? (ids.length > 1 ? ids.length + ' polls closed' : 'Poll closed') + '. You will get the results as an alert' + (ids.length > 1 ? 's' : '') + '.' : v === 'none' ? 'Poll set to stay open with no end.' : 'Poll timeline set: it closes in ' + pollLeft(ends) + '.'; if(n && nSame === 0) n.textContent += ' No poll with the same wording was found in other rooms, so only this one changed.'; RM.sig = ''; rmLoad(true); if(v === 'now' || ends === 0){ setTimeout(pollDoneCheck, 1500); try{ const tk = await window.ttmWho().token(); await fetch(CFG.url + '/functions/v1/holds-watch', {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: JSON.stringify({action: 'polls'})}); }catch(x){} } });
setTimeout(pollDoneCheck, 7000); setInterval(() => { if(!window.TTM_NOPOLL) pollDoneCheck(); }, 300000);
// Admin tools under each poll: edit it (votes kept), post it to the rooms that missed it, or send every member a phone alert (needs supabase/poll_tools.sql).
const pollKey = x => String(x || '').replace(/^\s*📊\s*/, '').replace(/\s+/g, ' ').trim().toLowerCase(), pollShut = p => +p.ends > 0 && Date.now() >= +p.ends;
const pollErr = r => { const m = String((r && r.json && r.json.message) || ''); return !r ? 'The connection dropped. Try again.' : /could not find the function/i.test(m) || r.status === 404 ? 'Run supabase/poll_tools.sql in Supabase first.' : m || 'The server refused it (' + r.status + ').'; };
const pollRpc = async (fn, body) => { try{ return await api('/rest/v1/rpc/' + fn, {method: 'POST', body: JSON.stringify(body)}); }catch(x){ return null; } };
async function pollTool(kind, id){
  if(!PROF || !PROF.is_admin || $('ptBox')) return; const note = $('rmNote'), say = x => { if(note) note.textContent = x; };
  const ov = document.createElement('div'); ov.id = 'ptBox'; ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:14px'; document.body.appendChild(ov);
  const [all, votes, queue] = await Promise.all(['ttm_room_msgs?select=id,room,poll&poll=not.is.null&order=id.desc&limit=300', 'ttm_room_votes?select=user_id,opt&limit=1&msg_id=eq.' + id, 'ttm_room_sched?select=room,poll&status=eq.pending&poll=not.is.null'].map(u => api('/rest/v1/' + u).catch(() => null)));
  const m = all && all.ok && Array.isArray(all.json) ? all.json.find(x => String(x.id) === String(id)) : null;
  if(!m || !votes || !votes.ok){ ov.remove(); say('Could not load that poll. Try again.'); return; }
  const p = m.poll, shut = pollShut(p), key = pollKey(p.q), voted = votes.json.length > 0, name = r => e(rmRoomName(r));
  const same = all.json.filter(x => x.id !== m.id && pollKey(x.poll.q) === key && !pollShut(x.poll)), twins = same.filter(x => JSON.stringify(x.poll.opts) === JSON.stringify(p.opts));
  const queued = queue && queue.ok && Array.isArray(queue.json) ? queue.json.filter(x => pollKey(x.poll.q) === key).map(x => x.room) : [], have = new Set([m.room].concat(same.map(x => x.room))), left = ROOMS.map(r => r[0]).filter(r => !have.has(r) && !queued.includes(r));
  const S = 'width:100%;box-sizing:border-box;margin-bottom:6px;background:rgba(255,255,255,.06);color:inherit;border:1px solid var(--line,#333);border-radius:8px;padding:9px 10px;font:inherit;font-size:16px', L = 'display:flex;gap:8px;align-items:center;margin:8px 0;font-size:14px;cursor:pointer', P = 'font-size:13px;color:var(--mute,#9a968c);margin:0 0 10px';
  let title, body, go;
  if(kind === 'edit'){ title = 'Edit poll'; go = 'Save changes';
    const row = (v, i) => `<div class="ptRow" style="display:flex;gap:6px"><input class="ptOpt" maxlength="100" autocomplete="off" aria-label="Option ${i + 1}" placeholder="Option ${i + 1}" value="${e(String(v))}" style="${S}">${voted && i < p.opts.length ? '' : '<button class="rr-btn ghost sm" type="button" data-ptrm aria-label="Remove option" style="margin-bottom:6px">✕</button>'}</div>`;
    body = `<input id="ptQ" maxlength="100" autocomplete="off" aria-label="Poll question" value="${e(p.q || '')}" style="${S}"><div id="ptOpts">${p.opts.map(row).join('')}</div><button class="rr-btn ghost sm" type="button" id="ptAdd">+ Add option</button><label style="${L}"><input type="checkbox" id="ptMulti" style="width:auto"${p.multi ? ' checked' : ''}> Allow several answers</label>`
      + (twins.length ? `<label style="${L}"><input type="checkbox" id="ptTwins" style="width:auto" checked> Also change it in ${twins.map(x => name(x.room)).join(', ')}</label>` : '') + (voted ? `<p style="${P}">People have voted. Votes stay with each option's position, so fix wording or add options, but don't change what an option means.</p>` : '') + (queued.length ? `<p style="${P}">The copy queued for ${queued.map(name).join(', ')} won't change. Cancel it under Queued posts and post again.</p>` : '');
    ov._row = row;
  } else if(kind === 'post'){ title = 'Post to other rooms'; go = left.length && !shut ? 'Post poll' : '';
    body = `<p style="${P}"><b>${e(p.q || '')}</b></p>` + (shut ? `<p style="${P}">This poll is closed. Re-open it with Change timeline first.</p>` : ROOMS.map(r => `<label style="${L}"><input type="checkbox" class="ptRoom" value="${r[0]}" style="width:auto"${left.includes(r[0]) ? ' checked' : ' disabled'}> ${e(r[1])}${have.has(r[0]) ? ' (already there)' : queued.includes(r[0]) ? ' (queued)' : ''}</label>`).join('') + `<p style="${P}">Posts now${+p.ends > 0 ? ' and closes at the same time as this one' : ''}. Each room keeps its own votes, and its members get the usual chat alert.</p>`);
  } else { title = 'Notify all members'; go = shut ? '' : 'Send to all members'; const miss = ROOMS.map(r => r[0]).filter(r => !have.has(r));
    body = shut ? `<p style="${P}">This poll is closed. Re-open it with Change timeline first.</p>` : `<p style="${P}">Sends a phone alert to every member with alerts on. It can't be unsent.</p><div style="border:1px solid var(--line,#333);border-radius:10px;padding:10px 12px;margin-bottom:10px;font-size:14px"><b>📊 TTM poll: have your say</b><br>${e(p.q || '')}<br>Tap to vote in the Community chat.</div>` + (miss.length ? `<p style="font-size:13px;color:#ff8a80;margin:0 0 10px">This poll isn't in ${miss.map(name).join(' or ')} yet. Those members will get the alert but won't find the poll. Use Post to other rooms first.</p>` : ''); }
  ov.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${title}" style="background:#16171b;color:var(--text,#eee);border:1px solid var(--line,#333);border-radius:14px;max-width:460px;width:100%;max-height:85vh;overflow:auto;padding:16px"><h3 style="margin:0 0 10px">${title}</h3>${body}<div id="ptMsg" role="status" style="font-size:13px;color:var(--gold2,#e8b038);min-height:18px;margin:4px 0 8px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button class="rr-btn ghost sm" type="button" id="ptX">${go ? 'Cancel' : 'Close'}</button>${go ? `<button class="rr-btn sm" type="button" id="ptGo">${go}</button>` : ''}</div></div>`;
  const msg = x => { const n = $('ptMsg'); if(n) n.textContent = x; }, done = x => { ov.remove(); say(x); RM.sig = ''; rmLoad(true); };
  let busy = false; $('ptX').onclick = () => { if(!busy) ov.remove(); };
  if($('ptAdd')) $('ptAdd').onclick = () => { const c = $('ptOpts'); if(c.children.length < 10) c.insertAdjacentHTML('beforeend', ov._row('', c.children.length)); else msg('10 options is the most a poll can have.'); };
  ov.addEventListener('click', ev => { const b = ev.target.closest('[data-ptrm]'); if(b && !busy) b.closest('.ptRow').remove(); });
  if(!$('ptGo')) return;
  $('ptGo').onclick = async () => { if(busy) return; const lock = v => { busy = v; $('ptGo').disabled = v; };
    if(kind === 'edit'){
      const q = $('ptQ').value.trim(), vals = [...ov.querySelectorAll('.ptOpt')].map(x => x.value.trim());
      if(voted && vals.slice(0, p.opts.length).some(x => !x)){ msg('An option people could have voted for is blank. Fill it in.'); return; }
      const opts = vals.filter(Boolean); if(!q || opts.length < 2){ msg('Enter a question and at least two options.'); return; }
      lock(true); msg('Saving…'); const ok = [], bad = [];
      for(const x of [m].concat($('ptTwins') && $('ptTwins').checked ? twins : [])){ const r = await pollRpc('ttm_poll_edit', {p_id: x.id, p_q: q, p_opts: opts, p_multi: $('ptMulti').checked}); if(r && r.ok) ok.push(x.room); else { bad.push(rmRoomName(x.room) + ': ' + pollErr(r)); if(x === m) break; } }
      if(!ok.length){ lock(false); msg(bad[0]); return; }
      done('Poll updated in ' + ok.map(rmRoomName).join(', ') + '.' + (bad.length ? ' NOT updated in ' + bad.join('; ') : ''));
    } else if(kind === 'post'){
      const rooms = [...ov.querySelectorAll('.ptRoom:checked:not(:disabled)')].map(x => x.value); if(!rooms.length){ msg('Tick at least one room.'); return; }
      lock(true); msg('Posting…'); const res = await rmPostMulti(rooms, () => ({body: '📊 ' + p.q, poll: Object.assign({q: p.q, opts: p.opts, multi: !!p.multi}, +p.ends > 0 ? {ends: +p.ends} : {})}), msg, true);
      if(!res.sent.length){ lock(false); msg(rmPostSummary(res)); return; } done('Poll: ' + rmPostSummary(res));
    } else { lock(true); msg('Sending…'); const r = await pollRpc('ttm_poll_notify', {p_id: m.id}); if(!r || !r.ok){ lock(false); msg(pollErr(r)); return; } done('Alert queued. Members get it within about a minute.'); }
  };
}
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-ptool]'); if(b){ const [k, id] = b.dataset.ptool.split('|'); pollTool(k, id); } });
function pollForm(){
  const box = $('rmPollBox'); if(!box) return; if(box.dataset.open === '1'){ box.style.display = 'none'; box.dataset.open = ''; return; }
  box.dataset.open = '1'; box.style.display = 'block'; const inp = (id, ph) => `<input id="${id}" placeholder="${ph}" maxlength="100" autocomplete="off" style="width:100%;box-sizing:border-box;margin-bottom:6px">`;
  box.innerHTML = `${inp('rmPq', 'Poll question')}<div id="rmPopts">${inp('rmPo0', 'Option 1')}${inp('rmPo1', 'Option 2')}</div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="rr-btn ghost sm" id="rmPoAdd">+ Add option</button><label style="font-size:13px;display:flex;gap:6px;align-items:center;cursor:pointer"><input type="checkbox" id="rmPMulti" style="width:auto"> Allow several answers</label><label style="font-size:13px;display:flex;gap:6px;align-items:center">Runs for <select id="rmPDur" style="width:auto"><option value="1">1 day</option><option value="3" selected>3 days</option><option value="5">5 days</option><option value="7">1 week</option><option value="14">2 weeks</option><option value="0">No end</option></select></label><button class="rr-btn sm" id="rmPoGo" style="margin-left:auto">Post poll</button></div>`;
}
async function pollCreate(){
  const n = $('rmNote'), q = ($('rmPq').value || '').trim(), opts = [...document.querySelectorAll('#rmPopts input')].map(x => x.value.trim()).filter(Boolean);
  if(!q || opts.length < 2){ n.textContent = 'Enter a question and at least two options.'; return; }
  let rooms = [RM.room]; { const ck = Array.from(document.querySelectorAll('.rmToBox:checked')).map(c => c.value).filter(rmCan); if(ck.length) rooms = ck; }
  const dur = +($('rmPDur') || {}).value > 0 ? +$('rmPDur').value : 0, multi = !!$('rmPMulti').checked; n.textContent = 'Posting…';
  const res = await rmPostMulti(rooms, (rm, delayed) => ({body: '📊 ' + q, poll: Object.assign({q, opts: opts.slice(0, 10), multi}, dur ? (delayed ? {days: dur} : {ends: Date.now() + dur * 864e5, days: dur}) : {})}), m => { n.textContent = m; });
  if(!res.sent.length && !res.later.length){ n.textContent = 'Could not post the poll. ' + rmPostSummary(res) + (res.bad.some(x => /server refused/.test(x.why)) ? 'Run the polls step (supabase/polls.sql) in Supabase if this keeps happening.' : ''); return; }
  const b = $('rmPollBox'); b.style.display = 'none'; b.dataset.open = ''; n.textContent = 'Poll: ' + rmPostSummary(res) + (dur ? 'It runs for ' + (dur === 7 ? '1 week' : dur === 14 ? '2 weeks' : dur + ' day' + (dur > 1 ? 's' : '')) + ' from when it is posted, and you get the results as an alert.' : '') + (res.bad.length ? ' The poll form is still open, tick the missing room and post it again.' : '');
  if(res.bad.length){ b.style.display = ''; b.dataset.open = '1'; document.querySelectorAll('.rmToBox').forEach(c => { c.checked = res.bad.some(x => x.room === c.value); }); }
  await rmLoad(true); schedLoad();
}
/* hover a reaction to see who gave it */
(function(){ let tip = null, mx = 0, my = 0; const hide = () => { if(tip){ tip.remove(); tip = null; } };
  const show = b => { hide();
    tip = document.createElement('div'); tip.__b = b; tip.textContent = b.dataset.who || 'A member'; tip.style.cssText = 'position:fixed;z-index:2147483000;max-width:240px;background:#0a0a0c;color:#f3efe4;border:1px solid #e8b038;border-radius:8px;padding:6px 9px;font:600 12.5px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px #000a;pointer-events:none;word-break:break-word'; document.body.appendChild(tip);
    const r = b.getBoundingClientRect(), t = tip.getBoundingClientRect(); tip.style.left = Math.max(6, Math.min(r.left + r.width / 2 - t.width / 2, window.innerWidth - t.width - 6)) + 'px'; tip.style.top = (r.top - t.height - 6 < 4 ? r.bottom + 6 : r.top - t.height - 6) + 'px'; };
  const rx = el => el && el.closest ? el.closest('.rm-rx[data-who]') : null;
  /* the chat list redraws itself while you hover, so follow the pointer (mouseover AND mousemove) and show again on the new button */
  document.addEventListener('mouseover', ev => { const b = rx(ev.target); if(!b){ hide(); return; } if(tip && tip.__b === b && b.isConnected) return; show(b); });
  document.addEventListener('mousemove', ev => { mx = ev.clientX; my = ev.clientY; const b = rx(ev.target); if(b && !(tip && tip.__b === b && b.isConnected)) show(b); else if(!b && tip) hide(); }, {passive: true});
  document.addEventListener('scroll', () => { if(!tip) return; const el = document.elementFromPoint(mx, my), b = rx(el); if(b) { if(tip.__b !== b) show(b); } else hide(); }, true);
  /* phones have no hover: press and hold a reaction to see who gave it (the tap that follows is ignored) */
  let ltm = null; document.addEventListener('touchstart', ev => { const b = ev.target && ev.target.closest ? ev.target.closest('.rm-rx[data-who]') : null; if(!b){ hide(); return; } clearTimeout(ltm); ltm = setTimeout(() => { b.__lp = true; b.dispatchEvent(new MouseEvent('mouseover', {bubbles: true})); }, 450); }, {passive: true});
  ['touchend', 'touchmove', 'touchcancel'].forEach(n => document.addEventListener(n, () => { clearTimeout(ltm); if(tip) setTimeout(hide, 2200); }, {passive: true}));
  document.addEventListener('click', ev => { const b = ev.target && ev.target.closest ? ev.target.closest('.rm-rx[data-who]') : null; if(b && b.__lp){ b.__lp = false; ev.stopImmediatePropagation(); ev.preventDefault(); } }, true);
  document.addEventListener('contextmenu', ev => { if(ev.target && ev.target.closest && ev.target.closest('.rm-rx[data-who]')) ev.preventDefault(); });
  document.addEventListener('click', hide, true); })();
function rxHtml(m){
  const l = RM.rx[m.id] || [], by = {}; l.forEach(x => { (by[x.emoji] = by[x.emoji] || []).push(x.user_id); });
  let h = Object.keys(by).map(k => { const who = by[k].map(u => USER && u === USER.id ? 'You' : ((RM.nm || {})[u] || 'A member')).join(', ').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); return `<button class="rm-rx${USER && by[k].includes(USER.id) ? ' me' : ''}" data-rx="${m.id}|${k}" data-who="${who}">${k} ${by[k].length}</button>`; }).join('');
  h += RM.rxpick === m.id ? RXS.map(k => `<button class="rm-rx" data-rx="${m.id}|${k}">${k}</button>`).join('') : `<button class="rm-rx add" data-rxopen="${m.id}" title="React">☺ +</button>`;
  return `<div class="rm-rxw">${h}</div>`;
}
function rmBuild(){
  const root = $('rmApp'); if(!root) return false;
  if(!USER){ root.innerHTML = '<div class="rr-card"><p style="margin:0 0 10px">Sign in to join the chat rooms.</p><button class="rr-btn sm" id="memSignIn">Sign in</button></div>'; RM.built = false; return false; }
  if(!PROF) return false;
  const vsig = ROOMS.map(r => (rmCan(r[0]) ? 1 : 0) + '' + (rmVis(r[0]) ? 1 : 0)).join('');
  if(RM.built && root.querySelector('#rmList') && RM.vsig === vsig) return true;
  RM.vsig = vsig; RM.room = RM.room && rmCan(RM.room) && rmVis(RM.room) ? RM.room : null;
  const tabs = ROOMS.filter(r => rmVis(r[0])).map(r => `<button class="filter-chip" data-rmtab="${r[0]}" ${rmCan(r[0]) ? '' : 'style="opacity:.45"'}>${r[1]}${rmCan(r[0]) ? '' : ' 🔒'}</button>`).join('');
  root.innerHTML = `<div class="filter-row" id="rmTabs" style="margin-bottom:8px">${tabs}</div>
    <p class="calendar-note" id="rmOnline" style="margin:0 0 8px"></p>
    <div class="filter-row" id="rmFilt" style="margin:0 0 8px"><button class="filter-chip" data-rmf="all">Everyone</button><button class="filter-chip" data-rmf="follow">Only people I follow</button><button class="filter-chip" id="rmSrchBtn" type="button">🔍 Search</button></div>
    <div id="rmSrch" style="display:none;margin:0 0 8px;padding:10px;border:1px solid var(--line);border-radius:12px;background:rgba(255,255,255,.02)"><div style="display:flex;gap:8px;flex-wrap:wrap"><input id="rmSq" type="search" placeholder="Search messages…" maxlength="80" autocomplete="off" style="flex:2 1 200px;min-width:0"><input id="rmSf" type="search" placeholder="From (name)" maxlength="40" autocomplete="off" list="rmSfl" style="flex:1 1 130px;min-width:0"><datalist id="rmSfl"></datalist><button class="rr-btn sm" id="rmSgo" type="button">Search</button></div><label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:8px;color:var(--mute);cursor:pointer"><input type="checkbox" id="rmSall"> Search all my rooms, not just this one</label><div id="rmSres" style="margin-top:8px;max-height:280px;overflow:auto"></div></div>
    <div id="rmOldBar" style="display:none;margin:0 0 8px;padding:8px 12px;border-radius:10px;background:rgba(232,176,56,.12);border:1px solid rgba(232,176,56,.45);font-size:13px;align-items:center;gap:10px;flex-wrap:wrap"><span>Viewing older messages</span><button class="rr-btn sm" id="rmOldBtn" type="button">Back to latest</button></div>
    <div class="rr-card" style="padding:0;overflow:hidden"><div id="rmList" style="height:min(60vh,520px);overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px"></div>
      <div id="rmPrev" style="display:none;padding:8px 12px;border-top:1px solid var(--line)"></div>
      <div id="rmGifBox" style="display:none;padding:8px 10px;border-top:1px solid var(--line)"></div>
      <div id="rmPollBox" style="display:none;padding:10px;border-top:1px solid var(--line)"></div>
      ${ROOMS.filter(r => rmCan(r[0]) && rmVis(r[0])).length > 1 ? `<div id="rmTo" style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;padding:8px 12px;border-top:1px solid var(--line);font-size:13px"><b>Send to:</b>${ROOMS.filter(r => rmCan(r[0]) && rmVis(r[0])).map(r => `<label style="display:flex;gap:5px;align-items:center;cursor:pointer"><input type="checkbox" class="rmToBox" value="${r[0]}"> ${r[1]}</label>`).join('')}<button class="rr-btn ghost sm" id="rmToAll" type="button">All my rooms</button>${PROF && PROF.is_admin ? `<label style="display:flex;gap:5px;align-items:center" title="Pro goes first. Each later room waits this long after the one before it.">⏱ Gap <select id="rmGap" style="width:auto"><option value="0">none</option><option value="15">15 min</option><option value="30">30 min</option><option value="60">1 hour (Pro now, Premium +1 h, Free +2 h)</option><option value="120">2 hours</option><option value="240">4 hours</option></select></label>` : ''}</div>${PROF && PROF.is_admin ? '<div id="rmSched"></div>' : ''}` : ''}
      <div id="rmEmoBox" style="display:none;max-height:150px;overflow-y:auto;padding:8px 10px;border-top:1px solid var(--line);flex-wrap:wrap;gap:4px">${EMO.map(k => `<button class="rm-rx" data-emo="${k}" style="font-size:18px">${k}</button>`).join('')}</div>
      <div id="rmInRow" style="display:flex;flex-wrap:wrap;gap:8px;padding:10px;border-top:1px solid var(--line);align-items:flex-end"><button class="rr-btn ghost sm" id="rmEmoBtn" title="Emoji">😊</button><button class="rr-btn ghost sm" id="rmGifBtn" title="GIF">GIF</button>${PROF && PROF.is_admin ? '<button class="rr-btn ghost sm" id="rmPollBtn" title="Create a poll">Poll</button>' : ''}<button class="rr-btn ghost sm" id="rmMicBtn" title="Record a voice note">🎤 Voice</button><button class="rr-btn ghost sm" id="rmImgBtn" title="Add a screenshot">Image</button><input type="file" id="rmFile" accept="image/*" style="display:none"><textarea id="rmIn" data-at="1" rows="2" spellcheck="true" autocorrect="on" autocapitalize="sentences" autocomplete="on" maxlength="1000" placeholder="Write a message. Paste a TradingView snapshot link or an image." style="flex:1;resize:none;background:rgba(255,255,255,.05);border:1px solid var(--line);color:var(--text);border-radius:10px;padding:9px 10px;font:inherit;font-size:14px;max-height:120px"></textarea><button class="rr-btn sm" id="rmSend">Send</button></div></div>
    <p class="calendar-note" id="rmNote" style="margin:8px 0 0">Be respectful. TTM can remove messages and mute members, and can see who has read its messages (switch off \u201cShow me as online\u201d in your settings to stay private). You can edit your own messages. Nothing here is financial advice.</p>`;
  $('rmIn').addEventListener('keydown', ev => { if(ev.key === 'Enter' && !ev.shiftKey){ ev.preventDefault(); rmSend(); } });
  $('rmIn').addEventListener('paste', ev => { const it = Array.from((ev.clipboardData || {}).items || []).find(x => x.type && x.type.indexOf('image/') === 0); if(it){ ev.preventDefault(); rmPick1(it.getAsFile()); } });
  if(!window.__rmDD){ window.__rmDD = 1;
    const live = () => $('rmApp') && rmLive();
    ['dragenter', 'dragover'].forEach(e => document.addEventListener(e, ev => { if(!live()) return; ev.preventDefault(); if(ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy'; $('rmApp').style.outline = '2px dashed var(--accent,#4da3ff)'; }));
    document.addEventListener('dragleave', ev => { if(live() && !ev.relatedTarget) $('rmApp').style.outline = ''; });
    document.addEventListener('drop', ev => { if(!live()) return; ev.preventDefault(); $('rmApp').style.outline = ''; const n = $('rmNote'), fl = Array.from((ev.dataTransfer || {}).files || []);
      const f = fl.find(x => /^image\/(png|jpeg|gif|webp)$/.test(x.type) || /\.(png|jpe?g|gif|webp)$/i.test(x.name));
      if(f) rmPick1(f.type ? f : new File([f], f.name, {type: /gif$/i.test(f.name) ? 'image/gif' : /png$/i.test(f.name) ? 'image/png' : /webp$/i.test(f.name) ? 'image/webp' : 'image/jpeg'}));
      else if(n) n.textContent = fl.length ? 'Drop a PNG, JPG, GIF or WebP image from your computer.' : 'That drop was a link, not a file. Save the GIF to your computer first, or paste its link in the message box.'; }); }
  $('rmFile').addEventListener('change', ev => { const f = ev.target.files && ev.target.files[0]; ev.target.value = ''; if(f) rmPick1(f); });
  rmSearchInit();
  RM.built = true; presBeat().then(presLoad); return true;
}

/* ---- Chat search: find messages by text and sender, click a result to jump to it ---- */
function rmSearchInit(){
  if(!document.getElementById('rmFlashCss')){ const st = document.createElement('style'); st.id = 'rmFlashCss'; st.textContent = '.rm-flash{outline:2px solid var(--gold2,#e8b038);outline-offset:2px;animation:rmfl 1s ease-in-out 3}@keyframes rmfl{50%{background:rgba(232,176,56,.18)}}.rm-sr{display:block;width:100%;text-align:left;background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin:0 0 6px;color:inherit;font:inherit;cursor:pointer}.rm-sr:hover{border-color:var(--gold2,#e8b038)}.rm-sr small{color:var(--mute);display:block;font-size:11.5px;margin-bottom:2px}.rm-sr mark{background:rgba(232,176,56,.35);color:inherit;border-radius:3px;padding:0 1px}'; document.head.appendChild(st); }
  const btn = $('rmSrchBtn'), box = $('rmSrch'); if(!btn || !box) return;
  btn.onclick = () => { const on = box.style.display === 'none'; box.style.display = on ? 'block' : 'none'; btn.classList.toggle('active', on); if(on){ const dl = $('rmSfl'); const names = [...new Set((RM.rows || []).map(x => x.name).filter(Boolean))].slice(0, 40); if(dl) dl.innerHTML = names.map(n => '<option value="' + e(n) + '">').join(''); $('rmSq').focus(); } };
  const go = () => rmSearch(); $('rmSgo').onclick = go; ['rmSq', 'rmSf'].forEach(id => $(id).addEventListener('keydown', ev => { if(ev.key === 'Enter'){ ev.preventDefault(); go(); } }));
  $('rmOldBtn').onclick = () => { RM.minId = null; RM.jumpTo = null; RM.sig = ''; rmLoad(true).then(() => { const l = $('rmList'); if(l) l.scrollTop = l.scrollHeight; }); };
  $('rmSres').onclick = ev => { const b = ev.target.closest('[data-sid]'); if(!b) return; rmJump(b.dataset.sroom, +b.dataset.sid); };
}
const rmQ = v => '"' + String(v).replace(/[\\"]/g, ' ').replace(/[*%]/g, ' ') + '"';
async function rmSearch(){
  const q = ($('rmSq').value || '').trim(), f = ($('rmSf').value || '').trim(), out = $('rmSres'), all = $('rmSall').checked;
  if(!q && !f){ out.innerHTML = '<p class="calendar-note" style="margin:0">Type a word or a name to search.</p>'; return; }
  const rooms = all ? ROOMS.filter(r => rmCan(r[0]) && rmVis(r[0])).map(r => r[0]) : [RM.room || 'free'];
  let u = '/rest/v1/ttm_room_msgs?select=id,room,name,body,ts,img&room=in.(' + rooms.join(',') + ')&order=id.desc&limit=60';
  if(q) u += '&body=ilike.' + encodeURIComponent('*' + q.replace(/[\\"*%,()]/g, ' ') + '*'); if(f) u += '&name=ilike.' + encodeURIComponent('*' + f.replace(/[\\"*%,()]/g, ' ') + '*');
  out.innerHTML = '<p class="calendar-note" style="margin:0">Searching…</p>';
  const r = await api(u); if(!r.ok || !Array.isArray(r.json)){ out.innerHTML = '<p class="calendar-note" style="margin:0;color:#e0554d">Search did not work. Try again in a moment.</p>'; return; }
  if(!r.json.length){ out.innerHTML = '<p class="calendar-note" style="margin:0">No messages found' + (all ? '' : ' in this room. Tick “search all my rooms” to look wider') + '.</p>'; return; }
  const re = q ? new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig') : null, rn = k => (ROOMS.find(x => x[0] === k) || [0, k])[1];
  out.innerHTML = '<p class="calendar-note" style="margin:0 0 6px">' + r.json.length + (r.json.length === 60 ? '+' : '') + ' result' + (r.json.length === 1 ? '' : 's') + '. Tap one to jump to it.</p>' + r.json.map(m => { const body = String(m.body || (m.img ? '(image)' : '')), i = re ? body.search(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')) : 0, st = Math.max(0, i - 40), snip = (st ? '…' : '') + body.slice(st, st + 160) + (body.length > st + 160 ? '…' : ''), hs = e(snip).replace(re ? new RegExp('(' + e(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig') : /$^/, '<mark>$1</mark>');
    return '<button class="rm-sr" type="button" data-sid="' + m.id + '" data-sroom="' + m.room + '"><small>' + e(m.name || 'Member') + (all ? ' · ' + e(rn(m.room)) : '') + ' · ' + new Date(m.ts).toLocaleString([], {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}) + '</small>' + hs + '</button>'; }).join('');
}
function rmJump(room, id){
  if(!rmCan(room) || !rmVis(room)) return;
  RM.minId = Math.max(1, id - 25); RM.jumpTo = id; RM.sig = '';
  if(room !== RM.room){ RM.room = room; document.querySelectorAll('.rmToBox').forEach(c => { c.checked = c.value === room; }); rmTabs(); const l = $('rmList'); if(l) l.innerHTML = ''; }
  RM.busy = false; rmLoad(true); const l = $('rmList'); if(l) l.scrollIntoView({block: 'nearest', behavior: 'smooth'});
}
function rmFiltPaint(){ document.querySelectorAll('#rmFilt [data-rmf]').forEach(b => b.classList.toggle('active', b.dataset.rmf === (PREFS.rfilter === 'follow' ? 'follow' : 'all'))); }
function rmTabs(){ rmFiltPaint(); document.querySelectorAll('#rmTabs [data-rmtab]').forEach(b => { const k = b.dataset.rmtab; b.classList.toggle('active', k === RM.room); const lab = (ROOMS.find(r => r[0] === k) || [0, k])[1] + (rmCan(k) ? '' : ' 🔒') + (RMU[k] && k !== RM.room ? ` (${RMU[k]})` : ''); if(b.textContent !== lab) b.textContent = lab; }); }
function rmPick(r){ if(!rmCan(r) || !rmVis(r)){ const n = $('rmNote'); if(n) n.textContent = 'The ' + (ROOMS.find(x => x[0] === r) || [0, r])[1] + ' room is for ' + needText('room:' + r) + ' members.'; return; } RM.room = r; RM.minId = null; RM.jumpTo = null; RM.sig = ''; document.querySelectorAll('.rmToBox').forEach(c => { c.checked = c.value === r; }); rmTabs(); const l = $('rmList'); if(l) l.innerHTML = ''; rmLoad(true); }
async function rmLoad(force){
  if(!rmBuild()) return; if(!RM.room){ RM.room = (ROOMS.slice().reverse().find(r => can('room:' + r[0]) && rmCan(r[0]) && rmVis(r[0])) || ROOMS.slice().reverse().find(r => rmCan(r[0]) && rmVis(r[0])) || ['free'])[0]; document.querySelectorAll('.rmToBox').forEach(c => { c.checked = c.value === RM.room; }); rmTabs(); }
  if(RM.busy || RM.editing) return; RM.busy = true;
  try{
    const r = RM.minId ? await api(`/rest/v1/ttm_room_msgs?select=*&room=eq.${RM.room}&id=gte.${RM.minId}&order=id.asc&limit=200`) : await api(`/rest/v1/ttm_room_msgs?select=*&room=eq.${RM.room}&order=id.desc&limit=80`);
    if(RM.minId && r.ok && Array.isArray(r.json)) r.json.reverse(); { const bk = $('rmOldBar'); if(bk) bk.style.display = RM.minId ? 'flex' : 'none'; }
    const l = $('rmList'); if(!l) return;
    { const ro = rmRO(); document.body.classList.toggle('rm-ro', ro); let nt = $('rmRoNote'); if(ro && !nt){ const row = $('rmInRow'); if(row){ nt = document.createElement('div'); nt.id = 'rmRoNote'; nt.style.cssText = 'padding:12px;border-top:1px solid var(--line);font-size:13px;color:var(--mute)'; nt.innerHTML = 'Free members can <b>react with emojis</b> but cannot post or reply. <a href="#account" style="color:var(--gold2)">See the plans</a> to join the conversation.'; row.insertAdjacentElement('beforebegin', nt); } } else if(!ro && nt) nt.remove(); }
    if(!r.ok || !Array.isArray(r.json)){ l.innerHTML = '<p style="color:var(--mute);font-size:13px;margin:4px 2px">Could not open this room. If you just upgraded, refresh. The chat database step may also be missing.</p>'; return; }
    { const ids = r.json.map(x => x.id); RM.rx = {}; if(ids.length){ const q = await api('/rest/v1/ttm_room_reacts?select=msg_id,user_id,emoji&msg_id=in.(' + ids.join(',') + ')'); if(q.ok && Array.isArray(q.json)) q.json.forEach(x => { (RM.rx[x.msg_id] = RM.rx[x.msg_id] || []).push(x); }); } }
    { RM.nm = RM.nm || {}; RM.nmTry = RM.nmTry || {}; r.json.forEach(x => { if(x.user_id && x.name) RM.nm[x.user_id] = String(x.name).replace(/^@/, ''); });   // who reacted: names from their own posts, then their TTM handle
      const need = [...new Set([].concat(...Object.values(RM.rx).map(l => l.map(x => x.user_id))))].filter(u => u && RM.nm[u] == null && !RM.nmTry[u]);
      if(need.length){ need.forEach(u => { RM.nmTry[u] = 1; }); try{ const q = await api('/rest/v1/ttm_profiles?select=id,tg_handle&id=in.(' + need.join(',') + ')'); if(q.ok && Array.isArray(q.json)) q.json.forEach(x => { if(x.tg_handle) RM.nm[x.id] = String(x.tg_handle).replace(/^@/, ''); }); }catch(err){} } }
    { const ids = r.json.filter(x => x.poll).map(x => x.id); RM.votes = {}; if(ids.length){ const q = await api('/rest/v1/ttm_room_votes?select=msg_id,user_id,opt&msg_id=in.(' + ids.join(',') + ')'); if(q.ok && Array.isArray(q.json)) q.json.forEach(x => { (RM.votes[x.msg_id] = RM.votes[x.msg_id] || []).push(x); }); } }
    { RM.seen = {}; const mine = USER && PROF && PROF.is_admin ? r.json.filter(x => x.user_id === USER.id).map(x => x.id) : []; if(mine.length){ const q = await api('/rest/v1/rpc/ttm_seen_counts', {method: 'POST', body: JSON.stringify({rm: RM.room, ids: mine})}); if(q.ok && Array.isArray(q.json)) q.json.forEach(x => { RM.seen[x.id] = x.n; }); } }
    RM.rows = r.json;
    const fol = PREFS.rfilter === 'follow', fids = new Set((PREFS.follow || []).map(f => f.id));
    const rows = r.json.slice().reverse().filter(x => !fol || fids.has(x.user_id) || (USER && x.user_id === USER.id)), sig = (fol ? 'f:' : '') + rows.map(x => x.id + (x.edited_at || '') + ':' + (RM.seen[x.id] != null ? 's' + RM.seen[x.id] : '') + (RM.rx[x.id] || []).map(y => y.emoji + y.user_id.slice(0, 4)).sort().join('')).join(',') + '|' + RM.rxpick + '|' + (RM.minId || '') + '|' + Object.keys(RM.votes || {}).map(k => k + ':' + RM.votes[k].length + RM.votes[k].filter(v => USER && v.user_id === USER.id).map(v => v.opt).join('')).join(','); if(!RM.minId && rows.length && rmLive() && !document.hidden){ rmSeenSet(RM.room, rows[rows.length - 1].id); rmReadPing(RM.room, r.json.length ? r.json[0].id : 0); RMU[RM.room] = 0; commBtn(); rmTabs(); }
    if(sig === RM.sig && !force) return; RM.sig = sig;
    const near = l.scrollHeight - l.scrollTop - l.clientHeight < 80, first = !l.children.length, adm = !!(PROF && PROF.is_admin);
    l.innerHTML = rows.length ? rows.map(m => { const mine = USER && m.user_id === USER.id, tm = new Date(m.ts).toLocaleString([], {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
      return `<div class="rm-m ${mine ? 'me' : ''}" data-mid="${m.id}"><div class="rm-h"><b ${mine ? '' : `data-rmat="${e(m.name || '')}" title="Tap to tag"`}>${e(m.name || 'Member')}</b>${bdgHtml(m)}<span>${tm}${m.edited_at ? ' \u00b7 edited' : ''}</span>${mine && !m.poll ? `<u data-rmedit="${m.id}">edit</u>` : ''}${mine && RM.seen[m.id] != null ? `<u data-rmseen="${m.id}">seen by ${RM.seen[m.id]}</u>` : ''}${rmReplyLink(m)}${mine || adm ? `<u data-rmdel="${m.id}">delete</u>` : ''}${adm && !mine ? `<u data-rmmute="${m.user_id}">mute</u>` : ''}${!mine ? `<u data-rmfollow="${m.user_id}" data-n="${e(m.name || 'Member')}">${(PREFS.follow || []).some(x => x.id === m.user_id) ? 'following' : 'follow'}</u>` : ''}</div><div class="rm-bd">${rmFmt(m)}</div><div class="rm-sn" id="rmSn${m.id}"></div>${rxHtml(m)}</div>`; }).join('') : (fol ? '<p style="color:var(--mute);font-size:13px;margin:4px 2px">No messages from people you follow yet. Switch to Everyone to find people, then press <b>follow</b> on their messages.</p>' : '<p style="color:var(--mute);font-size:13px;margin:4px 2px">No messages yet. Say hello.</p>');
    if(RM.minId){ if(RM.jumpTo){ const el = l.querySelector('.rm-m[data-mid="' + RM.jumpTo + '"]'); if(el){ l.scrollTop = Math.max(0, el.offsetTop - l.clientHeight / 3); el.classList.add('rm-flash'); setTimeout(() => el.classList.remove('rm-flash'), 3500); } RM.jumpTo = null; } } else if(near || first) l.scrollTop = l.scrollHeight;
    if(first){ const mu = await api('/rest/v1/ttm_room_mutes?select=room&user_id=eq.' + USER.id); RM.muted = !!(mu.ok && Array.isArray(mu.json) && mu.json.length); const i = $('rmIn'); if(i && RM.muted){ i.disabled = true; i.placeholder = 'You have been muted by TTM.'; } }
  } finally { RM.busy = false; }
}
function rmPrev(){ const p = $('rmPrev'); if(!p) return; if(RM.rec){ p.style.display = 'flex'; p.style.gap = '10px'; p.style.alignItems = 'center'; p.innerHTML = `<span style="color:#ff5a5a">● Recording</span><b id="rmRecT">0:00</b><button class="rr-btn sm" id="rmRecStop">Stop</button><button class="rr-btn ghost sm" id="rmClrVoice">Cancel</button>`; return; } if(RM.voice){ p.style.display = 'flex'; p.style.gap = '10px'; p.style.alignItems = 'center'; p.innerHTML = `🎤 <audio controls src="${RM.voice.url}" style="height:34px;max-width:230px"></audio><small style="color:var(--mute)">${RM.voice.secs}s</small><button class="rr-btn ghost sm" id="rmClrVoice">Remove</button>`; return; } if(!RM.pend){ p.style.display = 'none'; p.innerHTML = ''; return; } p.style.display = 'flex'; p.style.gap = '10px'; p.style.alignItems = 'center'; p.innerHTML = `<img src="${RM.pend.url}" alt="" style="height:54px;border-radius:6px"><small style="color:var(--mute)">${Math.round(RM.pend.blob.size / 1024)} KB</small><button class="rr-btn ghost sm" id="rmClrImg">Remove</button>`; }
const REC_MAX = 600;
async function rmMic(){
  const n = $('rmNote'); if(RM.rec || RM.voice) return; if(RM.muted) return;
  if(!navigator.mediaDevices || !window.MediaRecorder){ if(n) n.textContent = 'This browser cannot record audio. Try Chrome, Edge, Firefox or Safari 14.3 or newer.'; return; }
  let st; try{ st = await navigator.mediaDevices.getUserMedia({audio: true}); }catch(err){ if(n) n.textContent = 'Microphone is blocked. Allow the microphone for this site in your browser settings, then try again.'; return; }
  const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'], mt = types.find(x => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(x)) || '';
  let mr; try{ try{ mr = mt ? new MediaRecorder(st, {mimeType: mt, audioBitsPerSecond: 48000}) : new MediaRecorder(st, {audioBitsPerSecond: 48000}); }catch(e2){ mr = mt ? new MediaRecorder(st, {mimeType: mt}) : new MediaRecorder(st); } }catch(err){ st.getTracks().forEach(x => x.stop()); if(n) n.textContent = 'Could not start the recorder.'; return; }
  const chunks = [], t0 = Date.now(); RM.rec = {mr, st, t0, cancel: false, tick: null};
  mr.ondataavailable = ev => { if(ev.data && ev.data.size) chunks.push(ev.data); };
  mr.onstop = () => { const rc = RM.rec; clearInterval(rc && rc.tick); st.getTracks().forEach(x => x.stop()); const cancel = rc && rc.cancel; RM.rec = null;
    if(cancel || !chunks.length){ rmPrev(); return; }
    const type = (mr.mimeType || mt || 'audio/webm').split(';')[0], blob = new Blob(chunks, {type}), secs = Math.max(1, Math.round((Date.now() - t0) / 1000));
    if(blob.size > 8e6){ if(n) n.textContent = 'That voice note is too long. Keep it under 10 minutes.'; rmPrev(); return; }
    RM.voice = {blob, url: URL.createObjectURL(blob), secs, type}; rmPrev(); };
  mr.start(); RM.rec.tick = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), el = $('rmRecT'); if(el) el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); if(s >= REC_MAX) rmRecStop(); }, 250);
  if(n) n.textContent = ''; rmPrev();
}
function rmRecStop(){ if(RM.rec && RM.rec.mr.state !== 'inactive') RM.rec.mr.stop(); }
function rmRecDrop(){ if(RM.rec){ RM.rec.cancel = true; if(RM.rec.mr.state !== 'inactive') RM.rec.mr.stop(); else RM.rec = null; return; } RM.voice = null; rmPrev(); }
async function rmPick1(file){
  const n = $('rmNote'); if(!file || file.type.indexOf('image/') !== 0){ if(n) n.textContent = 'Pick an image file.'; return; }
  if(file.type === 'image/gif'){ if(file.size > 2e6){ if(n) n.textContent = 'That GIF is over 2 MB. Try a shorter one, or paste a Giphy or Tenor link instead.'; return; } RM.pend = {blob: file, url: URL.createObjectURL(file)}; rmPrev(); return; }
  try{ const bmp = await createImageBitmap(file), sc = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas'); c.width = Math.round(bmp.width * sc); c.height = Math.round(bmp.height * sc); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    let blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)); if(blob && blob.size > 1.9e6) blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.6));
    if(!blob || blob.size > 2e6){ if(n) n.textContent = 'That image is too large. Try a smaller screenshot.'; return; }
    RM.pend = {blob, url: URL.createObjectURL(blob)}; rmPrev(); }catch(err){ if(n) n.textContent = 'Could not read that image.'; }
}
// While editing your own message: find the same message in the other rooms, offer to edit those too, and offer to post it to rooms that missed it.
async function rmEdRooms(m, ed){
  if(!PROF || !PROF.is_admin || !USER) return; RM.edX = {same: [], img: m.img || null};
  const r = await api('/rest/v1/ttm_room_msgs?select=id,room,body&user_id=eq.' + USER.id + '&order=id.desc&limit=200'); if(!r.ok || !Array.isArray(r.json) || !$('rmEdIn')) return;
  const orig = String(m.body || '').trim(), same = r.json.filter(x => x.room !== m.room && String(x.body || '').trim() === orig), have = new Set([m.room].concat(same.map(x => x.room))), miss = ROOMS.map(z => z[0]).filter(k => !have.has(k));
  RM.edX.same = same; if(!same.length && !miss.length) return;
  const box = document.createElement('div'); box.style.cssText = 'margin-top:8px;font-size:13px;display:flex;flex-direction:column;gap:6px';
  box.innerHTML = (same.length ? '<label><input type="checkbox" id="rmEdSync" checked> Also change this same message in ' + same.map(x => rmRoomName(x.room)).join(', ') + '</label>' : '') + (miss.length ? '<div><b>Not posted yet in:</b> ' + miss.map(k => '<label style="margin-left:10px"><input type="checkbox" class="rmEdAdd" value="' + k + '"> ' + rmRoomName(k) + '</label>').join('') + '<div style="color:var(--mute);font-size:12px;margin-top:2px">Ticked rooms get this text as a new message when you press Save.</div></div>' : '');
  const btns = ed.querySelector('#rmEdSave'); ed.insertBefore(box, btns ? btns.parentNode : null);
}
// Post one message to several rooms. Pro goes first, then Premium, then Free. Admin can set a gap (15 min to 2 h): the later rooms are queued
// in ttm_room_sched and a Supabase job posts them when due. Without a gap they go 3.5 s apart (the chat allows one message every few seconds).
// Each room is retried, and a failure never stops the other rooms: the result says exactly which rooms went out and which did not.
const RM_ORD = {pro: 0, premium: 1, free: 2}, rmRoomName = x => (ROOMS.find(z => z[0] === x) || [0, x])[1], rmWait = ms => new Promise(z => setTimeout(z, ms));
async function rmPostMulti(rooms, mk, say, noGap){
  rooms = rooms.slice().sort((x, y) => (RM_ORD[x] == null ? 9 : RM_ORD[x]) - (RM_ORD[y] == null ? 9 : RM_ORD[y]));
  const gap = !noGap && PROF && PROF.is_admin && $('rmGap') ? +$('rmGap').value || 0 : 0, res = {sent: [], later: [], bad: []}; let first = true;
  for(let k = 0; k < rooms.length; k++){
    const rm = rooms[k], row = Object.assign({room: rm}, mk(rm, k > 0 && gap > 0));
    if(k > 0 && gap > 0){
      let r = null; try{ r = await api('/rest/v1/ttm_room_sched', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify([{user_id: USER.id, room: rm, body: row.body || '', img: row.img || null, audio: row.audio || null, audio_secs: row.audio_secs || null, poll: row.poll || null, send_at: new Date(Date.now() + k * gap * 60000).toISOString()}])}); }catch(e){}
      if(r && r.ok) res.later.push({room: rm, mins: k * gap}); else res.bad.push({room: rm, why: 'could not schedule it. Run supabase/room_sched.sql in Supabase'}); continue; }
    if(!first){ say && say('Sent to ' + rmRoomName(res.sent[res.sent.length - 1] || rooms[k - 1]) + '. Next: ' + rmRoomName(rm) + '…'); await rmWait(3500); } first = false;
    let r = null, why = '';
    for(let t = 0; t < 4; t++){
      try{ r = await api('/rest/v1/ttm_room_msgs', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify([row])}); }catch(e){ r = null; why = 'the connection dropped'; }
      if(r && r.ok) break;
      const m = JSON.stringify((r && r.json) || ''); if(r){ if(/Slow down/i.test(m)) why = 'the chat limit (one message every few seconds)'; else { why = /row-level|permission|mute/i.test(m) ? 'you cannot post in this room (muted, or not in the plan)' : 'the server refused it (' + ((r.json && r.json.message) || r.status) + ')'; break; } }
      if(t < 3){ say && say('Retrying ' + rmRoomName(rm) + '…'); await rmWait(4000); } }
    if(r && r.ok) res.sent.push(rm); else res.bad.push({room: rm, why});
  }
  return res;
}
const rmPostSummary = res => (res.sent.length ? 'Sent to ' + res.sent.map(rmRoomName).join(', ') + '. ' : '') + (res.later.length ? 'Queued: ' + res.later.map(x => rmRoomName(x.room) + ' in ' + (x.mins >= 60 ? +(x.mins / 60).toFixed(1) + ' h' : x.mins + ' min')).join(', ') + '. ' : '') + (res.bad.length ? 'NOT sent to ' + res.bad.map(x => rmRoomName(x.room) + ' (' + x.why + ')').join('; ') + '. ' : '');
async function schedLoad(){
  const box = $('rmSched'); if(!box || !USER || !PROF || !PROF.is_admin) return;
  const r = await api('/rest/v1/ttm_room_sched?select=id,room,body,send_at,status,err&status=in.(pending,failed)&order=send_at.asc&limit=30').catch(() => null);
  if(!r || !r.ok || !Array.isArray(r.json) || !r.json.length){ box.innerHTML = ''; return; }
  const wasOpen = !!(box.querySelector('details') && box.querySelector('details').open);
  box.innerHTML = '<details' + (wasOpen ? ' open' : '') + ' style="margin:6px 0;padding:8px 12px;border-radius:10px;background:rgba(232,176,56,.1);border:1px solid rgba(232,176,56,.4);font-size:13px"><summary style="cursor:pointer;list-style:none"><b>⏱ ' + r.json.length + ' queued post' + (r.json.length === 1 ? '' : 's') + '</b> <span style="color:#9a9aa6">· tap to open</span></summary><div style="max-height:34vh;overflow:auto">' + r.json.map(x => { const m = Math.round((new Date(x.send_at) - Date.now()) / 60000); return '<div style="display:flex;gap:8px;align-items:center;margin-top:4px;flex-wrap:wrap"><span><b>' + rmRoomName(x.room) + '</b> · ' + (x.status === 'failed' ? '<span style="color:#ef5350">failed: ' + e(x.err || '') + '</span>' : m <= 0 ? 'sending now' : 'in ' + (m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min')) + ' · ' + e(String(x.body || '').slice(0, 40) || 'voice / image') + '</span><button class="rr-btn ghost sm" data-schc="' + x.id + '" type="button">' + (x.status === 'failed' ? 'Dismiss' : 'Cancel') + '</button>' + (x.status === 'pending' ? '<button class="rr-btn ghost sm" data-schn="' + x.id + '" type="button">Send now</button>' : '') + '</div>'; }).join('') + '</div></details>';
}
async function rmSend(){
  if(RM.sending || RM.muted) return; const i = $('rmIn'), n = $('rmNote'), body = (i.value || '').trim(); if(!body && !RM.pend && !RM.voice) return; if(!RM.room || RM.rec) return;
  RM.sending = true; n.textContent = RM.pend || RM.voice ? 'Uploading…' : 'Sending…';
  try{
    let img = null, audio = null, audio_secs = null;
    if(RM.voice){ const t = await token(), ext = RM.voice.type === 'audio/mp4' ? 'm4a' : RM.voice.type === 'audio/ogg' ? 'ogg' : 'webm', path = USER.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.' + ext;
      const up = await fetch(CFG.url + '/storage/v1/object/room-voice/' + path, {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': RM.voice.type}, body: RM.voice.blob});
      if(!up.ok){ n.textContent = 'Could not upload the voice note. The voice database step may not be set up yet.'; return; }
      audio = CFG.url + '/storage/v1/object/public/room-voice/' + path; audio_secs = RM.voice.secs; }
    if(RM.pend){ const t = await token(), mime = RM.pend.blob.type === 'image/gif' ? 'image/gif' : 'image/jpeg', path = USER.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + (mime === 'image/gif' ? '.gif' : '.jpg');
      const up = await fetch(CFG.url + '/storage/v1/object/room-pending/' + path, {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': mime}, body: RM.pend.blob});
      if(!up.ok){ n.textContent = 'Could not upload the image. The scan step may not be set up yet, or it is over 2 MB.'; return; }
      n.textContent = 'Scanning image…';
      let sc = null; try{ const r = await fetch(CFG.url + '/functions/v1/scan-image', {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'}, body: JSON.stringify({path, type: mime})}); sc = await r.json(); }catch(e){}
      if(!sc || !sc.ok){ n.textContent = sc && sc.reason ? 'Image blocked: ' + sc.reason + '.' : 'Could not scan the image, so it was not sent. Try again.'; RM.pend = null; rmPrev(); return; }
      img = sc.url; }
    let rooms = [RM.room]; { const ck = Array.from(document.querySelectorAll('.rmToBox:checked')).map(c => c.value).filter(rmCan); if(ck.length) rooms = ck; }
    const txt = RM.reply ? ('>> ' + (RM.reply.id ? '#' + RM.reply.id + ' ' : '') + RM.reply.name.replace(/[|\n]/g, ' ').slice(0, 40) + ' | ' + RM.reply.snip.replace(/[\n]/g, ' ').slice(0, 140) + '\n' + body).slice(0, 1000) : body;
    const res = await rmPostMulti(rooms, () => ({body: txt, img, audio, audio_secs}), m => { n.textContent = m; });
    if(res.sent.length || res.later.length){ i.value = ''; RM.reply = null; rmReplyBar(); RM.pend = null; RM.voice = null; rmPrev(); }
    n.textContent = res.bad.length ? rmPostSummary(res) + 'Tick the missing room and press Send again to retry it.' : (rooms.length > 1 || res.later.length ? rmPostSummary(res) : '');
    if(res.bad.length && (res.sent.length || res.later.length)){ document.querySelectorAll('.rmToBox').forEach(c => { c.checked = res.bad.some(x => x.room === c.value); }); }
    await rmLoad(true); schedLoad(); const l = $('rmList'); if(l) l.scrollTop = l.scrollHeight;
  }catch(e){ n.textContent = 'Something went wrong sending (' + String((e && e.message) || e).slice(0, 80) + '). Check which rooms got it, then try again.'; }
  finally { RM.sending = false; }
}
window.ttmPostWinCard = async function(blob, meta){
  if(!USER) return {ok: false, error: 'Sign in to post to Trade cards.'};
  try{ const t = await token(), path = USER.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    const up = await fetch(CFG.url + '/storage/v1/object/room-pending/' + path, {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': 'image/jpeg'}, body: blob}); if(!up.ok) return {ok: false, error: 'Could not upload the card.'};
    let sc = null; try{ const r = await fetch(CFG.url + '/functions/v1/scan-image', {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'}, body: JSON.stringify({path, type: 'image/jpeg'})}); sc = await r.json(); }catch(e){}
    if(!sc || !sc.ok) return {ok: false, error: sc && sc.reason ? 'Card blocked: ' + sc.reason : 'Could not check the card, so it was not posted.'};
    const h = (window.ttmWho && window.ttmWho().handle) || '', m = meta || {};
    const r = await api('/rest/v1/ttm_win_cards', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify([{img: sc.url, handle: String(h).slice(0, 40), roi: isFinite(+m.roi) ? +m.roi : null, kind: String(m.kind || '').slice(0, 30), sym: String(m.sym || '').slice(0, 20)}])});
    if(r.ok) return {ok: true};
    const txt = JSON.stringify(r.json || ''); return {ok: false, error: /Slow down|too many/i.test(txt) ? 'Slow down a little: you can post a few cards a day.' : r.status === 404 || /does not exist|schema cache/i.test(txt) ? 'Trade cards is not switched on yet.' : 'Could not post the card.'};
  }catch(e){ return {ok: false, error: 'Something went wrong posting. Try again.'}; }
};
window.ttmPostRoom = async function(room, blob, text){
  if(!chatOK || !rmCan(room)) return {ok: false, error: 'You cannot post in the ' + room + ' room.'};
  try{ const t = await token(), path = USER.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
    const up = await fetch(CFG.url + '/storage/v1/object/room-pending/' + path, {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': 'image/jpeg'}, body: blob}); if(!up.ok) return {ok: false, error: 'Could not upload the image.'};
    let sc = null; try{ const r = await fetch(CFG.url + '/functions/v1/scan-image', {method: 'POST', headers: {apikey: CFG.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'}, body: JSON.stringify({path, type: 'image/jpeg'})}); sc = await r.json(); }catch(e){}
    if(!sc || !sc.ok) return {ok: false, error: sc && sc.reason ? 'Image blocked: ' + sc.reason : 'Could not scan the image, so it was not sent.'};
    const r = await api('/rest/v1/ttm_room_msgs', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify([{room, body: String(text || '').slice(0, 1000) || 'TTM AI report', img: sc.url}])});
    return r.ok ? {ok: true} : {ok: false, error: /Slow down/i.test(JSON.stringify(r.json || '')) ? 'Slow down a little, then try again.' : 'Could not post to the ' + room + ' room (muted, or not in your plan).'};
  }catch(e){ return {ok: false, error: 'Something went wrong posting. Try again.'}; }
};
// Admin only: post a plain text message to chat rooms (Pro first, then Premium, then Free), used by the Expiry calendar "Post to chat" button.
window.ttmPostText = async function(rooms, text){
  if(!chatOK() || !PROF || !PROF.is_admin) return {ok: false, summary: 'Only TTM can post this.'};
  const rs = (rooms || []).filter(r => RM_ORD[r] != null); if(!rs.length || !String(text || '').trim()) return {ok: false, summary: 'Pick a room and write a message.'};
  const res = await rmPostMulti(rs, () => ({body: String(text).slice(0, 1000)}), null); return {ok: res.sent.length + res.later.length > 0, summary: rmPostSummary(res)};
};
window.ttmPostImage = async function(blob, text){
  if(!chatOK || !rmCan('free') && !rmCan('premium') && !rmCan('pro')){ alert('Sign in to post in the chat rooms.'); return; }
  if(!document.getElementById('community')){ const fr = new FileReader(); fr.onload = () => { try{ sessionStorage.setItem('ttm_pend_chart', JSON.stringify({d: fr.result, t: text || ''})); }catch(x){ alert('That chart is too large to send from here. Use the Image button and add it in the chat by hand.'); return; } location.href = BASE + 'crypto/index.html' + (window.innerWidth >= 1100 ? '?dock=1' : '#community'); }; fr.readAsDataURL(blob); return; }
  if(window.innerWidth >= RMDW){ if(!document.body.classList.contains('rm-dock') && location.hash !== '#community') rmDock(true); } else location.hash = '#community';
  for(let k = 0; k < 40 && !$('rmIn'); k++) await new Promise(z => setTimeout(z, 250));
  const i = $('rmIn'); if(!i){ alert('The chat rooms did not open. Use the Download image button and add it by hand.'); return; }
  await rmPick1(new File([blob], 'chart.png', {type: 'image/png'})); if(!i.value) i.value = text || '';
  const n = $('rmNote'); if(n) n.textContent = 'Chart added. Tick the rooms under "Send to" (Pro goes out first, then Premium, then Free), then press Send.';
};
// "← Back to TTM LENS" after Post in chat
setInterval(() => { let v = null; try{ v = JSON.parse(sessionStorage.getItem('ttm_back_lens') || 'null'); }catch(x){} let b = document.getElementById('ttmBackLens'); const show = !!v && !!document.getElementById('community') && rmLive() && !document.getElementById('ttc');
  if(!show){ if(b) b.remove(); return; } if(b) return; b = document.createElement('button'); b.id = 'ttmBackLens'; b.type = 'button'; b.textContent = '← Back to TTM LENS'; b.style.cssText = 'position:fixed;left:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:5000;padding:11px 16px;border-radius:24px;background:#e8b038;color:#111;font:700 14px system-ui,sans-serif;border:0;box-shadow:0 4px 18px rgba(0,0,0,.5);cursor:pointer';
  b.onclick = () => { try{ sessionStorage.removeItem('ttm_back_lens'); }catch(x){} b.remove(); const q = new URLSearchParams({sym: v.sym || '', tf: v.tf || '', ex: v.ex || ''}); if(!v.page && window.ttmChartsOpen) window.ttmChartsOpen({sym: v.sym, tf: v.tf, ex: v.ex}); else location.href = BASE + 'charts/index.html?' + q.toString(); }; document.body.appendChild(b); }, 800);
setTimeout(async () => { let v = null; try{ v = JSON.parse(sessionStorage.getItem('ttm_pend_chart') || 'null'); }catch(x){} if(!v || !document.getElementById('community')) return; try{ sessionStorage.removeItem('ttm_pend_chart'); }catch(x){} for(let k = 0; k < 40 && !(USER && chatOK()); k++) await new Promise(z => setTimeout(z, 400)); const b = await (await fetch(v.d)).blob(); window.ttmPostImage(b, v.t); }, 1500);
document.addEventListener('change', ev => { if(ev.target && ev.target.id === 'rmGap'){ try{ localStorage.setItem('ttm_rm_gap', ev.target.value); }catch(x){} } });
setInterval(() => { const g = $('rmGap'); if(g && !g.dataset.init){ g.dataset.init = '1'; try{ g.value = localStorage.getItem('ttm_rm_gap') || '60'; }catch(x){} } }, 1500);
setInterval(() => { if(!window.TTM_NOPOLL && $('rmSched') && !document.hidden) schedLoad(); }, 20000);
setTimeout(() => { const g = $('rmGap'); if(g){ try{ g.value = localStorage.getItem('ttm_rm_gap') || '60'; }catch(x){} g.dataset.init = '1'; } schedLoad(); }, 2500);
// Dock the chat on the right (desktop): the terminal shrinks to make room, so you can chat and still move around.
function rmLive(){ return location.hash === '#community' || document.body.classList.contains('rm-dock'); }
const RMEMB = new URLSearchParams(location.search).get('embed') === 'chat';
const RMDW = RMEMB ? 0 : 1100;
function rmDock(on){ if(!$('rmApp')) return; if(on && window.innerWidth < RMDW) on = false; const was = document.body.classList.contains('rm-dock'); document.body.classList.toggle('rm-dock', !!on); try{ localStorage.setItem('ttm_rm_dock', on ? '1' : '0'); }catch(x){}
  if(on && !was){ RM.built = false; setTimeout(() => { try{ rmLoad(true); rmStart(); }catch(x){} }, 80); } try{ commBtn(); }catch(x){} }
document.addEventListener('click', ev => { const t = ev.target && ev.target.closest ? ev.target.closest('#ttmCommBtn,#rmDockBtn,#rmDockX,#rmFullBtn') : null; if(!t || TERM !== 'crypto' || !$('rmApp')) return;
  if(t.id === 'ttmCommBtn'){ if(window.innerWidth < RMDW || ev.metaKey || ev.ctrlKey || ev.shiftKey) return; ev.preventDefault(); rmDock(!document.body.classList.contains('rm-dock')); }
  else if(t.id === 'rmDockBtn'){ rmDock(true); const b = $('rmBack'); if(b) b.click(); }
  else if(t.id === 'rmDockX') rmDock(false);
  else if(t.id === 'rmFullBtn'){ rmDock(false); location.hash = '#community'; } });
/* drag the left edge of the docked chat to make it wider or narrower (double-click the edge to reset); the width is remembered */
(function(){ if(RMEMB) return; const K = 'ttm_rm_w', R = document.documentElement;
  const lim = w => Math.max(340, Math.min(Math.round(w), Math.min(900, Math.round(window.innerWidth * 0.7))));
  const setW = (w, keep) => { if(w == null){ R.style.removeProperty('--rmw'); try{ localStorage.removeItem(K); }catch(x){} return; } w = lim(w); R.style.setProperty('--rmw', w + 'px'); if(keep) try{ localStorage.setItem(K, w); }catch(x){} };
  try{ const v = +localStorage.getItem(K); if(v) setW(v); }catch(x){}
  window.__rmLim = lim; window.__rmSetW = setW;
  const st = document.createElement('style'); st.textContent = '#rmResize{display:none;position:absolute;left:0;top:0;bottom:0;width:12px;cursor:col-resize;z-index:60;touch-action:none}#rmResize:after{content:"";position:absolute;left:3px;top:50%;height:46px;width:3px;margin-top:-23px;border-radius:3px;background:rgba(232,176,56,.55)}#rmResize:hover:after,#rmResize.dg:after{background:#e8b038}body.rm-dock #rmResize,#rmFrame #rmResize{display:block}body.rm-rs,body.rm-rs *{user-select:none!important;cursor:col-resize!important}'; document.head.appendChild(st);
  function mk(){ const c = $('rmFrame') || $('community'); if(!c || $('rmResize')) return; const h = document.createElement('div'); h.id = 'rmResize'; h.title = 'Drag to resize the chat. Double-click to reset.'; c.appendChild(h);
    h.addEventListener('dblclick', () => { setW(null); if($('rmFrame') && window.__rmFrameUpd) window.__rmFrameUpd(); });
    h.addEventListener('pointerdown', ev => { ev.preventDefault(); h.setPointerCapture(ev.pointerId); h.classList.add('dg'); document.body.classList.add('rm-rs');
      const mv = e => { setW(window.innerWidth - e.clientX, false); if($('rmFrame') && window.__rmFrameUpd) window.__rmFrameUpd(); }, up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up); h.classList.remove('dg'); document.body.classList.remove('rm-rs'); const w = parseFloat(R.style.getPropertyValue('--rmw')); if(w) setW(w, true); if($('rmFrame') && window.__rmFrameUpd) window.__rmFrameUpd(); };
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up); }); }
  setInterval(() => { if(document.body.classList.contains('rm-dock') || $('rmFrame')){ const h = $('rmResize'), c = $('rmFrame') || $('community'); if(!h || h.parentNode !== c){ if(h) h.remove(); mk(); } } }, 1000);
  window.addEventListener('resize', () => { const w = parseFloat(R.style.getPropertyValue('--rmw')); if(w) setW(w, false); }); })();
window.addEventListener('resize', () => { if(document.body.classList.contains('rm-dock') && window.innerWidth < RMDW) document.body.classList.remove('rm-dock'); else if(!document.body.classList.contains('rm-dock') && window.innerWidth >= RMDW && location.hash !== '#community'){ try{ if(localStorage.getItem('ttm_rm_dock') === '1') rmDock(true); }catch(x){} } });
document.addEventListener('click', ev => { const t = ev.target && ev.target.closest ? ev.target.closest('#ttmCommBtn') : null; if(t && TERM !== 'crypto') t.href = commHref(); }, true);
setTimeout(() => { try{ if(TERM === 'crypto' && $('rmApp') && new URLSearchParams(location.search).get('dock') === '1'){ const u = new URL(location.href); u.searchParams.delete('dock'); history.replaceState(null, '', u.pathname + u.search + u.hash); if(location.hash !== '#community') rmDock(true); } }catch(x){} }, 1600);
setTimeout(() => { try{ if(TERM === 'crypto' && $('rmApp') && localStorage.getItem('ttm_rm_dock') === '1' && location.hash !== '#community' && window.innerWidth >= RMDW) rmDock(true); }catch(x){} }, 2200);
function rmStart(){ if(!$('rmApp')) return; clearInterval(RM.timer); RM.timer = setInterval(() => { if((!window.TTM_NOPOLL || window.TTM_CHATPOLL) && !document.hidden && rmLive()) rmLoad(false); }, 5000); }
function rmAdminHtml(){ return `<div class="rr-card"><h3>Chat room mutes</h3><p class="calendar-note" style="margin:0 0 10px">Who can read and write each room is set in the access table above (rows "Chat room"). Muted members can still read but cannot post. Mute someone below, or press <b>mute</b> on any of their messages in the room. Delete any message with <b>delete</b> (tap twice).</p>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px"><input id="rmMuteWho" placeholder="@X name or email" autocomplete="off" style="flex:1;min-width:180px"><select id="rmMuteRoom"><option value="all">All rooms</option><option value="free">Free room</option><option value="premium">Premium room</option><option value="pro">Pro room</option></select><button class="rr-btn sm" id="rmMuteBtn">Mute</button></div><p class="calendar-note" id="rmMuteNote" style="margin:0 0 8px"></p><div id="rmMutes"></div></div>`; }
async function rmMute(uid, room){ const r = await api('/rest/v1/ttm_room_mutes', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, body: JSON.stringify({user_id: uid, room})}); rmMutesLoad(); return r.ok; }
async function rmMuteForm(){
  const n = $('rmMuteNote'), q = (($('rmMuteWho') || {}).value || '').trim().replace(/^@+/, '').replace(/[^A-Za-z0-9_.@+-]/g, ''); if(!q){ n.textContent = 'Type an X name or email first.'; return; }
  const r = await api(`/rest/v1/ttm_profiles?select=id,email,tg_handle&or=(email.ilike.${encodeURIComponent(q)},tg_handle.ilike.${encodeURIComponent(q)})&limit=5`);
  if(!r.ok || !Array.isArray(r.json) || !r.json.length){ n.textContent = 'No member found with that name or email.'; return; }
  if(r.json.length > 1){ n.textContent = 'More than one match. Type the full name or email.'; return; }
  const ok = await rmMute(r.json[0].id, $('rmMuteRoom').value); n.textContent = ok ? 'Muted ' + (r.json[0].tg_handle ? '@' + r.json[0].tg_handle : r.json[0].email) + '.' : 'Could not mute. Run the community update SQL in Supabase.'; if(ok) $('rmMuteWho').value = '';
}
async function rmMutesLoad(){
  const box = $('rmMutes'); if(!box) return; const r = await api('/rest/v1/ttm_room_mutes?select=user_id,room,created&order=created.desc&limit=100');
  if(!r.ok){ box.innerHTML = '<div class="rr-warn y"><b>One database step is missing.</b> Run supabase/rooms.sql in the Supabase SQL editor, then refresh.</div>'; return; }
  const rows = r.json || []; if(!rows.length){ box.innerHTML = '<p class="calendar-note" style="margin:0">Nobody is muted.</p>'; return; }
  const p = await api('/rest/v1/ttm_profiles?select=id,email,tg_handle&id=in.(' + rows.map(x => x.user_id).join(',') + ')'), who = {}; (p.json || []).forEach(x => { who[x.id] = x.tg_handle ? '@' + String(x.tg_handle).replace(/^@/, '') : x.email; });
  box.innerHTML = rows.map(x => `<div style="display:flex;justify-content:space-between;gap:10px;align-items:center;padding:6px 0;border-top:1px solid var(--line)"><span>${e(who[x.user_id] || x.user_id)} <small style="color:var(--mute)">· ${x.room === 'all' ? 'all rooms' : e(x.room) + ' room'}</small></span><button class="rr-btn ghost sm" data-rmunmute="${e(x.user_id)}" data-rmroom="${e(x.room)}">Unmute</button></div>`).join('');
}
const cssRO = document.createElement('style'); cssRO.textContent = '.rm-ro #rmInRow,.rm-ro #rmPollBox,.rm-ro #rmReplyBar,.rm-ro #rmMuteBox{display:none!important}'; document.head.appendChild(cssRO);
const css3 = document.createElement('style');
css3.textContent = `.rm-q{border-left:3px solid var(--gold,#e8b038);background:rgba(255,255,255,.05);border-radius:6px;padding:4px 8px;margin:0 0 6px;font-size:12.5px;color:var(--mute,#9a968c);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rm-q b{color:var(--gold,#e8b038);margin-right:4px}#rmIn{min-width:0}@media(max-width:700px){#rmInRow{gap:6px!important}#rmIn{order:-1;flex:1 1 100%!important;width:100%;box-sizing:border-box;min-height:96px;max-height:40vh;font-size:17px!important;line-height:1.4;padding:12px!important}#rmInRow .rr-btn{flex:0 0 auto}.rm-h{flex-wrap:wrap;row-gap:4px}.rm-h u,.rm-h b,.rm-h span{white-space:nowrap}}body.rm-full #ttmChatBtn,body.rm-full #ttmCommBtn,body.rm-full #ttmInbox{display:none!important}.rm-badge{font-style:normal;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:1px 7px;margin-left:6px;vertical-align:1px;white-space:nowrap}.rm-badge.ttm{background:var(--gold,#e8b038);color:#111}.rm-badge.team{background:rgba(77,163,255,.18);color:#6db4ff;border:1px solid rgba(77,163,255,.5)}.rm-badge.alpha{background:rgba(224,85,77,.18);color:#ff8a82;border:1px solid rgba(224,85,77,.55)}.rm-badge.mindset{background:rgba(160,110,255,.18);color:#c3a2ff;border:1px solid rgba(160,110,255,.55)}.rm-badge.mod{background:rgba(63,180,122,.18);color:#6fdba6;border:1px solid rgba(63,180,122,.55)}.rm-badge.founding{background:transparent;color:var(--gold2,#e8b038);border:1px solid var(--gold,#e8b038)}.bdg-chip{background:transparent;border:1px solid var(--line);color:var(--mute);border-radius:999px;padding:2px 8px;font:inherit;font-size:11px;cursor:pointer;margin:1px}.bdg-chip.on{background:var(--gold,#e8b038);border-color:var(--gold,#e8b038);color:#111;font-weight:700}.rm-m{max-width:88%;align-self:flex-start;background:rgba(255,255,255,.06);border-radius:12px;padding:8px 11px;font-size:14px;line-height:1.45;word-break:break-word}.rm-m.me{align-self:flex-end;background:rgba(232,176,56,.18)}.rm-h{display:flex;gap:8px;align-items:baseline;margin-bottom:2px;font-size:12px;color:var(--mute,#9a978f)}.rm-h b{color:var(--gold2,#e8b038);font-size:13px}.rm-h u{cursor:pointer;text-decoration:none;color:var(--text,#e8e6e1);font-size:11px;border:1px solid var(--line,#2a2a2e);border-radius:6px;padding:1px 7px;margin-left:auto}.rm-h u+u{margin-left:0}.rm-h u:hover{color:#e0554d}.rm-img{display:block;max-width:100%;max-height:340px;border-radius:8px;margin-top:6px}.rm-m a{color:var(--gold2,#e8b038)}.rm-poll{margin:4px 0 2px;min-width:230px}.rm-pq{font-weight:700;margin-bottom:2px}.rm-pm{font-size:12px;color:var(--mute,#9a978f);margin-bottom:6px}.rm-po{position:relative;display:flex;justify-content:space-between;gap:10px;width:100%;text-align:left;background:rgba(255,255,255,.05);border:1px solid var(--line,#2a2a2e);color:var(--text,#e8e6e1);border-radius:8px;padding:7px 10px;margin:0 0 5px;font:inherit;font-size:13.5px;cursor:pointer;overflow:hidden}.rm-po.me{border-color:var(--gold,#e8b038)}.rm-pb{position:absolute;left:0;top:0;bottom:0;background:rgba(232,176,56,.22);z-index:0}.rm-pt,.rm-pn{position:relative;z-index:1}.rm-pn{color:var(--mute,#9a978f);font-size:12px;white-space:nowrap}.rm-rxw{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.rm-rx{background:rgba(255,255,255,.06);border:1px solid var(--line,#2a2a2e);color:var(--text,#e8e6e1);border-radius:999px;padding:1px 9px;font:inherit;font-size:13px;cursor:pointer;line-height:1.6}.rm-rx.me{border-color:var(--gold,#e8b038);background:rgba(232,176,56,.2)}.rm-rx.add{opacity:.6;font-size:12px}.rm-rx:hover{border-color:var(--gold,#e8b038)}.rm-at{color:var(--gold2,#e8b038);background:rgba(232,176,56,.15);border-radius:4px;padding:0 3px}.rm-h b[data-rmat]{cursor:pointer}`;
css3.textContent += `.rm-ed textarea{width:100%;resize:vertical;background:rgba(255,255,255,.06);border:1px solid var(--gold,#e8b038);color:var(--text);border-radius:8px;padding:8px;font:inherit}.rm-sn{margin-top:4px;display:flex;gap:4px;flex-wrap:wrap;align-items:center}.rm-sn:empty{display:none}.rm-sw{border:1px solid var(--line);border-radius:999px;padding:1px 8px;font-size:11.5px;color:var(--text)}.rm-vn{display:flex;align-items:center;gap:8px;margin-top:6px}.rm-vn audio{height:36px;max-width:260px;width:100%}.rm-vn small{color:var(--mute)}`;
document.head.appendChild(css3);
window.addEventListener('hashchange', () => { if(location.hash === '#community'){ RM.built = false; setTimeout(() => { rmLoad(true); }, 120); } });
setTimeout(() => { rmStart(); if(rmLive()) rmLoad(true); }, 1500);


// ---------- Token unlocks (beta) ----------
const UN = {rows: [], px: null, f: '30', edit: null, t: null};
const unUsd = v => v == null || !isFinite(v) ? '—' : v >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v).toLocaleString();
const unNum = v => v == null ? '—' : v >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : Math.round(v).toLocaleString();
function unLeft(ms){ if(ms <= 0) return 'now'; const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4); return d >= 2 ? d + ' days' : d ? d + 'd ' + h + 'h' : h ? h + 'h ' + m + 'm' : m + ' min'; }
async function unLoad(){
  if(!on() || !USER || !isTester()) return; const root = $('unApp');
  if(!UN.px){ try{ const r = await fetch(BASE + 'top_coins.json?' + Date.now()); const j = await r.json(); UN.px = {}; (j.coins || []).forEach(c => { UN.px[c.s] = c.p; }); }catch(err){ UN.px = {}; } }
  const r = await api('/rest/v1/ttm_unlocks?select=*&order=unlock_at.asc&limit=500');
  if(!r.ok){ root.innerHTML = '<div class="rr-warn y"><b>One database step is missing.</b> Ask TTM to run supabase/unlocks.sql in Supabase.</div>'; return; }
  UN.rows = r.json || []; unEvents(); unPaint();
}
function unEvents(){
  const adm = !!(PROF && PROF.is_admin), now = Date.now();
  window.TTM_UNLOCK_EVENTS = UN.rows.map(x => { const t = Date.parse(x.unlock_at), p = UN.px && UN.px[String(x.token).toUpperCase()], v = p && x.amount ? p * x.amount : null, dt = new Date(t).toISOString().slice(0, 10);
    const bits = [x.name || '', x.amount ? unNum(x.amount) + ' tokens' : '', x.pct != null ? Number(x.pct).toFixed(2) + '% of supply' : '', v ? '≈' + unUsd(v) : '', x.kind || '', x.note || ''].filter(Boolean).join(' · ');
    return {date: new Date(t).toLocaleDateString('en-GB', {day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'}), dt, type: 'unlock', type_label: 'Unlock', token: String(x.token).toUpperCase(), name: bits || 'Token unlock', link: adm && x.link && /^https?:\/\//.test(x.link) ? x.link : '', source: 'TTM'}; });
  if(window.teMerge) window.teMerge();
}
function unPaint(){
  const root = $('unApp'); if(!root) return; if(!(PROF && PROF.is_admin)){ root.innerHTML = ''; return; } const now = Date.now(), adm = true, lim = UN.f === 'all' ? 1e15 : +UN.f * 864e5;
  const l = UN.rows.filter(x => { const t = Date.parse(x.unlock_at); return t > now - 864e5 && t - now <= lim; });
  const chips = [['7', '7 days'], ['30', '30 days'], ['90', '90 days'], ['all', 'All']].map(c => `<button class="filter-chip ${UN.f === c[0] ? 'active' : ''}" data-unf="${c[0]}">${c[1]}</button>`).join('');
  const tot = l.reduce((t, x) => { const p = UN.px && UN.px[String(x.token).toUpperCase()]; return t + (p && x.amount ? p * x.amount : 0); }, 0);
  const rows = l.map(x => { const t = Date.parse(x.unlock_at), p = UN.px && UN.px[String(x.token).toUpperCase()], v = p && x.amount ? p * x.amount : null, soon = t - now < 864e5 * 2;
    return `<tr><td><b>${e(String(x.token).toUpperCase())}</b>${x.name ? `<br><small style="color:var(--mute)">${e(x.name)}</small>` : ''}</td><td style="${soon ? 'color:var(--gold2);font-weight:700' : ''}">${unLeft(t - now)}<br><small style="color:var(--mute)">${new Date(t).toLocaleString([], {weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'})}</small></td><td>${unNum(x.amount)}</td><td>${x.pct == null ? '—' : Number(x.pct).toFixed(2) + '%'}</td><td>${unUsd(v)}</td><td>${e(x.kind || '')}${x.note ? `<br><small style="color:var(--mute)">${e(x.note)}</small>` : ''}${adm && x.link && /^https?:\/\//.test(x.link) ? `<br><a href="${e(x.link)}" target="_blank" rel="noopener noreferrer" style="color:var(--gold2)">source</a>` : ''}</td>${adm ? `<td style="white-space:nowrap"><u data-unedit="${x.id}" style="cursor:pointer">edit</u> · <u data-undel="${x.id}" style="cursor:pointer">delete</u></td>` : ''}</tr>`; }).join('');
  const ed = UN.edit != null ? (UN.rows.find(x => x.id === UN.edit) || {}) : {}, dt = ed.unlock_at ? new Date(Date.parse(ed.unlock_at) - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '';
  const inp = (id, ph, v, ty, w) => `<input id="${id}" type="${ty || 'text'}" placeholder="${ph}" value="${e(v == null ? '' : v)}" ${ty === 'number' ? 'step="any" inputmode="decimal"' : ''} style="${w ? 'width:' + w + ';' : ''}min-width:90px">`;
  const form = adm ? `<div class="rr-card" style="margin-top:14px"><h3>${UN.edit != null ? 'Edit unlock' : 'Add an unlock'} <small style="font-weight:400;color:var(--mute)">(admin only)</small></h3><div style="display:flex;gap:8px;flex-wrap:wrap">${inp('unTok', 'Ticker e.g. OP', ed.token, 0, '90px')}${inp('unName', 'Name (optional)', ed.name)}<input id="unAt" type="datetime-local" value="${dt}">${inp('unAmt', 'Tokens unlocking', ed.amount, 'number')}${inp('unPct', '% of supply', ed.pct, 'number', '110px')}${inp('unKind', 'Type e.g. team', ed.kind)}${inp('unNote', 'Note', ed.note)}${inp('unLink', 'Source link', ed.link)}</div><div style="display:flex;gap:8px;margin-top:10px"><button class="rr-btn sm" id="unSave">${UN.edit != null ? 'Save changes' : 'Add unlock'}</button>${UN.edit != null ? '<button class="rr-btn ghost sm" id="unCancel">Cancel</button>' : ''}<span class="calendar-note" id="unNote" style="margin:0"></span></div><p class="calendar-note" style="margin:8px 0 0">The date is in your own time zone. Members with beta access get a phone alert 7 days and 24 hours before each unlock, if they leave the setting on.</p></div>` : '';
  root.innerHTML = `<h3 style="margin:16px 0 4px;font-size:15px">TTM unlock list <small style="font-weight:400;color:var(--mute)">admin: add, edit and delete. Beta testers see these in the table below.</small></h3><div class="filter-row" style="margin:6px 0 10px">${chips}</div><p class="calendar-note" style="margin:0 0 8px">${l.length} unlock${l.length === 1 ? '' : 's'} in this window${tot ? ' · about ' + unUsd(tot) + ' at current prices' : ''}</p>${l.length ? `<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Token</th><th>Unlocks in</th><th>Tokens</th><th>% of supply</th><th>Value now</th><th>Details</th>${adm ? '<th></th>' : ''}</tr></thead><tbody>${rows}</tbody></table></div>` : '<p class="calendar-note">Nothing listed in this window yet.</p>'}${form}<p class="calendar-note" style="margin:10px 0 0">Education only, not financial advice. Unlock schedules can change and a scheduled unlock does not mean the tokens will be sold.</p>`;
}
document.addEventListener('click', async ev => { const t = ev.target; if(!t || !t.dataset && !t.id) return;
  if(t.dataset && t.dataset.unf){ UN.f = t.dataset.unf; unPaint(); }
  else if(t.dataset && t.dataset.unedit){ UN.edit = +t.dataset.unedit; unPaint(); const f = $('unTok'); if(f) f.scrollIntoView({block: 'center'}); }
  else if(t.dataset && t.dataset.undel){ if(!armTap(t, 'tap again to delete')) return; await api('/rest/v1/ttm_unlocks?id=eq.' + t.dataset.undel, {method: 'DELETE'}); unLoad(); }
  else if(t.id === 'unCancel'){ UN.edit = null; unPaint(); }
  else if(t.id === 'unSave'){ const n = $('unNote'), tok = ($('unTok').value || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12), at = $('unAt').value; if(!tok || !at){ n.textContent = 'Enter a ticker and a date.'; return; }
    const num = v => { const x = parseFloat(v); return isFinite(x) ? x : null; }, row = {token: tok, name: ($('unName').value || '').trim().slice(0, 60), unlock_at: new Date(at).toISOString(), amount: num($('unAmt').value), pct: num($('unPct').value), kind: ($('unKind').value || '').trim().slice(0, 40), note: ($('unNote').value || '').trim().slice(0, 140), link: ($('unLink').value || '').trim().slice(0, 300), alerted7: false, alerted1: false};
    n.textContent = 'Saving…'; const r = UN.edit != null ? await api('/rest/v1/ttm_unlocks?id=eq.' + UN.edit, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(row)}) : await api('/rest/v1/ttm_unlocks', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(row)});
    if(r.ok){ UN.edit = null; unLoad(); } else n.textContent = 'Could not save. Run supabase/unlocks.sql in Supabase first.'; }
});
window.addEventListener('hashchange', () => { if(location.hash === '#tokenevents') unLoad(); });
setTimeout(unLoad, 2500); setInterval(() => { if(!window.TTM_NOPOLL && !document.hidden && UN.edit == null) unLoad(); }, 120000);

// ---------- Disclaimer gate ----------
const DISC_VER = '2026-11-02';
const DISC_HTML = `<h2 style="margin:0 0 12px;color:var(--gold2,#e8b038);font-size:22px;letter-spacing:.04em">TTM DISCLAIMER</h2>
<p>All content shared within TTM, including the terminal, reports, charts, calculators, alerts, live sessions and community chat, is for <b>educational and informational purposes only</b> and is <b>not financial advice</b>.</p>
<p>TTM is not a licensed financial adviser, and nothing here takes into account your personal objectives, financial situation or needs. Any trade ideas, charts, analysis or market discussions are personal opinions and should not be taken as recommendations to buy or sell any asset. Consider speaking to a licensed adviser before you invest.</p>
<p>Trading and investing involve significant risk, and you may lose some or all of your capital. Past performance does not guarantee future results. Prices, levels, liquidation figures and other data are estimates and can be delayed or wrong. Always do your own research and manage your own risk.</p>
<p>By participating in TTM, you acknowledge that all trading and investment decisions are made at your own risk and responsibility.</p>`;
async function discCheck(){ if(!on() || !USER) return; const r = await api(`/rest/v1/ttm_acceptances?select=id&user_id=eq.${USER.id}&version=eq.${DISC_VER}&limit=1`); if(!r.ok || !Array.isArray(r.json)) return; if(!r.json.length) discShow(); }
function discShow(){
  if($('ttmDisc')) return; const d = document.createElement('div'); d.id = 'ttmDisc';
  d.style.cssText = 'position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto';
  d.innerHTML = `<div style="max-width:560px;width:100%;background:var(--card,#16161a);border:1px solid var(--gold,#e8b038);border-radius:16px;padding:24px;color:var(--text,#e8e6e1);font-size:14.5px;line-height:1.55;box-shadow:0 20px 60px rgba(0,0,0,.7)"><div style="font-weight:800;letter-spacing:.14em;font-size:11px;color:var(--mute,#9a978f);margin-bottom:6px">TRADE THE MOVE</div>${DISC_HTML}
  <label style="display:flex;gap:10px;align-items:flex-start;margin:14px 0;cursor:pointer;font-weight:600"><input type="checkbox" id="discTick" style="width:auto;margin-top:3px"> <span>I have read and understood the TTM disclaimer, and I accept it.</span></label>
  <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="ttm-btn" id="discOk" disabled style="opacity:.5">Accept and continue</button><button class="ttm-btn ghost" id="discOut">Sign out</button></div><p id="discNote" style="margin:10px 0 0;font-size:12px;color:var(--mute,#9a978f)"></p></div>`;
  document.body.appendChild(d);
}
document.addEventListener('change', ev => { if(ev.target && ev.target.id === 'discTick'){ const b = $('discOk'); b.disabled = !ev.target.checked; b.style.opacity = ev.target.checked ? 1 : .5; } });
document.addEventListener('click', async ev => { const t = ev.target; if(!t || !t.id) return;
  if(t.id === 'discOk'){ t.disabled = true; $('discNote').textContent = 'Saving…'; const r = await api('/rest/v1/ttm_acceptances?on_conflict=user_id,version', {method: 'POST', headers: {Prefer: 'resolution=ignore-duplicates,return=minimal'}, body: JSON.stringify({user_id: USER.id, version: DISC_VER})}); if(r.ok){ const d = $('ttmDisc'); if(d) d.remove(); } else { t.disabled = false; $('discNote').textContent = 'Could not save. Check your connection and try again.'; } }
  else if(t.id === 'discOut'){ try{ await api('/auth/v1/logout', {method: 'POST'}); }catch(err){} try{ localStorage.removeItem(AK); localStorage.removeItem(SYNCK); }catch(err){} location.reload(); }
  else if(t.dataset && t.dataset.accdel){ if(!armTap(t, 'tap again to remove')) return; if(await delRow('/rest/v1/ttm_acceptances?id=eq.' + t.dataset.accdel)) discAdminLoad(); }
  else if(t.id === 'accCsv'){ const rows = ACCS_LIST.map(x => [x.email || '', x.tg_handle || '', x.version, x.accepted_at].map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')); const blob = new Blob(['Email,X name,Version,Accepted\n' + rows.join('\n')], {type: 'text/csv'}); const a2 = document.createElement('a'); a2.href = URL.createObjectURL(blob); a2.download = 'ttm-disclaimer-acceptances.csv'; a2.click(); setTimeout(() => URL.revokeObjectURL(a2.href), 2000); }
});
let ACCS_LIST = [];
function discAdminHtml(){ return `<div class="rr-card"><h3>Disclaimer acceptances</h3><p class="calendar-note" style="margin:0 0 10px">Every member ticks the disclaimer before using the terminal. These records stay here until you remove them, even if the member closes their account.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px"><input id="accSearch" placeholder="Search email or name" autocomplete="off" style="flex:1;min-width:180px"><button class="rr-btn ghost sm" id="accCsv">Download CSV</button></div><div id="accList" class="rr-wrap"></div></div>`; }
async function discAdminLoad(){
  const box = $('accList'); if(!box) return; const r = await api('/rest/v1/ttm_acceptances?select=*&order=accepted_at.desc&limit=1000');
  if(!r.ok){ box.innerHTML = '<div class="rr-warn y"><b>One database step is missing.</b> Run supabase/disclaimer.sql in the Supabase SQL editor, then refresh.</div>'; return; }
  ACCS_LIST = r.json || []; discAdminPaint();
}
function discAdminPaint(){
  const box = $('accList'); if(!box) return; const q = (($('accSearch') || {}).value || '').toLowerCase(), l = ACCS_LIST.filter(x => !q || (x.email || '').toLowerCase().includes(q) || (x.tg_handle || '').toLowerCase().includes(q));
  box.innerHTML = l.length ? `<table class="rr-tbl"><thead><tr><th>Email</th><th>X name</th><th>Accepted</th><th>Version</th><th></th></tr></thead><tbody>${l.map(x => `<tr><td>${e(x.email || '')}</td><td>${x.tg_handle ? '@' + e(x.tg_handle) : ''}</td><td>${new Date(x.accepted_at).toLocaleString([], {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'})}</td><td>${e(x.version)}</td><td><u data-accdel="${x.id}" style="cursor:pointer">remove</u></td></tr>`).join('')}</tbody></table>` : '<p class="calendar-note" style="margin:0">No acceptances yet.</p>';
}
document.addEventListener('input', ev => { if(ev.target && ev.target.id === 'chFind'){ CH.q = ev.target.value; chatPaint(); const f = $('chFind'); if(f){ f.focus(); f.setSelectionRange(f.value.length, f.value.length); } } else if(ev.target && ev.target.id === 'accSearch') discAdminPaint(); else if(ev.target && ev.target.id === 'rmGifQ'){ clearTimeout(gifSearch.t); gifSearch.t = setTimeout(() => gifSearch(ev.target.value.trim()), 350); } });

// ---------- Who is online ----------
const PRES = {t: null, list: []};
async function presBeat(){ if(!on() || !USER || document.hidden) return; await api('/rest/v1/ttm_presence?on_conflict=user_id', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify({user_id: USER.id, hidden: PREFS.online === false})}); }
async function presLoad(){ const box = $('rmOnline'); if(!box || !USER) return; const since = new Date(Date.now() - 90000).toISOString();
  const r = await api('/rest/v1/ttm_presence?select=user_id,name&hidden=eq.false&seen=gt.' + encodeURIComponent(since) + '&order=name.asc&limit=100');
  if(!r.ok || !Array.isArray(r.json)){ box.textContent = ''; return; } const l = r.json; PRES.list = l;
  box.innerHTML = l.length ? `<span style="color:#3fb47a">●</span> <b>${l.length} online now</b> <span style="color:var(--mute)">· ${l.slice(0, 12).map(x => e(x.name)).join(', ')}${l.length > 12 ? ' and ' + (l.length - 12) + ' more' : ''}</span>` : '<span style="color:var(--mute)">Nobody else is online right now.</span>'; }
setInterval(() => { if(!window.TTM_NOPOLL) presBeat(); }, 30000); setInterval(() => { if(!window.TTM_NOPOLL && rmLive() && !document.hidden) presLoad(); }, 12000);
document.addEventListener('visibilitychange', () => { if(!document.hidden){ presBeat(); if(rmLive()) presLoad(); } });
setTimeout(presBeat, 3500);

// ---------- Member alert settings ----------
let PREFS = {};
const PREFDEF = [['cycle', 'Bitcoin cycle signals: low-zone and cycle-top risk (Team)', () => !!(PROF && (PROF.team || PROF.is_admin))], ['realized', 'BTC crosses its realized price (Premium and Pro)', () => true], ['brief', 'Daily market brief (7am Melbourne)', () => true], ['candle', 'New daily candle: BTC close and new open (weekly and monthly on those days)', () => true], ['live', 'Live sessions (new session, 15-minute reminder and live now)', () => true], ['mytrade', 'My trade alerts (TP, SL and stop moves on my own trades)', () => true], ['spot', 'TTM Spot moves (Pro)', () => isPro()], ['chat', 'Replies from TTM in my private chat (Pro)', () => isPro()], ['inbox', 'Private messages from members (admin)', () => !!(PROF && PROF.is_admin)], ['vest', 'Token unlock alerts, 7 days and 24 hours before (beta)', () => !!(PROF && (PROF.is_admin || PROF.beta))], ['luna', 'Eclipse alerts (7 days before and on the day)', () => !!(PROF && (PROF.is_admin || PROF.beta || PROF.team)) || isPro()]];
const ROOMPREF = [['free', 'Free'], ['premium', 'Premium'], ['pro', 'Pro']];
async function prefLoad(){ if(!on() || !USER) return; try{ pushHeal(); }catch(err){} const r = await api('/rest/v1/ttm_prefs?select=prefs&user_id=eq.' + USER.id); if(r.ok && Array.isArray(r.json) && r.json[0] && r.json[0].prefs) PREFS = r.json[0].prefs; try{ ui(); }catch(err){} try{ rmUnread(); }catch(err){} }
const SESSPREF = [['s_asia_open', 'ASIA open'], ['s_asia_close', 'ASIA close'], ['s_ldn_open', 'London open'], ['s_ldn_close', 'London close'], ['s_ny_open', 'US open'], ['s_ny_close', 'US close']];
function prefsHtml(){
  const cb = (key, label, def) => `<label class="pf-row"><span>${e(label)}</span><input type="checkbox" class="pf-sw" data-pref="${key}" ${(def === false ? PREFS[key] === true : PREFS[key] !== false) ? 'checked' : ''}></label>`;
  const grp = (t, inner, note) => `<section class="pf-sec"><div class="pf-h"><b>${t}</b><span class="pf-all"><u data-pfall="1">All on</u> · <u data-pfall="0">All off</u></span></div>${note ? `<div class="pf-note">${note}</div>` : ''}<div class="pf-grid">${inner}</div></section>`;
  const pick = ks => PREFDEF.filter(p => ks.includes(p[0]) && p[2]()).map(p => cb(p[0], p[1])).join('');
  const rooms = ROOMPREF.filter(r => rmCan(r[0]) && rmVis(r[0])), mode = PREFS.rooms || 'ttm';
  const showTicks = '';
  const rmHtml = rooms.length ? `<div class="pf-full"><small style="color:var(--mute);display:block">Community chat alerts on my phone</small><select data-prefsel="rooms" class="pf-sel"><option value="ttm" ${mode === 'ttm' ? 'selected' : ''}>Only messages from TTM</option><option value="all" ${mode === 'all' ? 'selected' : ''}>Every message in my rooms</option><option value="follow" ${mode === 'follow' ? 'selected' : ''}>Only members I follow</option><option value="off" ${mode === 'off' ? 'selected' : ''}>Off</option></select></div>`
    + cb('mention', 'Alert me when someone tags me with @' + (PROF && PROF.tg_handle ? PROF.tg_handle : 'myname'))
    + rooms.map(r => cb('r_' + r[0], r[1] + ' room messages')).join('')
    + `<div class="pf-full" style="font-size:13px">${(PREFS.follow || []).length ? 'Following: ' + PREFS.follow.map(f => `${e(f.n)} <u data-unfollow="${e(f.id)}" style="cursor:pointer;color:var(--mute)">remove</u>`).join(' · ') : '<span style="color:var(--mute)">Press <b>follow</b> on a member\'s message in a room to get alerts from them.</span>'}<div style="font-size:12px;color:var(--mute);margin-top:4px">Following is private. Nobody is told, and nobody can see who you follow. It only decides which phone alerts you get.</div></div>` : '';
  const sess = SESSPREF.map(s => cb(s[0], s[1], false)).join('') + cb('s_warn', '15-minute warning before the ones I ticked', false) + cb('s_wknd', 'Also on weekends (crypto trades all weekend)');
  return `<div style="margin:0 0 12px"><h4 style="margin:14px 0 2px;font-size:15px">My settings <span style="font-weight:400;color:var(--mute);font-size:12px">alerts and messages</span></h4>`
    + grp('Trades and TTM', pick(['cycle', 'realized', 'brief', 'candle', 'live', 'mytrade', 'spot', 'chat', 'inbox', 'luna', 'vest']))
    + grp('Look', `<div class="pf-full"><small style="color:var(--mute);display:block">Background picture on this device</small><select data-bgmode="1" class="pf-sel">${(function(){ let v = 'night'; try{ const m = localStorage.getItem('ttm_bg_mode'); v = /^(day|night|off|ocean|forest|mountain|charts|aurora)$/.test(m || '') ? m : localStorage.getItem('ttm_bg_off') === '1' ? 'off' : 'night'; }catch(x){} return [['night', 'Night'], ['day', 'Day'], ['ocean', 'Ocean'], ['forest', 'Forest'], ['mountain', 'Misty mountains'], ['charts', 'Trading charts'], ['aurora', 'Aurora'], ['off', 'None']].map(o => '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>').join(''); })()}</select></div>`, 'Only changes this phone or computer. It never affects anyone else.')
    + grp('Market sessions', sess, 'Phone alert when a core market session opens or closes. All off until you switch them on.')
    + (rooms.length ? grp('Community chat', showTicks + rmHtml + cb('online', 'Show me as online in the community chat')) : grp('Community chat', showTicks + cb('online', 'Show me as online in the community chat')))
    + `<div style="margin:10px 0 4px;display:flex;gap:10px;align-items:center"><button type="button" class="rr-btn ghost sm" id="prefTestPush">Send me a test alert</button><span id="prefNote" class="calendar-note"></span></div></div>`;
}
async function prefSave(){ const n = $('prefNote'); if(n) n.textContent = 'Saving…';
  const r = await api('/rest/v1/ttm_prefs?on_conflict=user_id', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates,return=minimal'}, body: JSON.stringify({user_id: USER.id, prefs: PREFS, updated: new Date().toISOString()})}); const n2 = $('prefNote'); if(n2) n2.textContent = r.ok ? ' Saved.' : ' Could not save. Ask TTM to run the settings step.'; return r.ok; }
(function(){ const c = document.createElement('style'); c.textContent = `
.pf-sec{border:1px solid var(--line);border-radius:12px;padding:10px 14px 6px;margin:10px 0;background:rgba(255,255,255,.02)}
.pf-h{display:flex;justify-content:space-between;align-items:center;font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold2)}
.pf-all{font-size:11.5px;letter-spacing:0;text-transform:none;color:var(--mute)}.pf-all u{cursor:pointer}.pf-all u:hover{color:var(--gold2)}
.pf-note{font-size:12px;color:var(--mute);margin:4px 0 0}
.pf-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));column-gap:26px}
.pf-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.05);font-size:13.5px;cursor:pointer}
.pf-full{grid-column:1/-1;padding:8px 0}.pf-sel{display:block;margin:5px 0 0;max-width:340px}
input.pf-sw{appearance:none;-webkit-appearance:none;flex:none;width:36px!important;height:20px;border-radius:20px;background:#3a3d46;position:relative;cursor:pointer;transition:background .15s;margin:0;border:0;padding:0}
input.pf-sw::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
input.pf-sw:checked{background:var(--gold,#e8b038)}input.pf-sw:checked::after{left:18px;background:#0b0d12}
input.pf-sw.sm{width:30px!important;height:17px}input.pf-sw.sm::after{width:13px;height:13px}input.pf-sw.sm:checked::after{left:15px}
.adm-sw{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:11px 0;border-bottom:1px solid rgba(255,255,255,.06);cursor:pointer;font-size:14px}.adm-sw:last-child{border-bottom:0}.adm-sw small{display:block;color:var(--mute);font-size:12px;margin-top:2px;font-weight:400;line-height:1.4}
.adm-sws{display:flex;flex-wrap:wrap;gap:8px 26px;align-items:center;margin:8px 0}.adm-chip{display:inline-flex;align-items:center;gap:9px;font-size:13.5px;cursor:pointer}.adm-chip input.pf-sw{margin-right:0}
.acc-grid{border-collapse:separate!important;border-spacing:9px 0}
.acc-grid .ac-c{border-left:2px solid var(--cc);border-right:2px solid var(--cc);background:rgba(255,255,255,.015)}
.acc-grid th.ac-c{border-top:2px solid var(--cc);border-radius:11px 11px 0 0;background:var(--cc);color:#0b0d12!important;font-size:13.5px!important;font-weight:800;letter-spacing:.01em;text-transform:none;padding:11px 8px;line-height:1.25}.acc-grid th.ac-free{color:#fff!important}
.acc-grid thead th:first-child{font-size:15px!important;font-weight:800;color:var(--text)!important;text-transform:none;letter-spacing:0;vertical-align:bottom;padding-bottom:12px}
.acc-grid .ac-sp{width:22px;min-width:22px;padding:0!important;border:0!important;background:linear-gradient(to right,transparent calc(50% - 1px),rgba(255,255,255,.22) calc(50% - 1px),rgba(255,255,255,.22) calc(50% + 1px),transparent calc(50% + 1px))!important}
.acc-grid tbody tr.gl td.ac-c{border-bottom:2px solid var(--cc);border-radius:0 0 11px 11px}.acc-grid tbody tr.gf td.ac-c{border-top:2px solid var(--cc);border-radius:11px 11px 0 0}.acc-grid tbody tr.gf.gl td.ac-c{border-radius:11px}
.accf-bar{display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin:2px 0 12px}
.accf{--cc:#6b7080;cursor:pointer;border:2px solid var(--cc);background:transparent;color:var(--text);border-radius:999px;padding:5px 13px;font:inherit;font-size:13px;font-weight:700}.accf b{opacity:.75;font-weight:700;margin-left:3px}
.accf.on{background:var(--cc);color:#0b0d12}.accf.on.ac-free{color:#fff}.accf-n{font-size:12px;color:var(--mute);margin-left:6px}.accf-l{font-size:12px;color:var(--mute);min-width:76px;text-transform:uppercase;letter-spacing:.05em}
.acc-grid tr.accg td{padding:13px 8px 7px!important;border:0!important;background:none!important;font-size:12px;font-weight:800;letter-spacing:.08em;color:var(--gold2);cursor:pointer;user-select:none}.acc-grid tr.accg small{color:var(--mute);font-weight:500;letter-spacing:0;margin-left:6px}.accg-a{display:inline-block;width:14px}
.accf.ac-free,.acc-grid .ac-free{--cc:#b0693a}.accf.ac-premium,.acc-grid .ac-premium{--cc:#aab0ba}.accf.ac-pro,.acc-grid .ac-pro{--cc:#e8b038}.accf.ac-beta,.acc-grid .ac-beta{--cc:#ffffff}.accf.ac-team,.acc-grid .ac-team{--cc:#2ec4b6}.accf.ac-soon,.acc-grid .ac-soon{--cc:#a78bfa}.accf.ac-new,.acc-grid .ac-new{--cc:#3fb47a}

.adm-sub{margin:18px 0 8px;padding-top:14px;border-top:1px solid rgba(255,255,255,.07)}
.ac-prof{border:1px solid var(--line);border-radius:12px;padding:10px 14px;margin:0 0 6px;background:rgba(255,255,255,.02)}
.ac-prof .ac-r{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:6px 0}.ac-prof .ac-r+.ac-r{border-top:1px solid rgba(255,255,255,.05)}
.ac-prof .ac-r>small:first-child{width:92px;flex:none}
.ac-links{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0 8px}.ac-links a{border:1px solid var(--line);border-radius:999px;padding:6px 12px;font-size:12.5px;text-decoration:none;color:var(--gold2)}
.ac-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}.ac-foot .sp{flex:1}
`; document.head.appendChild(c); })();
document.addEventListener('click', async ev => { const u = ev.target && ev.target.closest && ev.target.closest('[data-pfall]'); if(!u || !USER) return; const v = u.dataset.pfall === '1', sec = u.closest('.pf-sec'); if(!sec) return;
  sec.querySelectorAll('input[data-pref]').forEach(i => { i.checked = v; PREFS[i.dataset.pref] = v; }); await prefSave(); });
document.addEventListener('change', async ev => { const t = ev.target; if(!t || !t.dataset || !USER) return; if(t.dataset.bgmode){ try{ localStorage.setItem('ttm_bg_mode', t.value); localStorage.setItem('ttm_bg_off', t.value === 'off' ? '1' : '0'); }catch(x){} return; } if(t.dataset.rvu){ const uid = t.dataset.rvu, k = t.dataset.rvk, cur = (ADMR[uid] || SET.teamRooms || ROOMKEYS).slice(), nxt = t.checked ? (cur.indexOf(k) >= 0 ? cur : cur.concat([k])) : cur.filter(x => x !== k); if(!nxt.length){ t.checked = true; alert('Leave at least one room ticked.'); return; } const r = await api(`/rest/v1/ttm_profiles?id=eq.${uid}`, {method: 'PATCH', body: JSON.stringify({rooms_view: ROOMKEYS.filter(x => nxt.indexOf(x) >= 0)})}); if(r.ok){ ADMR[uid] = ROOMKEYS.filter(x => nxt.indexOf(x) >= 0); } else { t.checked = !t.checked; alert('Could not save. Run supabase/room_view.sql in the Supabase SQL editor first.'); } return; }
  if(t.dataset.rvdef){ const k = t.dataset.rvdef, cur = (SET.teamRooms || ROOMKEYS).slice(), nxt = t.checked ? (cur.indexOf(k) >= 0 ? cur : cur.concat([k])) : cur.filter(x => x !== k); if(!nxt.length){ t.checked = true; alert('Leave at least one room ticked.'); return; } const v = ROOMKEYS.filter(x => nxt.indexOf(x) >= 0), r = await api('/rest/v1/ttm_settings', {method: 'POST', headers: {Prefer: 'resolution=merge-duplicates'}, body: JSON.stringify([{key: 'team_rooms', value: v}])}); if(r.ok) SET.teamRooms = v; else { t.checked = !t.checked; alert('Could not save the default.'); } return; } if(t.dataset.pref){ PREFS[t.dataset.pref] = t.checked; await prefSave(); } else if(t.dataset.prefsel){ PREFS[t.dataset.prefsel] = t.value; await prefSave(); } if(t.dataset.pref === 'online'){ await presBeat(); presLoad(); } });


const cssE = document.createElement('style'); cssE.textContent = '.eng-badge{font-style:normal;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--line,#444);color:var(--mute,#999);border-radius:999px;padding:2px 8px;margin-left:8px;vertical-align:middle;font-weight:700}[data-engine].eng-open .eng-badge{color:var(--gold2,#e8b038);border-color:var(--gold,#e8b038)}[data-engine].eng-locked,[data-tview].eng-locked{opacity:.78}[data-tview].eng-open .eng-badge{color:var(--gold2,#e8b038);border-color:var(--gold,#e8b038)}[data-engine].eng-locked .cta,[data-tview].eng-locked .cta,[data-engine].eng-locked.menu-tile b{filter:grayscale(.6)}'; document.head.appendChild(cssE);
function tviewInit(){ const ok = on() && !!USER && lensOK(); const lg = $('ttmLensGuideLink'), ls2 = $('ttmLensGuideSep'); if(lg) lg.style.display = ok ? '' : 'none'; if(ls2) ls2.style.display = ok ? '' : 'none'; document.querySelectorAll('[data-tview]').forEach(a => { a.classList.toggle('eng-locked', !ok); a.classList.toggle('eng-open', ok); a.setAttribute('href', ok ? a.getAttribute('data-href') : '#'); if(ok) a.setAttribute('target', '_blank'); else a.removeAttribute('target'); const bd = a.querySelector('.eng-badge'); if(bd){ bd.textContent = ok ? '' : 'Members'; bd.style.display = ok ? 'none' : ''; } const c = a.querySelector('.eng-cta'); if(c && c.firstChild) c.firstChild.nodeValue = ok ? 'Open TTM LENS ' : 'Get TTM LENS '; }); }
document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('[data-tview]'); if(!a || !a.classList.contains('eng-locked')) return; ev.preventDefault(); if(TERM !== 'crypto'){ location.href = new URL('crypto/index.html#ttmcharts', BASE).href; return; } if(!USER){ openAuth(); return; } if(BILL){ payOpen('lens'); return; } openAuth(`<h3>TTM LENS</h3><p>TTM LENS is for paid members. Payments open soon.</p><div class="row"><button class="ttm-btn ghost" id="authClose">Close</button></div>`); });
function engineInit(){ tviewInit(); document.querySelectorAll('[data-calc]').forEach(a => { a.style.display = (USER && PROF && PROF.is_admin) ? '' : 'none'; }); const hOk = !!(USER && PROF && (PROF.is_admin || PROF.team || PROF.plan === 'pro' || (Array.isArray(PROF.badges) && PROF.badges.indexOf('team') >= 0))); document.querySelectorAll('[data-holds]').forEach(a => { if(a.tagName === 'A'){ a.style.display = ''; a.classList.toggle('eng-locked', !hOk); if(!a.dataset.href) a.dataset.href = a.getAttribute('href'); a.setAttribute('href', hOk ? a.dataset.href : '#'); const c = a.querySelector('.cta'); if(c && c.firstChild){ if(!a.dataset.cta) a.dataset.cta = c.firstChild.nodeValue; c.firstChild.nodeValue = hOk ? a.dataset.cta : 'Upgrade to unlock '; } } else a.style.display = ''; }); document.querySelectorAll('[data-holds-row]').forEach(a => { a.style.display = ''; }); document.querySelectorAll('[data-sessions]').forEach(a => { a.style.display = (USER && PROF && (PROF.is_admin || PROF.team || (Array.isArray(PROF.badges) && PROF.badges.indexOf('team') >= 0) || can('c:sessions'))) ? '' : 'none'; }); const ok = !!(on() && USER && PROF && (PROF.is_admin || (SET.charging && can('h:engine')))); const apOk = !!(USER && PROF && (PROF.is_admin || (Array.isArray(PROF.badges) && PROF.badges.indexOf('mod') >= 0))); document.querySelectorAll('[data-autopilot]').forEach(a => { a.classList.toggle('eng-locked', !apOk); a.classList.toggle('eng-open', apOk); a.setAttribute('href', apOk ? a.getAttribute('data-href') : '#'); const bd = a.querySelector('.eng-badge'); if(bd) bd.textContent = apOk ? 'Preview' : 'Coming soon'; const c = a.querySelector('.eng-cta'); if(c && c.firstChild) c.firstChild.nodeValue = apOk ? 'Open TTM Autopilot ' : 'Coming soon '; }); document.querySelectorAll('[data-engine]').forEach(a => { a.style.display = (USER && PROF && PROF.is_admin) ? '' : 'none'; a.classList.toggle('eng-locked', !ok); a.classList.toggle('eng-open', ok); a.setAttribute('href', ok ? a.getAttribute('data-href') : '#'); const bd = a.querySelector('.eng-badge'); if(bd) bd.textContent = 'Coming soon'; const c = a.querySelector('.eng-cta'); if(c && c.firstChild) c.firstChild.nodeValue = ok ? 'Open the engine ' : 'Coming soon '; }); }
document.addEventListener('click', ev => { const pt = ev.target.closest && ev.target.closest('[data-ptog]'); if(pt){ const c = pt.closest('.plan-card'); if(c){ c.classList.toggle('open'); pt.setAttribute('aria-expanded', c.classList.contains('open') ? 'true' : 'false'); } return; } });
document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('a[data-holds].eng-locked'); if(!a) return; ev.preventDefault(); const nm = (a.querySelector('h2') ? a.querySelector('h2').firstChild.nodeValue : 'This section').trim(); track('lock', TERM + '|feat:holds'); openAuth(USER ? `<h3>${e(nm)} is locked</h3><p>TTM Holds, Lev Calls and Coin-M Calls are for <b>Pro</b> and Team members. You are on <b>${e(pname(PROF.plan))}</b>. Upgrade to Pro to open them.</p><div class="row">${BILL && (SET.charging || (PROF && PROF.is_admin)) ? '<button class="ttm-btn" data-pay="pro">Upgrade to Pro</button>' : ''}<button class="ttm-btn" id="lockDm">Direct Message TTM</button><button class="ttm-btn ghost" id="authClose">Close</button></div>` : `<h3>${e(nm)} is locked</h3><p>These sections are for <b>Pro</b> and Team members. Sign in or create a free account, then upgrade to Pro to open them.</p>` + signInForm()); });
document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('[data-autopilot]'); if(!a || !a.classList.contains('eng-locked')) return; ev.preventDefault(); openAuth(`<h3>TTM Autopilot</h3><p>This is coming soon. It is not open to members yet.</p><div class="row"><button class="ttm-btn ghost" id="authClose">Close</button></div>`); });
document.addEventListener('click', ev => { const a = ev.target.closest && ev.target.closest('[data-engine]'); if(!a || !a.classList.contains('eng-locked')) return; ev.preventDefault(); openAuth(`<h3>TTM Automated Trading Engine</h3><p>This is coming soon. It is being built and is not open yet.</p><p>The plan is for members who open their exchange account through the TTM referral link to get access. Details will be announced.</p><div class="row">${USER ? '<button class="ttm-btn" id="lockDm">Direct Message TTM</button>' : '<button class="ttm-btn" id="lockSignIn">Sign in / create free account</button>'}<button class="ttm-btn ghost" id="authClose">Close</button></div>`); });
// ---- Hide $ values (eye button in every header; one switch for all pages, remembered on this device)
const HKEY = 'ttm_hide_usd';
const hidOn = () => { try{ return localStorage.getItem(HKEY) === '1'; }catch(e){ return false; } };
window.ttmHid = hidOn;
// One switch for every dollar figure: sets this device's flag and mirrors it into LENS's own hide-money flag, then tells every open page part to redraw.
window.ttmHidSync = () => hidApply(false);
window.ttmHidSet = v => { try{ localStorage.setItem(HKEY, v ? '1' : '0'); localStorage.setItem('ttm_charts_hidemoney', JSON.stringify(!!v)); }catch(e){} hidApply(true); };
window.ttmMask = str => hidOn() ? '•••••' : str;
function hidApply(fire){
  const on = hidOn(); document.documentElement.classList.toggle('hide-usd', on);
  document.querySelectorAll('.eye-btn').forEach(b => { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.title = on ? 'Dollar values hidden. Tap to show.' : 'Hide dollar values'; b.innerHTML = on ? EYE_OFF : EYE_ON; b.classList.toggle('on', on); });
  if(fire) window.dispatchEvent(new Event('ttm-hide'));
}
const EYE_ON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.9 10.9 0 0 1 12 19C5 19 1 12 1 12a18.5 18.5 0 0 1 5.06-5.94M9.9 4.24A9.1 9.1 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>';
function hidInit(){
  if(!document.getElementById('hideUsdCss')){ const st = document.createElement('style'); st.id = 'hideUsdCss';
    st.textContent = '.eye-btn{background:transparent;border:1px solid var(--line,#444);color:var(--mute,#999);width:34px;height:34px;border-radius:999px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0;margin-left:8px;flex:none}.eye-btn.on{color:var(--gold2,#e8b038);border-color:var(--gold,#e8b038)}'
      + '.hide-usd #hmBud,.hide-usd #mg,.hide-usd #am_m,.hide-usd #am_p,.hide-usd #ad_d,.hide-usd #ad_m0,.hide-usd #xm_d,.hide-usd #rrBal,.hide-usd #rrRusd,.hide-usd #rrInv,.hide-usd #rrDaily,.hide-usd #rrMin,.hide-usd #ehAmt,.hide-usd #txBal,.hide-usd #txRiskUsd,.hide-usd [data-money]{filter:blur(7px)}';
    document.head.appendChild(st); }
  const ab = document.getElementById('acctBtn'); if(ab && !document.querySelector('.eye-btn')){ const b = document.createElement('button'); b.type = 'button'; b.className = 'eye-btn'; b.setAttribute('aria-label', 'Hide or show dollar values');
    b.addEventListener('click', () => window.ttmHidSet(!hidOn())); ab.parentNode.insertBefore(b, ab); }
  hidApply(false);
}
window.addEventListener('storage', e => { if(e.key === HKEY){ try{ localStorage.setItem('ttm_charts_hidemoney', JSON.stringify(hidOn())); }catch(x){} hidApply(true); } });
hidInit();
fxLoad().then(() => { if(FX) ui(); });
boot();
// Keep the docked chat pinned on every terminal page (desktop). The main terminal docks it itself; other pages show the same chat in a side frame.
const rmW = () => { const v = parseFloat(document.documentElement.style.getPropertyValue('--rmw')); return v && window.__rmLim ? window.__rmLim(v) : Math.round(Math.min(460, window.innerWidth * 0.32)); };
function rmFrame(on){
  if(TERM === 'crypto' || window.top !== window || RMEMB) return;
  let wr = $('rmFrame');
  if(on && window.innerWidth < RMDW) on = false;
  if(!on){ if(wr){ wr.remove(); document.body.style.paddingRight = ''; } document.body.classList.remove('rm-frame'); return; }
  if(!USER){ return; }
  const w = rmW(); document.documentElement.style.setProperty('--rmw', w + 'px');
  if(wr){ try{ wr.firstChild.style.width = Math.max(760, w) + 'px'; }catch(x){} wr.style.width = w + 'px'; document.body.style.paddingRight = w + 'px'; try{ wr.firstChild.contentWindow.postMessage({ttm: 'rm-w', w}, location.origin); }catch(x){} return; }
  wr = document.createElement('div'); wr.id = 'rmFrame'; wr.style.cssText = 'position:fixed;top:0;right:0;bottom:0;width:' + w + 'px;overflow:hidden;z-index:70;background:#0b0b0c;border-left:1px solid #2a2a2e';
  const f = document.createElement('iframe'); f.title = 'TTM community chat'; f.src = BASE + 'crypto/index.html?embed=chat&w=' + w;
  f.style.cssText = 'position:absolute;top:0;left:0;width:' + Math.max(760, w) + 'px;height:100%;border:0;opacity:0;transition:opacity .18s';   // wide inside so the chat uses the full desktop layout, clipped to the side width
  const show = () => { f.style.opacity = '1'; }; f.addEventListener('load', () => setTimeout(show, 2600)); window.__rmShow = show;
  wr.appendChild(f); document.body.appendChild(wr); document.body.style.paddingRight = w + 'px'; document.body.classList.add('rm-frame');
  if(!$('rmFrameCss')){ const st = document.createElement('style'); st.id = 'rmFrameCss'; st.textContent = 'body.rm-frame #ttmChatBtn{right:calc(var(--rmw,460px) + 16px)!important}body.rm-frame .bh-tab{right:var(--rmw,460px)!important}body.rm-frame #ttmCommBtn.fab{right:calc(var(--rmw,460px) + 16px)!important}body.rm-frame #ttmChat{right:calc(var(--rmw,460px) + 16px)!important}'; document.head.appendChild(st); }
}
const rmWant = () => { try{ return localStorage.getItem('ttm_rm_dock') === '1'; }catch(x){ return false; } };
window.addEventListener('message', ev => {
  if(ev.origin !== location.origin || !ev.data || typeof ev.data !== 'object') return;
  if(ev.data.ttm === 'rm-ready'){ if(window.__rmShow) window.__rmShow(); }
  else if(ev.data.ttm === 'rm-close'){ try{ localStorage.setItem('ttm_rm_dock', '0'); }catch(x){} rmFrame(false); }
  else if(ev.data.ttm === 'rm-full'){ try{ localStorage.setItem('ttm_rm_dock', '0'); }catch(x){} location.href = BASE + 'crypto/index.html#community'; }
});
document.addEventListener('click', ev => { const t = ev.target && ev.target.closest ? ev.target.closest('#ttmCommBtn') : null;
  if(!t || TERM === 'crypto' || RMEMB || window.innerWidth < RMDW || ev.metaKey || ev.ctrlKey || ev.shiftKey) return;
  ev.preventDefault(); ev.stopImmediatePropagation(); const on = !$('rmFrame'); try{ localStorage.setItem('ttm_rm_dock', on ? '1' : '0'); }catch(x){} rmFrame(on); }, true);
window.__rmFrameUpd = () => rmFrame(true);
window.addEventListener('resize', () => { if(rmWant()) rmFrame(window.innerWidth >= RMDW); else rmFrame(false); });
setTimeout(() => { if(rmWant()) rmFrame(true); }, 1800);
setTimeout(() => { if(rmWant()) rmFrame(true); }, 5000);
if(RMEMB){ try{ const w0 = +new URLSearchParams(location.search).get('w'); if(w0 > 200) document.documentElement.style.setProperty('--rmw', w0 + 'px'); }catch(x){}
  let n0 = 0; const t0 = setInterval(() => { n0++; try{ if($('rmApp') && document.body){ clearInterval(t0); document.body.classList.add('rm-emb'); rmDock(true); setTimeout(() => { try{ parent.postMessage({ttm: 'rm-ready'}, location.origin); }catch(x){} }, 700); } }catch(x){} if(n0 > 150) clearInterval(t0); }, 80);
  setTimeout(() => { try{ if($('rmApp') && !document.body.classList.contains('rm-dock')) rmDock(true); }catch(x){} }, 3500);
  window.addEventListener('message', ev => { if(ev.origin === location.origin && ev.data && ev.data.ttm === 'rm-w') document.documentElement.style.setProperty('--rmw', ev.data.w + 'px'); }); }
document.addEventListener('click', ev => { if(!RMEMB) return; const t = ev.target && ev.target.closest ? ev.target.closest('#rmDockX,#rmFullBtn') : null; if(!t) return; ev.preventDefault(); ev.stopImmediatePropagation(); parent.postMessage({ttm: t.id === 'rmDockX' ? 'rm-close' : 'rm-full'}, location.origin); }, true);
})();
/* "We've moved" banner on the old GitHub address only */
(function(){ try{ const SHOW_MOVED = false; if(!SHOW_MOVED || !/github\.io$/.test(location.hostname)) return; const add = () => { if(document.getElementById('ttmMoved')) return; try{ if(sessionStorage.getItem('ttm_moved_x')) return; }catch(e){} const b = document.createElement('div'); b.id = 'ttmMoved'; b.style.cssText = 'position:sticky;top:0;z-index:99999;background:#e8b038;color:#111;padding:10px 14px;text-align:center;font:700 14px/1.4 system-ui,sans-serif'; b.innerHTML = 'TTM has moved to <a href="https://ttm.markets/" style="color:#111;text-decoration:underline">ttm.markets</a>. Sign in there with the same email and password. Forgot it? Use "Forgot password" on the new site. This old address keeps working for about a week so you have time to switch. <a href="https://ttm.markets/" style="background:#111;color:#e8b038;padding:4px 10px;border-radius:99px;text-decoration:none;margin-left:6px;white-space:nowrap">Go to ttm.markets →</a> <button type="button" aria-label="Close" style="background:none;border:0;font-size:20px;line-height:1;cursor:pointer;margin-left:8px;color:#111">×</button>'; b.querySelector('button').onclick = () => { b.remove(); try{ sessionStorage.setItem('ttm_moved_x', '1'); }catch(e){} }; document.body.insertBefore(b, document.body.firstChild); }; if(document.body) add(); else document.addEventListener('DOMContentLoaded', add); }catch(e){} })();

/* Temporary notice on ttm.markets: point people back to the GitHub address while antivirus false positives clear */
(function(){ try{ const SHOW_BACK = false; if(!SHOW_BACK || !/(^|\.)ttm\.markets$|workers\.dev$/.test(location.hostname)) return; const add = () => { if(document.getElementById('ttmBack')) return; try{ if(sessionStorage.getItem('ttm_back_x')) return; }catch(e){} const u = 'https://ttm-tradethemove.github.io/ttm-markets-terminal/'; const b = document.createElement('div'); b.id = 'ttmBack'; b.style.cssText = 'position:sticky;top:0;z-index:99999;background:#e8b038;color:#111;padding:10px 14px;text-align:center;font:700 14px/1.4 system-ui,sans-serif'; b.innerHTML = 'We have moved back to our original address for now, while some antivirus programs (Avast/AVG) wrongly block this new one. Please use <a href="' + u + '" style="color:#111;text-decoration:underline">the original TTM site</a>. Same email and password. <a href="' + u + '" style="background:#111;color:#e8b038;padding:4px 10px;border-radius:99px;text-decoration:none;margin-left:6px;white-space:nowrap">Go to the original site →</a> <button type="button" aria-label="Close" style="background:none;border:0;font-size:20px;line-height:1;cursor:pointer;margin-left:8px;color:#111">×</button>'; b.querySelector('button').onclick = () => { b.remove(); try{ sessionStorage.setItem('ttm_back_x', '1'); }catch(e){} }; document.body.insertBefore(b, document.body.firstChild); }; if(document.body) add(); else document.addEventListener('DOMContentLoaded', add); }catch(e){} })();

window.addEventListener('hashchange', () => { if(location.hash !== '#admin') window.__admNewFrom = null; });

/* Admin plan grid: filter chips above the table show only the sections a column has switched on. Chips, counts and the filter follow every switch live; Save writes them. */
function accfApply(){ const bar = document.getElementById('accfBar'), gb = document.getElementById('accgBar'), tbl = bar && bar.parentNode.querySelector('table.acc-grid'); if(!tbl) return; const cur = bar.querySelector('.accf.on'), k = cur ? cur.dataset.accf : 'all', gc = gb && gb.querySelector('.accf.on'), gk = gc ? gc.dataset.accg : 'all', PL = ['free', 'premium', 'pro', 'beta', 'team']; let n = 0, tot = 0; const cnt = {}, vis = {}, rows = [...tbl.querySelectorAll('tbody tr[data-g]')];
  rows.forEach(tr => { const on = c => { const i = tr.querySelector('input[data-ap="' + c + '"]'); return !!(i && i.checked); }; const inG = gk === 'all' || tr.dataset.g === gk; if(inG){ tot++; ['free', 'premium', 'pro', 'beta', 'team', 'soon', 'new'].forEach(c => { if(on(c)) cnt[c] = (cnt[c] || 0) + 1; }); if(!PL.some(on)) cnt.off = (cnt.off || 0) + 1; }
    const show = inG && (k === 'all' ? true : k === 'off' ? !PL.some(on) : on(k)); if(show){ n++; vis[tr.dataset.g] = 1; } const shut = tbl.querySelector('tr.accg[data-gh="' + tr.dataset.g + '"]').classList.contains('shut'); tr.style.display = show && !shut ? '' : 'none'; });
  { let last = null, prevG = null; rows.forEach(tr => { tr.classList.remove('gf', 'gl'); if(tr.style.display === 'none') return; if(tr.dataset.g !== prevG){ tr.classList.add('gf'); if(last) last.classList.add('gl'); prevG = tr.dataset.g; } last = tr; }); if(last) last.classList.add('gl'); }
  tbl.querySelectorAll('tr.accg').forEach(h => { h.style.display = vis[h.dataset.gh] ? '' : 'none'; const a = h.querySelector('.accg-a'); if(a) a.textContent = h.classList.contains('shut') ? '▸' : '▾'; });
  bar.querySelectorAll('.accf').forEach(x => { const b = x.querySelector('b'); if(b) b.textContent = x.dataset.accf === 'all' ? tot : (cnt[x.dataset.accf] || 0); });
  const m = document.getElementById('accfN'); if(m) m.textContent = k === 'all' && gk === 'all' ? '' : n + ' of ' + rows.length + ' sections'; }
document.addEventListener('click', ev => { const g = ev.target.closest && ev.target.closest('[data-accg]'); if(g){ const gb = g.closest('#accgBar'); gb.querySelectorAll('.accf').forEach(x => x.classList.toggle('on', x === g)); accfApply(); return; }
  const h = ev.target.closest && ev.target.closest('tr.accg'); if(h){ h.classList.toggle('shut'); accfApply(); } });
document.addEventListener('click', ev => { const b = ev.target.closest && ev.target.closest('[data-accf]'); if(!b) return; const bar = b.closest('#accfBar'); if(!bar) return; bar.querySelectorAll('.accf').forEach(x => x.classList.toggle('on', x === b)); accfApply(); });
document.addEventListener('change', ev => { const t = ev.target; if(!(t && t.matches && t.matches('#admBody input[data-ak]'))) return; setTimeout(() => { accfApply(); const n = document.getElementById('admNote'); if(n && !n.dataset.dirty){ n.dataset.dirty = '1'; } const sv = document.getElementById('admSaveSet'); if(sv){ sv.textContent = 'Save changes'; sv.style.boxShadow = '0 0 0 2px var(--gold,#e8b038)'; } }, 0); });
