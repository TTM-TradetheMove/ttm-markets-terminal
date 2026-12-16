/* TTM trade result card: a branded picture of a closed trade (percent only, never dollars) that a member can download, copy or share.
   window.ttmTradeCard({sym, side:'long'|'short'|'spot', lev, entry, exit, roi, kind, note, when})
   roi is the return on margin in percent. The card carries the member's own referral code and a QR code to the sign-up link, when they have one. */
(function(){
  if(window.ttmTradeCard) return;
  const W = 1200, H = 800, GOLD = '#e8b038', UP = '#2dd4a4', DN = '#ff5a5a';
  const fp = v => { v = +v; if(!(v > 0)) return '–'; if(v >= 1000) return v.toLocaleString('en-US', {maximumFractionDigits: 1}); if(v >= 100) return String(+v.toFixed(2)); if(v >= 1) return String(+v.toFixed(4)); return String(+v.toPrecision(5)); };
  const refCode = () => { try{ return (typeof window.ttmRefCode === 'function' && window.ttmRefCode()) || ''; }catch(e){ return ''; } };
  const SRC = (document.currentScript && document.currentScript.src || '').replace(/ttmcard\.js.*$/, '');
  const IMG = {}; const imgP = f => IMG[f] || (IMG[f] = new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = SRC + f; }));
  const THEMES = [
    {k: 'ttm', name: 'TTM', logo: 'img/logo0.png', lh: 118, wm: 'img/logo0.png', bg: ['#0c0c10', '#14120b'], glow: [232, 176, 56]},
    {k: 'lens', name: 'LENS', logo: 'img/lens-logo.png', lh: 104, wm: 'img/lens-512.png', bg: ['#080b12', '#0d1119'], glow: [232, 176, 56]},
    {k: 'pills', name: 'PILLS', logo: 'img/pills-badge.png', lh: 66, wm: 'pills/icon-512.png', bg: ['#0c0a14', '#150f1f'], glow: [160, 120, 255]}
  ];
  const themeOf = k => THEMES.find(t => t.k === k) || THEMES[0];
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };

  async function draw(o, opt){
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), roi = +o.roi || 0, win = roi >= 0, col = win ? UP : DN;
    const th = themeOf(opt.theme), g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, th.bg[0]); g.addColorStop(1, th.bg[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
    { const wm = await imgP(th.wm); if(wm){ const ws = th.k === 'ttm' ? 520 : 400, ar = wm.width / wm.height, ww = ar >= 1 ? ws : ws * ar, wh = ar >= 1 ? ws / ar : ws; c.save(); c.globalAlpha = th.k === 'ttm' ? 0.05 : 0.045; c.drawImage(wm, W - ww - 30, th.k === 'ttm' ? 150 : 96, ww, wh); c.restore(); }
      if(th.k === 'pills'){ c.save(); c.strokeStyle = 'rgba(160,120,255,.10)'; c.lineWidth = 3; [[760, 90, 150, 56, .5], [900, 230, 190, 70, -.4], [640, 300, 130, 48, -.7], [1040, 60, 120, 44, .9]].forEach(q => { c.save(); c.translate(q[0], q[1]); c.rotate(q[4]); rr(c, 0, 0, q[2], q[3], q[3] / 2); c.stroke(); c.restore(); }); c.restore(); } }
    const rg = c.createRadialGradient(W * .82, H * .3, 10, W * .82, H * .3, 560); rg.addColorStop(0, win ? 'rgba(45,212,164,.20)' : 'rgba(255,90,90,.18)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(0, 0, W, H);
    /* a faint rising line behind the numbers */
    c.strokeStyle = win ? 'rgba(45,212,164,.16)' : 'rgba(255,90,90,.16)'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); const pts = win ? [[560, 560], [700, 500], [800, 520], [920, 380], [1010, 400], [1120, 210]] : [[560, 210], [700, 300], [800, 280], [920, 420], [1010, 400], [1120, 560]]; pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
    /* header: logo and what kind of trade */
    const lg = await imgP(th.logo); if(lg){ const lh = th.lh, lw = lg.width / lg.height * lh; c.drawImage(lg, 52, 30 + (118 - lh) / 2, lw, lh); }
    const kind = String(o.kind || 'TTM trade').toUpperCase(); c.font = '800 24px system-ui,Segoe UI,sans-serif'; const kw = c.measureText(kind).width + 40; rr(c, W - 56 - kw, 58, kw, 48, 24); c.fillStyle = 'rgba(232,176,56,.14)'; c.fill(); c.strokeStyle = 'rgba(232,176,56,.55)'; c.lineWidth = 2; c.stroke(); c.fillStyle = GOLD; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillText(kind, W - 56 - kw / 2, 83);
    /* ticker + side */
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'; c.font = '800 76px system-ui,Segoe UI,sans-serif'; const sym = String(o.sym || '').toUpperCase().replace(/[^A-Z0-9.\-\/]/g, ''); c.fillText(sym, 56, 248);
    const sw = c.measureText(sym).width, side = o.side === 'short' ? 'Short' : o.side === 'spot' ? 'Spot' : 'Long', lab = side + (o.lev > 1 ? ' ' + (+o.lev) + 'x' : ''), sc = o.side === 'short' ? DN : UP;
    c.font = '800 28px system-ui,Segoe UI,sans-serif'; const lw2 = c.measureText(lab).width + 36; rr(c, 56 + sw + 24, 202, lw2, 52, 12); c.fillStyle = sc + '26'; c.fill(); c.strokeStyle = sc; c.lineWidth = 2; c.stroke(); c.fillStyle = sc; c.textBaseline = 'middle'; c.fillText(lab, 56 + sw + 42, 229);
    /* the number */
    c.textBaseline = 'alphabetic'; c.fillStyle = '#8b8f9a'; c.font = '600 30px system-ui,Segoe UI,sans-serif'; c.fillText('ROI', 56, 322);
    c.fillStyle = col; const t = (roi > 0 ? '+' : '') + roi.toFixed(2) + ' %'; let fs = 160; c.font = '900 ' + fs + 'px system-ui,Segoe UI,sans-serif'; while(c.measureText(t).width > 1000 && fs > 80){ fs -= 6; c.font = '900 ' + fs + 'px system-ui,Segoe UI,sans-serif'; } c.fillText(t, 50, 470);
    /* entry / exit */
    const row = (x, l, v) => { c.fillStyle = '#8b8f9a'; c.font = '600 26px system-ui,Segoe UI,sans-serif'; c.fillText(l, x, 540); c.fillStyle = '#fff'; c.font = '800 44px system-ui,Segoe UI,sans-serif'; c.fillText(v, x, 592); };
    if(+o.entry > 0) { row(56, 'Entry price', fp(o.entry)); row(430, o.exitLabel || 'Exit price', fp(o.exit)); } else { row(56, o.fromLabel || 'Bought', o.from || '\u2013'); row(430, o.toLabel || 'Sold', o.to || '\u2013'); }
    if(opt.name){ c.fillStyle = '#fff'; c.font = '800 40px system-ui,Segoe UI,sans-serif'; c.textAlign = 'right'; c.fillText(opt.name, W - 56, 592); c.textAlign = 'left'; }
    if(o.when || o.note){ c.fillStyle = '#6f7380'; c.font = '600 22px system-ui,Segoe UI,sans-serif'; c.fillText([o.note, o.when].filter(Boolean).join('  \u00b7  '), 56, 636); }
    /* footer: referral + QR */
    const fy = 664; c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(0, fy, W, H - fy); c.fillStyle = 'rgba(232,176,56,.55)'; c.fillRect(0, fy, W, 3);
    const code = opt.code, link = 'https://ttm.markets/' + (code ? '?ref=' + encodeURIComponent(code) : ''); let qy = fy + 14, qs = H - fy - 28;
    c.fillStyle = '#fff'; c.font = '800 30px system-ui,Segoe UI,sans-serif'; c.fillText(code ? 'Join TTM with my code' : 'Trade the Move at ttm.markets', 56, fy + 44);
    if(code){ c.fillStyle = GOLD; c.font = '900 44px ui-monospace,Consolas,monospace'; c.fillText(code, 56, fy + 90); }
    const chip = (y, a, b) => { c.font = '800 24px system-ui,Segoe UI,sans-serif'; c.fillStyle = GOLD; c.textBaseline = 'alphabetic'; c.fillText(a, 560, y); const aw = c.measureText(a).width; c.font = '500 21px system-ui,Segoe UI,sans-serif'; c.fillStyle = '#b4b7c0'; c.fillText('  ' + b, 560 + aw, y); };
    chip(fy + 52, 'TTM LENS', 'charts & indicators'); chip(fy + 92, 'TTM PILLS', 'see the market move');
    c.fillStyle = '#6f7380'; c.font = '500 17px system-ui,Segoe UI,sans-serif'; c.fillText('Past results are not a guide to future results. Not financial advice.', 56, H - 12);
    try{ if(typeof window.ttmQR === 'function'){ const m = window.ttmQR(link), n = m.length, q = 2, s = n + q * 2, cell = Math.floor(qs / s), tot = cell * s, qx = W - 56 - tot; c.fillStyle = '#fff'; rr(c, qx - 6, qy - 4, tot + 12, tot + 8, 10); c.fill(); c.fillStyle = '#000'; for(let y = 0; y < n; y++) for(let x = 0; x < n; x++) if(m[y][x]) c.fillRect(qx + (x + q) * cell, qy + (y + q) * cell, cell, cell); } }catch(e){}
    return cv;
  }

  const blobOf = cv => new Promise(r => cv.toBlob(r, 'image/png')), jpgOf = cv => new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9));

  function ensureQR(){ return new Promise(res => { if(typeof window.ttmQR === 'function') return res(); const s = document.createElement('script'); s.src = SRC + 'qr.js'; s.onload = s.onerror = () => res(); document.head.appendChild(s); }); }

  window.ttmTradeCard = async function(o){
    await ensureQR(); try{ document.getElementById('ttmCardOv') && document.getElementById('ttmCardOv').remove(); }catch(e){}
    let who = ''; try{ who = (window.ttmWho && window.ttmWho().handle) || ''; }catch(e){}
    let th0 = 'ttm'; try{ th0 = localStorage.getItem('ttm_card_theme') || 'ttm'; }catch(e){} const code = refCode(), opt = {name: who, code, theme: themeOf(th0).k}; let cv = null, blob = null;
    const ov = document.createElement('div'); ov.id = 'ttmCardOv'; ov.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.82);display:flex;align-items:center;justify-content:center;padding:14px;overflow:auto';
    ov.innerHTML = '<div style="background:#121214;border:1px solid #2a2a2e;border-radius:14px;max-width:760px;width:100%;padding:14px;color:#e8e8ea;font-family:system-ui,sans-serif"><div style="display:flex;align-items:center;gap:10px;margin-bottom:10px"><b style="font-size:15px;flex:1">Your trade card</b><button id="tcX" style="background:none;border:0;color:#aaa;font-size:24px;cursor:pointer">\u00d7</button></div><div id="tcWrap" style="border-radius:10px;overflow:hidden;line-height:0;touch-action:pan-y;cursor:grab"></div><div id="tcTh" style="display:flex;gap:8px;justify-content:center;align-items:center;margin-top:10px"></div>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;align-items:center"><button class="tcb" id="tcDl">Download</button><button class="tcb" id="tcCp">Copy image</button><button class="tcb" id="tcWin" style="background:#2dd4a4">\ud83c\udfc6 Post to Trade cards</button><button class="tcb" id="tcSh" style="display:none">Share\u2026</button>' + '' + '</div>'
      + '<div id="tcMsg" style="font-size:12.5px;color:#8b8f9a;margin-top:8px;min-height:16px">' + (code ? 'Your referral code is on the card.' : 'Your referral code will show here once you have one.') + ' Percent only, no dollar amounts.</div></div>';
    const st = document.createElement('style'); st.textContent = '.tcb{background:#e8b038;color:#111;border:0;border-radius:8px;padding:9px 16px;font-weight:800;cursor:pointer;font-size:14px}.tcb:hover{filter:brightness(1.1)}#tcWrap canvas{width:100%;height:auto;display:block;user-select:none;-webkit-user-drag:none}.tct{background:#1c1c20;color:#cfd0d6;border:1px solid #2f2f35;border-radius:999px;padding:6px 14px;font-weight:800;font-size:12.5px;cursor:pointer}.tct.on{background:rgba(232,176,56,.16);color:#e8b038;border-color:#e8b038}'; ov.appendChild(st); document.body.appendChild(ov);
    const msg = t => { const m = ov.querySelector('#tcMsg'); if(m) m.textContent = t; };
    const paint = async () => { cv = await draw(o, opt); blob = await blobOf(cv); const w = ov.querySelector('#tcWrap'); w.innerHTML = ''; w.appendChild(cv); ov.querySelector('#tcTh').innerHTML = '<span style="color:#6f7380;font-size:12px">\u2190 swipe \u2192</span>' + THEMES.map(t => '<button class="tct' + (t.k === opt.theme ? ' on' : '') + '" data-th="' + t.k + '">' + t.name + '</button>').join(''); };
    const setTheme = async k => { opt.theme = k; try{ localStorage.setItem('ttm_card_theme', k); }catch(e){} await paint(); };
    const step = d => { const i = THEMES.findIndex(t => t.k === opt.theme); setTheme(THEMES[(i + d + THEMES.length) % THEMES.length].k); };
    await paint();
    ov.querySelector('#tcTh').onclick = e => { const b = e.target.closest('[data-th]'); if(b) setTheme(b.dataset.th); };
    { const w = ov.querySelector('#tcWrap'); let x0 = null; w.addEventListener('pointerdown', e => { x0 = e.clientX; }); w.addEventListener('pointerup', e => { if(x0 == null) return; const dx = e.clientX - x0; x0 = null; if(Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); }); w.addEventListener('pointercancel', () => { x0 = null; }); w.addEventListener('dragstart', e => e.preventDefault()); }
    ov.querySelector('#tcWin').onclick = async () => { const b = ov.querySelector('#tcWin'); if(!window.ttmPostWinCard){ msg('Trade cards is not available on this page.'); return; } b.disabled = true; msg('Posting\u2026'); const jb = await jpgOf(cv), r = await window.ttmPostWinCard(jb, {roi: o.roi, kind: o.kind, sym: o.sym}); b.disabled = false; if(r && r.ok){ b.textContent = '\u2705 Posted'; b.disabled = true; msg('Posted to the Trade cards wall.'); const m = ov.querySelector('#tcMsg'); m.innerHTML += ' <a href="' + SRC + 'wincards/index.html" style="color:#e8b038">See the wall</a>'; } else msg((r && r.error) || 'Could not post.'); };
    const file = () => new File([blob], 'TTM-' + String(o.sym || 'trade').replace(/[^A-Za-z0-9]/g, '') + '-result.png', {type: 'image/png'});
    ov.querySelector('#tcX').onclick = () => ov.remove(); ov.addEventListener('click', e => { if(e.target === ov) ov.remove(); });
    ov.querySelector('#tcDl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file().name; document.body.appendChild(a); a.click(); a.remove(); msg('Saved. Attach it to a chat message or post it anywhere.'); };
    ov.querySelector('#tcCp').onclick = async () => { try{ await navigator.clipboard.write([new ClipboardItem({'image/png': blob})]); msg('Copied. Paste it into the chat or anywhere you post.'); }catch(e){ msg('Your browser would not copy it. Use Download instead.'); } };
    try{ const f = file(); if(navigator.canShare && navigator.canShare({files: [f]})){ const b = ov.querySelector('#tcSh'); b.style.display = ''; b.onclick = async () => { try{ await navigator.share({files: [file()], title: 'My TTM trade'}); }catch(e){} }; } }catch(e){}
  };
  window.ttmCardOffer = function(o){
    try{ if(!(+o.roi > 0)) return; const old = document.getElementById('ttmCardOffer'); if(old) old.remove(); const b = document.createElement('div'); b.id = 'ttmCardOffer';
      b.style.cssText = 'position:fixed;left:16px;bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:99990;background:#121214;border:1px solid rgba(232,176,56,.6);border-radius:12px;padding:12px 14px;color:#e8e8ea;font-family:system-ui,sans-serif;font-size:14px;box-shadow:0 8px 30px rgba(0,0,0,.5);display:flex;gap:10px;align-items:center;max-width:calc(100vw - 32px)';
      b.innerHTML = '<span>\ud83c\udf89 <b>' + String(o.sym || '').toUpperCase().replace(/[^A-Z0-9.\-\/]/g, '') + '</b> closed <b style="color:#2dd4a4">+' + (+o.roi).toFixed(1) + '%</b></span><button style="background:#e8b038;color:#111;border:0;border-radius:8px;padding:7px 12px;font-weight:800;cursor:pointer">Make result card</button><button aria-label="Dismiss" style="background:none;border:0;color:#888;font-size:20px;cursor:pointer">\u00d7</button>';
      const bt = b.querySelectorAll('button'); bt[0].onclick = () => { b.remove(); window.ttmTradeCard(o); }; bt[1].onclick = () => b.remove(); document.body.appendChild(b); setTimeout(() => { try{ b.remove(); }catch(e){} }, 25000); }catch(e){}
  };
})();
