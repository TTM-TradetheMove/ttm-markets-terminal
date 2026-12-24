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
    + '<p style="margin:0 0 10px;font-size:15px;line-height:1.6">Thank you for being part of the TTM family. Your questions, your trades and your patience make this community what it is.</p>'
    + '<p style="margin:0 0 14px;font-size:15px;line-height:1.6">We have a lot planned for 2027 and we are glad to have you with us. May it be a year of good decisions and good risk management.</p>'
    + '<div style="font-weight:800;color:#e8b038;font-size:15px;margin-bottom:16px">Position · Patience · Profit</div>'
    + '<button id="ttmNYgo" type="button" style="background:linear-gradient(90deg,#ff7a2f,#ffb02f);color:#1a1205;border:0;border-radius:12px;padding:11px 22px;font:800 15px system-ui,sans-serif;cursor:pointer">Let\'s go, 2027 🚀</button>'
    + '<div style="margin-top:12px;font-size:11px;color:#7e7e8a">TTM is for education only and is not financial advice.</div></div>';
  const done = () => { o.remove(); document.removeEventListener('keydown', esc, true); apply(); }, esc = e => { if(e.key === 'Escape'){ e.stopPropagation(); done(); } };
  o.addEventListener('click', e => { if(e.target === o) done(); }); document.body.appendChild(o); o.querySelector('#ttmNYgo').onclick = done; o.querySelector('#ttmNYgo').focus(); document.addEventListener('keydown', esc, true);
  for(let i = 0; i < 4; i++) setTimeout(() => { try{ launch(W * (0.15 + 0.23 * i)); }catch(e){} }, i * 250); }

function apply(){ if(document.getElementById('ttmNY')) return; let m = mode(); if(lsGet(OFFK) === '1' && !FORCE) m = 'off'; if(reduce && !FORCE) m = 'off'; setMode(m); if(m !== 'off' || lsGet(OFFK) === '1') toggleBtn(); else { const b = document.getElementById('ttmFestBtn'); if(b) b.remove(); } }
function start(){ apply(); if(FORCE === 'ny27') welcome(); else { welcome(); setInterval(() => { apply(); welcome(); }, 4000); } }
if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
