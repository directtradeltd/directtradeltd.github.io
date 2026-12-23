/* v365 — desktop: dialogs open without blocking the footer (footer stays visible and clickable above the dimmed page) */
(function(){if(!window.HTMLDialogElement||!window.matchMedia||!matchMedia('(min-width: 701px)').matches)return;
  HTMLDialogElement.prototype.showModal=function(){if(this.open)return;var d=this;d.classList.add('dt-modal');d.show();
    var bd=document.createElement('div');bd.className='dt-modal-bd';d.parentNode.insertBefore(bd,d);d._dtbd=bd;
    var fin=function(){if(d._dtbd){d._dtbd.remove();d._dtbd=null}d.classList.remove('dt-modal');d.removeEventListener('close',fin)};d.addEventListener('close',fin);
    try{var f=d.querySelector('[autofocus],button,a[href],input,select,textarea');(f||d).focus({preventScroll:true})}catch(e){}};
})();
'use strict';
const menu=document.querySelector('.menu-toggle'),nav=document.querySelector('.nav');
menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu');nav.inert=!open});
if(nav)nav.inert=!nav.classList.contains('open');
document.querySelectorAll('.nav details').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('.nav details').forEach(o=>{if(o!==d)o.open=false})}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.nav details').forEach(d=>d.open=false);if(nav?.classList.contains('open'))menu.click()}});
document.querySelectorAll('.hero video, .leadership-video, .heading-video, .contact-grid .building-stack video.building-shot').forEach(video=>{const control=video.parentElement.querySelector('.video-control');const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;const sync=()=>{if(!control)return;control.classList.toggle('is-playing',!video.paused);control.setAttribute('aria-label',video.paused?'Play video':'Pause video')};video.addEventListener('play',sync);video.addEventListener('pause',sync);control?.addEventListener('click',()=>{if(video.paused)video.play().catch(sync);else video.pause()});if(!reduced)video.play().catch(sync);else sync()});
const dialog=document.querySelector('#membership');
if(dialog){let seen=false;try{seen=sessionStorage.getItem('dt-membership')==='seen'}catch{}if(!seen)dialog.showModal();const close=()=>dialog.close();dialog.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',close));dialog.addEventListener('close',()=>{try{sessionStorage.setItem('dt-membership','seen')}catch{}});dialog.querySelector('a')?.addEventListener('click',()=>{try{sessionStorage.setItem('dt-membership','seen')}catch{}})}
const form=document.querySelector('#contact-form');
if(form){
 const submit=document.querySelector('#form-submit'),note=document.querySelector('#form-note');
 const defaultNote='Submit your enquiry and our team will get back to you shortly.';
 const overlay=document.querySelector('#fax-overlay'),faxStatus=document.querySelector('#fax-status'),retry=document.querySelector('#fax-retry'),done=document.querySelector('#fax-done');
 let sending=false;
 const params=new URLSearchParams(window.location.search);
 if(params.get('sent')==='1'){
  note.textContent='Thank you — your enquiry has been sent successfully.';
  form.reset();
 }else if(params.get('error')==='1'){
  note.textContent='Something went wrong sending your enquiry. Please check the form and try again, or email us directly.';
 }
 const showOverlay=(state,msg)=>{overlay.dataset.state=state;overlay.setAttribute('aria-hidden','false');overlay.classList.add('show');if(msg)faxStatus.textContent=msg};
 const hideOverlay=()=>{overlay.classList.remove('show');overlay.setAttribute('aria-hidden','true')};
 form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(sending)return;
  if(!form.reportValidity())return;
  sending=true;submit.disabled=true;
  showOverlay('sending','Sending to Direct Trade Ltd...');
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),15000);
  try{
   const res=await fetch(form.action,{method:'POST',body:new FormData(form),signal:controller.signal,headers:{'X-Requested-With':'XMLHttpRequest'}});
   clearTimeout(timeout);
   if(!res.ok)throw new Error('bad status');
   overlay.dataset.state='success';
   faxStatus.textContent="Sent successfully — we'll be in touch shortly.";
   sending=false;submit.disabled=false;
   form.reset();note.textContent='Thank you — your enquiry has been sent successfully.';
  }catch(err){
   clearTimeout(timeout);
   overlay.dataset.state='error';
   faxStatus.textContent="Couldn't send your enquiry. Please try again.";
   sending=false;submit.disabled=false;
  }
 });
 retry?.addEventListener('click',hideOverlay);
 done?.addEventListener('click',hideOverlay);
}
// Fit complete market captions using their actual rendered width, without truncation.
const marketCaptions=[...document.querySelectorAll('.market-feature h2,.market-feature p,.market-card h2,.market-intro')];
if(marketCaptions.length){
 const fitMarketCaptions=()=>marketCaptions.forEach(el=>{
  el.style.fontSize='';
  const base=parseFloat(getComputedStyle(el).fontSize),available=el.clientWidth;
  if(available>0&&el.scrollWidth>available)el.style.fontSize=(Math.floor(base*(available-2)/el.scrollWidth*100)/100)+'px';
 });
 const marketResize=new ResizeObserver(fitMarketCaptions);
 document.querySelectorAll('.market-feature,.market-card,.markets-content').forEach(el=>marketResize.observe(el));
 document.fonts.ready.then(fitMarketCaptions);
 fitMarketCaptions();
}
const technologyHeadings=document.querySelectorAll('.motion-heading');
if(technologyHeadings.length&&'IntersectionObserver' in window){
 const revealHeadings=new IntersectionObserver(entries=>entries.forEach(entry=>{
  if(entry.isIntersecting){entry.target.classList.add('is-visible');revealHeadings.unobserve(entry.target)}
 }),{threshold:.25});
 technologyHeadings.forEach(el=>revealHeadings.observe(el));
}


