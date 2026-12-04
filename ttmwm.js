/* TTM watermark: puts the faint TTM logo in the middle of every chart canvas on the page, so shared screenshots carry it.
   Canvases that draw their own watermark (the main chart, #tcCv) are skipped, and so are small sparklines. */
(function(){
  const SRC = (document.currentScript && document.currentScript.src) ? new URL('img/logo0.png', document.currentScript.src).href : '../img/logo0.png';
  const MINW = 240, MINH = 130, OPA = .1;
  let timer = 0;
  function fit(c){
    const w = c.__wm; if(!w) return;
    if(!c.isConnected || !c.offsetWidth || !c.offsetHeight || c.offsetWidth < MINW || c.offsetHeight < MINH){ w.style.display = 'none'; return; }
    const lw = Math.round(Math.min(Math.max(c.offsetWidth * .3, 110), 300));
    w.style.cssText = 'position:absolute;pointer-events:none;user-select:none;z-index:2;opacity:' + OPA + ';width:' + lw + 'px;height:auto;left:' + Math.round(c.offsetLeft + c.offsetWidth / 2) + 'px;top:' + Math.round(c.offsetTop + c.offsetHeight / 2) + 'px;transform:translate(-50%,-50%)';
  }
  function add(c){
    if(c.__wm && c.__wm.isConnected){ fit(c); return; }
    if(c.id === 'tcCv' || c.dataset.nowm != null || !c.parentNode) return;
    if(c.offsetWidth < MINW || c.offsetHeight < MINH) return;
    const p = c.parentNode; if(getComputedStyle(p).position === 'static') p.style.position = 'relative';
    const w = new Image(); w.src = SRC; w.alt = ''; w.setAttribute('aria-hidden', 'true'); w.draggable = false; w.className = 'ttm-wm'; c.__wm = w;
    p.insertBefore(w, c.nextSibling); fit(c);
    if(window.ResizeObserver){ try{ new ResizeObserver(() => fit(c)).observe(c); }catch(e){} }
  }
  function scan(){ timer = 0; document.querySelectorAll('canvas').forEach(c => { try{ add(c); }catch(e){} }); }
  function later(){ if(!timer) timer = setTimeout(scan, 250); }
  function start(){ scan(); try{ new MutationObserver(later).observe(document.body, {childList: true, subtree: true}); }catch(e){} window.addEventListener('resize', later); setInterval(scan, 3000); }
  if(document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
