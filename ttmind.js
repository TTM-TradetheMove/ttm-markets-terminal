/* TTM indicator pack for TTM Charts (BETA). Converted from TTM's TradingView (Pine) indicators.
   Each indicator: {id, name, pane:'overlay'|'sub', calc(rows)->result, under(api), over(api), candleColor, panel(api), subPaint(api)}.
   api = {c, g, X, Y, d, i0, i1, res, S, step, daily(sym), repaint()}.  Session times and weekdays use UTC. */
(function(){
const L = window.TTM_INDICATORS = window.TTM_INDICATORS || [];
const DAY = 864e5, utc = t => { const D = new Date(t); return {dow: D.getUTCDay(), min: D.getUTCHours() * 60 + D.getUTCMinutes()}; };
const emaA = (a, n) => { const k = 2 / (n + 1), o = []; let e = null; a.forEach((v, i) => { if(v == null){ o.push(null); return; } e = e == null ? v : v * k + e * (1 - k); o.push(i >= n - 1 ? e : null); }); return o; };
const smaA = (a, n) => a.map((v, i) => { if(i < n - 1) return null; let s = 0; for(let k = i - n + 1; k <= i; k++){ if(a[k] == null) return null; s += a[k]; } return s / n; });
const rsiA = (a, n) => { const o = a.map(() => null); let g = 0, l = 0; for(let i = 1; i < a.length; i++){ const d = a[i] - a[i - 1]; if(i <= n){ g += Math.max(d, 0); l += Math.max(-d, 0); if(i === n){ g /= n; l /= n; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } return o; };
const atrA = (r, n) => { const o = []; let a = null; r.forEach((x, i) => { const tr = i ? Math.max(x.h - x.l, Math.abs(x.h - r[i - 1].c), Math.abs(x.l - r[i - 1].c)) : x.h - x.l; a = i === 0 ? tr : (a * (n - 1) + tr) / n; o.push(i >= n - 1 ? a : null); }); return o; };
const closes = r => r.map(x => x.c);
function line(a, s, color, w){ const {c, X, Y, i0, i1} = a; c.strokeStyle = color; c.lineWidth = w || 1.5; c.beginPath(); let on = false; for(let i = i0; i <= i1; i++){ const v = s[i]; if(v == null){ on = false; continue; } if(on) c.lineTo(X(i), Y(v)); else { c.moveTo(X(i), Y(v)); on = true; } } c.stroke(); c.lineWidth = 1; }
function tagL(c, x, y, text, bg, fg, up){ c.font = '700 9px system-ui,sans-serif'; const w = c.measureText(text).width + 8, h = 14, yy = up ? y - h - 3 : y + 3; c.fillStyle = bg; c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, yy, w, h, 3) : c.rect(x - w / 2, yy, w, h); c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, yy + h / 2 + .5); c.font = '11px system-ui,sans-serif'; }
function box(a, x1, x2, yT, yB, fill, stroke){ const {c} = a; c.fillStyle = fill; c.fillRect(x1, yT, x2 - x1, yB - yT); if(stroke){ c.strokeStyle = stroke; c.strokeRect(x1 + .5, yT + .5, x2 - x1 - 1, yB - yT - 1); } }
const push = o => { o.ttm = true; L.push(o); };

/* 1. PVSRA candle colours (volume vector candles) */
push({id: 'pvsra', name: 'PVSRA candles (TTM)', pane: 'overlay', calc: r => {
  const hl = r.map(x => x.v * (x.h - x.l)), out = [];
  r.forEach((x, i) => { if(i < 10){ out.push(x.c >= x.o ? '#ffffff' : '#808080'); return; }
    let av = 0, mx = 0; for(let k = i - 10; k < i; k++){ av += r[k].v; mx = Math.max(mx, hl[k]); } av /= 10;
    const va = (x.v >= av * 2 || hl[i] >= mx) ? 200 : x.v >= av * 1.5 ? 150 : 0, bull = x.c > x.o;
    out.push(va === 200 ? (bull ? '#00ff00' : '#ff0000') : va === 150 ? (bull ? '#0000ff' : '#ff00ff') : (bull ? '#ffffff' : '#808080')); });
  return out; }});
L[L.length - 1].candleColor = true;
L[L.length - 1].alerts = [{k: 'b200', name: 'Bullish 200% volume vector candle'}, {k: 's200', name: 'Bearish 200% volume vector candle'}, {k: 'b150', name: 'Bullish 150% vector candle'}, {k: 's150', name: 'Bearish 150% vector candle'}];
L[L.length - 1].alertHits = (r, cols) => { const M = {'#00ff00': 'b200', '#ff0000': 's200', '#0000ff': 'b150', '#ff00ff': 's150'}, o = []; cols.forEach((c, i) => { if(M[c]) o.push({i, k: M[c]}); }); return o; };

/* 2. Session boxes: Asia 01:30-08:00, UK 08:30-14:00, US 14:30-22:00 (UTC), with the % move */
const SESS = [['ASIA', 90, 480, '#ffd600', '#000'], ['UK', 510, 840, '#ff3b30', '#fff'], ['US', 870, 1320, '#2f7bff', '#fff']];
push({id: 'sess', name: 'Session boxes: Asia / UK / US (TTM)', pane: 'overlay', calc: r => {
  const out = []; if(r.length < 2 || r[1].t - r[0].t > 36e5 * 1.01) return out;
  SESS.forEach((s, k) => { let st = null, hi = 0, lo = 1e18; const done = (end) => { if(st != null) out.push({k, a: st, b: end, hi, lo}); st = null; hi = 0; lo = 1e18; };
    r.forEach((x, i) => { const m = utc(x.t).min, inn = m >= s[1] && m < s[2]; if(inn){ if(st == null) st = i; hi = Math.max(hi, x.h); lo = Math.min(lo, x.l); } else done(i - 1); }); done(r.length - 1); });
  return out; },
  under: a => { const {c, g, X, Y, i0, i1} = a, w = g.w; (a.res || []).forEach(b => { if(b.b < i0 || b.a > i1) return; const s = SESS[b.k], col = s[3]; box(a, X(b.a) - w / 2, X(b.b) + w / 2, Y(b.hi), Y(b.lo), col + '33', col); const mv = (b.hi - b.lo) / b.lo * 100; tagL(c, (X(b.a) + X(b.b)) / 2, Y(b.hi), s[0] + ' ' + mv.toFixed(2) + '%', col, s[4], true); }); }});

/* 3. Weekend shading: Saturday orange, Sunday purple */
push({id: 'wknd', name: 'Weekend shading (TTM)', pane: 'overlay', alerts: [{k: 'sat', name: 'Saturday has started'}, {k: 'sun', name: 'Sunday has started'}, {k: 'end', name: 'Weekend has finished'}], alertHits: r => { const o = []; for(let i = Math.max(1, r.length - 6); i < r.length; i++){ const a = utc(r[i - 1].t).dow, b = utc(r[i].t).dow; if(a !== b){ if(b === 6) o.push({i, k: 'sat'}); else if(b === 0) o.push({i, k: 'sun'}); else if(b === 1) o.push({i, k: 'end'}); } } return o; }, calc: () => null, under: a => { const {c, g, X, i0, i1, d} = a, w = g.w; for(let i = i0; i <= i1; i++){ const dw = utc(d[i].t).dow; if(dw !== 6 && dw !== 0) continue; c.fillStyle = dw === 6 ? 'rgba(255,152,0,.14)' : 'rgba(156,39,176,.16)'; c.fillRect(X(i) - w / 2, g.mT, w + .5, g.mB - g.mT); } }});

/* 4. TTM EMA cloud (9/21) + extra MAs (5/13/40) + confirmed (CB/CS) signals (early EL/ES signals removed) */
push({id: 'ttmema', name: 'TTM EMA cloud + signals', pane: 'overlay', calc: r => {
  const cl = closes(r), f = emaA(cl, 9), s = emaA(cl, 21), m1 = emaA(cl, 5), m2 = emaA(cl, 13), m3 = emaA(cl, 40), sig = [];
  r.forEach((x, i) => { if(i < 1 || f[i] == null || f[i - 1] == null || s[i] == null || s[i - 1] == null) return;
    const far = Math.abs(x.c - f[i]) / f[i] > .0005, p = r[i - 1].c;
        if(f[i - 1] <= s[i - 1] && f[i] > s[i]) sig.push({i, k: 'CB'}); if(f[i - 1] >= s[i - 1] && f[i] < s[i]) sig.push({i, k: 'CS'}); });
  return {f, s, m1, m2, m3, sig}; },
  alerts: [{k: 'CB', name: 'Confirmed buy: fast EMA crossed above slow EMA'}, {k: 'CS', name: 'Confirmed sell: fast EMA crossed below slow EMA'}], alertHits: (r, R) => R.sig,
  under: a => { const R = a.res, {c, X, Y, i0, i1} = a; if(!R) return; let seg = []; const flush = (up) => { if(seg.length < 2) { seg = []; return; } c.fillStyle = up ? 'rgba(167,219,129,.30)' : 'rgba(255,82,82,.24)'; c.beginPath(); seg.forEach((p, k) => k ? c.lineTo(X(p.i), Y(p.f)) : c.moveTo(X(p.i), Y(p.f))); for(let k = seg.length - 1; k >= 0; k--) c.lineTo(X(seg[k].i), Y(seg[k].s)); c.closePath(); c.fill(); seg = []; };
    let up = null; for(let i = i0; i <= i1; i++){ if(R.f[i] == null || R.s[i] == null){ flush(up); continue; } const u = R.f[i] > R.s[i]; if(up !== null && u !== up) flush(up); up = u; seg.push({i, f: R.f[i], s: R.s[i]}); } flush(up); },
  over: a => { const R = a.res, {c, X, Y, d} = a; if(!R) return; line(a, R.m1, '#21cdf3', 1.2); line(a, R.m2, '#ff4b3b', 1.2); line(a, R.m3, '#d29314', 1.2); line(a, R.f, '#dd00ff', 1.6); line(a, R.s, '#a0d82e', 1.6);
    R.sig.forEach(s => { if(s.i < a.i0 || s.i > a.i1) return; const x = X(s.i), r = d[s.i], low = s.k === 'EL' || s.k === 'CB'; tagL(c, x, low ? Y(r.l) : Y(r.h), s.k, s.k === 'EL' ? '#2e9e4f' : s.k === 'ES' ? '#d93a35' : s.k === 'CB' ? '#00c853' : '#8b1a1a', '#fff', !low); }); }});

/* 5. CME gap (Friday 21:00 UTC close to Monday open), BTC / ETH / XRP / SOL only. Hidden once filled. */
const cmeCalc = r => {
  const out = {}; if(!r.length) return out; let fri = null;
  for(let i = 0; i < r.length; i++){ const u = utc(r[i].t); if(u.dow === 5 && u.min <= 21 * 60) fri = {i, c: r[i].c}; else if(u.dow === 1 && fri && i > fri.i && (i === 0 || utc(r[i - 1].t).dow !== 1)){ out.g = {a: fri.i, m: i, close: fri.c, top: Math.max(fri.c, r[i].o), bot: Math.min(fri.c, r[i].o)}; fri = null; } }
  if(fri && !out.g) out.fri = fri; else if(fri && out.g && fri.i > out.g.m) { out.fri = fri; out.g = null; }
  if(out.g){ let h = r[out.g.m].h, l = r[out.g.m].l; out.g.fill = null; for(let i = out.g.m; i < r.length; i++){ h = Math.max(h, r[i].h); l = Math.min(l, r[i].l); if(Math.min(out.g.top, h) - Math.max(out.g.bot, l) >= (out.g.top - out.g.bot) * .9999 && out.g.fill == null) out.g.fill = i; } out.g.pct = Math.min(1, (Math.min(out.g.top, h) - Math.max(out.g.bot, l)) / ((out.g.top - out.g.bot) || 1)); }
  return out; };
/* On charts coarser than 1h the gap is worked out from hourly candles, so the Friday close and Monday open are right on every timeframe. */
const CMEH = {};
function cmeRes(a){ const d = a.d; if(d.length < 2 || d[1].t - d[0].t <= 36e5 * 1.01) return a.res; const S = a.S, key = S.ex + '|' + S.sym; let e = CMEH[key]; if(!e || (Date.now() - e.t > 6e5 && !e.busy)){ e = CMEH[key] = e || {t: 0, D: null, busy: false}; e.busy = true; try{ a.hourly(S.sym, 1000).then(D => { e.D = D; e.t = Date.now(); e.busy = false; a.repaint(); }).catch(() => { e.busy = false; e.t = Date.now(); }); }catch(x){ e.busy = false; e.t = Date.now(); } } if(!e.D || e.D.length < 30) return a.res; const H = e.D, o = cmeCalc(H), ix = t => { let k = 0; for(let i = d.length - 1; i >= 0; i--) if(d[i].t <= t){ k = i; break; } return k; }, out = {}; if(o.fri) out.fri = {i: ix(H[o.fri.i].t), c: o.fri.c}; if(o.g) out.g = {a: ix(H[o.g.a].t), m: ix(H[o.g.m].t), close: o.g.close, top: o.g.top, bot: o.g.bot, fill: o.g.fill == null ? null : ix(H[o.g.fill].t), pct: o.g.pct}; return out; }
push({id: 'cme', name: 'Old Style CME (TTM)', pane: 'overlay', calc: (r, S) => cmeCalc(r),
  alerts: [{k: 'fill', name: 'Old Style CME filled'}], alertHits: (r, R) => R && R.g && R.g.fill != null ? [{i: R.g.fill, k: 'fill'}] : [],
  over: a => { const R = cmeRes(a), {c, g, X, Y, S} = a; if(!R || !/^(BTC|ETH|XRP|SOL)$/.test(S.sym)) return; const w = g.w;
    if(R.fri){ const y = Y(R.fri.c); c.strokeStyle = '#ffd600'; c.beginPath(); c.moveTo(X(R.fri.i), y); c.lineTo(g.pw, y); c.stroke(); tagL(c, X(R.fri.i), y, 'CME Friday close', '#ffd600', '#000', true); }
    if(R.g && R.g.fill == null){ const gp = R.g, col = gp.pct >= .5 ? '#ff9800' : '#ff3b30', yT = Y(gp.top), yB = Y(gp.bot); box(a, X(gp.a), g.pw, yT, Math.max(yB, yT + 2), col + '30', col); tagL(c, Math.min(g.pw - 40, (X(gp.a) + g.pw) / 2), yT, 'OLD STYLE CME ' + Math.round(gp.pct * 100) + '% filled', col, '#fff', true); } }});

/* Monday and weekend levels come from daily candles (UTC days), so they are exact on every chart timeframe. */
const DLV = {};
function dayLv(a){ const S = a.S, key = S.ex + '|' + S.sym; let e = DLV[key]; if(!e || (Date.now() - e.t > 6e5 && !e.busy)){ e = DLV[key] = e || {t: 0, D: null, busy: false}; e.busy = true; try{ a.daily(S.sym, 40).then(D => { e.D = D; e.t = Date.now(); e.busy = false; a.repaint(); }).catch(() => { e.busy = false; e.t = Date.now(); }); }catch(x){ e.busy = false; e.t = Date.now(); } } return e.D; }
function dayMon(D){ if(!D || !D.length) return null; for(let i = D.length - 1; i >= 0; i--) if(utc(D[i].t).dow === 1) return {hi: D[i].h, lo: D[i].l, t0: D[i].t}; return null; }
function dayWke(D){ if(!D || !D.length) return null; let e = -1; for(let i = D.length - 1; i >= 0; i--){ const w = utc(D[i].t).dow; if(w === 6 || w === 0){ e = i; break; } } if(e < 0) return null; let st = e; while(st > 0 && [6, 0].includes(utc(D[st - 1].t).dow)) st--; let hi = -1, lo = 1e18; for(let i = st; i <= e; i++){ hi = Math.max(hi, D[i].h); lo = Math.min(lo, D[i].l); } return {hi, lo, t0: D[st].t}; }
const dayX = (a, R, fb) => { if(R.t0 == null) return a.X(fb); const d = a.d; let k = -1; for(let i = d.length - 1; i >= 0; i--) if(d[i].t <= R.t0){ k = i; break; } return a.X(Math.max(0, k)); };
/* 6. Monday high / low (current week) */
push({id: 'mon', name: 'Monday high / low (TTM)', pane: 'overlay', calc: r => {
  let st = -1; for(let i = r.length - 1; i >= 0; i--){ if(utc(r[i].t).dow === 1){ st = i; if(i === 0 || utc(r[i - 1].t).dow !== 1){ break; } } else if(st >= 0) break; }
  if(st < 0) return null; let hi = -1, lo = 1e18, hb = st, lb = st; for(let i = st; i < r.length && utc(r[i].t).dow === 1; i++){ if(r[i].h > hi){ hi = r[i].h; hb = i; } if(r[i].l < lo){ lo = r[i].l; lb = i; } } return {hi, lo, hb, lb}; },
  over: a => { const R = dayMon(dayLv(a)) || a.res, {c, g, X, Y} = a; if(!R) return; c.strokeStyle = '#d4af37'; c.lineWidth = 2; [[R.hi, R.hb, 'MON HIGH', true], [R.lo, R.lb, 'MON LOW', false]].forEach(z => { const y = Y(z[0]); c.beginPath(); c.moveTo(dayX(a, R, z[1]), y); c.lineTo(g.pw, y); c.stroke(); tagL(c, g.pw - 34, y, z[2], '#d4af37', '#000', z[3]); }); c.lineWidth = 1; }});

/* 6b. Weekend high / low (latest Saturday + Sunday, UTC) */
push({id: 'wkh', name: 'Weekend high / low (TTM)', pane: 'overlay', calc: r => {
  let e = -1; for(let i = r.length - 1; i >= 0; i--){ const d = utc(r[i].t).dow; if(d === 6 || d === 0){ e = i; break; } } if(e < 0) return null;
  let st = e; while(st > 0 && [6, 0].includes(utc(r[st - 1].t).dow)) st--; let hi = -1, lo = 1e18, hb = st, lb = st; for(let i = st; i <= e; i++){ if(r[i].h > hi){ hi = r[i].h; hb = i; } if(r[i].l < lo){ lo = r[i].l; lb = i; } } return {hi, lo, hb, lb}; },
  over: a => { const R = dayWke(dayLv(a)) || a.res, {c, g, X, Y} = a; if(!R) return; c.strokeStyle = '#f5f5f5'; c.lineWidth = 2; [[R.hi, R.hb, 'WEEKEND HIGH', true], [R.lo, R.lb, 'WEEKEND LOW', false]].forEach(z => { const y = Y(z[0]); c.beginPath(); c.moveTo(dayX(a, R, z[1]), y); c.lineTo(g.pw, y); c.stroke(); tagL(c, g.pw - 50, y, z[2], '#f5f5f5', '#000', z[3]); }); c.lineWidth = 1; }});

/* 6c. Anchored VWAP + 1/2/3 standard deviation bands. Anchor per coin; every line has its own colour, thickness and pattern. */
const AVK = ['m3', 'm2', 'm1', 'v', 'p1', 'p2', 'p3'], AVN = {v: 'AVWAP', p1: '+1', p2: '+2', p3: '+3', m1: '-1', m2: '-2', m3: '-3'}, AVD = {v: ['#dba118', 2, 's', 1], p1: ['#3fb47a', 1.2, 's', 1], p2: ['#4fd1c5', 1.2, 'd', 1], p3: ['#5aa9ff', 1.2, 't', 1], m1: ['#e0554d', 1.2, 's', 1], m2: ['#ff8a5b', 1.2, 'd', 1], m3: ['#d36bff', 1.2, 't', 1]};
const LSX = () => window.TTM_LS || {ls: (k, d) => d, lsSet(){}}, avCfg = () => { const u = LSX().ls('avwcfg', {}) || {}, o = {}; AVK.forEach(k => { const d = AVD[k], x = u[k] || {}; o[k] = {col: x.col || d[0], w: x.w || d[1], pat: x.pat || d[2], on: x.on == null ? !!d[3] : x.on}; }); return o; };
const avAnch = sym => { const m = LSX().ls('avwanc', {}) || {}; return m[sym]; };
const avSide = sym => { const m = LSX().ls('avwanc', {}) || {}; return m[sym + '|w']; };
const avSet = (sym, t, side) => { const m = LSX().ls('avwanc', {}) || {}; m[sym] = t; if(side) m[sym + '|w'] = side; else delete m[sym + '|w']; LSX().lsSet('avwanc', m); };
const avDefault = r => { const last = r[r.length - 1]; if(!last) return 0; const d = new Date(last.t), mon = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return mon; };
push({id: 'avw', name: 'Anchored VWAP + bands (TTM)', pane: 'overlay', ttm: true, ver: () => JSON.stringify(LSX().ls('avwanc', {})), calc: (r, S) => {
  if(!r.length) return null; const t0 = (S && avAnch(S.sym)) || avDefault(r); let a = r.findIndex(x => x.t >= t0); if(a < 0) return null;
  const n = r.length, o = {a, v: [], s: [], wp: null}; const sd = S && avSide(S.sym); if(sd) o.wp = sd === 'h' ? r[a].h : r[a].l; let pv = 0, pv2 = 0, vv = 0;
  for(let i = a; i < n; i++){ const x = r[i], tp = (i === a && o.wp != null) ? o.wp : (x.h + x.l + x.c) / 3, w = x.v > 0 ? x.v : 1; pv += tp * w; pv2 += tp * tp * w; vv += w; const m = pv / vv; o.v[i] = m; o.s[i] = Math.sqrt(Math.max(0, pv2 / vv - m * m)); }
  return o; },
  over: A => { const R = A.res, c = A.c, g = A.g, X = A.X, Y = A.Y; if(!R) return; const cf = avCfg(), n = R.v.length, DS = {s: [], d: [7, 4], t: [1.5, 3.5]};
    c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip(); c.font = 'bold 10px system-ui,sans-serif'; c.textBaseline = 'middle';
    AVK.forEach(k => { const s = cf[k]; if(!s.on) return; const m = k === 'v' ? 0 : (k[0] === 'p' ? 1 : -1) * +k[1]; c.strokeStyle = s.col; c.lineWidth = s.w; c.setLineDash(DS[s.pat] || []); c.beginPath(); let st = false, lx = 0, ly = 0;
      for(let i = R.a; i < n; i++){ const val = R.v[i] + m * R.s[i], x = X(i), y = Y(val); if(!st){ c.moveTo(x, y); st = true; } else c.lineTo(x, y); lx = x; ly = y; } c.stroke(); c.setLineDash([]);
      if(st){ c.fillStyle = s.col; c.textAlign = 'left'; c.fillText(AVN[k], Math.min(lx + 4, g.pw - 28), ly - 7); } });
    c.fillStyle = 'rgba(219,161,24,.9)'; c.beginPath(); c.arc(X(R.a), Y(R.wp != null ? R.wp : R.v[R.a]), 4, 0, 6.3); c.fill(); c.restore(); },
  settings: p => { const cf = avCfg(), S = window.TTM_S && window.TTM_S(); const sym = S ? S.sym : '';
    const row = k => { const s = cf[k]; return '<div style="display:flex;gap:6px;align-items:center;margin:5px 0"><label style="width:78px;white-space:nowrap"><input type="checkbox" data-k="' + k + '" data-f="on"' + (s.on ? ' checked' : '') + '> <b>' + AVN[k] + '</b></label><input type="color" data-k="' + k + '" data-f="col" value="' + s.col + '" style="width:38px;height:26px;padding:0;border:0;background:none"><select data-k="' + k + '" data-f="w">' + [1, 1.5, 2, 3, 4].map(w => '<option value="' + w + '"' + (+s.w === w ? ' selected' : '') + '>' + w + ' px</option>').join('') + '</select><select data-k="' + k + '" data-f="pat"><option value="s"' + (s.pat === 's' ? ' selected' : '') + '>Solid</option><option value="d"' + (s.pat === 'd' ? ' selected' : '') + '>Dashed</option><option value="t"' + (s.pat === 't' ? ' selected' : '') + '>Dotted</option></select></div>'; };
    p.innerHTML = '<b style="color:#dba118;font-size:13px">Anchored VWAP lines</b><div style="font-size:11px;color:#8b8f9a;margin:4px 0 8px">Colour, thickness and pattern for every line.</div>' + ['p3', 'p2', 'p1', 'v', 'm1', 'm2', 'm3'].map(row).join('') + '<div style="margin-top:10px"><b style="font-size:12px">Anchor point</b> <span style="font-size:11px;color:#8b8f9a">(for ' + sym + ')</span><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" data-an="w">Week open</button><button type="button" data-an="m">Month open</button><button type="button" data-an="y">Year open</button><button type="button" data-an="pick">⚓ Pick a candle</button></div></div><div style="margin-top:10px"><button type="button" data-reset="1">Reset to defaults</button> <button type="button" data-done="1">Done</button></div>';
    const rp = () => { try{ window.TTM_REPAINT(); }catch(e){} };
    p.oninput = p.onchange = e => { const t = e.target, k = t.dataset.k, f = t.dataset.f; if(!k) return; const u = LSX().ls('avwcfg', {}) || {}; u[k] = Object.assign({}, cfgOf(k, u), {[f]: f === 'on' ? t.checked : f === 'w' ? +t.value : t.value}); LSX().lsSet('avwcfg', u); rp(); };
    const cfgOf = (k, u) => Object.assign({}, avCfg()[k], u[k] || {});
    p.onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.dataset.done){ p.remove(); return; } if(b.dataset.reset){ LSX().lsSet('avwcfg', {}); p.remove(); rp(); return; }
      const an = b.dataset.an; if(!an || !S) return; if(an === 'pick'){ p.remove(); window.TTM_PICK((t, sd) => { avSet(S.sym, t, sd); rp(); }); return; }
      const d = new Date(); let t = an === 'w' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)) : an === 'm' ? Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) : Date.UTC(d.getUTCFullYear(), 0, 1); avSet(S.sym, t); rp(); }; }});

