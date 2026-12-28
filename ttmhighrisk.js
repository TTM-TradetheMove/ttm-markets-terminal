/* TTM High Risk / High R2R (Crypto terminal, #highrisk). Tiles, ranking, one-page reports and a ladder calculator.
   All coin data lives in highrisk_data.json, which the plan gate (worker.js) only serves to people whose access includes c:highrisk. */
(function(){
  const sec = document.getElementById('highrisk'); if(!sec) return;
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let D = null, busy = false, V = 'score', SEL = null, LIVE = {}, MANUAL = false;
  // sell ladder: RUNGS holds what is typed, in the units chosen (TM: 'x' multiple or '$' price, SM: '%' of coins or '$' cash out)
  const DEFR = [[2, 50], [5, 20], [10, 15]]; let RUNGS = DEFR.map(r => r.slice()), TM = 'x', SM = '%';
  try{ const m = JSON.parse(localStorage.getItem('ttm_hr_units') || '[]'); if(m[0] === '$') TM = '$'; if(m[1] === '$') SM = '$'; }catch(e){}
  const baseP = () => { const v = +$('hrPx').value; return v > 0 ? v : px(coin(SEL)); }, baseA = () => { const v = +$('hrAmt').value; return v > 0 ? v : 100; };
  const norm = () => RUNGS.map(r => { const m = TM === '$' ? r[0] / baseP() : r[0]; return [m, SM === '$' ? (m > 0 ? r[1] / (baseA() * m) * 100 : 0) : r[1]]; });   // always [multiple, % of coins]
  const denorm = l => l.map(r => [TM === '$' ? +(r[0] * baseP()).toPrecision(4) : +r[0].toPrecision(4), SM === '$' ? +(baseA() * r[0] * r[1] / 100).toFixed(2) : +r[1].toFixed(2)]);
  const units = (t, s) => { const n = norm(); TM = t; SM = s; RUNGS = denorm(n); try{ localStorage.setItem('ttm_hr_units', JSON.stringify([TM, SM])); }catch(e){} rungs(); calc(); };
  const nf = (v, d) => v.toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
  const usd = v => (v < 0 ? '-$' : '$') + nf(Math.abs(v), Math.abs(v) < 1000 && Math.abs(v) % 1 > .004 ? 2 : 0);
  const big = v => { const f = (x, u) => '$' + (x >= 100 ? nf(x, 0) : x >= 10 ? nf(x, 1) : nf(x, 2)).replace(/\.0+$/, '') + u; return v >= 1e12 ? f(v / 1e12, 'T') : v >= 1e9 ? f(v / 1e9, 'B') : v >= 1e6 ? f(v / 1e6, 'M') : '$' + nf(v, 0); };
  const pxf = v => !(v > 0) ? '-' : '$' + (v >= 1 ? nf(v, 2) : v.toFixed(Math.min(10, 3 - Math.floor(Math.log10(v)))));
  const xf = m => +m.toPrecision(3) + 'x';
  const raw = c => c.f.reduce((t, v, i) => t + v * D.factors[i].w, 0), score = c => Math.round(raw(c));
  const roomI = () => D.factors.findIndex(x => x.k === 'Room to run');
  const risk = c => { const l = c.f.filter((v, i) => i !== roomI()); return Math.round(100 - l.reduce((a, b) => a + b, 0) / l.length * 10); };
  const grade = r => r >= 70 ? ['Extreme risk', 'r'] : r >= 50 ? ['Very high risk', 'o'] : ['High risk', 'y'], gradeOf = c => c.f ? grade(risk(c)) : ['Extreme risk', 'r'];
  const px = c => LIVE[c.s] || c.px, mcap = c => px(c) * c.circ, fdv = c => px(c) * (c.max || c.circ);
  // the same four meters on every coin, always in this order. [label, value 0-100, word, colour, number shown]
  const lv3 = (v, a, b, w) => v >= a ? [w[0], 'g'] : v >= b ? [w[1], 'y'] : [w[2], 'r'];
  const MT = {
    score: ['Overall', c => { const v = score(c), w = lv3(v, 65, 50, ['Strong', 'Fair', 'Weak']); return [v, w[0], w[1], v + '/100']; }, 'Best overall', 'Best overall first'],
    adopt: ['Adoption', c => { const v = c.f[0], w = lv3(v, 8, 5, ['Strong', 'Some', 'Little']); return [v * 10, w[0], w[1], v + '/10']; }, 'Most adopted', 'Most used and backed first'],
    room: ['Upside', c => { const v = c.f[roomI()], w = lv3(v, 8, 5, ['Big', 'Medium', 'Small']); return [v * 10, w[0], w[1], v + '/10']; }, 'Biggest upside', 'Smallest coins with the most room to grow first'],
    risk: ['Risk', c => { const v = risk(c), g = grade(v); return [v, g[0].replace(' risk', ''), g[1], v + '/100']; }, 'Lowest risk', 'Safest of a risky bunch first. All of these could go to zero']};
  const ranked = () => D.coins.slice().sort((a, b) => (V === 'risk' ? risk(a) - risk(b) : V === 'score' ? 0 : MT[V][1](b)[0] - MT[V][1](a)[0]) || raw(b) - raw(a));
  const meter = (k, c) => { const m = MT[k][1](c); return `<div class="hr-m ${m[2]}${k === V ? ' on' : ''}"><span class="ml">${MT[k][0]}</span><b>${m[1]}</b><span class="bar"><i style="width:${Math.max(4, m[0])}%"></i></span><small>${m[3]}</small></div>`; };
  const all = () => D.coins.concat(D.memes || []);
  const coin = s => all().find(c => c.s === s);
  const adc = t => ({Live: 'g', Early: 'y', Planned: 'y', Backer: 'm', Watch: 'o', Shrinking: 'o', Left: 'r', Missing: 'r'}[t] || 'm');

  // Only the coins in this section, each as a % of the whole portfolio (cash and waiting orders included in the total); everything else is one grey slice. Uses the percentages TTM already publishes.
  const PIEC = ['#e8b038', '#8ab4ff', '#3fb47a', '#e0554d', '#b18cff', '#4fd1c5', '#ff9f68', '#ff7aa8', '#9bd16b'];
  function holdPie(H, title){
    if(!H || !H.items) return '<div class="hp-d"><h3>' + title + '</h3><p class="hr-note">No holdings published yet.</p></div>';
    const mine = all().map((c, i) => ({l: c.s, c: PIEC[i % PIEC.length], p: H.items.filter(o => String(o.a).toUpperCase() === c.s && !(o.lev > 1)).reduce((t, o) => t + (+o.pct || 0), 0)})), held = mine.filter(x => x.p > 0).sort((a, b) => b.p - a.p), none = mine.filter(x => !(x.p > 0)).map(x => x.l), sum = held.reduce((t, x) => t + x.p, 0), L = held.concat([{l: 'Rest of portfolio', p: Math.max(0, 100 - sum), c: '#4a4d57'}]);
    let a = 0; const P = (q, x) => (110 + q * Math.sin(x)).toFixed(2) + ' ' + (110 - q * Math.cos(x)).toFixed(2), seg = L.filter(x => x.p > 0).map(x => { const a0 = a, a1 = Math.min(a + x.p / 100 * 2 * Math.PI, a0 + 2 * Math.PI - 1e-4); a = a1; const b = a1 - a0 > Math.PI ? 1 : 0; return '<path d="M' + P(102, a0) + 'A102 102 0 ' + b + ' 1 ' + P(102, a1) + 'L' + P(62, a1) + 'A62 62 0 ' + b + ' 0 ' + P(62, a0) + 'Z" fill="' + x.c + '" stroke="#17171b" stroke-width="2"><title>' + esc(x.l) + ' ' + x.p.toFixed(1) + '%</title></path>'; }).join('');
    return '<div class="hp-d"><h3>' + title + '</h3><div class="hp-b"><svg viewBox="0 0 220 220" role="img" aria-label="' + esc(title + ': ' + L.map(x => x.l + ' ' + x.p.toFixed(1) + '%').join(', ')) + '">' + seg + '<text x="110" y="104" text-anchor="middle" fill="#a5a29a" font-size="13">High risk</text><text x="110" y="128" text-anchor="middle" fill="#f2f2f4" font-size="22" font-weight="800">' + sum.toFixed(1) + '%</text></svg><ul>' + L.map(x => '<li><i style="background:' + x.c + '"></i><span>' + esc(x.l) + '</span><b>' + x.p.toFixed(1) + '%</b></li>').join('') + '</ul></div>' + (none.length ? '<p class="hr-note" style="margin:8px 0 0">Not held: ' + esc(none.join(', ')) + '</p>' : '') + '</div>';
  }
  const pieCard = l => '<style>.hp-card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:14px 16px}#highrisk .hp-t{margin:0 0 2px;font-size:18px}#highrisk .hp-d h3{margin:0 0 8px;font-size:14px;color:var(--gold)}.hp-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:22px}.hp-b{display:flex;gap:18px;align-items:center;flex-wrap:wrap}.hp-b svg{width:190px;height:190px;flex:none}.hp-b ul{list-style:none;margin:0;padding:0;flex:1;min-width:180px}.hp-b li{display:flex;gap:9px;align-items:center;padding:5px 0;border-bottom:1px solid var(--line);font-size:14px}.hp-b li i{width:12px;height:12px;border-radius:3px;flex:none}.hp-b li span{flex:1}</style><div class="hp-card" style="margin-bottom:18px"><h3 class="hp-t">High-risk coins in the TTM portfolio</h3><p class="hr-note" style="margin:0 0 12px">Only the coins in this section, each as a % of the whole portfolio.</p><div class="hp-g">' + l.join('') + '</div></div>';
  async function pies(tries){
    let h; try{ h = window.ttmHoldings ? await ttmHoldings() : undefined; }catch(e){}
    if(!h || !h.crypto){ if((tries || 0) < 5) setTimeout(() => pies((tries || 0) + 1), 1500); else $('hrPies').innerHTML = '<p class="hr-note">Could not load the holdings. Refresh to try again.</p>'; return; }
    $('hrPies').innerHTML = pieCard([holdPie(h.crypto, 'Spot'), holdPie(h.super, 'Retirement')]);
  }
  function shell(){
    $('hrBody').innerHTML = `<div class="hr-warn"><b>These could go to zero.</b> Only use money you can lose completely. Educational only, not financial advice.</div>
    <div id="hrPies"></div>
    <div class="hr-sort"><span>Show me</span><div class="hr-views" id="hrViews">${Object.keys(MT).map(k => `<button type="button" class="hr-view${k === V ? ' on' : ''}" data-v="${k}" aria-pressed="${k === V}">${MT[k][2]}</button>`).join('')}</div></div>
    <div class="hr-lay"><div><p class="hr-key"><b id="hrNote"></b><span><i class="g"></i>Good <i class="y"></i>Okay <i class="r"></i>Poor &nbsp;·&nbsp; Risk: longer bar is worse</span></p><div class="hr-list" id="hrGrid"></div>
      <h3 class="hr-h3">Memecoins <em>Extreme risk</em></h3><p class="hr-note">Not ranked. There is no product to score, only attention.</p><div class="hr-list" id="hrMeme"></div>
      <details class="hr-how"><summary>How we score them</summary><p><b>Overall</b> adds up six scores out of 10, with adoption counting most. <b>Upside</b> is how small the coin is, counting every token that will exist. <b>Risk</b> is how weak the other five scores are, so a longer bar is worse.</p>
        <div class="hr-scroll"><table class="hr-tb"><thead><tr><th>Factor</th><th>Weight</th>${D.coins.map(c => `<th>${esc(c.s)}</th>`).join('')}</tr></thead><tbody>${D.factors.map((f, i) => `<tr><td><b>${esc(f.k)}</b><small>${esc(f.d)}</small></td><td>×${f.w}</td>${D.coins.map(c => `<td>${c.f[i]}</td>`).join('')}</tr>`).join('')}
        <tr class="tot"><td><b>TTM score</b></td><td>/100</td>${D.coins.map(c => `<td>${score(c)}</td>`).join('')}</tr><tr class="tot"><td><b>Risk</b><small>The same scores turned around, leaving out room to run. 70+ is extreme, 50 to 69 very high, under 50 high.</small></td><td>/100</td>${D.coins.map(c => `<td>${risk(c)}</td>`).join('')}</tr></tbody></table></div>
        <p>Scores are TTM's judgement from public information as at ${esc(D.updated)}. A high score does not mean the price will go up.</p></details></div>
      <aside class="hr-calc" id="hrCalc"></aside></div>`;
    calcShell(); tiles(); calc();
  }
  const row = (c, n) => { const g = gradeOf(c); return `<article class="hr-row${SEL === c.s ? ' sel' : ''}"><div class="hd">${n ? `<span class="rk">${n}</span>` : ''}<div class="id"><button type="button" class="hr-tk" data-chart="${esc(c.s)}" title="Open the ${esc(c.s)} chart"><b>${esc(c.s)}</b><i>Chart</i></button> <span>${esc(c.n)}</span><small>${esc(c.c)}</small></div><div class="sz"><b>${big(mcap(c))}</b><small>10x needs ${big(mcap(c) * 10)}</small></div></div>
      <div class="ms">${c.f ? Object.keys(MT).map(k => meter(k, c)).join('') : c.m.map(m => { const w = lv3(m[1], 7, 5, ['Good', 'Okay', 'Poor']); return `<div class="hr-m ${w[1]}"><span class="ml">${esc(m[0])}</span><b>${w[0]}</b><span class="bar"><i style="width:${m[1] * 10}%"></i></span><small>${m[1]}/10</small></div>`; }).join('')}</div>
      <div class="ft"><p>${esc(c.v)}<small>In place now: <b>${esc(c.live)}</b> · ${pxf(px(c))}${LIVE[c.s] ? ' live' : ', ' + esc(c.pxd.replace(/ \d{4}$/, ''))}</small></p><div class="bt"><button type="button" class="hr-b" data-rep="${esc(c.s)}">Report</button><button type="button" class="hr-b gold" data-calc="${esc(c.s)}">Calculate</button></div></div></article>`; };
  function tiles(){
    $('hrNote').textContent = MT[V][3]; $('hrGrid').innerHTML = ranked().map((c, i) => row(c, i + 1)).join(''); $('hrMeme').innerHTML = (D.memes || []).map(c => row(c, 0)).join('');
  }
  // ---- chart pop-up (chartpro.js). The cursor also reads the multiple from the price now and the market cap that level needs.
  function chart(s){ const c = coin(s); if(!c || !window.ttmChartOpen) return;
    ttmChartOpen({sym: c.s, tf: '1d', title: c.n, beta: false, ref: px(c), hover: (p, last) => [xf(p / last) + ' today\'s price', 'Market cap ' + big(p * c.circ)]}); }
  // ---- calculator
  function calcShell(){
    $('hrCalc').innerHTML = `<h3>Ladder calculator</h3><p class="hr-note">See what you'd take out on the way up, and what you'd lose at zero.</p>
      <div class="hr-f"><label>Coin<select id="hrCoin">${all().map(c => `<option value="${esc(c.s)}">${esc(c.s)} · ${esc(c.n)}</option>`).join('')}</select></label><label>You put in ($)<input id="hrAmt" data-money type="number" inputmode="decimal" min="0" step="any" value="100"></label><label class="w">Buy price ($)<input id="hrPx" type="number" inputmode="decimal" min="0" step="any"></label></div><p class="hr-note" id="hrPxN"></p>
      <h4>Sell on the way up</h4><div class="hr-sws"><div><span>Target in</span><div class="hr-sw" id="hrTM" role="group" aria-label="Target in"><button type="button" data-tm="x">x</button><button type="button" data-tm="$">$ price</button></div></div><div><span>Sell in</span><div class="hr-sw" id="hrSM" role="group" aria-label="Sell in"><button type="button" data-sm="%">%</button><button type="button" data-sm="$">$ value</button></div></div></div><div id="hrRungs"></div><div class="hr-rowb"><button type="button" class="hr-b" id="hrAdd">+ Add a sell</button><button type="button" class="hr-b" id="hrReset">Reset</button></div>
      <div id="hrOut" aria-live="polite"></div>
      <h4>Test a basket</h4><div class="hr-f"><label>Coins, same $ each<input id="hrN" type="number" min="1" max="100" step="1" value="10"></label><label>Go to zero<input id="hrZ" type="number" min="0" max="100" step="1" value="7"></label></div><div id="hrBk"></div>
      <p class="hr-note">Before fees, slippage and tax. In a thin coin the price you get can be well below the price you see.</p>`;
    $('hrCoin').value = SEL; setPx(); RUNGS = denorm(DEFR); rungs();
  }
  function setPx(){ const c = coin(SEL); if(!MANUAL) $('hrPx').value = +px(c).toPrecision(4); $('hrPxN').textContent = MANUAL ? 'Using your own buy price.' : LIVE[c.s] ? 'Live price filled in. Change it to your own buy price.' : 'Price from ' + c.pxd + '. Check it before you use it.'; }
  function rungs(){ sec.querySelectorAll('[data-tm]').forEach(b => { b.classList.toggle('on', b.dataset.tm === TM); b.setAttribute('aria-pressed', b.dataset.tm === TM); }); sec.querySelectorAll('[data-sm]').forEach(b => { b.classList.toggle('on', b.dataset.sm === SM); b.setAttribute('aria-pressed', b.dataset.sm === SM); });
    $('hrRungs').innerHTML = RUNGS.map((r, i) => `<div class="hr-r"><label>At ${TM === '$' ? '$' : ''}<input type="number" inputmode="decimal" min="0" step="any" data-ri="${i}" data-rk="0" value="${r[0]}" aria-label="Sell ${i + 1}: ${TM === '$' ? 'price in dollars' : 'price multiple'}">${TM === '$' ? '' : 'x'}</label><label>sell ${SM === '$' ? '$' : ''}<input type="number" inputmode="decimal" min="0" step="any" ${SM === '$' ? 'data-money ' : ''}data-ri="${i}" data-rk="1" value="${r[1]}" aria-label="Sell ${i + 1}: ${SM === '$' ? 'dollars to take out' : 'percent of the coins you bought'}">${SM === '$' ? '' : '%'}</label><button type="button" data-rx="${i}" aria-label="Remove sell ${i + 1}">×</button></div>`).join(''); }
  function calc(){
    const c = coin(SEL), amt = +$('hrAmt').value, p = +$('hrPx').value, out = $('hrOut'), bk = $('hrBk'), rs = norm().filter(r => r[0] > 0 && r[1] > 0).sort((a, b) => a[0] - b[0]), sold = rs.reduce((t, r) => t + r[1], 0);
    const bad = m => { out.innerHTML = `<p class="hr-err">${m}</p>`; bk.innerHTML = ''; };
    if(!(amt > 0) || !(p > 0)) return bad('Enter an amount and a buy price above zero.');
    if(sold > 100.05) return bad(`Your sells add up to ${+sold.toFixed(1)}% of your coins. Keep them to 100% or less.`);
    if(!rs.length) return bad('Add at least one sell.');
    const tok = amt / p; let run = 0, back = null;
    const rows = rs.map(r => { const cash = amt * r[0] * r[1] / 100; run += cash; if(back == null && run >= amt * .9995) back = r[0]; return {m: r[0], s: r[1], cash, run, net: run - amt, cap: p * r[0] * c.circ}; });
    const left = Math.max(0, 100 - sold), top = rows[rows.length - 1], rr = top.net / amt, ride = left > .05 ? amt * top.m * left / 100 : 0, roi = v => { const p = v / amt * 100; return (p > 0 ? '+' : '') + nf(p, Math.abs(p) < 10 && p % 1 ? 1 : 0) + '%'; }, cl = v => v < -.005 ? 'neg' : v > .005 ? 'pos' : '';
    out.innerHTML = `<div class="hr-sum"><div><span>Coins you get</span><b data-money>${tok >= 1000 ? nf(tok, 0) : +tok.toPrecision(5)}</b></div><div><span>Stake back at</span><b>${back == null ? 'Never' : xf(back)}</b></div><div><span>Most you can lose</span><b class="neg" data-money>${usd(-amt)}</b></div><div><span>Reward to risk</span><b>${rr > 0 ? (+rr.toFixed(2)) + ' : 1' : 'Below zero'}</b></div></div>
      <div class="hr-roi"><span>If every target is hit</span><b class="${cl(top.net)}">${roi(top.net)} ROI</b><p><span data-money>${usd(top.run)}</span> back from <span data-money>${usd(amt)}</span>, ${top.net < -.005 ? `<span data-money>${usd(-top.net)}</span> short of your stake` : `so <span data-money>${usd(top.net)}</span> profit banked`}.</p>${ride ? `<p>Counting the ${+left.toFixed(1)}% still riding: <strong class="${cl(top.net + ride)}">${roi(top.net + ride)}</strong> (<span data-money>${usd(top.run + ride)}</span> in total).</p>` : ''}<small>Best case, not a forecast. Many high-risk coins never get there.</small></div>
      <div class="hr-scroll"><table class="hr-tb"><thead><tr><th>Hits</th><th>Price</th><th>Market cap needed</th><th>Cash out</th><th>If it then goes to zero</th></tr></thead><tbody><tr><td>None</td><td>-</td><td>-</td><td data-money>$0</td><td class="neg" data-money>${usd(-amt)}</td></tr>${rows.map(r => `<tr><td><b>${xf(r.m)}</b></td><td>${pxf(p * r.m)}</td><td>${big(r.cap)}${r.cap >= 1e10 ? '<small class="neg">Big ask</small>' : ''}</td><td><span data-money>${usd(r.cash)}</span><small>${+r.s.toFixed(1)}%</small></td><td class="${r.net < -.005 ? 'neg' : r.net > .005 ? 'pos' : ''}" data-money>${r.net > .005 ? '+' : ''}${usd(r.net)}</td></tr>`).join('')}</tbody></table></div>
      <p class="hr-note">${left > .05 ? `You keep ${+left.toFixed(1)}% riding, worth <span data-money>${usd(amt * top.m * left / 100)}</span> at ${xf(top.m)}. It isn't counted in the reward to risk.` : 'Nothing left riding after the last sell.'} Market cap uses today's circulating supply${c.max && c.max > c.circ * 1.02 ? `. Counting every token, ${xf(top.m)} is ${big(p * top.m * c.max)}` : ''}.</p>`;
    const n = Math.floor(+$('hrN').value), z = Math.floor(+$('hrZ').value);
    if(!(n > 0) || !(z >= 0) || z > n){ bk.innerHTML = '<p class="hr-err">The number that go to zero has to fit inside the number of coins.</p>'; return; }
    bk.innerHTML = `<p class="hr-note"><span data-money>${usd(n * amt)}</span> in total. ${z} go to zero before your first sell, and the other ${n - z} reach:</p><div class="hr-scroll"><table class="hr-tb"><thead><tr><th>The rest hit</th><th>Cash back</th><th>Result</th></tr></thead><tbody>${rows.map(r => { const b = (n - z) * r.run, d = b - n * amt; return `<tr><td><b>${xf(r.m)}</b></td><td data-money>${usd(b)}</td><td class="${d < -.005 ? 'neg' : d > .005 ? 'pos' : ''}">${d > 0 ? '+' : ''}${(d / (n * amt) * 100).toFixed(0)}%</td></tr>`; }).join('')}</tbody></table></div>`;
  }
  // ---- one-page report
  let LASTF = null;
  function report(s){
    const c = coin(s); if(!c) return; const g = gradeOf(c); LASTF = document.activeElement;
    let o = $('hrRep'); if(!o){ o = document.createElement('div'); o.id = 'hrRep'; sec.appendChild(o); }
    o.innerHTML = `<div class="hr-pg ${g[1]}" role="dialog" aria-modal="true" aria-label="${esc(c.n)} high risk report"><div class="hr-top"><img src="../img/logo0.png?v=2" alt="TTM Trade The Move"><button type="button" class="hr-b gold" data-close="1">← Back</button></div>
      <div class="hr-hero"><div><span class="hr-kick">High Risk / High R2R${D.draft ? ' · Team draft' : ''}</span><h2>${esc(c.n)} <span>(${esc(c.s)})</span></h2><p>${esc(c.c)} · as at ${esc(D.updated)}</p><em class="hr-chip">${g[0]}${c.f ? ' · ' + risk(c) + '/100' : ''}</em></div>${c.f ? `<div class="hr-ring"><b>${score(c)}</b><i>Overall /100</i></div>` : ""}</div>
      <h3>TTM verdict</h3><div class="hr-ver">${esc(c.verdict)}</div>
      <div class="hr-sum four"><div><span>Price${LIVE[c.s] ? ' (live)' : ', ' + esc(c.pxd)}</span><b>${pxf(px(c))}</b></div><div><span>Market cap</span><b>${big(mcap(c))}</b></div><div><span>Counting every token</span><b>${c.max ? big(fdv(c)) : 'No cap'}</b></div><div><span>10x needs</span><b>${big(mcap(c) * 10)}</b></div></div><p class="hr-note">${esc(c.supplyNote)}.${c.contract ? ` Contract on ${esc(c.chain)}: <code>${esc(c.contract)}</code>` : ""}</p>
      <h3>Adoption: what's actually in place</h3><div class="hr-ads">${c.ad.map(a => `<div><em class="${adc(a[0])}">${esc(a[0])}</em><p><b>${esc(a[1])}.</b> ${esc(a[2])}</p></div>`).join('')}</div>
      <h3>${c.f ? 'Why it scores what it scores' : 'How it looks as a memecoin'}</h3><div class="hr-bars">${(c.f ? D.factors.map((f, i) => [f.k, c.f[i], c.why[i], '×' + f.w]) : c.m.map(m => [m[0], m[1], m[2], ''])).map(x => `<div><div class="l"><b>${esc(x[0])}</b><span>${x[3]}</span><strong>${x[1]}/10</strong></div><div class="bar"><i style="width:${x[1] * 10}%"></i></div><p>${esc(x[2])}</p></div>`).join('')}</div>
      <div class="hr-two"><div><h3>What could send it up</h3><ul>${c.bull.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>What could sink it</h3><ul>${c.risk.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <h3>How it goes to zero</h3><div class="hr-zero">${esc(c.zero)}</div>
      ${c.links.length ? '<h3>More from TTM</h3>' : ''}<div class="hr-rowb" style="margin-top:14px">${c.links.map(l => `<a class="hr-b" href="${esc(l[1])}" target="_blank" rel="noopener">${esc(l[0])}</a>`).join('')}<button type="button" class="hr-b" data-chart="${esc(c.s)}">Chart</button><button type="button" class="hr-b gold" data-calc="${esc(c.s)}">Open in the calculator</button></div>
      <p class="hr-disc"><b>Educational content only, not financial advice.</b> This is not a recommendation to buy, sell or hold. Scores are TTM's judgement from public information and may change. You can lose everything you put in. Always do your own research.</p><p class="hr-motto">Trade the Move, not the Mood</p></div>`;
    o.classList.add('on'); document.documentElement.style.overflow = 'hidden'; o.scrollTop = 0; o.querySelector('[data-close]').focus();
  }
  function closeRep(){ const o = $('hrRep'); if(!o || !o.classList.contains('on')) return; o.classList.remove('on'); document.documentElement.style.overflow = ''; if(LASTF && document.contains(LASTF)) LASTF.focus(); }
  function pick(s){ const n = norm(); SEL = s; MANUAL = false; closeRep(); $('hrCoin').value = s; setPx(); RUNGS = denorm(n); rungs(); tiles(); calc(); if(window.innerWidth < 1100) $('hrCalc').scrollIntoView({behavior: 'smooth', block: 'start'}); }
  // ---- live prices: Binance first, then Bybit. A price wildly off our snapshot is ignored (same ticker, different coin).
  async function prices(){
    const j = async u => { const r = await fetch(u, {cache: 'no-store'}); if(!r.ok) throw new Error('http'); return r.json(); };
    await Promise.all(all().map(async c => { for(const f of [async () => +(await j(`https://api.binance.com/api/v3/ticker/price?symbol=${c.s}USDT`)).price, async () => +(await j(`https://api.bybit.com/v5/market/tickers?category=spot&symbol=${c.s}USDT`)).result.list[0].lastPrice]){ try{ const v = await f(); if(v > c.px / 50 && v < c.px * 50){ LIVE[c.s] = v; return; } }catch(e){} } }));
    const n = norm(); tiles(); setPx(); if(!MANUAL && TM === '$'){ RUNGS = denorm(n); rungs(); } calc();
  }
  async function open(){
    if(location.hash !== '#highrisk'){ closeRep(); return; }
    if(D || busy) return; busy = true;
    try{ const r = await fetch('../highrisk_data.json'); if(!r.ok) throw new Error(r.status); D = await r.json(); SEL = ranked()[0].s; shell(); pies(); prices(); }
    catch(e){ D = null; $('hrBody').innerHTML = '<p class="hr-note">This section could not load. Sign in with your Pro account and open it again.</p>'; }
    finally{ busy = false; }
  }
  sec.addEventListener('click', ev => { const t = ev.target.closest('[data-v],[data-chart],[data-rep],[data-calc],[data-close],[data-rx],[data-tm],[data-sm],#hrAdd,#hrReset'); if(ev.target.id === 'hrRep') return closeRep(); if(!t) return;
    if(t.dataset.v){ V = t.dataset.v; sec.querySelectorAll('.hr-view').forEach(b => { b.classList.toggle('on', b === t); b.setAttribute('aria-pressed', b === t); }); tiles(); }
    else if(t.dataset.chart) chart(t.dataset.chart); else if(t.dataset.rep) report(t.dataset.rep); else if(t.dataset.calc) pick(t.dataset.calc); else if(t.dataset.close) closeRep();
    else if(t.dataset.tm) units(t.dataset.tm, SM); else if(t.dataset.sm) units(TM, t.dataset.sm);
    else if(t.dataset.rx != null){ RUNGS.splice(+t.dataset.rx, 1); rungs(); calc(); }
    else if(t.id === 'hrAdd'){ const n = norm(), l = n[n.length - 1], u = n.reduce((a, r) => a + r[1], 0); RUNGS.push(denorm([[l && l[0] > 0 ? l[0] * 2 : 2, Math.max(0, Math.min(5, 100 - u))]])[0]); rungs(); calc(); }
    else if(t.id === 'hrReset'){ $('hrAmt').value = 100; $('hrN').value = 10; $('hrZ').value = 7; MANUAL = false; setPx(); RUNGS = denorm(DEFR); rungs(); calc(); } });
  sec.addEventListener('input', ev => { const t = ev.target; if(t.dataset.ri != null) RUNGS[+t.dataset.ri][+t.dataset.rk] = +t.value; if(t.id === 'hrPx'){ MANUAL = true; setPx(); } if(t.id === 'hrCoin') return pick(t.value); if(t.closest('#hrCalc')) calc(); });
  document.addEventListener('keydown', e => { if(e.key === 'Escape' && !document.getElementById('tcp')) closeRep(); });
  window.addEventListener('hashchange', open); open();
})();
