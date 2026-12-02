# Parity check: the server's alert rules (calc.ts) must give the same hits as the chart (ttmcharts.js) on the same candles.
# Run from the repo root with:  python3 -m http.server 8765 &   then   python3 supabase/functions/lens-alerts/test_parity.py
import json, subprocess, sys
from playwright.sync_api import sync_playwright
subprocess.run(['npx', 'tsx', 'supabase/functions/lens-alerts/server_hits.mjs'], check=True)
rows = json.load(open('/tmp/lens_rows.json')); sv = json.load(open('/tmp/lens_server.json'))
src = open('ttmcharts.js').read().replace('window.TTM_INDICATORS = window.TTM_INDICATORS || [];', 'window.__IND = IND; window.TTM_INDICATORS = window.TTM_INDICATORS || [];')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); pg = b.new_page()
    def h(r):
        u = r.request.url
        if 'ttmcharts.js' in u: r.fulfill(content_type='application/javascript', body=src)
        elif 'localhost' in u: r.continue_()
        else: r.abort()
    pg.route('**/*', h); pg.goto('http://localhost:8765/charts/index.html'); pg.wait_for_timeout(800)
    pg.evaluate("ttmChartsOpen({embedded: true, sym: 'BTC', ex: 'bybit_perp', tf: '1h'})"); pg.wait_for_timeout(1500)
    cl = pg.evaluate("rows => { const o = {}; (window.__IND || []).concat(window.TTM_INDICATORS || []).forEach(ind => { if(ind.alertHits && ind.calc){ try{ o[ind.id] = ind.alertHits(rows, ind.calc(rows)).map(h => h.i + ':' + h.k); }catch(e){ o[ind.id] = 'ERR ' + e.message; } } }); return o; }", rows)
    b.close()
bad = 0
for id, s in sv.items():
    c = cl.get(id); ok = isinstance(c, list) and c == s; bad += not ok
    print(('OK  ' if ok else 'DIFF'), id.ljust(9), 'client', len(c) if isinstance(c, list) else c, 'server', len(s))
sys.exit(1 if bad else 0)
