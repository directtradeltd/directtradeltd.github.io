/* Direct Trade — Site Map overlay (v314)
   Footer "Site Map" link opens the site map in front of the current page.
   /sitemap/ stays a normal page for direct visits and search engines. */
(function () {
  'use strict';
  var HREF = '/sitemap/', CSS = '/assets/sitemap-page.css?v=491';
  if (location.pathname === HREF) return;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ov = null, panel, body, closeBtn, open = false, pushed = false, lastFocus = null, savedTitle = document.title, loaded = null;

  function ensureCss() {
    if (document.querySelector('link[data-sm-css]')) return;
    var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = CSS; l.setAttribute('data-sm-css', ''); l.addEventListener('load', fit); document.head.appendChild(l);
  }
  function build() {
    ov = document.createElement('div'); ov.className = 'sm-overlay'; ov.hidden = true;
    ov.innerHTML = '<div class="sm-backdrop"></div><div class="sm-panel" role="dialog" aria-modal="true" aria-labelledby="sm-ov-title">' +
      '<div class="sm-panel-head"><div><p class="sm-label">DIRECT TRADE</p><h2 id="sm-ov-title">Site Map</h2></div>' +
      '<button type="button" class="sm-close"><span aria-hidden="true">✕</span> Close</button></div>' +
      '<div class="sm-panel-body sm-content" data-mol-layout="sides" data-mol-scale=".6" data-mol-alpha=".35"><p class="sm-loading">Loading…</p></div></div>';
    document.body.appendChild(ov);
    panel = ov.querySelector('.sm-panel'); body = ov.querySelector('.sm-panel-body'); closeBtn = ov.querySelector('.sm-close');
    closeBtn.addEventListener('click', function () { close(); });
    /* v372 — clicking outside the window or pressing Esc does nothing (site rule); only Close / Back close it */
    document.addEventListener('keydown', function (e) {
      if (!open) return;
      if (e.key === 'Tab') {
        var f = panel.querySelectorAll('a[href],button'); if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  function load() {
    if (loaded) return loaded;
    var cached = window.DT_SITEMAP_HTML;
    loaded = (cached ? Promise.resolve(cached) : fetch(HREF, { credentials: 'same-origin' }).then(function (r) { if (!r.ok) throw new Error(); return r.text(); }))
      .then(function (html) {
        var doc = new DOMParser().parseFromString(html, 'text/html');
        var grid = doc.querySelector('.sm-grid'); if (!grid) throw new Error();
        return document.adoptNode(grid);
      });
    loaded.catch(function () { loaded = null; });
    return loaded;
  }
  function mountBackground() {
    if (window.DTMoleculeBackground) { window.DTMoleculeBackground(body); return; }
    var src = '/assets/home-intro-anim.js?v=487';
    var script = document.querySelector('script[src="' + src + '"]');
    if (!script) {
      script = document.createElement('script');
      script.src = src;
      script.addEventListener('error', function () { script.remove(); }, { once: true });
      document.head.appendChild(script);
    }
    script.addEventListener('load', function () {
      if (window.DTMoleculeBackground) window.DTMoleculeBackground(body);
    }, { once: true });
  }
  function fit() {
    if (!ov || ov.hidden) return;
    var grid = body.querySelector('.sm-grid');
    if (!grid) return;
    grid.style.zoom = '1';
    var overlayStyle = getComputedStyle(ov);
    var padding = parseFloat(overlayStyle.paddingTop) + parseFloat(overlayStyle.paddingBottom);
    var available = ov.clientHeight - padding;
    var gridHeight = grid.getBoundingClientRect().height;
    var excess = panel.getBoundingClientRect().height - available;
    if (gridHeight > 0 && excess > 0) {
      grid.style.zoom = String(Math.max(.01, (gridHeight - excess - 1) / gridHeight));
    }
  }
  window.addEventListener('resize', fit);
  function circle(from, full) {
    var r = panel.getBoundingClientRect();
    var cx = Math.min(Math.max(from.x - r.left, 0), r.width), cy = Math.min(Math.max(from.y - r.top, 0), r.height);
    var R = full ? Math.ceil(Math.max(Math.hypot(cx, cy), Math.hypot(r.width - cx, cy), Math.hypot(cx, r.height - cy), Math.hypot(r.width - cx, r.height - cy))) : 0;
    return 'circle(' + R + 'px at ' + cx + 'px ' + cy + 'px)';
  }
  var origin = { x: 0, y: 0 };
  function show(link, fromLoad) {
    if (open) return;
    link = link || document.querySelector('a.footer-sitemap') || document.body;
    ensureCss(); if (!ov) build();
    lastFocus = link; open = true;
    var lr = link.getBoundingClientRect(); origin = { x: lr.left + lr.width / 2, y: lr.top + lr.height / 2 };
    document.documentElement.classList.toggle('sm-preserve-gutter', window.innerWidth > document.documentElement.clientWidth);
    ov.hidden = false; document.body.classList.add('sm-open');
    fit();
    savedTitle = document.title; document.title = 'Site Map | Direct Trade';
    if (!fromLoad) { try { history.pushState({ dtSitemap: 1 }, '', location.pathname + location.search + '#sitemap'); pushed = true; } catch (e) { pushed = false; } }
    else { try { history.replaceState({ dtSitemap: 1 }, '', location.href); } catch (e) {} }
    if (!reduce && panel.animate) {
      panel.animate([{ clipPath: circle(origin, false) }, { clipPath: circle(origin, true) }], { duration: 560, easing: 'cubic-bezier(.2,.75,.2,1)' });
      ov.querySelector('.sm-backdrop').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
    }
    closeBtn.focus({ preventScroll: true });
    load().then(function (grid) {
      if (!body.querySelector('.sm-grid')) { body.innerHTML = ''; body.appendChild(grid); }
      fit();
      if (open) mountBackground();
    }).catch(function () { window.location.href = HREF; });
  }
  function close(fromPop) {
    if (!open) return; open = false;
    if (pushed && !fromPop) { pushed = false; try { history.back(); } catch (e) {} } else { pushed = false; if (!fromPop) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} } }
    document.title = savedTitle;
    function fin() { ov.hidden = true; document.body.classList.remove('sm-open'); document.documentElement.classList.remove('sm-preserve-gutter'); if (lastFocus) lastFocus.focus({ preventScroll: true }); }
    if (!reduce && panel.animate) {
      var a = panel.animate([{ clipPath: circle(origin, true) }, { clipPath: circle(origin, false) }], { duration: 420, easing: 'cubic-bezier(.5,0,.75,.2)', fill: 'forwards' });
      var b = ov.querySelector('.sm-backdrop').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' });
      a.onfinish = function () { fin(); a.cancel(); b.cancel(); };
    } else fin();
  }
  window.addEventListener('popstate', function (e) { var mine = e.state && e.state.dtSitemap; if (open && !mine) close(true); else if (!open && mine) show(null, true); });
  if (location.hash === '#sitemap') { var go = function () { show(null, true); }; if (document.readyState === 'complete') go(); else window.addEventListener('load', go); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.footer-sitemap');
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); show(a);
  });
  /* warm up: load the map in the background once the page is idle */
  (window.requestIdleCallback || function (f) { setTimeout(f, 1500); })(function () { if (document.querySelector('a.footer-sitemap')) { ensureCss(); load(); } });
})();

