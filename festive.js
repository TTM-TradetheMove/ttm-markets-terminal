/* TTM festive season: snow and a string of lights from 18 Dec, fireworks on New Year's Eve, and a one-time
   "Happy New Year" welcome for signed-in members in January 2027. Loaded by accounts.js on every page.
   Preview any time with ?festive=snow  ?festive=nye  ?festive=ny27  (or ?festive=off to switch it off). */
(function(){
if(window.__ttmFestive) return; window.__ttmFestive = {r: () => rockets.length, s: () => sparks.length, f: 0};
const Y = new Date().getFullYear();
const T = (m, d, h) => new Date(Y, m, d, h || 0, 0, 0).getTime();
const NOW = () => Date.now();
const qs = new URLSearchParams(location.search), FORCE = qs.get('festive');
const AK = 'ttm_auth_v1', OFFK = 'ttm_festive_off';
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const onLens = /\/charts\//.test(location.pathname);               // keep the chart area clean: lights only, no snow
const lsGet = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } }, lsSet = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
// Seasons (local time of whoever is looking): snow 18 Dec to 6 Jan, fireworks 31 Dec 6pm to 1 Jan 6am, welcome 1 to 31 Jan 2027
const mode = () => { if(FORCE === 'off') return 'off'; if(FORCE === 'snow' || FORCE === 'nye') return FORCE; const n = NOW(), y = new Date().getFullYear();
  const nyeS = new Date(y, 11, 31, 18).getTime(), nyeE = new Date(y + 1, 0, 1, 6).getTime(), nyeS0 = new Date(y - 1, 11, 31, 18).getTime(), nyeE0 = new Date(y, 0, 1, 6).getTime();
  if((n >= nyeS && n < nyeE) || (n >= nyeS0 && n < nyeE0)) return 'nye';
  if(n >= new Date(y, 11, 18).getTime() || n < new Date(y, 0, 7).getTime()) return 'snow'; return 'off'; };
const welcomeOn = () => FORCE === 'ny27' || (NOW() >= new Date(2027, 0, 1).getTime() && NOW() < new Date(2027, 1, 1).getTime());

