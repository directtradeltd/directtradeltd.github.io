/* v441: the port intro's split-flap board has three lines: DIRECT TRADE LTD. HQ, then a random world port -
   official UN/LOCODE + name, and its coordinates - a new port each time the intro plays.
   Coordinates from the UN/LOCODE code list; ports without coordinates there use the port area. */
var DT_PORTS=[['TRMER MERSIN',"36°43'N 34°38'E"],['TRIZM IZMIR',"38°25'N 27°09'E"],['TRIST ISTANBUL',"41°01'N 28°58'E"],['TRAMR AMBARLI',"40°58'N 28°42'E"],['TRGEM GEMLIK',"40°25'N 29°09'E"],['TRISK ISKENDERUN',"36°35'N 36°10'E"],['ROCND CONSTANTA',"44°11'N 28°39'E"],['BGVAR VARNA',"43°12'N 27°55'E"],['GEPTI POTI',"42°09'N 41°40'E"],['GEBUS BATUMI',"41°39'N 41°39'E"],['UAODS ODESA',"46°30'N 30°45'E"],['NLRTM ROTTERDAM',"51°55'N 04°30'E"],['BEANR ANTWERPEN',"51°13'N 04°25'E"],['DEHAM HAMBURG',"53°31'N 09°56'E"],['GRPIR PIRAEUS',"37°56'N 23°37'E"],['ITGOA GENOVA',"44°25'N 08°57'E"],['ESVLC VALENCIA',"39°27'N 00°19'W"],['ESALG ALGECIRAS',"36°08'N 05°26'W"],['PLGDN GDANSK',"54°24'N 18°40'E"],['CNSHG SHANGHAI',"30°38'N 122°04'E"],['CNNBG NINGBO',"29°55'N 121°40'E"],['SGSIN SINGAPORE',"01°17'N 103°51'E"],['KRPUS BUSAN',"35°08'N 129°03'E"],['HKHKG HONG KONG',"22°19'N 114°10'E"],['MYPKG PORT KLANG',"03°00'N 101°24'E"],['USHOU HOUSTON',"29°45'N 95°21'W"],['USNYC NEW YORK',"40°42'N 74°00'W"],['USLAX LOS ANGELES',"34°03'N 118°15'W"],['BRSSZ SANTOS',"23°56'S 46°19'W"]];
/* Direct Trade — homepage: film (A) and presentation (B) loop A → B → A…, 5 s still frame before each; no user control (v359) */
(function(){
  var hv=document.querySelector('.hv');if(!hv)return;
  var root=hv.querySelector('.vb'),vid=hv.querySelector('.hv-video'),MOB=matchMedia('(max-width: 700px)'),RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Keep the three original opening films, including their posters, off mobile networks.
  var films=hv.querySelector('#desktop-intros');
  if(films){
    if(MOB.matches)films.remove();
    else films.replaceWith(films.content);
  }
  var HOLD=5000;
  var S=[].slice.call(root.querySelectorAll('.vb-sc')),T=[],a=0;[5,5,5,5,5,5,5,5,5,10,5].forEach(function(d){T.push([a,d]);a+=d});
  /* v364 — opening screen sector photos; v399: flat film strip instead of the 3D orbit (desktop); click opens that sector's window */
  var ringEl=root.querySelector('.vb-intro .ring'),orb=null;
  if(ringEl){orb=document.createElement('div');orb.className='orb strip';ringEl.classList.add('ring-strip');var trk=document.createElement('div');trk.className='trk';orb.appendChild(trk);var secsEl=[].slice.call(root.querySelectorAll('.vb-sec'));
    [].slice.call(ringEl.children).forEach(function(d,k){var bg=d.style.backgroundImage;d.removeAttribute('style');d.className='rt';d.style.backgroundImage=bg;d.style.setProperty('--i',k);
      var sc=secsEl[k];if(sc){var g=sc.querySelector('.vb-go');d.dataset.href=g?g.getAttribute('href'):'';d.dataset.name=sc.querySelector('h2').textContent;d.dataset.img=sc.querySelector('.vb-photo img').getAttribute('src');
        d.setAttribute('role','link');d.setAttribute('tabindex','0');d.setAttribute('aria-label',d.dataset.name);var lb=document.createElement('span');lb.textContent=d.dataset.name;d.appendChild(lb)}
      trk.appendChild(d)});
    /* second copy of the cards so the strip loops seamlessly (decorative, not focusable) */
    [].slice.call(trk.children).forEach(function(d){var c=d.cloneNode(true);c.classList.add('clone');c.setAttribute('aria-hidden','true');c.setAttribute('tabindex','-1');trk.appendChild(c)});
    ringEl.appendChild(orb);
    /* v449: the mouse never pauses the presentation or the strip - motion always runs on its own */
    var setRz=function(){orb.style.setProperty('--rz',Math.round(ringEl.clientWidth*.46)+'px')};setRz();window.addEventListener('resize',setRz);
    var go=function(d){if(MOB.matches||!d.dataset.href)return;openW(d.dataset.href,d.dataset.name,d.dataset.img,d)};
    orb.addEventListener('click',function(e){var d=e.target.closest&&e.target.closest('.rt');if(d)go(d)});
    orb.addEventListener('keydown',function(e){var d=e.target.closest&&e.target.closest('.rt');if(d&&(e.key==='Enter'||e.key===' ')){e.preventDefault();go(d)}})}
  var labels=[].slice.call(root.querySelectorAll('.vb-c')),line=root.querySelector('.vb-line i');
  function ease(x){return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2}function cl(x){return Math.max(0,Math.min(1,x))}
  var t=0,last=performance.now(),running=false,holdTimer=null,paused=false,goHover=false,netHold=0,netHeld=false,mapHeld=false,introHeld=false;
  function setH(){hv.style.setProperty('--h',root.clientHeight+'px')}
  function render(){var tt=Math.max(0,Math.min(59.999,t));line.style.width=(tt/60*100)+'%';
    var c=tt<5?0:tt<45?1:tt<55?2:3;labels.forEach(function(l){l.classList.toggle('on',+l.dataset.c===c)});
    S.forEach(function(s,i){var a=T[i][0],d=T[i][1],f=.5,o=0;if(tt>=a-f&&tt<a+d+f)o=cl((tt-(a-f))/f)*cl((a+d+f-tt)/f);if(i===0&&tt<f)o=1;if(i===S.length-1&&tt>a+d-f)o=1;s.style.opacity=o;s.classList.toggle('on',o>.5);var tx=s.querySelector('.vb-info, .big, .vb-out > div');if(tx){var tin=(i===0)?1:cl((tt-a)/.35),tout=(i===S.length-1)?1:cl((a+d-tt)/.3);tx.style.opacity=Math.min(tin,tout)}var p=cl((tt-a)/d);
      if(i===0&&!running&&tt===0)p=.6; /* still frame: intro fully shown while waiting */
      if(s.classList.contains('vb-sec')){s.querySelector('.vb-photo img').style.transform='scale('+(1.03+.1*p)+')';var q=ease(cl(p*4));s.querySelector('.vb-photo').style.transform='translateX('+((1-q)*-24)+'px)';s.querySelector('h2').style.opacity=q;
        [].forEach.call(s.querySelectorAll('.vb-flow span'),function(x,k){var r=ease(cl((p-.15-k*.1)*5));x.style.opacity=r;x.style.transform='translateX('+((1-r)*18)+'px)'});s.querySelector('.vb-go').style.opacity=ease(cl((p-.5)*4))}
      if(s.classList.contains('vb-intro')){var rg=s.querySelector('.ring');if(rg)rg.style.opacity=1 /* v448: photos stay visible after the still frame (no blink at play start) */}
      if(s.classList.contains('vb-net')){[].forEach.call(s.querySelectorAll('.arc'),function(x,k){x.style.strokeDashoffset=1-ease(cl((p-.05-k*.06)*3))});[].forEach.call(s.querySelectorAll('.dot'),function(x,k){x.style.opacity=cl((p-.15-k*.06)*4)})}
    })}
  /* v433: film map -> closing scene: the map brightens into soft light during the last 1 s of the map pause, the light
     covers the video's own overlapping cross-fade, then the closing scene emerges from the light in 1 s. */
  var gl=hv.querySelector('.hv-glow'),glHold=0,glOut=0;
  function sm(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  function glowA(n){if(!gl||!vid)return;var c=vid.currentTime,o=0;
    if(!hv.classList.contains('play-a')){glHold=0;glOut=0;if(gl.style.opacity!=='0')gl.style.opacity='0';return}
    if(mapHeld&&vid.paused&&c>=54&&c<54.4){if(!glHold)glHold=n;o=sm((n-glHold-2000)/1000)}
    else if(mapHeld&&c>=54.1&&c<55.02)o=1;
    else if(mapHeld&&c>=55.02&&c<57){if(!glOut)glOut=n;o=1-sm((n-glOut)/1000)}
    gl.style.opacity=o.toFixed(3)}
  function loop(n){var dt=Math.min(.1,(n-last)/1000);last=n;filmHold();glowA(n);if(netHold>0){netHold-=dt}else if(running&&!paused&&!goHover&&!RM&&!document.hidden){t+=dt;if(!netHeld&&t>=54.0){t=54.0;netHeld=true;netHold=3}if(t>=60){t=60;running=false;render();endB()}}render();requestAnimationFrame(loop)}
  function hold(fn,ms){clearTimeout(holdTimer);holdTimer=setTimeout(fn,ms==null?HOLD:ms)}
  function startB(){netHeld=false;netHold=0;hv.classList.remove('play-a');if(vid){try{vid.pause()}catch(e){}}t=0;running=false;render();hold(function(){running=true})}
  function filmHold(){if(!vid||mapHeld||!hv.classList.contains('play-a')||vid.paused)return;
    /* v428 - opening scene "Chemistry for every industry." stays 7 s on screen: 3 s pause once all six photos are in */
    if(!introHeld&&vid.currentTime>=3.5&&vid.currentTime<4.3){introHeld=true;vid.pause();setTimeout(function(){if(hv.classList.contains('play-a')){var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){})}},3000);return}
    /* v432: map pause moved before the cross-fade (film fades to the closing scene from 54.4 s) */
    if(vid.currentTime>=54.1&&vid.currentTime<54.36){mapHeld=true;vid.pause();setTimeout(function(){if(hv.classList.contains('play-a')){var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){})}},3000)}}
  function prepA(){if(vid&&!vid.getAttribute('src')){var px=Math.max(screen.width,window.innerWidth)*(window.devicePixelRatio||1);vid.preload='auto';vid.setAttribute('src',(px>2200&&vid.dataset.srcHd)?vid.dataset.srcHd:vid.dataset.src)}}
  function startA(wait){mapHeld=false;introHeld=false;if(MOB.matches||!vid){startB();return}running=false;hv.classList.add('play-a');
    if(!vid.getAttribute('src')){var px=Math.max(screen.width,window.innerWidth)*(window.devicePixelRatio||1);vid.setAttribute('src',(px>2200&&vid.dataset.srcHd)?vid.dataset.srcHd:vid.dataset.src)}
    try{vid.pause();vid.currentTime=0}catch(e){}
    hold(function(){var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){startB()})},wait)}
  function endB(){if(MOB.matches||RM)startB();else startA()}
  if(vid){vid.addEventListener('ended',startB);vid.addEventListener('error',startB)}
  MOB.addEventListener&&MOB.addEventListener('change',function(){if(MOB.matches&&hv.classList.contains('play-a'))startB()});
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(setH,120)});
  setH();render();requestAnimationFrame(loop);

  /* v428 - split-flap (departure board) text: each letter flips through random letters and settles in turn, left to right;
     out() flips them back to blank tiles and fades the board away */
  function dtFlap(board,lines){var CH='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&.',FLIP=75,STAG=45,MIN=6,MAX=14,cells=[];
    board.innerHTML='';board.classList.remove('sf-gone');
    /* v441: a line may be {t:text, cls:row class, lab:small static label}; each row starts 300 ms after the one above */
    lines.forEach(function(ln,r){var txt=typeof ln==='string'?ln:ln.t,row=document.createElement('div');row.className='sf-row'+(ln.cls?' '+ln.cls:'');
      if(ln.lab){var lb=document.createElement('span');lb.className='sf-lab';lb.textContent=ln.lab;row.appendChild(lb)}
      var first=true;
      txt.split('').forEach(function(c){var d=document.createElement('span');d.className='sf-c'+(c===' '?' sf-sp':'');
        d.innerHTML='<b class="sf-t"><i></i></b><b class="sf-b"><i></i></b><b class="sf-ft"><i></i></b><b class="sf-fb"><i></i></b>';
        row.appendChild(d);cells.push({el:d,ch:c,cur:' ',r:r,row:row,first:first&&c!==' '});if(c!==' ')first=false});
      board.appendChild(row)});
    function set(el,sel,c){el.querySelector(sel+' i').textContent=c}
    function flip(cell,next,done){var el=cell.el,cur=cell.cur;
      set(el,'.sf-t',next);set(el,'.sf-b',cur);set(el,'.sf-ft',cur);set(el,'.sf-fb',next);
      var ft=el.querySelector('.sf-ft'),fb=el.querySelector('.sf-fb');
      if(!ft.animate){cell.cur=next;set(el,'.sf-b',next);set(el,'.sf-ft',next);done&&done();return}
      ft.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(-90deg)'}],{duration:FLIP/2,easing:'ease-in',fill:'forwards'});
      fb.animate([{transform:'rotateX(90deg)'},{transform:'rotateX(90deg)',offset:.5},{transform:'rotateX(0deg)'}],{duration:FLIP,easing:'ease-out',fill:'forwards'}).onfinish=function(){cell.cur=next;set(el,'.sf-b',next);set(el,'.sf-ft',next);done&&done()}}
    function run(target){var k=0;cells.forEach(function(cell){if(cell.ch===' ')return;var i=k++;
      setTimeout(function(){if(cell.first)cell.row.classList.add('sf-live');var n=MIN+Math.floor(Math.random()*(MAX-MIN+1));
        (function step(){if(n--<=0){flip(cell,target(cell));return}flip(cell,CH[Math.floor(Math.random()*CH.length)],step)})()},i*STAG+cell.r*300)})}
    run(function(c){return c.ch});
    return {out:function(){run(function(){return ' '});setTimeout(function(){board.classList.add('sf-gone')},900)}}}
  function boot(wait){if(RM){t=5.5;render()}else startA(wait)}
  /* Opening films run once per desktop session. Small screens start on the presentation. */
  /* v514: mouse pointer hidden while the phone-call and port films play; back when the port film hands over to the home page */
  var HC=document.documentElement,cOff=function(){HC.classList.add('dt-nocursor')},cOn=function(){HC.classList.remove('dt-nocursor')};
  var pre=hv.querySelector('.hv-pre'),pv=pre&&pre.querySelector('video'),seen=false;
  try{seen=sessionStorage.getItem('dt-phone-intro')==='seen'}catch(e){}
  function enterMobile(){
    // Show the first presentation frame during the fade. Start its clock only on close.
    var membership=document.getElementById('membership');
    var startMobile=function(){if(RM)boot(0);else startB()};
    if(membership&&membership.open)membership.addEventListener('close',startMobile,{once:true});
    else startMobile();
  }
  if(MOB.matches){
    enterMobile();
  }else if(pre&&pv&&!seen&&!RM){
    var cancelled=false;
    try{sessionStorage.setItem('dt-phone-intro','seen')}catch(e){}
    pre.hidden=false;var done=false,started=false;
    /* v403: if the Corporate Memberships window opens on this first visit, the film starts after it is closed */
    var dlg=document.getElementById('membership'),memSeen=false;try{memSeen=sessionStorage.getItem('dt-membership')==='seen'}catch(e){}
    var portOn=false,portStart=null;
    var next=function(){if(done)return;done=true;if(portOn&&portStart){document.dispatchEvent(new CustomEvent('dt:phone-intro-end'));portStart();return}pre.classList.add('out');boot();cOn();
      document.dispatchEvent(new CustomEvent('dt:phone-intro-end'));
      setTimeout(function(){pre.hidden=true;try{pv.pause();pv.removeAttribute('src');pv.load()}catch(e){}},2700)};
    pv.addEventListener('timeupdate',function(){if(pv.duration&&pv.currentTime>pv.duration-(portOn?3:2.4))next()});
    pv.addEventListener('ended',next);pv.addEventListener('error',next);
    pv.addEventListener('playing',function(){if(!started&&!cancelled){started=true;cOff();requestAnimationFrame(function(){pre.classList.add('on')})}});
    var mp4=pv.canPlayType('video/mp4; codecs="avc1.640028"')!=='';
    pv.src=mp4?pv.dataset.src:pv.dataset.webm;
    /* v428 - Ambarli port film (desktop only) after the phone-call film: fades in over its last 3 s;
       "DIRECT TRADE LTD." flips in like a departure board at 5 s (bottom left) and flips out in the last 7 s;
       the film starts underneath during the last 3 s while the port layer turns transparent. */
    var port=hv.querySelector('.hv-port'),pov=port&&port.querySelector('video'),board=port&&port.querySelector('.sf-board');
    if(port&&pov&&!MOB.matches){portOn=true;
      var portSrc=function(){if(!cancelled&&!pov.getAttribute('src')){pov.preload='auto';pov.src=mp4?pov.dataset.src:pov.dataset.webm}};
      pv.addEventListener('playing',portSrc,{once:true});
      portStart=function(){var ok=false,handed=false,flap=null,b1=false,b2=false;portSrc();port.hidden=false;
        var hidePre=function(){pre.hidden=true;try{pv.pause();pv.removeAttribute('src');pv.load()}catch(e){}};
        var skip=function(){if(cancelled||ok)return;ok=true;port.hidden=true;pre.classList.add('out');boot();cOn();setTimeout(hidePre,2700)};
        var hand=function(){if(cancelled||handed)return;handed=true;port.classList.add('out');cOn();boot(2500);
          setTimeout(function(){port.hidden=true;try{pov.pause();pov.removeAttribute('src');pov.load()}catch(e){}},3300)};
        pov.addEventListener('playing',function(){if(cancelled||ok)return;ok=true;requestAnimationFrame(function(){port.classList.add('on')});setTimeout(hidePre,3300);prepA()},{once:true});
        pov.addEventListener('timeupdate',function(){var d=pov.duration,c=pov.currentTime;if(!d||!ok)return;
          if(!b1&&board&&c>=5){b1=true;flap=(function(P){return dtFlap(board,[{t:'DIRECT TRADE LTD. HQ',cls:'sf-hq'},{t:P[0],cls:'sf-port',lab:'PORT'},{t:P[1],cls:'sf-pos',lab:'POS'}])})(DT_PORTS[Math.floor(Math.random()*DT_PORTS.length)])}
          if(!b2&&flap&&c>=d-7){b2=true;flap.out()}
          if(c>d-3)hand()});
        pov.addEventListener('ended',function(){if(ok)hand()});pov.addEventListener('error',function(){if(ok)hand();else skip()});
        var pr=pov.play();if(pr&&pr.catch)pr.catch(skip);
        setTimeout(function(){if(!ok)skip()},4000)};   /* never leave the visitor waiting */
    }else if(port)port.hidden=true;
    var go=function(){var pr=pv.play();if(pr&&pr.catch)pr.catch(next);
      setTimeout(function(){if(!started)next()},9000)};   /* never leave the visitor on a black screen */
    /* v426 - water opening film (desktop only) plays first; "Direct Trade Ltd." rises out of the water at ~2 s.
       About 4 s before its end the phone-call film starts underneath and the water layer slowly turns transparent over it. */
    var ice=hv.querySelector('.hv-ice'),iv=ice&&ice.querySelector('video');
    if(ice&&iv&&!MOB.matches){
      var phone=go;
      go=function(){
        ice.hidden=false;cOff();var handed=false,ist=false,XF=3.4,LEAD=.8;
        pv.preload='auto';try{pv.load()}catch(e){}
        var fade=function(){ice.classList.add('out');setTimeout(function(){ice.hidden=true;try{iv.pause();iv.removeAttribute('src');iv.load()}catch(e){}},XF*1000+300)};
        var hand=function(now){if(cancelled||handed)return;handed=true;phone();if(now)fade();else setTimeout(fade,LEAD*1000)};
        iv.addEventListener('timeupdate',function(){if(iv.duration&&iv.currentTime>iv.duration-XF-LEAD)hand()});
        iv.addEventListener('ended',function(){hand(true)});iv.addEventListener('error',function(){hand(true)});
        iv.addEventListener('playing',function(){if(ist)return;ist=true;
          setTimeout(function(){if(handed)return;ice.classList.add('rise');var r=ice.querySelector('.hv-ice-rise');try{r&&r.beginElement()}catch(e){}},2000)});
        iv.src=mp4?iv.dataset.src:iv.dataset.webm;
        var pr=iv.play();if(pr&&pr.catch)pr.catch(function(){hand(true)});
        setTimeout(function(){if(!ist)hand(true)},6000)};   /* never leave the visitor waiting */
    }else if(ice)ice.hidden=true;
    // A device can rotate into the mobile layout while a desktop film is still playing.
    function leaveFilms(){
      if(!MOB.matches)return;
      MOB.removeEventListener('change',leaveFilms);
      if([ice,pre,port].every(function(layer){return !layer||layer.hidden}))return;
      cancelled=done=true;
      if(dlg)dlg.removeEventListener('close',go);
      [ice,pre,port].forEach(function(layer){
        if(!layer)return;
        layer.hidden=true;
        var movie=layer.querySelector('video');
        if(movie){movie.pause();movie.removeAttribute('src');movie.load()}
      });
      cOn();
      enterMobile();
    }
    MOB.addEventListener('change',leaveFilms);
    if(dlg&&!memSeen)dlg.addEventListener('close',go,{once:true});else go();
  }else{if(pre)pre.hidden=true;var po=hv.querySelector('.hv-port');if(po)po.hidden=true;boot(0)}   /* v428: repeat visit - film starts at once (no cover still) */

  /* closing-screen hotspots over the film */
  var cta=hv.querySelector('.hv-cta'),hots=cta?[].slice.call(cta.querySelectorAll('.hv-hot')):[];
  function placeHots(){if(!cta)return;var W=hv.clientWidth,H=hv.clientHeight,k=Math.max(W/1600,H/800),ox=(W-1600*k)/2,oy=(H-800*k)/2;
    hots.forEach(function(a){var r=a.dataset.r.split(',').map(Number);a.style.left=(ox+r[0]*k)+'px';a.style.top=(oy+r[1]*k)+'px';a.style.width=(r[2]*k)+'px';a.style.height=(r[3]*k)+'px'})}
  if(vid&&cta){vid.addEventListener('timeupdate',function(){var on=hv.classList.contains('play-a')&&vid.currentTime>=54.6;if(cta.hidden===on){cta.hidden=!on;if(on)placeHots()}});
    vid.addEventListener('ended',function(){cta.hidden=true});window.addEventListener('resize',placeHots);
    /* hovering a closing-screen button pauses the film so the visitor can decide; leaving resumes it */
    var hoverPaused=false;
    hots.forEach(function(a){a.addEventListener('mouseenter',function(){if(hv.classList.contains('play-a')&&!vid.paused){vid.pause();hoverPaused=true}});
      a.addEventListener('focus',function(){if(hv.classList.contains('play-a')&&!vid.paused){vid.pause();hoverPaused=true}});
      a.addEventListener('mouseleave',function(){if(hoverPaused){hoverPaused=false;var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){})}});
      a.addEventListener('blur',function(){if(hoverPaused){hoverPaused=false;var pr=vid.play();if(pr&&pr.catch)pr.catch(function(){})}})})}
  /* sector windows: "Explore sector" opens the market as a window over the presentation */
  var ov=null,pushed=false,cache={},lastFocus=null,homeTitle=document.title;
  function build(){ov=document.createElement('div');ov.className='amo';ov.hidden=true;
    ov.innerHTML='<div class="amo-bd"></div><div class="amo-p" role="dialog" aria-modal="true" aria-labelledby="hvo-title"><div class="amo-img"></div><div class="amo-b"><div class="amo-head"><span class="am-pill" hidden></span><button type="button" class="amo-close"><span aria-hidden="true">✕</span> Close</button></div><h2 id="hvo-title"></h2><div class="amo-body"></div></div></div>';
    document.body.appendChild(ov);ov.querySelector('.amo-close').addEventListener('click',function(){closeW(false)});
    document.addEventListener('keydown',function(e){if(ov.hidden||e.key!=='Tab')return;var f=ov.querySelectorAll('a[href],button');if(!f.length)return;if(e.shiftKey&&document.activeElement===f[0]){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&document.activeElement===f[f.length-1]){e.preventDefault();f[0].focus()}})}
  function load(url){if(cache[url])return Promise.resolve(cache[url]);
    return fetch(url,{credentials:'same-origin'}).then(function(r){if(!r.ok)throw 0;return r.text()}).then(function(h){var d=new DOMParser().parseFromString(h,'text/html'),x=d.querySelector('.industry-detail');if(!x)throw 0;
      var o={desc:(x.querySelector('.industry-description')||{}).textContent||'',sub:(x.querySelector('h2')||{}).textContent||'',items:[].map.call(x.querySelectorAll('li'),function(l){return l.textContent}),img:(x.querySelector('img')||{getAttribute:function(){return ''}}).getAttribute('src'),cta:x.querySelector('a.btn')};
      o.ctaHref=o.cta?o.cta.getAttribute('href'):'/contact/#intro';o.ctaText=o.cta?o.cta.textContent:'Discuss Your Requirements';cache[url]=o;return o})}
  function openW(url,name,img,from,fromLoad){if(!ov)build();lastFocus=document.activeElement;paused=true;
    ov.querySelector('#hvo-title').textContent=name;ov.querySelector('.amo-img').innerHTML='<img src="'+img+'" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">';
    ov.querySelector('.amo-body').innerHTML='<p class="amo-load">Loading…</p>';ov.hidden=false;document.body.classList.add('amo-open');
    if(!fromLoad){try{history.pushState({hvo:url},'',location.pathname+'#'+url.replace(/\//g,''));pushed=true}catch(e){pushed=false}}else{try{history.replaceState({hvo:url},'',location.href)}catch(e){}}document.title=name+' | Direct Trade';
    var p=ov.querySelector('.amo-p');if(!RM&&p.animate&&from){var fr=from.getBoundingClientRect(),pr=p.getBoundingClientRect();p.animate([{transform:'translate('+((fr.left+fr.width/2)-(pr.left+pr.width/2))+'px,'+((fr.top+fr.height/2)-(pr.top+pr.height/2))+'px) scale('+(fr.width/pr.width)+','+(fr.height/pr.height)+')',opacity:.4},{transform:'none',opacity:1}],{duration:520,easing:'cubic-bezier(.2,.75,.2,1)'})}
    ov.querySelector('.amo-close').focus({preventScroll:true});
    load(url).then(function(o){var b=ov.querySelector('.amo-body');b.innerHTML='<div style="display:flex;flex-direction:column;gap:14px"><p class="amo-d"></p>'+(o.items.length?'<p class="amo-sub"></p><ul class="amo-list"></ul>':'')+'<a class="amo-cta" href="'+o.ctaHref+'"></a></div>';
      b.querySelector('.amo-d').textContent=o.desc;if(o.items.length){b.querySelector('.amo-sub').textContent=o.sub;var ul=b.querySelector('.amo-list');o.items.forEach(function(x){var li=document.createElement('li');li.textContent=x;ul.appendChild(li)})}b.querySelector('.amo-cta').textContent=o.ctaText+' →';
      if(o.img){ov.querySelector('.amo-img img').src=o.img}})
      .catch(function(){window.location.href=url})}
  function closeW(fromPop){if(!ov||ov.hidden)return;if(pushed&&!fromPop){pushed=false;try{history.back()}catch(e){}}else{pushed=false;if(!fromPop){try{history.replaceState(null,'',location.pathname)}catch(e){}}}document.title=homeTitle;
    var p=ov.querySelector('.amo-p');function fin(){ov.hidden=true;document.body.classList.remove('amo-open');paused=false;last=performance.now();if(lastFocus&&lastFocus.focus)lastFocus.focus({preventScroll:true})}
    if(!RM&&p.animate){var a=p.animate([{opacity:1},{opacity:0,transform:'scale(.96)'}],{duration:240,fill:'forwards'});a.onfinish=function(){fin();a.cancel()}}else fin()}
  window.addEventListener('popstate',function(e){if(ov&&!ov.hidden&&!(e.state&&e.state.hvo))closeW(true)});
  (function(){var h=location.hash.slice(1);if(!h||h==='contact')return;var a=[].filter.call(root.querySelectorAll('.vb-go'),function(x){return x.getAttribute('href')==='/'+h+'/'})[0];if(!a)return;var sc=a.closest('.vb-sec');setTimeout(function(){openW(a.getAttribute('href'),sc.querySelector('h2').textContent,sc.querySelector('.vb-photo img').getAttribute('src'),null,true)},400)})();
  root.addEventListener('focusin',function(e){if(document.documentElement.classList.contains('kbd')&&e.target.closest&&e.target.closest('.vb-go'))goHover=true});root.addEventListener('focusout',function(e){if(e.target.closest&&e.target.closest('.vb-go'))goHover=false});
  root.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('.vb-go');if(!a||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();
    var sc=a.closest('.vb-sec'),name=sc?sc.querySelector('h2').textContent:'',img=sc?sc.querySelector('.vb-photo img').getAttribute('src'):'';openW(a.getAttribute('href'),name,img,sc?sc.querySelector('.vb-photo'):a)});
})();