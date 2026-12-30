/* TTM festive season: snow and a string of lights from 18 Dec, fireworks on New Year's Eve, and a one-time
   "Happy New Year" welcome for signed-in members in January 2027. Loaded by accounts.js on every page.
   Preview any time with ?festive=snow  ?festive=nye  ?festive=ny27  ?festive=events  (or ?festive=off to switch it off). */
(function(){
if(window.__ttmFestive) return; window.__ttmFestive = {r: () => rockets.length, s: () => sparks.length, f: 0};
const FBASE = ((document.currentScript && document.currentScript.src) || '').replace(/festive\.js.*$/, '') || '/';
const Y = new Date().getFullYear();
const T = (m, d, h) => new Date(Y, m, d, h || 0, 0, 0).getTime();
const NOW = () => Date.now();
const qs = new URLSearchParams(location.search), FORCE = qs.get('festive');
const AK = 'ttm_auth_v1', OFFK = 'ttm_festive_off', BGK = 'ttm_bg_off', BGM = 'ttm_bg_mode';
const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const onLens = /\/charts\//.test(location.pathname);               // keep the chart area clean: lights only, no snow
const lsGet = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } }, lsSet = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
// background picture: 'night' (default), 'day' or 'off', remembered on this device (ttm_bg_mode). The older on/off switch (ttm_bg_off) still counts as 'off'.
// New Year's Eve: the night scene with fireworks runs from 10pm Melbourne time on 31 Dec until 6am New York time on 1 Jan for everyone, wherever they are, every year
// ----- the event calendar: every event starts at midnight Melbourne time on its first day and ends at midnight New York time after its last day, the same moment for everyone -----
const zt = (y, m, d, h, zone) => { const want = Date.UTC(y, m - 1, d, h); let g = want; for(let i = 0; i < 3; i++){ const o = {}; new Intl.DateTimeFormat('en-CA', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(new Date(g)).forEach(p => { o[p.type] = +p.value; }); g += want - Date.UTC(o.year, o.month - 1, o.day, o.hour, o.minute); } return g; };
const MEL = 'Australia/Melbourne', NYC = 'America/New_York', win = (k, y, m1, d1, m2, d2) => [k, zt(y, m1, d1, 0, MEL), zt(y, m2 || m1, (d2 || d1) + 1, 0, NYC)];
// same date every year: [key, month, day, last month, last day]
const EV_YEARLY = [['btcbirthday', 1, 3], ['australia', 1, 26], ['valentine', 2, 14], ['solana', 3, 16], ['stpatrick', 3, 17], ['earth', 4, 22], ['remembrance', 4, 25], ['pizza', 5, 22], ['xrp', 6, 2], ['july4', 7, 4], ['ethbirthday', 7, 30], ['halloween', 10, 31], ['remembrance', 11, 11]];
// dates that move: add each new year here. Fed = the US day of each rate decision (federalreserve.gov, 12 Nov 2026 schedule).
const EV_MOVING = {2027: [['lunar', 2, 6], ['eid', 3, 9, 3, 10], ['holi', 3, 22], ['easter', 3, 26, 3, 29], ['diwali', 10, 29], ['hanukkah', 12, 24, 12, 31], ['fed', 1, 27], ['fed', 3, 17], ['fed', 4, 28], ['fed', 6, 9], ['fed', 7, 28], ['fed', 9, 15], ['fed', 11, 17]]};
let CAL = null, NYES = [], XMAS = [];
const cal = () => { if(CAL) return CAL; CAL = []; const y0 = new Date().getFullYear(); for(let y = y0 - 1; y <= y0 + 1; y++){ EV_YEARLY.forEach(e => CAL.push(win(e[0], y, e[1], e[2]))); const th = 22 + (11 - new Date(Date.UTC(y, 10, 1)).getUTCDay()) % 7; CAL.push(win('thanksgiving', y, 11, th)); (EV_MOVING[y] || []).forEach(e => CAL.push(win(e[0], y, e[1], e[2], e[3], e[4]))); NYES.push([zt(y, 12, 31, 22, MEL), zt(y + 1, 1, 1, 6, NYC)]); XMAS.push(win('snow', y, 12, 18, 12, 25).slice(1)); }
  return CAL = CAL.filter(e => e[0] !== 'fed').concat(CAL.filter(e => e[0] === 'fed')); };   // when two overlap the one listed first shows, and Fed day gives way
const within = l => { const n = Date.now(); return l.some(e => n >= e[0] && n < e[1]); };
const inNye = () => { cal(); return within(NYES); }, inXmas = () => { cal(); return within(XMAS); };
const dueEvent = () => { if(inNye()) return 'nye'; const n = Date.now(), e = cal().find(x => n >= x[1] && n < x[2]); return e ? e[0] : null; };
// Event backgrounds (festive-events.js, loaded only while an event is on): shown by the calendar above, or by hand with ?festive=<event> (?festive=events lists them all).
// EVK = the event showing now. EVS = what this person picked for it: 'event' (its photo, the default), 'night', 'day' or 'off'. EVP = the picture mode that suits the photo.
const EV = !!FORCE && !/^(off|snow|ny27)$/.test(FORCE); let EVK = null, EVP = 'night', EVF = /^(day|night|off|ocean|forest|mountain|charts|aurora)$/.test(qs.get('bg') || '') ? qs.get('bg') : null;
const evSel = () => { if(!EVK) return null; if(EV) return EVF || 'event'; const v = (lsGet('ttm_ev_bg') || '').split(':'); if(v[0] === EVK && /^(event|night|day|off|ocean|forest|mountain|charts|aurora)$/.test(v[1])) return v[1]; if(EVK === 'nye') return 'event'; const b = lsGet(BGM); return b === 'off' || (!b && lsGet(BGK) === '1') ? 'off' : 'event'; };
const evPick = v => { if(EV) EVF = v; else lsSet('ttm_ev_bg', EVK + ':' + v); };
const SCN = {ocean: 'Ocean', forest: 'Forest', mountain: 'Misty mountains', charts: 'Trading charts', aurora: 'Aurora'}, SCNRE = /^(day|night|off|ocean|forest|mountain|charts|aurora)$/;
const bgMode = () => { const es = evSel(); if(es) return es === 'event' ? EVP : es; if((inNye() || FORCE === 'nye') && FORCE !== 'off' && lsGet(OFFK) !== '1') return 'night'; const v = lsGet(BGM); return SCNRE.test(v || '') ? v : lsGet(BGK) === '1' ? 'off' : 'night'; };
const bgSet = v => { lsSet(BGM, v); lsSet(BGK, v === 'off' ? '1' : '0'); };
{ const bq = EV ? null : qs.get('bg'); if(SCNRE.test(bq || '')) bgSet(bq); else if(bq === 'on') bgSet(bgMode() === 'off' ? 'night' : bgMode()); }
const BGPH = {nw: 2560, nh: 1707, px: .8, py: 0, hor: .41, x0: .47, x1: .98, top: .035, bot: .36, rd: .12};   // the TTM background picture: where its right-hand window (sky) and sea are
// Seasons: snow and lights 18 to 25 Dec (midnight Melbourne to midnight New York); New Year's Eve night scene + fireworks 10pm Melbourne 31 Dec to 6am New York 1 Jan (same moment for everyone); welcome 1 to 31 Jan 2027
const mode = () => { if(FORCE === 'nye' && onLens) return 'nye'; if(FORCE === 'off' || EV) return 'off'; if(FORCE === 'snow') return FORCE; 
  if(inNye()) return onLens ? 'nye' : 'off';   // New Year's Eve is an event with its own photo (dueEvent); LENS pages only get the fireworks
  if(inXmas()) return 'snow'; return 'off'; };   // Christmas look ends at the end of 25 Dec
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
  if(m === 'snow'){ if(!onLens) drawSnow(); drawLights(tm); } else if(m === 'nye'){ if(onLens || bgMode() !== 'night') drawFire(tm, false); } else if(m === 'ny27'){ drawFire(tm, true); } }
