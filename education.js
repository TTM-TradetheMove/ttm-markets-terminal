/* TTM Education: video lessons set to Free / Premium / Pro. Needs supabase/education.sql. Uses accounts.js helpers (ttmApi, ttmWho, ttmMyTier, ttmBuy, ttmSignIn, ttmIsAdmin). */
(function(){
  var box = document.getElementById('eduBox'); if(!box) return;
  var TIERS = {free: 0, premium: 1, pro: 2}, TN = {free: 'Free', premium: 'Premium', pro: 'Pro'};
  var QS = '', L = [], sec = 'lens', view = 'lib', cat = 'All', admin = false, editId = null, loaded = false, seen = {}, CR = [], MYC = {}, PASS = {}, crs = '', crsOk = true, QZ = null;
  try{ seen = JSON.parse(localStorage.getItem('ttm_edu_seen') || '{}') || {}; }catch(_){ seen = {}; }
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); };
  var api = function(p, o){ return window.ttmApi ? window.ttmApi(p, o) : Promise.resolve({ok: false}); };
  var who = function(){ return window.ttmWho ? window.ttmWho() : {}; };
  var tier = function(){ return window.ttmMyTier ? window.ttmMyTier() : 0; };

  var css = document.createElement('style');
  css.textContent = '#eduBox .ed-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fill,minmax(260px,1fr))}' +
    '#eduBox .ed-card{border:1px solid var(--line,#2a2a2f);border-radius:14px;background:var(--card,#16161a);overflow:hidden;display:flex;flex-direction:column;cursor:pointer;transition:transform .15s,border-color .15s}' +
    '#eduBox .ed-card:hover{transform:translateY(-2px);border-color:rgba(232,176,56,.6)}' +
    '#eduBox .ed-th{height:92px;display:flex;align-items:center;justify-content:center;position:relative;background:linear-gradient(135deg,#1d1a12,#0f0e0b)}' +
    '#eduBox .ed-pl{width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(232,176,56,.55);background:rgba(232,176,56,.08);display:flex;align-items:center;justify-content:center;transition:background .15s,transform .15s}#eduBox .ed-pl:after{content:"";margin-left:3px;border-style:solid;border-width:7px 0 7px 12px;border-color:transparent transparent transparent var(--gold2,#e8b038)}' +
    '#eduBox .ed-card:hover .ed-pl{background:rgba(232,176,56,.22);transform:scale(1.07)}#eduBox .ed-card.lk .ed-pl{border-color:rgba(160,160,170,.4);background:rgba(255,255,255,.04)}#eduBox .ed-card.lk .ed-pl:after{border:0;margin:0;content:"🔒";font-size:16px;filter:grayscale(.3)}#eduBox .ed-card.lk{opacity:.82}' +
    '#eduBox .ed-cert{position:absolute;top:8px;left:8px;font-size:10px;font-weight:800;letter-spacing:.04em;color:#e8b038;background:rgba(0,0,0,.45);border-radius:99px;padding:2px 8px}' +
    '#eduBox .ed-chk{position:absolute;bottom:8px;right:8px;width:22px;height:22px;border-radius:50%;background:#3fb97a;color:#08110c;font-size:13px;font-weight:900;display:flex;align-items:center;justify-content:center}' +
    '#eduBox .ed-card.seen{border-color:rgba(63,185,122,.45)}#eduBox .ed-card.seen .ed-th{background:linear-gradient(135deg,#102418,#0b130e)}#eduBox .ed-seen{color:#3fb97a;font-size:11.5px;font-weight:800;margin-top:auto;padding-top:6px}' +
    '#eduBox .ed-bd b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}#eduBox .ed-bd p{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}' +
    '#eduBox .ed-card.pro .ed-th{background:linear-gradient(135deg,#2a2008,#120e05)}' +
    '#eduBox .ed-tier{position:absolute;top:8px;right:8px;font-size:10px;font-weight:800;letter-spacing:.06em;border-radius:99px;padding:2px 9px;background:rgba(0,0,0,.55);color:var(--gold2,#f0c14b);border:1px solid rgba(232,176,56,.5)}' +
    '#eduBox .ed-card.free .ed-tier{color:#3fb97a;border-color:rgba(63,185,122,.5)}' +
    '#eduBox .ed-ok{position:absolute;bottom:8px;left:8px;font-size:11px;font-weight:800;color:#e0554d}' +
    '#eduBox .ed-bd{padding:12px 14px 14px;display:flex;flex-direction:column;gap:5px;flex:1}#eduBox .ed-bd b{font-size:15px;line-height:1.3}' +
    '#eduBox .ed-bd small{color:var(--mute,#8a8a90);font-size:12px}#eduBox .ed-bd p{margin:0;font-size:13px;color:var(--mute,#8a8a90);line-height:1.5}' +
    '#eduBox .lp-bar{height:10px;border-radius:99px;background:#26262c;overflow:hidden;margin:8px 0 14px}#eduBox .lp-bar i{display:block;height:100%;background:linear-gradient(90deg,#e8b038,#3fb97a)}' +
    '#eduBox .lp-st{margin:20px 0 6px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--gold2,#e8b038)}' +
    '#eduBox .lp-step{display:flex;gap:12px;align-items:flex-start;padding:0 0 14px;position:relative;cursor:pointer}#eduBox .lp-step:before{content:"";position:absolute;left:15px;top:32px;bottom:0;width:2px;background:#2a2a31}#eduBox .lp-step:last-child:before{display:none}' +
    '#eduBox .lp-n{flex:none;width:32px;height:32px;border-radius:50%;border:2px solid #3a3a42;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;background:#101013;z-index:1}' +
    '#eduBox .lp-step.done .lp-n{background:#3fb97a;border-color:#3fb97a;color:#0b0b0c}#eduBox .lp-step.next .lp-n{border-color:var(--gold2,#e8b038);color:var(--gold2,#e8b038);box-shadow:0 0 0 4px rgba(232,176,56,.18)}' +
    '#eduBox .lp-c{flex:1;background:var(--card,#16161a);border:1px solid var(--line,#2a2a2f);border-radius:12px;padding:10px 13px}#eduBox .lp-step.next .lp-c{border-color:rgba(232,176,56,.6)}#eduBox .lp-step:hover .lp-c{border-color:rgba(232,176,56,.6)}#eduBox .lp-c b{font-size:14.5px}#eduBox .lp-c small{color:var(--mute,#8a8a90);font-size:12px}#eduBox .lp-c p{margin:4px 0 0;font-size:12.5px;color:var(--mute,#8a8a90)}' +
    '#eduModal{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.82);display:none;align-items:center;justify-content:center;padding:14px}' +
    '#eduModal .ed-in{width:min(960px,100%);background:#101013;border:1px solid rgba(232,176,56,.45);border-radius:14px;padding:12px 12px 14px}' +
    '#eduModal .ed-vid{position:relative;padding-top:56.25%;background:#000;border-radius:10px;overflow:hidden}#eduModal iframe{position:absolute;inset:0;width:100%;height:100%;border:0}' +
    '#eduBox .ed-f{display:grid;gap:8px;grid-template-columns:repeat(auto-fit,minmax(190px,1fr))}#eduBox .ed-f input,#eduBox .ed-f select,#eduBox .ed-f textarea{background:rgba(255,255,255,.04);border:1px solid var(--line,#2a2a2f);color:var(--text,#eee);border-radius:8px;padding:9px 10px;font:inherit;width:100%;box-sizing:border-box}';
  css.textContent += '#eduBox .ed-top{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 14px}#eduBox .ed-q{background:var(--card,#16161a);border:1px solid var(--line,#2a2a2f);color:inherit;border-radius:999px;padding:9px 16px;font:inherit;font-size:14px;min-width:240px;flex:0 1 320px}#eduBox .ed-ct{font-size:16px}#eduBox .ed-start{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;margin:0 0 6px}#eduBox .ed-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px}#eduBox .ed-tile{text-align:left;background:var(--card,#16161a);border:1px solid var(--line,#2a2a2f);border-radius:14px;padding:16px;color:inherit;font:inherit;cursor:pointer;display:flex;flex-direction:column;gap:4px;transition:transform .12s,border-color .12s}#eduBox .ed-tile:hover{transform:translateY(-2px);border-color:rgba(232,176,56,.6)}#eduBox .ed-tile b{font-size:15px;line-height:1.3}#eduBox .ed-tile small{color:var(--mute,#9a968c);font-size:12.5px}' +
    '#eduBox .ed-sec{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin:0 0 16px}#eduBox .ed-secb{text-align:left;background:var(--card,#16161a);border:1px solid var(--line,#2a2a2f);border-radius:12px;padding:12px 14px;color:inherit;cursor:pointer;display:flex;flex-direction:column;gap:3px;font:inherit}#eduBox .ed-secb b{font-size:16px}#eduBox .ed-secb small{color:var(--mute,#8a8a90);font-size:12px}#eduBox .ed-secb i{font-style:normal;font-size:11.5px;color:var(--gold2,#e8b038);font-weight:800}#eduBox .ed-secb.on{border-color:var(--gold2,#e8b038);background:rgba(232,176,56,.1)}#eduBox .ed-secb:hover{border-color:rgba(232,176,56,.6)}';
  document.head.appendChild(css);
  var modal = document.createElement('div'); modal.id = 'eduModal'; document.body.appendChild(modal);

  function parseVid(v, prov){ v = (v || '').trim(); if(!v) return ''; if(prov === 'text') return v; if(prov === 'file') return /^https:\/\/[^\s]+$/i.test(v) ? v : ''; if(prov === 'zoom') return /^https:\/\/([a-z0-9-]+\.)*(zoom\.us|zoomgov\.com)\//i.test(v) ? v : ''; if(prov === 'stream'){ var m = v.match(/([a-f0-9]{32})/i); return m ? m[1] : v; }
    var r = v.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/); if(r) return r[1]; return /^[A-Za-z0-9_-]{11}$/.test(v) ? v : ''; }
  function save(){ try{ localStorage.setItem('ttm_edu_seen', JSON.stringify(seen)); }catch(_){} }
  var vw = {id: null, secs: 0, t: null};
  function vwPing(){ if(vw.id) api('/rest/v1/rpc/ttm_lesson_ping', {method: 'POST', body: JSON.stringify({p_view: vw.id, p_secs: vw.secs}), keepalive: true}); }
  function vwStop(){ curId = null; if(vw.t){ clearInterval(vw.t); vw.t = null; } if(vw.id && vw.secs){ vwPing(); } vw.id = null; vw.secs = 0; }
  // ---- auto tick: a lesson counts as watched once the video ends or 85% of it has played
  var curId = null;
  function autoSeen(id){ if(!id || seen[id]) return; seen[id] = 1; save(); api('/rest/v1/rpc/ttm_lesson_mark', {method: 'POST', body: JSON.stringify({p_id: +id, p_on: true})}); var b = modal.querySelector('[data-seen="' + id + '"]'); if(b) b.textContent = '✓ Watched (tap to undo)'; render(); }
  window.addEventListener('message', function(ev){
    if(!curId || !/youtube/.test(ev.origin || '') || modal.style.display === 'none') return; var d = ev.data; if(typeof d === 'string'){ try{ d = JSON.parse(d); }catch(_){ return; } } if(!d || d.event !== 'infoDelivery' || !d.info) return;
    var i = d.info; if(i.duration > 0) PL.dur = i.duration; if(i.currentTime >= 0) PL.cur = i.currentTime;
    if(i.playerState === 0 || (PL.dur > 30 && PL.cur / PL.dur >= 0.85) || (PL.dur > 0 && PL.dur <= 30 && PL.cur / PL.dur >= 0.9)) autoSeen(curId); });
  var PL = {cur: 0, dur: 0};
  function hookPlayer(id){ curId = id; PL = {cur: 0, dur: 0}; var v = modal.querySelector('video'), f = modal.querySelector('iframe');
    if(v){ v.ontimeupdate = function(){ if(v.duration > 0 && v.currentTime / v.duration >= 0.85) autoSeen(id); }; v.onended = function(){ autoSeen(id); }; }
    if(f){ var hello = function(){ try{ f.contentWindow.postMessage(JSON.stringify({event: 'listening', id: 1, channel: 'widget'}), '*'); }catch(_){} }; f.addEventListener('load', hello); setTimeout(hello, 1500); setTimeout(hello, 4000); } }
  function vwStart(lessonId){ vwStop(); hookPlayer(lessonId); api('/rest/v1/rpc/ttm_lesson_open', {method: 'POST', body: JSON.stringify({p_id: +lessonId})}).then(function(r){ var id = r && r.ok ? r.json : null; if(id && typeof id === 'object') id = id.ttm_lesson_open; if(!id) return; vw.id = id; vw.secs = 0; vw.t = setInterval(function(){ if(!document.hidden) vw.secs += 15; if(vw.secs && vw.secs % 30 === 0) vwPing(); }, 15000); }).catch(function(){}); }
  window.addEventListener('pagehide', function(){ vwStop(); });
  function closeModal(){ vwStop(); modal.style.display = 'none'; modal.innerHTML = ''; }
  function say(html){ modal.innerHTML = '<div class="ed-in" style="max-width:460px">' + html + '</div>'; modal.style.display = 'flex'; }

  async function load(){
    var w = who();
    if(!w.user){ box.innerHTML = '<div class="rr-card" style="text-align:center;padding:26px 14px"><h3 style="margin:0 0 6px">Sign in to start learning</h3><p style="color:var(--mute)">Free lessons are open to every member. Premium and Pro lessons unlock with your plan.</p><button class="rr-btn" id="edSign">Sign in or create a free account</button></div>'; loaded = false; return; }
    admin = !!(window.ttmIsAdmin && window.ttmIsAdmin());
    var r = await api('/rest/v1/ttm_lessons?select=id,title,descr,category,provider,min_tier,sort,duration,published,course,core&order=sort.asc,id.asc');
    if(!r.ok) r = await api('/rest/v1/ttm_lessons?select=id,title,descr,category,provider,min_tier,sort,duration,published,course&order=sort.asc,id.asc');
    if(!r.ok) r = await api('/rest/v1/ttm_lessons?select=id,title,descr,category,provider,min_tier,sort,duration,published&order=sort.asc,id.asc');
    if(!r.ok){ box.innerHTML = '<div class="rr-warn y"><b>One database step is missing.</b> Run <code>supabase/education.sql</code> in the Supabase SQL editor, then refresh.</div>' + (admin ? adminHtml() : ''); wire(); return; }
    L = Array.isArray(r.json) ? r.json : []; loaded = true; await loadCourses(); render();
  }

  async function loadCourses(){
    var c = await api('/rest/v1/ttm_courses?select=id,title,descr,pass_pct,sort&order=sort.asc'); crsOk = !!(c.ok && Array.isArray(c.json)); CR = crsOk ? c.json : [];
    if(!crsOk) return;
    var m = await api('/rest/v1/rpc/ttm_my_marks', {method: 'POST', body: '{}'});
    if(m.ok && Array.isArray(m.json)){ var ch = false; m.json.forEach(function(x){ var id = x && (x.lesson_id != null ? x.lesson_id : x.ttm_my_marks); if(id != null && !seen[id]){ seen[id] = 1; ch = true; } }); if(ch) save(); }
    var k = await api('/rest/v1/rpc/ttm_my_certs', {method: 'POST', body: '{}'}); MYC = {}; if(k.ok && Array.isArray(k.json)) k.json.forEach(function(x){ MYC[x.course] = x; });
    var p = await api('/rest/v1/rpc/ttm_my_passes', {method: 'POST', body: '{}'}); PASS = {}; if(p.ok && Array.isArray(p.json)) p.json.forEach(function(x){ PASS[x.course] = x.pct; });
  }
  function crsLessons(id){ var t = tier(), all = L.filter(function(x){ return x.published && x.course === id; }), core = all.filter(function(x){ return x.core; }); return core.length ? core : all.filter(function(x){ return (TIERS[x.min_tier] || 0) <= t; }); }
  function crsTitle(id){ var c = CR.filter(function(z){ return z.id === id; })[0]; return c ? c.title : id; }

  function certHtml(){
    if(!crsOk) return '<div class="rr-card" style="text-align:center;padding:26px 14px"><h3 style="margin:0 0 6px">🎓 Certificates are coming soon</h3><p style="color:var(--mute);margin:0">' + (admin ? 'Run <code>supabase/certificates.sql</code> in the Supabase SQL editor, then refresh.' : 'Finish the lessons, pass the quiz and earn your TTM certificate. Opening soon.') + '</p></div>';
    var h = '<div class="rr-card" style="margin-bottom:14px"><h3 style="margin:0 0 4px">🎓 TTM Certificates</h3><p class="calendar-note" style="margin:0">Pick a course, watch the ★ certificate lessons (they are all free), then take a short quiz. The Premium and Pro lessons are optional extras. Pass and you can claim a TTM certificate with your name on it, with an ID anyone can check. The courses are open to every member.</p></div><div class="ed-grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">';
    CR.forEach(function(c){
      var ls = crsLessons(c.id), done = ls.filter(function(x){ return seen[x.id]; }).length, all = ls.length && done >= ls.length, cert = MYC[c.id], pct = ls.length ? Math.round(done / ls.length * 100) : 0;
      h += '<div class="rr-card" style="display:flex;flex-direction:column;gap:8px"><b style="font-size:17px">' + esc(c.title) + '</b><p style="margin:0;color:var(--mute);font-size:13px;line-height:1.5">' + esc(c.descr || '') + '</p>' +
        (ls.length ? '<div class="lp-bar" style="margin:4px 0"><i style="width:' + pct + '%"></i></div><small style="color:var(--mute)">' + done + ' of ' + ls.length + ' lessons watched · pass mark ' + c.pass_pct + '%</small>' : '<small style="color:var(--mute)">Lessons for this course are on the way.</small>') +
        (cert ? '<div style="border:1px solid rgba(63,185,122,.5);border-radius:10px;padding:8px 10px;color:#3fb97a;font-weight:700">✓ Certificate earned · ' + esc(cert.id) + '</div>' : '') +
        '<div class="rr-acts" style="margin-top:auto">' + (ls.length ? '<button class="rr-btn ghost sm" data-crs="' + esc(c.id) + '">📚 Lessons</button>' : '') +
        (cert ? '<button class="rr-btn sm" data-cert="' + esc(c.id) + '">View certificate</button>' : (PASS[c.id] != null ? '<button class="rr-btn sm" data-claim="' + esc(c.id) + '">🎓 Claim certificate</button>' : (all ? '<button class="rr-btn sm" data-quiz="' + esc(c.id) + '">Take the quiz</button>' : '<button class="rr-btn sm" disabled style="opacity:.5;cursor:not-allowed">Quiz unlocks after all lessons</button>'))) + (cert || PASS[c.id] != null ? '' : '') + '</div></div>'; });
    return h + '</div>' + (admin ? '<div class="rr-card" style="margin-top:18px"><b>Admin</b> <button class="rr-btn ghost sm" id="edCertStat">Show quiz and certificate counts</button><div id="edCertOut"></div></div>' : ''); }

  // ---------- quiz ----------
  async function startQuiz(id){
    say('<p style="color:var(--mute);text-align:center;padding:30px 0">Loading quiz…</p>');
    var r = await api('/rest/v1/ttm_quiz_q?select=id,q,opts&course=eq.' + encodeURIComponent(id) + '&order=sort.asc,id.asc');
    if(!r.ok || !Array.isArray(r.json) || !r.json.length){ say('<h3>Quiz not ready</h3><p style="color:var(--mute)">This quiz has no questions yet.</p><div class="rr-acts"><button class="rr-btn ghost" data-close="1">Close</button></div>'); return; }
    QZ = {course: id, q: r.json};
    var c = CR.filter(function(z){ return z.id === id; })[0] || {};
    modal.innerHTML = '<div class="ed-in" style="max-width:640px;max-height:92vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:6px"><b style="font-size:16px">' + esc(crsTitle(id)) + ' · Quiz</b><button class="rr-btn ghost sm" data-close="1">Close ✕</button></div><p class="calendar-note" style="margin:0 0 12px">' + r.json.length + ' questions. You need ' + (c.pass_pct || 80) + '% to pass. You can retake it.</p>' +
      r.json.map(function(q, i){ return '<div style="margin:0 0 14px;padding:12px;border:1px solid var(--line,#2a2a2f);border-radius:12px"><b style="font-size:14px">' + (i + 1) + '. ' + esc(q.q) + '</b>' + (q.opts || []).map(function(o, k){ return '<label style="display:flex;gap:8px;align-items:flex-start;margin-top:8px;cursor:pointer;font-size:13.5px"><input type="radio" name="q' + q.id + '" value="' + k + '" style="margin-top:3px"> <span>' + esc(o) + '</span></label>'; }).join('') + '</div>'; }).join('') +
      '<div class="rr-acts"><button class="rr-btn" id="edQzGo">Submit answers</button></div><p class="calendar-note" id="edQzMsg" style="margin:8px 0 0"></p></div>';
    modal.style.display = 'flex';
  }
  async function submitQuiz(){
    if(!QZ) return; var a = {}, miss = 0, msg = document.getElementById('edQzMsg');
    QZ.q.forEach(function(q){ var el = modal.querySelector('input[name="q' + q.id + '"]:checked'); if(el) a[q.id] = +el.value; else miss++; });
    if(miss){ msg.textContent = 'Answer every question first (' + miss + ' left).'; return; }
    msg.textContent = 'Marking…';
    var r = await api('/rest/v1/rpc/ttm_quiz_submit', {method: 'POST', body: JSON.stringify({p_course: QZ.course, p_answers: a})}), v = r.ok ? r.json : null; if(v && v.ttm_quiz_submit) v = v.ttm_quiz_submit;
    if(!v || !v.ok){ var e = v && v.error; msg.textContent = e === 'wait' ? 'Please wait a minute before trying again.' : e === 'watch' ? 'Tick off every lesson first (' + v.got + ' of ' + v.need + ' done).' : e === 'nolessons' ? 'This course has no lessons yet.' : 'Could not mark the quiz. Run supabase/certificates.sql and make sure you are signed in.'; return; }
    var cid = QZ.course; QZ = null;
    if(v.passed){ PASS[cid] = Math.max(PASS[cid] || 0, v.pct); claimView(cid, '<h3 style="margin:4px 0 4px;color:#3fb97a">🎉 You passed: ' + v.score + ' of ' + v.total + ' (' + v.pct + '%)</h3>'); render(); }
    else say('<h3 style="margin:4px 0 6px">Not quite: ' + v.score + ' of ' + v.total + ' (' + v.pct + '%)</h3><p style="color:var(--mute)">You need ' + v.pass_pct + '% to pass. Watch the lessons again and retake the quiz in a minute.</p><div class="rr-acts"><button class="rr-btn" data-quiz="' + esc(cid) + '">Try again</button><button class="rr-btn ghost" data-close="1">Close</button></div>');
  }
  function claimView(id, head){
    if(MYC[id]){ showCert(id); return; }
    var w = who(), guess = '';
    say((head || '') + '<h3 style="margin:4px 0 6px">Claim your TTM certificate</h3><p style="color:var(--mute);font-size:13px;margin:0 0 10px">Type your name exactly as it should appear. It is printed on the certificate and cannot be changed afterwards.</p><input id="edName" maxlength="60" placeholder="Your full name" value="' + esc(guess) + '" style="width:100%;box-sizing:border-box;background:rgba(255,255,255,.04);border:1px solid var(--line,#2a2a2f);color:var(--text,#eee);border-radius:8px;padding:11px 12px;font:inherit"><div class="rr-acts" style="margin-top:12px"><button class="rr-btn" data-doclaim="' + esc(id) + '">Get my certificate</button><button class="rr-btn ghost" data-close="1">Later</button></div><p class="calendar-note" id="edClMsg" style="margin:8px 0 0"></p>');
  }
  async function doClaim(id){
    var n = document.getElementById('edName'), m = document.getElementById('edClMsg'), nm = n ? n.value.trim() : '';
    if(nm.length < 2){ m.textContent = 'Type your name.'; return; }
    m.textContent = 'Issuing…';
    var r = await api('/rest/v1/rpc/ttm_cert_claim', {method: 'POST', body: JSON.stringify({p_course: id, p_name: nm})}), v = r.ok ? r.json : null; if(v && v.ttm_cert_claim) v = v.ttm_cert_claim;
    if(!v || !v.ok){ m.textContent = v && v.error === 'notpassed' ? 'Pass the quiz first.' : 'Could not issue the certificate. Try again.'; return; }
    MYC[id] = {id: v.id, course: id, name: v.name, pct: v.pct, issued_at: v.issued_at}; render(); showCert(id);
  }

  // ---------- certificate picture (canvas) and PDF ----------
  var VERIFY = 'https://ttm.markets/cert/?id=';
  function wrapTxt(ctx, t, maxW){ var w = t.split(' '), lines = [], cur = ''; w.forEach(function(x){ var tt = cur ? cur + ' ' + x : x; if(ctx.measureText(tt).width > maxW && cur){ lines.push(cur); cur = x; } else cur = tt; }); if(cur) lines.push(cur); return lines; }
  function drawCert(cert, title, logo){
    var W = 1754, H = 1240, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
    var bg = c.createRadialGradient(W / 2, 0, 100, W / 2, H / 2, W * .8); bg.addColorStop(0, '#2a1f06'); bg.addColorStop(.55, '#0d0b07'); bg.addColorStop(1, '#050505'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#e8b038'; c.lineWidth = 8; c.strokeRect(46, 46, W - 92, H - 92); c.strokeStyle = 'rgba(232,176,56,.45)'; c.lineWidth = 2; c.strokeRect(72, 72, W - 144, H - 144);
    [[72, 72], [W - 72, 72], [72, H - 72], [W - 72, H - 72]].forEach(function(p){ c.fillStyle = '#e8b038'; c.beginPath(); c.arc(p[0], p[1], 9, 0, 7); c.fill(); });
    c.textAlign = 'center'; var y = 130;
    if(logo && logo.width){ var lw = 400, lh = lw * logo.height / logo.width; c.drawImage(logo, W / 2 - lw / 2, y, lw, lh); y += lh + 40; } else y += 100;
    c.fillStyle = '#f0c14b'; c.font = '700 30px Inter, system-ui, sans-serif'; if('letterSpacing' in c) c.letterSpacing = '10px'; c.fillText('CERTIFICATE OF COMPLETION', W / 2, y + 20); if('letterSpacing' in c) c.letterSpacing = '0px'; y += 90;
    c.fillStyle = '#9a968c'; c.font = '400 28px Inter, system-ui, sans-serif'; c.fillText('This certifies that', W / 2, y); y += 130;
    var fs = 104; c.font = 'italic 700 ' + fs + 'px Georgia, "Times New Roman", serif'; while(c.measureText(cert.name).width > W - 360 && fs > 44){ fs -= 4; c.font = 'italic 700 ' + fs + 'px Georgia, "Times New Roman", serif'; }
    c.fillStyle = '#f3efe4'; c.fillText(cert.name, W / 2, y); y += 36; c.strokeStyle = 'rgba(232,176,56,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 360, y); c.lineTo(W / 2 + 360, y); c.stroke(); y += 70;
    c.fillStyle = '#9a968c'; c.font = '400 28px Inter, system-ui, sans-serif'; c.fillText('has completed all lessons and passed the quiz for', W / 2, y); y += 84;
    c.fillStyle = '#f0c14b'; c.font = '800 58px Inter, system-ui, sans-serif'; wrapTxt(c, title, W - 400).forEach(function(l){ c.fillText(l, W / 2, y); y += 70; });
    var d = new Date(cert.issued_at), ds = d.toLocaleDateString('en-AU', {day: 'numeric', month: 'long', year: 'numeric'});
    c.fillStyle = '#f3efe4'; c.font = '600 28px Inter, system-ui, sans-serif'; c.fillText('Issued ' + ds, W / 2, H - 250);
    c.fillStyle = '#e8b038'; c.font = '700 26px "DejaVu Sans Mono", Menlo, Consolas, monospace'; c.fillText('Certificate ID  ' + cert.id, W / 2, H - 200);
    c.fillStyle = '#9a968c'; c.font = '400 22px Inter, system-ui, sans-serif'; c.fillText('Check this certificate at ' + VERIFY.replace('https://', '') + cert.id, W / 2, H - 160);
    c.fillStyle = '#6d6a62'; c.font = '400 19px Inter, system-ui, sans-serif'; c.fillText('Trade The Move education course. Not financial advice and not a professional or regulated qualification.', W / 2, H - 112);
    return cv; }
  function pdfFromJpeg(jpg, w, h){
    var enc = new TextEncoder(), parts = [], off = [], len = 0; function push(x){ var b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; }
    var PW = 842, PH = Math.round(842 * h / w), content = 'q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q';
    push('%PDF-1.4\n'); off[1] = len; push('1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n'); off[2] = len; push('2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n');
    off[3] = len; push('3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + PW + ' ' + PH + ']/Resources<</XObject<</Im0 4 0 R>>>>/Contents 5 0 R>>endobj\n');
    off[4] = len; push('4 0 obj<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>stream\n'); push(jpg); push('\nendstream endobj\n');
    off[5] = len; push('5 0 obj<</Length ' + content.length + '>>stream\n' + content + '\nendstream endobj\n');
    var xr = len; push('xref\n0 6\n0000000000 65535 f \n'); for(var i = 1; i <= 5; i++) push(('0000000000' + off[i]).slice(-10) + ' 00000 n \n'); push('trailer<</Size 6/Root 1 0 R>>\nstartxref\n' + xr + '\n%%EOF');
    var out = new Uint8Array(len), p = 0; parts.forEach(function(b){ out.set(b, p); p += b.length; }); return new Blob([out], {type: 'application/pdf'}); }
  function loadLogo(){ return new Promise(function(res){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ res(null); }; i.src = '../img/logo0.png?v=2'; }); }
  function dl(blob, name){ var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  async function showCert(id){
    var cert = MYC[id]; if(!cert) return; say('<p style="color:var(--mute);text-align:center;padding:30px 0">Preparing your certificate…</p>');
    var logo = await loadLogo(), cv = drawCert(cert, crsTitle(id), logo), url = cv.toDataURL('image/png'); cv.dataset.id = id; modal._cv = cv;
    modal.innerHTML = '<div class="ed-in" style="max-width:900px;max-height:94vh;overflow:auto"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px"><b style="font-size:16px">🎓 Your TTM certificate</b><button class="rr-btn ghost sm" data-close="1">Close ✕</button></div><img src="' + url + '" alt="TTM certificate" style="width:100%;border-radius:8px;border:1px solid rgba(232,176,56,.4)"><div class="rr-acts" style="margin-top:12px"><button class="rr-btn sm" data-dlpng="' + esc(id) + '">Download PNG</button><button class="rr-btn sm" data-dlpdf="' + esc(id) + '">Download PDF</button><button class="rr-btn ghost sm" data-copyv="' + esc(cert.id) + '">Copy verify link</button></div><p class="calendar-note" style="margin:8px 0 0">Anyone can check this certificate with its ID at ' + esc(VERIFY.replace('https://', '')) + esc(cert.id) + '</p></div>';
    modal.style.display = 'flex'; }
  function certFile(id){ var c = MYC[id]; return 'TTM_Certificate_' + (c ? c.id : id) ; }

  var SECS = [['lens', 'TTM LENS', 'The chart: indicators, drawing tools, alerts'], ['term', 'TTM Terminal', 'Markets, research, heatmaps, LTIC and more'], ['pills', 'TTM Pills', 'The Pills heatmap page'], ['academy', 'TTM Academy', 'Learn to trade: charts, cycles, macro, risk']];
  function secOf(x){ var c = String(x.category || ''); if(/^academy/i.test(c)) return 'academy'; if(/^terminal/i.test(c)) return 'term'; if(/pill/i.test(c)) return 'pills'; return 'lens'; }
  function canSee(x){ return !!x.published && (admin || (TIERS[x.min_tier] || 0) <= tier()); }
  function inSec(x){ return secOf(x) === sec; }
  function secBar(){ return '<div class="ed-sec">' + SECS.map(function(z){ var n = L.filter(function(x){ return canSee(x) && secOf(x) === z[0]; }).length, hd = admin ? L.filter(function(x){ return !x.published && secOf(x) === z[0]; }).length : 0; return '<button class="ed-secb' + (sec === z[0] ? ' on' : '') + '" data-sec="' + z[0] + '"><b>' + z[1] + '</b><small>' + z[2] + '</small><i>' + n + ' lesson' + (n === 1 ? '' : 's') + (hd ? ' · ' + hd + ' hidden' : '') + '</i></button>'; }).join('') + '</div>'; }
  function render(){
    admin = !!(window.ttmIsAdmin && window.ttmIsAdmin());
    var t = tier(), LS = L.filter(function(x){ return inSec(x) && (admin || canSee(x)); }), cats = ['All'].concat(LS.map(function(x){ return x.category; }).filter(function(c, i, a){ return a.indexOf(c) === i; }));
    var qq = QS.toLowerCase().trim(), tiles = !qq && cat === 'All', vis = LS.filter(function(x){ return (admin || x.published) && (qq ? (x.title + ' ' + (x.descr || '') + ' ' + x.category).toLowerCase().indexOf(qq) >= 0 : (cat === 'All' || x.category === cat)); }), done = LS.filter(function(x){ return seen[x.id] && x.published; }).length, total = LS.filter(function(x){ return x.published; }).length;
    if(view === 'cert'){ box.innerHTML = viewBar() + certHtml() + (admin ? adminHtml() : ''); wire(); if(admin) adminList(); return; }
    if(view === 'path'){ box.innerHTML = viewBar() + pathHtml() + (admin ? adminHtml() : ''); wire(); if(admin) adminList(); return; }
    var h = viewBar() + '<div class="ed-top"><input id="edQ" class="ed-q" type="search" placeholder="Search all lessons…" value="' + esc(QS) + '">' + (!tiles && !qq ? '<button class="filter-chip" data-cat="All">← All topics</button><b class="ed-ct">' + esc(cat) + '</b>' : '') + (qq ? '<b class="ed-ct">' + vis.length + ' result' + (vis.length === 1 ? '' : 's') + '</b>' : '') + (total ? '<span class="calendar-note" style="margin:0 0 0 auto">' + done + ' of ' + total + ' watched</span>' : '') + '</div>';
    if(tiles){ var oa = ordered().filter(function(z){ return (TIERS[z.min_tier] || 0) <= t && inSec(z); }), nx0 = oa.filter(function(z){ return !seen[z.id]; })[0], dn0 = oa.filter(function(z){ return seen[z.id]; }).length;
      if(oa.length) h += '<div class="rr-card ed-start"><div><b style="font-size:16px">' + (dn0 ? 'Welcome back' : 'New here? Start here') + '</b><p class="calendar-note" style="margin:4px 0 0">' + (dn0 ? dn0 + ' of ' + oa.length + ' lessons done. Pick up where you left off.' : 'Short videos, one idea at a time. Press the button and we will take you through them in order.') + '</p></div>' + (nx0 ? '<button class="rr-btn" data-go="' + nx0.id + '">' + (dn0 ? 'Continue: ' : 'Start: ') + esc(nx0.title) + '</button>' : '<span style="color:#3fb97a;font-weight:800">🎉 All done</span>') + '</div><div class="calendar-note" style="margin:14px 0 8px">Or pick a topic:</div>';
      h += '<div class="ed-tiles">' + cats.slice(1).map(function(c){ var ls = LS.filter(function(x){ return x.category === c && (admin || x.published); }), dn = ls.filter(function(x){ return seen[x.id]; }).length; return '<button class="ed-tile" data-cat="' + esc(c) + '"><b>' + esc(c) + '</b><small>' + ls.length + ' lesson' + (ls.length === 1 ? '' : 's') + (dn ? ' · ' + dn + ' watched' : '') + '</small>' + (ls[0] ? '<small style="opacity:.85">Starts with: ' + esc(ls.slice().sort(function(a, b){ return (a.sort - b.sort) || (a.id - b.id); })[0].title) + '</small>' : '') + '<div class="lp-bar" style="margin:8px 0 0"><i style="width:' + (ls.length ? Math.round(dn / ls.length * 100) : 0) + '%"></i></div></button>'; }).join('') + '</div>'; if(admin) h += adminHtml(); box.innerHTML = h; wire(); bindQ(); if(admin) adminList(); return; }
    h += vis.length ? '<div class="ed-grid">' + vis.map(function(x){ var need = TIERS[x.min_tier] || 0, locked = t < need;
      return '<div class="ed-card ' + esc(x.min_tier) + (locked ? ' lk' : '') + (seen[x.id] ? ' seen' : '') + '" data-id="' + x.id + '"><div class="ed-th"><span class="ed-pl"></span>' + (x.min_tier !== 'free' ? '<span class="ed-tier">' + TN[x.min_tier] + '</span>' : '') + (x.core ? '<span class="ed-cert" title="Counts towards the certificate">★ Certificate</span>' : '') + (seen[x.id] ? '<span class="ed-chk" title="You have watched this">✓</span>' : '') + (x.published ? '' : '<span class="ed-ok">Hidden</span>') + '</div>' +
        '<div class="ed-bd"><small>' + esc(x.category) + (x.duration ? ' · ' + esc(x.duration) : '') + '</small><b>' + esc(x.title) + '</b>' + (x.descr ? '<p>' + esc(x.descr) + '</p>' : '') + (locked ? '<div style="margin-top:auto;padding-top:6px;color:#e8b038;font-weight:800;font-size:12.5px">🔒 Unlock with ' + TN[x.min_tier] + ' →</div>' : seen[x.id] ? '<div class="ed-seen">✓ Watched</div>' : '') + '</div></div>'; }).join('') + '</div>'
      : '<div class="rr-card" style="text-align:center;padding:26px 14px"><h3 style="margin:0 0 6px">Lessons are on the way</h3><p style="color:var(--mute);margin:0">New videos are added here as they are published.</p></div>';
    if(admin) h += adminHtml();
    box.innerHTML = h; wire(); bindQ(); if(admin) adminList();
  }
  function bindQ(){ var qi = document.getElementById('edQ'); if(qi) qi.oninput = function(){ QS = qi.value; var p = qi.selectionStart; render(); var n = document.getElementById('edQ'); if(n){ n.focus(); try{ n.setSelectionRange(p, p); }catch(_){} } }; }

  function viewBar(){ return secBar() + '<div class="filter-row" style="margin-bottom:14px"><button class="filter-chip' + (view === 'lib' ? ' active' : '') + '" data-view="lib">All lessons</button><button class="filter-chip' + (view === 'path' ? ' active' : '') + '" data-view="path">🧭 Learning Path</button><button class="filter-chip' + (view === 'cert' ? ' active' : '') + '" data-view="cert">🎓 Certificates</button></div>'; }
  function ordered(){ return L.filter(function(x){ return canSee(x) && (crs ? x.course === crs : inSec(x)); }).sort(function(a, b){ return (a.sort - b.sort) || (a.id - b.id); }); }
  function nextAfter(id){ var t0 = tier(), o = ordered().filter(function(z){ return (TIERS[z.min_tier] || 0) <= t0 || String(z.id) === String(id); }), i = o.findIndex(function(z){ return String(z.id) === String(id); }), k; for(k = i + 1; k < o.length; k++) if(!seen[o[k].id]) return o[k]; for(k = 0; k < i; k++) if(!seen[o[k].id]) return o[k]; return null; }
  function pathHtml(){
    var o = ordered(); if(!o.length) return '<div class="rr-card" style="text-align:center;padding:26px 14px"><h3 style="margin:0 0 6px">Lessons are on the way</h3><p style="color:var(--mute);margin:0">Your learning path appears here as soon as lessons are published.</p></div>';
    var t = tier(), oa = o.filter(function(x){ return (TIERS[x.min_tier] || 0) <= t; }), done = oa.filter(function(x){ return seen[x.id]; }).length, nx = oa.filter(function(x){ return !seen[x.id]; })[0], pct = oa.length ? Math.round(done / oa.length * 100) : 0;
    var h = '<div class="rr-card" style="margin-bottom:6px"><h3 style="margin:0 0 4px">' + (crs ? esc(crsTitle(crs)) : 'Your learning path') + '</h3><p class="calendar-note" style="margin:0">Work through the lessons in order, from the basics up. Tick each one off as you finish. Your ticks are saved on this device.</p><div class="lp-bar"><i style="width:' + pct + '%"></i></div><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>' + done + ' of ' + oa.length + ' available lessons done · ' + pct + '%</b>' + (crs ? '<button class="rr-btn ghost sm" data-view="cert">← Certificates</button> ' : '') + (nx ? '<button class="rr-btn sm" data-go="' + nx.id + '">' + (done ? 'Continue: ' : 'Start: ') + esc(nx.title) + '</button>' : '<span style="color:#3fb97a;font-weight:800">🎉 Path complete</span>') + '</div></div>';
    var last = null; o.forEach(function(x, i){ if(x.category !== last){ last = x.category; h += '<div class="lp-st">' + esc(x.category) + '</div>'; }
      var locked = t < (TIERS[x.min_tier] || 0), cls = seen[x.id] ? 'done' : (nx && nx.id === x.id ? 'next' : '');
      h += '<div class="lp-step ' + cls + '" data-go="' + x.id + '"><div class="lp-n">' + (seen[x.id] ? '✓' : (i + 1)) + '</div><div class="lp-c"><b>' + esc(x.title) + '</b> <small>· ' + TN[x.min_tier] + (x.duration ? ' · ' + esc(x.duration) : '') + (locked ? ' · <span style="color:#e8b038;font-weight:700">🔒 Unlock with ' + TN[x.min_tier] + ' →</span>' : '') + '</small>' + (x.descr ? '<p>' + esc(x.descr) + '</p>' : '') + '</div></div>'; });
    return h; }

  function mdLite(t){ var o = '', ul = false, inl = function(z){ return esc(z).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); };
    String(t || '').split(/\r?\n/).forEach(function(l){ var m;
      if((m = l.match(/^\s*video:\s*(\S+)\s*$/i))){ var yv = String(m[1]).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([A-Za-z0-9_-]{11})/) || String(m[1]).match(/^([A-Za-z0-9_-]{11})$/); if(ul){ o += '</ul>'; ul = false; } if(yv) o += '<div class="ed-vid" style="margin:6px 0 12px"><iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(yv[1]) + '?rel=0&modestbranding=1&playsinline=1" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" style="border:0"></iframe></div>'; return; }
      if((m = l.match(/^\s*image:\s*(https:\/\/\S+)\s*$/i))){ if(ul){ o += '</ul>'; ul = false; } o += '<img src="' + esc(m[1]) + '" alt="" loading="lazy" style="max-width:100%;border-radius:10px;margin:8px 0">'; return; }
      if((m = l.match(/^\s*[-*] (.*)$/))){ if(!ul){ o += '<ul style="margin:6px 0 10px 18px;padding:0">'; ul = true; } o += '<li style="margin:3px 0">' + inl(m[1]) + '</li>'; return; }
      if(ul){ o += '</ul>'; ul = false; }
      if((m = l.match(/^#{1,3} (.*)$/))) o += '<h4 style="margin:16px 0 6px;color:var(--gold2,#f0c14b)">' + inl(m[1]) + '</h4>';
      else if((m = l.match(/^> (.*)$/))) o += '<div style="margin:10px 0;padding:10px 12px;border-left:3px solid var(--gold2,#f0c14b);background:rgba(232,176,56,.08);border-radius:6px;font-size:13.5px">' + inl(m[1]) + '</div>';
      else if(l.trim()) o += '<p style="margin:8px 0;line-height:1.6">' + inl(l) + '</p>'; });
    if(ul) o += '</ul>'; return o; }
  async function open(id){
    var x = L.filter(function(z){ return String(z.id) === String(id); })[0]; if(!x) return; var w = who();
    if(!w.user){ if(window.ttmSignIn) window.ttmSignIn(); return; }
    if(tier() < (TIERS[x.min_tier] || 0)){
      var p = x.min_tier === 'pro' ? 'pro' : 'premium';
      say('<h3 style="margin:4px 0 6px">🔒 ' + esc(x.title) + '</h3><p style="color:var(--mute)">This lesson is for <b>' + TN[x.min_tier] + '</b> members' + (x.min_tier === 'premium' ? ' (Pro members get it too)' : '') + '.</p><div class="rr-acts">' +
        (window.ttmBillOn && window.ttmBillOn() ? '<button class="rr-btn" data-buy="' + p + '">Upgrade to ' + TN[x.min_tier] + '</button>' : '<p class="calendar-note" style="margin:0">Paid plans open soon. Message TTM to ask about access.</p>') + '<button class="rr-btn ghost" data-close="1">Close</button></div>'); return; }
    say('<p style="color:var(--mute);text-align:center;padding:30px 0">Loading…</p>');
    var r = await api('/rest/v1/rpc/ttm_lesson_video', {method: 'POST', body: JSON.stringify({p_id: +x.id})}), v = r.ok ? r.json : null;
    if(v && typeof v === 'object' && !v.vid && v.ttm_lesson_video) v = v.ttm_lesson_video;
    if(!v || !v.vid){ say('<h3>Not available</h3><p style="color:var(--mute)">This lesson could not be opened with your current plan.</p><div class="rr-acts"><button class="rr-btn ghost" data-close="1">Close</button></div>'); return; }
    if(v.provider === 'text'){ modal.innerHTML = '<div class="ed-in" style="max-width:720px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 2px 8px"><b style="font-size:16px">' + esc(x.title) + '</b><button class="rr-btn ghost sm" data-close="1">Close ✕</button></div><div style="font-size:14.5px;padding:0 4px;max-height:68vh;overflow:auto">' + mdLite(v.vid) + '</div><div class="rr-acts" style="margin-top:12px"><button class="rr-btn sm" data-seen="' + x.id + '">' + (seen[x.id] ? '✓ Done (tap to undo)' : 'Mark as done') + '</button>' + (nextAfter(x.id) && nextAfter(x.id).id !== x.id ? '<button class="rr-btn ghost sm" data-next="' + x.id + '">Next lesson →</button>' : '') + '</div></div>'; modal.style.display = 'flex'; vwStart(x.id); return; }
    if(v.provider === 'zoom'){ modal.innerHTML = '<div class="ed-in" style="max-width:460px"><h3 style="margin:4px 0 6px">' + esc(x.title) + '</h3>' + (x.descr ? '<p style="color:var(--mute);font-size:13px">' + esc(x.descr) + '</p>' : '') + '<p style="color:var(--mute);font-size:13px">This lesson opens in Zoom in a new tab. If Zoom asks for a passcode, ask TTM. Please do not share the link.</p><div class="rr-acts"><a class="rr-btn" href="' + esc(v.vid) + '" target="_blank" rel="noopener noreferrer" data-zoomgo="1">▶ Watch on Zoom</a><button class="rr-btn sm" data-seen="' + x.id + '">' + (seen[x.id] ? '✓ Watched (tap to undo)' : 'Mark as watched') + '</button><button class="rr-btn ghost sm" data-close="1">Close</button></div></div>'; modal.style.display = 'flex'; vwStart(x.id); return; }
    if(v.provider === 'file'){ modal.innerHTML = '<div class="ed-in"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 2px 8px"><b style="font-size:15px">' + esc(x.title) + '</b><button class="rr-btn ghost sm" data-close="1">Close ✕</button></div><video controls playsinline controlsList="nodownload" preload="metadata" style="width:100%;border-radius:10px;background:#000;max-height:70vh" src="' + esc(v.vid) + '"></video>' + (x.descr ? '<p style="color:var(--mute);font-size:13px;margin:10px 4px 0">' + esc(x.descr) + '</p>' : '') + '<div class="rr-acts" style="margin-top:10px"><button class="rr-btn sm" data-seen="' + x.id + '">' + (seen[x.id] ? '✓ Watched (tap to undo)' : 'Mark as watched') + '</button>' + (nextAfter(x.id) && nextAfter(x.id).id !== x.id ? '<button class="rr-btn ghost sm" data-next="' + x.id + '">Next lesson →</button>' : '') + '</div></div>'; modal.style.display = 'flex'; vwStart(x.id); return; }
    var src = v.provider === 'stream' ? 'https://iframe.videodelivery.net/' + encodeURIComponent(v.vid) : 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.vid) + '?rel=0&modestbranding=1&playsinline=1&enablejsapi=1';
    modal.innerHTML = '<div class="ed-in"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 2px 8px"><b style="font-size:15px">' + esc(x.title) + '</b><button class="rr-btn ghost sm" data-close="1">Close ✕</button></div><div class="ed-vid"><iframe src="' + src + '" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>' +
      (x.descr ? '<p style="color:var(--mute);font-size:13px;margin:10px 4px 0">' + esc(x.descr) + '</p>' : '') + '<div class="rr-acts" style="margin-top:10px"><button class="rr-btn sm" data-seen="' + x.id + '">' + (seen[x.id] ? '✓ Watched (tap to undo)' : 'Mark as watched') + '</button>' + (nextAfter(x.id) && nextAfter(x.id).id !== x.id ? '<button class="rr-btn ghost sm" data-next="' + x.id + '">Next lesson →</button>' : '') + '</div></div>';
    modal.style.display = 'flex'; vwStart(x.id);
  }

  // ---------- admin: add / edit / hide / delete lessons ----------
  function fmtT(s){ s = +s || 0; return s >= 3600 ? Math.floor(s / 3600) + 'h ' + Math.round(s % 3600 / 60) + 'm' : Math.round(s / 60) + ' min'; }
  async function whoLoad(){ var o = document.getElementById('edWho'); if(!o) return; o.innerHTML = '<p class="calendar-note">Loading…</p>';
    var r = await api('/rest/v1/rpc/ttm_lesson_stats', {method: 'POST', body: '{}'}), m = await api('/rest/v1/rpc/ttm_lesson_marks_all', {method: 'POST', body: '{}'});
    if(!r.ok){ o.innerHTML = '<div class="rr-warn y"><b>One database step is missing.</b> Run <code>supabase/lesson_views.sql</code> in the Supabase SQL editor, then refresh.</div>'; return; }
    var rows = r.json || [], by = {}, seenKey = {}; rows.forEach(function(x){ (by[x.lesson_id] = by[x.lesson_id] || {t: x.title, r: []}).r.push(x); seenKey[x.lesson_id + '|' + x.user_id] = 1; });
    (m.ok && m.json || []).forEach(function(x){ if(!seenKey[x.lesson_id + '|' + x.user_id]){ var L0 = L.find(function(z){ return String(z.id) === String(x.lesson_id); }); (by[x.lesson_id] = by[x.lesson_id] || {t: L0 ? L0.title : 'Lesson ' + x.lesson_id, r: []}).r.push({user_id: x.user_id, email: '(member)', opens: 0, secs: 0, marked: true}); } });
    var ids = Object.keys(by); if(!ids.length){ o.innerHTML = '<p class="calendar-note">Nobody has opened a lesson yet.</p>'; return; }
    o.innerHTML = ids.map(function(id){ var g = by[id]; return '<h4 style="margin:14px 0 4px">' + esc(g.t) + ' <small style="color:var(--mute);font-weight:400">' + g.r.length + ' member' + (g.r.length === 1 ? '' : 's') + '</small></h4><div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Member</th><th>Opened</th><th>Time open</th><th>Last</th><th>Marked watched</th></tr></thead><tbody>' + g.r.map(function(x){ return '<tr><td>' + esc(x.handle || x.email || x.user_id) + '</td><td>' + x.opens + '×</td><td>' + fmtT(x.secs) + '</td><td>' + (x.last_at ? new Date(x.last_at).toLocaleString() : '') + '</td><td>' + (x.marked ? '✓' : '') + '</td></tr>'; }).join('') + '</tbody></table></div>'; }).join(''); }
  function adminHtml(){ return '<div class="rr-card" style="margin-top:22px"><h3 style="margin:0 0 4px">Who has watched <small style="color:var(--mute);font-weight:400">(only you see this)</small></h3><p class="calendar-note" style="margin:0 0 8px">Members are counted when they open a lesson while signed in. Time open is how long the lesson window stayed open on a visible tab, not exact play time.</p><button class="rr-btn sm" id="edWhoBtn">Show who watched</button><div id="edWho"></div></div>' +
    '<div class="rr-card" style="margin-top:22px"><h3 style="margin:0 0 4px">Fill in video links <small style="color:var(--mute);font-weight:400">(only you see this)</small></h3><p class="calendar-note" style="margin:0 0 8px">Upload the .mp4 files to a public Cloudflare R2 bucket (keep the file names) and paste the public address of the bucket here, for example https://pub-xxxx.r2.dev, and every LENS lesson gets its link and is published. Or paste lines of file name + YouTube link (unlisted) to fill them one by one, for example LENS_ind_ema https://youtu.be/abcdefghijk.</p><textarea id="edBulk" rows="5" placeholder="https://pub-xxxx.r2.dev" style="background:rgba(255,255,255,.04);border:1px solid var(--line,#2a2a2f);color:var(--text,#eee);border-radius:8px;padding:9px 10px;font:inherit;width:100%;box-sizing:border-box"></textarea><div class="rr-acts" style="margin:8px 0 0"><button class="rr-btn sm" id="edBulkGo">Fill in and publish</button></div><p class="calendar-note" id="edBulkMsg" style="margin:8px 0 0"></p></div>' +
    '<div class="rr-card" style="margin-top:22px"><h3 style="margin:0 0 4px">Manage lessons <small style="color:var(--mute);font-weight:400">(only you see this)</small></h3>' +
    '<p class="calendar-note" style="margin:0 0 10px">Paste a YouTube link (set the video to <b>Unlisted</b> on YouTube). Choose who can watch. Lessons show in Order, smallest first. A YouTube link can be shared by someone who has it; for fully locked video later, switch Video host to Cloudflare Stream and paste the Stream video id.</p>' +
    '<div class="ed-f"><input id="edT" placeholder="Lesson title"><input id="edC" placeholder="Category, e.g. Basics, Trading, Macro" value="General"><input id="edV" placeholder="Video link (YouTube / Zoom) or Stream video id"><select id="edP"><option value="youtube">Video host: YouTube (unlisted)</option><option value="stream">Video host: Cloudflare Stream</option><option value="zoom">Video host: Zoom recording link</option><option value="file">Video host: Direct video file (R2 / .mp4 link)</option><option value="text">Written lesson (type or paste the text in the big box)</option></select>' +
    '<select id="edM"><option value="free">Who can watch: Free (all members)</option><option value="premium">Premium and Pro</option><option value="pro">Pro only</option></select><input id="edS" type="number" placeholder="Order (1 = first)" value="100"><input id="edD" placeholder="Length, e.g. 12 min"><select id="edK"><option value="">Course: none</option><option value="lens">Course: TTM LENS Charting</option><option value="terminal">Course: Using the TTM Terminal</option></select><label style="display:flex;gap:8px;align-items:center"><input id="edU" type="checkbox" checked style="width:auto"> Published</label></div>' +
    '<textarea id="edX" placeholder="Short description (optional)" rows="2" style="margin-top:8px;background:rgba(255,255,255,.04);border:1px solid var(--line,#2a2a2f);color:var(--text,#eee);border-radius:8px;padding:9px 10px;font:inherit;width:100%;box-sizing:border-box"></textarea>' +
    '<div class="rr-acts" style="margin:10px 0 0"><button class="rr-btn sm" id="edAdd">Add lesson</button><button class="rr-btn ghost sm" id="edCancel" style="display:none">Cancel edit</button></div><p class="calendar-note" id="edMsg" style="margin:8px 0 0"></p><div id="edList"></div></div>'; }
  function adminList(){ var l = document.getElementById('edList'); if(!l) return; l.innerHTML = L.length ? '<div class="rr-wrap" style="margin-top:10px"><table class="rr-tbl"><thead><tr><th>#</th><th>Lesson</th><th>Plan</th><th>Shown</th><th></th></tr></thead><tbody>' + L.map(function(x){
    return '<tr><td>' + x.sort + '</td><td>' + esc(x.title) + '<br><small style="color:var(--mute)">' + esc(x.category) + (x.duration ? ' · ' + esc(x.duration) : '') + '</small></td><td>' + TN[x.min_tier] + '</td><td>' + (x.published ? 'Yes' : 'Hidden') + '</td><td><button class="rr-btn ghost sm" data-edit="' + x.id + '">Edit</button> <button class="rr-btn ghost sm" data-del="' + x.id + '">Delete</button></td></tr>'; }).join('') + '</tbody></table></div>' : ''; }
  function edSwap(){ var p = document.getElementById('edP'), v = document.getElementById('edV'); if(!p || !v) return; var tx = p.value === 'text', isTa = v.tagName === 'TEXTAREA'; if(tx === isTa) return; var n = document.createElement(tx ? 'textarea' : 'input'); n.id = 'edV'; if(tx){ n.rows = 12; n.placeholder = 'Lesson text. Use ## for a heading, - for bullets, **bold**, > for a tip box, a line video: <YouTube link> for a video, and image: <https link> for a picture.'; n.style.cssText = 'width:100%;grid-column:1/-1;min-height:200px'; } else n.placeholder = 'Video link (YouTube / Zoom) or Stream video id'; n.value = v.value; v.replaceWith(n); }
  document.addEventListener('change', function(ev){ if(ev.target && ev.target.id === 'edP') edSwap(); });
  function reset(){ editId = null; ['edT', 'edV', 'edD', 'edX'].forEach(function(i){ var n = document.getElementById(i); if(n) n.value = ''; }); var c = document.getElementById('edC'); if(c) c.value = 'General'; var s = document.getElementById('edS'); if(s) s.value = '100'; var u = document.getElementById('edU'); if(u) u.checked = true; var kk = document.getElementById('edK'); if(kk) kk.value = '';
    var a = document.getElementById('edAdd'); if(a) a.textContent = 'Add lesson'; var k = document.getElementById('edCancel'); if(k) k.style.display = 'none'; }
  async function edit(id){ var x = L.filter(function(z){ return String(z.id) === String(id); })[0]; if(!x) return; editId = x.id;
    var r = await api('/rest/v1/rpc/ttm_lesson_video', {method: 'POST', body: JSON.stringify({p_id: +x.id})}), v = r.ok ? r.json : null; if(v && v.ttm_lesson_video) v = v.ttm_lesson_video;
    var g = function(i){ return document.getElementById(i); }; g('edT').value = x.title; g('edC').value = x.category; g('edP').value = x.provider; edSwap(); g('edV').value = v && v.vid ? v.vid : ''; g('edM').value = x.min_tier; g('edS').value = x.sort; g('edD').value = x.duration || ''; g('edX').value = x.descr || ''; g('edU').checked = !!x.published; g('edK').value = x.course || '';
    g('edAdd').textContent = 'Save changes'; g('edCancel').style.display = ''; g('edT').scrollIntoView({block: 'center', behavior: 'smooth'}); g('edMsg').textContent = 'Editing this lesson.'; }
  async function add(){ var g = function(i){ return document.getElementById(i); }, m = g('edMsg'), prov = g('edP').value, vid = parseVid(g('edV').value, prov), title = g('edT').value.trim();
    if(!title){ m.textContent = 'Add a title.'; return; } if(!vid){ m.textContent = prov === 'text' ? 'Type or paste the lesson text.' : prov === 'zoom' ? 'Paste the Zoom share link (https://…zoom.us/rec/share/…).' : prov === 'stream' ? 'Paste the Cloudflare Stream video id.' : 'Paste a YouTube link (youtube.com/watch?v=… or youtu.be/…).'; return; }
    var body = {title: title, descr: g('edX').value.trim() || null, category: g('edC').value.trim() || 'General', provider: prov, vid: vid, min_tier: g('edM').value, sort: parseInt(g('edS').value, 10) || 100, duration: g('edD').value.trim() || null, published: g('edU').checked};
    if(g('edK').value || editId) body.course = g('edK').value || null;
    m.textContent = 'Saving…'; var r = editId ? await api('/rest/v1/ttm_lessons?id=eq.' + editId, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(body)}) : await api('/rest/v1/ttm_lessons', {method: 'POST', headers: {Prefer: 'return=minimal'}, body: JSON.stringify(body)});
    if(r.ok){ reset(); await load(); var m2 = document.getElementById('edMsg'); if(m2) m2.textContent = 'Saved.'; } else m.textContent = 'Could not save. Run supabase/education.sql first, and make sure you are signed in as admin.'; }

  async function bulkFill(){
    var ta = document.getElementById('edBulk'), m = document.getElementById('edBulkMsg'), done = 0, miss = [], seenN = {};
    var base = (ta.value || '').trim().match(/^https:\/\/[^\s]+$/i);
    if(base){ var b0 = base[0].replace(/\/+$/, ''); m.textContent = 'Reading lessons…'; var ls = await api('/rest/v1/ttm_lessons?select=id,src&src=not.is.null'); if(!ls.ok || !Array.isArray(ls.json) || !ls.json.length){ m.textContent = 'No LENS lessons found. Run supabase/lens_lessons.sql first.'; return; }
      var ok2 = 0; for(var j = 0; j < ls.json.length; j++){ var rr = await api('/rest/v1/ttm_lessons?id=eq.' + ls.json[j].id, {method: 'PATCH', headers: {Prefer: 'return=minimal'}, body: JSON.stringify({provider: 'file', vid: b0 + '/' + ls.json[j].src + '.mp4', published: true})}); if(rr.ok) ok2++; m.textContent = 'Saving ' + ok2 + ' of ' + ls.json.length + '…'; }
      ta.value = ''; await load(); var m3 = document.getElementById('edBulkMsg'); if(m3) m3.textContent = ok2 + ' of ' + ls.json.length + ' lessons now point at your bucket and are published. Open one to check it plays.'; return; }
    var pairs = []; (ta.value || '').split(/\r?\n/).forEach(function(ln){ var f = ln.match(/([A-Za-z0-9_\-.]+?)(?:\.(?:mp4|mov|m4v|webm))?(?=[\s,|;\t]|$)/g) || [], id = ln.match(/\b[a-f0-9]{32}\b/i), nm = ln.match(/LENS[A-Za-z0-9_\-]*/i); var yt = ln.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|video\/)([A-Za-z0-9_-]{11})/), ur = ln.match(/https:\/\/[^\s]+/i); if(nm && yt) pairs.push([nm[0], yt[1], 'youtube']); else if(nm && ur) pairs.push([nm[0], ur[0], 'file']); else if(id && nm) pairs.push([nm[0], id[0].toLowerCase()]); });
    if(!pairs.length){ m.textContent = 'Nothing to read. Each line needs a file name starting LENS_ and a 32-character video ID.'; return; }
    m.textContent = 'Saving ' + pairs.length + '…';
    for(var i = 0; i < pairs.length; i++){ var pr = pairs[i]; if(seenN[pr[0]]) continue; seenN[pr[0]] = 1;
      var r = await api('/rest/v1/ttm_lessons?select=id&src=eq.' + encodeURIComponent(pr[0]), {method: 'PATCH', headers: {Prefer: 'return=representation'}, body: JSON.stringify({provider: pr[2] || 'stream', vid: pr[1], published: true})});
      if(r.ok && Array.isArray(r.json) && r.json.length) done++; else miss.push(pr[0]); }
    m.textContent = done + ' lesson' + (done === 1 ? '' : 's') + ' filled in and published.' + (miss.length ? ' Not matched (' + miss.length + '): ' + miss.slice(0, 8).join(', ') + (miss.length > 8 ? '…' : '') + '. Run supabase/lens_lessons.sql if none matched.' : '');
    ta.value = ''; await load(); var m2 = document.getElementById('edBulkMsg'); if(m2) m2.textContent = done + ' filled in and published.' + (miss.length ? ' Not matched: ' + miss.join(', ') : ''); }
  async function certStats(){ var o = document.getElementById('edCertOut'); if(!o) return; var r = await api('/rest/v1/rpc/ttm_cert_stats', {method: 'POST', body: '{}'});
    if(!r.ok){ o.innerHTML = '<p class="calendar-note">Run supabase/certificates.sql first.</p>'; return; }
    o.innerHTML = '<div class="rr-wrap"><table class="rr-tbl"><thead><tr><th>Course</th><th>Quiz tries</th><th>Members passed</th><th>Certificates</th></tr></thead><tbody>' + (r.json || []).map(function(x){ return '<tr><td>' + esc(crsTitle(x.course)) + '</td><td>' + x.tries + '</td><td>' + x.passes + '</td><td>' + x.certs + '</td></tr>'; }).join('') + '</tbody></table></div>'; }
  function wire(){ var wb = document.getElementById('edWhoBtn'); if(wb) wb.onclick = whoLoad;
    if(box.dataset.w) return; box.dataset.w = '1';
    box.addEventListener('click', function(ev){ var t = ev.target;
      var sb = t.closest('[data-sec]'); if(sb){ sec = sb.dataset.sec; cat = 'All'; crs = ''; if(view === 'cert') view = 'lib'; render(); return; }
      var vw = t.closest('[data-view]'); if(vw){ view = vw.dataset.view; if(view !== 'path' || !vw.dataset.keep) crs = ''; render(); return; }
      var cr = t.closest('[data-crs]'); if(cr){ crs = cr.dataset.crs; view = 'path'; render(); return; }
      var qz = t.closest('[data-quiz]'); if(qz){ startQuiz(qz.dataset.quiz); return; }
      var ce = t.closest('[data-cert]'); if(ce){ showCert(ce.dataset.cert); return; }
      var cl = t.closest('[data-claim]'); if(cl){ claimView(cl.dataset.claim, ''); return; }
      if(t.closest('#edCertStat')){ certStats(); return; }
      var go = t.closest('[data-go]'); if(go){ open(go.dataset.go); return; }
      var c = t.closest('[data-cat]'); if(c){ cat = c.dataset.cat; render(); return; }
      if(t.closest('#edSign')){ if(window.ttmSignIn) window.ttmSignIn(); return; }
      if(t.closest('#edBulkGo')){ bulkFill(); return; }
      if(t.closest('#edAdd')){ add(); return; } if(t.closest('#edCancel')){ reset(); var m = document.getElementById('edMsg'); if(m) m.textContent = ''; return; }
      var ed = t.closest('[data-edit]'); if(ed){ edit(ed.dataset.edit); return; }
      var dl = t.closest('[data-del]'); if(dl){ if(confirm('Delete this lesson?')) api('/rest/v1/ttm_lessons?id=eq.' + dl.dataset.del, {method: 'DELETE'}).then(load); return; }
      var k = t.closest('.ed-card'); if(k){ open(k.dataset.id); } });
    modal.addEventListener('click', function(ev){ var t = ev.target;
      if(t === modal || t.closest('[data-close]')){ closeModal(); return; }
      var b = t.closest('[data-buy]'); if(b){ closeModal(); if(window.ttmBuy) window.ttmBuy(b.dataset.buy); return; }
      var qz2 = t.closest('[data-quiz]'); if(qz2){ startQuiz(qz2.dataset.quiz); return; }
      if(t.closest('#edQzGo')){ submitQuiz(); return; }
      var dc = t.closest('[data-doclaim]'); if(dc){ doClaim(dc.dataset.doclaim); return; }
      var dp = t.closest('[data-dlpng]'); if(dp && modal._cv){ var idp = dp.dataset.dlpng; modal._cv.toBlob(function(b){ dl(b, certFile(idp) + '.png'); }, 'image/png'); return; }
      var df = t.closest('[data-dlpdf]'); if(df && modal._cv){ var cvv = modal._cv, idf = df.dataset.dlpdf; cvv.toBlob(function(b){ b.arrayBuffer().then(function(ab){ dl(pdfFromJpeg(new Uint8Array(ab), cvv.width, cvv.height), certFile(idf) + '.pdf'); }); }, 'image/jpeg', 0.93); return; }
      var cp = t.closest('[data-copyv]'); if(cp){ var u = VERIFY + cp.dataset.copyv; try{ navigator.clipboard.writeText(u); cp.textContent = 'Copied ✓'; }catch(_){ cp.textContent = u; } return; }
      var nt = t.closest('[data-next]'); if(nt){ var nn = nextAfter(nt.dataset.next); if(nn) open(nn.id); return; }
      var s = t.closest('[data-seen]'); if(s){ var id = s.dataset.seen; if(seen[id]) delete seen[id]; else seen[id] = 1; save(); api('/rest/v1/rpc/ttm_lesson_mark', {method: 'POST', body: JSON.stringify({p_id: +id, p_on: !!seen[id]})}); s.textContent = seen[id] ? '✓ Watched (tap to undo)' : 'Mark as watched'; render(); } });
    document.addEventListener('keydown', function(ev){ if(ev.key === 'Escape') closeModal(); });
  }
  // load when the Education page is opened, and again once sign-in finishes
  function boot(){ if(location.hash === '#education' || !loaded) load(); }
  window.addEventListener('hashchange', function(){ if(location.hash === '#education') load(); });
  document.addEventListener('ttm:auth', load);
  setTimeout(function(){ if(loaded && !admin && window.ttmIsAdmin && window.ttmIsAdmin()) render(); }, 4000);
    setTimeout(boot, 1500); setInterval(function(){ if(!loaded && location.hash === '#education') load(); }, 4000);
})();
