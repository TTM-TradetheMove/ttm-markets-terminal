/* TTM: search box for the "Choose a section" tiles on the Crypto and TradFi terminals.
   Reads what is typed, scores every section tile (name, description, group heading, a few synonyms, small typos allowed) and shows the best match first.
   Clicking a result presses the real tile, so locks, upgrade prompts and navigation behave exactly as before. */
(function(){
  var SYN = {liq: 'liquidation', liqs: 'liquidation', oi: 'open interest', fear: 'sentiment', greed: 'sentiment', calc: 'calculator risk reward', rr: 'risk reward', pnl: 'p&l profit loss', 'p/l': 'p&l profit loss',
    etf: 'etf flows', btc: 'bitcoin', eth: 'ethereum', mm: 'market makers', maxpain: 'max pain', options: 'max pain', news: 'events', calendar: 'calendar events', stable: 'stablecoins', usdt: 'stablecoins', dominance: 'dominance',
    learn: 'education lessons video', course: 'education lessons', video: 'education lessons', videos: 'education lessons', journal: 'tracker win ratio', track: 'tracker', portfolio: 'spot holdings pension', hold: 'holdings spot', holds: 'holdings spot',
    chart: 'lens charts', charts: 'lens charts', tradingview: 'lens charts', moon: 'moon eclipse', halving: 'cycle', top: 'cycle risk', bottom: 'cycle risk', whale: 'whale', whales: 'whale', social: 'social pulse sentiment', rsi: 'rsi heatmap', volume: 'volume heatmap', macro: 'macro economic data', cpi: 'macro economic data', fed: 'macro economic data rates', rates: 'macro economic data'};
  function norm(t){ return String(t || '').toLowerCase().replace(/&amp;/g, '&').replace(/[^a-z0-9&/ ]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function lev(a, b, max){ if(Math.abs(a.length - b.length) > max) return max + 1; var p = [], i, j; for(j = 0; j <= b.length; j++) p[j] = j; for(i = 1; i <= a.length; i++){ var c = [i], lo = i; for(j = 1; j <= b.length; j++){ c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if(c[j] < lo) lo = c[j]; } if(lo > max) return max + 1; p = c; } return p[b.length]; }
  function words(t){ return t ? t.split(' ') : []; }
  function stem(w){ return w.length > 5 ? w.replace(/(ings|ing|es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w; }
  function scoreTok(tok, T){ var st = stem(tok); if(st !== tok && st.length >= 3){ var a2 = scoreTok0(tok, T), b2 = scoreTok0(st, T) * .85; return Math.max(a2, b2); } return scoreTok0(tok, T); }
  function scoreTok0(tok, T){ var s = 0, tw = words(T.title), dw = words(T.desc), gw = words(T.group);
    if(T.title === tok) s += 14; else if(T.title.indexOf(tok) === 0) s += 11; else if(tw.some(function(w){ return w.indexOf(tok) === 0; })) s += 10; else if(T.title.indexOf(tok) >= 0) s += 6;
    if(dw.some(function(w){ return w.indexOf(tok) === 0; })) s += 4; else if(T.desc.indexOf(tok) >= 0) s += 2;
    if(gw.some(function(w){ return w.indexOf(tok) === 0; })) s += 1.5;
    if(!s && tok.length >= 4){ var mx = tok.length >= 8 ? 2 : 1; if(tw.some(function(w){ return w.length >= 4 && lev(tok, w, mx) <= mx; })) s += 6; else if(dw.some(function(w){ return w.length >= 4 && lev(tok, w, mx) <= mx; })) s += 2.5; }
    return s; }
  function tiles(){ var out = [], h = null; var root = document.getElementById('menuHome'); if(!root) return out;
    root.querySelectorAll('h2, .menu-tile').forEach(function(n){ if(n.tagName === 'H2'){ h = n.textContent; return; } if(n.closest('#msBox')) return; var b = n.querySelector('b'), sp = n.querySelector('span:not(.lvl)'); if(!b) return; var bc = b.cloneNode(true); bc.querySelectorAll('small').forEach(function(z){ z.remove(); });
      out.push({el: n, name: bc.textContent.replace(/\s+/g, ' ').trim(), blurb: sp ? sp.textContent.replace(/\s+/g, ' ').trim() : '', title: norm(bc.textContent), desc: norm(sp ? sp.textContent : ''), group: norm(h), groupName: h || ''}); });
    return out; }
  function search(q){ var toks = words(norm(q)).filter(Boolean); if(!toks.length) return []; var all = tiles();
    return all.map(function(T){ var tot = 0, hit = 0; toks.forEach(function(tk){ var best = scoreTok(tk, T), alt = SYN[tk]; if(alt) words(norm(alt)).forEach(function(a){ best = Math.max(best, scoreTok(a, T) * .8); }); if(best > 0){ hit++; tot += best; } }); if(!hit) return null; T.score = tot * (hit === toks.length ? 1.25 : .6); return T; })
      .filter(function(x){ return x && x.score >= 2.5; }).sort(function(a, b){ return b.score - a.score; }); }
  function esc(t){ return String(t).replace(/[&<>"]/g, function(c){ return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); }
  function init(){ var root = document.getElementById('menuHome'); if(!root || document.getElementById('msBox')) return;
    var h = Array.prototype.find.call(root.querySelectorAll('h2'), function(x){ return /choose a section/i.test(x.textContent); }); if(!h) return;
    var st = document.createElement('style'); st.textContent = '#msBox{margin:0 0 18px}#msBox .msi{display:flex;align-items:center;gap:8px;background:var(--card,#17171a);border:1px solid var(--line,#2a2a2e);border-radius:12px;padding:0 12px}#msBox .msi:focus-within{border-color:var(--gold,#e8b038)}#msBox input{flex:1;min-width:0;background:transparent;border:0;outline:0;color:var(--text,#eee);font:15px system-ui,sans-serif;padding:12px 0}#msBox .msx{background:none;border:0;color:#9a968c;font-size:18px;cursor:pointer;display:none}#msBox .msr{margin-top:10px}#msBox .msb{display:block;width:100%;text-align:left;cursor:pointer;background:var(--card,#17171a);border:1px solid var(--line,#2a2a2e);border-radius:12px;padding:11px 14px;margin-bottom:8px;color:inherit;font:inherit}#msBox .msb:hover{border-color:var(--gold,#e8b038)}#msBox .msb.top{border:2px solid var(--gold,#e8b038);background:rgba(232,176,56,.08)}#msBox .msb b{color:var(--gold2,#ffd36b);font-size:16px}#msBox .msb small{display:block;color:#9a968c;font-size:11px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:3px}#msBox .msb span{display:block;color:#b7b3a8;font-size:13px;margin-top:3px}#msBox .msn{color:#9a968c;font-size:13px;padding:6px 2px}';
    document.head.appendChild(st);
    var box = document.createElement('div'); box.id = 'msBox'; box.innerHTML = '<div class="msi"><span aria-hidden="true">🔎</span><input id="msIn" type="text" autocomplete="off" placeholder="Search sections, e.g. liquidation, RSI, whales, risk" aria-label="Search sections"><button type="button" class="msx" id="msX" aria-label="Clear">&times;</button></div><div class="msr" id="msR"></div>';
    h.parentNode.insertBefore(box, h.nextSibling);
    var inp = document.getElementById('msIn'), R = document.getElementById('msR'), X = document.getElementById('msX'), cur = [];
    var gridEl = function(){ var g = box.nextElementSibling; return g && g.classList.contains('menu-grid') ? g : null; };
    function draw(){ var q = inp.value, G = gridEl(); X.style.display = q ? 'block' : 'none'; if(!norm(q)){ R.innerHTML = ''; cur = []; if(G) G.style.display = ''; return; } cur = search(q); if(cur.length){ var top = cur[0].score; cur = cur.filter(function(T){ return T.score >= top * .3; }); } cur = cur.slice(0, 9);
      if(G) G.style.display = 'none';
      if(!cur.length){ R.innerHTML = '<div class="msn">Nothing matches "' + esc(q.trim()) + '". Try another word, like liquidation, RSI, whales or risk.</div>'; if(G) G.style.display = ''; return; }
      R.innerHTML = ''; var cap = document.createElement('div'); cap.className = 'msn'; cap.textContent = 'Best match first'; R.appendChild(cap); var grid = document.createElement('div'); grid.className = 'menu-grid';
      cur.forEach(function(T, i){ var c = T.el.cloneNode(true); c.removeAttribute('id'); c.removeAttribute('data-ord'); c.dataset.i = i; if(i === 0){ c.style.borderColor = 'var(--gold,#e8b038)'; c.style.boxShadow = '0 0 0 1px var(--gold,#e8b038)'; } grid.appendChild(c); }); R.appendChild(grid); }
    function open(i){ var T = cur[i]; if(!T) return; try{ T.el.click(); }catch(e){} }
    inp.addEventListener('input', draw); X.onclick = function(){ inp.value = ''; draw(); inp.focus(); };
    inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); open(0); } else if(e.key === 'Escape'){ inp.value = ''; draw(); } });
    R.addEventListener('click', function(e){ var b = e.target.closest('.menu-tile'); if(b){ e.preventDefault(); open(+b.dataset.i); } });
    window.ttmMenuSearch = search; }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  setTimeout(init, 1500); setTimeout(init, 4000);
})();
