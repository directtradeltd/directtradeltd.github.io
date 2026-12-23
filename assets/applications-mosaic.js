/* Direct Trade — Applications mosaic presentation + market overlay (v333) */
(function(){
  var st=document.querySelector('.am');if(!st)return;
  var STEP=3500,HOLD=8000,RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,MOB=matchMedia('(max-width: 700px)');
  var tiles=[].slice.call(st.querySelectorAll('.am-tile')),N=tiles.length,det=st.querySelector('.am-detail'),prog=st.querySelector('.am-prog'),count=st.querySelector('.am-count');
  var i=0,timer=null,visible=true;
  function pad(n){return (n<10?'0':'')+n}
  function esc(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML}
  function chipsHTML(t){var c=[];try{c=JSON.parse(t.dataset.chips||'[]')}catch(e){}if(!c.length)return '';var more=c.length>8?'<span class="am-more">+'+(c.length-8)+' more</span>':'';return '<div class="am-chips">'+c.slice(0,8).map(function(x){return '<span>'+esc(x)+'</span>'}).join('')+more+'</div>'}
  function setH(){var top=parseFloat(getComputedStyle(st).getPropertyValue('--top'))||0;st.style.setProperty('--h',(st.clientHeight-top)+'px')}
  function render(){var t=tiles[i];tiles.forEach(function(x,j){x.classList.toggle('on',j===i)});
    /* v457: soft transition - the new image fades in over the old one with a slow zoom, the old text fades out and the
       new lines glide up one by one. The old image stays underneath until the new one is fully in, so there is no gap. */
    var media=det.querySelector('.am-media'),dbs=det.querySelector('.am-dbs');
    if(!media){det.innerHTML='<div class="am-media"></div><div class="am-dbs"></div>';media=det.querySelector('.am-media');dbs=det.querySelector('.am-dbs')}
    var im=document.createElement('img');im.className='am-l am-in';im.alt='';im.src=t.dataset.img;
    [].forEach.call(media.querySelectorAll('.am-l'),function(o){o.classList.remove('am-in');o.classList.add('am-old')});media.appendChild(im);
    while(media.children.length>2)media.removeChild(media.firstElementChild);
    setTimeout(function(){if(im.parentNode&&im.classList.contains('am-in'))[].forEach.call(media.querySelectorAll('.am-old'),function(o){o.parentNode.removeChild(o)})},1200);
    var db=document.createElement('div');db.className='am-db am-in';
    db.innerHTML='<p class="am-eye" style="margin:0">'+pad(i+1)+' / '+N+'</p>'+(t.dataset.tag?'<span class="am-pill">'+esc(t.dataset.tag)+'</span>':'')+'<h3>'+esc(t.querySelector('.am-t').textContent)+'</h3>'+(t.dataset.desc?'<p class="am-d">'+esc(t.dataset.desc)+'</p>':'')+/* v458: no sub-heading chips in the large panel */'<a class="am-go" href="'+t.getAttribute('href')+'">'+esc(st.dataset.cta||'Explore market →')+'</a>';
    [].forEach.call(dbs.querySelectorAll('.am-db'),function(o){o.classList.remove('am-in');o.classList.add('am-out');o.setAttribute('aria-hidden','true');setTimeout(function(){if(o.parentNode)o.parentNode.removeChild(o)},400)});dbs.appendChild(db);
    count.innerHTML='<b>'+pad(i+1)+'</b> / '+N}
  function schedule(ms){clearTimeout(timer);if(typeof paused!=='undefined'&&paused)return;prog.style.transition='none';prog.style.width='0';void prog.offsetWidth;if(RM||MOB.matches||!visible)return;prog.style.transition='width '+ms+'ms linear';prog.style.width='100%';timer=setTimeout(function(){go(i+1,false)},ms)}
  function go(n,manual){i=(n+N)%N;if(!MOB.matches)render();schedule(manual?HOLD:STEP)}
  var paused=false;
  tiles.forEach(function(t,j){t.addEventListener('click',function(e){if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();if(MOB.matches||j===i){openMarket(t,t);return}go(j,true)})});
  det.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.am-go');if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();openMarket(tiles[i],det)});
  /* ---- market overlay ---- */
  var ov=null,pushed=false,cache={},lastFocus=null,homeTitle=document.title,homeUrl=location.pathname;
  function build(){ov=document.createElement('div');ov.className='amo';ov.hidden=true;
    ov.innerHTML='<div class="amo-bd"></div><div class="amo-p" role="dialog" aria-modal="true" aria-labelledby="amo-title"><div class="amo-img"></div><div class="amo-b"><div class="amo-head"><span class="am-pill"></span><button type="button" class="amo-close"><span aria-hidden="true">✕</span> Close</button></div><h2 id="amo-title"></h2><div class="amo-body"></div></div></div>';
    document.body.appendChild(ov);ov.querySelector('.amo-close').addEventListener('click',function(){closeMarket(false)});
    document.addEventListener('keydown',function(e){if(!ov||ov.hidden||e.key!=='Tab')return;var f=ov.querySelectorAll('a[href],button');if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}})}
  var heroSrc='',cur=null;
  function swap(it,li){var box=ov.querySelector('.amo-img');if(!box)return;var src=it?(it.big||it.img):heroSrc; /* v400: large high-quality image in the big panel */if(cur===src)return;cur=src;
    var ls=box.querySelectorAll('.amo-l'),on=box.querySelector('.amo-l.on'),off=ls[0]===on?ls[1]:ls[0];off.src=src;off.classList.add('on');on.classList.remove('on');
    var cap=box.querySelector('.amo-cap');if(it){cap.querySelector('b').textContent=it.name;cap.querySelector('span').textContent=it.desc;cap.classList.add('on')}else cap.classList.remove('on');
    [].forEach.call(ov.querySelectorAll('.amo-items li'),function(x){x.classList.toggle('on',x===li)})}
  function fitItems(){var p=ov.querySelector('.amo-p'),b=ov.querySelector('.amo-b');if(!p||MOB.matches){if(p)p.style.height='';return}
    p.style.height='auto';b.style.height='auto';var need=b.scrollHeight+2,max=Math.min(504,window.innerHeight-48);p.style.height=Math.max(Math.min(need,max),380)+'px';b.style.height=''}
  window.addEventListener('resize',function(){if(ov&&!ov.hidden&&ov.querySelector('.amo-p--items'))fitItems()});
  function load(url){if(cache[url])return Promise.resolve(cache[url]);
    return fetch(url,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){var d=new DOMParser().parseFromString(h,'text/html'),x=d.querySelector('.industry-detail');
      if(!x){var cs=d.querySelectorAll('.am-card');if(!cs.length)throw 0;var o2={mode:'items',items:[].map.call(cs,function(c){var im=c.querySelector('img');return {img:im?im.getAttribute('src'):'',big:im?(im.getAttribute('data-large')||im.getAttribute('src')):'',name:(c.querySelector('h3')||{}).textContent||'',desc:(c.querySelector('p')||{}).textContent||''}})};cache[url]=o2;return o2}
      var o={img:(x.querySelector('img')||{}).getAttribute?x.querySelector('img').getAttribute('src'):'',desc:(x.querySelector('.industry-description')||{}).textContent||'',sub:(x.querySelector('h2')||{}).textContent||'',items:[].map.call(x.querySelectorAll('li'),function(l){return l.textContent}),cta:x.querySelector('a.btn')};
      o.ctaHref=o.cta?o.cta.getAttribute('href'):'/contact/#intro';o.ctaText=o.cta?o.cta.textContent:'Discuss Your Requirements';cache[url]=o;return o})}
  function openMarket(t,from,fromLoad){if(!ov)build();cur=null;var url=t.getAttribute('href'),name=t.querySelector('.am-t').textContent;lastFocus=document.activeElement;
    clearTimeout(timer);paused=true;prog.style.transition='none';prog.style.width='0';
    var pill=ov.querySelector('.am-pill');pill.textContent=t.dataset.tag;pill.hidden=!t.dataset.tag;ov.querySelector('#amo-title').textContent=name;heroSrc=t.dataset.img;ov.querySelector('.amo-img').innerHTML='<img class="amo-l on" src="'+t.dataset.img+'" alt=""><img class="amo-l" alt=""><div class="amo-cap"><b></b><span></span></div>';
    ov.querySelector('.amo-body').innerHTML='<p class="amo-load">Loading…</p>';
    ov.hidden=false;document.body.classList.add('amo-open');
    if(!fromLoad){try{history.pushState({amo:url},'',location.pathname+'#'+url.replace(/\//g,''));pushed=true}catch(e){pushed=false}}else{try{history.replaceState({amo:url},'',location.pathname+'#'+url.replace(/\//g,''))}catch(e){}}document.title=name+' | Direct Trade';
    var p=ov.querySelector('.amo-p');
    if(!RM&&p.animate&&from){var fr=from.getBoundingClientRect(),pr=p.getBoundingClientRect();var sx=fr.width/pr.width,sy=fr.height/pr.height,dx=(fr.left+fr.width/2)-(pr.left+pr.width/2),dy=(fr.top+fr.height/2)-(pr.top+pr.height/2);
      p.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+sx+','+sy+')',opacity:.4},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.75,.2,1)'});ov.querySelector('.amo-bd').animate([{opacity:0},{opacity:1}],{duration:350})}
    ov.querySelector('.amo-close').focus({preventScroll:true});
    load(url).then(function(o){ov.querySelector('.amo-p').classList.toggle('amo-p--items',o.mode==='items');ov.querySelector('.amo-p').style.height='';if(o.mode==='items'){var bx=ov.querySelector('.amo-body');bx.innerHTML='<ul class="amo-items"></ul><a class="amo-cta" href="/contact/#intro">Discuss Your Requirements →</a>';var ul2=bx.querySelector('.amo-items');o.items.forEach(function(it){var li=document.createElement('li');li.tabIndex=0;li.innerHTML='<img alt="" loading="lazy"><div><b></b><span></span></div>';li.querySelector('img').src=it.img;li.querySelector('b').textContent=it.name;li.querySelector('span').textContent=it.desc;li.addEventListener('mouseenter',function(){swap(it,li)});li.addEventListener('focus',function(){swap(it,li)});li.addEventListener('click',function(){swap(it,li)});ul2.appendChild(li)});ul2.addEventListener('mouseleave',function(){if(!ul2.contains(document.activeElement))swap(null)});fitItems();return}ov.querySelector('.amo-body').innerHTML='<div style="display:flex;flex-direction:column;gap:14px"><p class="amo-d"></p>'+(o.items.length?'<p class="amo-sub"></p><ul class="amo-list"></ul>':'')+'<a class="amo-cta" href="'+o.ctaHref+'"></a></div>';
      var b=ov.querySelector('.amo-body');b.querySelector('.amo-d').textContent=o.desc;if(o.items.length){b.querySelector('.amo-sub').textContent=o.sub;var ul=b.querySelector('.amo-list');o.items.forEach(function(x){var li=document.createElement('li');li.textContent=x;ul.appendChild(li)})}b.querySelector('.amo-cta').textContent=o.ctaText+' →'})
      .catch(function(){window.location.href=url})}
  function closeMarket(fromPop){if(!ov||ov.hidden)return;
    if(pushed&&!fromPop){pushed=false;try{history.back()}catch(e){}}else{pushed=false;if(!fromPop){try{history.replaceState(null,'',location.pathname)}catch(e){}}}document.title=homeTitle;
    var p=ov.querySelector('.amo-p');function fin(){ov.hidden=true;document.body.classList.remove('amo-open');paused=false;if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true});schedule(STEP)}
    if(!RM&&p.animate){var a=p.animate([{opacity:1,transform:'none'},{opacity:0,transform:'scale(.96)'}],{duration:260,fill:'forwards'});var b=ov.querySelector('.amo-bd').animate([{opacity:1},{opacity:0}],{duration:260,fill:'forwards'});a.onfinish=function(){fin();a.cancel();b.cancel()}}else fin()}
  window.addEventListener('popstate',function(e){if(ov&&!ov.hidden&&!(e.state&&e.state.amo))closeMarket(true)});
  st.querySelector('.am-prev').addEventListener('click',function(){go(i-1,true)});st.querySelector('.am-next').addEventListener('click',function(){go(i+1,true)});
  if('IntersectionObserver' in window)new IntersectionObserver(function(en){visible=en[0].isIntersecting;if(visible)schedule(STEP);else clearTimeout(timer)}).observe(st);
  document.addEventListener('visibilitychange',function(){if(document.hidden)clearTimeout(timer);else schedule(STEP)});
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(setH,120)});
  setH();
  var want=(new URLSearchParams(location.search)).get('open'),hit=null;
  if(want){tiles.forEach(function(t,j){if(t.getAttribute('href')===want)hit=j});try{history.replaceState(null,'',location.pathname)}catch(e){}}
  if(hit===null&&location.hash.length>1){var hh='/'+location.hash.slice(1)+'/';tiles.forEach(function(t,j){if(t.getAttribute('href')===hh)hit=j})}
  if(hit!==null){i=hit;if(!MOB.matches)render();count&&(count.innerHTML='<b>'+pad(i+1)+'</b> / '+N);setTimeout(function(){openMarket(tiles[hit],MOB.matches?null:det,true)},60)}else go(0,false);
})();
