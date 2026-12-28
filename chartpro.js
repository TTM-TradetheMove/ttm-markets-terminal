/* TTM chart popup (BETA): candles, limit-order lines, drawing tools, TTM logo, download / post to chat. Usage: ttmChartOpen({sym:'SOL', orders:[150, 140], title:'Limit orders'}) */
(function(){
const NS = 'http://www.w3.org/2000/svg', BASE = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : './';
const TFS = [['15m', '15m', '15min'], ['1h', '1H', '1H'], ['4h', '4H', '4H'], ['1d', '1D', '1D'], ['1w', '1W', '1W']];
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c]);
const fx = v => v >= 1000 ? v.toLocaleString(undefined, {maximumFractionDigits: 1}) : v >= 1 ? v.toFixed(3) : v.toPrecision(4);
const css = `#tcp,#tcp *{text-shadow:none!important}#tcp{position:fixed;inset:0;z-index:100002;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:10px}
#tcp .bx{background:var(--panel,#16161a);border:1px solid var(--line,#2a2a2e);border-radius:14px;width:min(980px,100%);max-height:96vh;overflow:auto;padding:12px 14px;color:var(--text,#e8e8ea)}
#tcp .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}#tcp .hd b{font-size:16px}
#tcp .bt{display:inline-block;font-size:9px;font-weight:800;letter-spacing:.06em;background:var(--gold,#e8b038);color:#111;border-radius:4px;padding:2px 6px}
#tcp button{background:rgba(255,255,255,.06);border:1px solid var(--line,#2a2a2e);color:inherit;border-radius:8px;padding:5px 10px;font-size:12px;cursor:pointer}
#tcp button.on{background:var(--gold,#e8b038);color:#111;border-color:transparent;font-weight:700}
#tcp .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}#tcp .sp{flex:1}
#tcp svg{user-select:none;-webkit-user-select:none;width:100%;height:auto;display:block;background:#0f0f12;border-radius:10px;touch-action:none}
#tcp .nt{font-size:12px;color:var(--mute,#8b8f9a);margin:6px 0 0}#tcp label{font-size:13px;display:inline-flex;gap:4px;align-items:center}`;
function pickTf(px, orders){ if(!orders.length || !px) return '1h'; const d = Math.max.apply(null, orders.map(o => Math.abs(o - px) / px * 100)); return d < 1.5 ? '15m' : d < 4 ? '1h' : d < 10 ? '4h' : d < 30 ? '1d' : '1w'; }
async function gj(u){ const r = await fetch(u); if(!r.ok) throw 0; return r.json(); }
async function candles(sym, tf, ref){
  const map = l => l.map(x => ({t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4]})).sort((a, b) => a.t - b.t);
  const good = d => d.length > 10 && (!(ref > 0) || (d[d.length - 1].c > ref / 50 && d[d.length - 1].c < ref * 50));   // a price wildly off is a different coin with the same ticker
  const bg = {'15m': '15min', '1h': '1H', '4h': '4H', '1d': '1D', '1w': '1W'}[tf];
  try{ const j = await gj(`https://api.bitget.com/api/v2/spot/market/candles?symbol=${sym}USDT&granularity=${bg}&limit=200`); const d = (j.data || []).map(x => ({t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4]})).sort((a, b) => a.t - b.t); if(good(d)) return d; }catch(e){}
  try{ const d = (await gj(`https://api.binance.com/api/v3/klines?symbol=${sym}USDT&interval=${tf}&limit=200`)).map(x => ({t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4]})); if(good(d)) return d; }catch(e){}
  const by = {'15m': '15', '1h': '60', '4h': '240', '1d': 'D', '1w': 'W'}[tf], ok = {'15m': '15m', '1h': '1H', '4h': '4H', '1d': '1Dutc', '1w': '1Wutc'}[tf];
  for(const f of [async () => (await gj(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${sym}USDT&interval=${by}&limit=200`)).result.list, async () => (await gj(`https://www.okx.com/api/v5/market/candles?instId=${sym}-USDT&bar=${ok}&limit=200`)).data, async () => (await gj(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${sym}USDT&interval=${by}&limit=200`)).result.list]){ try{ const d = map((await f()) || []); if(good(d)) return d; }catch(e){} }
  return [];
}
let ST = null;
function close(){ const e = document.getElementById('tcp'); if(e) e.remove(); document.removeEventListener('keydown', onKey); ST = null; }
function onKey(e){ if(e.key === 'Escape') close(); }
const SK = s => 'ttm_chartpro_draw_' + s;
function save(){ try{ localStorage.setItem(SK(ST.sym), JSON.stringify(ST.draw)); }catch(e){} }
async function open(o){
  close(); const sym = String(o.sym || 'BTC').toUpperCase().replace(/USDT$/, ''), orders = (o.orders || []).filter(x => x > 0);
  let draw = []; try{ draw = JSON.parse(localStorage.getItem(SK(sym)) || '[]'); }catch(e){}
  // lines on the chart: limit orders (gold) plus any named levels the caller passes, e.g. {k: 'Stop', p: 1.2, c: '#e0554d'}
  const lv = orders.map(p => ({k: 'Limit', p, c: '#e8b038'})).concat((o.levels || []).filter(x => x && +x.p > 0).map(x => ({k: String(x.k || 'Level').slice(0, 12), p: +x.p, c: /^#[0-9a-f]{6}$/i.test(x.c) ? x.c : '#e8b038'})));
  ST = {sym, orders, lv, tf: o.tf || null, tool: null, pts: [], draw, data: [], title: o.title || 'Chart', beta: o.beta !== false, ref: +o.ref || 0, hover: typeof o.hover === 'function' ? o.hover : null, seq: 0, ch: null, lg: (() => { try{ return localStorage.getItem('ttm_chartpro_log') === '1'; }catch(e){ return false; } })(), mv: null, v0: 0, vn: 80, pv: null};
  if(!document.getElementById('tcpCss')){ const s = document.createElement('style'); s.id = 'tcpCss'; s.textContent = css; document.head.appendChild(s); }
  G.W = window.innerWidth < 640 ? 420 : 900; G.H = window.innerWidth < 640 ? 480 : 460;   // a narrower drawing on phones keeps the text readable
  const m = document.createElement('div'); m.id = 'tcp'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', sym + ' chart');
  m.innerHTML = `<div class="bx"><div class="hd"><img src="${BASE}img/logo0.png" alt="TTM" style="height:26px"><b>${esc(sym)}/USDT</b>${ST.beta ? '<span class="bt">BETA</span>' : ''}<span class="sp"></span>${TFS.map(t => `<button data-tf="${t[0]}">${t[1]}</button>`).join('')}<button id="tcpX" title="Close">✕</button></div>
  <div class="row" id="tcpTools">${[['tl', 'Trend line'], ['hl', 'Horizontal line'], ['fib', 'Fib retracement'], ['rc', 'Box'], ['pa', 'Path']].map(t => `<button data-tool="${t[0]}">${t[1]}</button>`).join('')}<button id="tcpDone" style="display:none">Finish path</button><button id="tcpFit" title="Auto fit: show every candle and keep the price scale fitted" aria-pressed="true"><b>A</b> Auto fit</button><button id="tcpLog" title="Log scale: equal spacing for equal % moves"><b>L</b> Log</button><button id="tcpZi" title="Zoom in">＋</button><button id="tcpZo" title="Zoom out">－</button><button id="tcpUndo">Undo</button><button id="tcpClr">Clear drawings</button><span class="sp"></span><button id="tcpDl">Download image</button><button id="tcpPost">Post in chat…</button></div>
  <svg id="tcpSvg" viewBox="0 0 ${G.W} ${G.H}"></svg><p class="nt" id="tcpNt">Loading candles…</p></div>`;
  document.body.appendChild(m); document.addEventListener('keydown', onKey);
  m.addEventListener('click', e => { if(e.target === m) close(); });
  m.querySelector('#tcpX').onclick = close;
  m.querySelectorAll('[data-tf]').forEach(b => b.onclick = () => setTf(b.dataset.tf));
  m.querySelectorAll('[data-tool]').forEach(b => b.onclick = () => { ST.tool = ST.tool === b.dataset.tool ? null : b.dataset.tool; ST.pts = []; tools(); note(); });
  m.querySelector('#tcpUndo').onclick = () => { ST.draw.pop(); save(); paint(); };
  m.querySelector('#tcpClr').onclick = () => { if(ST.draw.length && confirm('Remove all drawings on this chart?')){ ST.draw = []; save(); paint(); } };
  m.querySelector('#tcpDl').onclick = async () => { const b = await png(); if(!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'TTM-' + ST.sym + '-' + ST.tf + '.png'; a.click(); };
  m.querySelector('#tcpPost').onclick = postChat; if(!window.ttmPostImage) m.querySelector('#tcpPost').style.display = 'none';
  const sv = m.querySelector('#tcpSvg');
  m.querySelector('#tcpDone').onclick = finishPath;
  m.querySelector('#tcpFit').onclick = () => { if(!ST.data.length) return; if(ST.auto && ST.whole){ ST.auto = false; ST.pv = {lo: ST.sc.lo, hi: ST.sc.hi}; } else fitAll(); autoBtn(); paint(); };
  m.querySelector('#tcpLog').onclick = () => { ST.lg = !ST.lg; try{ localStorage.setItem('ttm_chartpro_log', ST.lg ? '1' : ''); }catch(e){} ST.pv = null; ST.auto = true; autoBtn(); paint(); }; autoBtn();
  m.querySelector('#tcpZi').onclick = () => { zoom(.75); paint(); }; m.querySelector('#tcpZo').onclick = () => { zoom(1.33); paint(); };
  let drag = null;
  let lastDown = {t: 0, x: 0, y: 0};
  sv.addEventListener('pointerdown', e => { if(!ST.data.length) return; e.preventDefault(); const dbl = Date.now() - lastDown.t < 400 && Math.abs(e.clientX - lastDown.x) < 12 && Math.abs(e.clientY - lastDown.y) < 12; lastDown = {t: dbl ? 0 : Date.now(), x: e.clientX, y: e.clientY};
    if(dbl){ if(ST.tool === 'pa'){ ST.pts.pop(); finishPath(); } else if(!ST.tool){ fit(); paint(); } return; }
    const r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * G.W;
    if(ST.tool){ const p = pt(e); if(ST.tool === 'pa'){ ST.pts.push(p); paint(); note(); return; } ST.pts.push(p); if(ST.tool === 'hl' || ST.pts.length === 2){ ST.draw.push({k: ST.tool, a: ST.pts[0], b: ST.pts[1] || ST.pts[0]}); ST.pts = []; ST.mv = null; save(); } paint(); note(); return; }
    drag = {x: e.clientX, y: e.clientY, axis: x > G.W - G.R, v0: ST.v0, lo: ST.sc.lo, hi: ST.sc.hi}; sv.setPointerCapture(e.pointerId); sv.style.cursor = 'grabbing'; });
  sv.addEventListener('pointermove', e => { if(drag){ const r = sv.getBoundingClientRect(), dx = (e.clientX - drag.x) / r.width * G.W, dy = (e.clientY - drag.y) / r.height * G.H, ph = G.H - G.T - G.B;
      if(drag.axis){ const a = TP(drag.lo), b = TP(drag.hi), c = (a + b) / 2, h = (b - a) / 2 * Math.exp(dy / 160); ST.pv = {lo: IP(c - h), hi: IP(c + h)}; if(ST.auto){ ST.auto = false; autoBtn(); } }
      else { ST.v0 = drag.v0 - dx / ST.sc.w; if(Math.abs(dx) > 4) ST.whole = false; if(!ST.auto){ const a = TP(drag.lo), b = TP(drag.hi), sh = dy / ph * (b - a); ST.pv = {lo: IP(a + sh), hi: IP(b + sh)}; } clampV(); }
      paint(); return; }
    if(ST.tool && ST.pts.length >= 1){ ST.mv = pt(e); paint(); }
    if(e.pointerType !== 'touch') cross(e); });
  sv.addEventListener('pointerleave', e => { if(e.pointerType !== 'touch') cross(null); });
  const end = e => { const tap = drag && e && e.type === 'pointerup' && Math.abs(e.clientX - drag.x) < 6 && Math.abs(e.clientY - drag.y) < 6; drag = null; sv.style.cursor = ''; if(tap || (e && e.pointerType !== 'touch')) cross(e); }; sv.addEventListener('pointerup', end); sv.addEventListener('pointercancel', end);
  sv.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY > 0 ? 1.15 : .87); paint(); }, {passive: false});
  document.addEventListener('keydown', k => { if(ST && ST.tool === 'pa' && k.key === 'Enter') finishPath(); });
  tools(); note();
  await setTf(ST.tf || '1h', !ST.tf);
}
function finishPath(){ if(ST.pts.length > 1){ ST.draw.push({k: 'pa', pts: ST.pts.slice()}); save(); } ST.pts = []; ST.mv = null; paint(); note(); }
function clampV(){ const n = ST.data.length; ST.v0 = Math.max(-ST.vn * .6, Math.min(n - ST.vn * .4, ST.v0)); }
function zoom(f){ const n = ST.data.length, c = ST.v0 + ST.vn / 2; ST.vn = Math.max(12, Math.min(Math.max(n + 3, 40), ST.vn * f)); ST.v0 = c - ST.vn / 2; ST.whole = false; clampV(); }
// opening view: last ~80 candles with a little room on the right; prices fitted to the candles on screen, plus the limit orders when they are close enough not to flatten the candles
// ST.auto: the price scale follows the candles on screen (the A button). ST.whole: every candle is on screen.
function fit(){ const n = ST.data.length; if(n <= 100) return fitAll(); ST.vn = 80; ST.v0 = n - ST.vn + 3; ST.pv = null; ST.auto = true; ST.whole = false; autoBtn(); }
function fitAll(){ const n = ST.data.length; ST.vn = n + 3; ST.v0 = -.5; ST.pv = null; ST.auto = true; ST.whole = true; autoBtn(); }
function autoBtn(){ const b = document.getElementById('tcpFit'); if(b){ b.classList.toggle('on', !!ST.auto); b.setAttribute('aria-pressed', !!ST.auto); } const l = document.getElementById('tcpLog'); if(l){ l.classList.toggle('on', !!ST.lg); l.setAttribute('aria-pressed', !!ST.lg); } }
// price <-> scale position, so everything below works the same on a normal or a log scale
const TP = p => ST.lg ? Math.log(Math.max(p, 1e-15)) : p, IP = v => ST.lg ? Math.exp(v) : v, pAt = y => IP(TP(ST.sc.lo) + (1 - (y - G.T) / (G.H - G.T - G.B)) * (TP(ST.sc.hi) - TP(ST.sc.lo)));
function tools(){ document.querySelectorAll('#tcpTools [data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === ST.tool)); const d = document.getElementById('tcpDone'); if(d) d.style.display = ST.tool === 'pa' ? '' : 'none'; }
function note(){ const n = document.getElementById('tcpNt'); if(!n || !ST) return; if(ST.tool){ n.textContent = ST.tool === 'hl' ? 'Tap the chart once to place a horizontal line.' : ST.tool === 'pa' ? 'Path: tap each point along the path. Double-tap (or press Enter) to finish. Points so far: ' + ST.pts.length + '.' : 'Tap two points on the chart (' + (ST.pts.length ? 'second' : 'first') + ' point).'; return; } n.textContent = ST.data.length ? ST.sym + ' · ' + ST.tf.toUpperCase() + ' · ' + (ST.orders.length ? 'dashed gold lines are your limit orders. ' : '') + (matchMedia('(hover: none)').matches ? 'Tap the chart' : 'Move the cursor over the chart') + ' to read the price. Drag to move, drag the price scale on the right to stretch it, scroll or ＋/－ to zoom. A fits the whole chart and keeps the price scale fitted; turn it off to move up and down freely. L is a log scale. Double-tap to reset. Education only, not financial advice.' : n.textContent; }
async function setTf(tf, auto){
  const n = document.getElementById('tcpNt'); if(n) n.textContent = 'Loading candles…';
  const me = ST, q = ++ST.seq, stale = () => ST !== me || ST.seq !== q; ST.ch = null;
  let d = await candles(ST.sym, tf, ST.ref); if(stale()) return;
  if(auto){ const t = pickTf(d.length ? d[d.length - 1].c : 0, ST.lv.map(l => l.p)); if(t !== tf){ tf = t; d = await candles(ST.sym, tf, ST.ref); if(stale()) return; } }
  ST.tf = tf; ST.data = d; document.querySelectorAll('#tcp [data-tf]').forEach(b => b.classList.toggle('on', b.dataset.tf === tf));
  if(!d.length){ if(n) n.textContent = 'Could not load candles for ' + ST.sym + ' (no exchange had them). Try another time frame.'; document.getElementById('tcpSvg').innerHTML = ''; return; }
  fit(); paint(); note();
}
const G = {L: 8, R: 78, T: 44, B: 26, W: 900, H: 460};
function scale(){ const d = ST.data, i0 = Math.max(0, Math.floor(ST.v0)), i1 = Math.min(d.length - 1, Math.ceil(ST.v0 + ST.vn)), vis = d.slice(i0, i1 + 1);
  let lo = Math.min.apply(null, vis.map(x => x.l)), hi = Math.max.apply(null, vis.map(x => x.h)); const rng = (hi - lo) || hi * .02;
  if(!ST.pv){ ST.lv.forEach(l => { const o = l.p; if(ST.whole || (o >= lo - rng * 1.2 && o <= hi + rng * 1.2)){ lo = Math.min(lo, o); hi = Math.max(hi, o); } }); const pad = (TP(hi) - TP(lo)) * .08; lo = Math.max(IP(TP(lo) - pad), 0); hi = IP(TP(hi) + pad); } else { lo = ST.pv.lo; hi = ST.pv.hi; }
  const w = (G.W - G.L - G.R) / ST.vn; ST.sc = {lo, hi, w};
  ST.x = i => G.L + (i - ST.v0 + .5) * w; ST.y = p => G.T + (G.H - G.T - G.B) * (1 - (TP(p) - TP(lo)) / (TP(hi) - TP(lo))); }
function idxOf(t){ const d = ST.data, step = d.length > 1 ? d[1].t - d[0].t : 36e5; if(t <= d[0].t) return (t - d[0].t) / step; if(t >= d[d.length - 1].t) return d.length - 1 + (t - d[d.length - 1].t) / step; let lo = 0, hi = d.length - 1; while(hi - lo > 1){ const m = (lo + hi) >> 1; if(d[m].t <= t) lo = m; else hi = m; } return lo + (t - d[lo].t) / (d[hi].t - d[lo].t); }
function pt(e){ const sv = document.getElementById('tcpSvg'), r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * G.W, y = (e.clientY - r.top) / r.height * G.H, d = ST.data, i = ST.v0 + (x - G.L) / ST.sc.w - .5, step = d.length > 1 ? d[1].t - d[0].t : 36e5, k = Math.max(0, Math.min(d.length - 1, Math.floor(i))), t = d[k].t + (i - k) * step, p = pAt(y); return {t, p}; }
// crosshair: price on the right, date at the bottom, and the candle's open, high, low and close along the top. e = null hides it.
const when = t => { const d = new Date(t), o = {day: 'numeric', month: 'short'}; if(ST.tf === '1d' || ST.tf === '1w'){ o.year = '2-digit'; o.timeZone = 'UTC'; } else { o.hour = '2-digit'; o.minute = '2-digit'; o.hour12 = false; } return d.toLocaleString('en-AU', o); };
function cross(e){ if(!ST || !ST.data.length || !ST.sc) return; if(!e){ ST.ch = null; return drawCross(); }
  const r = document.getElementById('tcpSvg').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * G.W, y = (e.clientY - r.top) / r.height * G.H;
  ST.ch = x < G.L || x > G.W - G.R || y < G.T || y > G.H - G.B ? null : {x, y}; drawCross(); }
function drawCross(){ const g = document.getElementById('tcpCh'); if(!g || !ST) return; const h = ST.ch; if(!h){ g.innerHTML = ''; return; }
  const d = ST.data, i = Math.max(0, Math.min(d.length - 1, Math.round(ST.v0 + (h.x - G.L) / ST.sc.w - .5))), c = d[i], x = Math.max(G.L, Math.min(G.W - G.R, ST.x(i))), p = pAt(h.y), last = d[d.length - 1].c, pc = (p / last - 1) * 100;
  if(!(p > 0)){ g.innerHTML = ''; return; }
  const L = ['$' + fx(p) + '  (' + (pc >= 0 ? '+' : '') + pc.toFixed(1) + '% from now)'].concat(ST.hover ? ST.hover(p, last) : []), w = Math.max.apply(null, L.map(s => s.length)) * 6.7 + 16, bh = L.length * 16 + 8, bx = h.x + 14 + w > G.W - G.R ? Math.max(G.L, h.x - 14 - w) : h.x + 14, by = Math.max(G.T, Math.min(G.H - G.B - bh, h.y - bh - 8)), tx = Math.max(G.L + 48, Math.min(G.W - G.R - 48, x)), up = c.c >= c.o;
  g.innerHTML = `<line x1="${x}" x2="${x}" y1="${G.T}" y2="${G.H - G.B}" stroke="#a5a29a" stroke-dasharray="4 4"/><line x1="${G.L}" x2="${G.W - G.R}" y1="${h.y}" y2="${h.y}" stroke="#a5a29a" stroke-dasharray="4 4"/>
    <rect x="${G.W - G.R}" y="${h.y - 10}" width="${G.R - 2}" height="20" rx="3" fill="#f2f2f4"/><text x="${G.W - G.R + 4}" y="${h.y + 4}" fill="#111" font-size="12" font-weight="800">${fx(p)}</text>
    <rect x="${tx - 48}" y="${G.H - G.B + 3}" width="96" height="18" rx="3" fill="#f2f2f4"/><text x="${tx}" y="${G.H - G.B + 16}" fill="#111" font-size="11" font-weight="700" text-anchor="middle">${esc(when(c.t))}</text>
    <text x="${G.L + 4}" y="${G.T + 8}" fill="${up ? '#3fb47a' : '#ff7b73'}" font-size="11" font-weight="700">O ${fx(c.o)}  H ${fx(c.h)}  L ${fx(c.l)}  C ${fx(c.c)}</text>
    <rect x="${bx}" y="${by}" width="${w}" height="${bh}" rx="6" fill="#17171b" stroke="#e8b038" opacity=".95"/>${L.map((s, k) => `<text x="${bx + 8}" y="${by + 17 + k * 16}" fill="${k ? '#d8d5cd' : '#fff'}" font-size="12" font-weight="${k ? 400 : 800}">${esc(s)}</text>`).join('')}`; }
function paint(){
  const sv = document.getElementById('tcpSvg'); if(!sv || !ST || !ST.data.length) return; scale(); const d = ST.data, X = ST.x, Y = ST.y; let g = '';
  for(let k = 0; k <= 4; k++){ const p = IP(TP(ST.sc.lo) + (TP(ST.sc.hi) - TP(ST.sc.lo)) * k / 4), y = Y(p); g += `<line x1="${G.L}" x2="${G.W - G.R}" y1="${y}" y2="${y}" stroke="#23232a"/><text x="${G.W - G.R + 6}" y="${y + 4}" fill="#8b8f9a" font-size="11">${p < 0 ? '' : p ? fx(p) : '0'}</text>`; }
  g += `<image href="${BASE}img/logo0.png" x="${(G.L + G.W - G.R) / 2 - 120}" y="${(G.T + G.H - G.B) / 2 - 60}" width="240" height="120" opacity=".1" preserveAspectRatio="xMidYMid meet"/>`;
  const bw = Math.max(1, ST.sc.w * .62), vi0 = Math.max(0, Math.floor(ST.v0) - 1), vi1 = Math.min(d.length - 1, Math.ceil(ST.v0 + ST.vn) + 1);
  g += `<defs><clipPath id="tcpClip"><rect x="${G.L}" y="${G.T - 4}" width="${G.W - G.L - G.R}" height="${G.H - G.T - G.B + 8}"/></clipPath></defs><g clip-path="url(#tcpClip)">`;
  d.forEach((c, i) => { if(i < vi0 || i > vi1) return; const up = c.c >= c.o, col = up ? '#3fb47a' : '#e0554d', x = X(i); g += `<line x1="${x}" x2="${x}" y1="${Y(c.h)}" y2="${Y(c.l)}" stroke="${col}"/><rect x="${x - bw / 2}" y="${Math.min(Y(c.o), Y(c.c))}" width="${bw}" height="${Math.max(1, Math.abs(Y(c.o) - Y(c.c)))}" fill="${col}"/>`; });
  g += '</g>';
  const last = d[d.length - 1].c; g += `<line x1="${G.L}" x2="${G.W - G.R}" y1="${Y(last)}" y2="${Y(last)}" stroke="#8ab4ff" stroke-dasharray="2 3"/><rect x="${G.W - G.R}" y="${Y(last) - 9}" width="${G.R - 2}" height="18" rx="3" fill="#8ab4ff"/><text x="${G.W - G.R + 4}" y="${Y(last) + 4}" fill="#111" font-size="11" font-weight="700">${fx(last)}</text>`;
  ST.lv.forEach((l, i) => { const p = l.p, col = l.c, lab = esc(l.k) + ' ' + fx(p), lw = lab.length * 6.6 + 10, y0 = Y(p), off = y0 < G.T || y0 > G.H - G.B, y = Math.max(G.T + 8, Math.min(G.H - G.B - 8, y0)); if(off){ g += `<line x1="${G.L}" x2="${G.W - G.R}" y1="${y}" y2="${y}" stroke="${col}" stroke-dasharray="2 6" opacity=".6"/><rect x="${G.L + 4}" y="${y - 8}" width="${lw + 82}" height="16" rx="3" fill="${col}"/><text x="${G.L + 8}" y="${y + 4}" fill="#111" font-size="11" font-weight="700">${y0 < G.T ? '▲' : '▼'} ${lab} (off screen)</text>`; return; } g += `<line x1="${G.L}" x2="${G.W - G.R}" y1="${y}" y2="${y}" stroke="${col}" stroke-width="1.5" stroke-dasharray="7 4"/><rect x="${G.L + 4}" y="${y - 17}" width="${lw}" height="16" rx="3" fill="${col}"/><text x="${G.L + 8}" y="${y - 5}" fill="#111" font-size="11" font-weight="700">${lab}</text><rect x="${G.W - G.R}" y="${y - 9}" width="${G.R - 2}" height="18" rx="3" fill="${col}"/><text x="${G.W - G.R + 4}" y="${y + 4}" fill="#111" font-size="11" font-weight="700">${fx(p)}</text>`; });
  const shape = (s, live) => { const a = s.a || s.pts[0], b = s.b || a, xa = X(idxOf(a.t)), ya = Y(a.p), xb = X(idxOf(b.t)), yb = Y(b.p), op = live ? .6 : 1; let o = '';
    if(s.k === 'tl'){ o = `<line x1="${xa}" y1="${ya}" x2="${xb}" y2="${yb}" stroke="#4fd1c5" stroke-width="2" opacity="${op}"/>`; }
    else if(s.k === 'hl'){ o = `<line x1="${G.L}" x2="${G.W - G.R}" y1="${ya}" y2="${ya}" stroke="#4fd1c5" stroke-width="1.5" opacity="${op}"/><text x="${G.L + 4}" y="${ya - 4}" fill="#4fd1c5" font-size="11">${fx(a.p)}</text>`; }
    else if(s.k === 'pa'){ const q = s.pts.map(z => X(idxOf(z.t)) + ',' + Y(z.p)).join(' '); o = `<polyline points="${q}" fill="none" stroke="#ff9f68" stroke-width="2.2" stroke-linejoin="round" opacity="${op}"/>` + s.pts.map(z => `<circle cx="${X(idxOf(z.t))}" cy="${Y(z.p)}" r="3" fill="#ff9f68" opacity="${op}"/>`).join(''); }
    else if(s.k === 'rc'){ o = `<rect x="${Math.min(xa, xb)}" y="${Math.min(ya, yb)}" width="${Math.abs(xb - xa)}" height="${Math.abs(yb - ya)}" fill="rgba(79,209,197,.12)" stroke="#4fd1c5" opacity="${op}"/>`; }
    else if(s.k === 'fib'){ const lv = [0, .236, .382, .5, .618, .786, 1], x1 = Math.min(xa, xb), x2 = Math.max(xa, xb) + 40; o = lv.map(f => { const p = a.p + (b.p - a.p) * f, y = Y(p); return `<line x1="${x1}" x2="${Math.max(x2, G.W - G.R)}" y1="${y}" y2="${y}" stroke="#b18cff" opacity="${op * .8}"/><text x="${x1 + 3}" y="${y - 3}" fill="#b18cff" font-size="10">${f} · ${fx(p)}</text>`; }).join('') + `<line x1="${xa}" y1="${ya}" x2="${xb}" y2="${yb}" stroke="#b18cff" stroke-dasharray="3 3" opacity="${op}"/>`; }
    return o; };
  ST.draw.forEach(s => { g += shape(s, false); }); if(ST.tool && ST.pts.length >= 1 && ST.mv) g += ST.tool === 'pa' ? shape({k: 'pa', pts: ST.pts.concat([ST.mv])}, true) : (ST.pts.length === 1 ? shape({k: ST.tool, a: ST.pts[0], b: ST.mv}, true) : '');
  g += `<image href="${BASE}img/logo0.png" x="12" y="6" height="30" width="70" preserveAspectRatio="xMinYMid meet"/><text x="90" y="26" fill="#e8e8ea" font-size="15" font-weight="800">${esc(ST.sym)}/USDT · ${ST.tf.toUpperCase()}</text><text x="${G.W - G.R}" y="26" fill="#e8b038" font-size="10" font-weight="800" text-anchor="end">${ST.beta ? 'TTM BETA' : 'ttm.markets'}</text>`;
  sv.innerHTML = g + '<g id="tcpCh" pointer-events="none"></g>'; drawCross();
}
async function png(){
  const sv = document.getElementById('tcpSvg'); if(!sv) return null;
  let logo = ''; try{ const b = await (await fetch(BASE + 'img/logo0.png')).blob(); logo = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); }catch(e){}
  let x = new XMLSerializer().serializeToString(sv).replace(/<g id="tcpCh"[\s\S]*?<\/g>/, '').replace(/href="[^"]*img\/logo0\.png"/g, 'href="' + logo + '"');
  if(!/xmlns=/.test(x.slice(0, 200))) x = x.replace('<svg', '<svg xmlns="' + NS + '"');
  x = x.replace(/style="[^"]*"/, ''); const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x);
  try{ await img.decode(); }catch(e){ return null; }
  const c = document.createElement('canvas'); c.width = Math.round(G.W * 1.5); c.height = Math.round(G.H * 1.5); const k = c.getContext('2d'); k.fillStyle = '#0f0f12'; k.fillRect(0, 0, c.width, c.height); k.drawImage(img, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(r, 'image/png'));
}
async function postChat(){
  if(!window.ttmPostImage){ alert('Chat is not available on this page.'); return; }
  const b = await png(); if(!b) return alert('Could not make the image. Try the Download button instead.');
  const sym = ST.sym, tf = ST.tf; close(); window.ttmPostImage(b, sym + ' ' + tf.toUpperCase() + ' chart');
}
window.ttmChartOpen = open;
})();