let cv, cx, W = 0, H = 0, dpr = 1, raf = 0, flakes = [], rockets = [], sparks = [], lastRocket = 0, lights = [], curMode = 'off', t0 = performance.now();
const COLS = ['#ff4d4d', '#e8b038', '#37c978', '#4aa3ff', '#ffffff'];
function size(){ dpr = Math.min(window.devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px'; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const n = Math.max(40, Math.min(110, Math.round(W / 16))); while(flakes.length < n) flakes.push(flake(true)); flakes.length = n;
  lights = []; const step = W < 600 ? 34 : 46; for(let x = step / 2; x < W; x += step) lights.push({x, c: COLS[lights.length % COLS.length], p: Math.random() * 6.28}); }
function flake(init){ return {x: Math.random() * W, y: init ? Math.random() * H : -8, r: 0.8 + Math.random() * 2.2, v: 0.35 + Math.random() * 0.9, d: Math.random() * 6.28, s: 0.4 + Math.random() * 0.8}; }
const swag = () => W < 600 ? 136 : 184, wire = x => 4 + 12 * Math.sin(Math.PI * ((x % swag()) / swag()));
function drawLights(tm){ cx.save(); cx.lineWidth = 1.2; cx.strokeStyle = 'rgba(180,190,210,.55)'; cx.beginPath(); for(let x = 0; x <= W; x += 4){ x ? cx.lineTo(x, wire(x)) : cx.moveTo(x, wire(x)); } cx.stroke();
  lights.forEach(l => { const y = wire(l.x), on = 0.55 + 0.45 * Math.sin(tm / 420 + l.p); cx.globalAlpha = 1; cx.fillStyle = '#2a2d36'; cx.fillRect(l.x - 1.5, y, 3, 4);
    const g = cx.createRadialGradient(l.x, y + 9, 0, l.x, y + 9, 11); g.addColorStop(0, l.c); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.globalAlpha = 0.28 * on; cx.fillStyle = g; cx.beginPath(); cx.arc(l.x, y + 9, 11, 0, 6.28); cx.fill();
    cx.globalAlpha = 0.55 + 0.45 * on; cx.fillStyle = l.c; cx.beginPath(); cx.ellipse(l.x, y + 9, 3, 4.6, 0, 0, 6.28); cx.fill(); }); cx.restore(); }
function drawSnow(){ cx.save(); cx.fillStyle = '#fff'; flakes.forEach(f => { f.y += f.v; f.d += 0.012; f.x += Math.sin(f.d) * f.s; if(f.y > H + 6){ Object.assign(f, flake(false)); } if(f.x < -6) f.x = W + 6; if(f.x > W + 6) f.x = -6; cx.globalAlpha = 0.35 + f.r / 4; cx.beginPath(); cx.arc(f.x, f.y, f.r, 0, 6.28); cx.fill(); }); cx.restore(); }
function launch(x){ rockets.push({x: x == null ? W * (0.12 + Math.random() * 0.76) : x, y: H + 6, ty: H * (0.14 + Math.random() * 0.36), vy: -(5.5 + Math.random() * 2.2), c: COLS[(Math.random() * 4) | 0]}); }
function burst(x, y, c){ const n = 46 + ((Math.random() * 30) | 0), two = Math.random() < 0.35, c2 = COLS[(Math.random() * 5) | 0]; for(let i = 0; i < n; i++){ const a = i / n * 6.28 + Math.random() * 0.2, v = (two && i % 2 ? 2 : 3.4) * (0.7 + Math.random() * 0.6); sparks.push({x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, dec: 0.007 + Math.random() * 0.006, c: two && i % 2 ? c2 : c}); } }
function drawFire(tm, steady){ if(tm - lastRocket > (steady ? 520 : 900) && rockets.length < 5){ lastRocket = tm; launch(); if(steady && Math.random() < 0.5) launch(); }
  cx.save(); cx.globalCompositeOperation = 'lighter';
  rockets = rockets.filter(r => { r.y += r.vy; r.vy *= 0.992; cx.globalAlpha = 0.9; cx.fillStyle = '#ffe9a8'; cx.fillRect(r.x - 1, r.y, 2, 7); if(r.y <= r.ty || r.vy > -1.6){ burst(r.x, r.y, r.c); return false; } return true; });
  sparks = sparks.filter(s => { s.x += s.vx; s.y += s.vy; s.vy += 0.035; s.vx *= 0.985; s.life -= s.dec; if(s.life <= 0) return false; cx.globalAlpha = Math.min(1, s.life * 1.6); cx.fillStyle = s.c; cx.beginPath(); cx.arc(s.x, s.y, 2.6 * (0.55 + s.life / 2), 0, 6.28); cx.fill(); cx.globalAlpha = Math.min(1, s.life) * 0.25; cx.beginPath(); cx.arc(s.x, s.y, 6, 0, 6.28); cx.fill(); return true; });
  cx.restore(); }
function frame(now){ raf = requestAnimationFrame(frame); window.__ttmFestive.f++; if(document.hidden) return; const m = curMode, tm = now - t0; cx.clearRect(0, 0, W, H);
  if(m === 'snow'){ if(!onLens) drawSnow(); drawLights(tm); } else if(m === 'nye'){ drawFire(tm, true); drawLights(tm); } else if(m === 'ny27'){ drawFire(tm, true); } }
function setMode(m){ curMode = m; if(m === 'off'){ if(cv) cv.style.display = 'none'; cancelAnimationFrame(raf); raf = 0; return; }
  if(!cv){ cv = document.createElement('canvas'); cv.id = 'ttmFestive'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9000'; document.body.appendChild(cv); cx = cv.getContext('2d'); size(); addEventListener('resize', size); }
  cv.style.display = 'block'; cv.style.zIndex = m === 'ny27' ? '10040' : '9000'; if(!raf) raf = requestAnimationFrame(frame); }
function toggleBtn(){ if(document.getElementById('ttmFestBtn')) return; const b = document.createElement('button'); b.id = 'ttmFestBtn'; b.type = 'button'; const sync = () => { const off = lsGet(OFFK) === '1'; b.textContent = off ? '❄ Festive: off' : '❄'; b.title = off ? 'Turn the festive look back on' : 'Turn the festive look off'; };
  b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9001;background:rgba(20,20,26,.7);color:#e8b038;border:1px solid rgba(232,176,56,.35);border-radius:999px;padding:3px 9px;font:600 12px system-ui,sans-serif;cursor:pointer;opacity:.55'; b.onmouseenter = () => { b.style.opacity = 1; }; b.onmouseleave = () => { b.style.opacity = .55; };
  b.onclick = () => { lsSet(OFFK, lsGet(OFFK) === '1' ? '0' : '1'); sync(); apply(); }; sync(); document.body.appendChild(b); }


// ----- Lapland scene: hills, lit pines, snowman, cabin, and Santa's sleigh flying across (behind the page, in the gaps and margins) -----
function treeSvg(x, y, sc, seed){ const L = [[0, -92, 26], [0, -66, 34], [0, -38, 44], [0, -10, 54]], lt = ['#ff4d4d', '#e8b038', '#37c978', '#4aa3ff', '#ffffff'];
  let g = `<g transform="translate(${x} ${y}) scale(${sc})"><rect x="-5" y="-6" width="10" height="16" fill="#2a1d14"/>`;
  L.forEach((l, i) => { g += `<path d="M${-l[2]} ${l[1] + 28} L0 ${l[1] - 24} L${l[2]} ${l[1] + 28} Z" fill="#0f3326"/><path d="M${-l[2]} ${l[1] + 28} L0 ${l[1] - 24} L${l[2] * 0.35} ${l[1] - 6} L${-l[2] * 0.6} ${l[1] + 12} Z" fill="#14472f" opacity=".7"/><path d="M${-l[2] * 0.55} ${l[1] - 4} Q${-l[2] * 0.2} ${l[1] + 4} 0 ${l[1] - 24} Q${l[2] * 0.25} ${l[1] + 2} ${l[2] * 0.55} ${l[1] - 4} Q0 ${l[1] + 8} ${-l[2] * 0.55} ${l[1] - 4}Z" fill="#eaf1fb" opacity=".92"/>`; });
  for(let i = 0; i < 9; i++){ const ly = -96 + i * 11 + (seed % 3), lx = Math.sin(i * 2.3 + seed) * (10 + i * 4.2); g += `<circle class="tl tl${(i + seed) % 5}" cx="${lx.toFixed(1)}" cy="${ly}" r="2.6" fill="${lt[(i + seed) % 5]}"/>`; }
  return g + '</g>'; }
function sceneSvg(){ const trees = [[40, 560, 1.15, 1], [300, 588, .8, 2], [372, 548, 1.3, 3], [560, 590, .85, 4], [800, 570, 1.0, 5], [1040, 590, .85, 6], [1235, 548, 1.3, 7], [1300, 590, .8, 8], [1560, 556, 1.15, 9], [1500, 592, .75, 10]].map(t => treeSvg(t[0], t[1], t[2], t[3])).join('');
  return `<svg viewBox="0 0 1600 640" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;bottom:0;width:100%;height:100%">
  <defs><linearGradient id="fsAur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#37e6c4" stop-opacity="0"/><stop offset=".5" stop-color="#37e6c4" stop-opacity=".16"/><stop offset="1" stop-color="#7a5cff" stop-opacity="0"/></linearGradient>
  <radialGradient id="fsWin" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd37a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd37a" stop-opacity="0"/></radialGradient></defs>
  <g class="fsAur"><path d="M-40 150 C220 40 420 210 700 110 S1180 20 1660 140 L1660 300 C1300 220 1000 330 700 250 S200 300 -40 260Z" fill="url(#fsAur)"/></g>
  <path d="M-20 470 C200 380 380 470 620 430 S1000 360 1280 430 S1520 440 1640 400 L1640 660 L-20 660Z" fill="#101a33"/>
  <path d="M-20 520 C240 450 420 540 700 500 S1100 440 1380 510 S1560 520 1640 490 L1640 660 L-20 660Z" fill="#16264a"/>
  <path d="M-20 575 C260 520 480 590 780 560 S1160 520 1400 575 S1580 580 1640 560 L1640 660 L-20 660Z" fill="#20345f"/>
  <path d="M-20 575 C260 520 480 590 780 560 S1160 520 1400 575 S1580 580 1640 560" fill="none" stroke="#e9f1fb" stroke-width="3" opacity=".55"/>
  ${trees}
  <g transform="translate(168 588)"><ellipse cx="0" cy="40" rx="62" ry="8" fill="#0b1226" opacity=".5"/><circle cx="0" cy="0" r="38" fill="#f4f8ff"/><circle cx="0" cy="-52" r="28" fill="#f7faff"/><circle cx="0" cy="-86" r="21" fill="#fbfdff"/>
   <path d="M-34 -46 L-72 -72 M-71 -71 L-82 -82 M-71 -71 L-86 -66 M34 -46 L72 -72 M71 -71 L84 -80 M71 -71 L86 -64" stroke="#5b3a21" stroke-width="3.4" stroke-linecap="round" fill="none"/>
   <rect x="-17" y="-122" width="34" height="26" rx="2" fill="#15151a"/><rect x="-28" y="-98" width="56" height="6" rx="3" fill="#15151a"/><rect x="-17" y="-107" width="34" height="5" fill="#d93a3a"/>
   <circle cx="-7" cy="-90" r="2.6" fill="#15151a"/><circle cx="8" cy="-90" r="2.6" fill="#15151a"/><path d="M0 -84 L20 -80 L0 -77Z" fill="#f08a24"/>
   <path d="M-20 -70 Q0 -60 20 -70 L20 -62 Q0 -52 -20 -62Z" fill="#d93a3a"/><path d="M12 -64 L20 -36 L10 -36 L6 -58Z" fill="#37c978"/>
   <circle cx="0" cy="-30" r="3.2" fill="#15151a"/><circle cx="0" cy="-12" r="3.2" fill="#15151a"/><circle cx="0" cy="8" r="3.2" fill="#15151a"/></g>
  <g transform="translate(1418 556)"><ellipse cx="0" cy="26" rx="100" ry="9" fill="#0b1226" opacity=".5"/><rect x="-70" y="-30" width="140" height="56" fill="#6d4426"/><path d="M-70 -30 L70 -30" stroke="#4d2f19" stroke-width="3"/>
   <path d="M-86 -28 L0 -88 L86 -28 Z" fill="#7d3b2a"/><path d="M-90 -26 L0 -92 L90 -26 L80 -22 L0 -78 L-80 -22Z" fill="#eaf1fb"/><rect x="38" y="-92" width="16" height="30" fill="#5a3a22"/><rect x="35" y="-96" width="22" height="7" rx="2" fill="#eaf1fb"/>
   <circle cx="-30" cy="-6" r="34" fill="url(#fsWin)"/><rect x="-42" y="-18" width="24" height="24" fill="#ffcf6a"/><path d="M-30 -18 V6 M-42 -6 H-18" stroke="#6d4426" stroke-width="2.4"/><rect x="20" y="-12" width="26" height="38" rx="2" fill="#4a2c18"/><circle cx="40" cy="8" r="2" fill="#e8b038"/>
   <g class="fsSmoke"><circle cx="46" cy="-110" r="7" fill="#cfd8e8" opacity=".35"/><circle cx="52" cy="-128" r="9" fill="#cfd8e8" opacity=".25"/><circle cx="60" cy="-148" r="11" fill="#cfd8e8" opacity=".16"/></g></g>
  </svg>`; }
function sleighSvg(){ const rd = x => `<g transform="translate(${x} 0)"><path d="M0 0 C-6 -10 8 -16 22 -12 L34 -16 L44 -12 C50 -10 52 -4 46 0 L44 14 L40 14 L38 4 L18 4 L14 14 L10 14 L10 4 L4 14 L0 14Z" fill="#6b4328"/><path d="M40 -12 L44 -30 M44 -26 L36 -36 M44 -26 L54 -32 M36 -14 L38 -28" stroke="#4d2f19" stroke-width="2.4" stroke-linecap="round" fill="none"/><circle cx="48" cy="-8" r="1.8" fill="#15151a"/></g>`;
  return `<svg viewBox="-20 -60 440 130" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible"><g>
   <path d="M170 2 L240 4 M240 4 L300 4 M300 4 L358 4" stroke="#e8b038" stroke-width="1.2" fill="none"/>${rd(232)}${rd(290)}${rd(348)}
   <circle cx="402" cy="-8" r="4.2" fill="#ff3b3b"><animate attributeName="opacity" values="1;.45;1" dur="1.2s" repeatCount="indefinite"/></circle>
   <g transform="translate(184 0) scale(-1 1) translate(0 0)"><path d="M0 -4 L12 22 C60 30 110 28 150 18 L172 -14 C150 -10 140 -2 120 -2 L56 -2 C30 -2 20 -8 0 -4Z" fill="#b8202a"/><path d="M0 -4 L-6 -20 C-2 -22 4 -22 8 -16Z" fill="#b8202a"/><path d="M-6 36 C60 46 130 44 190 24" stroke="#e8b038" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="96" cy="-22" r="16" fill="#d92d36"/><path d="M82 -30 C84 -50 112 -54 112 -34 L132 -46 C124 -26 112 -18 82 -30Z" fill="#d92d36"/><circle cx="130" cy="-45" r="5" fill="#f4f8ff"/><circle cx="96" cy="-20" r="10" fill="#f6d5b5"/><path d="M86 -16 C90 2 104 2 108 -16 C100 -10 94 -10 86 -16Z" fill="#f4f8ff"/><rect x="66" y="-6" width="64" height="18" rx="8" fill="#a8171f"/>
    <rect x="132" y="-6" width="34" height="26" rx="6" fill="#e8b038"/></g></g></svg>`; }
function sceneOn(on){ let el = document.getElementById('ttmScene');
  if(!on){ if(el) el.style.display = 'none'; return; }
  if(!el){ const st = document.createElement('style'); st.textContent = '#ttmScene{position:fixed;left:0;right:0;bottom:0;height:min(46vh,430px);z-index:-1;pointer-events:none;overflow:hidden;opacity:.62}#ttmScene .fsSl{position:absolute;top:6%;left:0;width:min(34vw,380px);min-width:220px;animation:fsFly 44s linear infinite;animation-delay:6s;opacity:0;pointer-events:none}@keyframes fsFly{0%{transform:translate(-110%,40px) rotate(4deg);opacity:0}4%{opacity:.95}50%{transform:translate(160vw,-10px) rotate(-3deg);opacity:.95}58%,100%{transform:translate(300vw,0) rotate(0);opacity:0}}#ttmScene .tl{animation:fsTw 1.8s ease-in-out infinite}#ttmScene .tl1{animation-delay:.3s}#ttmScene .tl2{animation-delay:.7s}#ttmScene .tl3{animation-delay:1.1s}#ttmScene .tl4{animation-delay:1.5s}@keyframes fsTw{0%,100%{opacity:1}50%{opacity:.25}}#ttmScene .fsSmoke{animation:fsSm 6s ease-in-out infinite}@keyframes fsSm{0%,100%{transform:translate(0,0);opacity:1}50%{transform:translate(8px,-10px);opacity:.6}}@media(max-width:700px){#ttmScene{height:34vh}}@media(prefers-reduced-motion:reduce){#ttmScene *{animation:none!important}}';
    document.head.appendChild(st); el = document.createElement('div'); el.id = 'ttmScene'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = sceneSvg() + '<div class="fsSl">' + sleighSvg() + '</div>'; document.body.insertBefore(el, document.body.firstChild); }
  el.style.display = 'block'; }

// ----- one-time Happy New Year welcome for signed-in members -----
const auth = () => { try{ const a = JSON.parse(lsGet(AK) || 'null'); return a && a.access && (!a.exp || a.exp * 1000 > NOW() - 864e5) ? a : null; }catch(e){ return null; } };
const uid = a => { try{ return JSON.parse(atob(a.access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || 'x'; }catch(e){ return 'x'; } };
let welcomeShown = false;
function welcome(){ if(welcomeShown || document.getElementById('ttmNY')) return; const a = auth(); if(FORCE !== 'ny27'){ if(!a || !welcomeOn()) return; if(lsGet('ttm_ny27_' + uid(a))) return; }
  welcomeShown = true; if(FORCE !== 'ny27' && a) lsSet('ttm_ny27_' + uid(a), String(NOW()));
  setMode('ny27'); const o = document.createElement('div'); o.id = 'ttmNY'; o.style.cssText = 'position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,6,10,.72);backdrop-filter:blur(2px)';
  o.innerHTML = '<div role="dialog" aria-modal="true" aria-label="Happy New Year from TTM" style="position:relative;max-width:440px;width:100%;text-align:center;padding:28px 24px 22px;border-radius:20px;border:1px solid rgba(232,176,56,.55);background:linear-gradient(165deg,#17171d,#0d0d11);box-shadow:0 0 60px rgba(232,176,56,.25);color:#f1f1f4;font-family:system-ui,sans-serif">'
    + '<div style="font-size:40px;line-height:1">🎆</div><h2 style="margin:8px 0 2px;font-size:30px;font-weight:900;color:#e8b038;letter-spacing:.01em">Happy New Year!</h2>'
    + '<div style="font-size:13px;letter-spacing:.2em;color:#9a9aa6;margin-bottom:14px">TRADE THE MOVE · 2027</div>'
    + '<p style="margin:0 0 10px;font-size:15px;line-height:1.6">Thank you for being part of the TTM family. Your questions and engagement make this community what it is.</p>'
    + '<p style="margin:0 0 14px;font-size:15px;line-height:1.6">We have a lot planned for 2027 and we are glad to have you with us. May it be a year of good decisions and good risk management.</p>'
    + '<div style="font-weight:800;color:#e8b038;font-size:15px;margin-bottom:16px">Position · Patience · Profit</div>'
    + '<button id="ttmNYgo" type="button" style="background:linear-gradient(90deg,#ff7a2f,#ffb02f);color:#1a1205;border:0;border-radius:12px;padding:11px 22px;font:800 15px system-ui,sans-serif;cursor:pointer">Let\'s go, 2027 🚀</button>'
    + '<div style="margin-top:12px;font-size:11px;color:#7e7e8a">TTM is for education only and is not financial advice.</div></div>';
  const done = () => { o.remove(); document.removeEventListener('keydown', esc, true); apply(); }, esc = e => { if(e.key === 'Escape'){ e.stopPropagation(); done(); } };
  o.addEventListener('click', e => { if(e.target === o) done(); }); document.body.appendChild(o); o.querySelector('#ttmNYgo').onclick = done; o.querySelector('#ttmNYgo').focus(); document.addEventListener('keydown', esc, true);
  for(let i = 0; i < 4; i++) setTimeout(() => { try{ launch(W * (0.15 + 0.23 * i)); }catch(e){} }, i * 250); }

function apply(){ if(document.getElementById('ttmNY')) return; let m = mode(); if(lsGet(OFFK) === '1' && !FORCE) m = 'off'; if(reduce && !FORCE) m = 'off'; setMode(m); sceneOn((m === 'snow' || m === 'nye') && !onLens); if(m !== 'off' || lsGet(OFFK) === '1') toggleBtn(); else { const b = document.getElementById('ttmFestBtn'); if(b) b.remove(); } }
function start(){ apply(); if(FORCE === 'ny27') welcome(); else { welcome(); setInterval(() => { apply(); welcome(); }, 4000); } }
if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
