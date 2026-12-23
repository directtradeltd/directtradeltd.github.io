/* Direct Trade — Products page: playing-card fan, two decks, auto presentation (v331 — homepage) */
(function(){
  var st=document.querySelector('.pf');if(!st)return;
  var STEP=5000,RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,MOB=matchMedia('(max-width: 700px)');
  var DECKS=[{name:'Products',title:'Find the right product for your process.',btn:'Explore products →'},{name:'Business Activities',title:'From product supply to process support.',btn:'Explore activity →'}];
  var all=[].slice.call(st.querySelectorAll('.pf-card')),tabs=[].slice.call(st.querySelectorAll('.pf-decks button')),det=st.querySelector('.pf-detail'),prog=st.querySelector('.pf-prog'),title=st.querySelector('.pf-title'),count=st.querySelector('.pf-count');
  var di=0,ci=0,cards=[],timer=null,visible=true,running=false,tStart=0,tDur=STEP,tLeft=STEP,holds={hv:false,ov:false};
  function held(){return holds.hv||holds.ov}
  function pad(n){return (n<10?'0':'')+n}
  function esc(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML}
  function setH(){var top=parseFloat(getComputedStyle(st).getPropertyValue('--top'))||0;st.style.setProperty('--h',(st.clientHeight-top)+'px')}
  function deckCards(i){return all.filter(function(c){return +c.dataset.deck===i})}
  function fan(){var n=cards.length,H=st.clientHeight,step=n>6?7.5:11;cards.forEach(function(c,j){var off=j-(n-1)/2,on=j===ci;
    c.style.transform='translateY('+(on?-0.23*H:0)+'px) rotate('+(on?off*2:off*step)+'deg) scale('+(on?1.06:1)+')';c.style.zIndex=on?50:10+j;c.style.filter=on?'none':'brightness(.8)';c.classList.toggle('on',on);c.style.opacity='1'})}
  function detail(){var c=cards[ci],D=DECKS[di],tags=[];try{tags=JSON.parse(c.dataset.tags)}catch(e){}
    det.innerHTML='<img class="pf-swap" src="'+c.dataset.img+'" alt=""><div class="pf-db pf-swap"><p class="pf-eye" style="margin:0">'+D.name.toUpperCase()+' · '+pad(ci+1)+' / '+pad(cards.length)+'</p><h3>'+esc(c.querySelector('b').textContent)+'</h3><p class="pf-d">'+esc(c.dataset.desc)+'</p><div class="pf-chips">'+tags.map(function(t){return '<span>'+esc(t)+'</span>'}).join('')+'</div><a class="pf-go" href="'+c.getAttribute('href')+'">'+D.btn+'</a></div>';
    count.innerHTML='<b>'+pad(ci+1)+'</b> / '+pad(cards.length)}
  /* v469: one timer. Every card shows for exactly STEP ms (deck loop = cards x STEP). Any click restarts the full STEP.
     The timer pauses (and later continues from where it stopped) while a mouse is over the fan or the right panel, or while the overlay is open. */
  function run(){var f=(tDur-tLeft)/tDur*100;prog.style.transition='none';prog.style.width=f+'%';void prog.offsetWidth;prog.style.transition='width '+tLeft+'ms linear';prog.style.width='100%';tStart=Date.now();running=true;timer=setTimeout(advance,tLeft)}
  function pause(){if(!running)return;clearTimeout(timer);running=false;tLeft=Math.max(0,tLeft-(Date.now()-tStart));prog.style.transition='none';prog.style.width=((tDur-tLeft)/tDur*100)+'%'}
  function resume(){if(running||RM||MOB.matches||!visible||held())return;run()}
  function schedule(ms){clearTimeout(timer);running=false;tDur=tLeft=ms;prog.style.transition='none';prog.style.width='0';void prog.offsetWidth;if(RM||MOB.matches||!visible||held())return;run()}
  function show(k,manual){var n=cards.length;ci=(k+n)%n;if(!MOB.matches){fan();detail()}schedule(STEP)}
  function advance(){running=false;show(ci+1,false)}  /* v411: the fan loops inside the open tab; Products <-> Business Activities only on click */
  function mark(){title.textContent=DECKS[di].title;var dk=st.querySelector('.pf-decks');if(dk)dk.setAttribute('data-i',di);tabs.forEach(function(b,i){b.classList.toggle('on',i===di);b.setAttribute('aria-selected',String(i===di))});
    all.forEach(function(c){c.hidden=+c.dataset.deck!==di})}
  function setDeck(i,manual){var H=st.clientHeight;
    if(MOB.matches){di=i;cards=deckCards(di);ci=0;mark();var f=st.querySelector('.pf-fan');if(f)f.scrollLeft=0;return}
    cards.forEach(function(c){c.style.transform='translateY('+H+'px)';c.style.opacity='0'});
    setTimeout(function(){di=i;cards=deckCards(di);mark();cards.forEach(function(c){c.style.transition='none';c.style.transform='translateY('+H+'px)'});void st.offsetWidth;cards.forEach(function(c){c.style.transition=''});
      requestAnimationFrame(function(){requestAnimationFrame(function(){show(0,manual)})})},RM?0:420)}
  all.forEach(function(c){c.addEventListener('click',function(e){if(MOB.matches)return;var j=cards.indexOf(c);if(j!==ci){e.preventDefault();show(j,true)}})});
  tabs.forEach(function(b,i){b.addEventListener('click',function(){if(i!==di)setDeck(i,true);else show(0,true)})});
  st.querySelector('.pf-prev').addEventListener('click',function(){show(ci-1,true)});st.querySelector('.pf-next').addEventListener('click',function(){show(ci+1,true)});
  if('IntersectionObserver' in window)new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible)resume();else pause()}).observe(st);
  document.addEventListener('visibilitychange',function(){if(document.hidden)pause();else resume()});
  [st.querySelector('.pf-fan'),det].forEach(function(el){if(!el)return;
    el.addEventListener('pointerenter',function(e){if(e.pointerType!=='mouse')return;holds.hv=true;pause()});
    el.addEventListener('pointerleave',function(e){if(e.pointerType!=='mouse')return;holds.hv=false;resume()})});
  new MutationObserver(function(){var o=document.body.classList.contains('amo-open');if(o===holds.ov)return;holds.ov=o;if(o)pause();else schedule(STEP)}).observe(document.body,{attributes:true,attributeFilter:['class']});
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(function(){setH();if(!MOB.matches){fan()}},120)});
  MOB.addEventListener&&MOB.addEventListener('change',function(){setDeck(di,false)});
  function fromHash(){return (location.hash==='#activities'||/^#(amine-gas-treating|process-eng---tech|product-supply|technical-services|warehousing-services)$/.test(location.hash))?1:0}
  window.addEventListener('hashchange',function(){if(location.hash!=='#products'&&location.hash!=='#activities')return;var d=fromHash();if(d!==di)setDeck(d,true);if(location.hash==='#products'||location.hash==='#activities')st.scrollIntoView({block:'nearest'})});
  setH();di=fromHash();cards=deckCards(di);mark();requestAnimationFrame(function(){requestAnimationFrame(function(){show(0,location.hash==='#products'||location.hash==='#activities')})});
})();
/* v343 — Business Activities: "Explore activity" opens the activity as a window over the fan (same design as technology windows) */
(function(){
  var st=document.querySelector('.pf');if(!st)return;
  var MOB=matchMedia('(max-width: 700px)'),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ov=null,depth=0,base0=false,closing=false,curUrl='',cache={},heroSrc='',cur=null,lastFocus=null,homeTitle=document.title;
  /* v473: Product Supply "Learn more" links open these pages as a window in place (same window design, no page change) */
  var NEST={'/products/#chemical-products':{name:'Chemical Products',hero:'/assets/products/ucarsol.webp'},'/products/#catalysts-and-adsorbers':{name:'Catalysts & Adsorbents',hero:'/assets/catalysts/hero.webp'},'/products/#equipment':{name:'Process Equipment',hero:'/assets/equipment/hero.webp'}};
  function nestCard(href){var n=NEST[href];if(!n)return null;var a=document.createElement('a');a.setAttribute('href',href);a.dataset.img=n.hero;a.innerHTML='<b></b>';a.querySelector('b').textContent=n.name;return a}
  function cardFor(href){return [].filter.call(st.querySelectorAll('.pf-card'),function(c){return c.getAttribute('href')===href})[0]||nestCard(href)}
  function isActivity(href){return /^\/(amine-gas-treating|process-eng---tech|product-supply|technical-services|warehousing-services)\/$/.test(href||'')||/^\/products\/#[a-z0-9-]+$/.test(href||'')}  /* v409: product categories too */
  function slug(url){return url.includes('#') ? url.split('#')[1] : url.split('/').filter(Boolean).pop()}
  function build(){ov=document.createElement('div');ov.className='amo';ov.hidden=true;
    ov.innerHTML='<div class="amo-bd"></div><div class="amo-p amo-p--items" role="dialog" aria-modal="true" aria-labelledby="pfo-title"><div class="amo-img"></div><div class="amo-b"><div class="amo-head"><span class="am-pill" hidden></span><button type="button" class="amo-close"><span aria-hidden="true">✕</span> Close</button></div><h2 id="pfo-title"></h2><div class="dc-sub"><span>Hover or select an item to preview it.</span><span class="dc-cnt"></span></div><div class="amo-body"></div></div></div>';
    document.body.appendChild(ov);ov.querySelector('.amo-close').addEventListener('click',function(){close(false)});
     ov.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.amo-links a[href]');if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;var c=nestCard(a.getAttribute('href'));if(!c)return;e.preventDefault();open(c,null,false)});
    document.addEventListener('keydown',function(e){if(ov.hidden||e.key!=='Tab')return;var f=ov.querySelectorAll('a[href],button,li[tabindex]');if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}})}
  function load(url){if(cache[url])return Promise.resolve(cache[url]);
    var template = document.getElementById('overlay-' + slug(url));
    if (template) return Promise.resolve().then(function(){return parseContent(template.content, url)});
    return fetch(url,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){
      return parseContent(new DOMParser().parseFromString(h,'text/html'), url);
    })}
  function parseContent(d, url){
      var secs=d.querySelectorAll('.activity-section');
      if(!secs.length){var rows=d.querySelectorAll('.product-rows .product-row');if(rows.length){var oc={intro:'',items:[].map.call(rows,function(x){var im=x.querySelector('img'),hh=x.querySelector('h2,h3'),pp=x.querySelector('.desc,p');return {img:im?im.getAttribute('src'):'',name:hh?hh.textContent.trim():'',desc:pp?pp.textContent.trim():'',links:[].map.call(x.querySelectorAll('.models a[href],.models a[data-static-model]'),function(a){return {href:a.getAttribute('href'),text:a.textContent.replace(/[→\u2192]/g,'').trim()}})}})};cache[url]=oc;return oc}
        var ams=d.querySelectorAll('.am-section');if(ams.length){var oa={intro:'',items:[].map.call(ams,function(x){var hh=x.querySelector('h2'),ip=x.querySelector('.am-section-intro'),lis=[].map.call(x.querySelectorAll('li'),function(l){return l.textContent.trim()});return {img:'',name:hh?hh.textContent.trim():'',desc:(ip?ip.textContent.trim()+(lis.length?': ':''):'')+lis.slice(0,4).join(' · ')+(lis.length>4?' …':''),links:[]}})};cache[url]=oa;return oa}
        var ps=d.querySelectorAll('.catalog-section .dt-product,.catalog-section .process-card');if(!ps.length)throw 0;   /* v409: product category page */
        var op={intro:'',items:[].map.call(ps,function(x){var im=x.querySelector('img'),hh=x.querySelector('h3,h2'),p=x.querySelector('.desc,p:not(.product-label)'),lis=[].map.call(x.querySelectorAll('li'),function(l){return l.textContent.trim()});
          var desc=p?p.textContent.trim():(lis.length?lis.slice(0,4).join(' · ')+(lis.length>4?' …':''):'');
          return {img:im?im.getAttribute('src'):(x.getAttribute('data-img')||''),name:hh?hh.textContent.trim():'',desc:desc,links:[].map.call(x.querySelectorAll('.models a[href],.models a[data-static-model],a.enquiry-link[href]'),function(a){return {href:a.getAttribute('href'),text:a.textContent.replace(/[→\u2192]/g,'').trim()}})}})};cache[url]=op;return op}
      var o={intro:'',items:[]};[].forEach.call(secs,function(s,i){var im=s.querySelector('img'),h2=s.querySelector('h2'),p=s.querySelector('p'),lk=s.querySelector('a.section-link-arrow');var it={img:im?im.getAttribute('src'):'',name:h2?h2.textContent.trim():'',desc:p?p.textContent.trim():'',links:lk?[{href:lk.getAttribute('href'),text:'Learn more'}]:[]};
        if(i===0&&!it.desc){o.intro=it.name;o.hero=it.img}else o.items.push(it)});cache[url]=o;return o}
  function swap(it,li){var box=ov.querySelector('.amo-img');var src=it?(it.img||heroSrc):heroSrc;  /* v411: never an empty big image */if(cur===src)return;cur=src;var ls=box.querySelectorAll('.amo-l'),on=box.querySelector('.amo-l.on'),off=ls[0]===on?ls[1]:ls[0];off.src=src;off.classList.add('on');on.classList.remove('on');
    var cap=box.querySelector('.amo-cap');if(it){cap.querySelector('b').textContent=it.name;cap.querySelector('span').textContent=it.desc;cap.classList.add('on')}else cap.classList.remove('on');
    [].forEach.call(ov.querySelectorAll('.amo-items li'),function(x){x.classList.toggle('on',x===li)})}
  /* v409: the window always fits - taller lists use more of the screen, then descriptions are shortened, then hidden */
  function fit(){var p=ov.querySelector('.amo-p'),b=ov.querySelector('.amo-b');if(MOB.matches){p.style.height='';return}
    ov.classList.remove('amo-c1','amo-c2','amo-c3');var max=Math.min(720,window.innerHeight-96);
    for(var k=0;k<4;k++){p.style.height='auto';b.style.height='auto';var need=b.scrollHeight+2;if(need<=max||k===3){p.style.height=Math.max(Math.min(need,max),380)+'px';break}ov.classList.add(['amo-c1','amo-c2','amo-c3'][k])}
    b.style.height=''}
  window.addEventListener('resize',function(){if(ov&&!ov.hidden)fit()});
  function open(card,from,fromLoad){if(!ov)build();var nested=!ov.hidden,url=card.getAttribute('href');closing=false;if(!nested)lastFocus=document.activeElement;
    if(nested||!fromLoad){try{depth=nested?depth+1:1;if(!nested)base0=false;history.pushState({pfo:url,i:depth},'',location.pathname+'#'+slug(url))}catch(e){if(!nested){depth=0;base0=true}}}else{base0=true;depth=0;try{history.replaceState(Object.assign({},history.state,{pfo:url,i:0}),'',location.href)}catch(e){}}
    render(card,nested?null:from)}
  function render(card,from){openedAt=Date.now();var url=card.getAttribute('href'),name=card.querySelector('b').textContent;curUrl=url;cur=null;ov.classList.toggle('amo--dc',!!NEST[url]);  /* v474: Download Center look, only for the three Learn more windows */
    heroSrc=card.dataset.img;ov.querySelector('#pfo-title').textContent=name;
    ov.querySelector('.amo-img').innerHTML='<img class="amo-l on" src="'+heroSrc+'" alt=""><img class="amo-l" alt=""><div class="amo-cap"><b></b><span></span></div>';
    ov.querySelector('.amo-body').innerHTML='<p class="amo-load">Loading…</p>';ov.hidden=false;document.body.classList.add('amo-open');ov.querySelector('.amo-p').style.height='';
    document.title=name+' | Direct Trade';
    var p=ov.querySelector('.amo-p');if(!RM&&p.animate&&from){var fr=from.getBoundingClientRect(),pr=p.getBoundingClientRect();p.animate([{transform:'translate('+((fr.left+fr.width/2)-(pr.left+pr.width/2))+'px,'+((fr.top+fr.height/2)-(pr.top+pr.height/2))+'px) scale('+(fr.width/pr.width)+','+(fr.height/pr.height)+')',opacity:.4},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.75,.2,1)'})}
    ov.querySelector('.amo-close').focus({preventScroll:true});
    load(url).then(function(o){if(curUrl!==url||ov.hidden)return;var bx=ov.querySelector('.amo-body');bx.innerHTML=(o.intro?'<p class="amo-d"></p>':'')+'<ul class="amo-items"></ul><a class="amo-cta" href="/contact/#intro">Discuss Your Requirements →</a>';
      if(o.intro)bx.querySelector('.amo-d').textContent=o.intro;
      var cn=ov.querySelector('.dc-cnt');if(cn)cn.textContent=o.items.length+' items';var ul=bx.querySelector('.amo-items');o.items.forEach(function(it){var li=document.createElement('li');li.tabIndex=0;li.innerHTML='<img alt="" loading="lazy"><div><b></b><span></span></div>';li.querySelector('img').src=it.img||heroSrc;li.querySelector('b').textContent=it.name;li.querySelector('span').textContent=it.desc;
        if(it.links&&it.links.length){var lw=document.createElement('p');lw.className='amo-links';it.links.forEach(function(l){var a=document.createElement('a');if(l.href){a.href=l.href;a.textContent=l.text+' →'}else{a.setAttribute('aria-hidden','true');a.style.visibility='hidden';a.textContent=l.text;var spacer=document.createElement('i');spacer.textContent=' →';spacer.setAttribute('aria-hidden','true');spacer.style.cssText='visibility:hidden;font:inherit';a.appendChild(spacer)}lw.appendChild(a)});li.querySelector('div').appendChild(lw)}
        li.addEventListener('mouseenter',function(){swap(it,li)});li.addEventListener('focus',function(){swap(it,li)});li.addEventListener('click',function(){swap(it,li)});ul.appendChild(li)});
      ul.addEventListener('mouseleave',function(){if(!ul.contains(document.activeElement))swap(null)});bx.querySelector('.amo-d')&&(bx.querySelector('.amo-d').style.margin='0 0 12px');fit()})
      .catch(function(){
        if(curUrl!==url||ov.hidden)return;
        if(url.startsWith('/products/#')){
          ov.querySelector('.amo-body').textContent='Unable to load product details.';
          fit();
          return;
        }
        window.location.href=url;
      })}
  function sectionHash(url){return url.startsWith('/products/#') ? '#products' : '#activities'}
  function close(fromPop){if(!ov||ov.hidden)return;if(fromPop){depth=0}else if(depth>0){var n=depth;depth=0;closing=true;setTimeout(function(){closing=false},900);try{history.go(-n)}catch(e){closing=false}}else{try{history.replaceState(null,'',location.pathname+sectionHash(curUrl))}catch(e){}}document.title=homeTitle;
    var p=ov.querySelector('.amo-p');function fin(){ov.hidden=true;document.body.classList.remove('amo-open');if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
    if(!RM&&p.animate){var a=p.animate([{opacity:1},{opacity:0,transform:'scale(.96)'}],{duration:240,fill:'forwards'});a.onfinish=function(){fin();a.cancel()}}else fin()}
  var openedAt=0;window.addEventListener('popstate',function(e){
    if(closing){closing=false;if(base0&&e.state&&e.state.pfo){try{history.replaceState(null,'',location.pathname+sectionHash(e.state.pfo))}catch(x){}}return}
    var s=e.state;
    if(!ov||ov.hidden){if(s&&s.pfo){var card=cardFor(s.pfo);if(card){depth=s.i||0;base0=depth===0;render(card,null)}}return}
    if(s&&s.pfo){depth=s.i||0;if(s.pfo!==curUrl){var c=cardFor(s.pfo);if(c)render(c,null)}return}
    if(Date.now()-openedAt<600)return;close(true)});
  st.addEventListener('click',function(e){var go=e.target.closest&&e.target.closest('.pf-go');if(!go||!isActivity(go.getAttribute('href'))||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault();var card=[].filter.call(st.querySelectorAll('.pf-card'),function(c){return c.getAttribute('href')===go.getAttribute('href')})[0];if(card)open(card,st.querySelector('.pf-detail'))},true);
  (function(){var h=location.hash.slice(1);if(!h)return;var card=[].filter.call(st.querySelectorAll('.pf-card'),function(c){var hr=c.getAttribute('href');return isActivity(hr)&&slug(hr)===h})[0];if(!card){var hr=Object.keys(NEST).filter(function(k){return slug(k)===h})[0];if(hr)card=nestCard(hr)}if(card)setTimeout(function(){open(card,null,true)},700)})();
  /* the activity and product cards themselves open the window (v409: also on desktop) */
  [].forEach.call(st.querySelectorAll('.pf-card'),function(c){if(!isActivity(c.getAttribute('href')))return;c.addEventListener('click',function(e){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();open(c,c)})});  /* v409: desktop cards open the window too */
})();
