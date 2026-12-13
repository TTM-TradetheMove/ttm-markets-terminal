// @ts-nocheck
// Indicator maths + alert rules for the closed-app LENS alerts.
// Ported 1:1 from ttmcharts.js (ema, sma, rsi, macdCalc, stochRsiCalc, atrCalc, bbCalc, stCalc, ichiCalc and the alertHits of each).
// Keep this file in step with ttmcharts.js. supabase/functions/lens-alerts/test_parity.mjs checks the two give the same hits.
export type Row = {t: number, o: number, h: number, l: number, c: number, v: number};
type Arr = (number | null)[] & any;

export const ema = (rows: Row[], n: number): Arr => { const k = 2 / (n + 1), out: any[] = []; let e: number | null = null; rows.forEach((r, i) => { e = i === 0 ? r.c : r.c * k + (e as number) * (1 - k); out.push(i >= n - 1 ? e : null); }); return out; };
export const sma = (rows: Row[], n: number): Arr => rows.map((_r, i) => i < n - 1 ? null : rows.slice(i - n + 1, i + 1).reduce((s, x) => s + x.c, 0) / n);
export const rsi = (rows: Row[], n: number): Arr => { const out: any[] = rows.map(() => null); let g = 0, l = 0; for (let i = 1; i < rows.length; i++) { const d = rows[i].c - rows[i - 1].c; if (i <= n) { g += Math.max(d, 0); l += Math.max(-d, 0); if (i === n) { g /= n; l /= n; out[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; out[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } return out; };
export const macdCalc = (rows: Row[], f: number, sl: number, sg: number): Arr => { const e = (arr: any[], n: number) => { const k = 2 / (n + 1), out: any[] = []; let p: number | null = null; arr.forEach((v) => { if (v == null) { out.push(null); return; } p = p == null ? v : v * k + p * (1 - k); out.push(p); }); return out; }, cl = rows.map((r) => r.c), ef = e(cl, f), es = e(cl, sl), mac = cl.map((_, i) => i >= sl - 1 ? ef[i] - es[i] : null), sig = e(mac, sg), hist = mac.map((v, i) => v != null && i >= sl + sg - 2 ? v - sig[i] : null), out: any = hist.slice(); out.macd = mac.map((v, i) => i >= sl + sg - 2 ? v : null); out.sig = sig.map((v, i) => i >= sl + sg - 2 ? v : null); return out; };
export const stochRsiCalc = (rows: Row[], rl: number, sl: number, ks: number, ds: number): Arr => { const r = rsi(rows, rl), raw = r.map((v: any, i: number) => { if (v == null || i < rl + sl - 1) return null; let lo = 1e9, hi = -1e9; for (let j = i - sl + 1; j <= i; j++) { if (r[j] == null) return null; lo = Math.min(lo, r[j]); hi = Math.max(hi, r[j]); } return hi === lo ? 50 : (v - lo) / (hi - lo) * 100; }), sm = (a: any[], n: number) => a.map((_v, i) => { if (i < n - 1) return null; let t = 0; for (let j = i - n + 1; j <= i; j++) { if (a[j] == null) return null; t += a[j]; } return t / n; }), k = sm(raw, ks), d = sm(k, ds), out: any = k.slice(); out.k = k; out.d = d; return out; };
export const atrCalc = (rows: Row[], n: number): Arr => { const o: any[] = []; let a: number | null = null; rows.forEach((x, i) => { const tr = i ? Math.max(x.h - x.l, Math.abs(x.h - rows[i - 1].c), Math.abs(x.l - rows[i - 1].c)) : x.h - x.l; a = i === 0 ? tr : ((a as number) * (n - 1) + tr) / n; o.push(i >= n - 1 ? a : null); }); return o; };
export const bbCalc = (rows: Row[], n: number, m: number): Arr => { const mid = sma(rows, n), up: any[] = [], lo: any[] = []; rows.forEach((_r, i) => { if (mid[i] == null) { up.push(null); lo.push(null); return; } let q = 0; for (let j = i - n + 1; j <= i; j++) q += Math.pow(rows[j].c - mid[i], 2); const sd = Math.sqrt(q / n); up.push(mid[i] + m * sd); lo.push(mid[i] - m * sd); }); const out: any = mid.slice(); out.up = up; out.lo = lo; return out; };
export const stCalc = (rows: Row[], n: number, m: number): Arr => { const at = atrCalc(rows, n), line: any[] = [], dir: number[] = []; let fu: number | null = null, fl: number | null = null, dr = 1; rows.forEach((r, i) => { if (at[i] == null) { line.push(null); dir.push(0); return; } const hl = (r.h + r.l) / 2, bu = hl + m * at[i], bl = hl - m * at[i], pc = i ? rows[i - 1].c : r.c; fu = fu == null || bu < fu || pc > fu ? bu : fu; fl = fl == null || bl > fl || pc < fl ? bl : fl; if (dr === 1 && r.c < (fl as number)) dr = -1; else if (dr === -1 && r.c > (fu as number)) dr = 1; line.push(dr === 1 ? fl : fu); dir.push(dr); }); const out: any = line.slice(); out.dir = dir; return out; };
export const ichiCalc = (rows: Row[], cv: number, bs: number, sb: number, ds: number): Arr => { const mid = (i: number, n: number) => { if (i < n - 1) return null; let h = -1e30, l = 1e30; for (let j = i - n + 1; j <= i; j++) { h = Math.max(h, rows[j].h); l = Math.min(l, rows[j].l); } return (h + l) / 2; }, t = rows.map((_, i) => mid(i, cv)), k = rows.map((_, i) => mid(i, bs)), A: any[] = [], B: any[] = []; for (let i = 0; i < rows.length + ds; i++) { const j = i - ds; A[i] = j >= 0 && t[j] != null && k[j] != null ? ((t[j] as number) + (k[j] as number)) / 2 : null; B[i] = j >= 0 ? mid(j, sb) : null; } const out: any = t.slice(); out.t = t; out.k = k; out.A = A; out.B = B; out.ds = ds; return out; };
const cross = (a: any, b: any, i: number) => a[i] != null && b[i] != null && a[i - 1] != null && b[i - 1] != null && a[i - 1] <= b[i - 1] && a[i] > b[i];
const crossN = (a: any, lvl: number, i: number, up: boolean) => a[i] != null && a[i - 1] != null && (up ? a[i - 1] <= lvl && a[i] > lvl : a[i - 1] >= lvl && a[i] < lvl);

// default settings, same as DEFP in ttmcharts.js. A member's own edits (indp) are merged over these.
export const DEF: Record<string, any> = {
  ema13: {len: 13}, ema21: {len: 21}, ema50: {len: 50}, ema100: {len: 100}, ema200: {len: 200}, sma20: {len: 20},
  rsi: {len: 14, hi: 70, lo: 30}, stochrsi: {rl: 14, sl: 14, ks: 3, ds: 3, hi: 80, lo: 20}, macd: {f: 12, sl: 26, sg: 9},
  bb: {len: 20, m: 2}, st: {len: 10, m: 3}, ichi: {cv: 9, bs: 26, sb: 52, ds: 26}, rsic: {}, bbfade: {},
  mon: {}, wkh: {}, kl_d: {}, kl_w: {}, kl_m: {}, kl_q: {}, kl_y: {},   // level alerts: they need the daily candles, see levelHits
};
export const NAMES: Record<string, string> = {ema13: 'EMA 13', ema21: 'EMA 21', ema50: 'EMA 50', ema100: 'EMA 100', ema200: 'EMA 200', sma20: 'SMA 20', rsi: 'RSI', stochrsi: 'Stoch RSI', macd: 'MACD', bb: 'Bollinger Bands', st: 'Supertrend', ichi: 'Ichimoku', rsic: 'Trade with Confluence', bbfade: 'TTM Mid-Low TF Calls (experimental)'};
export const ALERT_NAME: Record<string, string> = {
  pu: 'Price closed above the line', pd: 'Price closed below the line', gc: 'Golden cross: EMA 50 crossed above EMA 200', dc: 'Death cross: EMA 50 crossed below EMA 200',
  'rsi.ob': 'RSI crossed above overbought', 'rsi.os': 'RSI crossed below oversold', 'rsi.rl': 'RSI came back up out of oversold', 'rsi.rh': 'RSI came back down out of overbought',
  'stochrsi.bx': 'Stoch RSI: %K crossed above %D (bullish)', 'stochrsi.sx': 'Stoch RSI: %K crossed below %D (bearish)', 'stochrsi.ob': 'Stoch RSI crossed above overbought', 'stochrsi.os': 'Stoch RSI crossed below oversold',
  'macd.cu': 'MACD crossed above its signal line (bullish)', 'macd.cd': 'MACD crossed below its signal line (bearish)', 'macd.zu': 'MACD crossed above zero', 'macd.zd': 'MACD crossed below zero',
  'bb.au': 'Price closed above the upper band', 'bb.bl': 'Price closed below the lower band', 'bb.mu': 'Price crossed above the middle line', 'bb.md': 'Price crossed below the middle line',
  'st.bu': 'Supertrend flipped to bullish (price above the line)', 'st.bd': 'Supertrend flipped to bearish (price below the line)',
  'rsic.rB': 'Bullish momentum reversal', 'rsic.rS': 'Bearish momentum reversal', 'rsic.dB': 'Bullish divergence', 'rsic.dS': 'Bearish divergence', 'rsic.vB': 'Bullish volume divergence', 'rsic.vS': 'Bearish volume divergence', 'rsic.exB': 'Oversold exhaustion', 'rsic.exS': 'Overbought exhaustion', 'rsic.ob': 'Overbought (RSI crossed 70)', 'rsic.os': 'Oversold (RSI crossed 30)', 'rsic.wB': 'Bullish exhaustion warning', 'rsic.wS': 'Bearish exhaustion warning',
  'bbfade.s': 'SELL signal: closed back inside the upper Bollinger band (experimental)', 'bbfade.b': 'BUY signal: closed back inside the lower Bollinger band (experimental)',
  'bbfade.t1': 'TP1 hit: take 40% profit and move your stop loss to entry (experimental)', 'bbfade.t2': 'TP2 hit: take 30% profit (experimental)', 'bbfade.t3': 'TP3 hit: last target, trade complete (experimental)', 'bbfade.sl': 'Stop hit (or stopped out at entry after TP1) (experimental)',
  'ichi.tu': 'Tenkan crossed above Kijun (bullish)', 'ichi.td': 'Tenkan crossed below Kijun (bearish)', 'ichi.ca': 'Price closed above the cloud', 'ichi.cb': 'Price closed below the cloud',
};
export const NEEDS_DAILY = new Set(['mon', 'wkh', 'kl_d', 'kl_w', 'kl_m', 'kl_q', 'kl_y']);
Object.assign(NAMES, {mon: 'Monday high / low', wkh: 'Weekend high / low', kl_d: 'Daily levels', kl_w: 'Weekly levels', kl_m: 'Monthly levels', kl_q: 'Quarterly levels', kl_y: 'Yearly levels'});
Object.assign(ALERT_NAME, {'mon.mh': 'Price touched MON HIGH', 'mon.ml': 'Price touched MON LOW', 'wkh.wh': 'Price touched WEEKEND HIGH', 'wkh.wl': 'Price touched WEEKEND LOW'});
const KLP: Record<string, {n: string, P: string, k: (t: number) => number}> = {
  d: {n: 'Daily', P: 'D', k: (t) => Math.floor(t / 864e5)}, w: {n: 'Weekly', P: 'W', k: (t) => Math.floor((t - 3 * 864e5) / 6048e5)},
  m: {n: 'Monthly', P: 'M', k: (t) => { const x = new Date(t); return x.getUTCFullYear() * 12 + x.getUTCMonth(); }},
  q: {n: 'Quarterly', P: 'Q', k: (t) => { const x = new Date(t); return x.getUTCFullYear() * 4 + Math.floor(x.getUTCMonth() / 3); }}, y: {n: 'Yearly', P: 'Y', k: (t) => new Date(t).getUTCFullYear()},
};
Object.keys(KLP).forEach((id) => { const L = KLP[id]; const nm: any = {o: L.n + ' open (' + L.P + 'O)', h: 'previous ' + L.n.toLowerCase() + ' high (P' + L.P + 'H)', l: 'previous ' + L.n.toLowerCase() + ' low (P' + L.P + 'L)', c: 'previous ' + L.n.toLowerCase() + ' close (P' + L.P + 'C)'}; ['o', 'h', 'l', 'c'].forEach((k) => { ALERT_NAME['kl_' + id + '.' + k] = 'Price touched ' + nm[k]; }); });
Object.keys(ALERT_NAME).forEach((k) => { const v = ALERT_NAME[k]; if (/^(mon|wkh|kl_[dwmqy])\./.test(k) && v.indexOf('Price touched ') === 0) { const lv = v.slice(14); ALERT_NAME[k + '_xu'] = 'Price crossed above ' + lv + ' (candle closed above)'; ALERT_NAME[k + '_xd'] = 'Price crossed below ' + lv + ' (candle closed below)'; } });
export const SUPPORTED = new Set(Object.keys(DEF));
const dow = (t: number) => new Date(t).getUTCDay();
// a closed candle reached the level from the other side (wick counts); `from` = the level only counts after this time
// plus a crossing: a candle CLOSED on the other side of the level from the one before (k + '_xu' crossed above, k + '_xd' crossed below)
function lvHits(r: Row[], lv: {k: string, v: number | null, from: number}[]) { const h: {i: number, k: string}[] = [], n = r.length; for (let i = Math.max(1, n - 6); i < n; i++) lv.forEach((L) => { if (L.v == null || !(r[i].t >= L.from)) return; const p = r[i - 1]; if ((p.c < L.v && r[i].h >= L.v) || (p.c > L.v && r[i].l <= L.v)) h.push({i, k: L.k}); if (p.c <= L.v && r[i].c > L.v) h.push({i, k: L.k + '_xu'}); else if (p.c >= L.v && r[i].c < L.v) h.push({i, k: L.k + '_xd'}); }); return h; }
function levelHits(id: string, r: Row[], D: Row[] | undefined) {
  if (!D || D.length < 3) return [];
  if (id === 'mon') { let m = -1; for (let i = D.length - 1; i >= 0; i--) if (dow(D[i].t) === 1) { m = i; break; } if (m < 0) return []; const f = D[m].t + 864e5; return lvHits(r, [{k: 'mh', v: D[m].h, from: f}, {k: 'ml', v: D[m].l, from: f}]); }
  if (id === 'wkh') { let e = -1; for (let i = D.length - 1; i >= 0; i--) { const w = dow(D[i].t); if (w === 6 || w === 0) { e = i; break; } } if (e < 0) return []; let st = e; while (st > 0 && [6, 0].includes(dow(D[st - 1].t))) st--; let hi = -1, lo = 1e18; for (let i = st; i <= e; i++) { hi = Math.max(hi, D[i].h); lo = Math.min(lo, D[i].l); } const f = D[st].t + 2 * 864e5; return lvHits(r, [{k: 'wh', v: hi, from: f}, {k: 'wl', v: lo, from: f}]); }
  const L = KLP[id.slice(3)]; if (!L) return []; const G: any[] = []; D.forEach((x) => { const key = L.k(x.t), g = G[G.length - 1]; if (g && g.key === key) { g.h = Math.max(g.h, x.h); g.l = Math.min(g.l, x.l); g.c = x.c; } else G.push({key, t: x.t, o: x.o, h: x.h, l: x.l, c: x.c}); });
  if (G.length < 2) return []; const cur = G[G.length - 1], pv = G[G.length - 2]; return lvHits(r, [{k: 'o', v: cur.o, from: cur.t}, {k: 'h', v: pv.h, from: cur.t}, {k: 'l', v: pv.l, from: cur.t}, {k: 'c', v: pv.c, from: cur.t}]);
}

// returns the hits [{i, k}] for one indicator id over the candles. `p` = that indicator's merged settings; `P(id)` fetches another's (ema50 needs ema200).
export function hits(id: string, r: Row[], P: (id: string) => any, D?: Row[]): {i: number, k: string}[] {
  if (NEEDS_DAILY.has(id)) return levelHits(id, r, D);
  const h: {i: number, k: string}[] = [], q = P(id);
  if (/^(ema|sma)/.test(id)) {
    const res = (id.startsWith('sma') ? sma : ema)(r, q.len), e2 = id === 'ema50' ? ema(r, P('ema200').len) : null;
    for (let i = 1; i < r.length; i++) {
      if (res[i] != null && res[i - 1] != null) { if (r[i - 1].c <= res[i - 1] && r[i].c > res[i]) h.push({i, k: 'pu'}); if (r[i - 1].c >= res[i - 1] && r[i].c < res[i]) h.push({i, k: 'pd'}); }
      if (e2 && res[i] != null && e2[i] != null && res[i - 1] != null && e2[i - 1] != null) { if (res[i - 1] <= e2[i - 1] && res[i] > e2[i]) h.push({i, k: 'gc'}); if (res[i - 1] >= e2[i - 1] && res[i] < e2[i]) h.push({i, k: 'dc'}); }
    }
  } else if (id === 'rsi') {
    const res = rsi(r, q.len);
    for (let i = 1; i < res.length; i++) { if (crossN(res, q.hi, i, true)) h.push({i, k: 'ob'}); if (crossN(res, q.lo, i, false)) h.push({i, k: 'os'}); if (crossN(res, q.lo, i, true)) h.push({i, k: 'rl'}); if (crossN(res, q.hi, i, false)) h.push({i, k: 'rh'}); }
  } else if (id === 'stochrsi') {
    const res = stochRsiCalc(r, q.rl, q.sl, q.ks, q.ds);
    for (let i = 1; i < res.length; i++) { if (cross(res.k, res.d, i)) h.push({i, k: 'bx'}); if (cross(res.d, res.k, i)) h.push({i, k: 'sx'}); if (crossN(res.k, q.hi, i, true)) h.push({i, k: 'ob'}); if (crossN(res.k, q.lo, i, false)) h.push({i, k: 'os'}); }
  } else if (id === 'macd') {
    const res = macdCalc(r, q.f, q.sl, q.sg);
    for (let i = 1; i < res.length; i++) { if (cross(res.macd, res.sig, i)) h.push({i, k: 'cu'}); if (cross(res.sig, res.macd, i)) h.push({i, k: 'cd'}); if (crossN(res.macd, 0, i, true)) h.push({i, k: 'zu'}); if (crossN(res.macd, 0, i, false)) h.push({i, k: 'zd'}); }
  } else if (id === 'bb') {
    const res = bbCalc(r, q.len, q.m);
    for (let i = 1; i < r.length; i++) { if (res.up[i] == null) continue; if (r[i - 1].c <= res.up[i - 1] && r[i].c > res.up[i]) h.push({i, k: 'au'}); if (r[i - 1].c >= res.lo[i - 1] && r[i].c < res.lo[i]) h.push({i, k: 'bl'}); if (r[i - 1].c <= res[i - 1] && r[i].c > res[i]) h.push({i, k: 'mu'}); if (r[i - 1].c >= res[i - 1] && r[i].c < res[i]) h.push({i, k: 'md'}); }
  } else if (id === 'st') {
    const res = stCalc(r, q.len, q.m);
    for (let i = 1; i < res.length; i++) { if (res.dir[i] === 1 && res.dir[i - 1] === -1) h.push({i, k: 'bu'}); if (res.dir[i] === -1 && res.dir[i - 1] === 1) h.push({i, k: 'bd'}); }
  } else if (id === 'rsic') {
    rsicCalc(r).ev.forEach((e: any) => h.push({i: e.i, k: e.k}));
  } else if (id === 'bbfade') {
    // same rule as the bbfade indicator in ttmind.js: re-entry into the Bollinger band (20, 2) = entry signal; then each trade is followed so TP1 / TP2 / TP3 / stop hits can alert.
    // stop 3x ATR; targets 1x / 1.5x / 2.5x ATR close 40 / 30 / 30 %; stop moves to entry after TP1; 48 bars max; stop is checked first inside a bar.
    const n = r.length; if (n < 40) return h;
    const A = atrCalc(r, 14), bb = bbCalc(r, 20, 2), up = bb.up, lw = bb.lo, TM = [1, 1.5, 2.5];
    for (const side of ['s', 'b']) {
      const sd = side === 's' ? -1 : 1; let busy = -1;
      for (let i = 20; i < n; i++) {
        if (up[i - 1] == null || A[i] == null) continue;
        const hit = side === 's' ? (r[i - 1].c > up[i - 1] && r[i].c <= up[i]) : (r[i - 1].c < lw[i - 1] && r[i].c >= lw[i]); if (!hit) continue;
        const j = i + 1; if (j <= busy) continue;
        h.push({i, k: side});
        const live = j >= n, e = live ? r[i].c : r[j].o; let sl = e - sd * 3 * A[i], end = -1; const tp = TM.map((m) => e + sd * m * A[i]), done = [false, false, false]; let nh = 0;
        if (!live) {
          for (let k = j; k < Math.min(n, j + 48); k++) {
            if (side === 's' ? r[k].h >= sl : r[k].l <= sl) { h.push({i: k, k: 'sl'}); end = k; break; }
            tp.forEach((p, q) => { if (!done[q] && (side === 's' ? r[k].l <= p : r[k].h >= p)) { done[q] = true; nh++; h.push({i: k, k: 't' + (q + 1)}); if (q === 0) sl = e; } });
            if (nh === 3) { end = k; break; }
            if (k === j + 47) end = k;
          }
        }
        busy = end >= 0 ? end : n;
      }
    }
    h.sort((a, b) => a.i - b.i || (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
  } else if (id === 'ichi') {
    const res = ichiCalc(r, q.cv, q.bs, q.sb, q.ds);
    for (let i = 1; i < r.length; i++) {
      if (cross(res.t, res.k, i)) h.push({i, k: 'tu'}); if (cross(res.k, res.t, i)) h.push({i, k: 'td'});
      const a1 = res.A[i], b1 = res.B[i], a0 = res.A[i - 1], b0 = res.B[i - 1];
      if (a1 != null && b1 != null && a0 != null && b0 != null) { const t1 = Math.max(a1, b1), t0 = Math.max(a0, b0), l1 = Math.min(a1, b1), l0 = Math.min(a0, b0); if (r[i - 1].c <= t0 && r[i].c > t1) h.push({i, k: 'ca'}); if (r[i - 1].c >= l0 && r[i].c < l1) h.push({i, k: 'cb'}); }
    }
  }
  return h;
}

// ---- drawing alerts (same maths as linePriceAt / inZone / drawVal in ttmcharts.js) ----
const AL_LINE = ['tl', 'ray', 'hl', 'hr', 'cl'], AL_ZONE = ['rc', 'tri', 'el'];
export const alKind = (s: any) => AL_LINE.indexOf(s.k) >= 0 ? 'line' : AL_ZONE.indexOf(s.k) >= 0 ? 'zone' : null;
function linePriceAt(s: any, t: number) { const a = s.a, b = s.b || a; if (s.k === 'hl' || s.k === 'cl') return a.p; if (s.k === 'hr') return t >= a.t ? a.p : null; if (b.t === a.t) return null; const m = (b.p - a.p) / (b.t - a.t), lo = Math.min(a.t, b.t), hi = Math.max(a.t, b.t); if (s.k === 'tl' && (t < lo || t > hi)) return null; if (s.k === 'ray' && (b.t > a.t ? t < a.t : t > a.t)) return null; return a.p + m * (t - a.t); }
function inZone(s: any, t: number, p: number) {
  if (s.k === 'tri') { const q = s.pts || []; if (q.length < 3) return false; let ins = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const xi = q[i].t, yi = q[i].p, xj = q[j].t, yj = q[j].p; if ((yi > p) !== (yj > p) && t < (xj - xi) * (p - yi) / (yj - yi) + xi) ins = !ins; } return ins; }
  const a = s.a, b = s.b || a; if (s.k === 'rc') return t >= Math.min(a.t, b.t) && t <= Math.max(a.t, b.t) && p >= Math.min(a.p, b.p) && p <= Math.max(a.p, b.p);
  const rx = Math.abs(b.t - a.t) / 2 || 1, ry = Math.abs(b.p - a.p) / 2 || 1; return Math.hypot((t - (a.t + b.t) / 2) / rx, (p - (a.p + b.p) / 2) / ry) <= 1;
}
export function drawVal(s: any, t: number, p: number): number | null { if (alKind(s) === 'line') { const lp = linePriceAt(s, t); return lp == null ? null : p - lp; } return inZone(s, t, p) ? 1 : -1; }

// <<RSIC (generated by gen_rsic.py from ttmind.js, do not edit by hand)
const emaA = (a, n) => { const k = 2 / (n + 1), o = []; let e = null; a.forEach((v, i) => { if(v == null){ o.push(null); return; } e = e == null ? v : v * k + e * (1 - k); o.push(i >= n - 1 ? e : null); }); return o; };
const rsiA = (a, n) => { const o = a.map(() => null); let g = 0, l = 0; for(let i = 1; i < a.length; i++){ const d = a[i] - a[i - 1]; if(i <= n){ g += Math.max(d, 0); l += Math.max(-d, 0); if(i === n){ g /= n; l /= n; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } else { g = (g * (n - 1) + Math.max(d, 0)) / n; l = (l * (n - 1) + Math.max(-d, 0)) / n; o[i] = 100 - 100 / (1 + (l ? g / l : 1e9)); } } return o; };
const closes = r => r.map(x => x.c);
const piv = (a, n, hi) => a.map((v, i) => { const c = i - n; if(c < n || v == null || a[c] == null) return null; for(let k = c - n; k <= c + n; k++){ if(k === c || a[k] == null) { if(a[k] == null && k !== c) return null; continue; } if(hi ? a[k] > a[c] : a[k] < a[c]) return null; } return {c, v: a[c]}; });
export const rsicCalc = (r: any): any => {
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
  return {osc, ov, slope, pc, vs, vp, divs: rd.out, vdivs: vd2.out, ev: ev.concat(rd.evs, vd2.evs)};
};
// RSIC>>