/* 7. Supply / demand zones with POI and BOS (swing 10, ATR 50, width 2.5, keep 20) */
push({id: 'sd', name: 'Supply / demand zones + BOS (TTM)', pane: 'overlay', calc: r => {
  const N = 10, KEEP = 20, WID = 2.5, atr = atrA(r, 50), Z = [], BOS = []; if(r.length < N * 2 + 2) return {Z, BOS};
  for(let i = 2 * N; i < r.length; i++){ const cI = i - N; let ph = true, pl = true;
    for(let k = i - 2 * N; k <= i; k++){ if(k === cI) continue; if(r[k].h > r[cI].h || (k < cI && r[k].h === r[cI].h)) ph = false; if(r[k].l < r[cI].l || (k < cI && r[k].l === r[cI].l)) pl = false; }
    const a = atr[i] != null ? atr[i] : (r[i].h - r[i].l), buf = a * (WID / 10);
    const add = (type, top, bot) => { const poi = (top + bot) / 2; if(Z.some(z => Math.abs((z.top + z.bot) / 2 - poi) <= a * 2)) return; Z.unshift({type, a: cI, top, bot}); if(Z.length > KEEP) Z.pop(); };
    if(ph) add('s', r[cI].h, r[cI].h - buf); else if(pl) add('d', r[cI].l + buf, r[cI].l);
    for(let k = Z.length - 1; k >= 0; k--){ const z = Z[k]; if((z.type === 's' && r[i].c >= z.top) || (z.type === 'd' && r[i].c <= z.bot)){ BOS.push({a: z.a, b: i, y: (z.top + z.bot) / 2}); Z.splice(k, 1); } } }
  return {Z, BOS: BOS.slice(-8)}; },
  over: a => { const R = a.res, {c, g, X, Y, i0} = a; if(!R) return; R.Z.forEach(z => { const x1 = Math.max(-5, X(z.a) - g.w / 2), yT = Y(z.top), yB = Y(z.bot), sup = z.type === 's';
      box(a, x1, g.pw, yT, yB, sup ? 'rgba(237,237,237,.22)' : 'rgba(0,255,255,.22)', sup ? 'rgba(255,255,255,.35)' : 'rgba(0,255,255,.45)'); const ym = (yT + yB) / 2; c.strokeStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.moveTo(x1, ym); c.lineTo(g.pw, ym); c.stroke(); c.fillStyle = '#fff'; c.font = '700 9px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(sup ? 'SUPPLY' : 'DEMAND', (Math.max(x1, 0) + g.pw) / 2, ym - 1); c.textAlign = 'left'; c.fillText('POI', Math.max(x1, 0) + 3, ym - 6); c.font = '11px system-ui,sans-serif'; });
    R.BOS.forEach(b => { const x1 = X(b.a), x2 = X(b.b), y = Y(b.y); c.strokeStyle = 'rgba(255,255,255,.8)'; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x1, y); c.lineTo(x2, y); c.stroke(); c.setLineDash([]); c.fillStyle = '#fff'; c.font = '700 9px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('BOS', (x1 + x2) / 2, y - 6); c.font = '11px system-ui,sans-serif'; }); }});

/* 8. SMA stack 13 / 21 / 50 / 100 / 200 / 300 with a value legend */
const SMAS = [[300, '#f5f6f7'], [200, '#2296f5'], [100, '#ff3b30'], [50, '#ffbb00'], [21, '#2ecc71'], [13, '#a259ff']];
push({id: 'smastack', name: 'SMA stack 13/21/50/100/200/300 (TTM)', pane: 'overlay', calc: r => { const cl = closes(r); return SMAS.map(s => ({n: s[0], col: s[1], v: smaA(cl, s[0])})); },
  over: a => { (a.res || []).forEach(s => line(a, s.v, s.col, 1.3)); },
  panel: a => ({pos: 'bl', rows: (a.res || []).map(s => { const v = s.v[a.d.length - 1]; return [['SMA ' + s.n, s.col], [v == null ? '—' : a.fx(v), s.col]]; })})});

/* 9. Moon cycle labels (real new-moon reference; New / First quarter / Full / Last quarter) */
const mRad = Math.PI / 180, sn = x => Math.sin(x * mRad), cs = x => Math.cos(x * mRad);
function moonPhaseJD(k, ph){ // Meeus ch.49, ph: 0 new, .25 FQ, .5 full, .75 LQ
  const K = k + ph, T = K / 1236.85;
  let J = 2451550.09766 + 29.530588861 * K + 0.00015437 * T * T - 0.00000015 * T * T * T + 0.00000000073 * T * T * T * T;
  const E = 1 - 0.002516 * T - 0.0000074 * T * T, M = (2.5534 + 29.1053567 * K - 0.0000014 * T * T) % 360, Mp = (201.5643 + 385.81693528 * K + 0.0107582 * T * T) % 360, F = (160.7108 + 390.67050284 * K - 0.0016118 * T * T) % 360, Om = (124.7746 - 1.56375588 * K + 0.0020672 * T * T) % 360;
  let c = 0;
  if(ph === 0) c = -0.4072 * sn(Mp) + 0.17241 * E * sn(M) + 0.01608 * sn(2 * Mp) + 0.01039 * sn(2 * F) + 0.00739 * E * sn(Mp - M) - 0.00514 * E * sn(Mp + M) + 0.00208 * E * E * sn(2 * M) - 0.00111 * sn(Mp - 2 * F) - 0.00057 * sn(Mp + 2 * F) + 0.00056 * E * sn(2 * Mp + M) - 0.00042 * sn(3 * Mp) + 0.00042 * E * sn(M + 2 * F) + 0.00038 * E * sn(M - 2 * F) - 0.00024 * E * sn(2 * Mp - M) - 0.00017 * sn(Om);
  else if(ph === 0.5) c = -0.40614 * sn(Mp) + 0.17302 * E * sn(M) + 0.01614 * sn(2 * Mp) + 0.01043 * sn(2 * F) + 0.00734 * E * sn(Mp - M) - 0.00515 * E * sn(Mp + M) + 0.00209 * E * E * sn(2 * M) - 0.00111 * sn(Mp - 2 * F) - 0.00057 * sn(Mp + 2 * F) + 0.00056 * E * sn(2 * Mp + M) - 0.00042 * sn(3 * Mp) + 0.00042 * E * sn(M + 2 * F) + 0.00038 * E * sn(M - 2 * F) - 0.00024 * E * sn(2 * Mp - M) - 0.00017 * sn(Om);
  else { c = -0.62801 * sn(Mp) + 0.17172 * E * sn(M) - 0.01183 * E * sn(Mp + M) + 0.00862 * sn(2 * Mp) + 0.00804 * sn(2 * F) + 0.00454 * E * sn(Mp - M) + 0.00204 * E * E * sn(2 * M) - 0.0018 * sn(Mp - 2 * F) - 0.0007 * sn(Mp + 2 * F) - 0.0004 * sn(3 * Mp) - 0.00034 * E * sn(2 * Mp - M) + 0.00032 * E * sn(M + 2 * F) + 0.00032 * E * sn(M - 2 * F) - 0.00028 * E * E * sn(Mp + 2 * M) + 0.00027 * E * sn(2 * Mp + M) - 0.00017 * sn(Om);
    const W = 0.00306 - 0.00038 * E * cs(M) + 0.00026 * cs(Mp) - 0.00002 * cs(Mp - M) + 0.00002 * cs(Mp + M) + 0.00002 * cs(2 * F); c += ph === 0.25 ? W : -W; }
  // planetary arguments
  const A = [299.77 + 0.107408 * K - 0.009173 * T * T, 251.88 + 0.016321 * K, 251.83 + 26.651886 * K, 349.42 + 36.412478 * K, 84.66 + 18.206239 * K, 141.74 + 53.303771 * K, 207.14 + 2.453732 * K, 154.84 + 7.30686 * K, 34.52 + 27.261239 * K, 207.19 + 0.121824 * K, 291.34 + 1.844379 * K, 161.72 + 24.198154 * K, 239.56 + 25.513099 * K, 331.55 + 3.592518 * K],
    Cf = [0.000325, 0.000165, 0.000164, 0.000126, 0.00011, 0.000062, 0.00006, 0.000056, 0.000047, 0.000042, 0.000040, 0.000037, 0.000035, 0.000023];
  A.forEach((a, i) => { c += Cf[i] * sn(a); });
  const f180 = ((F % 180) + 180) % 180; moonPhaseJD.dn = Math.min(f180, 180 - f180);   // degrees from the moon's node: small means an eclipse
  return J + c;
}
const jdMs = jd => (jd - 2440587.5) * 864e5;
function moonEvents(t0, t1){ // exact instants between t0 and t1 (ms): [{t, m}] m: 1 new, 2 FQ, 3 full, 4 LQ
  const out = [], k0 = Math.floor((t0 / 864e5 + 2440587.5 - 2451550.09766) / 29.530588861) - 2, k1 = Math.ceil((t1 / 864e5 + 2440587.5 - 2451550.09766) / 29.530588861) + 1;
  for(let k = k0; k <= k1; k++) [[0, 1], [.25, 2], [.5, 3], [.75, 4]].forEach(([ph, m]) => { const t = jdMs(moonPhaseJD(k, ph)), dn = moonPhaseJD.dn; if(t >= t0 && t <= t1) out.push({t, m, ecl: m === 1 && dn < 15.4 ? 's' : m === 3 && dn < 9.9 ? 'l' : ''}); });
  return out.sort((a, b) => a.t - b.t);
}
const nmCache = {}, newMoonMs = k => nmCache[k] || (nmCache[k] = jdMs(moonPhaseJD(k, 0)));
// Real position in the lunar cycle: 0 = new moon, .5 = full moon, using the exact astronomical new moons either side of t
const phaseOf = t => { let k = Math.floor((t / 864e5 + 2440587.5 - 2451550.09766) / 29.530588861); while(newMoonMs(k) > t) k--; while(newMoonMs(k + 1) <= t) k++; return (t - newMoonMs(k)) / (newMoonMs(k + 1) - newMoonMs(k)); };
const moonId = p => (p < .034 || p > .966) ? 1 : (p > .216 && p < .284) ? 2 : (p > .466 && p < .534) ? 3 : (p > .716 && p < .784) ? 4 : 0;
const MOON = {1: ['🌑', 'New Moon'], 2: ['🌓', 'First Quarter'], 3: ['🌕', 'Full Moon'], 4: ['🌗', 'Last Quarter']};
const moonState = p => { const m = moonId(p); return m ? MOON[m][0] + ' ' + MOON[m][1] : p < .5 ? '🌒 Waxing' : '🌘 Waning'; };
const moonBias = p => { const m = moonId(p); return (m === 1 || m === 3) ? ['⚠️ Reversal zone', '#ff9800'] : p >= .5 ? ['🟢 Bull build', '#2ecc71'] : ['🔴 Bear build', '#ff3b30']; };
window.TTM_MOON = {phaseOf, moonEvents, moonId, moonBias, moonState, MOON};
push({id: 'moon', name: 'Moon cycle (TTM)', pane: 'overlay', calc: r => { const ev = []; if(r.length < 2) return ev; const st = r[1].t - r[0].t; let j = 0; moonEvents(r[0].t, r[r.length - 1].t + st).forEach(e => { while(j < r.length - 1 && r[j + 1].t <= e.t) j++; ev.push({i: j, m: e.m, x: e.ecl}); }); return ev; },
  alerts: [{k: '1', name: 'New Moon'}, {k: '2', name: 'First Quarter'}, {k: '3', name: 'Full Moon'}, {k: '4', name: 'Last Quarter'}], alertHits: (r, ev) => ev.map(e => ({i: e.i, k: String(e.m)})),
  over: a => { const {c, X, Y, d, i0, i1} = a; (a.res || []).forEach(e => { if(e.i < i0 || e.i > i1) return; const up = e.m >= 3, r = d[e.i], x = X(e.i), y = up ? Y(r.h) - 24 : Y(r.l) + 32; c.font = '30px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(MOON[e.m][0], x, y); c.font = '700 14px system-ui,sans-serif'; c.fillStyle = '#e8e8ea'; c.fillText(MOON[e.m][1], x, up ? y - 25 : y + 25); if(e.x){ c.font = '700 13px system-ui,sans-serif'; c.fillStyle = e.x === 's' ? '#e8b038' : '#ff7a3d'; c.fillText((e.x === 's' ? '☀ Solar' : '🌘 Lunar') + ' eclipse', x, up ? y - 43 : y + 44); c.fillStyle = '#e8e8ea'; } c.font = '11px system-ui,sans-serif'; }); }});

/* 10. TTM dashboard: moon + EMA trend bias */
push({id: 'dash', name: 'TTM dashboard (moon + EMA bias)', pane: 'overlay', calc: r => { const cl = closes(r), f = emaA(cl, 9), s = emaA(cl, 21), i = r.length - 1; return {bias: f[i] == null || s[i] == null ? '⚪ Neutral' : f[i] > s[i] ? '🟢 Bull trend' : f[i] < s[i] ? '🔴 Bear trend' : '⚪ Neutral', col: f[i] > s[i] ? '#2ecc71' : f[i] < s[i] ? '#ff3b30' : '#8b8f9a'}; },
  panel: a => { const L = a.d.length, lt = a.d[L - 1].t, st = L > 1 ? lt - a.d[L - 2].t : 0, now = Date.now(), p = phaseOf(st && now >= lt && now < lt + st ? now : lt), mb = moonBias(p); return {pos: 'br', title: 'TTM INDICATORS', rows: [[['Moon', '#e8e8ea'], [moonState(p) + '  ' + mb[0], mb[1]]], [['EMA', '#e8e8ea'], [a.res.bias, a.res.col]]]}; }});

/* 11. Altcoin season index (how many of 19 big coins beat BTC over 90 days, from daily candles on the chosen exchange) */
const ALTS = ['ETH', 'BNB', 'SOL', 'XRP', 'ADA', 'DOGE', 'AVAX', 'DOT', 'POL', 'LINK', 'LTC', 'UNI', 'XLM', 'NEAR', 'APT', 'ATOM', 'S', 'ALGO', 'VET'];
let ALT = {t: 0, key: '', v: null, busy: false};
push({id: 'alts', name: 'Altcoin season index (TTM)', pane: 'overlay', calc: () => null,
  panel: a => { if(/^ttm_/.test(a.S.ex)) return null; const key = a.S.ex; if((!ALT.v || ALT.key !== key || Date.now() - ALT.t > 6e5) && !ALT.busy){ ALT.busy = true; (async () => { try{ const g = async s => { try{ return await a.daily(s); }catch(e){ return null; } }; const btc = await g('BTC'), res = await Promise.all(ALTS.map(g)); if(btc && btc.length > 91){ const bn = btc[btc.length - 1].c, bo = btc[btc.length - 91].c; let sc = 0, tot = 0; res.forEach(x => { if(x && x.length > 91){ tot++; if((x[x.length - 1].c / bn) / (x[x.length - 91].c / bo) > 1) sc++; } }); ALT = {t: Date.now(), key, v: tot ? {idx: sc / tot * 100, n: tot} : null, busy: false}; } else ALT.busy = false; }catch(e){ ALT.busy = false; } ALT.t = ALT.t || Date.now(); a.repaint(); })(); }
    if(!ALT.v) return {pos: 'tr', scale: 1.4, title: 'Index Season by TTM', rows: [[['Loading…', '#8b8f9a']]]};
    const v = ALT.v.idx, st = v >= 75 ? 'Altcoin Season' : v <= 25 ? 'Bitcoin Season' : 'Neutral', col = v >= 75 ? '#89dc41' : v <= 25 ? '#e7751d' : '#3d9f32';
    return {pos: 'tr', scale: 1.4, title: 'Index Season by TTM', rows: [[[v.toFixed(0) + ' (' + st + ')', col]], [[ALT.v.n + ' coins vs BTC, 90 days', '#8b8f9a']]]}; }});

/* 12. @tradethemove watermark */
push({id: 'wm', name: '@tradethemove watermark', always: true, pane: 'overlay', calc: () => null, under: a => { const {c, g} = a; c.save(); c.font = '800 38px system-ui,sans-serif'; c.fillStyle = 'rgba(219,161,24,.30)'; c.textAlign = 'center'; c.fillText('@tradethemove', g.pw / 2, (g.mT + g.mB) / 2); c.font = '700 16px system-ui,sans-serif'; c.fillText('Master the Market', g.pw / 2, (g.mT + g.mB) / 2 + 26); c.restore(); }});


/* 14. Key levels: opens plus previous high / low / close for the day, week, month, quarter and year (UTC, from daily candles) */
const KL = {};
const KLP = {
  d: {n: 'Daily', c: '#9aa3b5', k: t => Math.floor(t / 864e5), P: 'D'},
  w: {n: 'Weekly', c: '#4aa3ff', k: t => Math.floor((t - 3 * 864e5) / 6048e5), P: 'W'},
  m: {n: 'Monthly', c: '#b18cff', k: t => { const x = new Date(t); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }, P: 'M'},
  q: {n: 'Quarterly', c: '#ff9f43', k: t => { const x = new Date(t); return x.getUTCFullYear() * 4 + Math.floor(x.getUTCMonth() / 3); }, P: 'Q'},
  y: {n: 'Yearly', c: '#dba118', k: t => new Date(t).getUTCFullYear(), P: 'Y'}
};
function klGroups(D, k){ const G = []; D.forEach(x => { const key = k(x.t), g = G[G.length - 1]; if(g && g.key === key){ g.h = Math.max(g.h, x.h); g.l = Math.min(g.l, x.l); g.c = x.c; } else G.push({key, t: x.t, o: x.o, h: x.h, l: x.l, c: x.c}); }); return G; }
Object.keys(KLP).forEach(id => { const L = KLP[id];
  push({id: 'kl_' + id, name: L.n + ' open + previous high / low / close (TTM)', pane: 'overlay', calc: () => null,
    over: a => { const {c, g, X, Y, d, S} = a; if(!d.length) return; const key = S.ex + ':' + S.sym; let e = KL[key];
      if(!e || (Date.now() - e.t > 9e5 && !e.busy)){ if(!e) e = KL[key] = {t: 0, D: null, busy: false}; e.busy = true; a.daily(S.sym, 1000).then(D => { e.D = D; e.t = Date.now(); e.busy = false; a.repaint(); }).catch(() => { e.busy = false; e.t = Date.now(); }); }
      if(!e.D || e.D.length < 3) return; const G = klGroups(e.D, L.k); if(G.length < 2) return; const cur = G[G.length - 1], pv = G[G.length - 2], step = d.length > 1 ? d[1].t - d[0].t : 36e5;
      const x0 = Math.max(0, X((cur.t - d[0].t) / step)); if(x0 > g.pw) return;
      c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip(); c.font = '700 10px system-ui,sans-serif'; c.textBaseline = 'bottom'; c.textAlign = 'right';
      [[cur.o, L.P + 'O', 0], [pv.h, 'P' + L.P + 'H', 1], [pv.l, 'P' + L.P + 'L', 1], [pv.c, 'P' + L.P + 'C', 2]].forEach(z => { const y = Y(z[0]); if(y < g.mT - 4 || y > g.mB + 4) return;
        c.strokeStyle = L.c; c.lineWidth = z[2] === 0 ? 1.6 : 1; c.setLineDash(z[2] === 0 ? [] : z[2] === 1 ? [6, 4] : [2, 3]); c.beginPath(); c.moveTo(x0, y); c.lineTo(g.pw, y); c.stroke(); c.setLineDash([]);
        c.fillStyle = L.c; c.fillText(z[1] + ' ' + a.fx(z[0]), g.pw - 4, y - 2); }); c.restore(); c.lineWidth = 1; }});
});


/* 15. Eclipse cycles: vertical lines named Lunar 1-4 (red) and Solar 1-4 (green), same data as the Eclipse screen */
const ECL = (() => { const DAYMS = 864e5;
const LD = '2011-06-15T,2011-12-10T,2012-06-04P,2012-11-28N,2013-04-25P,2013-05-25N,2013-10-18N,2014-04-15T,2014-10-08T,2015-04-04T,2015-09-28T,2016-03-23N,2016-09-16N,2017-02-11N,2017-08-07P,2018-01-31T,2018-07-27T,2019-01-21T,2019-07-16P,2020-01-10N,2020-06-05N,2020-07-05N,2020-11-30N,2021-05-26T,2021-11-19P,2022-05-16T,2022-11-08T,2023-05-05N,2023-10-28P,2024-03-25N,2024-09-18P,2025-03-14T,2025-09-07T,2026-03-03T,2026-08-28P,2027-02-20N,2027-07-18N,2027-08-17N,2028-01-12P,2028-07-06P,2028-12-31T,2029-06-26T,2029-12-20T,2030-06-15P,2030-12-09N,2031-05-07N,2031-06-05N,2031-10-30N,2032-04-25T,2032-10-18T,2033-04-14T,2033-10-08T,2034-04-03N,2034-09-28P,2035-02-22N,2035-08-19P,2036-02-11T,2036-08-07T,2037-01-31T,2037-07-27P,2038-01-21N,2038-06-17N,2038-07-16N,2038-12-11N,2039-06-06P,2039-11-30P,2040-05-26T,2040-11-18T'.split(',');
const SD = '2011-01-04P,2011-06-01P,2011-07-01P,2011-11-25P,2012-05-20A,2012-11-13T,2013-05-10A,2013-11-03H,2014-04-29A,2014-10-23P,2015-03-20T,2015-09-13P,2016-03-09T,2016-09-01A,2017-02-26A,2017-08-21T,2018-02-15P,2018-07-13P,2018-08-11P,2019-01-06P,2019-07-02T,2019-12-26A,2020-06-21A,2020-12-14T,2021-06-10A,2021-12-04T,2022-04-30P,2022-10-25P,2023-04-20H,2023-10-14A,2024-04-08T,2024-10-02A,2025-03-29P,2025-09-21P,2026-02-17A,2026-08-12T,2027-02-06A,2027-08-02T,2028-01-26A,2028-07-22T,2029-01-14P,2029-06-12P,2029-07-11P,2029-12-05P,2030-06-01A,2030-11-25T,2031-05-21A,2031-11-14H,2032-05-09A,2032-11-03P,2033-03-30T,2033-09-23P,2034-03-20T,2034-09-12A,2035-03-09A,2035-09-02T,2036-02-27P,2036-07-23P,2036-08-21P,2037-01-16P,2037-07-13T,2038-01-05A,2038-07-02A,2038-12-26T,2039-06-21A,2039-12-15T,2040-05-11P,2040-11-04P'.split(',');
const PA = a => a.map(s => ({t: Date.parse(s.slice(0, 10) + 'T12:00:00Z'), k: s[10]}));
// Rule: 4 lunar eclipses (penumbral ones skipped) from a total one; the 4th starts the solar cycle, which runs through the next 3 total / annular / hybrid solar eclipses; the next total lunar eclipse starts a new cycle.
function cycles(){
  const L = PA(LD), S = PA(SD), cy = []; let i = L.findIndex(e => e.k === 'T' && e.t >= Date.UTC(2014, 0, 1));
  while(i >= 0){
    const lun = [L[i]]; for(let j = i + 1; j < L.length && lun.length < 4; j++) if(L[j].k !== 'N') lun.push(L[j]);
    const sol = []; if(lun.length === 4) for(const s of S) if(s.t > lun[3].t && s.k !== 'P' && sol.length < 3) sol.push(s);
    const nx = sol.length === 3 ? L.findIndex(e => e.k === 'T' && e.t > sol[2].t) : -1;
    cy.push({lun, sol, end: nx >= 0 ? L[nx].t : null}); i = nx;
  }
  return cy;
}
const CY = cycles().filter(c => c.lun.length === 4 && c.sol.length === 3), EV = [{t: PA(['2013-05-10A'])[0].t, k: 'A', lab: 'Solar 3', c: 'g'}, {t: PA(['2013-11-03H'])[0].t, k: 'H', lab: 'Solar 4', c: 'g'}];
  CY.forEach(c => { c.lun.forEach((e, n) => EV.push({t: e.t, k: e.k, lab: 'Lunar ' + (n + 1) + (n === 3 ? ' · Solar 1' : ''), c: n === 3 ? 'g' : 'r'})); c.sol.forEach((e, n) => EV.push({t: e.t, k: e.k, lab: 'Solar ' + (n + 2), c: 'g'})); });
  return EV.sort((a, b) => a.t - b.t); })();
const ECN = {T: 'Total', P: 'Partial', N: 'Penumbral', A: 'Annular', H: 'Hybrid'};
push({id: 'eclipse', name: 'Eclipse cycles: vertical lines (TTM)', pane: 'overlay', calc: () => null,
  over: a => { const {c, g, X, d, i0, i1} = a; if(d.length < 2) return; const step = d[1].t - d[0].t, ix = t => (t - d[0].t) / step; c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip(); c.font = '700 10px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top';
    ECL.forEach(e => { const i = ix(e.t); if(i < i0 - 2 || i > i1 + 2) return; const x = X(i), col = e.c === 'r' ? '#ff6b61' : '#5fd69a'; c.strokeStyle = col; c.lineWidth = 1.3; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x, g.mT); c.lineTo(x, g.mB); c.stroke(); c.setLineDash([]);
      const t = e.lab + ' · ' + ECN[e.k] + ' · ' + new Date(e.t).toLocaleDateString('en-AU', {day: 'numeric', month: 'short', year: '2-digit', timeZone: 'UTC'}); c.save(); c.translate(x + 3, g.mT + 6); c.rotate(Math.PI / 2); c.fillStyle = col; c.fillText(t, 0, -12); c.restore(); }); c.restore(); c.lineWidth = 1; },
  panel: a => { const now = Date.now(), n = ECL.find(e => e.t > now); if(!n) return null; const days = Math.ceil((n.t - now) / 864e5); return {pos: 'bl', title: 'Next eclipse', rows: [[[n.lab + ' · ' + ECN[n.k], n.c === 'r' ? '#ff6b61' : '#5fd69a']], [['In ' + days + ' days (' + new Date(n.t).toLocaleDateString('en-AU', {day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'}) + ')', '#e8e8ea']]]}; }});


/* 15b. Benner cycle (Samuel Benner, 1875): a historical "panic / good times / hard times" year chart, drawn as a wave. Educational only, not a forecast. */
const BEN = (() => { const gen = (s, iv, end) => { const o = [s]; let i = 0; while(o[o.length - 1] <= end){ o.push(o[o.length - 1] + iv[i % iv.length]); i++; } return o; }, end = new Date().getFullYear() + 90, Cy = gen(1924, [7, 11, 9], end), By = gen(1926, [9, 10, 8], end), Ay = gen(1927, [18, 20, 16], end), P = [];
  Cy.forEach(y => P.push({y, k: 'C', v: 0})); By.forEach(y => { if(Ay.indexOf(y) < 0) P.push({y, k: 'B', v: 1}); }); Ay.forEach(y => P.push({y, k: 'A', v: 1.7}));
  P.sort((a, b) => a.y - b.y || a.v - b.v); P.forEach(p => { p.t = Date.UTC(p.y, 6, 1); }); return P; })();
const BENTX = {A: 'panic year', B: 'good-times year', C: 'hard-times year'}, BENC = {A: '#ff6b61', B: '#e8a838', C: '#5fd69a'};
const benTix = (d, t) => { const n = d.length; if(n < 2) return 0; if(t <= d[0].t) return (t - d[0].t) / (d[1].t - d[0].t); if(t >= d[n - 1].t) return n - 1 + (t - d[n - 1].t) / (d[n - 1].t - d[n - 2].t); let lo = 0, hi = n - 1; while(hi - lo > 1){ const m = (lo + hi) >> 1; if(d[m].t <= t) lo = m; else hi = m; } return lo + (t - d[lo].t) / (d[hi].t - d[lo].t); };
push({id: 'benner', name: 'Benner cycle 1875: panic / good / hard years (TTM)', pane: 'overlay', calc: () => null,
  under: a => { const {c, g, X, d} = a; if(d.length < 2) return; c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip();
    for(let k = 0; k < BEN.length - 1; k++){ const p = BEN[k], q = BEN[k + 1], xa = X(benTix(d, p.t)), xb = X(benTix(d, q.t)); if(xb < 0 || xa > g.pw) continue; if(p.k === 'C' && q.k !== 'C') c.fillStyle = 'rgba(95,214,154,.07)'; else if(p.k !== 'C' && q.k === 'C') c.fillStyle = 'rgba(255,107,97,.07)'; else continue; c.fillRect(xa, g.mT, xb - xa, g.mB - g.mT); }
    c.restore(); },
  over: a => { const {c, g, X, d} = a; if(d.length < 2) return; const yb = g.mB - 18, amp = Math.min(46, (g.mB - g.mT) * .12), pts = BEN.map(p => ({x: X(benTix(d, p.t)), y: yb - p.v * amp, p}));
    c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip(); c.lineJoin = 'round';
    c.strokeStyle = 'rgba(232,232,234,.55)'; c.lineWidth = 1.6; c.beginPath(); pts.forEach((q, i) => { if(!i) c.moveTo(q.x, q.y); else c.lineTo(q.x, q.y); }); c.stroke();
    c.font = '700 9px system-ui,sans-serif'; c.textAlign = 'center';
    pts.forEach(q => { if(q.x < -20 || q.x > g.pw + 20) return; const p = q.p, col = BENC[p.k]; if(p.k === 'A'){ c.strokeStyle = col; c.lineWidth = 1.2; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(q.x, g.mT); c.lineTo(q.x, g.mB); c.stroke(); c.setLineDash([]); }
      c.fillStyle = col; c.beginPath(); c.arc(q.x, q.y, 3, 0, 6.3); c.fill(); c.textBaseline = p.k === 'C' ? 'top' : 'bottom'; c.fillText((p.k === 'A' ? 'Panic ' : p.k === 'C' ? 'Low ' : 'High ') + p.y, q.x, p.k === 'C' ? q.y + 5 : q.y - 5); });
    c.restore(); c.lineWidth = 1; },
  panel: a => { const now = Date.now(), k = BEN.findIndex(p => p.t > now); if(k < 1) return null; const prev = BEN[k - 1], nx = BEN[k], nextC = BEN.slice(k).find(p => p.k === 'C'), nextA = BEN.slice(k).find(p => p.k === 'A'), fall = prev.k !== 'C' && nx.k === 'C';
    return {pos: 'tr', title: 'Benner cycle (1875)', rows: [[[(fall ? 'Falling phase' : 'Rising phase') + ' · last turn ' + prev.y + ' (' + BENTX[prev.k] + ')', '#e8e8ea']], [['Next low year: ' + (nextC ? nextC.y : '-'), BENC.C]], [['Next panic year: ' + (nextA ? nextA.y : '-'), BENC.A]], [['Historical chart, not a forecast', '#8b8f9a']]]}; }});


/* 16. Fomo Finder (CRYPTOZ): emotion score -3..+3 from RSI, price move over 5 bars and volume spikes */
const bandPaint = (a, bands, lbl) => { const {c, g, yy, top, bot} = a; bands.forEach(b => { c.fillStyle = b[2]; c.fillRect(0, yy(b[1]), g.pw, yy(b[0]) - yy(b[1])); }); if(lbl){ c.font = '700 9px system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; lbl.forEach(l => { c.fillStyle = l[2]; c.fillText(l[1], g.pw - 6, yy(l[0])); }); c.font = '11px system-ui,sans-serif'; c.textAlign = 'left'; } };
push({id: 'fomo', name: 'Fomo Finder (TTM)', pane: 'sub', range: [-3.4, 3.4], lines: [-3, -2, -1, 0, 1, 2, 3],
  calc: r => { const cl = closes(r), rsi = rsiA(cl, 14), av = smaA(r.map(x => x.v), 20); return r.map((x, i) => { if(i < 20 || rsi[i] == null || av[i] == null) return null; const pc = (x.c - r[i - 5].c) / r[i - 5].c * 100; let sc = (rsi[i] > 70 ? 1 : 0) + (pc > 5 ? 1 : 0) + (x.v > av[i] * 1.5 ? 1 : 0) + (rsi[i] < 30 ? -1 : 0) + (pc < -5 ? -1 : 0) + (x.v < av[i] / 1.5 ? -1 : 0); return Math.max(-3, Math.min(3, sc)); }); },
  subPaint: a => { const {c, X, yy, i0, i1, res} = a; bandPaint(a, [[2, 3.4, 'rgba(232,39,39,.30)'], [1, 2, 'rgba(255,124,1,.24)'], [0, 1, 'rgba(255,235,59,.18)'], [-1, 0, 'rgba(120,123,134,.12)'], [-2, -1, 'rgba(0,137,123,.22)'], [-3.4, -2, 'rgba(33,149,243,.26)']], [[3, 'FOMO 3', '#ff6b61'], [2, 'Greed 2', '#ff9a4a'], [1, 'Canary Call 1', '#ffeb3b'], [0, 'Balanced 0', '#9aa0a6'], [-1, 'Uncertain -1', '#26a69a'], [-2, 'Panic -2', '#4aa3ff'], [-3, 'Capitulation -3', '#b45bd0']]);
    c.strokeStyle = '#e0dfdf'; c.lineWidth = 2; c.beginPath(); let on = false; for(let i = i0; i <= i1; i++){ const v = res[i]; if(v == null){ on = false; continue; } if(on) c.lineTo(X(i), yy(v)); else { c.moveTo(X(i), yy(v)); on = true; } } c.stroke(); c.lineWidth = 1; }});
/* 17. Smart Money Oscillator: volume spike on a down candle at a 5-bar low = smart buy (90); spike on an up candle at a 5-bar high = smart sell (10); decays to 50 */
push({id: 'smo', name: 'Smart Money Oscillator (TTM)', pane: 'sub', range: [0, 100], lines: [10, 50, 90],
  calc: r => { const av = smaA(r.map(x => x.v), 20); let osc = 50; return r.map((x, i) => { if(av[i] == null) return null; const spike = x.v > 1.5 * av[i]; let lo = Infinity, hi = -Infinity; for(let k = Math.max(0, i - 4); k <= i; k++){ lo = Math.min(lo, r[k].c); hi = Math.max(hi, r[k].c); } const buy = spike && x.c < x.o && x.c === lo, sell = spike && x.c > x.o && x.c === hi; osc = buy ? 90 : sell ? 10 : osc * .95 + 50 * .05; return osc; }); },
  alerts: [{k: 'smb', name: 'Smart money buy (volume spike on a 5-bar low)'}, {k: 'sms', name: 'Smart money sell (volume spike on a 5-bar high)'}], alertHits: (r, o) => { const out = [], i = o.length - 2; if(i > 0 && o[i] != null){ if(o[i] === 90) out.push({i, k: 'smb'}); if(o[i] === 10) out.push({i, k: 'sms'}); } return out; },
  subPaint: a => { const {c, X, yy, i0, i1, res, g} = a; bandPaint(a, [[70, 100, 'rgba(46,204,113,.08)'], [0, 30, 'rgba(224,85,77,.08)']]); c.setLineDash([5, 4]); [[90, '#2ecc71'], [10, '#e0554d'], [50, '#6b6f7a']].forEach(z => { c.strokeStyle = z[1]; c.beginPath(); c.moveTo(0, yy(z[0])); c.lineTo(g.pw, yy(z[0])); c.stroke(); }); c.setLineDash([]);
    c.lineWidth = 2; for(let i = Math.max(1, i0); i <= i1; i++){ const v = res[i], u = res[i - 1]; if(v == null || u == null) continue; c.strokeStyle = v > 70 ? '#00e676' : v < 30 ? '#ff3b30' : '#9aa0a6'; c.beginPath(); c.moveTo(X(i - 1), yy(u)); c.lineTo(X(i), yy(v)); c.stroke(); } c.lineWidth = 1; }});
/* 18. Fear & Greed: your Pine version needs US market data (S&P breadth, VIX futures, put/call, SKEW) which exchanges do not give, so this plots the daily CRYPTO Fear & Greed index (alternative.me) in the same 0-100 zones */
const FGI = {m: null, busy: false, v: 0};
push({id: 'fgi', name: 'Fear & Greed, crypto (TTM)', pane: 'sub', range: [0, 100], lines: [20, 40, 60, 80],
  ver: () => FGI.v,
  calc: r => { if(!FGI.m && !FGI.busy){ FGI.busy = true; fetch('https://api.alternative.me/fng/?limit=0&format=json').then(x => x.json()).then(j => { FGI.m = {}; (j.data || []).forEach(z => { FGI.m[Math.floor(+z.timestamp * 1000 / DAY)] = +z.value; }); FGI.v++; FGI.busy = false; if(window.ttmChartsRepaint) window.ttmChartsRepaint(); }).catch(() => { FGI.busy = false; FGI.m = {}; FGI.v++; }); } return r.map(x => FGI.m ? (FGI.m[Math.floor(x.t / DAY)] != null ? FGI.m[Math.floor(x.t / DAY)] : null) : null); },
  subPaint: a => { const {c, X, yy, i0, i1, res} = a; bandPaint(a, [[0, 20, 'rgba(224,104,104,.28)'], [20, 40, 'rgba(255,153,0,.22)'], [40, 60, 'rgba(255,235,59,.16)'], [60, 80, 'rgba(0,230,188,.18)'], [80, 100, 'rgba(80,149,69,.28)']], [[90, 'Extreme Greed', '#6fd36a'], [70, 'Greed', '#00e6bc'], [50, 'Neutral', '#e0dc0a'], [30, 'Fear', '#ff9900'], [10, 'Extreme Fear', '#e06868']]);
    c.strokeStyle = '#ecebeb'; c.lineWidth = 2; c.beginPath(); let on = false; for(let i = i0; i <= i1; i++){ const v = res[i]; if(v == null){ on = false; continue; } if(on) c.lineTo(X(i), yy(v)); else { c.moveTo(X(i), yy(v)); on = true; } } c.stroke(); c.lineWidth = 1; }});

/* 13. TTM RSI combo (sub pane): smoothed RSI + volume-weighted RSI, exhaustion, divergences, warning dots, reversals */
const piv = (a, n, hi) => a.map((v, i) => { const c = i - n; if(c < n || v == null || a[c] == null) return null; for(let k = c - n; k <= c + n; k++){ if(k === c || a[k] == null) { if(a[k] == null && k !== c) return null; continue; } if(hi ? a[k] > a[c] : a[k] < a[c]) return null; } return {c, v: a[c]}; });
push({id: 'rsic', name: 'Trade with Confluence (TTM)', pane: 'sub', range: [0, 100], lines: [30, 50, 70], calc: r => {
  const n = r.length, osc = emaA(rsiA(closes(r), 14), 5), ov = emaA(rsiA(r.map(x => x.v * x.c), 14), 5);
  const slope = osc.map((v, i) => v != null && i && osc[i - 1] != null ? v - osc[i - 1] : null);
  // PVSRA volume columns
  const hl = r.map(x => x.v * (x.h - x.l)), pc = [], vs = [];
  for(let i = 0; i < n; i++){ let av = 0, mh = 0, k = 0; for(let j = Math.max(0, i - 10); j < i; j++){ av += r[j].v; mh = Math.max(mh, hl[j]); k++; } av = k ? av / k : 0;
    const va = r[i].v >= av * 2 || (k && hl[i] >= mh) ? 200 : r[i].v >= av * 1.5 ? 150 : 100, bu = r[i].c > r[i].o;
    pc[i] = va === 200 ? (bu ? '#00ff00' : '#ff0000') : va === 150 ? (bu ? '#3d7bff' : '#ff00ff') : (bu ? '#e8e8e8' : '#777777');
    let mx = 0; for(let j = Math.max(0, i - 299); j <= i; j++) mx = Math.max(mx, r[j].v); vs[i] = mx > 0 ? r[i].v / mx : 0; }
  // volume pressure (0-100)
  const bf = r.map(x => x.h > x.l ? (x.c - x.l) / (x.h - x.l) : .5), bs = emaA(r.map((x, i) => x.v * bf[i]), 14), es = emaA(r.map((x, i) => x.v * (1 - bf[i])), 14), vp = bs.map((b, i) => b != null && es[i] != null && b + es[i] > 0 ? b / (b + es[i]) * 100 : 50);
  // divergences (price vs src)
  const divFn = (src, kb, ks) => { const lo = piv(src, 5, false), hi = piv(src, 5, true), out = [], evs = []; let pL = null, pH = null;
    for(let i = 0; i < n; i++){ if(lo[i]){ const c = lo[i].c, pr = r[c] ? r[c].l : null; if(pL && pr != null){ const d = c - pL.c; if(d >= 5 && d <= 60 && pr < pL.pr && lo[i].v > pL.v){ out.push({k: 'bull', a: pL.c, b: c, ya: pL.v, yb: lo[i].v, s: kb}); evs.push({i, k: kb}); } } if(pr != null) pL = {v: lo[i].v, c, pr}; }
      if(hi[i]){ const c = hi[i].c, pr = r[c] ? r[c].h : null; if(pH && pr != null){ const d = c - pH.c; if(d >= 5 && d <= 60 && pr > pH.pr && hi[i].v < pH.v){ out.push({k: 'bear', a: pH.c, b: c, ya: pH.v, yb: hi[i].v, s: ks}); evs.push({i, k: ks}); } } if(pr != null) pH = {v: hi[i].v, c, pr}; } }
    return {out, evs}; };
  const rd = divFn(osc, 'dB', 'dS'), vd2 = divFn(vp, 'vB', 'vS'), bullD = {}, bearD = {}; rd.evs.forEach(e => { (e.k === 'dB' ? bullD : bearD)[e.i] = 1; });
  const oh3 = piv(osc, 3, true), ol3 = piv(osc, 3, false), ev = [];
  for(let i = 1; i < n; i++){ const o = osc[i], s = slope[i], sp = slope[i - 1]; if(o == null || s == null) continue;
    if(o > 15 && o < 30 && s < 0) ev.push({i, k: 'exB'}); if(o < 85 && o > 70 && s > 0) ev.push({i, k: 'exS'});
    if(s > 0 && sp != null && s < sp && o > 70 && o < 85 && (bearD[i] || oh3[i])) ev.push({i, k: 'wS'}); if(s < 0 && sp != null && s > sp && o < 30 && o > 15 && (bullD[i] || ol3[i])) ev.push({i, k: 'wB'});
    if(o < 40 && s > 0 && sp != null && sp <= 0) ev.push({i, k: 'rB'}); if(o > 60 && s < 0 && sp != null && sp >= 0) ev.push({i, k: 'rS'});
    const pv = osc[i - 1]; if(pv != null){ if(pv < 70 && o >= 70) ev.push({i, k: 'ob'}); if(pv > 30 && o <= 30) ev.push({i, k: 'os'}); } }
  return {osc, ov, slope, pc, vs, vp, divs: rd.out, vdivs: vd2.out, ev: ev.concat(rd.evs, vd2.evs)}; },
  alerts: [{k: 'rB', name: 'Bullish momentum reversal'}, {k: 'rS', name: 'Bearish momentum reversal'}, {k: 'dB', name: 'Bullish divergence'}, {k: 'dS', name: 'Bearish divergence'}, {k: 'vB', name: 'Bullish volume divergence'}, {k: 'vS', name: 'Bearish volume divergence'}, {k: 'exB', name: 'Oversold exhaustion'}, {k: 'exS', name: 'Overbought exhaustion'}, {k: 'ob', name: 'Overbought (RSI crossed 70)'}, {k: 'os', name: 'Oversold (RSI crossed 30)'}, {k: 'wB', name: 'Bullish exhaustion warning'}, {k: 'wS', name: 'Bearish exhaustion warning'}], alertHits: (r, R) => R.ev,
  subPaint: a => { const R = a.res, {c, g, X, yy, top, bot, i0, i1} = a; if(!R) return;
    for(let i = i0; i <= i1; i++){ const o = R.osc[i]; if(o == null) continue; if(o >= 70 || o <= 30){ c.fillStyle = o >= 70 ? 'rgba(255,60,60,.14)' : 'rgba(60,200,90,.14)'; c.fillRect(X(i) - g.w / 2, top, g.w + .5, bot - top); } }
    const ln = (s, col, w) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); let on = false; for(let i = i0; i <= i1; i++){ const v = s[i]; if(v == null){ on = false; continue; } if(on) c.lineTo(X(i), yy(v)); else { c.moveTo(X(i), yy(v)); on = true; } } c.stroke(); c.lineWidth = 1; };
    const glow = (s, w) => { for(let i = Math.max(1, i0); i <= i1; i++){ const v = s[i], u = s[i - 1], sl = R.slope[i]; if(v == null || u == null) continue; const col = sl == null ? '#8b8f9a' : sl > 0 ? '#2ecc71' : sl < 0 ? '#4f8cff' : '#8b8f9a'; [[w + 3, .22], [w + 1.5, .3], [w, 1]].forEach(z => { c.globalAlpha = z[1]; c.strokeStyle = col; c.lineWidth = z[0]; c.beginPath(); c.moveTo(X(i - 1), yy(u)); c.lineTo(X(i), yy(v)); c.stroke(); }); } c.globalAlpha = 1; c.lineWidth = 1; };
    glow(R.ov, 1.2); glow(R.osc, 2);
    const dv = (arr, cb, cs, t1, t2) => arr.forEach(d => { if(d.b < i0 - 50 || d.a > i1) return; const col = d.k === 'bull' ? cb : cs; c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(X(d.a), yy(d.ya)); c.lineTo(X(d.b), yy(d.yb)); c.stroke(); c.lineWidth = 1; if(d.b >= i0 && d.b <= i1) tagL(c, X(d.b), yy(d.yb), d.k === 'bull' ? t1 : t2, col, d.k === 'bull' ? '#000' : '#fff', d.k !== 'bull'); });
    dv(R.divs, '#93ff7d', '#ff3b30', 'Bull', 'Bear'); dv(R.vdivs, '#00E5FF', '#FF9100', 'Vol Bull', 'Vol Bear');
    R.ev.forEach(e => { if(e.i < i0 || e.i > i1) return; const x = X(e.i), o = R.osc[e.i];
      if(e.k === 'exB') tagL(c, x, bot - 14, '▲', '#1e6120', '#fff', false); else if(e.k === 'exS') tagL(c, x, top + 14, '▼', '#7d1e1e', '#fff', true);
      else if(e.k === 'wS' || e.k === 'wB'){ c.fillStyle = e.k === 'wS' ? '#9023f5' : '#f9c431'; c.beginPath(); c.moveTo(x, yy(o) - 4); c.lineTo(x + 4, yy(o)); c.lineTo(x, yy(o) + 4); c.lineTo(x - 4, yy(o)); c.fill(); }
      else if(e.k === 'rB' || e.k === 'rS'){ c.fillStyle = e.k === 'rB' ? '#45b02d' : '#d60f0f'; c.beginPath(); c.arc(x, yy(o), 3.5, 0, 6.3); c.fill(); } });
    c.font = '10px system-ui'; c.fillStyle = 'rgba(212,175,55,.8)'; c.textAlign = 'right'; c.fillText('Indicators by TTM', g.pw - 6, bot - 8); c.textAlign = 'left'; }});

/* 17. Order flow bubbles (TTM): live big-trade bubbles from the exchange's public trade stream.
   Green = aggressive buyers, red = aggressive sellers, bigger = bigger. Bubbles build while the chart is open (plus the last ~1000 trades on load). */
/* TTM flow recorder (optional): a Cloudflare worker that records order book heat and big trades 24/7 so charts open with history.
   Its address is recorder_url in ttm_config.json. If it is empty, everything still works live, it just starts empty. */
let RECU, RECP = null;
const recBase = () => RECU !== undefined ? Promise.resolve(RECU) : (RECP || (RECP = fetch('../ttm_config.json?t=' + Math.floor(Date.now() / 600000)).then(r => r.json()).then(c => (RECU = String(c.recorder_url || '').replace(/\/$/, ''))).catch(() => (RECU = ''))));
async function recGet(S, hours, since){ try{ const b = await recBase(); if(!b) return null; const ex = String(S.ex || ''), r = await fetch(b + '/hist?ex=' + (/binance/.test(ex) ? 'binance' : 'bybit') + '&mkt=' + (/perp/.test(ex) ? 'perp' : 'spot') + '&sym=' + encodeURIComponent(String(S.sym).toUpperCase()) + '&hours=' + hours + (since ? '&since=' + since : '')); return r.ok ? await r.json() : null; }catch(x){ return null; } }
const OF = {};
const ofCfg = () => Object.assign({min: 50000, scale: 1, lab: true, buy: '#2ebd85', sell: '#f6465d', op: 0.55}, (LSX().ls('ofcfg', {}) || {}));
const ofSrc = S => { const ex = String(S.ex || ''), perp = /perp/.test(ex), bn = /binance/.test(ex), ok = /^(bybit|binance)_/.test(ex); return {ok, bn, perp, fam: bn ? 'Binance' : 'Bybit', pair: String(S.sym).toUpperCase() + 'USDT', key: (bn ? 'bn' : 'by') + (perp ? 'p' : 's') + ':' + S.sym}; };
function ofMerge(e, arr){ e.tr = e.tr.concat(arr).sort((u, w) => u.t - w.t); const o = []; e.tr.forEach(z => { const l = o[o.length - 1]; if(l && l.t === z.t && l.p === z.p && l.q === z.q) return; o.push(z); }); e.tr = o.length > 40000 ? o.slice(o.length - 40000) : o; }
function ofAdd(e, t, p, q, side){ const n = p * q; if(!(n >= 5000)) return; e.tr.push({t, p, q, n, s: side}); if(e.tr.length > 40000) e.tr.splice(0, 5000); }
function ofConnect(e, src){
  e.st = 'connecting'; let ws; try{
    ws = new WebSocket(src.bn ? (src.perp ? 'wss://fstream.binance.com/ws/' : 'wss://stream.binance.com:9443/ws/') + src.pair.toLowerCase() + '@aggTrade' : 'wss://stream.bybit.com/v5/public/' + (src.perp ? 'linear' : 'spot'));
  }catch(x){ e.st = 'closed'; return; }
  e.ws = ws;
  ws.onopen = () => { e.st = 'live'; if(!src.bn){ ws.send(JSON.stringify({op: 'subscribe', args: ['publicTrade.' + src.pair]})); e.ping = setInterval(() => { try{ ws.send(JSON.stringify({op: 'ping'})); }catch(x){} }, 20000); } };
  ws.onmessage = m => { let j; try{ j = JSON.parse(m.data); }catch(x){ return; }
    if(src.bn){ if(j && j.p) ofAdd(e, +j.T, +j.p, +j.q, j.m ? -1 : 1); }
    else if(j && j.data && Array.isArray(j.data) && /^publicTrade/.test(j.topic || '')){ j.data.forEach(z => ofAdd(e, +z.T, +z.p, +z.v, z.S === 'Buy' ? 1 : -1)); }
    if(e.rp && !e.q){ e.q = setTimeout(() => { e.q = 0; try{ e.rp(); }catch(x){} }, 350); } };
  ws.onclose = () => { clearInterval(e.ping); e.st = 'closed'; if(e.ws === ws) e.ws = null; if(Date.now() - e.seen < 30000) setTimeout(() => { if(!e.ws && Date.now() - e.seen < 30000) ofConnect(e, src); }, 3000); };
  ws.onerror = () => { try{ ws.close(); }catch(x){} };
}
async function ofBackfill(e, src){
  try{ const u = src.bn ? (src.perp ? 'https://fapi.binance.com/fapi/v1/aggTrades?symbol=' : 'https://api.binance.com/api/v3/aggTrades?symbol=') + src.pair + '&limit=1000' : 'https://api.bybit.com/v5/market/recent-trade?category=' + (src.perp ? 'linear' : 'spot') + '&symbol=' + src.pair + '&limit=1000';
    const j = await (await fetch(u)).json(), old = [];
    if(src.bn) (j || []).forEach(z => old.push({t: +z.T, p: +z.p, q: +z.q, s: z.m ? -1 : 1}));
    else ((j.result && j.result.list) || []).forEach(z => old.push({t: +z.time, p: +z.price, q: +z.size, s: z.side === 'Buy' ? 1 : -1}));
    ofMerge(e, old.filter(z => z.p * z.q >= 5000).map(z => ({t: z.t, p: z.p, q: z.q, n: z.p * z.q, s: z.s}))); if(e.rp) e.rp();
  }catch(x){}
}
const ofFmt = q => q >= 100 ? String(Math.round(q)) : q >= 10 ? q.toFixed(1) : q >= 1 ? q.toFixed(2) : q.toFixed(3);
push({id: 'oflow', name: 'Order flow bubbles (TTM)', pane: 'overlay', calc: () => null, gate: () => !!(window.ttmCan && window.ttmCan('c:lensflow')),
  over: a => { const {c, g, X, Y, d, i0, i1, S} = a; if(!d.length || d.length < 2) return; const src = ofSrc(S), cf = ofCfg();
    c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip();
    c.font = '600 10px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'bottom';
    if(!src.ok){ c.fillStyle = 'rgba(200,200,210,.7)'; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText('Order flow bubbles need a Bybit or Binance source', g.pw - 8, g.mT + 8); c.restore(); return; }
    let e = OF[src.key]; if(!e){ e = OF[src.key] = {tr: [], st: 'connecting', ws: null, seen: 0, rp: null, q: 0}; ofBackfill(e, src); recGet(S, 24).then(j => { if(j && j.trades && j.trades.length){ e.rec = true; ofMerge(e, j.trades.map(z => ({t: z[0], p: z[1], q: z[2], n: z[1] * z[2], s: z[3]}))); if(e.rp) e.rp(); } }); }
    e.seen = Date.now(); e.rp = a.repaint; if(!e.ws && (!e.started || e.st === 'closed') && Date.now() - (e.tried || 0) > 5000){ e.started = true; e.tried = Date.now(); ofConnect(e, src); }
    if(!OF._gc) OF._gc = setInterval(() => { Object.keys(OF).forEach(k => { const z = OF[k]; if(k !== '_gc' && z && z.ws && Date.now() - z.seen > 30000){ try{ z.ws.close(); }catch(x){} } }); }, 15000);
    const step = d[1].t - d[0].t, t0 = d[0].t + Math.max(0, i0) * step, tEnd = d[d.length - 1].t + step; let lo = Infinity, hi = -Infinity; for(let i = Math.max(0, i0); i <= Math.min(i1, d.length - 1); i++){ lo = Math.min(lo, d[i].l); hi = Math.max(hi, d[i].h); }
    const pb = Math.max((hi - lo) / 55, d[d.length - 1].c * 0.00015), B = new Map();
    for(let k = e.tr.length - 1; k >= 0; k--){ const z = e.tr[k]; if(z.t < t0) { if(z.t < t0 - step) break; continue; } if(z.t >= tEnd) continue; const idx = Math.floor((z.t - d[0].t) / step), key = idx + '|' + Math.round(z.p / pb) + '|' + z.s; let b = B.get(key); if(!b){ b = {i: idx, s: z.s, n: 0, q: 0, pn: 0}; B.set(key, b); } b.n += z.n; b.q += z.q; b.pn += z.p * z.n; }
    const L = []; let mx = 0; B.forEach(b => { if(b.n >= cf.min){ b.p = b.pn / b.n; L.push(b); if(b.n > mx) mx = b.n; } }); L.sort((u, v) => v.n - u.n);
    L.forEach(b => { const x = X(b.i), y = Y(b.p); if(x < -30 || x > g.pw + 30 || y < g.mT - 30 || y > g.mB + 30) return; const cap = Math.max(10, Math.min(34, g.w * 1.9)) * cf.scale, r = Math.max(4, Math.min(cap, (4 + cap * Math.sqrt(b.n / mx)) * .9)), col = b.s > 0 ? cf.buy : cf.sell;
      c.globalAlpha = cf.op; c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill(); c.globalAlpha = Math.min(1, cf.op + .3); c.strokeStyle = col; c.lineWidth = 1; c.stroke(); c.globalAlpha = 1;
      if(cf.lab && r >= 11){ c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + Math.max(8, Math.min(12, r * .6)) + 'px system-ui,sans-serif'; c.fillText((b.s > 0 ? '+' : '-') + ofFmt(b.q), x, y + .5); } });
    c.textAlign = 'right'; c.textBaseline = 'top'; c.font = '600 10px system-ui,sans-serif'; c.fillStyle = e.st === 'live' ? 'rgba(46,189,133,.95)' : 'rgba(200,200,210,.7)';
    c.fillText('● Order flow ' + (e.st === 'live' ? 'live' : e.st) + ' · ' + src.fam + ' · $' + (cf.min >= 1e6 ? cf.min / 1e6 + 'M' : cf.min / 1e3 + 'K') + '+ trades' + (e.rec ? ' · history on' : ''), g.pw - 8, g.mT + 8);
    c.restore(); },
  settings: p => { const cf = ofCfg(), rp = () => { try{ window.TTM_REPAINT(); }catch(x){} }, set = (k, v) => { const u = LSX().ls('ofcfg', {}) || {}; u[k] = v; LSX().lsSet('ofcfg', u); rp(); };
    const draw = () => { const c2 = ofCfg(), mins = [[25000, '$25K'], [50000, '$50K'], [100000, '$100K'], [250000, '$250K'], [500000, '$500K'], [1000000, '$1M']], sc = [[0.7, 'Small'], [1, 'Medium'], [1.4, 'Large']], btn = (on, a, t) => '<button type="button" ' + a + ' style="margin:2px 4px 2px 0;padding:5px 10px;border-radius:8px;border:1px solid ' + (on ? '#dba118' : '#3a3a42') + ';background:' + (on ? '#dba118' : '#1c1c21') + ';color:' + (on ? '#111' : '#d6d6dc') + ';font-weight:' + (on ? 800 : 500) + ';cursor:pointer">' + t + '</button>';
      p.innerHTML = '<b style="color:#dba118;font-size:13px">Order flow bubbles</b><div style="font-size:11px;color:#8b8f9a;margin:4px 0 8px">Live big trades from Bybit or Binance, matched to the chart source. Green = buyers hit the ask, red = sellers hit the bid. Bubbles build while this chart is open, plus the latest trades when it loads.</div>'
        + '<div style="font-size:12px;margin:6px 0 2px"><b>Show trades over</b></div>' + mins.map(m => btn(c2.min === m[0], 'data-min="' + m[0] + '"', m[1])).join('')
        + '<div style="font-size:12px;margin:8px 0 2px"><b>Bubble size</b></div>' + sc.map(m => btn(c2.scale === m[0], 'data-sc="' + m[0] + '"', m[1])).join('')
        + '<div style="display:flex;gap:12px;align-items:center;margin:10px 0"><label style="font-size:12px"><input type="checkbox" data-lab="1"' + (c2.lab ? ' checked' : '') + '> Show sizes</label><label style="font-size:12px">Buy <input type="color" data-col="buy" value="' + c2.buy + '" style="width:34px;height:24px;padding:0;border:0;background:none;vertical-align:middle"></label><label style="font-size:12px">Sell <input type="color" data-col="sell" value="' + c2.sell + '" style="width:34px;height:24px;padding:0;border:0;background:none;vertical-align:middle"></label></div>'
        + '<div style="font-size:11px;color:#8b8f9a;margin-bottom:8px">Educational context only. Big prints show activity, not what price will do next.</div><button type="button" data-done="1" style="padding:6px 14px;border-radius:8px;border:1px solid #dba118;background:#dba118;color:#111;font-weight:800;cursor:pointer">Done</button>'; };
    draw(); p.onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.dataset.done){ p.remove(); return; } if(b.dataset.min){ set('min', +b.dataset.min); draw(); } else if(b.dataset.sc){ set('scale', +b.dataset.sc); draw(); } };
    p.onchange = p.oninput = e => { const t = e.target; if(t.dataset.lab) set('lab', t.checked); else if(t.dataset.col) set(t.dataset.col, t.value); }; }});

/* 18. Order book heatmap (TTM): live resting orders from Bybit's public order book (1000 levels), drawn as horizontal lines behind the candles.
   Brighter = more size waiting at that price. Builds while the chart is open. Optional wall lines and a small bid / ask ladder. */
const OB = {};
const obCfg = () => Object.assign({mode: 'both', gain: 1, ladder: false, wall: 500000}, (LSX().ls('obcfg', {}) || {}));
const obSrc = S => { const ex = String(S.ex || ''), perp = /perp/.test(ex), bn = /^binance_/.test(ex), ok = /^(bybit|binance)_/.test(ex); return {ok, bn, perp, pair: String(S.sym).toUpperCase() + 'USDT', key: 'ob' + (bn ? 'b' : 'y') + (perp ? 'p' : 's') + ':' + S.sym}; };
const obNice = x => { const e = Math.pow(10, Math.floor(Math.log10(x))), m = x / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; };
function obConnect(e, src){
  e.st = 'connecting'; let ws; try{ ws = new WebSocket('wss://stream.bybit.com/v5/public/' + (src.perp ? 'linear' : 'spot')); }catch(x){ e.st = 'closed'; return; }
  e.ws = ws;
  ws.onopen = () => { e.st = 'live'; ws.send(JSON.stringify({op: 'subscribe', args: ['orderbook.1000.' + src.pair]})); e.ping = setInterval(() => { try{ ws.send(JSON.stringify({op: 'ping'})); }catch(x){} }, 20000); };
  ws.onmessage = m => { let j; try{ j = JSON.parse(m.data); }catch(x){ return; } if(!j || !j.data || !/^orderbook/.test(j.topic || '')) return; const dd = j.data;
    if(j.type === 'snapshot'){ e.b = new Map(); e.a = new Map(); }
    if(!e.b) return; (dd.b || []).forEach(z => { const p = +z[0], q = +z[1]; if(q > 0) e.b.set(p, q); else e.b.delete(p); }); (dd.a || []).forEach(z => { const p = +z[0], q = +z[1]; if(q > 0) e.a.set(p, q); else e.a.delete(p); });
    e.upd = Date.now(); };
  ws.onclose = () => { clearInterval(e.ping); e.st = 'closed'; if(e.ws === ws) e.ws = null; if(Date.now() - e.seen < 30000) setTimeout(() => { if(!e.ws && Date.now() - e.seen < 30000) obConnect(e, src); }, 3000); };
  ws.onerror = () => { try{ ws.close(); }catch(x){} };
}
function obBest(e){ let bb = 0, ba = Infinity; if(e.b) e.b.forEach((q, p) => { if(p > bb) bb = p; }); if(e.a) e.a.forEach((q, p) => { if(p < ba) ba = p; }); return {bb, ba}; }
function obSample(e){
  if(!e.histDone) return;
  if(!e.b || !e.a || !e.b.size || !e.a.size) return; const {bb, ba} = obBest(e); if(!bb || !isFinite(ba)) return; const mid = (bb + ba) / 2; if(!e.step) e.step = obNice(mid * 0.00003);
  const M = new Map(), add = (q, p) => { const n = p * q; if(n < 1500) return; const k = Math.round(p / e.step); M.set(k, (M.get(k) || 0) + n); }; e.b.forEach(add); e.a.forEach(add);
  const ids = new Int32Array(M.size), v = new Float32Array(M.size); let i = 0; M.forEach((n, k) => { ids[i] = k; v[i] = n; i++; }); e.sl.push({t: Date.now(), ids, v}); if(e.sl.length > 14000) e.sl.splice(0, 1000);
}
function obHist(e, S, since){
  return recGet(S, since ? 1 : 24, since).then(j => { if(j && j.slices && j.slices.length){ if(j.step){ if(e.step && e.step !== j.step) e.sl = []; e.step = j.step; } const first = e.sl.length ? e.sl[0].t : Infinity, last = e.sl.length ? e.sl[e.sl.length - 1].t : 0, H = j.slices.map(z => ({t: z[0], ids: Int32Array.from(z[1]), v: Float32Array.from(z[2], x => x * 100)}));
      if(since) e.sl = e.sl.concat(H.filter(z => z.t > last)); else { e.sl = H.filter(z => z.t < first).concat(e.sl); e.rec = true; } e.recAt = Date.now(); if(e.rp) try{ e.rp(); }catch(x){} } e.histDone = true; });
}
function obStart(a, src){
  let e = OB[src.key]; if(!e){ e = OB[src.key] = {sl: [], st: 'connecting', ws: null, seen: 0, step: 0, b: null, a: null}; obHist(e, a.S).then(() => { if(src.bn && !e.rec){ e.st = 'needs recorder'; } }); setTimeout(() => { e.histDone = true; }, 6000); }
  e.seen = Date.now(); e.rp = a.repaint;
  if(src.bn){ if(e.rec){ e.st = 'recorded'; if(!e.iv) e.iv = setInterval(() => { if(Date.now() - e.seen > 30000) return; const last = e.sl.length ? e.sl[e.sl.length - 1].t : 0; obHist(e, a.S, last); }, 10000); } return e; }
  if(!e.ws && (!e.started || e.st === 'closed') && Date.now() - (e.tried || 0) > 5000){ e.started = true; e.tried = Date.now(); obConnect(e, src); }
  if(!e.iv) e.iv = setInterval(() => { if(Date.now() - e.seen > 30000){ if(e.ws){ try{ e.ws.close(); }catch(x){} } return; } obSample(e); if(e.rp) try{ e.rp(); }catch(x){} }, 3000);
  return e;
}
const obCol = v => { const t = Math.max(0, Math.min(1, v)), r = Math.round(20 + 235 * t * t), g2 = Math.round(70 + 185 * Math.pow(t, 1.4)), b = Math.round(170 + 85 * t); return 'rgba(' + r + ',' + g2 + ',' + b + ',' + (0.18 + 0.72 * t).toFixed(2) + ')'; };
const obK = n => n >= 1e6 ? (n / 1e6).toFixed(n >= 1e7 ? 0 : 1) + 'M' : Math.round(n / 1e3) + 'K';
push({id: 'obheat', name: 'Order book heatmap (TTM)', pane: 'overlay', calc: () => null, gate: () => !!(window.ttmCan && window.ttmCan('c:lensflow')),
  under: a => { const {c, g, X, Y, d, i0, i1, S} = a; if(!d || d.length < 2) return; const src = obSrc(S); if(!src.ok) return; const e = obStart(a, src), cf = obCfg(); if(cf.mode === 'walls' || !e.step || !e.sl.length) return;
    const step = d[1].t - d[0].t, tA = d[0].t + Math.max(0, i0 - 1) * step, tB = d[d.length - 1].t + step, cols = new Map(), all = [];
    for(let k = e.sl.length - 1; k >= 0; k--){ const z = e.sl[k]; if(z.t < tA) break; if(z.t > tB) continue; const px = Math.floor(X((z.t - d[0].t) / step) / 2); let m = cols.get(px); if(!m){ m = new Map(); cols.set(px, m); } for(let i = 0; i < z.ids.length; i++){ const id = z.ids[i], v = z.v[i], o = m.get(id); if(o == null || v > o) m.set(id, v); } }
    cols.forEach(m => m.forEach(v => { if(all.length < 20000) all.push(v); })); if(!all.length) return; all.sort((u, w) => u - w); const ref = Math.max(all[Math.floor(all.length * 0.96)] || 1, 5000) / cf.gain;
    c.save(); cols.forEach((m, px) => { const x = px * 2; m.forEach((v, id) => { const y1 = Y((id + 0.5) * e.step), y2 = Y((id - 0.5) * e.step); if(y2 < g.mT || y1 > g.mB) return; c.fillStyle = obCol(Math.pow(Math.min(1, v / ref), 0.7)); c.fillRect(x, y1, 2.5, Math.max(1.4, y2 - y1)); }); }); c.restore(); },
  over: a => { const {c, g, X, Y, d, S} = a; if(!d || d.length < 2) return; const src = obSrc(S); c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip();
    if(!src.ok){ c.font = '600 10px system-ui,sans-serif'; c.fillStyle = 'rgba(200,200,210,.7)'; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText('Order book heatmap needs a Bybit source', g.pw - 8, g.mT + 22); c.restore(); return; }
    const e = obStart(a, src), cf = obCfg(); c.font = '600 10px system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillStyle = e.st === 'live' ? 'rgba(90,170,255,.95)' : 'rgba(200,200,210,.7)';
    const hrs = e.sl.length > 1 ? (e.sl[e.sl.length - 1].t - e.sl[0].t) / 36e5 : 0; c.fillText('● Order book ' + (e.st === 'live' ? 'live' : e.st) + ' · ' + (src.bn ? 'Binance ' : 'Bybit ') + (src.perp ? 'perp' : 'spot') + (hrs >= 0.05 ? ' · ' + (hrs >= 1 ? hrs.toFixed(1) + ' h' : Math.round(hrs * 60) + ' min') + ' of history' : '') + (e.rec ? ' (recorder)' : ''), g.pw - 8, g.mT + 22);
    if(src.bn && !e.rec){ c.fillStyle = 'rgba(200,200,210,.75)'; c.fillText('Binance order book history isn\'t available (Binance blocks the recorder). Use a Bybit source.', g.pw - 8, g.mT + 36); }
    else if(e.sl.length && e.step){ const L = e.sl[e.sl.length - 1]; let mn = Infinity, mxp = 0; for(let i = 0; i < L.ids.length; i++){ mn = Math.min(mn, L.ids[i]); mxp = Math.max(mxp, L.ids[i]); } const cov = (mxp - mn) * e.step, sc = S.sc, vis = sc && sc.hi > sc.lo && sc.lo > 0 ? sc.hi - sc.lo : 0; if(vis && cov / vis < 0.12){ c.fillStyle = 'rgba(200,200,210,.75)'; c.fillText('Exchanges only share orders near the price (about ' + '$' + obK(cov) + ' wide). Zoom in or use 1m to 1h to see them.', g.pw - 8, g.mT + 36); } }
    if(e.b && e.a && e.b.size && e.a.size){ const mid = obBest(e); const mk = (M, side) => { const G = new Map(); M.forEach((q, p) => { const k = Math.round(p / (e.step || 1)); const o = G.get(k) || {n: 0, q: 0, pn: 0}; o.n += p * q; o.q += q; o.pn += p * q * p; G.set(k, o); }); return Array.from(G.values()).filter(o => o.n >= cf.wall).sort((u, w) => w.n - u.n).slice(0, 3).map(o => ({n: o.n, q: o.q, side})); };
      if(cf.mode !== 'heat'){ const lby = []; [].concat(mk(e.b, 1), mk(e.a, -1)).forEach(w => { const pr = w.n / w.q, y = Y(pr); if(y < g.mT || y > g.mB) return; const col = w.side > 0 ? '46,189,133' : '246,70,93'; c.strokeStyle = 'rgba(' + col + ',.85)'; c.lineWidth = 1.4; c.setLineDash([8, 4]); c.beginPath(); c.moveTo(0, y); c.lineTo(g.pw, y); c.stroke(); c.setLineDash([]); if(lby.some(v => Math.abs(v - y) < 17)) return; lby.push(y); const t = (w.side > 0 ? 'BID ' : 'ASK ') + '$' + obK(w.n); c.font = '700 10px system-ui,sans-serif'; const tw = c.measureText(t).width + 10; c.fillStyle = 'rgba(' + col + ',.95)'; c.fillRect(g.pw - 150 - tw, y - 8, tw, 16); c.fillStyle = '#0b0b0d'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, g.pw - 150 - tw / 2, y + .5); }); }
      if(cf.ladder){ const bids = Array.from(e.b.entries()).sort((u, w) => w[0] - u[0]).slice(0, 7), asks = Array.from(e.a.entries()).sort((u, w) => u[0] - w[0]).slice(0, 7), mx = Math.max.apply(null, bids.concat(asks).map(z => z[1])) || 1, x0 = 10, y0 = g.mT + 120, rh = 15, W = 150;
        c.fillStyle = 'rgba(10,10,13,.78)'; c.fillRect(x0 - 4, y0 - 4, W + 8, rh * 15 + 8); c.font = '600 10px system-ui,sans-serif'; c.textBaseline = 'middle';
        asks.slice().reverse().concat([null], bids).forEach((z, i) => { const y = y0 + i * rh; if(!z){ c.fillStyle = '#8b8f9a'; c.textAlign = 'center'; c.fillText('spread ' + (mid.ba - mid.bb).toFixed(mid.ba < 10 ? 4 : 1), x0 + W / 2, y + rh / 2); return; } const isA = i < asks.length, col = isA ? '246,70,93' : '46,189,133'; c.fillStyle = 'rgba(' + col + ',.28)'; c.fillRect(x0 + W - W * z[1] / mx, y + 1, W * z[1] / mx, rh - 2); c.fillStyle = '#e8e8ec'; c.textAlign = 'left'; c.fillText(z[0] < 10 ? z[0].toFixed(4) : z[0].toFixed(1), x0 + 3, y + rh / 2); c.textAlign = 'right'; c.fillText(z[1] >= 100 ? Math.round(z[1]) : z[1].toFixed(2), x0 + W - 3, y + rh / 2); }); } }
    c.restore(); },
  settings: p => { const rp = () => { try{ window.TTM_REPAINT(); }catch(x){} }, set = (k, v) => { const u = LSX().ls('obcfg', {}) || {}; u[k] = v; LSX().lsSet('obcfg', u); rp(); };
    const draw = () => { const c2 = obCfg(), btn = (on, a2, t) => '<button type="button" ' + a2 + ' style="margin:2px 4px 2px 0;padding:5px 10px;border-radius:8px;border:1px solid ' + (on ? '#dba118' : '#3a3a42') + ';background:' + (on ? '#dba118' : '#1c1c21') + ';color:' + (on ? '#111' : '#d6d6dc') + ';font-weight:' + (on ? 800 : 500) + ';cursor:pointer">' + t + '</button>';
      p.innerHTML = '<b style="color:#dba118;font-size:13px">Order book heatmap</b><div style="font-size:11px;color:#8b8f9a;margin:4px 0 8px">Live resting orders from Bybit (1000 levels each side). Brighter lines = more size waiting at that price. Needs a Bybit source. It builds while this chart is open, so it starts empty. Orders can be pulled at any moment, so walls are context, not a promise.</div>'
        + '<div style="font-size:12px;margin:6px 0 2px"><b>Show</b></div>' + [['both', 'Heatmap + walls'], ['heat', 'Heatmap only'], ['walls', 'Walls only']].map(m => btn(c2.mode === m[0], 'data-mode="' + m[0] + '"', m[1])).join('')
        + '<div style="font-size:12px;margin:8px 0 2px"><b>Brightness</b></div>' + [[0.6, 'Low'], [1, 'Medium'], [1.8, 'High'], [3, 'Max']].map(m => btn(c2.gain === m[0], 'data-gain="' + m[0] + '"', m[1])).join('')
        + '<div style="font-size:12px;margin:8px 0 2px"><b>Wall lines for orders over</b></div>' + [[250000, '$250K'], [500000, '$500K'], [1000000, '$1M'], [2500000, '$2.5M']].map(m => btn(c2.wall === m[0], 'data-wall="' + m[0] + '"', m[1])).join('')
        + '<div style="margin:10px 0"><label style="font-size:12px"><input type="checkbox" data-lad="1"' + (c2.ladder ? ' checked' : '') + '> Show bid / ask ladder</label></div><button type="button" data-done="1" style="padding:6px 14px;border-radius:8px;border:1px solid #dba118;background:#dba118;color:#111;font-weight:800;cursor:pointer">Done</button>'; };
    draw(); p.onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.dataset.done){ p.remove(); return; } if(b.dataset.mode){ set('mode', b.dataset.mode); draw(); } else if(b.dataset.gain){ set('gain', +b.dataset.gain); draw(); } else if(b.dataset.wall){ set('wall', +b.dataset.wall); draw(); } };
    p.onchange = e => { const t = e.target; if(t.dataset.lad) set('ladder', t.checked); }; }});

/* 19. Liquidation heatmap (TTM, modelled): TTM's own liquidation heatmap drawn on the chart, behind the candles.
   Colour = leverage tier (10x/25x/50x/100x) or classic heat; hover shows the cumulative dollars to that price.
   Modelled from open interest and candles for BTC and ETH, not real position data. */
const LQ = {t: 0, d: null, busy: false, err: ''}, LQT = [10, 25, 50, 100], LQC = {2: [226, 232, 240], 3: [244, 114, 182], 5: [163, 230, 53], 10: [125, 211, 252], 25: [129, 140, 248], 50: [250, 204, 21], 100: [251, 146, 60]};
function lqLoad(a){ if(LQ.busy || (LQ.t && Date.now() - LQ.t < 300000)) return; LQ.busy = true; fetch('../liq_heatmap_data.json?t=' + Math.floor(Date.now() / 300000)).then(r => { if(!r.ok) throw r.status; return r.json(); }).then(j => { LQ.d = j; LQ.err = ''; LQ.t = Date.now(); LQ.busy = false; try{ a.repaint(); }catch(x){} }).catch(x => { LQ.err = String(x); LQ.t = Date.now(); LQ.busy = false; try{ a.repaint(); }catch(y){} }); }
const lqUsd = v => v >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? '$' + (v / 1e6).toFixed(2) + 'M' : v >= 1e3 ? '$' + Math.round(v / 1e3) + 'K' : '$' + Math.round(v);
const lqCfg = () => Object.assign({view: 'nh', win: '1w', col: 'lev', gain: 1, hist: false, bars: true, lines: true}, (LSX().ls('lqcfg', {}) || {}));
const LQV = {nh: ['1w', 'htf'], h: ['htf'], n: null, all: ['1d', '1w', '1m', 'htf']}, LQN = {'1h': '1H', '4h': '4H', '8h': '8H', '12h': '12H', '1d': '1D', '1w': '1W', '1m': '1M', htf: 'All levels'};
const lqZone = a => { const {g, X, d} = a, xl = X(d.length - 1) + g.w / 2, fr = g.pw - xl; return fr >= 90 ? {x0: xl, wd: Math.min(fr - 6, 330), ext: true} : {x0: g.pw - 150, wd: 150, ext: false}; };
function lqMerge(b, H){ const N = (b.maps && b.maps['1m']) || b.map, M = {tiers: H.tiers, long: H.long.map(r => r.slice()), short: H.short.map(r => r.slice())}; if(!N || !H.older_than_days) return M; for(let i = 0; i < b.nb; i++){ const j = Math.floor((b.lo + (i + 0.5) * b.step - H.lo) / H.step); if(j < 0 || j >= H.nb) continue; N.tiers.forEach((t, k) => { const q = H.tiers.indexOf(t); if(q < 0) return; M.long[q][j] += N.long[k][i] || 0; M.short[q][j] += N.short[k][i] || 0; }); } return M; }
function lqProf(b, w){ const H = w === 'htf' ? b.htf : null; if(w === 'htf' && !H) return null; const M = H ? lqMerge(b, H) : (b.maps && b.maps[w]) || b.map, nb = H ? H.nb : b.nb, lo = H ? H.lo : b.lo, st = H ? H.step : b.step, L = new Array(nb).fill(0), Sh = new Array(nb).fill(0), T = []; let mx = 0; for(let i = 0; i < nb; i++){ T[i] = M.tiers.map((t, k) => ((M.long[k][i] || 0) + (M.short[k][i] || 0)) * 1e6); for(let k = 0; k < M.tiers.length; k++){ L[i] += (M.long[k][i] || 0) * 1e6; Sh[i] += (M.short[k][i] || 0) * 1e6; } mx = Math.max(mx, L[i] + Sh[i]); } return {w, M, L, Sh, T, mx, lo, st, nb}; }
function lqViews(a, b){ const cf = lqCfg(), ws = LQV[cf.view] || [cf.win]; return ws.map(w => lqProf(b, w)).filter(Boolean); }
function lqTier(M, i){ let tot = 0, r = 0, g2 = 0, bl = 0; for(let k = 0; k < M.tiers.length; k++){ const v = (M.long[k][i] || 0) + (M.short[k][i] || 0), c = LQC[M.tiers[k]] || [200, 200, 200]; tot += v; r += c[0] * v; g2 += c[1] * v; bl += c[2] * v; } return tot > 0 ? [r / tot, g2 / tot, bl / tot] : [150, 120, 220]; }
function lqHeat(v){ const st = [[0, 60, 20, 120], [.25, 40, 110, 190], [.5, 40, 190, 150], [.75, 170, 220, 60], [1, 255, 235, 90]]; v = Math.max(0, Math.min(1, v)); for(let k = 1; k < st.length; k++) if(v <= st[k][0]){ const p = st[k - 1], q = st[k], f = (v - p[0]) / (q[0] - p[0]); return [p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, p[3] + (q[3] - p[3]) * f]; } return [255, 235, 90]; }
push({id: 'liqlv', name: 'Liquidation levels (TTM, modelled)', pane: 'overlay', calc: () => null, gate: () => { if(!(window.ttmCan && window.ttmCan('c:lensflow'))) return false; let y = ''; try{ y = String(window.TTM_S().sym || '').toUpperCase(); }catch(e){} return LQ.d ? !!LQ.d[y] : ['BTC', 'ETH', 'SOL', 'XRP', 'DOGE'].indexOf(y) >= 0; },
  under: a => { const {c, g, X, Y, d, S} = a; lqLoad(a); const sym = String(S.sym || '').toUpperCase(), b = LQ.d && LQ.d[sym]; if(!b || d.length < 2) return; const cf = lqCfg(), Z = lqZone(a), gain = [0.6, 1, 1.6][cf.gain] || 1, pvs = lqViews(a, b), pv = pvs.find(v => v.w !== 'htf') || pvs[0];
    c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip();
    if(cf.hist){ const step = d[1].t - d[0].t, span = Math.max(1, a.i1 - a.i0) * step / 36e5, w = span <= 2 ? '1h' : span <= 6 ? '4h' : span <= 10 ? '8h' : span <= 18 ? '12h' : span <= 48 ? '1d' : span <= 240 ? '1w' : '1m', W = (b.w && b.w[w]) || {cols: b.cols, times: b.times, max_usd: b.max_usd}, M = (b.maps && b.maps[w]) || b.map, nc = W.cols.length, tcol = []; const xlim = Z.ext ? Z.x0 : g.pw;
      for(let cI = 0; cI < nc; cI++){ const t0 = W.times[cI], t1 = cI + 1 < nc ? W.times[cI + 1] : t0 + (nc > 1 ? W.times[1] - W.times[0] : step), x0 = X((t0 - d[0].t) / step - 0.5), x1 = Math.min(xlim, X((t1 - d[0].t) / step - 0.5)); if(x1 < 0 || x0 > xlim) continue; const col = W.cols[cI];
        for(let bi = 0; bi < b.nb; bi++){ const v = parseInt(col.substr(bi * 2, 2), 16) / 255; if(v <= 0.03) continue; const y2 = Y(b.lo + bi * b.step), y1 = Y(b.lo + (bi + 1) * b.step); if(y2 < g.mT || y1 > g.mB) continue; const q = Math.min(1, Math.pow(v, 0.7) * gain), rgb = cf.col === 'lev' ? (tcol[bi] || (tcol[bi] = lqTier(M, bi))) : lqHeat(q); c.fillStyle = 'rgba(' + (rgb[0] | 0) + ',' + (rgb[1] | 0) + ',' + (rgb[2] | 0) + ',' + (0.06 + 0.5 * q).toFixed(2) + ')'; c.fillRect(x0, y1, Math.max(1, x1 - x0 + 0.6), Math.max(1.2, y2 - y1 + 0.6)); } } }
    /* soft tint across the free space right of the candles, from the middle view */
    if(pv && pv.mx){ for(let i = 0; i < pv.nb; i++){ const tot = pv.L[i] + pv.Sh[i]; if(tot <= 0) continue; const y2 = Y(pv.lo + i * pv.st), y1 = Y(pv.lo + (i + 1) * pv.st); if(y2 < g.mT || y1 > g.mB) continue; const q = Math.min(1, Math.pow(tot / pv.mx, 0.7) * gain), rgb = cf.col === 'lev' ? lqTier(pv.M, i) : lqHeat(q); c.fillStyle = 'rgba(' + (rgb[0] | 0) + ',' + (rgb[1] | 0) + ',' + (rgb[2] | 0) + ',' + (0.05 + 0.2 * q).toFixed(2) + ')'; c.fillRect(Z.x0, y1, g.pw - Z.x0, Math.max(1.2, y2 - y1 + 0.6)); } }
    c.restore(); },
  over: a => { const {c, g, Y, d, S} = a; lqLoad(a); const sym = String(S.sym || '').toUpperCase(); c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip(); c.font = '600 11px system-ui,sans-serif'; c.textAlign = 'right';
    const note = (t, col) => { const w = c.measureText(t).width + 10; c.fillStyle = 'rgba(10,10,13,.78)'; c.fillRect(g.pw - 8 - w, g.mB - 24, w, 16); c.fillStyle = col || 'rgba(200,200,210,.9)'; c.textBaseline = 'middle'; c.fillText(t, g.pw - 13, g.mB - 16); };
    const b = LQ.d && LQ.d[sym];
    if(!b || d.length < 2){ note(LQ.err ? (LQ.err === '403' || LQ.err === '401' ? 'Liquidation levels need Market Pulse access' : 'Liquidation levels are not available right now') : (LQ.d ? 'Liquidation levels are not available for this token' : 'Loading liquidation levels…')); c.restore(); return; }
    const cf = lqCfg(), Z = lqZone(a), V = lqViews(a, b), n = V.length, cw = Z.wd / Math.max(1, n), px = d[d.length - 1].c, pri = V.find(v => v.w !== 'htf') || V[0]; if(!n){ note('All-levels data builds on the next data update'); c.restore(); return; } V.forEach(v => { v.cb = Math.floor((px - v.lo) / v.st); });
    const priceAt = yy => { let pl = Math.min.apply(null, V.map(v => v.lo)), ph2 = Math.max.apply(null, V.map(v => v.lo + v.nb * v.st)); for(let it = 0; it < 40; it++){ const m = (pl + ph2) / 2; if(Y(m) > yy) pl = m; else ph2 = m; } return (pl + ph2) / 2; };
    /* one stacked-by-leverage profile per view, side by side */
    V.forEach((v, vi) => { const xr = g.pw - (n - 1 - vi) * cw, wmax = cw - 6; if(cf.bars && v.mx){ for(let i = 0; i < v.nb; i++){ const tot = v.L[i] + v.Sh[i]; if(tot <= 0) continue; const y1 = Y(v.lo + (i + 1) * v.st), y2 = Y(v.lo + i * v.st), h = Math.max(1.6, y2 - y1); if(y2 < g.mT || y1 > g.mB) continue; let x = xr; for(let k = 0; k < v.M.tiers.length; k++){ const wv = wmax * v.T[i][k] / v.mx; if(wv <= 0) continue; const cc = LQC[v.M.tiers[k]] || [200, 200, 200]; c.fillStyle = 'rgba(' + cc[0] + ',' + cc[1] + ',' + cc[2] + ',.88)'; c.fillRect(x - wv, y1, wv, h); x -= wv; } }
      } const hd = LQN[v.w] || v.w, tw = c.measureText(hd).width + 12; c.fillStyle = 'rgba(10,10,13,.82)'; c.fillRect(xr - cw / 2 - tw / 2, g.mT + 4, tw, 17); c.fillStyle = '#dba118'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(hd, xr - cw / 2, g.mT + 13); if(vi > 0){ c.strokeStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(xr - cw, g.mT); c.lineTo(xr - cw, g.mB); c.stroke(); } });
    /* biggest clusters (from the middle view): dashed line across the free space only, labelled with price and dollars */
    if(pri.mx && cf.lines){ const top = (A2, side) => { const o = []; for(let i = 1; i < pri.nb - 1; i++){ if(A2[i] > 0.3 * pri.mx && A2[i] >= A2[i - 1] && A2[i] >= A2[i + 1]) o.push({i, v: A2[i], side}); } return o.sort((u, w) => w.v - u.v).slice(0, 2); }; const lby = [];
      [].concat(top(pri.L, 1), top(pri.Sh, -1)).forEach(z => { const y = Y(pri.lo + (z.i + 0.5) * pri.st); if(y < g.mT + 24 || y > g.mB) return; const col = z.side > 0 ? '229,83,75' : '45,212,164'; c.strokeStyle = 'rgba(' + col + ',.85)'; c.lineWidth = 1.2; c.setLineDash([3, 4]); c.beginPath(); c.moveTo(Z.x0, y); c.lineTo(g.pw, y); c.stroke(); c.setLineDash([]); if(lby.some(q => Math.abs(q - y) < 22)) return; lby.push(y); c.font = '700 12px system-ui,sans-serif'; const pr = pri.lo + (z.i + 0.5) * pri.st, t = (z.side > 0 ? 'LONGS ' : 'SHORTS ') + Math.round(pr).toLocaleString() + ' · ' + lqUsd(z.v), w = c.measureText(t).width + 12; c.fillStyle = 'rgba(' + col + ',.97)'; c.fillRect(Z.x0 + 4, y - 10, w, 20); c.fillStyle = '#0b0b0d'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(t, Z.x0 + 10, y + .5); c.textAlign = 'right'; }); }
    c.font = '600 11px system-ui,sans-serif'; const ut = Array.from(new Set([].concat.apply([], V.map(v => v.M.tiers)))).sort((u, w) => u - w), lg = cf.col === 'lev' ? ut.map(t => [t + 'x', LQC[t] || [200, 200, 200]]) : [['low', lqHeat(0.15)], ['high', lqHeat(1)]]; let lx = g.pw - 13; c.textBaseline = 'middle'; c.textAlign = 'right'; for(let k = lg.length - 1; k >= 0; k--){ const t = lg[k][0], w = c.measureText(t).width; c.fillStyle = 'rgba(210,210,220,.9)'; c.fillText(t, lx, g.mB - 40); lx -= w + 4; const cc = lg[k][1]; c.fillStyle = 'rgb(' + (cc[0] | 0) + ',' + (cc[1] | 0) + ',' + (cc[2] | 0) + ')'; c.fillRect(lx - 9, g.mB - 45, 9, 9); lx -= 16; }
    const gen = (LQ.d && LQ.d.generated_at) || ''; note('Liquidation levels · modelled, not real positions' + (gen ? ' · ' + new Date(gen).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'}) : ''));
    /* hover (only in the free space, so the candles stay clear): dollars at that level and cumulative from the current price, per view */
    const cr = S.cross; if(cr && cr.x >= Z.x0 && cr.x <= g.pw && cr.y >= g.mT && cr.y <= g.mB){ const p = priceAt(cr.y), ln = [['Price ' + Math.round(p).toLocaleString() + (p > px ? '  (above price: shorts)' : '  (below price: longs)'), '#dba118']];
      V.forEach(v => { const bi = Math.floor((p - v.lo) / v.st); if(bi < 0 || bi >= v.nb){ ln.push([(LQN[v.w] || v.w) + ':  outside this view', '#8b8f9a']); return; } const up = bi > v.cb, lo3 = up ? v.cb + 1 : bi, hi3 = up ? bi : v.cb; let cum = 0; for(let k = lo3; k <= hi3; k++) cum += up ? v.Sh[k] : v.L[k]; const nbn = Math.max(0, Math.round(0.0025 * p / v.st)); let atl = 0; for(let k = Math.max(0, bi - nbn); k <= Math.min(v.nb - 1, bi + nbn); k++) atl += v.L[k] + v.Sh[k]; ln.push([(LQN[v.w] || v.w) + ':  within 0.5% of price ' + lqUsd(atl) + '   cumulative ' + lqUsd(cum), up ? '#2dd4a4' : '#ff7b73']); });
      const bp = Math.floor((p - pri.lo) / pri.st); if(bp >= 0 && bp < pri.nb){ const up = bp > pri.cb, lo3 = up ? pri.cb + 1 : bp, hi3 = up ? bp : pri.cb, tc = pri.M.tiers.map(() => 0); for(let k = lo3; k <= hi3; k++) for(let q = 0; q < tc.length; q++) tc[q] += ((up ? pri.M.short[q][k] : pri.M.long[q][k]) || 0) * 1e6; ln.push([(LQN[pri.w] || pri.w) + ' by leverage: ' + pri.M.tiers.map((t2, q) => t2 + 'x ' + lqUsd(tc[q])).join('  '), '#c9c9d2']); }
      c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; const wd = Math.max.apply(null, ln.map(z => c.measureText(z[0]).width)) + 18, hh = 21 * ln.length + 8; let bx = cr.x - wd - 14, by = cr.y - hh / 2; if(bx < 4) bx = cr.x + 14; if(by + hh > g.mB) by = g.mB - hh - 4; if(by < g.mT) by = g.mT + 4;
      c.fillStyle = 'rgba(12,12,16,.95)'; c.strokeStyle = 'rgba(219,161,24,.75)'; c.lineWidth = 1; c.fillRect(bx, by, wd, hh); c.strokeRect(bx + .5, by + .5, wd, hh); ln.forEach((z, k) => { c.fillStyle = z[1]; c.fillText(z[0], bx + 9, by + 15 + k * 21); }); }
    c.restore(); },
  settings: p => { const rp = () => { try{ window.TTM_REPAINT(); }catch(x){} }, set = (k, v) => { const u = LSX().ls('lqcfg', {}) || {}; u[k] = v; LSX().lsSet('lqcfg', u); rp(); };
    const draw = () => { const c2 = lqCfg(), btn = (on, a2, t) => '<button type="button" ' + a2 + ' style="margin:2px 4px 2px 0;padding:5px 10px;border-radius:8px;border:1px solid ' + (on ? '#dba118' : '#3a3a42') + ';background:' + (on ? '#dba118' : '#1c1c21') + ';color:' + (on ? '#111' : '#d6d6dc') + ';font-weight:' + (on ? 800 : 500) + ';cursor:pointer">' + t + '</button>', chk = (k, t) => '<div><label style="font-size:12px"><input type="checkbox" data-k="' + k + '"' + (c2[k] ? ' checked' : '') + '> ' + t + '</label></div>';
      p.innerHTML = '<b style="color:#dba118;font-size:13px">Liquidation levels</b><div style="font-size:11px;color:#8b8f9a;margin:4px 0 8px">Shows only in the free space to the right of the current candle, so your candles stay clear. "All levels" adds up everything, the last 30 days in detail plus two years of older daily data, out to about 60% above and below price, so its cumulative total includes the near levels. Drag the price axis to zoom out and see them. Hover there for the dollars at a level and the cumulative total from the current price. TTM\'s own estimate for BTC, ETH, SOL, XRP and DOGE from open interest and candles, not real position data. If the space is too small, drag the chart left.</div>'
        + '<div style="font-size:12px;margin:6px 0 2px"><b>Views</b></div>' + btn(c2.view === 'nh', 'data-view="nh"', 'Near (1W) + all levels') + btn(c2.view === 'h', 'data-view="h"', 'All levels only') + btn(c2.view === 'n', 'data-view="n"', 'Near only') + btn(c2.view === 'all', 'data-view="all"', 'All four (1D · 1W · 1M · all levels)')
        + (c2.view === 'n' ? '<div style="font-size:12px;margin:8px 0 2px"><b>Near look-back</b></div>' + ['1h', '4h', '8h', '12h', '1d', '1w', '1m'].map(w => btn(c2.win === w, 'data-win="' + w + '"', LQN[w])).join('') : '')
        + '<div style="font-size:12px;margin:8px 0 2px"><b>Colour</b></div>' + btn(c2.col === 'lev', 'data-col="lev"', 'By leverage (10x 25x 50x 100x)') + btn(c2.col === 'heat', 'data-col="heat"', 'Classic heat')
        + '<div style="font-size:12px;margin:8px 0 2px"><b>Intensity</b></div>' + [['0', 'Low'], ['1', 'Medium'], ['2', 'High']].map(m => btn(String(c2.gain) === m[0], 'data-gain="' + m[0] + '"', m[1])).join('')
        + '<div style="margin:10px 0">' + chk('bars', 'Show the bars by leverage') + chk('lines', 'Draw lines at the biggest clusters') + chk('hist', 'Also show the history heatmap behind the candles') + '</div><button type="button" data-done="1" style="padding:6px 14px;border-radius:8px;border:1px solid #dba118;background:#dba118;color:#111;font-weight:800;cursor:pointer">Done</button>'; };
    draw(); p.onclick = e => { const b = e.target.closest('button'); if(!b) return; if(b.dataset.done){ p.remove(); return; } if(b.dataset.view){ set('view', b.dataset.view); draw(); } if(b.dataset.win){ set('win', b.dataset.win); draw(); } if(b.dataset.col){ set('col', b.dataset.col); draw(); } if(b.dataset.gain){ set('gain', Number(b.dataset.gain)); draw(); } }; p.onchange = e => { const t = e.target; if(t.dataset.k) set(t.dataset.k, t.checked); }; }});
/* 99. Economic events + Earnings (TTM): TradingView-style markers along the bottom of the chart. Click a marker for the details. Data: calendar_data.json (economic calendar) and tradfi_earnings_hist.json (US companies). */
const JB = (document.currentScript && document.currentScript.src) ? new URL('.', document.currentScript.src).href : './';
const JD = {}, jget = (n, a) => { const c = JD[n] || (JD[n] = {}); if(!c.v && !c.busy && !(c.t && Date.now() - c.t < 3e5)){ c.busy = 1; fetch(JB + n + '?_=' + Math.floor(Date.now() / 3600000)).then(r => r.ok ? r.json() : null).then(j => { c.v = j; }).catch(() => {}).then(() => { c.busy = 0; c.t = Date.now(); try{ a.repaint(); }catch(e){} }); } return c.v; };
const eH = s => String(s == null ? '' : s).replace(/[&<>"]/g, m => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[m]));
const FLG = {US: '🇺🇸', EU: '🇪🇺', UK: '🇬🇧', JP: '🇯🇵', AU: '🇦🇺', CA: '🇨🇦', CH: '🇨🇭', NZ: '🇳🇿', CN: '🇨🇳', DE: '🇩🇪', FR: '🇫🇷'};
const fmtT = ms => new Date(ms).toLocaleString('en-AU', {day: '2-digit', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false}).replace(',', ' ·');
const cluster = (pts, minGap) => { pts.sort((p, q) => p.x - q.x); const out = []; pts.forEach(p => { const l = out[out.length - 1]; if(l && p.x - l.x < minGap) l.items.push(p.it); else out.push({x: p.x, items: [p.it]}); }); return out; };
push({id: 'econ', name: 'Economic events: key releases (TTM)', pane: 'overlay', calc: () => null,
  over: a => { const {c, g, X, d, i0, i1, S} = a; if(d.length < 2) return; const j = jget('calendar_data.json', a); if(!j || !j.events) return; const step = d[1].t - d[0].t, y = g.mT + 15, now = Date.now(), pts = [];
    j.events.forEach(e => { if(!(e.impact === 'high' || (e.impact === 'medium' && e.country === 'US'))) return; const i = (e.ts * 1000 - d[0].t) / step; if(i < i0 - 1 || i > i1 + 1) return; pts.push({x: X(i), it: e}); });
    c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT + 6); c.clip(); c.font = '800 12px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    cluster(pts, 22).forEach(k => { const past = k.items.every(e => e.ts * 1000 < now), hi = k.items.some(e => e.impact === 'high'); const ec = hi ? '#e5534b' : '#e8a13a'; c.globalAlpha = past ? .35 : .6; c.strokeStyle = ec; c.lineWidth = 1.2; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(k.x, y + 10); c.lineTo(k.x, g.mB); c.stroke(); c.setLineDash([]); c.globalAlpha = past ? .6 : 1; c.fillStyle = ec; c.beginPath(); c.arc(k.x, y, 11, 0, 7); c.fill(); c.strokeStyle = '#0b0b0d'; c.lineWidth = 1.5; c.stroke(); c.fillStyle = '#fff'; c.fillText(k.items.length > 1 ? k.items.length : '!', k.x, y + .5); c.globalAlpha = 1;
      const evs = k.items.slice().sort((p, q) => p.ts - q.ts), html = '<div style="font-weight:700;font-size:14px;margin-bottom:8px">Economic events</div>' + evs.slice(0, 8).map(e => '<div style="border-top:1px solid #2a2b31;padding:8px 0"><div style="color:#8b8f9a;font-size:11px">' + fmtT(e.ts * 1000) + (e.impact === 'high' ? ' · <span style="color:#e5534b">high impact</span>' : '') + '</div><div style="font-weight:700;margin:3px 0 6px">' + (FLG[e.country] || '') + ' ' + eH(e.event) + '</div><div style="display:flex;gap:18px">' + [['Actual', e.actual], ['Forecast', e.forecast], ['Prior', e.previous]].map(q => '<span><small style="color:#8b8f9a;display:block">' + q[0] + '</small><b>' + eH(q[1] && q[1] !== '' ? q[1] : '—') + '</b></span>').join('') + '</div></div>').join('') + (evs.length > 8 ? '<div style="color:#8b8f9a;font-size:11px">+ ' + (evs.length - 8) + ' more</div>' : '') + '<div style="color:#8b8f9a;font-size:10px;margin-top:6px">Times are in your local time. Educational only, not financial advice.</div>';
      S.evR.push({x: k.x - 12, y: y - 12, w: 24, h: 24, html}); });
    const KEY = /FOMC|Fed |Federal Funds|CPI|Non.?Farm|NFP|GDP|ECB|BoE|BoJ|RBA|Powell|PCE|Interest Rate|Rate Decision/i, upc = j.events.filter(e => e.ts * 1000 > now && (e.impact === 'high' || (e.impact === 'medium' && e.country === 'US'))).sort((p, q) => p.ts - q.ts).slice(0, 30);
    if(upc.length){ const lab = '📅 Upcoming events (' + upc.length + ')'; c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(lab).width + 18, bx = g.pw - w - 10, by = g.mB - 64; c.fillStyle = 'rgba(20,20,23,.92)'; c.strokeStyle = '#e5534b'; c.lineWidth = 1; c.beginPath(); if(c.roundRect) c.roundRect(bx, by, w, 24, 8); else c.rect(bx, by, w, 24); c.fill(); c.stroke(); c.fillStyle = '#e8e8ea'; c.textAlign = 'left'; c.fillText(lab, bx + 9, by + 12.5);
      let day = ''; const html = '<div style="font-weight:700;font-size:14px;margin-bottom:6px">Upcoming key events</div><div style="color:#8b8f9a;font-size:11px;margin-bottom:6px">Gold edge = the big ones (Fed, CPI, jobs, GDP, central banks). Local time.</div>' + upc.map(e => { const dl = new Date(e.ts * 1000).toLocaleDateString('en-AU', {weekday: 'short', day: 'numeric', month: 'short'}), hd = dl !== day ? '<div style="margin:10px 0 2px;color:#dba118;font-weight:700;font-size:11px">' + dl + '</div>' : ''; day = dl; const key = KEY.test(e.event);
        return hd + '<div style="border-left:3px solid ' + (key ? '#dba118' : '#2a2b31') + ';padding:4px 8px;margin:3px 0;background:#0e0e11;border-radius:0 6px 6px 0"><div style="font-weight:' + (key ? 700 : 600) + '">' + (FLG[e.country] || '') + ' ' + eH(e.event) + '</div><div style="color:#8b8f9a;font-size:11px">' + new Date(e.ts * 1000).toLocaleTimeString('en-AU', {hour: '2-digit', minute: '2-digit', hour12: false}) + (e.forecast ? ' · forecast ' + eH(e.forecast) : '') + (e.previous ? ' · prior ' + eH(e.previous) : '') + '</div></div>'; }).join('') + '<div style="color:#8b8f9a;font-size:10px;margin-top:8px">Educational only, not financial advice.</div>';
      S.evR.push({x: bx, y: by, w, h: 24, html}); }
    c.restore(); }});
const eNorm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const eFind = (j, sym) => { if(!j || !j.s) return null; if(!j._m){ j._m = {}; Object.keys(j.s).forEach(k => { j._m[eNorm(k)] = j.s[k]; }); } return j._m[eNorm(sym)] || null; };
const eMs = (d, t) => Date.parse(d + (t === 'bmo' ? 'T13:30:00Z' : t === 'amc' ? 'T21:00:00Z' : 'T20:00:00Z'));
const eWhen = t => t === 'bmo' ? 'Before the market opens' : t === 'amc' ? 'After the market closes' : 'Time to be confirmed';
const eDay = d => new Date(d + 'T12:00:00Z').toLocaleDateString('en-AU', {weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC'});
const eTable = h => !h || !h.length ? '' : '<div style="margin-top:10px;font-weight:700">Prior results</div><table style="width:100%;border-collapse:collapse;margin-top:4px;font-size:11px"><tr style="color:#8b8f9a;text-align:left"><th style="padding:2px 0">Reported</th><th>EPS</th><th>Estimate</th><th>Surprise</th></tr>' + h.slice(0, 4).map(r => '<tr style="border-top:1px solid #2a2b31"><td style="padding:4px 0">' + eH(r.d) + (r.q ? '<br><small style="color:#8b8f9a">' + eH(r.q) + '</small>' : '') + '</td><td>' + (r.eps == null ? '—' : r.eps) + '</td><td>' + (r.est == null ? '—' : r.est) + '</td><td style="color:' + (r.surp == null ? '#8b8f9a' : r.surp >= 0 ? '#3fb97a' : '#e5534b') + '">' + (r.surp == null ? '—' : (r.surp >= 0 ? '+' : '') + r.surp + '%') + '</td></tr>').join('') + '</table>';
const eUpHtml = (sym, e, now) => { const n = it.n, days = Math.ceil((eMs(n.d, n.t) - now) / 864e5); return '<div style="font-weight:700;font-size:14px;margin-bottom:8px;color:#c040e0">Next earnings · ' + eH(sym) + '</div><div style="border-top:1px solid #2a2b31;padding-top:8px"><div style="font-weight:700">' + eDay(n.d) + '</div><div style="color:#8b8f9a;margin:2px 0 8px">' + eWhen(n.t) + (n.est ? ' · estimated date' : '') + (days >= 0 ? ' · in ' + days + ' day' + (days === 1 ? '' : 's') : '') + '</div>' + (n.q ? '<div>Period ending: <b>' + eH(n.q) + '</b></div>' : '') + (n.epsF != null ? '<div>EPS estimate: <b>' + n.epsF + '</b></div>' : '') + '</div>' + eTable(e.h); };
push({id: 'earn', name: 'Earnings: dates and results, US stocks (TTM)', pane: 'overlay', calc: () => null,
  over: a => { const {c, g, X, d, i0, i1, S} = a; if(d.length < 2 || S.ex !== 'stocks_us') return; const j = jget('tradfi_earnings_hist.json', a), e = eFind(j, S.sym); if(!e) return; const step = d[1].t - d[0].t, y = g.mT + 44, now = Date.now(), pts = [];
    (e.h || []).forEach(r => { const ms = eMs(r.d, 'amc'); let i = (ms - d[0].t) / step; i = step >= 864e5 ? Math.floor(i) : Math.round(i); if(i < i0 - 1 || i > i1 + 1) return; pts.push({x: X(i), it: {r, up: false}}); });
    if(e.n && e.n.d){ const ms = eMs(e.n.d, e.n.t); let i = (ms - d[0].t) / step; i = step >= 864e5 ? Math.floor(i) : Math.round(i); if(i >= i0 - 1 && i <= i1 + 1) pts.push({x: X(i), it: {n: e.n, up: true}}); }
    c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT + 6); c.clip(); c.font = '800 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    cluster(pts, 22).forEach(k => { const it = k.items[0], up = it.up;
      const r = it.r, col = up ? '#c040e0' : (r.surp == null && (r.eps == null || r.est == null)) ? '#8b8f9a' : ((r.surp != null ? r.surp : r.eps - r.est) >= 0 ? '#3fb97a' : '#e5534b'); c.globalAlpha = .6; c.strokeStyle = col; c.lineWidth = 1.2; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(k.x, y + 10); c.lineTo(k.x, g.mB); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; c.fillStyle = col; c.beginPath(); if(c.roundRect) c.roundRect(k.x - 10, y - 10, 20, 20, 5); else c.rect(k.x - 10, y - 10, 20, 20); c.fill(); c.fillStyle = '#0b0b0d'; c.fillText('E', k.x, y + .5);
      let html; if(up){ html = eUpHtml(S.sym, e, now); }
      else { html = '<div style="font-weight:700;font-size:14px;margin-bottom:8px;color:' + col + '">Earnings · ' + eH(S.sym) + '</div><div style="border-top:1px solid #2a2b31;padding-top:8px"><div style="font-weight:700">Reported ' + eH(r.d) + (r.q ? ' · ' + eH(r.q) : '') + '</div><div style="margin-top:6px">EPS: <b>' + (r.eps == null ? '—' : r.eps) + '</b> vs estimate <b>' + (r.est == null ? '—' : r.est) + '</b>' + (r.surp == null ? '' : ' · <b style="color:' + col + '">' + (r.surp >= 0 ? 'beat' : 'miss') + ' ' + (r.surp >= 0 ? '+' : '') + r.surp + '%</b>') + '</div></div>' + eTable(e.h); }
      html += '<div style="color:#8b8f9a;font-size:10px;margin-top:8px">Dates and estimates can change. Educational only, not financial advice.</div>'; S.evR.push({x: k.x - 12, y: y - 12, w: 24, h: 24, html}); });
    if(e.n && e.n.d && eMs(e.n.d, e.n.t) > now){ const lab = 'E Next earnings ' + new Date(e.n.d + 'T12:00:00Z').toLocaleDateString('en-AU', {day: 'numeric', month: 'short', timeZone: 'UTC'}); c.font = '700 11px system-ui,sans-serif'; c.textAlign = 'left'; const w = c.measureText(lab).width + 18, bx = g.pw - w - 10, by = g.mB - 34; c.fillStyle = 'rgba(20,20,23,.92)'; c.strokeStyle = '#c040e0'; c.lineWidth = 1; c.beginPath(); if(c.roundRect) c.roundRect(bx, by, w, 24, 8); else c.rect(bx, by, w, 24); c.fill(); c.stroke(); c.fillStyle = '#e8e8ea'; c.fillText(lab, bx + 9, by + 12.5); S.evR.push({x: bx, y: by, w, h: 24, html: eUpHtml(S.sym, e, now) + '<div style="color:#8b8f9a;font-size:10px;margin-top:8px">Dates and estimates can change. Educational only, not financial advice.</div>'}); }
    c.restore(); },
  panel: a => { if(a.S.ex !== 'stocks_us') return null; const e = eFind(jget('tradfi_earnings_hist.json', a), a.S.sym); if(!e || !e.n) return null; const days = Math.ceil((eMs(e.n.d, e.n.t) - Date.now()) / 864e5); return {pos: 'bl', title: 'Next earnings', rows: [[[eDay(e.n.d) + (e.n.t === 'bmo' ? ' · before open' : e.n.t === 'amc' ? ' · after close' : ''), '#c040e0']], [[(days >= 0 ? 'In ' + days + ' day' + (days === 1 ? '' : 's') : 'Reported') + (e.n.est ? ' (estimated)' : ''), '#e8e8ea']]]}; }});

/* 100. Bollinger fade, 4h (TTM, EXPERIMENTAL, admin only). Rule: close back inside the upper Bollinger band (20, 2) after closing above it -> SELL at the next open; mirror for BUY at the lower band. Stop 3x ATR, target 1.5x ATR, max 48 bars.
   Backtested on 11 assets (4h): win 64-80% but the edge is tiny and not proven; shorts did better than longs. Includes a Strategy simulator (starting balance, risk, direction). Educational, not financial advice. */
const BFK = {SL: 3, T: [1, 1.5, 2.5], P: [40, 30, 30], MAXB: 48}, BFD = {bal: 1000, risk: 2, lev: 1, dir: 'both', fee: 0.06, days: 0};
const bfCfg = () => { try{ return Object.assign({}, BFD, JSON.parse(localStorage.getItem('ttm_bbf_cfg2') || '{}')); }catch(e){ return Object.assign({}, BFD); } };
const bfSave = o => { try{ localStorage.setItem('ttm_bbf_cfg2', JSON.stringify(o)); }catch(e){} };
const bfMoney = v => (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', {maximumFractionDigits: 2, minimumFractionDigits: 2});
let BFL = {T: null, d: null, ui: null};
const bfSig = (d, S) => d.length + '|' + d[d.length - 1].t + '|' + S.tf + '|' + S.sym + '|' + (S.done ? 1 : 0) + (S.loading ? 1 : 0);
const BFMAX = 6000;
const bfPer = (d, cfg) => { const n = d.length, t1 = d[n - 1].t, from = cfg.days ? Math.max(d[0].t, t1 - cfg.days * 864e5) : d[0].t; return {from, to: t1, days: Math.max(1, Math.round((t1 - from) / 864e5)), bars: d.filter(x => x.t >= from).length}; };
const bfStrat = (T, cfg, d) => { const want = cfg.dir === 'both' ? ['s', 'b'] : [cfg.dir], t0 = d && cfg.days ? bfPer(d, cfg).from : 0, cl = T.filter(t => (!t0 || d[t.j].t >= t0) && want.indexOf(t.side) >= 0 && (t.res === 'tp' || t.res === 'sl' || t.res === 'be' || t.res === 'tw' || t.res === 'tl')).sort((p, q) => p.j - q.j), tr = []; let busy = -1, bal = cfg.bal, peak = bal, dd = 0, gw = 0, gl = 0, wins = 0; const eq = [bal];
  cl.forEach(t => { if(t.j <= busy) return; busy = t.end; const sd = t.side === 's' ? -1 : 1, slD = BFK.SL * t.atr / t.e, notional = Math.min(bal * (cfg.risk / 100) / slD, bal * cfg.lev), ret = sd * (t.x - t.e) / t.e - 2 * cfg.fee / 100, pnl = notional * ret; bal += pnl; if(pnl > 0){ wins++; gw += pnl; } else gl += -pnl; peak = Math.max(peak, bal); dd = Math.max(dd, (peak - bal) / peak * 100); eq.push(bal); tr.push({t, pnl, bal}); });
  return {start: cfg.bal, end: bal, ret: (bal / cfg.bal - 1) * 100, n: tr.length, wins, win: tr.length ? wins / tr.length * 100 : 0, dd, pf: gl ? gw / gl : null, eq, tr}; };
push({id: 'bbfade', name: 'Bollinger fade + strategy test, 4h (TTM, experimental)', pane: 'overlay', gate: () => !!(window.ttmIsAdmin && window.ttmIsAdmin()),
  alerts: [{k: 's', name: 'SELL signal: closed back inside the upper Bollinger band (experimental)'}, {k: 'b', name: 'BUY signal: closed back inside the lower Bollinger band (experimental)'}, {k: 't1', name: 'TP1 hit: take 40% profit and move your stop loss to entry (experimental)'}, {k: 't2', name: 'TP2 hit: take 30% profit (experimental)'}, {k: 't3', name: 'TP3 hit: last target, trade complete (experimental)'}, {k: 'sl', name: 'Stop hit (or stopped out at entry after TP1) (experimental)'}],
  alertHits: (r, res) => { const h = []; (res.t || []).forEach(t => { h.push({i: t.i, k: t.side}); t.ev.forEach(e => { if(e.type !== 'to') h.push({i: e.k, k: e.type}); }); }); return h.sort((p, q) => p.i - q.i || (p.k < q.k ? -1 : p.k > q.k ? 1 : 0)); },
  calc: r => { const n = r.length; if(n < 40) return {t: []}; const A = atrA(r, 14), up = [], lw = [];
    for(let i = 19; i < n; i++){ let m = 0; for(let k = i - 19; k <= i; k++) m += r[k].c; m /= 20; let v = 0; for(let k = i - 19; k <= i; k++) v += (r[k].c - m) * (r[k].c - m); const sdv = 2 * Math.sqrt(v / 20); up[i] = m + sdv; lw[i] = m - sdv; }
    const T = [];
    ['s', 'b'].forEach(side => { const sd = side === 's' ? -1 : 1; let busy = -1;
      for(let i = 20; i < n; i++){ if(up[i - 1] == null || A[i] == null) continue; const hit = side === 's' ? (r[i - 1].c > up[i - 1] && r[i].c <= up[i]) : (r[i - 1].c < lw[i - 1] && r[i].c >= lw[i]); if(!hit) continue; const j = i + 1; if(j <= busy) continue;
        /* one trade: 3 targets (40/30/30 %), stop moves to entry once TP1 is hit; stop is checked first inside a bar */
        const live = j >= n, e = live ? r[i].c : r[j].o, sl0 = e - sd * BFK.SL * A[i], tps = BFK.T.map((m, q) => ({p: e + sd * m * A[i], pct: BFK.P[q], hit: -1})), ev = []; let sl = sl0, end = -1, res = live ? 'new' : null, w = 0, part = 0, nh = 0;
        if(!live){ for(let k = j; k < Math.min(n, j + BFK.MAXB); k++){
            if(side === 's' ? r[k].h >= sl : r[k].l <= sl){ part += (1 - w) * (sl - e); ev.push({k, type: 'sl', price: sl, be: nh > 0}); end = k; res = nh ? 'be' : 'sl'; break; }
            tps.forEach((tp, q) => { if(tp.hit < 0 && (side === 's' ? r[k].l <= tp.p : r[k].h >= tp.p)){ tp.hit = k; nh++; w += tp.pct / 100; part += tp.pct / 100 * (tp.p - e); ev.push({k, type: 't' + (q + 1), price: tp.p}); if(q === 0) sl = e; } });
            if(nh === tps.length){ end = k; res = 'tp'; break; }
            if(k === j + BFK.MAXB - 1){ part += (1 - w) * (r[k].c - e); ev.push({k, type: 'to', price: r[k].c}); end = k; res = sd * part > 0 ? 'tw' : 'tl'; } }
          if(!res) res = 'open'; }
        busy = end >= 0 ? end : n; T.push({i, j, e, sl: sl0, slNow: sl, tps, ev, x: e + part, end: end >= 0 ? end : n - 1, res, side, atr: A[i]}); } });
    T.sort((p, q) => p.i - q.i || (p.side < q.side ? -1 : 1)); return {t: T}; },
  over: a => { const {c, g, X, Y, d, i0, i1, res, S} = a; if(!res || !res.t) return; BFL.T = res.t; BFL.d = d; BFL.S = S; if(BFL.ui){ if(BFL.ui.p.isConnected){ if(BFL.ui.sig !== bfSig(d, S)){ try{ BFL.ui.run(1); }catch(e){} } } else BFL.ui = null; } const cfg = bfCfg(), want = cfg.dir === 'both' ? ['s', 'b'] : [cfg.dir]; c.save(); c.beginPath(); c.rect(0, g.mT, g.pw, g.mB - g.mT); c.clip(); c.textBaseline = 'middle';
    const pf = v => v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(3) : v.toPrecision(4), live0 = t => t.res === 'new' || t.res === 'open';
    const vis = res.t.filter(t => want.indexOf(t.side) >= 0), recent = new Set(vis.slice(-4));
    res.t.forEach(t => { if(want.indexOf(t.side) < 0 || t.end < i0 - 2 || t.i > i1 + 2) return; const full = recent.has(t) || live0(t), xs = X(t.i), x2 = X(t.end) + 4, sell = t.side === 's', good = t.res === 'tp' || t.res === 'tw' || t.res === 'be' && t.x !== t.e, bad = t.res === 'sl' || t.res === 'tl', col = good ? '#3fb97a' : bad ? '#e5534b' : '#dba118', far = t.tps[t.tps.length - 1].p;
      const xe = Math.max(x2, xs + 120), an = Math.min(xe, g.pw - 4), yE = Y(t.e); c.globalAlpha = live0(t) ? 1 : .85;
      c.fillStyle = 'rgba(229,83,75,.13)'; c.fillRect(xs, Math.min(yE, Y(t.sl)), xe - xs, Math.abs(Y(t.sl) - yE)); c.fillStyle = 'rgba(63,185,122,.12)'; c.fillRect(xs, Math.min(yE, Y(far)), xe - xs, Math.abs(Y(far) - yE));
      c.lineWidth = 1.4; c.font = '700 9px system-ui,sans-serif'; c.textAlign = 'right'; c.textBaseline = 'bottom';
      const L = (p, color, text, dash) => { const y = Y(p); c.setLineDash(dash ? [4, 3] : []); c.strokeStyle = color; c.beginPath(); c.moveTo(xs, y); c.lineTo(xe, y); c.stroke(); c.setLineDash([]); if(full){ c.fillStyle = color; c.fillText(text, an, y - 2); } };
      L(t.e, '#b4b9c6', 'Entry ' + pf(t.e), 1); L(t.sl, '#e5534b', 'SL ' + pf(t.sl), 0); t.tps.forEach((tp, q) => L(tp.p, '#3fb97a', 'TP' + (q + 1) + ' ' + pf(tp.p) + ' · ' + tp.pct + '%' + (tp.hit >= 0 ? ' ✓' : ''), 0));
      c.textBaseline = 'middle';
      /* stop moved to entry after TP1 */
      const h1 = t.tps[0].hit; if(h1 >= 0 && (t.res !== 'tp')){ const xh = X(h1); c.strokeStyle = '#dba118'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(xh, yE); c.lineTo(Math.max(xe, xh + 20), yE); c.stroke(); c.fillStyle = '#dba118'; c.textAlign = 'left'; if(full) c.fillText('SL → entry', xh + 6, yE + 10); }
      /* small target where each TP hit, cross where the stop hit */
      t.ev.forEach(e => { const x = X(e.k), y = Y(e.price); if(x < -10 || x > g.pw + 10) return; if(e.type === 'sl'){ c.strokeStyle = e.be ? '#dba118' : '#e5534b'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - 5, y - 5); c.lineTo(x + 5, y + 5); c.moveTo(x + 5, y - 5); c.lineTo(x - 5, y + 5); c.stroke(); c.fillStyle = c.strokeStyle; c.textAlign = 'left'; if(full) c.fillText(e.be ? 'Stopped at entry' : 'Stop hit', x + 8, y + (e.be ? 10 : (sell ? -8 : 8))); }
        else if(e.type !== 'to'){ c.fillStyle = '#0e0e11'; c.strokeStyle = '#3fb97a'; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.stroke(); c.fillStyle = '#3fb97a'; c.beginPath(); c.arc(x, y, 1.1, 0, 7); c.fill(); if(full){ c.textAlign = 'center'; c.font = '800 9px system-ui,sans-serif'; c.fillText('TP' + e.type.slice(1) + ' hit', x, y + (sell ? 17 : -17)); c.font = '700 9px system-ui,sans-serif'; } } });
      /* entry arrow + label */
      c.fillStyle = col; const yy = sell ? Y(d[t.i].h) - 12 : Y(d[t.i].l) + 12; c.beginPath(); if(sell){ c.moveTo(xs - 6, yy - 7); c.lineTo(xs + 6, yy - 7); c.lineTo(xs, yy + 3); } else { c.moveTo(xs - 6, yy + 7); c.lineTo(xs + 6, yy + 7); c.lineTo(xs, yy - 3); } c.closePath(); c.fill();
      c.font = '700 9px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText((sell ? 'SELL' : 'BUY') + (t.res === 'sl' ? ' ✗' : t.res === 'tp' ? ' ✓ all targets' : t.res === 'be' ? ' · TP1 then entry stop' : t.res === 'tw' ? ' ✓' : t.res === 'tl' ? ' ✗' : ' · live'), xs + 8, sell ? yy - 3 : yy + 3); c.globalAlpha = 1; });
    c.textBaseline = 'middle';
    /* Strategy button: opens the simulator */
    const st = bfStrat(res.t, cfg, d), pr = bfPer(d, cfg), lab = '📈 Strategy ' + pr.days + 'd ' + bfMoney(cfg.bal) + ' → ' + (st.n ? bfMoney(st.end) + ' (' + (st.ret >= 0 ? '+' : '') + st.ret.toFixed(1) + '%)' : 'no trades'); c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(lab).width + 18, bx = 10, by = g.mT + 8;
    c.fillStyle = 'rgba(20,20,23,.92)'; c.strokeStyle = st.ret >= 0 ? '#3fb97a' : '#e5534b'; c.lineWidth = 1; c.beginPath(); if(c.roundRect) c.roundRect(bx, by, w, 24, 8); else c.rect(bx, by, w, 24); c.fill(); c.stroke(); c.fillStyle = '#e8e8ea'; c.textAlign = 'left'; c.fillText(lab, bx + 9, by + 12.5); c.restore();
    S.evR.push({x: bx, y: by, w, h: 24, html: '', dock: true, mount: p => bfMount(p, res.t, d)}); },
  panel: a => { const r = a.res; if(!r) return null; const cfg = bfCfg(), off = a.S.tf !== '4h', rows = []; if(off) rows.push([['Tested on 4h only. Other time frames lost money in testing.', '#e5534b']]);
    const st = bfStrat(r.t, cfg, a.d), pr = bfPer(a.d, cfg); rows.push([[st.n ? 'Last ' + pr.days + ' days: ' + st.n + ' trades, ' + Math.round(st.win) + '% won' : 'No closed trades in the last ' + pr.days + ' days', '#e8e8ea']]); rows.push([['Experimental: stop 3x ATR. Targets 1x / 1.5x / 2.5x ATR take 40% / 30% / 30%. Stop moves to entry after TP1. Not backtested as a set; win rate is not a promise.', '#8b8f9a']]); return {pos: 'bl', title: 'Bollinger fade (' + (cfg.dir === 's' ? 'shorts' : cfg.dir === 'b' ? 'longs' : 'both ways') + ')', rows}; }});
function bfMount(p, T, d){ const inp = 'background:#0e0e11;color:#e8e8ea;border:1px solid #33343b;border-radius:6px;padding:5px 7px;width:100%;box-sizing:border-box', cfg = bfCfg(); p.style.width = Math.min(340, window.innerWidth - 20) + 'px';
  p.innerHTML = '<div style="font-weight:700;font-size:14px;margin-bottom:6px">Strategy test <span style="color:#dba118;font-size:11px">experimental</span></div><div style="color:#8b8f9a;font-size:11px;margin-bottom:8px">Replays every Bollinger fade signal on this chart with a pretend account. Not a promise of future results.</div>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label style="font-size:11px;color:#8b8f9a">Starting balance ($)<input id="bfBal" type="number" min="10" step="any" value="' + cfg.bal + '" style="' + inp + '"></label><label style="font-size:11px;color:#8b8f9a">Risk per trade (%)<input id="bfRisk" type="number" min="0.1" max="100" step="any" value="' + cfg.risk + '" style="' + inp + '"></label>' +
    '<label style="font-size:11px;color:#8b8f9a">Direction<select id="bfDir" style="' + inp + '"><option value="s">Shorts only</option><option value="b">Longs only</option><option value="both">Both ways</option></select></label><label style="font-size:11px;color:#8b8f9a">Max leverage (x)<input id="bfLev" type="number" min="1" max="100" step="any" value="' + cfg.lev + '" style="' + inp + '"></label>' +
    '<label style="font-size:11px;color:#8b8f9a">Fee per side (%)<input id="bfFee" type="number" min="0" max="2" step="any" value="' + cfg.fee + '" style="' + inp + '"></label><label style="font-size:11px;color:#8b8f9a;grid-column:1 / 3">Test period<select id="bfDays" style="' + inp + '"><option value="0">All candles loaded on this chart</option><option value="30">Last 30 days</option><option value="60">Last 60 days</option><option value="90">Last 90 days</option><option value="180">Last 180 days</option><option value="365">Last 365 days</option></select></label></div><div id="bfPer" style="margin-top:8px;color:#e8e8ea;font-size:11px;background:#0e0e11;border-radius:6px;padding:6px 8px"></div><div id="bfRes" style="margin-top:10px"></div><div style="color:#8b8f9a;font-size:10px;margin-top:8px">Only one trade at a time. Entry at the next candle open, stop 3x ATR. Targets 1x / 1.5x / 2.5x ATR close 40% / 30% / 30%, and the stop moves to entry once TP1 is hit. Any left over closes after 48 candles. Size = risk % of balance divided by the stop distance, capped by max leverage. Educational only, not financial advice.</div>';
  const q = id => p.querySelector(id); q('#bfDir').value = cfg.dir; q('#bfDays').value = String(cfg.days || 0);
  const run = fromChart => { if(fromChart){ T = BFL.T; d = BFL.d; } if(BFL.ui) BFL.ui.sig = bfSig(d, BFL.S); const c2 = {bal: Math.max(10, +q('#bfBal').value || 1000), risk: Math.min(100, Math.max(.1, +q('#bfRisk').value || 2)), lev: Math.min(100, Math.max(1, +q('#bfLev').value || 1)), dir: q('#bfDir').value, fee: Math.min(2, Math.max(0, +q('#bfFee').value || 0)), days: +q('#bfDays').value || 0}; bfSave(c2); const st = bfStrat(T, c2, d), pr = bfPer(d, c2), Sx = BFL.S, need = !!c2.days && pr.to - d[0].t < (c2.days - 1) * 864e5, fd = x => new Date(x).toLocaleDateString('en-AU', {day: 'numeric', month: 'short'}); q('#bfPer').innerHTML = '<b>' + BFL.S.sym + ' ' + BFL.S.tf + ': tested over ' + pr.days + ' days</b> · ' + fd(pr.from) + ' to ' + fd(pr.to) + ' · ' + pr.bars + ' candles' + (need ? '<div style="color:#dba118;margin-top:3px">' + (Sx.loading || (!Sx.done && d.length < BFMAX) ? 'Loading older candles…' : 'Only ' + pr.days + ' days of candles are available here, so that is all it can test.') + '</div>' : ''); if(need && !Sx.done && !Sx.loading && d.length < BFMAX && window.ttmChartsMore) setTimeout(() => window.ttmChartsMore(), 30); const col0 = 0, col = st.ret >= 0 ? '#3fb97a' : '#e5534b';
    let svg = ''; if(st.eq.length > 1){ const W = 300, H = 70, mn = Math.min.apply(null, st.eq), mx = Math.max.apply(null, st.eq), pr = mx - mn || 1, pts = st.eq.map((v, i) => (i / (st.eq.length - 1) * W).toFixed(1) + ',' + (H - 4 - (v - mn) / pr * (H - 8)).toFixed(1)).join(' '), y0 = (H - 4 - (c2.bal - mn) / pr * (H - 8)).toFixed(1); svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:70px;background:#0e0e11;border-radius:6px;margin:8px 0"><line x1="0" x2="' + W + '" y1="' + y0 + '" y2="' + y0 + '" stroke="#33343b" stroke-dasharray="3 3"/><polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="2"/></svg>'; }
    const cell = (k, v, c) => '<div style="background:#0e0e11;border-radius:6px;padding:6px 8px"><div style="color:#8b8f9a;font-size:10px">' + k + '</div><div style="font-weight:700;color:' + (c || '#e8e8ea') + '">' + v + '</div></div>';
    q('#bfRes').innerHTML = st.n ? '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">' + cell('Ending balance', bfMoney(st.end), col) + cell('Return', (st.ret >= 0 ? '+' : '') + st.ret.toFixed(1) + '%', col) + cell('Max drawdown', '-' + st.dd.toFixed(1) + '%', '#e5534b') + cell('Trades', st.n) + cell('Win rate', st.win.toFixed(0) + '%') + cell('Profit factor', st.pf == null ? '-' : st.pf.toFixed(2)) + '</div>' + svg +
      '<table style="width:100%;border-collapse:collapse;font-size:11px"><tr style="color:#8b8f9a;text-align:left"><th>Date</th><th>Side</th><th>Result</th><th style="text-align:right">P&amp;L</th></tr>' + st.tr.slice(-8).reverse().map(x => '<tr style="border-top:1px solid #2a2b31"><td style="padding:3px 0">' + new Date(d[x.t.j].t).toLocaleDateString('en-AU', {day: '2-digit', month: 'short'}) + '</td><td>' + (x.t.side === 's' ? 'Sell' : 'Buy') + '</td><td>' + (x.pnl > 0 ? 'Win' : 'Loss') + '</td><td style="text-align:right;color:' + (x.pnl > 0 ? '#3fb97a' : '#e5534b') + '">' + bfMoney(x.pnl) + '</td></tr>').join('') + '</table>' : '<div style="color:#8b8f9a;padding:10px 0">No closed trades for these settings on the candles loaded. Zoom out or pick another direction.</div>';
    if(!fromChart){ try{ a_repaint(); }catch(e){} } };
  let a_repaint = () => { try{ window.dispatchEvent(new Event('resize')); }catch(e){} };
  ['#bfBal', '#bfRisk', '#bfDir', '#bfLev', '#bfFee', '#bfDays'].forEach(id => q(id).addEventListener('input', () => run())); q('#bfDir').addEventListener('change', () => run()); q('#bfDays').addEventListener('change', () => run()); BFL.ui = {p, run, sig: ''}; run(); }

})();
