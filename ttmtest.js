/* TTM test lab: owner-only indicators being tried out before members get them. They show in LENS under "TTM test lab (owner only)".
   Ported from TTM's own Pine scripts (Indicator Codes folder) to LENS. Each one has settings + style like the other TTM indicators.
   Educational only, not financial advice. */
(function(){
'use strict';
const L = window.TTM_INDICATORS = window.TTM_INDICATORS || [];
const ADM = () => !!(window.ttmIsAdmin && window.ttmIsAdmin());
const push = o => { o.ttm = true; o.lab = true; o.gate = ADM; L.push(o); };
const P = id => { try{ return window.TTM_IP ? window.TTM_IP(id) : {}; }catch(e){ return {}; } }, pn = (q, k, d) => { const v = +q[k]; return isFinite(v) && v > 0 ? v : d; };
const NUMP = (k, l, lo, hi, st) => [k, l, lo, hi, st || 1], ON = [['on', 'Show'], ['off', 'Hide']];
const DAY = 864e5, H1 = 36e5;
/* maths (same as ttmind.js) */
const emaA = (a, n) => { const k = 2 / (n + 1), o = []; let e = null; a.forEach((v, i) => { if(v == null || !isFinite(v)){ o.push(null); return; } e = e == null ? v : v * k + e * (1 - k); o.push(i >= n - 1 ? e : null); }); return o; };
const smaA = (a, n) => { const o = new Array(a.length).fill(null); let s = 0, c = 0; for(let i = 0; i < a.length; i++){ const v = a[i]; if(v == null){ s = 0; c = 0; continue; } s += v; c++; if(c > n){ s -= a[i - n]; c = n; } if(c === n) o[i] = s / n; } return o; };
const rsiA = (a, n) => { const o = a.map(() => null); let g = 0, l = 0; for(let i = 1; i < a.length; i++){ const d = a[i] - a[i - 1]; if(i <= n){ g += Math.max(d, 0); l += Math.max(-d, 0); if(i === n){ g /= n; l /= n; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } return o; };
const atrA = (r, n) => { const o = []; let a = null; r.forEach((x, i) => { const tr = i ? Math.max(x.h - x.l, Math.abs(x.h - r[i - 1].c), Math.abs(x.l - r[i - 1].c)) : x.h - x.l; a = i === 0 ? tr : (a * (n - 1) + tr) / n; o.push(i >= n - 1 ? a : null); }); return o; };
const step = r => r.length > 1 ? r[r.length - 1].t - r[r.length - 2].t : H1;
const idxAt = (r, t) => { let lo = 0, hi = r.length - 1; if(!r.length || t < r[0].t) return -1; while(lo < hi){ const m = (lo + hi + 1) >> 1; if(r[m].t <= t) lo = m; else hi = m - 1; } return lo; };
function line(a, s, color, w, dash){ const {c, X, Y, i0, i1} = a; c.strokeStyle = color; c.lineWidth = w || 1.5; c.setLineDash(dash || []); c.beginPath(); let on = false; for(let i = Math.max(0, i0 - 1); i <= i1 + 1; i++){ const v = s[i]; if(v == null){ on = false; continue; } const x = X(i), y = Y(v); if(on) c.lineTo(x, y); else { c.moveTo(x, y); on = true; } } c.stroke(); c.setLineDash([]); c.lineWidth = 1; }
function tag(c, x, y, text, bg, fg, up){ c.font = '700 10px system-ui,sans-serif'; const w = c.measureText(text).width + 10, h = 16, yy = up ? y - h - 4 : y + 4; c.fillStyle = bg; c.beginPath(); if(c.roundRect) c.roundRect(x - w / 2, yy, w, h, 4); else c.rect(x - w / 2, yy, w, h); c.fill(); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, yy + h / 2 + .5); c.textBaseline = 'alphabetic'; c.textAlign = 'left'; }
function hline(a, y, x1, x2, col, w, dash, label, right){ const {c, g, Y} = a, yy = Y(y); c.strokeStyle = col; c.lineWidth = w || 1.2; c.setLineDash(dash || []); c.beginPath(); c.moveTo(x1, yy); c.lineTo(Math.min(x2, g.pw), yy); c.stroke(); c.setLineDash([]); c.lineWidth = 1; if(label){ c.font = '700 10px system-ui,sans-serif'; c.fillStyle = col; c.textAlign = right ? 'right' : 'left'; c.fillText(label, right ? Math.min(x2, g.pw) - 4 : x1 + 4, yy - 4); c.textAlign = 'left'; } }
const cache = {}, fetchOnce = (a, key, fn) => { let e = cache[key]; if(!e || (Date.now() - e.t > 6e5 && !e.busy)){ e = cache[key] = e || {t: 0, D: null, busy: false}; e.busy = true; try{ fn().then(D => { e.D = D; e.t = Date.now(); e.busy = false; a.repaint && a.repaint(); }).catch(() => { e.busy = false; e.t = Date.now(); }); }catch(x){ e.busy = false; e.t = Date.now(); } } return e.D; };
/* wall-clock time in a city -> UTC ms (follows daylight saving) */
function zUTC(y, m, d, hh, mm, zone){ const f = new Intl.DateTimeFormat('en-US', {timeZone: zone, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}), wall = Date.UTC(y, m - 1, d, hh, mm, 0);
  const off = t => { const p = {}; f.formatToParts(new Date(t)).forEach(x => { p[x.type] = x.value; }); return Date.UTC(+p.year, +p.month - 1, +p.day, p.hour === '24' ? 0 : +p.hour, +p.minute, +p.second) - t; }; let t = wall - off(wall); t = wall - off(t); return t; }

/* ============ 1. TTM Sessions + ORB (opening range breakout) ============ */
const ORBC = {green: '#22c55e', navy: '#2441b8', blue: '#2f7bff', magenta: '#ff2bd6', cyan: '#00e5ff', orange: '#ff8c1a', yellow: '#ffd600', red: '#ff3b30', purple: '#a855f7', white: '#ffffff'},
  CSEL = [['green', 'Green'], ['navy', 'Navy blue'], ['blue', 'Bright blue'], ['magenta', 'Magenta'], ['cyan', 'Cyan'], ['orange', 'Orange'], ['yellow', 'Yellow'], ['red', 'Red'], ['purple', 'Purple'], ['white', 'White'], ['session', 'Session colour']], CDEF = {asia: 'green', ldn: 'navy', ny: 'magenta'};
function pill(c, x, y, text, col, right, below){ c.font = '700 11px system-ui,sans-serif'; const w = c.measureText(text).width + 10, h = 16, x0 = right ? x - w : x, yy = below ? y + 3 : y - h - 3;   /* dark label with a coloured edge so it reads over any line or candle */
  c.fillStyle = 'rgba(8,8,12,.92)'; c.beginPath(); if(c.roundRect) c.roundRect(x0, yy, w, h, 4); else c.rect(x0, yy, w, h); c.fill(); c.strokeStyle = col; c.lineWidth = 1.2; c.stroke(); c.lineWidth = 1; c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(text, x0 + 5, yy + h / 2 + .5); c.textBaseline = 'alphabetic'; }
const MINS = [['5', 'First 5 minutes'], ['15', 'First 15 minutes'], ['30', 'First 30 minutes'], ['60', 'First hour']];
const SES = [['asia', 'ASIA', 'Asia/Tokyo', 9, 0, 8, '#ffd600'], ['ldn', 'LDN', 'Europe/London', 8, 0, 8.5, '#ff3b30'], ['ny', 'NY', 'America/New_York', 9, 30, 6.5, '#2f7bff']];
const ORBD = {asia: 30, ldn: 15, ny: 15};   /* default opening range per session (minutes): the shorter usual choice; each can be raised in the settings */
function orbCalc(r, qo){ const q = qo || P('lab_orb'), mn = k => +q['m_' + k] || ORBD[k], n = r.length, st = step(r), out = []; if(n < 5 || st > Math.max(mn('asia'), mn('ldn'), mn('ny')) * 6e4) return {out, note: 'Use a time frame of ' + Math.max(mn('asia'), mn('ldn'), mn('ny')) + ' minutes or less for the opening range'};
  const t1 = r[n - 1].t, days = Math.max(1, Math.round(pn(q, 'days', 5)));
  for(let dd = days + 1; dd >= 0; dd--){ const D = new Date(t1 - dd * DAY);
    SES.forEach(s => { if(q[s[0]] === 'off') return; const mins = mn(s[0]); if(st > mins * 6e4) return; const o = zUTC(D.getUTCFullYear(), D.getUTCMonth() + 1, D.getUTCDate(), s[3], s[4], s[2]), re = o + mins * 6e4, se = o + s[5] * H1, dow = new Date(o).getUTCDay(); if(o > t1 || (q.wkd !== 'on' && (dow === 0 || dow === 6))) return;   /* weekdays only: the exchanges these sessions follow are shut at weekends */
      let hi = -Infinity, lo = Infinity, a0 = -1, a1 = -1; for(let i = Math.max(0, idxAt(r, o)); i < n && r[i].t < re; i++){ if(r[i].t < o) continue; if(a0 < 0) a0 = i; a1 = i; hi = Math.max(hi, r[i].h); lo = Math.min(lo, r[i].l); }
      if(a0 < 0) return; const done = r[n - 1].t + st > re, rg = hi - lo, ev = []; let brk = 0, shi = -Infinity, slo = Infinity, b1 = a1;
      for(let i = a0; i < n && r[i].t < se; i++){ shi = Math.max(shi, r[i].h); slo = Math.min(slo, r[i].l); b1 = i; }
      if(done) for(let i = a1 + 1; i < n && r[i].t < se; i++){ const p = r[i - 1], x = r[i];
        if(x.c > hi && p.c <= hi){ ev.push({i, k: 'bu'}); brk = brk || 1; } else if(x.c < lo && p.c >= lo){ ev.push({i, k: 'bd'}); brk = brk || -1; }
        [[hi + rg, 't1u'], [hi + 2 * rg, 't2u']].forEach(z => { if(p.h < z[0] && x.h >= z[0]) ev.push({i, k: z[1]}); }); [[lo - rg, 't1d'], [lo - 2 * rg, 't2d']].forEach(z => { if(p.l > z[0] && x.l <= z[0]) ev.push({i, k: z[1]}); }); }
      const ended = r[n - 1].t >= se; let fin = null;
      if(done && ended){ const bu = ev.find(e => e.k === 'bu'), bd = ev.find(e => e.k === 'bd'), dir = brk, op = r[a0].o, cl = r[b1].c, T = (u, d) => ev.some(e => e.k === (dir > 0 ? u : d));   /* how the session finished: first break, targets on that side, did the other side break too, close against the open */
        fin = {dir, both: !!(bu && bd), tg: dir ? (T('t2u', 't2d') ? 2 : T('t1u', 't1d') ? 1 : 0) : 0, mv: (cl - op) / op * 100, cin: cl <= hi && cl >= lo}; }
      out.push({s, o, re, se, a0, a1, b1, hi, lo, rg, done, ev, ended, shi, slo, fin}); }); }
  return {out}; }

/* ---- ORB backtest: every session x every opening-range length on the last N days of 5 minute candles ----
   Rules (kept simple and stated on screen): the trade is taken at the CLOSE of the first candle that closes outside the range, the stop is the far side of the range,
   targets are 1x / 2x the range beyond the range edge (same lines as the chart), a candle that touches both stop and target counts as the stop, and a trade still open at the
   session end is closed at the last candle's close. Results are in R (1R = the distance from entry to stop). No fees or slippage. */
const BTM = [5, 15, 30, 60];
function orbSim(z, r){ const e0 = z.ev.find(e => e.k === 'bu' || e.k === 'bd'); if(!e0) return null; const dir = e0.k === 'bu' ? 1 : -1, ent = r[e0.i].c, stop = dir > 0 ? z.lo : z.hi, risk = Math.abs(ent - stop); if(!(risk > 0)) return null;
  const tg = m => dir > 0 ? z.hi + m * z.rg : z.lo - m * z.rg, walk = t => { if(t != null && (t - ent) * dir <= 0) t = null; for(let j = e0.i + 1; j <= z.b1; j++){ const x = r[j], hs = dir > 0 ? x.l <= stop : x.h >= stop, ht = t != null && (dir > 0 ? x.h >= t : x.l <= t); if(hs) return -1; if(ht) return Math.abs(t - ent) / risk; } return (r[z.b1].c - ent) * dir / risk; };
  return {dir, a: walk(tg(1)), b: walk(tg(2)), c: walk(null), rev: !!(z.fin && z.fin.both)}; }
async function orbBT(api){
  const days = api.days, need = days * 288 + 500; let all = [], before = null, guard = 0;
  while(all.length < need && guard++ < 120){ const d = await api.cand('5m', 1000, before); if(!d || !d.length) break; const ot = all.length ? all[0].t : Infinity, fresh = d.filter(x => x.t < ot); if(!fresh.length) break; all = fresh.concat(all); before = all[0].t - 1; api.prog('Loading 5 minute candles: ' + all.length.toLocaleString() + ' of about ' + need.toLocaleString()); }
  if(all.length < 600) return '<div style="color:#ff8a80">Not enough 5 minute candles came back for this coin and exchange (' + all.length + '). Try a Bybit or Binance chart.</div>';
  api.prog('Testing ' + all.length.toLocaleString() + ' candles…'); await new Promise(res => setTimeout(res, 20));
  const t0 = all[0].t, tN = all[all.length - 1].t, from = new Date(t0).toISOString().slice(0, 10), to = new Date(tN).toISOString().slice(0, 10), f1 = (v, d) => v.toFixed(d == null ? 2 : d);
  const blocks = SES.map(s => { const rows = BTM.map(M => { const q = {days: Math.ceil((tN - t0) / DAY) + 1, asia: 'off', ldn: 'off', ny: 'off', wkd: api.wkd}; q[s[0]] = 'on'; q['m_' + s[0]] = String(M);
      const R = orbCalc(all, q).out.filter(z => z.done && z.ended && z.o >= t0 && z.fin), tr = R.map(z => orbSim(z, all)).filter(Boolean), n = R.length, k = tr.length, up = tr.filter(x => x.dir > 0).length, rev = tr.filter(x => x.rev).length;
      const st = key => { const v = tr.map(x => x[key]), w = v.filter(x => x > 0).length, sum = v.reduce((a, b) => a + b, 0); return {win: k ? w / k * 100 : 0, avg: k ? sum / k : 0, tot: sum}; };
      return {M, n, k, up, rev, A: st('a'), B: st('b'), C: st('c'), wid: n ? R.reduce((a, z) => a + z.rg / all[z.a0].o * 100, 0) / n : 0}; });
    let best = null; rows.forEach(r => ['A', 'B', 'C'].forEach(x => { if(r.k >= 20 && (!best || r[x].avg > best.v)) best = {M: r.M, x, v: r[x].avg, k: r.k}; }));
    const col = v => v > 0.05 ? '#3fb97a' : v < -0.05 ? '#e5534b' : '#9aa0a6', cell = (r, x) => { const o = r[x], isB = best && best.M === r.M && best.x === x; return '<td style="' + (isB ? 'background:rgba(63,185,122,.22);' : '') + '">' + f1(o.win, 0) + '%</td><td style="color:' + col(o.avg) + ';' + (isB ? 'background:rgba(63,185,122,.22);font-weight:700' : '') + '">' + (o.avg > 0 ? '+' : '') + f1(o.avg) + 'R</td>'; };
    const body = rows.map(r => '<tr><td><b>' + r.M + ' min</b></td><td>' + r.n + '</td><td>' + (r.n ? f1(r.k / r.n * 100, 0) : 0) + '%</td><td>' + r.up + ' / ' + (r.k - r.up) + '</td><td>' + (r.k ? f1(r.rev / r.k * 100, 0) : 0) + '%</td>' + cell(r, 'A') + cell(r, 'B') + cell(r, 'C') + '<td>' + f1(r.wid) + '%</td></tr>').join('');
    return {key: s[0], best, rows, html: '<div style="margin:12px 0 4px;font-weight:700;font-size:13px;color:' + s[6] + '">' + ({asia: 'Asia (Tokyo 09:00)', ldn: 'London (08:00 UK)', ny: 'New York (09:30 NY)'})[s[0]] + (best ? ' <span style="font-weight:400;color:#9aa0a6">· best average: ' + best.M + ' min, ' + ({A: 'target 1', B: 'target 2', C: 'hold to session end'})[best.x] + ' (' + (best.v > 0 ? '+' : '') + f1(best.v) + 'R per trade)</span>' : ' <span style="font-weight:400;color:#9aa0a6">· too few trades to rank</span>') + '</div><div style="overflow-x:auto"><table class="btt"><thead><tr><th rowspan=2>Range</th><th rowspan=2>Sessions</th><th rowspan=2>Broke out</th><th rowspan=2>Up / down</th><th rowspan=2>Reversed through the other side</th><th colspan=2>Exit at target 1 (1x) or stop</th><th colspan=2>Exit at target 2 (2x) or stop</th><th colspan=2>Hold to session end or stop</th><th rowspan=2>Avg range width</th></tr><tr><th>Wins</th><th>Avg</th><th>Wins</th><th>Avg</th><th>Wins</th><th>Avg</th></tr></thead><tbody>' + body + '</tbody></table></div>'}; });
  if(api.result){ const nm = {asia: 'Asia', ldn: 'London', ny: 'New York'}, fm = v => (v > 0.004 ? '+' : v < -0.004 ? '−' : '') + Math.abs(v).toFixed(2), ks = blocks.reduce((a, b) => a.concat(b.rows.map(r => r.k)), []), kmin = Math.min.apply(null, ks), kmax = Math.max.apply(null, ks);
    api.result({text: '📊 ORB backtest: ' + api.sym + ', ' + from + ' to ' + to + ' (' + Math.round((tN - t0) / DAY) + ' days)\nAverage R per trade for each opening range: exit at target 1 · target 2 · hold to session end. ★ = best result in that session.\n' + blocks.map(b => nm[b.key] + '\n' + b.rows.map(r => r.M + ' min: ' + ['A', 'B', 'C'].map(x => fm(r[x].avg) + (b.best && b.best.M === r.M && b.best.x === x ? '★' : '')).join(' · ')).join('\n')).join('\n') + '\n' + (kmin === kmax ? kmin : kmin + '–' + kmax) + ' trades per row. Trade the first candle that closes outside the opening range, stop at the far side, before fees. Past results on one coin, not a forecast or financial advice.'}); }
  return '<div style="color:#9aa0a6;margin-bottom:4px">' + api.sym + ' · ' + from + ' to ' + to + ' (' + Math.round((tN - t0) / DAY) + ' days) · ' + (api.wkd === 'on' ? 'weekends included' : 'weekdays only') + '</div>' + blocks.map(b => b.html).join('') +
    '<div style="margin-top:12px;padding:8px 10px;border:1px solid #2b2f38;border-radius:8px;color:#9aa0a6;line-height:1.5"><b style="color:#e6e6ea">How to read it.</b> A trade is taken at the close of the first candle that closes outside the opening range. The stop is the far side of the range. Targets are 1x and 2x the range beyond its edge, the same lines drawn on the chart. A candle touching both stop and target counts as the stop. A trade still open at the session end is closed at the last close. <b>R</b> means the distance from entry to stop, so +1R wins what the stop would lose. Results are before fees and slippage.<br><b style="color:#e6e6ea">Be careful.</b> This is past data on one coin, so it is not a forecast. Rows with under about 30 trades are noise, and the green cell only ranks rows with 20 or more. Picking the best of twelve rows will always look good on the same data, so test a different period before trusting it.</div>'; }
push({id: 'lab_orb', name: 'TTM Sessions + ORB (test)', pane: 'overlay', backtest: orbBT,
  prm: {defs: {m_asia: '30', m_ldn: '15', m_ny: '15', days: 5, asia: 'on', ldn: 'on', ny: 'on', tg: 'on', sl: 'live', wkd: 'off', out: 'on', c_asia: 'green', c_ldn: 'navy', c_ny: 'magenta'}, nums: [NUMP('days', 'Days of sessions to look back (earlier sessions are kept on the chart)', 1, 60)], sels: [['m_asia', 'Asia opening range', MINS], ['m_ldn', 'London opening range', MINS], ['m_ny', 'New York opening range', MINS], ['asia', 'Asia (Tokyo 09:00)', ON], ['ldn', 'London (08:00 UK)', ON], ['ny', 'New York (09:30 NY)', ON], ['tg', 'Targets 1x and 2x the range', ON], ['sl', 'Session high / low lines', [['live', 'Latest session (live while it runs)'], ['on', 'Last finished session only'], ['off', 'Hide']]], ['wkd', 'Weekends', [['off', 'Weekdays only'], ['on', 'Include Saturday and Sunday sessions']]], ['out', 'Show how each finished session ended', ON], ['c_asia', 'Asia box colour', CSEL], ['c_ldn', 'London box colour', CSEL], ['c_ny', 'New York box colour', CSEL]]},
  colNames: {'255,214,0': 'Asia', '255,59,48': 'London', '47,123,255': 'New York', '63,185,122': 'Breakout up', '229,83,75': 'Breakout down', '154,160,166': 'Targets and mid-line'},
  alerts: [{k: 'bu', name: 'ORB breakout UP (closed above the opening range)'}, {k: 'bd', name: 'ORB breakout DOWN (closed below the opening range)'}, {k: 't1u', name: 'ORB target 1 up hit (1x the range)'}, {k: 't2u', name: 'ORB target 2 up hit (2x the range)'}, {k: 't1d', name: 'ORB target 1 down hit'}, {k: 't2d', name: 'ORB target 2 down hit'}, {k: 'sh', name: 'Price crossed above the last session high'}, {k: 'sl', name: 'Price crossed below the last session low'}],
  calc: r => orbCalc(r),
  alertHits: (r, R) => { const h = []; (R && R.out || []).forEach(z => z.ev.forEach(e => h.push({i: e.i, k: e.k}))); const n = r.length, last = {}; (R && R.out || []).forEach(z => { if(z.ended) last[z.s[0]] = z; });
    Object.values(last).forEach(z => { for(let i = Math.max(1, n - 6); i < n; i++){ if(r[i].t < z.se) continue; if(r[i - 1].c <= z.shi && r[i].c > z.shi) h.push({i, k: 'sh'}); if(r[i - 1].c >= z.slo && r[i].c < z.slo) h.push({i, k: 'sl'}); } }); return h.sort((a, b) => a.i - b.i); },
  over: a => { const {c, g, X, Y, res} = a, q = P('lab_orb'); if(!res) return; if(res.note){ c.font = '12px system-ui,sans-serif'; c.fillStyle = '#8b8f9a'; c.fillText('ORB: ' + res.note, 10, g.mT + 46); return; } const w = g.w;
    res.out.forEach(z => { const col = z.s[6], ck = q['c_' + z.s[0]] || CDEF[z.s[0]], oc = ck === 'session' ? col : ORBC[ck] || col, x0 = X(z.a0) - w / 2, x1 = X(z.a1) + w / 2, xe = X(z.b1) + w / 2; if(xe < -40 || x0 > g.pw + 40) return;
      c.fillStyle = oc + (oc === col ? '26' : '40'); c.fillRect(x0, Y(z.hi), x1 - x0, Y(z.lo) - Y(z.hi)); c.strokeStyle = oc; c.lineWidth = oc === col ? 1.2 : 1.8; c.strokeRect(x0 + .5, Y(z.hi) + .5, x1 - x0 - 1, Y(z.lo) - Y(z.hi) - 1);
      if(!z.done){ pill(c, Math.max(x0 - 6, 110), Y((z.hi + z.lo) / 2) + 9, z.s[1] + ' ORB forming', oc, true); return; }
      hline(a, z.hi, x1, xe, oc, 1.8, null); hline(a, z.lo, x1, xe, oc, 1.8, null); if(xe > 0){ pill(c, Math.max(x1 + 2, 2), Y(z.hi), z.s[1] + ' ORB H', oc); pill(c, Math.max(x1 + 2, 2), Y(z.lo), z.s[1] + ' ORB L', oc, false, true); } hline(a, (z.hi + z.lo) / 2, x1, xe, '#9aa0a6', 1, [3, 4]);
      if(q.tg !== 'off'){ [[z.hi + z.rg, 'T1'], [z.hi + 2 * z.rg, 'T2'], [z.lo - z.rg, 'T1'], [z.lo - 2 * z.rg, 'T2']].forEach(t => hline(a, t[0], x1, xe, '#9aa0a6', 1, [5, 4], t[1], true)); }
      if(q.out !== 'off' && z.fin){ const f = z.fin, tx = f.dir === 0 ? 'no break, stayed in range' : (f.dir > 0 ? 'UP' : 'DOWN') + (f.tg ? ' · T' + f.tg : '') + (f.both ? ' · then reversed' : ''), txt = z.s[1] + ': ' + tx + ' · ' + (f.mv >= 0 ? '+' : '') + f.mv.toFixed(2) + '%', bg = f.dir === 0 ? '#6b7078' : f.both ? '#c98a1b' : f.dir > 0 ? '#2e9e4f' : '#d93a35';
        tag(c, Math.max(60, Math.min(g.pw - 90, xe - 20)), Y((z.hi + z.lo) / 2), txt, bg, '#fff', false); }
      z.ev.forEach(e => { if(e.k === 'bu' || e.k === 'bd'){ const up = e.k === 'bu', r = a.d[e.i]; tag(c, X(e.i), up ? Y(r.l) : Y(r.h), up ? z.s[1] + ' ↑' : z.s[1] + ' ↓', up ? '#3fb97a' : '#e5534b', '#fff', !up); } }); });
    { const now = Date.now(), lv = res.out.filter(z => !z.done && z.re > now && now >= z.o - 6e4);   /* countdown badge, bottom right: only while the opening range really is forming */
      lv.forEach((z, k) => { const ck = q['c_' + z.s[0]] || CDEF[z.s[0]], oc = ck === 'session' ? z.s[6] : ORBC[ck] || z.s[6], left = z.re - now, tx = z.s[1] + ' ORB closes in ' + Math.floor(left / 6e4) + ':' + String(Math.floor(left / 1e3) % 60).padStart(2, '0');
        c.save(); c.font = '700 12px system-ui,sans-serif'; const w = c.measureText(tx).width + 18, h = 24, x = g.pw - 10 - w, y = g.mB - 46 - k * (h + 6);
        c.fillStyle = 'rgba(8,8,12,.92)'; c.beginPath(); if(c.roundRect) c.roundRect(x, y, w, h, 5); else c.rect(x, y, w, h); c.fill(); c.strokeStyle = oc; c.lineWidth = 1.4; c.stroke();
        c.fillStyle = '#fff'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(tx, x + 9, y + h / 2 - 1.5); c.fillStyle = oc; c.fillRect(x + 3, y + h - 5, (w - 6) * Math.min(1, Math.max(0, 1 - left / (z.re - z.o))), 2.5); c.restore(); }); }
    if(q.sl !== 'off'){ const last = {}; res.out.forEach(z => { if(q.sl !== 'on' || z.ended) last[z.s[0]] = z; });   /* 'on' = last finished session only; otherwise the latest session of each kind, including one still running (its high / low so far) */
      Object.values(last).forEach(z => { const lv = !z.ended, x = lv ? X(z.a0) - w / 2 : X(z.b1) + w / 2, sf = lv ? ' · live' : ''; hline(a, z.shi, x, g.pw, z.s[6], 1.3, [8, 4]); hline(a, z.slo, x, g.pw, z.s[6], 1.3, [8, 4]); pill(c, g.pw - 6, Y(z.shi), z.s[1] + ' HIGH' + sf, z.s[6], true); pill(c, g.pw - 6, Y(z.slo), z.s[1] + ' LOW' + sf, z.s[6], true, true); }); } }});

/* ============ 2. CVD (By TTM) ============ */
push({id: 'lab_cvd', name: 'CVD by TTM (test)', pane: 'sub',
  prm: {defs: {wick: 'on', sm: 10, nl: 100}, nums: [NUMP('sm', 'Smoothing length', 1, 100), NUMP('nl', 'Normalisation length', 5, 500)], sels: [['wick', 'Use candle wicks for delta', [['on', 'Yes'], ['off', 'No']]]]},
  colNames: {'76,175,81': 'CVD rising', '220,70,70': 'CVD falling', '0,255,0': 'Smoothed rising', '128,0,0': 'Smoothed falling', '154,160,166': 'Zero line'},
  alerts: [{k: 'b', name: 'CVD BUY: CVD crossed above its smoothed line and is rising'}, {k: 's', name: 'CVD SELL: CVD crossed below its smoothed line and is falling'}],
  calc: r => { const q = P('lab_cvd'), wk = q.wick !== 'off', NL = Math.round(pn(q, 'nl', 100)), SM = Math.round(pn(q, 'sm', 10)); let cum = 0; const cvd = r.map(x => { let d = (x.c > x.o ? x.v : 0) - (x.c < x.o ? x.v : 0); if(wk) d += ((x.h - x.c) < (x.c - x.l) ? x.v * .5 : 0) - ((x.h - x.c) > (x.c - x.l) ? x.v * .5 : 0); cum += d; return cum; });
    const base = smaA(cvd, NL), nrm = cvd.map((v, i) => base[i] == null ? null : v - base[i]), smo = emaA(nrm, SM), ev = [];
    for(let i = 1; i < r.length; i++){ if(nrm[i] == null || smo[i] == null || nrm[i - 1] == null || smo[i - 1] == null) continue; if(nrm[i - 1] <= smo[i - 1] && nrm[i] > smo[i] && nrm[i] > nrm[i - 1]) ev.push({i, k: 'b'}); if(nrm[i - 1] >= smo[i - 1] && nrm[i] < smo[i] && nrm[i] < nrm[i - 1]) ev.push({i, k: 's'}); }
    const o = nrm.slice(); o.smo = smo; o.ev = ev; return o; },
  alertHits: (r, R) => R && R.ev || [],
  label: (s, i) => '  ' + (s[i] == null ? '' : (Math.abs(s[i]) >= 1e6 ? (s[i] / 1e6).toFixed(2) + 'M' : Math.abs(s[i]) >= 1e3 ? (s[i] / 1e3).toFixed(1) + 'K' : s[i].toFixed(0))),
  subPaint: o => { const {c, g, X, yy, i0, i1, res} = o; if(!res) return; c.strokeStyle = '#9aa0a6'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(0, yy(0)); c.lineTo(g.pw, yy(0)); c.stroke(); c.setLineDash([]);
    const seg = (arr, up, dn, w) => { c.lineWidth = w; for(let i = Math.max(1, i0); i <= i1; i++){ if(arr[i] == null || arr[i - 1] == null) continue; c.strokeStyle = arr[i] > arr[i - 1] ? up : dn; c.beginPath(); c.moveTo(X(i - 1), yy(arr[i - 1])); c.lineTo(X(i), yy(arr[i])); c.stroke(); } c.lineWidth = 1; };
    seg(res, 'rgb(76,175,81)', 'rgb(220,70,70)', 2); seg(res.smo, '#00ff00', '#800000', 1.6);
    res.ev.forEach(e => { if(e.i < i0 || e.i > i1) return; c.fillStyle = e.k === 'b' ? '#00c853' : '#ff3b30'; c.beginPath(); c.arc(X(e.i), yy(res[e.i]), 4.5, 0, 7); c.fill(); }); }});

/* ============ 3. BTC Cycle Top trigger (MA 111 crosses above 2 x MA 350, daily) ============ */
push({id: 'lab_pic', name: 'BTC Cycle Top trigger (test)', pane: 'overlay',
  prm: {defs: {f: 111, s: 350, m: 2}, nums: [NUMP('f', 'Fast MA (days)', 10, 500), NUMP('s', 'Slow MA (days)', 50, 1000), NUMP('m', 'Slow MA multiplier', 1, 5, .1)]},
  colNames: {'255,255,255': 'MA 111 line and flag', '255,59,48': 'MA 350 x 2 line'},
  alerts: [{k: 'top', name: 'Cycle top trigger: MA 111 crossed above MA 350 x 2 (daily)'}],
  calc: r => { const q = P('lab_pic'), F = Math.round(pn(q, 'f', 111)), Sl = Math.round(pn(q, 's', 350)), M = pn(q, 'm', 2), st = step(r); if(st < 20 * H1 || st > 30 * H1) return {off: 'Switch to the daily chart (1d) for the cycle top lines'};
    const cl = r.map(x => x.c), a = smaA(cl, F), b = smaA(cl, Sl).map(v => v == null ? null : v * M), ev = []; for(let i = 1; i < r.length; i++) if(a[i - 1] != null && b[i - 1] != null && a[i - 1] <= b[i - 1] && a[i] > b[i]) ev.push({i, k: 'top'});
    return {a, b, ev, short: b.every(v => v == null) ? 'Needs ' + Sl + ' daily candles: scroll back to load more history' : ''}; },
  alertHits: (r, R) => R && R.ev || [],
  over: a => { const {c, g, X, Y, res} = a; if(!res) return; if(res.off || res.short){ c.font = '12px system-ui,sans-serif'; c.fillStyle = '#8b8f9a'; c.fillText('Cycle top: ' + (res.off || res.short), 10, g.mT + 62); if(res.off) return; }
    line(a, res.b, '#ff3b30', 2); line(a, res.a, '#ffffff', 2); res.ev.forEach(e => { const r = a.d[e.i], x = X(e.i); tag(c, x, Y(r.h), '🏁 CYCLE TOP', '#ffffff', '#000', true); }); }});

/* ============ 4. Dumb Money Oscillator ============ */
push({id: 'lab_dumb', name: 'Dumb Money Oscillator (test)', pane: 'sub', range: [0, 100], lines: [20, 50, 80],
  prm: {defs: {rsi: 14, ob: 70, os: 30, win: 10}, nums: [NUMP('rsi', 'RSI length', 2, 100), NUMP('ob', 'RSI overbought', 50, 99), NUMP('os', 'RSI oversold', 1, 50), NUMP('win', 'High / low window (candles)', 2, 100)]},
  colNames: {'255,152,0': 'Retail chasing / panic', '154,160,166': 'Neutral line', '255,160,60': 'Zone lines'},
  alerts: [{k: 'buy', name: 'Dumb money BUYING: retail chasing a high (RSI overbought at a new high)'}, {k: 'sell', name: 'Dumb money SELLING: retail panic at a low (RSI oversold at a new low)'}],
  calc: r => { const q = P('lab_dumb'), cl = r.map(x => x.c), rsi = rsiA(cl, Math.round(pn(q, 'rsi', 14))), OB = pn(q, 'ob', 70), OS = pn(q, 'os', 30), W = Math.round(pn(q, 'win', 10)); let osc = 50; const ev = [];
    const o = r.map((x, i) => { if(rsi[i] == null || i < W) return null; let hi = -Infinity, lo = Infinity; for(let k = i - W + 1; k <= i; k++){ hi = Math.max(hi, cl[k]); lo = Math.min(lo, cl[k]); } const b = rsi[i] > OB && cl[i] === hi, s = rsi[i] < OS && cl[i] === lo; if(b) ev.push({i, k: 'buy'}); if(s) ev.push({i, k: 'sell'}); osc = b ? 80 : s ? 20 : osc * .95 + 2.5; return osc; }); o.ev = ev; return o; },
  alertHits: (r, R) => R && R.ev || [],
  subPaint: o => { const {c, g, X, yy, i0, i1, res} = o; if(!res) return; c.setLineDash([5, 4]); [[80, '#ffa03c'], [20, '#ffa03c'], [50, '#9aa0a6']].forEach(z => { c.strokeStyle = z[1]; c.beginPath(); c.moveTo(0, yy(z[0])); c.lineTo(g.pw, yy(z[0])); c.stroke(); }); c.setLineDash([]);
    c.lineWidth = 2; for(let i = Math.max(1, i0); i <= i1; i++){ const v = res[i], u = res[i - 1]; if(v == null || u == null) continue; c.strokeStyle = v > 70 || v < 30 ? '#ff9800' : '#9aa0a6'; c.beginPath(); c.moveTo(X(i - 1), yy(u)); c.lineTo(X(i), yy(v)); c.stroke(); } c.lineWidth = 1;
    c.font = '700 10px system-ui,sans-serif'; c.fillStyle = '#ff9800'; c.textAlign = 'right'; c.fillText('Retail buying', g.pw - 6, yy(80) - 3); c.fillText('Retail panic', g.pw - 6, yy(20) + 12); c.textAlign = 'left'; }});

/* ============ 5. Trade with Confluence: strategy tester (momentum reversal) ============ */
function twcCalc(r){ const q = P('lab_twc'), n = r.length, cl = r.map(x => x.c), osc = emaA(rsiA(cl, Math.round(pn(q, 'rsi', 14))), Math.round(pn(q, 'sm', 5))), A = atrA(r, 14), e200 = emaA(cl, 200), out = [];
  const SL = pn(q, 'sl', 1.5), T = [pn(q, 't1', 1), pn(q, 't2', 1.5), pn(q, 't3', 2.5)], PP = [.4, .3, .3], MX = Math.round(pn(q, 'mx', 48)), dir = q.dir || 'both', tf = q.trend !== 'off'; let busy = -1;
  for(let i = 2; i < n - 1; i++){ const o = osc[i], s = osc[i] - osc[i - 1], sp = osc[i - 1] - osc[i - 2]; if(o == null || osc[i - 2] == null || A[i] == null) continue; let side = null;
    if(o < 40 && s > 0 && sp <= 0) side = 'b'; else if(o > 60 && s < 0 && sp >= 0) side = 's'; if(!side || (dir !== 'both' && dir !== side)) continue;
    if(tf && (e200[i] == null || (side === 'b' && cl[i] < e200[i]) || (side === 's' && cl[i] > e200[i]))) continue; const j = i + 1; if(j <= busy) continue;
    const sd = side === 'b' ? 1 : -1, e = r[j].o, sl0 = e - sd * SL * A[i], tps = T.map(m => e + sd * m * A[i]); let sl = sl0, w = 0, part = 0, hits = 0, end = -1, res = 'open';
    for(let k = j; k < Math.min(n, j + MX); k++){ const x = r[k]; if(sd > 0 ? x.l <= sl : x.h >= sl){ part += (1 - w) * sd * (sl - e) / e; end = k; res = hits ? 'be' : 'sl'; break; }
      while(hits < 3 && (sd > 0 ? x.h >= tps[hits] : x.l <= tps[hits])){ part += PP[hits] * sd * (tps[hits] - e) / e; w += PP[hits]; hits++; if(hits === 1) sl = e; }
      if(hits === 3){ end = k; res = 'tp'; break; } if(k === j + MX - 1){ part += (1 - w) * sd * (x.c - e) / e; end = k; res = 'time'; } }
    busy = end >= 0 ? end : n; out.push({i, j, side, e, sl0, tps, end, res, ret: part, slD: SL * A[i] / e, hits}); }
  /* pretend account: risk % of balance per trade, leverage cap, fee per side */
  const risk = pn(q, 'risk', 2) / 100, lev = pn(q, 'lev', 5), fee = (+q.fee >= 0 ? +q.fee : .06) / 100; let bal = 1000, peak = 1000, dd = 0, gw = 0, gl = 0, wins = 0, sumR = 0, nC = 0;
  out.forEach(t => { if(t.res === 'open') return; nC++; const net = t.ret - 2 * fee, notional = Math.min(bal * risk / t.slD, bal * lev), pnl = notional * net; bal += pnl; if(pnl > 0){ wins++; gw += pnl; } else gl -= pnl; sumR += net / t.slD; peak = Math.max(peak, bal); dd = Math.max(dd, (peak - bal) / peak); });
  return {t: out, st: {n: nC, win: nC ? wins / nC * 100 : 0, avgR: nC ? sumR / nC : 0, pf: gl ? gw / gl : null, ret: (bal / 1000 - 1) * 100, dd: dd * 100, days: n > 1 ? Math.round((r[n - 1].t - r[0].t) / DAY) : 0}}; }
push({id: 'lab_twc', name: 'Trade with Confluence strategy (test)', pane: 'overlay',
  prm: {defs: {rsi: 14, sm: 5, trend: 'on', dir: 'both', sl: 1.5, t1: 1, t2: 1.5, t3: 2.5, mx: 48, risk: 2, lev: 5, fee: .02}, nums: [NUMP('rsi', 'RSI length', 2, 100), NUMP('sm', 'Smoothing', 1, 50), NUMP('sl', 'Stop: x ATR', .25, 10, .25), NUMP('t1', 'TP1: x ATR (closes 40%)', .1, 20, .1), NUMP('t2', 'TP2: x ATR (closes 30%)', .1, 20, .1), NUMP('t3', 'TP3: x ATR (closes 30%)', .1, 30, .1), NUMP('mx', 'Close after (candles)', 2, 500), NUMP('risk', 'Test account: risk per trade (%)', .1, 20, .1), NUMP('lev', 'Test account: max leverage (x)', 1, 50), NUMP('fee', 'Fee per side (%)', 0, 1, .01)], sels: [['trend', 'EMA 200 trend filter', [['on', 'On'], ['off', 'Off']]], ['dir', 'Direction', [['both', 'Longs and shorts'], ['b', 'Longs only'], ['s', 'Shorts only']]]]},
  colNames: {'63,185,122': 'Targets and wins', '229,83,75': 'Stop and losses', '180,185,198': 'Entry'},
  alerts: [{k: 'b', name: 'Confluence strategy: LONG entry (momentum reversal)'}, {k: 's', name: 'Confluence strategy: SHORT entry (momentum reversal)'}],
  calc: r => twcCalc(r),
  alertHits: (r, R) => (R && R.t || []).map(t => ({i: t.i, k: t.side})),
  over: a => { const {c, g, X, Y, res, i0, i1} = a; if(!res) return; const show = res.t.filter(t => t.end >= i0 - 2 && t.i <= i1 + 2).slice(-12);
    show.forEach(t => { const xs = X(t.j), xe = X(t.end >= 0 ? t.end : a.d.length - 1) + 4, sd = t.side === 'b' ? 1 : -1, far = t.tps[2]; c.fillStyle = 'rgba(229,83,75,.12)'; c.fillRect(xs, Math.min(Y(t.e), Y(t.sl0)), xe - xs, Math.abs(Y(t.sl0) - Y(t.e))); c.fillStyle = 'rgba(63,185,122,.11)'; c.fillRect(xs, Math.min(Y(t.e), Y(far)), xe - xs, Math.abs(Y(far) - Y(t.e)));
      hline(a, t.e, xs, xe, '#b4b9c6', 1, [4, 3]); hline(a, t.sl0, xs, xe, '#e5534b', 1.2); t.tps.forEach((p, k) => hline(a, p, xs, xe, '#3fb97a', 1, null, k === 2 ? '' : ''));
      const r0 = a.d[t.i], good = t.res === 'tp' || (t.res === 'be' && t.hits > 0) || (t.res === 'time' && t.ret > 0); tag(c, X(t.i), sd > 0 ? Y(r0.l) : Y(r0.h), (sd > 0 ? 'BUY' : 'SELL') + (t.res === 'open' ? '' : good ? ' ✓' : ' ✗'), sd > 0 ? '#3fb97a' : '#e5534b', '#fff', sd < 0); }); },
  panel: a => { const r = a.res; if(!r) return null; const s = r.st, q = P('lab_twc'), col = s.ret >= 0 ? '#3fb97a' : '#e5534b';
    return {pos: 'bl', title: 'Confluence strategy: last ' + s.days + ' days on this chart', rows: [[['Trades ' + s.n + ' · won ' + s.win.toFixed(0) + '%', '#e8e8ea'], ['Avg ' + (s.avgR >= 0 ? '+' : '') + s.avgR.toFixed(2) + 'R · PF ' + (s.pf == null ? '-' : s.pf.toFixed(2)), s.avgR >= 0 ? '#3fb97a' : '#e5534b']], [['$1,000 at ' + (+q.risk || 2) + '% risk, ' + (+q.lev || 5) + 'x', '#8b8f9a'], [(s.ret >= 0 ? '+' : '') + s.ret.toFixed(1) + '%, max DD ' + s.dd.toFixed(1) + '%', col]], [['Backtest: best on 2h with the trend filter and low (maker) fees. Not a promise.', '#8b8f9a']]]}; }});

/* ============ 6. 24h volume: grid bot quality ============ */
push({id: 'lab_gvol', name: '24h volume: grid bot quality (test)', pane: 'overlay',
  colNames: {'229,83,75': 'Poor', '190,115,3': 'Okay', '47,123,255': 'Good', '63,185,122': 'Great'},
  calc: r => { const n = r.length; if(n < 2) return null; const t1 = r[n - 1].t, st = step(r); if(st > DAY) return {off: 1}; let q = 0; for(let i = n - 1; i >= 0 && r[i].t > t1 - DAY + st / 2; i--) q += r[i].v * r[i].c; return {q}; },
  panel: a => { const R = a.res; if(!R) return null; if(R.off) return {pos: 'br', title: '24h volume', rows: [[['Use a time frame of 1 day or less', '#8b8f9a']]]}; const v = R.q, g = v < 1e7 ? ['Poor (under $10M)', '#e5534b'] : v < 3e7 ? ['Okay ($10M to $30M)', 'rgb(190,115,3)'] : v < 1e8 ? ['Good ($30M to $100M)', '#2f7bff'] : ['Great (over $100M)', '#3fb97a'];
    const f = v >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : v >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + Math.round(v / 1e3) + 'K';
    return {pos: 'br', title: '24h volume · grid bot quality', rows: [[['This market', '#e8e8ea'], [f, g[1]]], [['Rating', '#e8e8ea'], [g[0], g[1]]], [['From this exchange\'s candles on this chart', '#6b6f7a']]]}; }});

/* ============ 7. TTM Ribbon: 6 MAs (SMA or EMA) with MA1 / MA2 cross signals ============ */
const RIB = [['a', 13, '#82ec90'], ['b', 21, '#ffffff'], ['c', 50, '#eb8322'], ['d', 100, '#f44444'], ['e', 200, '#0cc3f6'], ['f', 300, '#db68ef']];
push({id: 'lab_rib', name: 'TTM Ribbon with signals (test)', pane: 'overlay',
  prm: {defs: Object.assign({ty: 'sma', sig: 'on'}, ...RIB.map(x => ({[x[0]]: x[1]}))), nums: RIB.map((x, k) => NUMP(x[0], 'MA ' + (k + 1) + ' length', 2, 1000)), sels: [['ty', 'MA type', [['sma', 'SMA (simple)'], ['ema', 'EMA (exponential)']]], ['sig', 'Long / short labels (MA 1 crosses MA 2)', ON]]},
  colNames: {'130,236,144': 'MA 1', '255,255,255': 'MA 2', '235,131,34': 'MA 3', '244,68,68': 'MA 4', '12,195,246': 'MA 5', '219,104,239': 'MA 6', '0,200,83': 'Long label', '213,0,0': 'Short label'},
  alerts: [{k: 'l', name: 'Ribbon LONG: MA 1 crossed above MA 2'}, {k: 's', name: 'Ribbon SHORT: MA 1 crossed below MA 2'}],
  calc: r => { const q = P('lab_rib'), cl = r.map(x => x.c), f = q.ty === 'ema' ? emaA : smaA, M = RIB.map(x => ({col: x[2], n: Math.round(pn(q, x[0], x[1])), v: f(cl, Math.round(pn(q, x[0], x[1])))})), ev = [], a = M[0].v, b = M[1].v;
    for(let i = 1; i < r.length; i++){ if(a[i - 1] == null || b[i - 1] == null) continue; if(a[i - 1] <= b[i - 1] && a[i] > b[i]) ev.push({i, k: 'l'}); else if(a[i - 1] >= b[i - 1] && a[i] < b[i]) ev.push({i, k: 's'}); } return {M, ev}; },
  alertHits: (r, R) => R && R.ev || [],
  over: a => { const {c, X, Y, res, i0, i1} = a; if(!res) return; res.M.slice().reverse().forEach(m => line(a, m.v, m.col, 1.4)); if(P('lab_rib').sig === 'off') return;
    res.ev.forEach(e => { if(e.i < i0 || e.i > i1) return; const r = a.d[e.i], up = e.k === 'l'; tag(c, X(e.i), up ? Y(r.l) : Y(r.h), up ? 'LONG' : 'SHORT', up ? '#00c853' : '#d50000', '#fff', !up); }); }});

/* ============ 8. Extra key levels: last year's monthly + quarterly highs / lows, 200-day SMA ============ */
const MN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
push({id: 'lab_lyl', name: 'Last year\'s levels + 200-day SMA (test)', pane: 'overlay',
  prm: {defs: {qq: 'on', mm: 'off', ma: 'on', tol: .15}, nums: [NUMP('tol', 'Merge labels within (% of price)', 0, 2, .05)], sels: [['qq', 'Last year\'s quarterly highs / lows', ON], ['mm', 'Last year\'s monthly highs / lows', ON], ['ma', '200-day SMA (daily and weekly charts)', ON]]},
  colNames: {'232,176,56': 'Quarterly levels', '160,160,170': 'Monthly levels', '34,150,245': '200-day SMA'},
  calc: () => null,
  over: a => { const {c, g, X, Y, S, d} = a, q = P('lab_lyl'), D = fetchOnce(a, 'lyl|' + S.ex + '|' + S.sym, () => a.daily(S.sym, 1000)); if(!D || D.length < 30){ c.font = '12px system-ui,sans-serif'; c.fillStyle = '#8b8f9a'; c.fillText('Last year\'s levels: loading daily candles…', 10, g.mT + 78); return; }
    const ly = new Date(D[D.length - 1].t).getUTCFullYear() - 1, lv = [], add = (v, lab, col) => { if(v > 0 && isFinite(v)) lv.push({v, lab, col}); };
    if(q.qq !== 'off') for(let k = 0; k < 4; k++){ const xs = D.filter(x => { const t = new Date(x.t); return t.getUTCFullYear() === ly && Math.floor(t.getUTCMonth() / 3) === k; }); if(xs.length){ add(Math.max(...xs.map(x => x.h)), 'PY Q' + (k + 1) + ' H', '#e8b038'); add(Math.min(...xs.map(x => x.l)), 'PY Q' + (k + 1) + ' L', '#e8b038'); } }
    if(q.mm === 'on') for(let k = 0; k < 12; k++){ const xs = D.filter(x => { const t = new Date(x.t); return t.getUTCFullYear() === ly && t.getUTCMonth() === k; }); if(xs.length){ add(Math.max(...xs.map(x => x.h)), 'PY ' + MN[k] + ' H', '#a0a0aa'); add(Math.min(...xs.map(x => x.l)), 'PY ' + MN[k] + ' L', '#a0a0aa'); } }
    /* merge labels on (almost) the same price */
    lv.sort((x, y) => x.v - y.v); const tol = (+q.tol >= 0 ? +q.tol : .15) / 100, M = []; lv.forEach(z => { const m = M[M.length - 1]; if(m && Math.abs(z.v - m.v) / m.v <= tol){ m.lab += ' / ' + z.lab; } else M.push(Object.assign({}, z)); });
    const yT = g.mT, yB = g.mB; M.forEach(z => { const y = Y(z.v); if(y < yT - 2 || y > yB + 2) return; hline(a, z.v, 0, g.pw, z.col, 1.1, [6, 4], z.lab, true); });
    if(q.ma !== 'off'){ const st = step(d); if(st >= 20 * H1){ const ma = smaA(D.map(x => x.c), 200), byT = {}; D.forEach((x, i) => { byT[Math.floor(x.t / DAY)] = ma[i]; }); const s = d.map(x => { const v = byT[Math.floor((x.t + (st > 2 * DAY ? st - DAY : 0)) / DAY)]; return v == null ? null : v; }); line(a, s, '#2296f5', 2); } } }});

/* ============ 9. Central Pivot Range (CPR) ============ */
function cprKey(t, per){ const D = new Date(t); return per === 'M' ? D.getUTCFullYear() * 12 + D.getUTCMonth() : per === 'W' ? Math.floor((t - 4 * DAY) / (7 * DAY)) : Math.floor(t / DAY); }
push({id: 'lab_cpr', name: 'Central Pivot Range (test)', pane: 'overlay',
  prm: {defs: {per: 'D', lv: 2, fut: 'on', n: 5}, nums: [NUMP('lv', 'Support / resistance levels (0 to 3)', 0, 3), NUMP('n', 'Periods to show', 1, 30)], sels: [['per', 'Period', [['D', 'Daily'], ['W', 'Weekly'], ['M', 'Monthly']]], ['fut', 'Next period\'s CPR (from the period so far)', ON]]},
  colNames: {'232,176,56': 'Pivot', '47,123,255': 'CPR band (TC / BC)', '63,185,122': 'Support (S1-S3)', '229,83,75': 'Resistance (R1-R3)'},
  alerts: [{k: 'up', name: 'Price closed above the CPR (top of the band)'}, {k: 'dn', name: 'Price closed below the CPR (bottom of the band)'}],
  calc: r => { const q = P('lab_cpr'), per = q.per || 'D', G = []; r.forEach((x, i) => { const k = cprKey(x.t, per), g = G[G.length - 1]; if(g && g.k === k){ g.h = Math.max(g.h, x.h); g.l = Math.min(g.l, x.l); g.c = x.c; g.b = i; } else G.push({k, a: i, b: i, h: x.h, l: x.l, c: x.c}); });
    const lv = (h, l, c) => { const p = (h + l + c) / 3, bc = (h + l) / 2, tc = 2 * p - bc; return {p, tc: Math.max(tc, bc), bc: Math.min(tc, bc), r1: 2 * p - l, s1: 2 * p - h, r2: p + (h - l), s2: p - (h - l), r3: h + 2 * (p - l), s3: l - 2 * (h - p)}; };
    const out = []; for(let k = 1; k < G.length; k++) out.push(Object.assign({a: G[k].a, b: G[k].b}, lv(G[k - 1].h, G[k - 1].l, G[k - 1].c))); const g = G[G.length - 1], fut = g ? Object.assign({a: g.b + 1, b: g.b + Math.max(4, g.b - g.a + 1)}, lv(g.h, g.l, g.c)) : null;
    const ev = [], cur = out[out.length - 1]; if(cur) for(let i = Math.max(cur.a + 1, r.length - 6); i < r.length; i++){ if(r[i - 1].c <= cur.tc && r[i].c > cur.tc) ev.push({i, k: 'up'}); if(r[i - 1].c >= cur.bc && r[i].c < cur.bc) ev.push({i, k: 'dn'}); } return {out, fut, ev}; },
  alertHits: (r, R) => R && R.ev || [],
  over: a => { const {c, g, X, Y, res} = a, q = P('lab_cpr'); if(!res) return; const N = Math.round(pn(q, 'n', 5)), LV = Math.max(0, Math.min(3, Math.round(+q.lv >= 0 ? +q.lv : 2))), w = g.w;
    const draw = (z, fut) => { const x1 = X(z.a) - w / 2, x2 = X(z.b) + w / 2; if(x2 < 0 || x1 > g.pw) return; c.globalAlpha = fut ? .6 : 1; c.fillStyle = 'rgba(47,123,255,.16)'; c.fillRect(x1, Y(z.tc), x2 - x1, Y(z.bc) - Y(z.tc));
      hline(a, z.tc, x1, x2, '#2f7bff', 1.2, fut ? [4, 3] : null, fut ? 'NEXT TC' : 'TC', true); hline(a, z.bc, x1, x2, '#2f7bff', 1.2, fut ? [4, 3] : null, fut ? 'NEXT BC' : 'BC', true); hline(a, z.p, x1, x2, '#e8b038', 1.5, fut ? [4, 3] : null, fut ? 'NEXT P' : 'P', true);
      for(let k = 1; k <= LV; k++){ hline(a, z['r' + k], x1, x2, '#e5534b', 1, fut ? [4, 3] : [6, 3], 'R' + k, true); hline(a, z['s' + k], x1, x2, '#3fb97a', 1, fut ? [4, 3] : [6, 3], 'S' + k, true); } c.globalAlpha = 1; };
    res.out.slice(-N).forEach(z => draw(z, false)); if(q.fut !== 'off' && res.fut) draw(res.fut, true); }});

/* ============ 10. 4hr Long & Short (Stoch RSI with RSI, daily EMA and MACD filters) ============ */
function stochK(cl, q){ const rs = rsiA(cl, Math.round(pn(q, 'rl', 5))), SL = Math.round(pn(q, 'stl', 23)), raw = rs.map((v, i) => { if(v == null || i < SL) return null; let lo = Infinity, hi = -Infinity; for(let k = i - SL + 1; k <= i; k++){ if(rs[k] == null) return null; lo = Math.min(lo, rs[k]); hi = Math.max(hi, rs[k]); } return hi !== lo ? (v - lo) / (hi - lo) * 100 : 0; });
  const k = smaA(raw, Math.round(pn(q, 'ks', 13))), ke = emaA(k, Math.round(pn(q, 'el', 2))); return {k, ke}; }
const xUp = (a, b, i) => a[i - 1] != null && b[i - 1] != null && a[i] != null && b[i] != null && a[i - 1] <= b[i - 1] && a[i] > b[i], xDn = (a, b, i) => a[i - 1] != null && b[i - 1] != null && a[i] != null && b[i] != null && a[i - 1] >= b[i - 1] && a[i] < b[i];
push({id: 'lab_ls4', name: '4hr Long & Short, Stoch RSI (test)', pane: 'sub', range: [0, 100], lines: [42, 50],
  prm: {defs: {rl: 5, stl: 23, ks: 13, el: 2, llo: 0, lhi: 42, slo: 45, shi: 100, rf: 'on', rcl: 14, rmax: 60, rmin: 40, macd: 'on', dema: 50}, nums: [NUMP('rl', 'RSI length', 2, 50), NUMP('stl', 'Stochastic length', 2, 100), NUMP('ks', 'K smoothing', 1, 50), NUMP('el', 'Signal EMA length', 1, 20), NUMP('llo', 'Long zone: from', 0, 100), NUMP('lhi', 'Long zone: to', 0, 100), NUMP('slo', 'Short zone: from', 0, 100), NUMP('shi', 'Short zone: to', 0, 100), NUMP('rcl', 'RSI filter length', 2, 50), NUMP('rmax', 'RSI filter: max for longs', 1, 100), NUMP('rmin', 'RSI filter: min for shorts', 0, 99), NUMP('dema', 'Confirmed: daily EMA length', 5, 400)], sels: [['rf', 'RSI filter', [['on', 'On'], ['off', 'Off']]], ['macd', 'Confirmed: MACD histogram agrees', [['on', 'On'], ['off', 'Off']]]]},
  colNames: {'64,255,0': 'Long dot', '255,0,0': 'Short dot', '231,234,241': 'Early long (2h)', '255,247,0': 'Early long (3h)', '255,120,120': 'Early short (2h)', '255,0,242': 'Early short (3h)', '0,0,255': 'Upper fill', '128,0,128': 'Lower fill'},
  alerts: [{k: 'l', name: 'LONG signal (Stoch RSI crossed up in the long zone)'}, {k: 's', name: 'SHORT signal (Stoch RSI crossed down in the short zone)'}, {k: 'lc', name: 'LONG CONFIRMED (above the daily EMA, MACD agrees)'}, {k: 'sc', name: 'SHORT CONFIRMED (below the daily EMA, MACD agrees)'}, {k: 'el2', name: 'Early long from 2h (on the 4h chart)'}, {k: 'el3', name: 'Early long from 3h (on the 4h chart)'}, {k: 'es2', name: 'Early short from 2h (on the 4h chart)'}, {k: 'es3', name: 'Early short from 3h (on the 4h chart)'}],
  calc: (r, S) => { const q = P('lab_ls4'), cl = r.map(x => x.c), {k, ke} = stochK(cl, q), rc = rsiA(cl, Math.round(pn(q, 'rcl', 14))), ev = [], rf = q.rf !== 'off', LL = +q.llo || 0, LH = pn(q, 'lhi', 42), SLo = pn(q, 'slo', 45), SH = pn(q, 'shi', 100), RM = pn(q, 'rmax', 60), Rm = +q.rmin >= 0 ? +q.rmin : 40;
    const e12 = emaA(cl, 12), e26 = emaA(cl, 26), mc = cl.map((_, i) => e12[i] != null && e26[i] != null ? e12[i] - e26[i] : null), sg = emaA(mc, 9), hist = mc.map((v, i) => v != null && sg[i] != null ? v - sg[i] : null);
    for(let i = 1; i < r.length; i++){ if(xUp(k, ke, i) && k[i] >= LL && k[i] <= LH && (!rf || (rc[i] != null && rc[i] < RM))) ev.push({i, k: 'l'}); if(xDn(k, ke, i) && k[i] >= SLo && k[i] <= SH && (!rf || (rc[i] != null && rc[i] > Rm))) ev.push({i, k: 's'}); }
    return {k, ke, ev, hist}; },
  alertHits: (r, R) => (R && R.all) || (R && R.ev) || [],
  subPaint: o => { const {c, g, X, yy, i0, i1, res, S, d} = o; if(!res) return; const q = P('lab_ls4'), k = res.k;
    /* confirmed (daily EMA + MACD) and early signals (2h / 3h, only on the 4h chart) need other candles: fetched once and cached */
    const st = step(d), key = S.ex + '|' + S.sym, A = {repaint: () => { try{ window.TTM_REPAINT(); }catch(e){} }}, all = res.ev.slice();
    const D = fetchOnce(A, 'ls4d|' + key, () => (window.TTM_CAND ? window.TTM_CAND(S.sym, '1d', 400) : Promise.reject())), DE = Math.round(pn(q, 'dema', 50));
    if(D && D.length > DE){ const de = emaA(D.map(x => x.c), DE), byT = D.map((x, i) => [x.t, de[i]]); const dAt = t => { let v = null; for(let j = byT.length - 1; j >= 0; j--){ if(byT[j][0] + DAY <= t + st){ v = byT[j][1]; break; } } return v; };
      res.ev.forEach(e => { const dv = dAt(d[e.i].t), mh = res.hist[e.i]; if(dv == null) return; if(e.k === 'l' && d[e.i].c > dv && (q.macd === 'off' || mh > 0)) all.push({i: e.i, k: 'lc'}); if(e.k === 's' && d[e.i].c < dv && (q.macd === 'off' || mh < 0)) all.push({i: e.i, k: 'sc'}); }); }
    if(Math.abs(st - 4 * H1) < 6e4){ const Hh = fetchOnce(A, 'ls4h|' + key, () => (window.TTM_CAND ? window.TTM_CAND(S.sym, '1h', 1000) : Promise.reject()));
      if(Hh && Hh.length > 100){ [[2, 'el2', 'es2'], [3, 'el3', 'es3']].forEach(z => { const B = []; Hh.forEach(x => { const b = Math.floor(x.t / (z[0] * H1)), g2 = B[B.length - 1]; if(g2 && g2.b === b){ g2.c = x.c; g2.end = x.t + H1; } else B.push({b, t: b * z[0] * H1, c: x.c, end: x.t + H1}); });
        const kk = stochK(B.map(x => x.c), q); for(let i = 1; i < B.length; i++){ if(B[i].end > B[i].t + z[0] * H1 + 1) continue; const at = idxAt(d, B[i].end - 1); if(at < 0) continue; if(xUp(kk.k, kk.ke, i) && kk.k[i] >= (+q.llo || 0) && kk.k[i] <= pn(q, 'lhi', 42)) all.push({i: at, k: z[1]}); if(xDn(kk.k, kk.ke, i) && kk.k[i] >= pn(q, 'slo', 45) && kk.k[i] <= pn(q, 'shi', 100)) all.push({i: at, k: z[2]}); } }); } }
    res.all = all.sort((x, y) => x.i - y.i);
    for(let i = Math.max(1, i0); i <= i1; i++){ if(k[i] == null || k[i - 1] == null) continue; const up = k[i] >= 50, al = Math.min(.9, Math.abs(k[i] - 50) / 50 * .9); c.fillStyle = up ? 'rgba(0,0,255,' + al.toFixed(2) + ')' : 'rgba(128,0,128,' + al.toFixed(2) + ')'; const x0 = X(i - 1), x1 = X(i); c.fillRect(x0, Math.min(yy(50), yy(k[i])), x1 - x0 + .5, Math.abs(yy(k[i]) - yy(50))); }
    c.lineWidth = 2; for(let i = Math.max(1, i0); i <= i1; i++){ if(k[i] == null || k[i - 1] == null) continue; const t = Math.max(0, Math.min(1, k[i] / 100)); c.strokeStyle = 'rgb(' + Math.round(128 * (1 - t)) + ',0,' + Math.round(128 * (1 - t) + 255 * t) + ')'; c.beginPath(); c.moveTo(X(i - 1), yy(k[i - 1])); c.lineTo(X(i), yy(k[i])); c.stroke(); } c.lineWidth = 1;
    const CO = {l: ['#40ff00', 4], s: ['#ff0000', 4], lc: ['#62ff00', 6.5], sc: ['#fc0000', 6.5], el2: ['#e7eaf1', 3.5], el3: ['#fff700', 3.5], es2: ['#ff7878', 3.5], es3: ['#ff00f2', 3.5]};
    all.forEach(e => { if(e.i < i0 || e.i > i1 || k[e.i] == null) return; const z = CO[e.k]; c.strokeStyle = z[0]; c.lineWidth = 2.2; c.beginPath(); c.arc(X(e.i), yy(k[e.i]), z[1], 0, 7); c.stroke(); if(e.k === 'lc' || e.k === 'sc'){ c.fillStyle = z[0]; c.fill(); } }); c.lineWidth = 1; }});

/* ============ 11. TTM Long/Short with Targets (RSI 30 / 70 entries, ATR stop, Fibonacci targets) ============ */
function lstCalc(r){ const q = P('lab_lst'), n = r.length, cl = r.map(x => x.c), rsi = rsiA(cl, Math.round(pn(q, 'rsi', 14))), A = atrA(r, Math.round(pn(q, 'atr', 14))), st = step(r), mins = st / 6e4;
  const LB = Math.round(+q.lb > 0 ? +q.lb : mins <= 5 ? 50 : mins <= 60 ? 100 : 150), OS = pn(q, 'os', 30), OB = pn(q, 'ob', 70), SLM = pn(q, 'sl', 1.5), F = [pn(q, 'f1', 1.272), pn(q, 'f2', 1.618), pn(q, 'f3', 2)], CU = [+q.c1 || 0, +q.c2 || 0, +q.c3 || 0, +q.c4 || 0], part = q.ex === 'part', dir = q.dir || 'both';
  const out = []; let tr = null;
  for(let i = LB; i < n; i++){ const x = r[i];
    if(tr){ const L = tr.side === 'b', ev = tr.ev;
      for(let k = 0; k < tr.tps.length; k++){ const t = tr.tps[k]; if(t.hit < 0 && (L ? x.c >= t.p : x.c <= t.p)){ t.hit = i; ev.push({i, k: 'tp' + t.n}); if(part){ tr.part += t.w * (L ? 1 : -1) * (t.p - tr.e) / tr.e; tr.left -= t.w; } if(!tr.be){ tr.be = true; tr.sl = tr.e; ev.push({i, k: 'be'}); } } }
      const last = tr.tps[tr.tps.length - 1], slHit = L ? x.c <= tr.sl : x.c >= tr.sl;
      if(slHit || last.hit >= 0){ const px = slHit ? x.c : last.p; tr.part += tr.left * (L ? 1 : -1) * (px - tr.e) / tr.e; tr.left = 0; tr.end = i; tr.res = slHit ? (tr.be ? 'be' : 'sl') : 'tp'; if(slHit) ev.push({i, k: 'sl'}); out.push(tr); tr = null; }
      continue; }
    if(rsi[i] == null || rsi[i - 1] == null || A[i] == null) continue; let side = null; if(rsi[i - 1] <= OS && rsi[i] > OS) side = 'b'; else if(rsi[i - 1] >= OB && rsi[i] < OB) side = 's'; if(!side || (dir !== 'both' && dir !== side)) continue;
    let hi = -Infinity, lo = Infinity; for(let k = i - LB + 1; k <= i; k++){ hi = Math.max(hi, r[k].h); lo = Math.min(lo, r[k].l); } const rg = hi - lo, e = x.c, L = side === 'b'; if(!(rg > 0)) continue;
    let hp = -Infinity; for(let k = i - LB + 1; k < i; k++) hp = Math.max(hp, r[k].h); const brk = x.c > hp;   /* closed above the range's earlier high = breakout (uses the candles before this one) */
    let t4 = L ? [lo + rg * .379, lo + rg * .49, lo + rg * .615, lo + rg * .78] : [hi - rg * .379, hi - rg * .49, hi - rg * .615, hi - rg * .78];
    if(L && brk){ t4[0] = hi + rg * F[0]; t4[1] = hi + rg * F[1]; t4[2] = hi + rg * F[2]; }
    t4 = t4.map((v, k) => CU[k] > 0 ? CU[k] : v);
    /* skip targets on the wrong side of the entry; no trade if even the last target is on the wrong side */
    if(L ? t4[3] <= e : t4[3] >= e) continue; const tps = t4.map((p, k) => ({n: k + 1, p, hit: -1, w: .25})).filter(t => L ? t.p > e : t.p < e); if(!tps.length) continue; tps.forEach(t => { t.w = 1 / tps.length; });
    tr = {i, side, e, sl: e - (L ? 1 : -1) * SLM * A[i], sl0: e - (L ? 1 : -1) * SLM * A[i], tps, be: false, part: 0, left: 1, end: -1, res: 'open', ev: [{i, k: side === 'b' ? 'long' : 'short'}], slD: SLM * A[i] / e, skipped: 4 - tps.length}; }
  if(tr){ tr.end = n - 1; out.push(tr); }
  const risk = pn(q, 'risk', 2) / 100, lev = pn(q, 'lev', 5), fee = (+q.fee >= 0 ? +q.fee : .06) / 100; let bal = 1000, peak = 1000, dd = 0, gw = 0, gl = 0, wins = 0, sumR = 0, nC = 0;
  out.forEach(t => { if(t.res === 'open') return; nC++; const net = t.part - 2 * fee, notional = Math.min(bal * risk / t.slD, bal * lev), pnl = notional * net; bal += pnl; if(pnl > 0){ wins++; gw += pnl; } else gl -= pnl; sumR += net / t.slD; peak = Math.max(peak, bal); dd = Math.max(dd, (peak - bal) / peak); });
  return {t: out, LB, st: {n: nC, win: nC ? wins / nC * 100 : 0, avgR: nC ? sumR / nC : 0, pf: gl ? gw / gl : null, ret: (bal / 1000 - 1) * 100, dd: dd * 100, days: n > 1 ? Math.round((r[n - 1].t - r[0].t) / DAY) : 0}}; }
push({id: 'lab_lst', name: 'TTM Long/Short with Targets (test)', pane: 'overlay',
  prm: {defs: {rsi: 14, os: 30, ob: 70, atr: 14, sl: 1.5, lb: 0, f1: 1.272, f2: 1.618, f3: 2, c1: 0, c2: 0, c3: 0, c4: 0, ex: 'tp4', dir: 'both', show: 6, risk: 2, lev: 5, fee: .06},
    nums: [NUMP('rsi', 'RSI length', 2, 100), NUMP('os', 'Long when RSI crosses up through', 1, 50), NUMP('ob', 'Short when RSI crosses down through', 50, 99), NUMP('atr', 'ATR length', 2, 100), NUMP('sl', 'Stop: x ATR', .1, 10, .1), NUMP('lb', 'Fib range: candles back (0 = auto 50 / 100 / 150)', 0, 1000), NUMP('f1', 'Breakout TP1 extension', 1, 5, .001), NUMP('f2', 'Breakout TP2 extension', 1, 5, .001), NUMP('f3', 'Breakout TP3 extension', 1, 5, .001), NUMP('c1', 'Custom TP1 price (0 = auto)', 0, 1e9, 'any'), NUMP('c2', 'Custom TP2 price (0 = auto)', 0, 1e9, 'any'), NUMP('c3', 'Custom TP3 price (0 = auto)', 0, 1e9, 'any'), NUMP('c4', 'Custom TP4 price (0 = auto)', 0, 1e9, 'any'), NUMP('show', 'Trades drawn on the chart', 1, 50), NUMP('risk', 'Test account: risk per trade (%)', .1, 20, .1), NUMP('lev', 'Test account: max leverage (x)', 1, 50), NUMP('fee', 'Fee per side (%)', 0, 1, .01)],
    sels: [['ex', 'Taking profit', [['tp4', 'All at TP4, stop to entry after TP1 (original)'], ['part', 'Equal parts at each target']]], ['dir', 'Direction', [['both', 'Longs and shorts'], ['b', 'Longs only'], ['s', 'Shorts only']]]]},
  colNames: {'149,127,5': 'Entry label', '255,0,0': 'Stop label and line', '0,118,20': 'Target labels and lines', '46,253,0': 'Target hit 🎯', '180,185,198': 'Entry line', '232,176,56': 'Stop moved to entry'},
  alerts: [{k: 'long', name: 'LONG entry (RSI crossed up through 30)'}, {k: 'short', name: 'SHORT entry (RSI crossed down through 70)'}, {k: 'tp1', name: 'TP1 hit: stop moved to entry'}, {k: 'tp2', name: 'TP2 hit'}, {k: 'tp3', name: 'TP3 hit'}, {k: 'tp4', name: 'TP4 hit: trade complete'}, {k: 'sl', name: 'Stop hit (or stopped at entry after TP1)'}],
  calc: r => lstCalc(r),
  alertHits: (r, R) => { const h = []; (R && R.t || []).forEach(t => t.ev.forEach(e => { if(e.k !== 'be') h.push({i: e.i, k: e.k}); })); return h.sort((a, b) => a.i - b.i); },
  over: a => { const {c, g, X, Y, res, i0, i1, d} = a; if(!res) return; const q = P('lab_lst'), N = Math.round(pn(q, 'show', 6)), w = g.w, f = v => v >= 100 ? v.toFixed(2) : v >= 1 ? v.toFixed(4) : v.toPrecision(4);
    const lab = (x, y, text, bg, fg) => { c.font = '700 10px system-ui,sans-serif'; const tw = c.measureText(text).width + 10; c.fillStyle = bg; c.beginPath(); if(c.roundRect) c.roundRect(x, y - 8, tw, 16, 4); else c.rect(x, y - 8, tw, 16); c.fill(); c.fillStyle = fg; c.textBaseline = 'middle'; c.fillText(text, x + 5, y + .5); c.textBaseline = 'alphabetic'; };
    res.t.slice(-N).forEach(t => { if(t.end < i0 - 2 || t.i > i1 + 2) return; const xs = X(t.i), xe = Math.max(X(t.end) + w / 2, xs + 8 * w), L = t.side === 'b', end = Math.min(xe, g.pw - 4);
      hline(a, t.e, xs, xe, '#b4b9c6', 1, [4, 3]); hline(a, t.sl0, xs, xe, '#ff0000', 1.3); if(t.be){ const xb = X(t.ev.find(e => e.k === 'be').i); hline(a, t.e, xb, xe, '#e8b038', 2); }
      t.tps.forEach(tp => { hline(a, tp.p, xs, xe, '#007614', 1.3); lab(end - 96, Y(tp.p), 'TP' + tp.n + ' ' + f(tp.p) + (tp.hit >= 0 ? ' 🎯' : ''), tp.hit >= 0 ? 'rgba(46,253,0,.18)' : '#007614', tp.hit >= 0 ? '#2efd00' : '#dedede'); });
      lab(end - 96, Y(t.sl0), 'SL ' + f(t.sl0), '#ff0000', '#f8f5f5'); lab(xs + 2, Y(t.e), (L ? 'LONG ' : 'SHORT ') + f(t.e), '#957f05', '#faf9f8');
      const r0 = d[t.i]; tag(c, xs, L ? Y(r0.l) : Y(r0.h), L ? '▲ LONG' : '▼ SHORT', L ? '#007614' : '#ff0000', '#fff', !L); }); },
  panel: a => { const r = a.res; if(!r) return null; const s = r.st, q = P('lab_lst'), col = s.ret >= 0 ? '#3fb97a' : '#e5534b';
    return {pos: 'bl', title: 'TTM Long/Short with Targets: last ' + s.days + ' days', rows: [[['Trades ' + s.n + ' · won ' + s.win.toFixed(0) + '%', '#e8e8ea'], ['Avg ' + (s.avgR >= 0 ? '+' : '') + s.avgR.toFixed(2) + 'R · PF ' + (s.pf == null ? '-' : s.pf.toFixed(2)), s.avgR >= 0 ? '#3fb97a' : '#e5534b']], [['$1,000 at ' + (+q.risk || 2) + '% risk, ' + (+q.lev || 5) + 'x', '#8b8f9a'], [(s.ret >= 0 ? '+' : '') + s.ret.toFixed(1) + '%, max DD ' + s.dd.toFixed(1) + '%', col]], [['Fib range: last ' + r.LB + ' candles. Targets on the wrong side of the entry are skipped. Not a promise.', '#8b8f9a']]]}; }});
})();
