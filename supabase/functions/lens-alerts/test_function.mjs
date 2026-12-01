// End-to-end check of index.ts with a fake database and fake exchange (no network). Run: npx tsx supabase/functions/lens-alerts/test_function.mjs
import fs from 'fs';
const rows = JSON.parse(fs.readFileSync('/tmp/lens_rows.json')), sv = JSON.parse(fs.readFileSync('/tmp/lens_server.json'));
const pick = id => { const x = sv[id].map(s => s.split(':')).find(a => +a[0] > 300); return {i: +x[0], k: x[1]}; };
const hr = pick('rsi'), hm = pick('macd');
// the exchange: BTC 1h ends right after the RSI hit; ETH 1h ends right after the MACD hit; SOL 1m crosses a horizontal line
const T0 = 1.7e12, flat = [];
for (let i = 0; i < 40; i++) flat.push({t: T0 + i * 6e4, o: 100, h: 101, l: 99, c: i < 36 ? 100 : 101, v: 1});
const cut = n => rows.slice(0, n + 2);   // last row = forming bar, so n is the last closed bar
const mk = (r, step) => r.map(x => [String(x.t), String(x.o), String(x.h), String(x.l), String(x.c), String(x.v), '0']).reverse();
const fired = new Set(), alerts = [];
const users = [{user_id: 'u1',
  srvw: JSON.stringify([{id: 'a', ex: 'bybit_perp', sym: 'BTC', tf: '1h', on: {'rsi.ob': 1, 'rsi.os': 1, 'rsi.rl': 1, 'rsi.rh': 1, 'obp.b': 1}, phone: true}, {id: 'b', ex: 'bybit_perp', sym: 'ETH', tf: '1h', on: {'macd.cu': 1, 'macd.cd': 1, 'macd.zu': 1, 'macd.zd': 1}, phone: true}, {id: 'c', ex: 'bybit_perp', sym: 'XRP', tf: '1h', on: {'rsi.ob': 1}, phone: false}]),
  dal: JSON.stringify({draw_SOL: [{k: 'hl', a: {t: T0, p: 100.5}, al: {id: 'zz1', cond: 'x', trig: 'once', msg: 'hit', phone: true, on: true, done: false, t0: 0}, sym: 'SOL', ex: 'bybit_perp'}]})}];
globalThis.Deno = {env: {get: k => ({SUPABASE_URL: 'http://db', SUPABASE_SERVICE_ROLE_KEY: 'k', ENGINE_KEY: 'sek'})[k]}, serve: h => { globalThis.handler = h; }};
globalThis.fetch = async (u, init = {}) => {
  u = String(u); const J = (b, ok = true) => ({ok, status: ok ? 200 : 500, json: async () => b});
  if (u.includes('ttm_user_data')) return J(users);
  if (u.includes('ttm_lens_fired')) { const b = JSON.parse(init.body), k = b.user_id + '|' + b.ukey; if (fired.has(k)) return J([]); fired.add(k); return J([b]); }
  if (u.includes('ttm_my_alerts')) { alerts.push(JSON.parse(init.body)); return J([]); }
  if (u.includes('bybit.com')) { const s = new URL(u).searchParams.get('symbol'), iv = new URL(u).searchParams.get('interval');
    if (s === 'BTCUSDT') return J({result: {list: mk(cut(hr.i))}}); if (s === 'ETHUSDT') return J({result: {list: mk(cut(hm.i))}}); if (s === 'SOLUSDT' && iv === '1') return J({result: {list: mk(flat)}}); }
  return J({}, false);
};
await import('./index.ts');
const call = async () => (await (await globalThis.handler(new Request('http://x', {headers: {'x-engine-key': 'sek'}}))).json());
console.log('no key ->', (await globalThis.handler(new Request('http://x'))).status);
console.log('run 1', await call()); alerts.forEach(a => console.log('  ', a.ukey, '|', a.title, '|', a.body));
const n1 = alerts.length; console.log('run 2', await call()); console.log('no repeats on run 2:', alerts.length === n1);
console.log('expects: rsi', hr.k, 'at bar', hr.i, '; macd', hm.k, 'at bar', hm.i, '; SOL line once; XRP (phone off) and obp ignored');
