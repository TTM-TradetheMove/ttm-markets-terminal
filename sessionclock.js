/* TTM session pill: which trading session is live (Asia / London / New York) and when the next one opens.
   Same session definitions as the Trading Hours section on the terminal (core hours of the exchanges in each region, DST followed
   through each city's own timezone, exchange holidays from exchange_holidays.json). Small pill at the bottom left; tap it to open or close the detail. */
(function(){
  if(window.__ttmSess) return; window.__ttmSess = 1;
  var P = location.pathname, BASE = (P.indexOf('/charts/') >= 0 || P.indexOf('/engine/') >= 0 || /\/(crypto|tradfi|holds|levcalls|sessions|pills|invite|privacy|bubbles|recorder|tools)\//.test(P)) ? '../' : '';
  if(P.indexOf('/engine/') >= 0 || P.indexOf('/cert/') >= 0 || /[?&]pane=/.test(location.search)) return;   // the engine, certificates and the small charts inside a LENS split screen keep their own layout
  var LENSPG = P.indexOf('/charts/') >= 0;
  var TH = {asia: {derive: 1, name: 'Asia', ico: '🌏'}, ldn: {derive: 1, name: 'London', ico: '🇬🇧'}, ny: {zone: 'America/New_York', name: 'New York', ico: '🗽', open: 570, close: 960}};
  var EX = {
    asia: [{z: 'Australia/Sydney', segs: [[600, 960]]}, {z: 'Asia/Tokyo', segs: [[540, 690], [750, 930]]}, {z: 'Asia/Hong_Kong', segs: [[570, 720], [780, 960]]}, {z: 'Asia/Singapore', segs: [[540, 1020]]}],
    ldn: [{z: 'Europe/London', segs: [[480, 990]]}, {z: 'Europe/Berlin', segs: [[540, 1050]]}]};
  var ZONE_EX = {'Australia/Sydney': 'asx', 'Asia/Tokyo': 'tse', 'Asia/Hong_Kong': 'hkex', 'Asia/Singapore': 'sgx', 'Europe/London': 'lse', 'Europe/Berlin': 'xet', 'America/New_York': 'nyse'};
  var HOL = null;
  function zonedToUTC(y, m, d, hh, mm, zone){
    var fmt = new Intl.DateTimeFormat('en-US', {timeZone: zone, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'}), wall = Date.UTC(y, m - 1, d, hh, mm, 0);
    var off = function(t){ var p = {}; fmt.formatToParts(new Date(t)).forEach(function(x){ p[x.type] = x.value; }); return Date.UTC(+p.year, +p.month - 1, +p.day, p.hour === '24' ? 0 : +p.hour, +p.minute, +p.second) - t; };
    var t = wall - off(wall); t = wall - off(t); return new Date(t); }
  function wins(now, zone, segs){
    var p = {}; new Intl.DateTimeFormat('en-US', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(now).forEach(function(x){ p[x.type] = x.value; });
    var y = +p.year, m = +p.month, d = +p.day, out = [];
    [-1, 0, 1, 2, 3, 4].forEach(function(o){
      var dt = new Date(Date.UTC(y, m - 1, d + o)), yy = dt.getUTCFullYear(), mo = dt.getUTCMonth() + 1, dd = dt.getUTCDate(), iso = yy + '-' + String(mo).padStart(2, '0') + '-' + String(dd).padStart(2, '0');
      if(dt.getUTCDay() === 0 || dt.getUTCDay() === 6) return;   /* Saturday / Sunday in that exchange's own city: shut */
      var hx = HOL && HOL[ZONE_EX[zone]]; if(hx && hx.holidays && hx.holidays[iso]) return;
      var E = hx && hx.early ? hx.early[iso] : null;
      segs.forEach(function(s){ var a = s[0], c = s[1]; if(E != null){ if(a >= E) return; c = Math.min(c, E); }
        out.push({o: zonedToUTC(yy, mo, dd, Math.floor(a / 60), a % 60, zone), c: zonedToUTC(yy, mo, dd, Math.floor(c / 60), c % 60, zone)}); }); });
    return out; }
  function core(now, k){
    if(!TH[k].derive) return wins(now, TH[k].zone, [[TH[k].open, TH[k].close]]);
    var spans = EX[k].map(function(e){ var mn = Math.min.apply(null, e.segs.map(function(g){ return g[0]; })), mx = Math.max.apply(null, e.segs.map(function(g){ return g[1]; })); return wins(now, e.z, [[mn, mx]]); }), cur = spans[0];
    for(var i = 1; i < spans.length; i++){ var nx = []; cur.forEach(function(a){ spans[i].forEach(function(b){ var s = new Date(Math.max(a.o, b.o)), e = new Date(Math.min(a.c, b.c)); if(s < e) nx.push({o: s, c: e}); }); }); cur = nx; }
    return cur; }
  var ZN = {'Australia/Sydney': 'Sydney', 'Asia/Tokyo': 'Tokyo', 'Asia/Hong_Kong': 'Hong Kong', 'Asia/Singapore': 'Singapore'};
  function miniAsia(now){   /* part of Asia trading: two or more Asian exchanges open (lunch breaks respected) while the full Asia overlap is not on */
    var on = EX.asia.filter(function(e){ return wins(now, e.z, e.segs).some(function(x){ return x.o <= now && now < x.c; }); });
    return on.length >= 2 ? on.map(function(e){ return ZN[e.z]; }) : null; }
  function fmt(sec){ sec = Math.max(0, Math.floor(sec)); var h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60); return h > 0 ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm'; }
  function state(now){
    var st = {live: [], next: null};
    st.mini = miniAsia(now);
    ['asia', 'ldn', 'ny'].forEach(function(k){
      var w = core(now, k).sort(function(a, b){ return a.o - b.o; }), cur = w.filter(function(x){ return x.o <= now && now < x.c; })[0], nx = w.filter(function(x){ return x.o > now; })[0];
      if(cur) st.live.push({k: k, left: (cur.c - now) / 1000, since: (now - cur.o) / 1000});
      if(nx && (!st.next || nx.o < st.next.at)) st.next = {k: k, at: nx.o, in: (nx.o - now) / 1000};
      st[k] = {cur: cur, nx: nx}; });
    return st; }
  var css = document.createElement('style');
  css.textContent = '#ttmSess{position:relative;z-index:60;font:600 12px/1.3 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#f3efe4;cursor:pointer;user-select:none}' +
    '#ttmSess .sp{display:flex;align-items:center;gap:7px;background:rgba(10,10,12,.92);border:1px solid rgba(232,176,56,.55);border-radius:99px;padding:6px 12px;box-shadow:0 4px 18px rgba(0,0,0,.5);backdrop-filter:blur(6px)}' +
    '#ttmSess .dot{width:8px;height:8px;border-radius:50%;background:#3fb97a;box-shadow:0 0 0 3px rgba(63,185,122,.25);flex:none}#ttmSess .dot.off{background:#8a8a90;box-shadow:none}' +
    '#ttmSess b{color:#f0c14b}#ttmSess .mt{color:#9a968c;font-weight:500}' +
    '#ttmSess .pn{display:none;position:absolute;left:50%;transform:translateX(-50%);top:calc(100% + 8px);width:250px;max-width:92vw;text-align:left;background:#0a0a0c;border:1px solid rgba(232,176,56,.55);border-radius:14px;padding:10px 12px;box-shadow:0 8px 28px rgba(0,0,0,.6)}' +
    '#ttmSess.open .pn{display:block}#ttmSess .rw{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-bottom:1px solid #26262c;font-weight:500}#ttmSess .rw:last-of-type{border:0}' +
    '#ttmSess .on{color:#3fb97a;font-weight:700}#ttmSess .lk{display:block;margin-top:6px;color:#f0c14b;text-decoration:none;font-weight:700;font-size:11.5px}' +
    '#ttmSess a.lk{background:none!important;color:#f0c14b!important;padding:0!important;border-radius:0!important;font-weight:700}#ttmSess .pn{z-index:400}'+
    '#ttc #ttmSess{flex:none;margin:0 2px}#ttc #ttmSess .sp{display:flex;flex:none;padding:6px 15px;font-size:14.5px;line-height:1.3;gap:8px;box-shadow:none;background:rgba(232,176,56,.08);border-width:1.5px}#ttc #ttmSess .dot{width:10px;height:10px}#ttc #ttmSess .mt{color:#c9c4b8}#ttc #ttmSess .pn{width:300px;font-size:14px}#ttc #ttmSess .rw{padding:7px 0}#ttc.grid .tb>#ttmSess{display:block!important}#ttc #ttmSess .pn{top:calc(100% + 6px)}' +
    '#ttmSessBar{display:flex;justify-content:center;padding:6px 10px;background:#0a0a0c;border-bottom:1px solid rgba(232,176,56,.35);position:relative;z-index:60}#ttmLive #ttmSess .sp{background:rgba(0,0,0,.45)}@media(max-width:700px){#ttmSess .sp{padding:5px 10px;font-size:11.5px}}';
  document.head.appendChild(css);
  var el = document.createElement('div'); el.id = 'ttmSess'; el.innerHTML = '<div class="pn"></div><div class="sp"><span class="dot off"></span><span class="tx">Sessions…</span></div>';   var bar = null;
  function place(){
    /* inside TTM LENS (desktop): a compact pill in the chart's own toolbar, next to the time frames. Phones keep LENS as it is. */
    var T = document.querySelector('#ttc:not(.pane) > .tb');
    if(T && window.innerWidth > 760){ if(el.parentNode !== T){ var spc = T.querySelector(':scope > .sp'); T.insertBefore(el, spc || null); } if(bar){ bar.remove(); bar = null; } return; }
    if(LENSPG){ if(el.parentNode) el.parentNode.removeChild(el); return; }
    var b = document.getElementById('ttmLive');
    if(b){ if(el.parentNode !== b) b.appendChild(el); if(bar){ bar.remove(); bar = null; } }
    else { if(!bar){ bar = document.createElement('div'); bar.id = 'ttmSessBar'; document.body.insertBefore(bar, document.body.firstChild); } if(el.parentNode !== bar) bar.appendChild(el); } }
  window.ttmSessPlace = place;
  var tx = el.querySelector('.tx'), dot = el.querySelector('.dot'), pn = el.querySelector('.pn');
  el.addEventListener('click', function(ev){ if(ev.target.closest('a')) return; el.classList.toggle('open'); var pr = el.parentNode; if(pr) pr.style.zIndex = el.classList.contains('open') ? '400' : ''; });
  var HOLNOTE = '';
  function tick(){
    place(); var now = new Date(), s = state(now);
    if(s.live.length){ dot.className = 'dot'; tx.innerHTML = s.live.map(function(l){ return TH[l.k].ico + ' <b>' + TH[l.k].name + '</b>'; }).join(' + ') + ' <span class="mt">live' + (s.next ? ' · ' + TH[s.next.k].name + ' opens in ' + fmt(s.next.in) : '') + '</span>'; }
    else if(s.mini){ dot.className = 'dot'; tx.innerHTML = TH.asia.ico + ' <b>Mini Asia session</b> <span class="mt">· ' + s.mini.join(' + ') + ' open' + (s.next ? ' · ' + TH[s.next.k].name + ' opens in ' + fmt(s.next.in) : '') + '</span>'; }
    else if(s.next && (s.next.in > 10 * 3600 || now.getUTCDay() === 0 || now.getUTCDay() === 6)){ dot.className = 'dot off'; tx.innerHTML = '🌙 <b>Weekend</b> <span class="mt">· crypto only, mostly algo bots · ' + TH[s.next.k].name + ' opens in ' + fmt(s.next.in) + '</span>'; }
    else { dot.className = 'dot off'; tx.innerHTML = '<b>No major session</b> <span class="mt">' + (s.next ? '· ' + TH[s.next.k].name + ' opens in ' + fmt(s.next.in) : '') + '</span>'; }
    pn.innerHTML = ['asia', 'ldn', 'ny'].map(function(k){ var x = s[k], on = x.cur;
      return '<div class="rw"><span>' + TH[k].ico + ' ' + TH[k].name + '</span>' + (on ? '<span class="on">Live · closes in ' + fmt((on.c - now) / 1000) + '</span>' : (k === 'asia' && s.mini) ? '<span class="on">Mini · ' + s.mini.length + ' exchanges open</span>' : '<span class="mt">' + (x.nx ? 'Opens in ' + fmt((x.nx.o - now) / 1000) : '—') + '</span>') + '</div>'; }).join('') +
      '<a class="lk" href="' + BASE + 'crypto/index.html#tradinghours">Full trading hours →</a><div class="mt" style="font-size:10.5px;margin-top:4px;font-weight:500">Core hours of each region\'s exchanges, weekdays only. Crypto trades 24/7. On weekends only crypto is open, mostly algo bots.</div>'; }
  fetch(BASE + 'exchange_holidays.json?' + Date.now().toString(36).slice(0, 6)).then(function(r){ return r.ok ? r.json() : null; }).then(function(j){ if(j && j.exchanges){ HOL = j.exchanges; tick(); } }).catch(function(){});
  tick(); setInterval(tick, 30000); setInterval(place, 1000);
})();
