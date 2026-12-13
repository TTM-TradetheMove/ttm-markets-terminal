/* TTM Trade Setups: charts posted by TTM, delayed by plan (Pro first, then Premium, then Free), emoji reactions for everyone.
   Educational only, not financial advice. Needs supabase/setups.sql. */
(function(){
'use strict';
const $ = id => document.getElementById(id), esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const EM = ['👍', '🔥', '🚀', '😂', '❤️', '👀'], SIDE = {long: ['LONG', '#3fb97a'], short: ['SHORT', '#e5534b'], watch: ['WATCHING', '#e8b038']};
let CFG = null, ME = null, timer = null, started = false, pend = null;
function css(){ if($('tsCss')) return; const s = document.createElement('style'); s.id = 'tsCss';
  s.textContent = '.ts-card{background:linear-gradient(180deg,#14141a,#0b0b0e);border:1px solid #26262c;border-radius:14px;padding:14px 16px;margin:0 0 14px}.ts-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 8px}.ts-pair{font-size:18px;font-weight:800}.ts-side{font-size:11px;font-weight:800;letter-spacing:.08em;border:1px solid;border-radius:999px;padding:2px 10px}.ts-when{margin-left:auto;font-size:12px;color:#8a8a92}.ts-lv{display:flex;gap:16px;flex-wrap:wrap;font-size:13.5px;margin:0 0 8px}.ts-lv span{color:#8a8a92}.ts-lv b{color:#e8e6e1}.ts-img{display:block;max-width:100%;border-radius:10px;margin:8px 0;cursor:zoom-in;border:1px solid #26262c}.ts-body{font-size:14.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word}.ts-rx{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.ts-rx button{background:#17171c;border:1px solid #2a2a30;color:#e8e6e1;border-radius:999px;padding:3px 11px;font:inherit;font-size:14px;cursor:pointer}.ts-rx button.me{border-color:#e8b038;background:rgba(232,176,56,.18)}.ts-rx button i{font-style:normal;font-size:12px;color:#9a978f;margin-left:5px}.ts-form{border:1px dashed #e8b038;background:rgba(232,176,56,.05);border-radius:14px;padding:14px 16px;margin:0 0 18px}.ts-form input,.ts-form select,.ts-form textarea{background:rgba(255,255,255,.05);border:1px solid #2f2f36;color:#e8e6e1;border-radius:8px;padding:8px 10px;font:inherit;font-size:14px;max-width:100%;box-sizing:border-box}.ts-row{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px}.ts-note{font-size:12.5px;color:#8a8a92;margin:6px 0}.ts-del{background:none;border:1px solid #3a3a42;color:#8a8a92;border-radius:8px;padding:2px 9px;font-size:12px;cursor:pointer}.ts-del:hover{color:#e5534b;border-color:#e5534b}';
  document.head.appendChild(s); }
const ago = t => { const m = Math.max(0, Math.round((Date.now() - new Date(t).getTime()) / 6e4)); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : new Date(t).toLocaleDateString(); };
const imgOk = u => typeof u === 'string' && window.ttmCfg && ttmCfg().url && u.indexOf(ttmCfg().url + '/storage/v1/object/public/room-images/') === 0;
async function shrink(file){
  const bmp = await createImageBitmap(file), k = Math.min(1, 1600 / bmp.width), c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); let q = .9, b = null;
  for(let i = 0; i < 5; i++){ b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); if(b.size < 1.8e6) break; q -= .15; } return b;
}
async function upload(blob, note){
  const cfg = ttmCfg(), t = await ttmToken(), w = ttmWho(), path = w.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
  note('Uploading chart…');
  const up = await fetch(cfg.url + '/storage/v1/object/room-pending/' + path, {method: 'POST', headers: {apikey: cfg.key, Authorization: 'Bearer ' + t, 'Content-Type': 'image/jpeg'}, body: blob});
  if(!up.ok) throw new Error('Could not upload the chart (over 2 MB, or the scan step is not set up).');
  note('Scanning chart…'); let sc = null;
  try{ const r = await fetch(cfg.url + '/functions/v1/scan-image', {method: 'POST', headers: {apikey: cfg.key, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json'}, body: JSON.stringify({path, type: 'image/jpeg'})}); sc = await r.json(); }catch(e){}
  if(!sc || !sc.ok) throw new Error(sc && sc.reason ? 'Chart blocked: ' + sc.reason : 'Could not scan the chart, so it was not posted.');
  return sc.url;
}
function formHtml(){
  const d = CFG || {};
  return '<div class="ts-form"><b>Post a setup</b> <span class="ts-note">Only TTM can post. Everyone who can see setups can react.</span>'
  + '<div class="ts-row" style="margin-top:8px"><input id="tsPair" placeholder="Pair e.g. BTC/USDT" maxlength="24" style="width:170px"><select id="tsSide"><option value="long">Long</option><option value="short">Short</option><option value="watch">Watching</option></select><input id="tsEntry" placeholder="Entry" maxlength="40" style="width:110px"><input id="tsStop" placeholder="Stop" maxlength="40" style="width:110px"><input id="tsTarget" placeholder="Targets" maxlength="80" style="width:170px"></div>'
  + '<textarea id="tsBody" rows="3" maxlength="1500" placeholder="Why this setup, what would make it wrong…" style="width:100%;margin:0 0 8px"></textarea>'
  + '<div class="ts-row"><input id="tsFile" type="file" accept="image/png,image/jpeg,image/webp"><button class="ttm-btn" id="tsPost" type="button">Post setup</button></div>'
  + '<div class="ts-note" id="tsNote">Goes to Pro straight away, Premium after ' + (+d.premium_delay_min || 0) + ' min and Free after ' + (+d.free_delay_min || 0) + ' min' + (d.open ? '' : ' (not open to members yet, so only Team sees it now)') + '. Educational only, not financial advice.</div></div>';
}
function card(s, rx){
  const sd = SIDE[s.side] || SIDE.watch, mine = new Set(rx.filter(x => x.user_id === ME && x.setup_id === s.id).map(x => x.emoji)), cnt = {}; rx.filter(x => x.setup_id === s.id).forEach(x => { cnt[x.emoji] = (cnt[x.emoji] || 0) + 1; });
  const lv = [['Entry', s.entry], ['Stop', s.stop], ['Targets', s.target]].filter(x => x[1]).map(x => '<div><span>' + x[0] + '</span> <b>' + esc(x[1]) + '</b></div>').join('');
  return '<div class="ts-card" data-id="' + s.id + '"><div class="ts-h"><span class="ts-pair">' + esc(s.pair || 'Setup') + '</span><span class="ts-side" style="color:' + sd[1] + ';border-color:' + sd[1] + '88">' + sd[0] + '</span><span class="ts-when">' + esc(s.name) + ' · ' + ago(s.ts) + '</span></div>'
   + (lv ? '<div class="ts-lv">' + lv + '</div>' : '') + (imgOk(s.img) ? '<a href="' + esc(s.img) + '" target="_blank" rel="noopener"><img class="ts-img" loading="lazy" src="' + esc(s.img) + '" alt="Chart for ' + esc(s.pair) + '"></a>' : '') + (s.body ? '<div class="ts-body">' + esc(s.body) + '</div>' : '')
   + '<div class="ts-rx">' + EM.map(e => '<button type="button" data-rx="' + e + '" class="' + (mine.has(e) ? 'me' : '') + '">' + e + (cnt[e] ? '<i>' + cnt[e] + '</i>' : '') + '</button>').join('') + (CFG && CFG.poster && (ttmWho().admin || s.user_id === ME) ? '<button type="button" class="ts-del" data-del="' + s.id + '" style="margin-left:auto">Delete</button>' : '') + '</div></div>';
}
async function load(body){
  const r = await ttmApi('/rest/v1/ttm_setups?select=*&order=id.desc&limit=60');
  if(!r.ok){ body.querySelector('#tsFeed').innerHTML = '<p class="ts-note">Trade Setups is not switched on yet. Run supabase/setups.sql in Supabase first.</p>'; return; }
  const rows = r.json || []; let rx = [];
  if(rows.length){ const q = await ttmApi('/rest/v1/ttm_setup_reacts?select=setup_id,user_id,emoji&setup_id=in.(' + rows.map(x => x.id).join(',') + ')'); if(q.ok) rx = q.json || []; }
  const feed = body.querySelector('#tsFeed'), scroll = window.scrollY;
  feed.innerHTML = rows.length ? rows.map(s => card(s, rx)).join('') : '<p class="ts-note">No setups yet. ' + (CFG && CFG.open ? 'New ones show up here as TTM posts them.' : '') + '</p>';
  window.scrollTo(0, scroll);
}
async function boot(){
  const sec = $('setups'); if(!sec || location.hash !== '#setups' || started) return;
  const body = sec.querySelector('.lb-body'); if(!body) return; const w = window.ttmWho && ttmWho();
  if(!w || !w.ready) return;
  if(!w.user){ body.innerHTML = '<p class="ts-note">Sign in to see Trade Setups.</p>'; return; }
  started = true; css(); ME = w.id;
  const c = await ttmApi('/rest/v1/rpc/ttm_setup_cfg', {method: 'POST', body: '{}'}); CFG = c.ok ? c.json : null;
  if(!CFG){ body.innerHTML = '<p class="ts-note">Trade Setups is not switched on yet. Run supabase/setups.sql in Supabase first.</p>'; return; }
  if(!CFG.viewer && !CFG.open){ body.innerHTML = '<p class="ts-note">Trade Setups is coming soon.</p>'; return; }
  body.innerHTML = (CFG.poster ? formHtml() : '') + (CFG.open ? '<p class="ts-note">Setups reach Pro members first, then Premium (' + (+CFG.premium_delay_min || 0) + ' min later) and Free (' + (+CFG.free_delay_min || 0) + ' min later). React with an emoji below any setup.</p>' : '<p class="ts-note">Team preview: only the team can see this for now.</p>') + '<div id="tsFeed"><p class="ts-note">Loading…</p></div>';
  body.addEventListener('change', e => { if(e.target.id === 'tsFile') pend = e.target.files && e.target.files[0] || null; });
  body.addEventListener('click', async e => {
    const t = e.target.closest('button'); if(!t) return;
    if(t.dataset.rx){ const id = +t.closest('.ts-card').dataset.id, on = t.classList.contains('me');
      const r = on ? await ttmApi('/rest/v1/ttm_setup_reacts?setup_id=eq.' + id + '&user_id=eq.' + ME + '&emoji=eq.' + encodeURIComponent(t.dataset.rx), {method: 'DELETE'}) : await ttmApi('/rest/v1/ttm_setup_reacts', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({setup_id: id, emoji: t.dataset.rx})});
      if(r.ok) load(body); return; }
    if(t.dataset.del){ if(!confirm('Delete this setup?')) return; const r = await ttmApi('/rest/v1/ttm_setups?id=eq.' + t.dataset.del, {method: 'DELETE'}); if(r.ok) load(body); return; }
    if(t.id === 'tsPost'){
      const n = $('tsNote'), say = m => { n.textContent = m; }, pair = $('tsPair').value.trim(), txt = $('tsBody').value.trim();
      if(!pair || (!txt && !pend)){ say('Add a pair, and a note or a chart.'); return; }
      t.disabled = true;
      try{ let img = null; if(pend){ img = await upload(await shrink(pend), say); }
        say('Posting…');
        const r = await ttmApi('/rest/v1/ttm_setups', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({pair, side: $('tsSide').value, entry: $('tsEntry').value.trim(), stop: $('tsStop').value.trim(), target: $('tsTarget').value.trim(), body: txt, img})});
        if(!r.ok) throw new Error('Could not post. Only admins and moderators can post setups.');
        ['tsPair', 'tsEntry', 'tsStop', 'tsTarget', 'tsBody', 'tsFile'].forEach(i => { $(i).value = ''; }); pend = null; say('Posted. Pro sees it now.'); await load(body);
      }catch(err){ say(err.message || 'Could not post.'); } finally { t.disabled = false; }
    }
  });
  await load(body); timer = setInterval(() => { if(!window.TTM_NOPOLL && location.hash === '#setups' && !document.hidden) load(body); }, 60000);
}
window.addEventListener('hashchange', () => { if(location.hash === '#setups') boot(); });
let tries = 0; const iv = setInterval(() => { boot(); if(started || ++tries > 60) clearInterval(iv); }, 700);
})();