function setMode(m){ curMode = m; if(m === 'off'){ if(cv) cv.style.display = 'none'; cancelAnimationFrame(raf); raf = 0; return; }
  if(!cv){ cv = document.createElement('canvas'); cv.id = 'ttmFestive'; cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9000'; document.body.appendChild(cv); cx = cv.getContext('2d'); size(); addEventListener('resize', size); }
  cv.style.display = 'block'; cv.style.zIndex = m === 'ny27' ? '10040' : '9000'; if(!raf) raf = requestAnimationFrame(frame); }
function toggleBtn(){ if(document.getElementById('ttmFestBtn')) return; const b = document.createElement('button'); b.id = 'ttmFestBtn'; b.type = 'button'; const sync = () => { const off = lsGet(OFFK) === '1'; b.textContent = off ? '❄ Festive: off' : curMode === 'nye' ? '🎆' : EVK ? '★ Hide event' : '❄'; b.title = off ? 'Turn the festive look back on' : 'Turn the festive look off'; };
  b.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9001;background:rgba(20,20,26,.7);color:#e8b038;border:1px solid rgba(232,176,56,.35);border-radius:999px;padding:3px 9px;font:600 12px system-ui,sans-serif;cursor:pointer;opacity:.55'; b.onmouseenter = () => { b.style.opacity = 1; }; b.onmouseleave = () => { b.style.opacity = .55; };
  b.onclick = () => { lsSet(OFFK, lsGet(OFFK) === '1' ? '0' : '1'); sync(); apply(); }; sync(); document.body.appendChild(b); }


// ----- Lapland night scene: moonlit sky, aurora, snowy mountains, misty spruce forest, lit log cabin, snowman, Santa's sleigh crossing the sky (behind the page) -----
function rngf(s){ return function(){ s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function ridge(seed, base, amp, x0, x1){ const r = rngf(seed); let pts = [[x0, base + (r() - .5) * amp], [x1, base + (r() - .5) * amp]], d = amp;
  for(let it = 0; it < 7; it++){ const np = []; for(let i = 0; i < pts.length - 1; i++){ const a = pts[i], b = pts[i + 1]; np.push(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + (r() - .5) * d]); } np.push(pts[pts.length - 1]); pts = np; d *= .56; }
  return pts; }
const pth = p => 'M' + p.map(q => q[0].toFixed(0) + ' ' + q[1].toFixed(0)).join('L');
function spruce(x, b, h, w, r){ const t = 7 + (r() * 3 | 0), th = h / t, Lp = [[x, b - h]], Rp = []; 
  for(let k = 1; k <= t; k++){ const y = b - h + h * (k / t) * .95, ww = w * (.16 + .84 * k / t) * (.86 + r() * .28); Lp.push([x - ww * .42, y - th * .5], [x - ww, y]); Rp.push([x + ww * .42, y - th * .5], [x + ww, y]); }
  const all = Lp.concat([[x - 2.5, b], [x + 2.5, b]], Rp.slice().reverse()); return { d: pth(all) + 'Z', hl: pth(Rp.slice(0, -1)) }; }
function lightsOn(x, b, h, w, n, seed){ let s = ''; const lt = ['#ffd27a', '#ff7a6a', '#8fd0ff', '#fff0c0', '#7be3a5'];
  for(let i = 1; i <= n; i++){ const f = i / (n + 1), y = b - h + h * f * .92, dx = Math.sin(i * 2.1 + seed) * w * (.14 + .8 * f) * .85; s += `<circle cx="${(x + dx).toFixed(1)}" cy="${y.toFixed(1)}" r="5.5" fill="${lt[(i + seed) % 5]}" opacity=".22"/><circle class="tl tl${(i + seed) % 5}" cx="${(x + dx).toFixed(1)}" cy="${y.toFixed(1)}" r="2.1" fill="${lt[(i + seed) % 5]}"/>`; }
  return s; }
function sceneSvg(){ const r = rngf(11);
  let stars = ''; for(let i = 0; i < 170; i++){ const x = r() * 1600, y = r() * 560 * r() + 4, sz = .5 + r() * 1.1; stars += `<circle ${i % 11 === 0 ? 'class="tl tl' + (i % 5) + '"' : ''} cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${sz.toFixed(2)}" fill="#e6efff" opacity="${(.3 + r() * .6).toFixed(2)}"/>`; }
  const m1 = ridge(5, 560, 230, -100, 1700), m2 = ridge(9, 650, 150, -100, 1700), hill = ridge(21, 752, 26, -100, 1700), gr = ridge(33, 822, 16, -100, 1700);
  const tree = (lay, n, x0, step, jit, b0, bj, h0, hj, wf) => { let d = '', hl = ''; for(let i = 0; i < n; i++){ const h = h0 + r() * hj, s = spruce(x0 + i * step + r() * jit, b0 + r() * bj, h, h * wf, r); d += s.d; hl += s.hl; } return { d, hl }; };
  const far = tree(0, 64, -40, 27, 14, 700, 22, 70, 60, .27), mid = tree(0, 40, -30, 43, 22, 772, 18, 110, 80, .3);
  const nearL = [[-10, 878, 290], [75, 884, 230], [150, 876, 310], [235, 886, 200], [320, 880, 240], [1585, 880, 300], [1655, 886, 250]];
  let near = '', nearHl = '', nearLights = ''; nearL.forEach((t, i) => { const s = spruce(t[0], t[1], t[2], t[2] * .3, r); near += s.d; nearHl += s.hl; if(i === 0 || i === 2 || i === 5 || i === 4) nearLights += lightsOn(t[0], t[1], t[2], t[2] * .3, 16, i); });
  let ar = ''; for(let i = 0; i < 100; i++){ const x = r() * 1700 - 50, base = 215 + 70 * Math.sin(x / 230) + 40 * Math.sin(x / 90), h = 90 + r() * 170; ar += `<rect x="${x.toFixed(0)}" y="${(base - h * .4).toFixed(0)}" width="${(2 + r() * 6).toFixed(1)}" height="${h.toFixed(0)}" fill="url(#fsAurG)" opacity="${(.12 + r() * .25).toFixed(2)}"/>`; }
  let sp = ''; for(let i = 0; i < 46; i++) sp += `<circle ${i % 4 === 0 ? 'class="tl tl' + (i % 5) + '"' : ''} cx="${(r() * 1600).toFixed(0)}" cy="${(838 + r() * 56).toFixed(0)}" r="${(.6 + r() * .9).toFixed(1)}" fill="#fff" opacity=".55"/>`;
  let eave = ''; for(let i = 0; i <= 9; i++){ const f = i / 9, lt = ['#ffd27a', '#ff7a6a', '#8fd0ff', '#7be3a5']; eave += `<circle class="tl tl${i % 5}" cx="${(-94 + 94 * f).toFixed(1)}" cy="${(-58 - 66 * f + 4).toFixed(1)}" r="2.4" fill="${lt[i % 4]}"/><circle class="tl tl${(i + 2) % 5}" cx="${(94 - 94 * f).toFixed(1)}" cy="${(-58 - 66 * f + 4).toFixed(1)}" r="2.4" fill="${lt[(i + 1) % 4]}"/>`; }
  let logs = ''; for(let i = 1; i < 6; i++) logs += `<path d="M-78 ${-66 + i * 11} H78" stroke="#1f1209" stroke-width="1.6" opacity=".75"/>`;
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;width:100%;height:100%">
  <defs>
   <linearGradient id="fsSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#02050c"/><stop offset=".38" stop-color="#071329"/><stop offset=".72" stop-color="#112a4a"/><stop offset="1" stop-color="#1c3c60"/></linearGradient>
   <radialGradient id="fsMoonG" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfe2ff" stop-opacity=".55"/><stop offset=".25" stop-color="#9fc0f0" stop-opacity=".2"/><stop offset="1" stop-color="#9fc0f0" stop-opacity="0"/></radialGradient>
   <radialGradient id="fsMoon" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#eef3fb"/><stop offset="1" stop-color="#c3cfe2"/></radialGradient>
   <linearGradient id="fsAurG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3ef0b0" stop-opacity="0"/><stop offset=".45" stop-color="#3ef0b0" stop-opacity=".5"/><stop offset="1" stop-color="#2bd1d9" stop-opacity="0"/></linearGradient>
   <linearGradient id="fsAurV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a6cff" stop-opacity="0"/><stop offset=".5" stop-color="#9a6cff" stop-opacity=".38"/><stop offset="1" stop-color="#ff6ad5" stop-opacity="0"/></linearGradient>
   <linearGradient id="fsM1" gradientUnits="userSpaceOnUse" x1="0" y1="380" x2="0" y2="760"><stop offset="0" stop-color="#b9cdea"/><stop offset=".22" stop-color="#6f8db8"/><stop offset=".55" stop-color="#2a4468"/><stop offset="1" stop-color="#14233d"/></linearGradient>
   <linearGradient id="fsM2" gradientUnits="userSpaceOnUse" x1="0" y1="500" x2="0" y2="800"><stop offset="0" stop-color="#8aa6cc"/><stop offset=".3" stop-color="#3c5a84"/><stop offset="1" stop-color="#15263f"/></linearGradient>
   <linearGradient id="fsMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9c6ea" stop-opacity="0"/><stop offset=".5" stop-color="#a9c6ea" stop-opacity=".2"/><stop offset="1" stop-color="#a9c6ea" stop-opacity="0"/></linearGradient>
   <linearGradient id="fsGr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34507a"/><stop offset=".5" stop-color="#1e3355"/><stop offset="1" stop-color="#0d1829"/></linearGradient>
   <linearGradient id="fsHill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4468"/><stop offset="1" stop-color="#142339"/></linearGradient>
   <radialGradient id="fsWin" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffc866" stop-opacity=".85"/><stop offset="1" stop-color="#ffc866" stop-opacity="0"/></radialGradient>
   <radialGradient id="fsSpill" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffb84d" stop-opacity=".55"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
   <linearGradient id="fsRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf2fc"/><stop offset="1" stop-color="#a9c0de"/></linearGradient>
   <radialGradient id="fsSn" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#dfe9f8"/><stop offset="1" stop-color="#7f9bc2"/></radialGradient>
   <filter id="fsGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .85  0 0 0 0 1  0 0 0 .9 -.25"/></filter><radialGradient id="fsVg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
   <filter id="fsBl" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
   <filter id="fsBl2" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter>
   <filter id="fsBl3" x="-10%" y="-100%" width="120%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
  </defs>
  <rect width="1600" height="900" fill="url(#fsSky)"/>
  ${stars}
  <g filter="url(#fsBl)"><path d="M-100 300 C200 110 420 280 720 150 S1220 70 1700 210 L1700 330 C1300 260 1000 350 720 280 S200 350 -100 340Z" fill="url(#fsAurG)"/><path d="M-100 380 C260 230 520 360 820 250 S1300 200 1700 300 L1700 380 C1300 340 1000 400 820 350 S300 410 -100 410Z" fill="url(#fsAurV)" opacity=".8"/></g>
  <g filter="url(#fsBl3)">${ar}</g><circle cx="1440" cy="230" r="150" fill="url(#fsMoonG)"/><circle cx="1440" cy="230" r="40" fill="url(#fsMoon)"/><circle cx="1428" cy="222" r="9" fill="#b9c6dc" opacity=".35"/><circle cx="1452" cy="244" r="6" fill="#b9c6dc" opacity=".3"/><circle cx="1448" cy="214" r="4" fill="#b9c6dc" opacity=".3"/>
  <path d="${pth(m1)}L1700 900L-100 900Z" fill="url(#fsM1)" filter="url(#fsBl2)"/><path d="${pth(m1)}" fill="none" stroke="#dbe8fb" stroke-width="1.6" opacity=".45"/>
  <path d="${pth(m2)}L1700 900L-100 900Z" fill="url(#fsM2)" filter="url(#fsBl2)"/><path d="${pth(m2)}" fill="none" stroke="#c4d6f0" stroke-width="1.4" opacity=".35"/>
  <rect x="-100" y="560" width="1800" height="150" fill="url(#fsMist)"/>
  <g filter="url(#fsBl2)"><path d="${far.d}" fill="#0e1f36"/></g>
  <rect x="-100" y="640" width="1800" height="130" fill="url(#fsMist)" opacity=".9"/>
  <path d="${pth(hill)}L1700 900L-100 900Z" fill="url(#fsHill)"/><path d="${pth(hill)}" fill="none" stroke="#b6cdea" stroke-width="1.6" opacity=".35"/>
  <path d="${mid.d}" fill="#081628"/><path d="${mid.hl}" fill="none" stroke="#6f93c4" stroke-width="1.2" opacity=".28" stroke-linejoin="round"/>
  <path d="${pth(gr)}L1700 900L-100 900Z" fill="url(#fsGr)"/><path d="${pth(gr)}" fill="none" stroke="#c5d9f2" stroke-width="1.8" opacity=".4"/>
  ${sp}
  <ellipse cx="1440" cy="872" rx="230" ry="26" fill="url(#fsSpill)"/>
  <g transform="translate(1470 872) scale(1.1)">
   <ellipse cx="0" cy="2" rx="104" ry="9" fill="#050b14" opacity=".55"/>
   <rect x="-78" y="-66" width="156" height="66" fill="#3a2415"/>${logs}<rect x="-78" y="-66" width="156" height="66" fill="none" stroke="#1d1109" stroke-width="2"/>
   <path d="M-100 -58 L0 -130 L100 -58Z" fill="#2a1a12"/><path d="M-104 -56 L0 -136 L104 -56 L96 -52 L0 -122 L-96 -52Z" fill="url(#fsRoof)"/><path d="M-98 -52 q12 8 24 0 q12 9 24 0 q12 8 24 0 q12 9 26 0 q12 8 24 0 q12 9 24 0 q12 8 24 0 L98 -52 L96 -56 L-96 -56Z" fill="#cfe0f5"/>
   <rect x="44" y="-134" width="16" height="38" fill="#3a281c"/><rect x="41" y="-139" width="22" height="8" rx="2" fill="#dbe8f8"/>
   ${eave}
   <circle cx="-44" cy="-30" r="46" fill="url(#fsWin)"/><circle cx="44" cy="-30" r="42" fill="url(#fsWin)" opacity=".8"/>
   <rect x="-58" y="-44" width="28" height="26" fill="#ffc866"/><path d="M-44 -44 V-18 M-58 -31 H-30" stroke="#3a2415" stroke-width="2.4"/><rect x="-61" y="-18" width="34" height="4" fill="#dbe8f8"/>
   <rect x="30" y="-44" width="28" height="26" fill="#ffc866"/><path d="M44 -44 V-18 M30 -31 H58" stroke="#3a2415" stroke-width="2.4"/><rect x="27" y="-18" width="34" height="4" fill="#dbe8f8"/>
   <rect x="-12" y="-42" width="24" height="42" rx="2" fill="#25150b"/><circle cx="6" cy="-20" r="1.8" fill="#e8b038"/><circle cx="0" cy="-30" r="8" fill="none" stroke="#2f7a46" stroke-width="3.2"/><circle cx="0" cy="-22.5" r="2" fill="#e0383f"/>
   <g class="fsSmoke" filter="url(#fsBl3)"><circle cx="52" cy="-150" r="9" fill="#b7c6dc" opacity=".5"/><circle cx="60" cy="-172" r="12" fill="#b7c6dc" opacity=".35"/><circle cx="70" cy="-198" r="16" fill="#b7c6dc" opacity=".22"/></g>
  </g>
  <g transform="translate(1335 884)"><ellipse cx="6" cy="2" rx="52" ry="7" fill="#050b14" opacity=".5"/><ellipse cx="22" cy="2" rx="28" ry="5" fill="#ffb84d" opacity=".16"/>
   <circle cx="0" cy="-30" r="31" fill="url(#fsSn)"/><circle cx="0" cy="-74" r="23" fill="url(#fsSn)"/><circle cx="0" cy="-107" r="17" fill="url(#fsSn)"/>
   <path d="M-24 -78 L-62 -100 M-56 -96 L-66 -110 M-56 -96 L-70 -92 M24 -78 L60 -96 M54 -93 L66 -104 M54 -93 L68 -88" stroke="#3a2415" stroke-width="2.6" stroke-linecap="round" fill="none"/>
   <path d="M-16 -118 V-134 H16 V-118Z" fill="#15151a"/><rect x="-25" y="-121" width="50" height="5" rx="2.5" fill="#15151a"/><rect x="-16" y="-124" width="32" height="4" fill="#b3262e"/>
   <circle cx="-6" cy="-110" r="2.1" fill="#101015"/><circle cx="6" cy="-110" r="2.1" fill="#101015"/><path d="M0 -105 L17 -102 L0 -99Z" fill="#f0842a"/>
   <path d="M-6 -102 q2 2 4 .5 M2 -101 q2 1 4 -.5" stroke="#101015" stroke-width="1.2" fill="none"/>
   <path d="M-19 -92 Q0 -83 19 -92 L19 -85 Q0 -76 -19 -85Z" fill="#c8323a"/><path d="M10 -88 L18 -64 L9 -64 L5 -82Z" fill="#c8323a"/>
   <circle cx="0" cy="-60" r="2.6" fill="#101015"/><circle cx="0" cy="-44" r="2.6" fill="#101015"/><circle cx="0" cy="-28" r="2.6" fill="#101015"/></g>
  <path d="${near}" fill="#040b14"/><path d="${nearHl}" fill="none" stroke="#7fa3d4" stroke-width="1.5" opacity=".3" stroke-linejoin="round"/>
  ${nearLights}
  <rect width="1600" height="900" filter="url(#fsGrain)" opacity=".07"/><rect width="1600" height="900" fill="url(#fsVg)"/>
  </svg>`; }
function sleighSvg(){ const dk = '#04070d', rd = (x, y, nose) => `<g transform="translate(${x} ${y})"><ellipse cx="32" cy="34" rx="25" ry="10.5" fill="${dk}"/><path d="M50 30 L65 6 L74 11 L60 38Z" fill="${dk}"/><path d="M64 6 L84 12 L89 18 L74 19Z" fill="${dk}"/><path d="M66 6 L64 -2 L70 3Z" fill="${dk}"/><path d="M6 32 L-4 28" stroke="${dk}" stroke-width="3" stroke-linecap="round"/>
   <g stroke="${dk}" stroke-width="3" stroke-linecap="round" fill="none"><path d="M46 42 L64 50 L73 47"/><path d="M42 44 L52 57 L60 58"/><path d="M14 42 L-3 52 L-12 49"/><path d="M18 44 L8 58 L0 60"/></g>
   <path d="M70 6 C72 -8 78 -14 86 -18 M77 -6 L70 -16 M82 -12 L91 -14 M72 1 L64 -8 M86 -18 L88 -26 M86 -18 L94 -22" stroke="${dk}" stroke-width="1.7" stroke-linecap="round" fill="none"/>${nose ? '<circle cx="88" cy="16" r="9" fill="#ff3b3b" opacity=".28"/><circle cx="88" cy="16" r="3" fill="#ff4545"><animate attributeName="opacity" values="1;.5;1" dur="1.2s" repeatCount="indefinite"/></circle>' : ''}</g>`;
  return `<svg viewBox="-10 -34 640 120" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:100%;overflow:visible">
   <path d="M130 40 L205 30 M205 30 L305 34 M305 34 L405 30 M405 30 L505 34" stroke="${dk}" stroke-width="1.3" fill="none"/>
   ${rd(210, -2, 0)}${rd(310, 2, 0)}${rd(410, -2, 0)}${rd(510, 2, 1)}
   <path d="M20 4 L34 38 C80 50 120 48 150 38 L166 8 C150 12 140 22 120 22 L60 22 C40 22 32 12 20 4Z" fill="${dk}"/><path d="M14 54 C70 64 130 62 176 40" stroke="${dk}" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M20 4 L12 -8 C18 -10 24 -8 28 -2Z" fill="${dk}"/><path d="M168 8 L178 -2 C184 4 182 12 176 16Z" fill="${dk}"/>
   <circle cx="104" cy="-4" r="11" fill="${dk}"/><path d="M94 -10 C98 -30 124 -34 126 -12 L140 -24 C132 -6 122 2 94 -10Z" fill="${dk}"/><circle cx="140" cy="-24" r="4.2" fill="${dk}"/><path d="M62 -2 C50 -14 70 -22 80 -10 L86 4 C74 8 66 6 62 -2Z" fill="${dk}"/>
   <g fill="#ffd9a0" opacity=".55"><circle cx="-6" cy="30" r="1.6"/><circle cx="-18" cy="36" r="1.3"/><circle cx="-30" cy="28" r="1.8"/><circle cx="-44" cy="34" r="1.2"/><circle cx="-58" cy="30" r="1.5"/></g></svg>`; }
// ----- Sydney Harbour on New Year's Eve: city skyline + Sydney Tower, Harbour Bridge with its firework "waterfall", Opera House, ferry, bursts over the water with reflections -----
function harbourSvg(){ const r = rngf(77), WY = 612;
  let stars = ''; for(let i = 0; i < 120; i++) stars += `<circle cx="${(r() * 1600).toFixed(0)}" cy="${(r() * 420).toFixed(0)}" r="${(.5 + r()).toFixed(1)}" fill="#dfe8ff" opacity="${(.2 + r() * .5).toFixed(2)}"/>`;
  let bl = '', win = '', x = -20; while(x < 1250){ const w = 16 + r() * 30, h = 26 + r() * 96 * (x > 150 && x < 700 ? 1.25 : .8); bl += `M${x.toFixed(0)} ${WY}V${(WY - h).toFixed(0)}h${w.toFixed(0)}V${WY}Z`; for(let yy = WY - h + 6; yy < WY - 4; yy += 8) for(let xx = x + 3; xx < x + w - 3; xx += 6) if(r() < .2) win += `M${xx.toFixed(0)} ${yy.toFixed(0)}h2.2`; x += w + r() * 5; }
  const arch = (t, c) => 598 - 2 * (598 - c) * t * (1 - t);
  let hang = '', topL = '', dk = '', wf = '', wr = '';
  for(let i = 1; i < 31; i++){ const t = i / 31, xx = 150 + 730 * t; hang += `M${xx.toFixed(1)} ${arch(t, 372).toFixed(1)}V588`; if(i % 2) topL += `<circle cx="${xx.toFixed(1)}" cy="${(arch(t, 296) - 1).toFixed(1)}" r="1.5" fill="#fff6dd" opacity=".9"/>`; }
  for(let xx = 124; xx < 910; xx += 13) dk += `<circle cx="${xx}" cy="591" r="1.3" fill="#ffe2a0" opacity=".85"/>`;
  for(let i = 0; i < 26; i++){ const t = .04 + i * .0368, xx = 150 + 730 * t, yy = arch(t, 372), len = 46 + r() * 70; wf += `<path class="tl tl${i % 5}" d="M${xx.toFixed(1)} ${(yy + 6).toFixed(1)}V${(yy + 6 + len).toFixed(0)}" stroke="url(#fsGold)" stroke-width="1.5" stroke-linecap="round"/>`; }
  for(let xx = 130; xx < 910; xx += 26){ const hh = 16 + r() * 42; wr += `<rect class="tl tl${(xx / 26 | 0) % 5}" x="${xx}" y="${WY + 16 + r() * 8}" width="1.8" height="${hh.toFixed(0)}" fill="#ffd98a" opacity=".38"/>`; }
  for(let i = 0; i < 70; i++) wr += `<path d="M${(r() * 1600).toFixed(0)} ${(WY + 18 + r() * 270).toFixed(0)}h${(20 + r() * 80).toFixed(0)}" stroke="#9db6e6" stroke-width="1" opacity="${(.05 + r() * .08).toFixed(2)}"/>`;
  const shell = (bx, w, h, ln, f) => { const px = bx + w * .74 + ln; let rb = ''; for(let k = 1; k <= 4; k++) rb += `M${px.toFixed(1)} ${-h}Q${(bx + w * k * .2).toFixed(1)} ${(-h * .4).toFixed(1)} ${(bx + w * (.1 + k * .2)).toFixed(1)} 0`; return `<path d="M${bx} 0C${bx + w * .02} ${-h * .45} ${bx + w * .12 + ln} ${-h * .88} ${px} ${-h}C${bx + w * .86 + ln * .5} ${-h * .6} ${bx + w * .99} ${-h * .22} ${bx + w} 0Z" fill="${f}"/><path d="${rb}" stroke="#7a6642" stroke-width=".8" opacity=".3" fill="none"/>`; };
  const back = [[18, 60, 70, 6], [96, 60, 100, 8], [190, 56, 66, 6], [268, 40, 30, 3]].map(s => shell(s[0], s[1], s[2], s[3], '#a38d62')).join('');
  const front = [[0, 78, 92, -4], [30, 74, 112, -6], [64, 70, 132, -8], [98, 64, 150, -10], [150, 70, 70, -4], [178, 64, 88, -6], [204, 58, 104, -7], [262, 48, 34, -2], [280, 46, 44, -3]].map(s => shell(s[0], s[1], s[2], s[3], 'url(#fsOHg)')).join('');
  const OH = `<g id="fsOH"><rect x="-14" y="0" width="372" height="24" fill="url(#fsPod)"/><rect x="-14" y="0" width="372" height="3" fill="#f6e3b6" opacity=".8"/>${back}${front}</g>`;
  const BC = ['#ffd067', '#ff5a5a', '#52e08c', '#ffffff', '#6db4ff', '#ff7ad9'];
  let lat = ''; for(let i = 0; i < 64; i++){ const t = i / 64, t2 = (i + 1) / 64, x1 = 150 + 730 * t, x2 = 150 + 730 * t2; lat += i % 2 ? `M${x1.toFixed(1)} ${arch(t, 372).toFixed(1)}L${x2.toFixed(1)} ${arch(t2, 298).toFixed(1)}` : `M${x1.toFixed(1)} ${arch(t, 298).toFixed(1)}L${x2.toFixed(1)} ${arch(t2, 372).toFixed(1)}`; }
  const CITY = `  <path d="${bl}" fill="#090d1d"/><path d="${win}" stroke="#ffd58a" stroke-width="2.2" opacity=".6"/>
  <path d="M426 ${WY}V420M434 ${WY}V420" stroke="#0a0e1e" stroke-width="3"/><path d="M426 ${WY}L428 430H432L434 ${WY}Z" fill="#0c1124"/><ellipse cx="430" cy="410" rx="22" ry="11" fill="#171c33"/><ellipse cx="430" cy="410" rx="22" ry="4" fill="#ffd27a" opacity=".85"/><path d="M430 399V352" stroke="#0c1124" stroke-width="2.6"/><circle class="tl tl2" cx="430" cy="350" r="2.6" fill="#ff4545"/>
  <rect x="-100" y="${WY - 70}" width="1800" height="90" fill="url(#fsHaze)"/>
  <g><path d="M150 598Q515 296 880 598L880 598Q515 372 150 598Z" fill="#161c38" stroke="#46557f" stroke-width="1.2"/><path d="${hang}" stroke="#3b476b" stroke-width="1"/>
   <rect x="120" y="586" width="790" height="10" fill="#0b0f20"/><rect x="120" y="596" width="790" height="3" fill="#2a3558"/><path d="${lat}" stroke="#4a5882" stroke-width=".8" opacity=".75"/>${dk}${topL}
   <path d="M132 600V500L140 490H160L168 500V600Z" fill="#242a45"/><path d="M862 600V500L870 490H890L898 500V600Z" fill="#242a45"/><rect x="134" y="496" width="32" height="5" fill="#ffd58a" opacity=".75"/><rect x="864" y="496" width="32" height="5" fill="#ffd58a" opacity=".75"/>${wf}</g>`;
  return `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg" style="position:absolute;left:0;top:0;width:100%;height:100%">
  <defs>
   <linearGradient id="fsNs" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="620"><stop offset="0" stop-color="#010207"/><stop offset=".55" stop-color="#0a0f26"/><stop offset=".88" stop-color="#25203f"/><stop offset="1" stop-color="#5b3a4a"/></linearGradient>
   <linearGradient id="fsWt" gradientUnits="userSpaceOnUse" x1="0" y1="612" x2="0" y2="900"><stop offset="0" stop-color="#1a2547"/><stop offset=".35" stop-color="#0a1330"/><stop offset="1" stop-color="#030812"/></linearGradient>
   <linearGradient id="fsGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".6" stop-color="#ffb23a" stop-opacity=".8"/><stop offset="1" stop-color="#ff8a1e" stop-opacity="0"/></linearGradient>
   <linearGradient id="fsOHg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b79c68"/><stop offset=".45" stop-color="#f3dfae"/><stop offset="1" stop-color="#fff4d6"/></linearGradient>
   <linearGradient id="fsPod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b59f78"/><stop offset="1" stop-color="#3a3023"/></linearGradient>
   <radialGradient id="fsHz" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff9a4a" stop-opacity=".5"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>
   <radialGradient id="fsOHl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd58a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0"/></radialGradient>
   <linearGradient id="fsHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a8aa8" stop-opacity="0"/><stop offset=".6" stop-color="#9a8aa8" stop-opacity=".16"/><stop offset="1" stop-color="#9a8aa8" stop-opacity="0"/></linearGradient>
   <linearGradient id="fsMkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="fsMk" maskUnits="userSpaceOnUse" x="-100" y="600" width="1800" height="300"><rect x="-100" y="600" width="1800" height="300" fill="url(#fsMkG)"/></mask>
   <filter id="fsRip" filterUnits="userSpaceOnUse" x="-100" y="600" width="1800" height="300"><feTurbulence type="fractalNoise" baseFrequency=".003 .11" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="22" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.4 .6"/></filter>
   <filter id="fsGrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .8  0 0 0 0 .85  0 0 0 0 1  0 0 0 .9 -.25"/></filter>
   <radialGradient id="fsVg" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
   <filter id="fsBw" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>${OH}
  </defs>
  <rect width="1600" height="900" fill="url(#fsNs)"/>${stars}
  <ellipse cx="640" cy="620" rx="760" ry="130" fill="url(#fsHz)"/>
  ${CITY}
  <g filter="url(#fsBw)" opacity=".85">${dk}${topL}</g><path d="${win}" stroke="#ffb860" stroke-width="5" opacity=".16" filter="url(#fsBw)"/><circle cx="430" cy="410" r="30" fill="url(#fsOHl)"/>
  <rect x="-100" y="${WY}" width="1800" height="300" fill="url(#fsWt)"/>
  <g mask="url(#fsMk)" opacity=".5"><g filter="url(#fsRip)"><g transform="translate(0 ${2 * WY}) scale(1 -1)">${CITY}</g></g></g>${wr}
  <rect x="-100" y="260" width="1800" height="260" fill="url(#fsHaze)" opacity=".5"/>
  <g transform="translate(700 668)"><path d="M0 0 h92 l14 -14 h28 l12 14 Z" fill="#0b1020"/><path d="M12 -14 h86 v-10 h-86Z" fill="#141a30"/><path d="M16 -8 h80 M20 -19 h70" stroke="#ffd98a" stroke-width="2.6" stroke-dasharray="3 5" opacity=".8"/><circle cx="116" cy="-17" r="1.8" fill="#ff5a5a"/><rect x="0" y="6" width="130" height="30" fill="#ffd98a" opacity=".1" filter="url(#fsBw)"/></g>
  <ellipse cx="1400" cy="700" rx="270" ry="30" fill="url(#fsOHl)"/>
  <path d="M1190 692L1640 692V740C1500 726 1320 732 1190 706Z" fill="#06101f"/><g transform="translate(1236 692)"><use href="#fsOH"/></g>
  <g mask="url(#fsMk)"><g filter="url(#fsRip)" opacity=".4"><g transform="translate(1236 716) scale(1 -1)"><use href="#fsOH"/></g></g></g>
  <path d="M-100 872 C300 852 700 880 1100 866 S1500 862 1700 874 L1700 900 L-100 900Z" fill="#02050b"/>
  <rect width="1600" height="900" filter="url(#fsGrain)" opacity=".07"/><rect width="1600" height="900" fill="url(#fsVg)"/>
  </svg>`; }
// ----- live fireworks over the harbour (canvas inside the scene): rising shells, peony / chrysanthemum / willow / ring bursts with trails, sky flash, water reflections, Harbour Bridge gold waterfall + finale -----
const HB = {cv: null, cx: null, W: 0, H: 0, dpr: 1, raf: 0, P: [], R: [], F: [], last: 0, next: 0, fin: 0, wf: 0, g: null};
const PHOTO_HOR = {harbour: .69};
function hbGeo(){ const ph = HB.photo; if(ph){ const W = innerWidth, H = innerHeight, s = Math.max(W / ph.nw, H / ph.nh); let oy = H - ph.nh * s, ox = 0; if(ph.py != null){ oy = -(ph.nh * s - H) * ph.py; ox = -(ph.nw * s - W) * ph.px; } return {W, H, sc: s * ph.nw / 1600, ox, oy, hy: oy + ph.hor * ph.nh * s, photo: 1, s, ph}; }
  const W = innerWidth, H = innerHeight, sc = Math.max(W / 1600, H / 900), port = W / H < .95, ox = port ? W - 1600 * sc : (W - 1600 * sc) / 2, oy = H - 900 * sc; return {W, H, sc, ox, oy, hy: oy + 612 * sc}; }
function hbSize(){ const cv = HB.cv; if(!cv) return; HB.dpr = Math.min(devicePixelRatio || 1, 1.5); const g = HB.g = hbGeo(); HB.W = g.W; HB.H = g.H; cv.width = Math.round(g.W * HB.dpr); cv.height = Math.round(g.H * HB.dpr); cv.style.width = g.W + 'px'; cv.style.height = g.H + 'px'; HB.cx.setTransform(HB.dpr, 0, 0, HB.dpr, 0, 0); }
const HBH = [46, 356, 132, 214, 300, 28];     // gold, red, green, blue, magenta, orange
function hbPart(x, y, vx, vy, o){ HB.P.push(Object.assign({x, y, px: x, py: y, vx, vy, life: 1, dec: .012, drag: .975, grav: .05, h: 46, s: 90, w: 0, tr: [], tl: 6, sz: 1.6, tw: 0}, o)); }
function hbShell(x, ty, type, h){ const g = HB.g; HB.R.push({x, y: g.hy + 4, y0: g.hy + 4, ty, f: 0, spd: .017 + Math.random() * .006, type, h, tr: []}); }
function hbBurst(r){ const g = HB.g, sc = g.sc, x = r.x, y = r.y, t = r.type, h = r.h, V = (t === 'ring' ? 6.4 : t === 'willow' ? 5.2 : 7.6) * sc * (.85 + Math.random() * .3), n = t === 'ring' ? 70 : t === 'willow' ? 90 : 120 + (Math.random() * 50 | 0), h2 = HBH[(Math.random() * 6) | 0];
  HB.F.push({x, y, a: .42, r: 420 * sc, h});
  for(let i = 0; i < n; i++){ let vx, vy; if(t === 'ring'){ const a = i / n * 6.2832; vx = Math.cos(a) * V; vy = Math.sin(a) * V * .92; } else { const z = Math.random() * 2 - 1, q = Math.sqrt(1 - z * z), a = Math.random() * 6.2832, sp = t === 'willow' ? V * (.5 + Math.random() * .5) : V * (.94 + Math.random() * .06); vx = Math.cos(a) * q * sp; vy = Math.sin(a) * q * sp; }
    const willow = t === 'willow', chry = t === 'chrys';
    hbPart(x, y, vx, vy, {h: willow ? 44 : (chry && i % 3 === 0 ? h2 : h), s: willow ? 80 : (h === 0 ? 0 : 90), dec: willow ? .0055 + Math.random() * .003 : .0105 + Math.random() * .006, drag: willow ? .962 : .968, grav: (willow ? .052 : .04) * sc, tl: willow ? 14 : chry ? 9 : 6, sz: (willow ? 2 : 2.4) * Math.max(.9, sc), tw: t === 'crackle' || (chry && i % 4 === 0) ? 1 : 0}); } }
function hbX(g, W){ let x = W * (.1 + Math.random() * .8); if(g.photo && g.ph.x0 != null){ const lo = Math.max(W * .04, g.ox + g.ph.nw * g.s * g.ph.x0), hi = Math.min(W * .96, g.ox + g.ph.nw * g.s * g.ph.x1); if(hi > lo + 30) x = lo + Math.random() * (hi - lo); } return x; }
function hbLaunch(type){ const g = HB.g, W = g.W, x = hbX(g, W), ty = g.photo ? g.oy + g.ph.nh * g.s * (g.ph.top + Math.random() * (g.ph.bot - g.ph.top)) : g.hy * (.1 + Math.random() * .46), h = Math.random() < .2 ? 0 : HBH[(Math.random() * 6) | 0]; hbShell(x, ty, type || ['peony', 'peony', 'chrys', 'willow', 'ring', 'crackle'][(Math.random() * 6) | 0], h); }
const hbArch = (t, c) => 598 - 2 * (598 - c) * t * (1 - t);
function hbFrame(now){ HB.raf = requestAnimationFrame(hbFrame); if(document.hidden) return; const dt = Math.min(2.2, (now - (HB.last || now)) / 16.67); HB.last = now; const cx = HB.cx, g = HB.g, sc = g.sc, hy = g.hy; cx.clearRect(0, 0, g.W, g.H);
  if(now > HB.next){ HB.next = now + 700 + Math.random() * 900; hbLaunch(); if(Math.random() < .3) hbLaunch(); }
  if(!HB.fin) HB.fin = now + 9000; if(now > HB.fin){ HB.fin = now + 52000; HB.wf = now + 11000; for(let i = 0; i < 14; i++) setTimeout(() => { try{ hbLaunch(); }catch(e){} }, i * 330); }
  if(now < HB.wf && !g.photo && HB.P.length < 1700) for(let k = 0; k < 3; k++){ const t = .04 + Math.random() * .92; hbPart(g.ox + (150 + 730 * t) * sc, g.oy + hbArch(t, 372) * sc, (Math.random() - .5) * .25 * sc, (.15 + Math.random() * .5) * sc, {h: 40, s: 95, dec: .0065 + Math.random() * .003, drag: .999, grav: .021 * sc, tl: 10, sz: 1.5 * Math.max(.8, sc)}); }
  cx.globalCompositeOperation = 'lighter';
  HB.F = HB.F.filter(f => { f.a *= Math.pow(.9, dt); if(f.a < .01) return false; const col = f.h === 0 ? '255,255,255' : hslRgb(f.h), gr = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r); gr.addColorStop(0, `rgba(${col},${f.a})`); gr.addColorStop(1, `rgba(${col},0)`); cx.fillStyle = gr; cx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    if(f.y < hy){ const ry = hy + (hy - f.y) * .5, gr2 = cx.createRadialGradient(f.x, ry, 0, f.x, ry, f.r * .8); gr2.addColorStop(0, `rgba(${col},${f.a * .35})`); gr2.addColorStop(1, `rgba(${col},0)`); cx.fillStyle = gr2; cx.fillRect(f.x - f.r, ry - f.r * .8, f.r * 2, f.r * 1.6); } return true; });
  HB.R = HB.R.filter(r => { r.f += r.spd * dt; const e = 1 - Math.pow(1 - Math.min(1, r.f), 2); r.y = r.y0 + (r.ty - r.y0) * e; r.tr.push([r.x, r.y]); if(r.tr.length > 14) r.tr.shift();
    if(HB.P.length < 1700) hbPart(r.x + (Math.random() - .5) * 2, r.y, (Math.random() - .5) * .4, Math.random() * .6, {h: 40, s: 80, dec: .05, drag: .95, grav: .02, tl: 3, sz: 1.1});
    for(let i = 1; i < r.tr.length; i++){ const a = i / r.tr.length; cx.strokeStyle = `rgba(255,214,140,${a * .85})`; cx.lineWidth = 1.6 * Math.max(.8, sc); cx.beginPath(); cx.moveTo(r.tr[i - 1][0], r.tr[i - 1][1]); cx.lineTo(r.tr[i][0], r.tr[i][1]); cx.stroke(); }
    if(r.f >= 1){ hbBurst(r); return false; } return true; });
  const ref = [];
  HB.P = HB.P.filter(p => { p.px = p.x; p.py = p.y; p.vx *= Math.pow(p.drag, dt); p.vy = p.vy * Math.pow(p.drag, dt) + p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= p.dec * dt; if(p.life <= 0 || p.y > hy + 6) return false; p.tr.push(p.x, p.y); if(p.tr.length > p.tl * 2) p.tr.splice(0, 2);
    let a = Math.pow(p.life, 1.4); if(p.tw && Math.random() < .35) a *= .15; const L = p.life > .82 ? 92 : 56 + p.life * 20, col = p.s === 0 ? `hsla(0,0%,${L + 8}%,` : `hsla(${p.h},${p.s}%,${L}%,`, n = p.tr.length / 2;
    for(let i = 1; i < n; i++){ const k = i / n; cx.strokeStyle = col + (a * k) + ')'; cx.lineWidth = p.sz * (.4 + .6 * k); cx.beginPath(); cx.moveTo(p.tr[i * 2 - 2], p.tr[i * 2 - 1]); cx.lineTo(p.tr[i * 2], p.tr[i * 2 + 1]); cx.stroke(); }
    cx.fillStyle = col + a + ')'; cx.beginPath(); cx.arc(p.x, p.y, p.sz * .9, 0, 6.2832); cx.fill(); ref.push(p, a, col); return true; });
  for(let i = 0; i < ref.length; i += 3){ const p = ref[i], a = ref[i + 1] * .3, col = ref[i + 2], my = 2 * hy - p.y; if(my < hy || (g.ph && g.ph.rd && my - hy > g.ph.rd * g.ph.nh * g.s)) continue; const jx = (Math.random() - .5) * 3; cx.fillStyle = col + a + ')'; cx.fillRect(p.x + jx - 1, my - 1 + (my - hy) * .08, 2.2, 3.2 + (my - hy) * .04); }
  cx.globalCompositeOperation = 'source-over'; }
function hbStart(el){ if(!HB.cv || !el.contains(HB.cv)){ const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;z-index:9000'; el.appendChild(cv); HB.cv = cv; HB.cx = cv.getContext('2d'); HB.P = []; HB.R = []; HB.F = []; }
  hbSize(); if(!HB.raf){ HB.last = 0; HB.next = 0; HB.raf = requestAnimationFrame(hbFrame); } }
function hbStop(){ if(HB.raf){ cancelAnimationFrame(HB.raf); HB.raf = 0; } try{ if(HB.cx && HB.cv) HB.cx.clearRect(0, 0, HB.cv.width, HB.cv.height); }catch(e){} }
const hslRgb = h => { const a = .9 * Math.min(.6, 1 - .6) , f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (.6 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return f(0) + ',' + f(8) + ',' + f(4); };
addEventListener('resize', () => { if(HB.raf) hbSize(); });
function usePhoto(el, kind){ const L = kind === 'harbour' ? ['Melbourne.jpg', 'Melbourne.png', 'melbourne.jpg', 'melbourne.png', 'Sydney.png', 'sydney.jpg', 'harbour.jpg'] : ['xmas.jpg', 'XMAS.png', 'lapland.jpg'], br = kind === 'harbour' ? .9 : .5; let i = 0;
  const next = () => { if(i >= L.length) return; const im = new Image(); im.onerror = next; im.onload = () => { if(el.dataset.kind !== kind) return; const sv = el.querySelector('svg'), sl = el.querySelector('.fsSl'); if(sv) sv.style.display = 'none'; if(sl) sl.style.display = 'none';
      const pi = document.createElement('img'); pi.src = im.src; pi.alt = ''; pi.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:' + (kind === 'harbour' ? '60%' : '50%') + ' 100%;filter:brightness(' + br + ') saturate(1.05)'; el.insertBefore(pi, el.firstChild);
      if(kind === 'harbour'){ const mel = /melbourne/i.test(im.src); HB.photo = {nw: im.naturalWidth, nh: im.naturalHeight, hor: mel ? .935 : .69, top: mel ? .06 : .05, bot: mel ? .34 : .45}; if(HB.raf) hbSize(); } }; im.src = FBASE + 'festive/' + L[i++]; }; next(); }
function sceneOn(kind, fire){ let el = document.getElementById('ttmScene'); document.documentElement.classList.toggle('ttmbg', kind === 'ttm'); document.documentElement.classList.toggle('ttmday', kind === 'ttm' && bgMode() === 'day');
  if(!kind){ if(el) el.style.display = 'none'; hbStop(); return; }
  if(!document.getElementById('ttmSceneCss')){ const st = document.createElement('style'); st.id = 'ttmSceneCss'; st.textContent = 'html.ttmday{--mute:#dcd9d1}html.ttmday body{text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.95),0 0 16px rgba(0,0,0,.7)}html.ttmday .home-strip .hs,html.ttmday .hero .lead{background-color:rgba(10,12,18,.72)}html.ttmday .hero .lead{display:block;width:fit-content;padding:6px 14px;border-radius:12px;color:#ece9e1}html.ttmday .home-strip .hs small{color:#e6e3db}html.ttmbg{--card:rgba(18,18,20,.78);--card2:rgba(24,24,27,.78);--bg2:rgba(16,16,18,.86)}html.ttmbg body{text-shadow:0 1px 3px rgba(0,0,0,.9),0 0 10px rgba(0,0,0,.65)}html.ttmbg button,html.ttmbg input,html.ttmbg select,html.ttmbg textarea,html.ttmbg a,html.ttmbg [class*=card],html.ttmbg [class*=card] *,html.ttmbg [class*=tile],html.ttmbg [class*=tile] *,html.ttmbg [class*=btn],html.ttmbg [class*=pill],html.ttmbg [class*=chip]{text-shadow:none}html.ttmbg .wrap>h2,html.ttmbg .wrap>h3{background:linear-gradient(90deg,rgba(8,8,10,.78),rgba(8,8,10,0));padding:6px 12px;border-radius:8px;display:inline-block}#ttmScene .bgi{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:80% 0}#ttmScene .bgo{position:absolute;inset:0;background:linear-gradient(rgba(11,11,12,.48),rgba(11,11,12,.76))}#ttmScene.day .bgo{background:linear-gradient(rgba(8,16,32,.36),rgba(8,14,28,.68))}#ttmScene.day .bgi{object-position:72% 0}#ttmScene{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background:#02050c}#ttmScene .fsSl{position:absolute;top:7%;left:0;width:min(36vw,460px);min-width:240px;animation:fsFly 46s linear infinite;animation-delay:6s;opacity:0;pointer-events:none}@keyframes fsFly{0%{transform:translate(-110%,40px) rotate(4deg);opacity:0}4%{opacity:.96}50%{transform:translate(290vw,-14px) rotate(-3deg);opacity:.96}56%,100%{transform:translate(330vw,0) rotate(0);opacity:0}}#ttmScene .tl{animation:fsTw 2.2s ease-in-out infinite}#ttmScene .tl1{animation-delay:.3s}#ttmScene .tl2{animation-delay:.8s}#ttmScene .tl3{animation-delay:1.3s}#ttmScene .tl4{animation-delay:1.8s}@keyframes fsTw{0%,100%{opacity:1}50%{opacity:.3}}#ttmScene .fsSmoke{animation:fsSm 9s ease-in-out infinite}@keyframes fsSm{0%,100%{transform:translate(0,0);opacity:1}50%{transform:translate(10px,-12px);opacity:.65}}#ttmScene .fb{animation:fsB 7s ease-out infinite;opacity:0}@keyframes fsB{0%{transform:scale(.12);opacity:0}6%{opacity:1}50%{transform:scale(1);opacity:.9}100%{transform:scale(1.1) translateY(10px);opacity:0}}@media(prefers-reduced-motion:reduce){#ttmScene *{animation:none!important}#ttmScene .fb{opacity:.5!important}}'; document.head.appendChild(st); }
  if(!el){ el = document.createElement('div'); el.id = 'ttmScene'; el.setAttribute('aria-hidden', 'true'); document.body.insertBefore(el, document.body.firstChild); addEventListener('resize', () => fitScene()); }
  const skind = kind === 'ttm' ? 'ttm-' + bgMode() : kind; if(el.dataset.kind !== skind){ el.dataset.kind = skind; el.classList.toggle('day', kind === 'ttm' && bgMode() === 'day'); HB.cv = null; HB.photo = null; HB.raf && hbStop();
    if(kind === 'ttm'){ const bm = bgMode(), dy = bm === 'day', sc = SCN[bm] ? bm : null; el.innerHTML = '<img class="bgi" alt="" src="' + FBASE + (sc ? 'img/bg/ttm-bg-' + sc + '.jpg?v=2' : dy ? 'img/bg/ttm-bg-day.jpg?v=1' : 'img/bg/ttm-bg.jpg?v=2') + '"><div class="bgo"></div>'; HB.photo = dy || sc ? null : BGPH; }
    else { el.innerHTML = kind === 'harbour' ? harbourSvg() : sceneSvg() + '<div class="fsSl">' + sleighSvg() + '</div>'; usePhoto(el, kind); } }
  fitScene(); el.style.display = 'block'; if(kind === 'harbour') hbStart(el); else if(kind === 'ttm' && fire && bgMode() === 'night') hbStart(document.body); else hbStop(); }
function fitScene(){ const el = document.getElementById('ttmScene'), sv = el && el.querySelector('svg'); if(sv) sv.setAttribute('preserveAspectRatio', innerWidth / innerHeight < .95 ? 'xMaxYMax slice' : 'xMidYMax slice'); }

// ----- New Year's Eve message from TTM (bottom-right card, hidden for the day with the x) -----
function nyeMsg(on){ let el = document.getElementById('ttmNyeMsg'); const day = new Date().toISOString().slice(0, 10);
  if(!on || (!FORCE && lsGet('ttm_nye_msg') === day)){ if(el) el.remove(); return; }
  if(el) return;
  if(!document.getElementById('ttmNyeCss')){ const st = document.createElement('style'); st.id = 'ttmNyeCss'; st.textContent = '#ttmNyeMsg{position:fixed;right:14px;bottom:14px;z-index:9002;max-width:370px;width:calc(100vw - 92px);padding:16px 38px 15px 18px;border-radius:16px;color:#e8e6e1;font:14px/1.5 "Segoe UI",system-ui,sans-serif;background:linear-gradient(160deg,rgba(24,20,10,.94),rgba(14,14,16,.94));border:1px solid rgba(232,176,56,.6);box-shadow:0 10px 40px rgba(0,0,0,.6),0 0 34px rgba(232,176,56,.18);animation:nyeIn .8s ease-out}@keyframes nyeIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}#ttmNyeMsg b{display:block;font-size:17px;color:#e8b038;margin-bottom:3px}#ttmNyeMsg small{display:block;margin-top:6px;font-size:11px;letter-spacing:.18em;color:#9a978f}#ttmNyeMsg button{position:absolute;right:8px;top:8px;width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.35);color:#fff;font-size:16px;line-height:1;cursor:pointer}@media(prefers-reduced-motion:reduce){#ttmNyeMsg{animation:none}}'; document.head.appendChild(st); }
  el = document.createElement('div'); el.id = 'ttmNyeMsg'; el.setAttribute('role', 'status');
  el.innerHTML = '<button type="button" aria-label="Close" title="Close">&times;</button><b>🎆 Happy New Year from all of us at TTM</b>Thank you for trading the move with us in 2026. May 2027 be a year of good decisions and good risk management.<small>TRADE THE MOVE</small>';
  el.querySelector('button').onclick = () => { if(!FORCE) lsSet('ttm_nye_msg', day); el.remove(); }; document.body.appendChild(el); }

// ----- one-time Happy New Year welcome for signed-in members -----
const auth = () => { try{ const a = JSON.parse(lsGet(AK) || 'null'); return a && a.access && (!a.exp || a.exp * 1000 > NOW() - 864e5) ? a : null; }catch(e){ return null; } };
const uid = a => { try{ return JSON.parse(atob(a.access.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || 'x'; }catch(e){ return 'x'; } };
let welcomeShown = false;
function welcome(){ if(EV || welcomeShown || document.getElementById('ttmNY')) return; const a = auth(); if(FORCE !== 'ny27'){ if(!a || !welcomeOn()) return; if(lsGet('ttm_ny27_' + uid(a))) return; }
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

// ----- slide switch (top right) to turn the background picture on or off, remembered on this device -----
// keeps the switch below the full-pricing banner, so it never covers its Join button
function placeSw(){ const el = document.getElementById('ttmBgSw'); if(!el) return; const c = document.getElementById('ttmCount'), b = c ? c.getBoundingClientRect().bottom : 0; el.style.top = (b > 0 ? Math.round(b) + 7 : 7) + 'px'; const sb = document.getElementById('ttmSessBar'); if(sb) sb.style.paddingRight = innerWidth <= 1200 && el.offsetWidth ? el.offsetWidth + 14 + 'px' : ''; }   // on phones the session bar makes room for it
addEventListener('scroll', placeSw, {passive: true}); addEventListener('resize', placeSw); setInterval(placeSw, 700);
function bgSwitch(show){ let el = document.getElementById('ttmBgSw');
  if(!show){ if(el) el.remove(); return; }
  const md = EVK ? evSel() : bgMode();
  if(!document.getElementById('ttmBgSwCss')){ const st = document.createElement('style'); st.id = 'ttmBgSwCss'; st.textContent = 'html.ttmbg #ttmCount{background-color:#151213}#ttmBgSw i{font-style:normal}#ttmBgSw b[hidden]{display:none}@media(max-width:700px){#ttmBgSw i{display:none}}body.rm-dock #ttmBgSw{display:none}#ttmBgSw{position:fixed;top:7px;right:8px;z-index:1500;display:flex;align-items:center;gap:4px;padding:3px 4px 3px 9px;border-radius:999px;background:rgba(14,14,16,.82);border:1px solid rgba(232,176,56,.45);color:#e8e6e1;font:600 11px "Segoe UI",system-ui,sans-serif;user-select:none;-webkit-tap-highlight-color:transparent;text-shadow:none}#ttmBgSw span{margin-right:2px}#ttmBgSw select{background:transparent;color:#e8e6e1;border:1px solid rgba(232,176,56,.35);border-radius:999px;font:600 11px inherit;padding:2px 4px;max-width:130px}#ttmBgSw select.on{background:#e8b038;color:#16120a}#ttmBgSw select{color-scheme:dark}#ttmBgSw select option{background:#16161a;color:#f1efe9;text-shadow:none}#ttmBgSw select.on option{background:#16161a;color:#f1efe9}#ttmBgSw b{font-weight:700;padding:3px 8px;border-radius:999px;cursor:pointer;color:#c9ccd3;line-height:1.2}#ttmBgSw b:hover{background:rgba(255,255,255,.08)}#ttmBgSw b.on{background:#e8b038;color:#0b0b0c}@media(max-width:700px){#ttmBgSw span{display:none}#ttmBgSw{padding:3px}#ttmBgSw b{padding:3px 7px}}'; document.head.appendChild(st); }
  if(!el){ el = document.createElement('div'); el.id = 'ttmBgSw'; el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', 'Background picture');
    el.innerHTML = '<span>Background</span><b data-bgm="event" role="radio" tabindex="0" title="Today\'s event picture">★<i> Event</i></b><b data-bgm="night" role="radio" tabindex="0" title="Night picture">☾<i> Night</i></b><b data-bgm="day" role="radio" tabindex="0" title="Day picture">☀<i> Day</i></b><b data-bgm="off" role="radio" tabindex="0" title="No picture">Off</b><select data-bgsc="1" aria-label="More pictures" title="More pictures"><option value="">More…</option>' + Object.keys(SCN).map(k => '<option value="' + k + '">' + SCN[k] + '</option>').join('') + '</select>';
    const pick = ev => { const b = ev.target.closest && ev.target.closest('[data-bgm]'); if(!b) return; if(EVK) evPick(b.dataset.bgm); else bgSet(b.dataset.bgm); apply(); };
    el.onclick = pick; el.onchange = ev => { const t = ev.target; if(!t || !t.dataset || !t.dataset.bgsc || !SCN[t.value]) return; if(EVK) evPick(t.value); else bgSet(t.value); apply(); }; el.onkeydown = ev => { if(ev.key === 'Enter' || ev.key === ' '){ ev.preventDefault(); pick(ev); } };
    document.body.appendChild(el); }
  el.querySelector('[data-bgm=event]').hidden = !EVK;
  el.querySelectorAll('[data-bgm]').forEach(b => { const on = b.dataset.bgm === md; b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }); const ss = el.querySelector('[data-bgsc]'); if(ss){ ss.value = SCN[md] ? md : ''; ss.classList.toggle('on', !!SCN[md]); } el.style.display = location.hash === '#community' ? 'none' : ''; }   // hidden while the full-page community chat is open
// starts, swaps or stops the event scene as the calendar moves on, even while a page stays open. LENS chart pages never show one.
function evTick(m){ const F = window.__ttmFestive, want = onLens ? null : EV ? FORCE : m !== 'off' || lsGet(OFFK) === '1' || FORCE ? null : dueEvent(); if(want === EVK) return;
  if(EVK && F.evStop) F.evStop(); EVK = want; F.ev = null; const old = document.getElementById('ttmFestBtn'); if(old) old.remove(); if(!want) return;
  F.ev = {key: want, preview: EV, mode: bgMode, sel: evSel, get: lsGet, set: lsSet, want: v => { EVP = v; apply(); }}; const es = document.createElement('script'); es.src = FBASE + 'festive-events.js?v=10'; document.head.appendChild(es); }
function apply(){ if(document.getElementById('ttmNY')) return; let m = mode(); if(lsGet(OFFK) === '1' && !FORCE) m = 'off'; if(reduce && !FORCE) m = 'off'; setMode(m); evTick(m); sceneOn(onLens ? null : m === 'snow' ? 'xmas' : bgMode() === 'off' ? null : 'ttm', m === 'nye'); nyeMsg(m === 'nye' && !onLens); bgSwitch(!onLens && m !== 'snow'); if(m !== 'off' || (EVK && !EV) || lsGet(OFFK) === '1') toggleBtn(); else { const b = document.getElementById('ttmFestBtn'); if(b) b.remove(); } }
function start(){
  apply(); if(FORCE === 'ny27') welcome(); else { welcome(); setInterval(() => { apply(); welcome(); }, 4000); } }
if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
