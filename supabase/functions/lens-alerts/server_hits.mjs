// Helper for test_parity.py: writes the test candles and the server's hits.
import fs from 'fs';
import {hits, DEF} from './calc.ts';
const rows = []; let c = 30000, s = 12345; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (let i = 0; i < 1500; i++) { const o = c; c = Math.max(100, c * (1 + (rnd() - .5) * .03 + Math.sin(i / 40) * .004)); rows.push({t: 1.7e12 + i * 36e5, o, h: Math.max(o, c) * (1 + rnd() * .006), l: Math.min(o, c) * (1 - rnd() * .006), c, v: 100 + rnd() * 50}); }
const out = {}; Object.keys(DEF).forEach(id => { out[id] = hits(id, rows, k => DEF[k]).map(h => h.i + ':' + h.k); });
fs.writeFileSync('/tmp/lens_rows.json', JSON.stringify(rows)); fs.writeFileSync('/tmp/lens_server.json', JSON.stringify(out));
