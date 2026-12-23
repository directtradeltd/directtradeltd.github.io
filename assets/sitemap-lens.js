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