/* v353 — Site Map magnifier: a floating enlarged copy of the link under the pointer; the list itself never moves */
(function(){
  if(!(window.matchMedia&&matchMedia('(hover: hover) and (pointer: fine)').matches))return;
  var lens=null,cur=null,SC=1.25,RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function make(){lens=document.createElement('div');lens.className='sm-link-lens';lens.setAttribute('aria-hidden','true');
    lens.style.cssText='position:fixed;left:0;top:0;z-index:5000;pointer-events:none;white-space:nowrap;border-radius:5px;padding:2px 6px;background:#0c2740;box-shadow:0 0 0 1px #39c6ee88,0 8px 22px rgba(0,0,0,.55);opacity:0;transition:'+(RM?'none':'opacity .14s ease,transform .14s ease')+';transform-origin:left center';
    document.body.appendChild(lens)}
  function show(a){if(!lens)make();cur=a;var r=a.getBoundingClientRect(),cs=getComputedStyle(a);
    lens.textContent=a.textContent.replace(/\s+/g,' ').trim();lens.style.font=cs.font;lens.style.letterSpacing=cs.letterSpacing;lens.style.textTransform=cs.textTransform;
    lens.style.transform='scale(1)';lens.style.opacity='0';
    var w=lens.offsetWidth,h=lens.offsetHeight,vw=document.documentElement.clientWidth,vh=document.documentElement.clientHeight;
    var left=r.left-6,top=r.top+r.height/2-h/2,origin='left center';
    if(left+w*SC>vw-8){left=r.right+6-w;origin='right center'}
    if(left<8){left=8;origin='left center'}
    top=Math.max(8,Math.min(vh-h-8,top));
    lens.style.left=left+'px';lens.style.top=top+'px';lens.style.transformOrigin=origin;
    void lens.offsetWidth;lens.style.opacity='1';lens.style.transform='scale('+SC+')'}
  function hide(){cur=null;if(lens){lens.style.opacity='0';lens.style.transform='scale(1)'}}
  function target(e){var a=e.target.closest&&e.target.closest('.sm-grid a');return a}
  document.addEventListener('mouseover',function(e){var a=target(e);if(a&&a!==cur)show(a);else if(!a&&cur)hide()});
  document.addEventListener('focusin',function(e){var a=target(e);if(a)show(a)});
  document.addEventListener('focusout',function(e){if(target(e))hide()});
  document.addEventListener('scroll',hide,true);window.addEventListener('resize',hide);
})();

/* v353 — links clicked in the Site Map carry a one-time marker so the window they open shows "← Site Map" */
(function(){
  document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.sm-grid a[href^="/"]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    var h=a.getAttribute('href');if(/^\/(contact|sitemap|download-center|document-portal)\//.test(h)||h==='/')return;var i=h.indexOf('#'),path=i<0?h:h.slice(0,i),hash=i<0?'':h.slice(i);
    e.preventDefault();location.href=path+(path.indexOf('?')<0?'?':'&')+'sm=1'+hash});
})();