const orgPanel=document.querySelector('#orgchart-panel');
if(orgPanel){
 const backdrop=document.querySelector('#orgchart-backdrop'),closeBtn=document.querySelector('#orgchart-focus-close');
 const focus=()=>{orgPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{orgPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href='/about-us/'});
 
 
}
const wwdPanel=document.querySelector('#wwd-panel');
if(wwdPanel){
 const backdrop=document.querySelector('#wwd-backdrop'),closeBtn=document.querySelector('#wwd-close');
 const focus=()=>{wwdPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{wwdPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href='/'});
 
 
}
const capPanel=document.querySelector('#cap-panel');
if(capPanel){
 const backdrop=document.querySelector('#cap-backdrop'),closeBtn=document.querySelector('#cap-close');
 const focus=()=>{capPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{capPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href='/'});
 
 
}
const afPanel=document.querySelector('#af-panel');
if(afPanel){
 const backdrop=document.querySelector('#af-backdrop'),closeBtn=document.querySelector('#af-close');
 const focus=()=>{afPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{afPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href='/what-we-do/'});
 
 
}
const coPanel=document.querySelector('#co-panel');
if(coPanel){
 const backdrop=document.querySelector('#co-backdrop'),closeBtn=document.querySelector('#co-close');
 const focus=()=>{coPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{coPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href='/'});
 
 
}
const pdfPanel=document.querySelector('#pdf-panel');
if(pdfPanel){
 const backdrop=document.querySelector('#pdf-backdrop'),closeBtn=document.querySelector('#pdf-close');
 const backHref=document.querySelector('.industry-back')?.getAttribute('href')||'/products/#chemical-products';
 const focus=()=>{pdfPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{pdfPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href=backHref});
 
 
}
const spPanel=document.querySelector('#sp-panel');
if(spPanel){
 const backdrop=document.querySelector('#sp-backdrop'),closeBtn=document.querySelector('#sp-close');
 const backHref=document.querySelector('.industry-back')?.getAttribute('href')||'/activity-fields/';
 const focus=()=>{spPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{spPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href=backHref});
 
 
}
const netPanel=document.querySelector('#net-panel');
if(netPanel){
 const backdrop=document.querySelector('#net-backdrop'),closeBtn=document.querySelector('#net-close');
 const backHref=document.querySelector('.industry-back')?.getAttribute('href')||'/activity-fields/';
 const focus=()=>{netPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{netPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href=backHref});
 
 
}
const ciPanel=document.querySelector('#ci-panel');
if(ciPanel){
 const backdrop=document.querySelector('#ci-backdrop'),closeBtn=document.querySelector('#ci-close');
 const backHref=document.querySelector('.industry-back')?.getAttribute('href')||'/about-us/';
 const focus=()=>{ciPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{ciPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href=backHref});
 
 
}
const lmPanel=document.querySelector('#lm-panel');
if(lmPanel){
 const backdrop=document.querySelector('#lm-backdrop'),closeBtn=document.querySelector('#lm-close');
 const focus=()=>{lmPanel.classList.add('is-focused');backdrop.classList.add('show')};
 const unfocus=()=>{lmPanel.classList.remove('is-focused');backdrop.classList.remove('show')};
 requestAnimationFrame(focus);
 closeBtn?.addEventListener('click',()=>{window.location.href='/about-us/'});
 
 
}
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('dragstart',e=>{if(e.target.tagName==='IMG')e.preventDefault()});
/* v347 — site-wide contact window: every link to /contact/ opens the contact page in a window over the current page */
(function(){
  if(window.top!==window||/^\/contact\/?$/.test(location.pathname))return;
  var ov=null,frame=null,pushed=false,closing=false,lastFocus=null,prevTitle=document.title,RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  function css(){if(document.getElementById('dtc-css'))return;var st=document.createElement('style');st.id='dtc-css';st.textContent=
    '.dtc{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:24px}.dtc[hidden]{display:none}'+
    '.dtc-bd{position:absolute;inset:0;background:rgba(3,14,26,.6);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}'+
    '.dtc-p{position:relative;height:min(640px,calc(82svh));width:min(1180px,100%,calc(min(640px,82svh) * 1.62));border-radius:18px;overflow:hidden;border:1px solid #39c6ee55;box-shadow:0 30px 80px #000a;background:#071d32}'+
    '.dtc-p iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#071d32}'+
    '.dtc-x{position:absolute;top:14px;right:14px;z-index:2;display:inline-flex;align-items:center;gap:5px;background:#0c2340;color:#fff;border:1px solid #5d9bb566;border-radius:6px;padding:5px 11px;font:600 12px/1.4 Arial,sans-serif;cursor:pointer}.dtc-x:hover{background:#1478bc}.dtc-x:focus-visible{outline:3px solid #ffd400;outline-offset:2px}'+
    'body.dtc-open{overflow:hidden}'+
    '@media(max-width:700px){.dtc{padding:0}.dtc-p{width:100%;height:100%;border-radius:0;border:0}}';document.head.appendChild(st)}
  function build(){css();ov=document.createElement('div');ov.className='dtc';ov.hidden=true;
    ov.innerHTML='<div class="dtc-bd"></div><div class="dtc-p" role="dialog" aria-modal="true" aria-label="Contact Direct Trade"><button type="button" class="dtc-x"><span aria-hidden="true">✕</span> Close</button></div>';
    document.body.appendChild(ov);ov.querySelector('.dtc-x').addEventListener('click',function(){close(false)});
    document.addEventListener('keydown',function(e){if(ov.hidden||e.key!=='Tab')return;if(document.activeElement===ov.querySelector('.dtc-x')&&!e.shiftKey){e.preventDefault();frame&&frame.focus()}})}
  function open(fromLoad,intro){if(!ov)build();lastFocus=document.activeElement;intro=!!intro;
    function selectContactTab(){try{var tab=frame.contentDocument.getElementById(intro?'tab-video':'tab-map');if(tab)tab.click()}catch(e){}}
    if(!frame){frame=document.createElement('iframe');frame.title='Contact form and map';frame.src='/contact/?embed=1'+(intro?'#intro':'');ov.querySelector('.dtc-p').appendChild(frame)}
    frame.onload=selectContactTab;selectContactTab();
    ov.hidden=false;document.body.classList.add('dtc-open');
    if(!fromLoad){try{history.pushState({dtc:1,intro:intro},'',location.pathname+location.search+(intro?'#contact-intro':'#contact'));pushed=true}catch(e){pushed=false}}else{try{history.replaceState({dtc:1,intro:intro},'',location.href)}catch(e){}}document.title='Contact Us | Direct Trade';
    var p=ov.querySelector('.dtc-p');if(!RM&&p.animate){p.animate([{opacity:0,transform:'translateY(18px) scale(.97)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.2,.75,.2,1)'});ov.querySelector('.dtc-bd').animate([{opacity:0},{opacity:1}],{duration:300})}
    ov.querySelector('.dtc-x').focus({preventScroll:true})}
  function close(fromPop){if(!ov||ov.hidden||closing)return;closing=true;if(pushed&&!fromPop){pushed=false;try{history.back()}catch(e){}}else{pushed=false;if(!fromPop){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}}document.title=prevTitle;
    var p=ov.querySelector('.dtc-p'),done=false;setTimeout(function(){fin()},350);function fin(){if(done)return;done=true;ov.hidden=true;closing=false;document.body.classList.remove('dtc-open');if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
    if(!RM&&p.animate){var a=p.animate([{opacity:1},{opacity:0,transform:'scale(.97)'}],{duration:220,fill:'forwards'});a.onfinish=function(){fin();a.cancel()}}else fin()}
  window.addEventListener('popstate',function(e){if(ov&&!ov.hidden&&!(e.state&&e.state.dtc))close(true);else if((!ov||ov.hidden)&&e.state&&e.state.dtc)open(true,e.state.intro)});
  if(location.hash==='#contact'||location.hash==='#contact-intro'){if(document.readyState==='complete')open(true,location.hash==='#contact-intro');else window.addEventListener('load',function(){open(true,location.hash==='#contact-intro')})}
  document.addEventListener('click',function(e){if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
    var h=a.getAttribute('href');if(!/^(https:\/\/direct-trade\.com\.tr)?\/contact\/?(#.*)?$/.test(h))return;if(a.target==='_blank')return;
    e.preventDefault();var nav=document.getElementById('navigation'),tg=document.querySelector('.menu-toggle');if(nav&&tg&&tg.getAttribute('aria-expanded')==='true')tg.click();open(false,/#intro$/.test(h)||/Discuss\s+Your\s+Requirements/i.test(a.textContent))},true);
})();

/* v488 — "← Site Map": one rule for every page entered from a Site Map link (only then).
   Rule: exactly one back control is on top and it leads to /sitemap/.
   B) panel / modal pages: link injected into the panel (or the panel's own back link is retargeted);
   A) pages whose own back link is on top (hubs, product lists, Loading & Unloading): that link is retargeted.
   The "entered from the Site Map" flag lives in history.state, so a reload keeps it; other pages never see it. */
(function(){
  var q=new URLSearchParams(location.search),ss=null;try{ss=window.sessionStorage}catch(e){}
  var nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0]||{}).type,K0='dtSm:'+location.pathname+location.search+location.hash;
  var fromSm=q.get('sm')==='1',kept=(history.state&&history.state.dtSm)||((nav==='reload'||nav==='back_forward')&&ss&&ss.getItem(K0)==='1');
  if(!fromSm&&!kept){try{if(ss&&nav!=='reload'&&nav!=='back_forward')ss.removeItem(K0)}catch(e){}return}
  q.delete('sm');var rest=q.toString(),clean=location.pathname+(rest?'?'+rest:'')+location.hash;
  try{history.replaceState(Object.assign({},history.state,{dtSm:1}),'',clean)}catch(e){}
  /* other scripts rewrite history.state and the URL (e.g. leaf pages open inside their hub), so the flag is also
     stored under the URL the page has when it is left; reload / back-forward to that same URL restores it */
  addEventListener('pagehide',function(){try{if(ss)ss.setItem('dtSm:'+location.pathname+location.search+location.hash,'1')}catch(e){}});
  var st=document.createElement('style');st.textContent='.sm-back-link{display:inline-flex;align-items:center;gap:6px;font:600 13px/1.4 Arial,sans-serif;color:#8fd3ff!important;text-decoration:none!important;white-space:nowrap}.sm-back-link:hover{color:#fff!important}.sm-back-link:focus-visible{outline:3px solid #ffd400;outline-offset:2px}'+
    '.sm-back-link.in-panel{position:absolute;top:16px;left:20px;z-index:6;background:#0c2340;color:#fff!important;border:1px solid #5d9bb566;border-radius:6px;padding:5px 11px;font-size:12px}.sm-back-link.in-panel:hover{background:#1478bc}'+
    '.sm-back-link.in-amo{margin-right:auto}.sm-back-link.in-cat{display:inline-flex;margin:0 0 6px;color:#1478bc!important}.sm-back-link.in-cat:hover{color:#0c2340!important}';document.head.appendChild(st);
  function link(cls){var a=document.createElement('a');a.className='sm-back-link '+cls;a.href='/sitemap/';a.innerHTML='<span aria-hidden="true">←</span> Site Map';return a}
  function retarget(a){a.setAttribute('href','/sitemap/');var t=a.querySelector('span:not([aria-hidden])')||a.querySelector('span:last-child');if(t)t.textContent='Site Map';else a.textContent='← Site Map';a.classList.add('sm-back-link-retargeted')}
  function inject(){
    var amo=document.querySelector('.amo:not([hidden]) .amo-head');if(amo){var l=link('in-amo');amo.insertBefore(l,amo.firstChild);var box=amo.closest('.amo');new MutationObserver(function(){if(box.hidden&&l.parentNode)l.remove()}).observe(box,{attributes:true,attributeFilter:['hidden']});return true}
    var cat=document.querySelector('dialog.catalog-modal[open] .modal-bar > div');if(cat){cat.insertBefore(link('in-cat'),cat.firstChild);return true}
    var back=document.querySelector('#companies-dialog[open] .cd-back, .is-focused .af-back, .is-focused .net-back, .is-focused .sp-back, .is-focused .lm-back');if(back){retarget(back);return true}
    var ab=document.querySelector('.is-focused .ab-head');if(ab){ab.insertBefore(link('in-amo'),ab.firstChild);return true}
    var panel=document.querySelector('[class*="-panel"].is-focused');if(panel){panel.insertBefore(link('in-panel'),panel.firstChild);return true}
    return false}
  function nativeBack(){var l=document.querySelectorAll('a.back-link:not(.sm-back-link)'),i,a,r,t;
    for(i=0;i<l.length;i++){a=l[i];r=a.getBoundingClientRect();if(r.width<2||r.height<2)continue;
      t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);if(t&&(t===a||a.contains(t)))return a}return null}
  function retargetNative(a){a.setAttribute('href','/sitemap/');var n=a.childNodes,i,done=false;
    for(i=n.length-1;i>=0;i--){if(n[i].nodeType===3&&n[i].nodeValue.trim()){n[i].nodeValue='Site Map';done=true;break}}
    if(!done){var s=a.querySelector('span:not([aria-hidden])');if(s){s.textContent='Site Map';done=true}}
    if(!done)a.appendChild(document.createTextNode('Site Map'));a.classList.add('sm-back-link-retargeted')}
  /* panels open within ~300 ms of landing; if none did by then, the page's own back link is the one on top */
  var t0=Date.now();(function poll(){if(inject())return;var el=Date.now()-t0;
    if(el>=900&&document.readyState==='complete'){var nb=nativeBack();if(nb){retargetNative(nb);return}}
    if(el>7000)return;setTimeout(poll,150)})();
})();

/* v375 — desktop: panel windows (and the companies list) always fit their space; if content would overflow
   (short screens, an added "← Site Map" link, a resized window) the window's content scales down proportionally */
(function(){if(!window.matchMedia)return;var DESK=matchMedia('(min-width: 701px)');
  function targets(){return [].slice.call(document.querySelectorAll('[class*="-panel"].is-focused:not(.lm-panel):not(.sp-panel):not(.net-panel):not(.af-panel), dialog#companies-dialog[open]'))}
  function kids(P){return [].slice.call(P.children).filter(function(c){var p=getComputedStyle(c).position;return p!=='absolute'&&p!=='fixed'})}
  function setZ(P,k){kids(P).forEach(function(c){c.style.zoom=k===1?'':k.toFixed(3)})}
  function over(P){return P.scrollHeight>P.clientHeight+2}
  function fitOne(P){setZ(P,1);if(!DESK.matches||!over(P))return;
    var lo=.5,hi=1,best=lo;for(var n=0;n<12;n++){var mid=(lo+hi)/2;setZ(P,mid);if(!over(P)){best=mid;lo=mid}else hi=mid}setZ(P,best)}
  var RO=window.ResizeObserver?new ResizeObserver(function(){later()}):null,seen=new WeakSet();
  function watch(P){if(!RO||seen.has(P))return;seen.add(P);kids(P).forEach(function(c){RO.observe(c)});[].forEach.call(P.querySelectorAll('img'),function(i){if(!i.complete)i.addEventListener('load',later,{once:true})})}
  var busy=false,t=0;function run(){busy=true;targets().forEach(function(P){watch(P);fitOne(P)});setTimeout(function(){busy=false},50)}
  function later(){if(busy||t)return;t=setTimeout(function(){t=0;run()},90)}
  addEventListener('resize',later);if(document.readyState==='complete')later();else addEventListener('load',later);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(later);
  new MutationObserver(later).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class','open']});
})();
