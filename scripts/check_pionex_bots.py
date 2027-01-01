"""Read-only check of the Pionex Bot API. Lists the bots on the account and prints the STRUCTURE only:
field names, and for numbers just 'number'. No dollar amounts, balances or keys are printed. Needs a key with Bot Reading only."""
import os, sys, time, json, hmac, hashlib, urllib.request, urllib.parse
KEY = os.environ.get('PIONEX_API_KEY', '').strip(); SEC = os.environ.get('PIONEX_API_SECRET', '').strip()
if not KEY or not SEC: print('Missing PIONEX_API_KEY / PIONEX_API_SECRET secrets. Add them in GitHub: Settings > Secrets and variables > Actions.'); sys.exit(0)
BASE = 'https://api.pionex.com'
def call(path, params=None):
    q = dict(params or {}); q['timestamp'] = str(int(time.time() * 1000))
    qs = '&'.join(k + '=' + urllib.parse.quote(str(q[k]), safe='') for k in sorted(q))
    sig = hmac.new(SEC.encode(), ('GET' + path + '?' + qs).encode(), hashlib.sha256).hexdigest()
    req = urllib.request.Request(BASE + path + '?' + qs, headers={'PIONEX-KEY': KEY, 'PIONEX-SIGNATURE': sig})
    try:
        with urllib.request.urlopen(req, timeout=30) as r: return r.status, json.loads(r.read().decode() or '{}')
    except urllib.error.HTTPError as e:
        try: return e.code, json.loads(e.read().decode() or '{}')
        except Exception: return e.code, {'result': False, 'message': 'http error'}
    except Exception as e: return 0, {'result': False, 'message': str(e)[:120]}
def shape(v, d=0):
    if isinstance(v, dict): return {k: shape(x, d + 1) for k, x in v.items()} if d < 4 else 'object'
    if isinstance(v, list): return [shape(v[0], d + 1)] if v else []
    if isinstance(v, bool): return 'bool'
    if isinstance(v, (int, float)): return 'number'
    if isinstance(v, str):
        try: float(v); return 'numeric string'
        except Exception: return 'text: ' + v[:24] if len(v) < 25 and v.replace('_', '').replace('-', '').isalnum() else 'text'
    return 'null' if v is None else type(v).__name__
print('Pionex Bot API check (structure only, no amounts)\n')
tries = [('all bots', {}), ('running', {'status': 'running'}), ('spot grid', {'buOrderType': 'spot_grid', 'status': 'running'}), ('futures grid', {'buOrderType': 'futures_grid', 'status': 'running'}), ('smart copy', {'buOrderType': 'smart_copy', 'status': 'running'}), ('futures martingale', {'buOrderType': 'futures_martingale', 'status': 'running'})]
for name, p in tries:
    code, j = call('/api/v1/bot/orders', p)
    ok = j.get('result'); print('==', name, '| http', code, '| result', ok, '| code', j.get('code'), '|', str(j.get('message') or '')[:100])
    d = j.get('data') if isinstance(j, dict) else None
    if ok and d is not None:
        items = d.get('list') or d.get('orders') or d.get('items') if isinstance(d, dict) else d
        print('   top-level data keys:', list(d.keys()) if isinstance(d, dict) else type(d).__name__)
        if isinstance(items, list):
            print('   bots returned:', len(items))
            for it in items[:3]: print('   example bot structure:', json.dumps(shape(it), indent=1)[:1800])
print('\nDone. Nothing was changed on the account.')
