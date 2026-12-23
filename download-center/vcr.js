'use strict';
// v376 — DTmax VCR panel. Desktop only; the server (/document-portal/vcr.php) decides what each visitor may see.
(()=>{
 const $=id=>document.getElementById(id);
 const stage=$('vcr-stage'),vcr=$('vcr');if(!stage||!vcr||!window.DCList)return;
 const API='/document-portal/vcr.php',PORTAL='/document-portal/api.php';
 const KEYS=[
  {key:'certificates',name:'Certificates',mode:'public'},
  {key:'tds',name:'TDS, SDS, CoA',mode:'public'},
  {key:'disclosures',name:'Disclosures',mode:'public'},
  {key:'financial',name:'Financials',mode:'restricted',locked:true},
  {key:'contracts',name:'Contracts',mode:'restricted',locked:true},
  {key:'company',name:'Statutory Records',mode:'restricted',locked:true},
  {key:'login',name:'Login',mode:'portal',login:true}
 ];
 // ---- seven-segment display ----
 const SEG={a:[9,3,22,6],b:[31,9,6,24],c:[31,37,6,24],d:[9,61,22,6],e:[3,37,6,24],f:[3,9,6,24],g:[9,32,22,6]};
 const MAP={'0':'abcdef','1':'bc','2':'abged','3':'abgcd','4':'fgbc','5':'afgcd','6':'afgedc','7':'abc','8':'abcdefg','9':'abcdfg',
  '-':'g',' ':'','L':'fed','O':'abcdef','C':'afed','P':'abfge','E':'afged','n':'ceg','F':'afge','I':'ef','U':'bcdef','t':'defg','r':'eg','?':'abge'};
 function digit(ch){const on=MAP[ch]||'';let s='<svg viewBox="0 0 40 70" aria-hidden="true"><g transform="skewX(-6) translate(6 0)">';
  for(const k in SEG){const r=SEG[k];s+='<rect class="vcr-seg'+(on.includes(k)?' on':'')+'" x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'" rx="2"/>';}return s+'</g></svg>';}
 function show(cnt,ch){cnt=('   '+cnt).slice(-3);$('vcr-count').innerHTML=[...cnt].map(digit).join('');$('vcr-ch').innerHTML=digit(ch);}
 // ---- elements ----
 const btns=[...vcr.querySelectorAll('.vcr-btn')],ilites=[...vcr.querySelectorAll('.vcr-ilite')],modes={};
 vcr.querySelectorAll('.vcr-mode').forEach(m=>modes[m.dataset.mode]=m);
 vcr.querySelectorAll('.vcr-leds').forEach(l=>{l.style.setProperty('--c',l.dataset.c);let n=+l.dataset.n,h='';while(n--)h+='<i></i>';l.innerHTML=h;});
 const LOCK_C='<path d="M2 5V3.4a2.5 2.5 0 0 1 5 0V5h1v6H1V5h1zm1 0h3V3.4a1.5 1.5 0 0 0-3 0V5z"/>',LOCK_O='<path d="M2 5V3.4a2.5 2.5 0 0 1 4.9-.7l-1 .3A1.5 1.5 0 0 0 3 3.4V5h5v6H1V5h1z"/>';
 const display=vcr.querySelector('.vcr-display'),eject=$('vcr-eject'),login=$('vcr-login');
 let user=null,csrf='',counts={},active=null,timer=null,armTimer=null,armed=false,lastCount=null,pview=false;
 // v384: in the administrator's public view the panel behaves exactly as for a visitor.
 const eu=()=>pview?null:user;
 const say=t=>{$('vcr-status').textContent=t;};
 // ---- scaling: the panel is drawn at 1520px and scaled to the panel width ----
 // Height comes from CSS (aspect-ratio), so scaling never changes layout and cannot fight the page-fit zoom.
 function fit(){const w=stage.clientWidth;if(!w)return;vcr.style.transform='scale('+(w/1520)+')';}
 if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);addEventListener('resize',fit);
 // ---- indicators ----
 function locks(){vcr.querySelectorAll('.vcr-lock').forEach(l=>l.innerHTML=eu()?LOCK_O:LOCK_C);}
 function setModes(list){for(const m in modes)if(m!=='admin')modes[m].classList.toggle('on',list.includes(m));}
 // v382: LIST/VIEW indicators and ADMIN lamp
 let viewing=false;
 function inds(){$('vcr-ind-list').classList.toggle('on',powered&&active!==null&&!viewing);$('vcr-ind-view').classList.toggle('on',powered&&viewing);if(modes.admin)modes.admin.classList.toggle('on',powered&&!!eu()&&eu().role==='admin');}
 document.addEventListener('dc:play',()=>{viewing=true;inds();});document.addEventListener('dc:stop',()=>{viewing=false;inds();});
 let sessionKey='';
 function session(){
  window.DCList.setAuth(!!user); // v392: the real sign-in decides download rights (public view keeps them)
  const key=user?user.username:'';if(key!==sessionKey){sessionKey=key;document.dispatchEvent(new CustomEvent('dc:session',{detail:{signedIn:!!user}}));}
  locks();
  btns[6].setAttribute('aria-pressed',String(!!eu()));btns[6].setAttribute('aria-label',pview?'Return to administrator view':user?'Corporate Portal: sign out':'Corporate Portal login');
  ilites[1].classList.toggle('on',!!eu());inds();$('vcr-secure').classList.toggle('on',!!eu());
  if(!display.classList.contains('scrolling'))$('vcr-user').textContent=eu()?eu().username.toUpperCase():'';
  recUpdate();
 }
 function idle(){
  ilites[0].classList.toggle('on',active===5);inds();
  vcr.querySelectorAll('.vcr-secrow span').forEach(sp=>sp.classList.toggle('on',+sp.dataset.s===active));
  $('vcr-glow').classList.toggle('loaded',powered);$('vcr-inside-led').classList.toggle('on',active!==null);
  if(active===null){show('---',' ');setModes([]);return;}
  const k=KEYS[active],n=lastCount!==null?lastCount:counts[k.key];
  show(n===null||n===undefined?'---':String(Math.min(n,999)),String(active+1));
  setModes(active===0&&eu()?['public','restricted']:[k.mode]);
 }
 let tempOn=false;
 function temp(text,ch,ms){clearTimeout(timer);tempOn=true;show(text,ch);timer=setTimeout(()=>{tempOn=false;idle();},ms||1300);}
 function flash(){const l=$('vcr-lamp');l.classList.add('on');setTimeout(()=>l.classList.remove('on'),380);}
 function tap(b){b.classList.add('tap');setTimeout(()=>b.classList.remove('tap'),160);}
 function restart(el,cls,ms){el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls);if(ms)setTimeout(()=>el.classList.remove(cls),ms);}
 // ---- sections ----
 function load(i){
  clearTimeout(timer);tempOn=false;disarm();
  btns.forEach((b,j)=>{if(j!==6)b.setAttribute('aria-pressed',String(j===i));});
  active=i;lastCount=null;idle();window.DCList.show(KEYS[i].key);say(KEYS[i].name+' loaded.');
 }
 function release(){
  active=null;lastCount=null;btns.forEach((b,j)=>{if(j!==6)b.setAttribute('aria-pressed','false');});
  if(window.DCList.source!==null)window.DCList.clear();idle();
 }
 function deny(i){
  const b=btns[i];tap(b);
  if(i<5)restart(b,'deny',450);else restart(ilites[0],'deny',450);
  restart(modes.portal,'blink');restart(btns[6],'hint');
  temp('LOC',String(i+1),1500);say(KEYS[i].name+' requires sign-in. Press Login.');
 }
 // v381: ON/STANDBY. Standby ejects and darkens the display; any key powers the panel back on.
 let powered=true;
 function power(on){
  powered=on;vcr.classList.toggle('standby',!on);inds();$('vcr-pwr-led').classList.toggle('on',on);const ml=$('mon-led');if(ml)ml.classList.toggle('on',on);
  const pb=$('vcr-power');pb.setAttribute('aria-pressed',String(on));pb.setAttribute('aria-label',on?'Power (on)':'Power (standby)');
  if(!on){disarm();clearTimeout(timer);tempOn=false;release();setModes([]);say('Standby.');}else{idle();say('Power on.');}
 }
 $('vcr-power').addEventListener('click',()=>power(!powered));
 function press(i){
  if(!powered)power(true);
  const k=KEYS[i];flash();
  if(k.login){tap(btns[6]);if(pview){setPview(false);return;}if(user)arm();else openLogin();return;}
  if(k.locked&&!eu()){deny(i);return;}
  load(i);
 }
 btns.forEach((b,i)=>b.addEventListener('click',()=>press(i)));
 function step(d){if(!powered)power(true);let i=active===null?(d>0?-1:6):active;i=(i+d+6)%6;press(i);}
 $('vcr-ch-up').addEventListener('click',()=>step(1));$('vcr-ch-down').addEventListener('click',()=>step(-1));
 // ---- eject: closes the loaded section; while armed it confirms sign-out ----
 function arm(){armed=true;eject.classList.add('armed');setModes(['portal']);clearTimeout(timer);tempOn=false;show('OUt',' ');const h=$('vcr-hint');h.textContent='PRESS EJECT TO SIGN OUT';h.classList.add('blink');say('Press eject within 4 seconds to sign out.');clearTimeout(armTimer);armTimer=setTimeout(()=>{disarm();idle();},4000);}
 function disarm(){if(armed){armed=false;hintline();}eject.classList.remove('armed');clearTimeout(armTimer);}
 function hintline(){if(armed)return;const h=$('vcr-hint');h.classList.remove('blink');h.textContent=pview?'PUBLIC VIEW':'';}
 // ---- RECORD: administrator public view ----
 const rec=$('vcr-rec');
 function recUpdate(){
  const live=!!user&&user.role==='admin';if(!live&&pview){pview=false;rec.classList.remove('pv');window.DCList.setGuestView(false);hintline();}
  rec.classList.toggle('live',live);
  if(live){rec.removeAttribute('aria-hidden');rec.setAttribute('role','switch');rec.tabIndex=0;rec.setAttribute('aria-label','Public view');rec.setAttribute('aria-checked',String(pview));}
  else{rec.setAttribute('aria-hidden','true');rec.removeAttribute('role');rec.removeAttribute('tabindex');rec.removeAttribute('aria-checked');rec.removeAttribute('aria-label');}
 }
 function setPview(on){
  if(on===pview||!(user&&user.role==='admin'))return;
  if(!powered)power(true);
  pview=on;rec.classList.toggle('pv',on);rec.setAttribute('aria-checked',String(on));flash();disarm();
  if(on&&active!==null&&KEYS[active].locked)release();
  window.DCList.setGuestView(on);session();idle();hintline();
  say(on?'Public view: the panel shows what visitors see.':'Administrator view.');
 }
 rec.addEventListener('click',()=>{if(rec.classList.contains('live'))setPview(!pview);});
 rec.addEventListener('keydown',e=>{if(rec.classList.contains('live')&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setPview(!pview);}});
 eject.addEventListener('click',()=>{if(!powered)return;flash();if(armed){disarm();signOut();return;}if(window.DCList.viewerOpen){window.DCList.closeViewer();say('Document closed.');return;}clearTimeout(timer);tempOn=false;release();say('Section closed.');});
 // ---- portal session ----
 async function state(){
  try{const r=await fetch(API+'?action=state&_='+Date.now(),{cache:'no-store',credentials:'same-origin'});const d=await r.json();if(!r.ok)throw Error(d.error||'');
   const was=user;user=d.user;csrf=d.csrf||'';counts=d.counts||{};session();
   if(was&&!user)lost();else if(active!==null&&lastCount===null&&!tempOn&&!armed)idle();
   return true;
  }catch{return false;}
 }
 function lost(){ // session ended (timeout, sign-out elsewhere)
  if(active!==null&&KEYS[active].locked)release();else if(active===0)window.DCList.refresh();
  session();temp('OFF',' ',1300);
 }
 async function post(action,data,retry=true){
  const body=new FormData();for(const [k,v] of Object.entries(data))body.set(k,v);body.set('csrf',csrf);
  const r=await fetch(PORTAL+'?action='+action,{method:'POST',body,credentials:'same-origin',cache:'no-store'});let d={};try{d=await r.json();}catch{}
  if(r.status===403&&retry){await state();return post(action,data,false);}
  if(!r.ok){const e=Error(d.error||'The portal service is unavailable. Please try again later.');e.status=r.status;throw e;}return d;
 }
 async function signOut(){
  try{await post('logout',{});}catch(e){if(e.status!==401){temp('Err',' ',1500);say(e.message);return;}}
  user=null;await state();if(active!==null&&KEYS[active].locked)release();else if(active===0)window.DCList.refresh();
  session();temp('OFF',' ',1300);say('Signed out.');
 }
 function marquee(name){
  const span=$('vcr-marquee').querySelector('span');span.textContent=name.toUpperCase();
  display.classList.remove('scrolling');void display.offsetWidth;display.classList.add('scrolling');
  setTimeout(()=>{display.classList.remove('scrolling');session();idle();},3700);
 }
 // ---- login overlay (Esc and outside clicks do nothing; only its own buttons close it) ----
 const views={login:$('vcr-login-form'),request:$('vcr-request-form'),done:$('vcr-request-done')};
 function view(v){for(const k in views)views[k].hidden=k!==v;$('vcr-login-msg').hidden=true;$('vcr-login-title').textContent=v==='login'?'Corporate Portal':'Request access';$('vcr-login-sub').textContent=v==='login'?'Sign in to open restricted documents.':'Tell us who you are. Our team will review your request.';}
 function msg(t){const m=$('vcr-login-msg');m.textContent=t;m.hidden=!t;}
 async function openLogin(){
  if(!csrf)await state();
  view('login');views.login.reset();setModes(['portal']);
  if(typeof login.showModal==='function')login.showModal();else login.setAttribute('open','');
  setTimeout(()=>views.login.querySelector('input').focus(),30);
 }
 function closeLogin(){if(login.open)login.close();else login.removeAttribute('open');idle();btns[6].focus();}
 login.addEventListener('cancel',e=>e.preventDefault());
 $('vcr-login-close').addEventListener('click',closeLogin);
 $('vcr-to-request').addEventListener('click',()=>view('request'));$('vcr-to-login').addEventListener('click',()=>view('login'));$('vcr-done-back').addEventListener('click',()=>view('login'));
 function busy(form,fn){form.addEventListener('submit',async e=>{e.preventDefault();const b=form.querySelector('[type=submit]');b.disabled=true;msg('');try{await fn(Object.fromEntries(new FormData(form)));}catch(err){msg(err.message);}finally{b.disabled=false;}});}
 busy(views.login,async data=>{
  await post('login',data);
  await state();if(!user)throw Error('Sign-in did not complete. Please try again.');
  closeLogin();session();marquee(user.username);say('Signed in as '+user.username+'.');
  if(active===0)window.DCList.refresh();
 });
 busy(views.request,async data=>{await post('request-access',data);views.request.reset();view('done');});
 // ---- list events from the document engine ----
 document.addEventListener('dc:loaded',e=>{if(active!==null&&KEYS[active].key===e.detail.source){lastCount=e.detail.count;if(!tempOn&&!armed)idle();}});
 document.addEventListener('dc:auth',async()=>{await state();if(!user&&active!==null&&KEYS[active].locked){release();temp('LOC',' ',1500);}});
 document.addEventListener('dc:mode',e=>{if(!e.detail.desktop){disarm();active=null;btns.forEach((b,j)=>{if(j!==6)b.setAttribute('aria-pressed','false');});}idle();fit();});
 // keep the session indicator honest (portal sessions end after 30 minutes idle)
 addEventListener('focus',state);document.addEventListener('visibilitychange',()=>{if(!document.hidden)state();});setInterval(()=>{if(!document.hidden)state();},60000);
 // ---- start ----
 $('vcr-pwr-led').classList.add('on');if($('mon-led'))$('mon-led').classList.add('on');if($('mon-btn'))$('mon-btn').addEventListener('click',()=>$('mon').classList.toggle('dark'));locks();session();idle();fit();state().then(()=>document.dispatchEvent(new CustomEvent('dc:ready')));
 if(document.readyState!=='complete')addEventListener('load',fit);
 // ---- v388: MONITOR / PAGE view switch (everyone; remembered per browser) ----
 const panel=document.querySelector('.dc-panel'),sw=$('vcr-modesw');
 function viewSync(){const pg=panel.classList.contains('dc-page');sw.classList.toggle('page',pg);sw.setAttribute('aria-checked',String(pg));}
 function setView(pg){panel.classList.toggle('dc-page',pg);try{localStorage.setItem('dt-dc-view',pg?'page':'monitor');}catch(e){}
  viewSync();pageFit();window.DCList.relayout();flash();say(pg?'Page view.':'Monitor view.');dispatchEvent(new Event('resize'));}
 // ---- v393: PAGE view reading area takes all free height (never below 412px; dc-fit scales if the screen is shorter) ----
 const screenEl=document.querySelector('.mon-screen');
 function pageFit(){
  if(!panel.classList.contains('dc-page')||!vcrActive2()){if(screenEl&&screenEl.style.height){screenEl.style.height='';}return;}
  const z=panel.style.zoom;panel.style.zoom='';
  const top=document.querySelector('.dc-top'),hdr=panel.querySelector('.portal-header'),mon=document.getElementById('mon'),cs=getComputedStyle(panel),ms=getComputedStyle(mon);
  const used=(top?top.offsetHeight:0)+parseFloat(cs.marginTop)+parseFloat(cs.paddingTop)+(hdr?hdr.offsetHeight:0)+parseFloat(ms.marginTop)+parseFloat(ms.marginBottom)+stage.offsetHeight+parseFloat(cs.paddingBottom)+parseFloat(cs.marginBottom)+48+6;
  const h=Math.max(412,Math.floor(innerHeight-used))+'px';panel.style.zoom=z;
  if(screenEl.style.height!==h){screenEl.style.height=h;window.DCList.relayout();dispatchEvent(new Event('resize'));}
 }
 function vcrActive2(){return matchMedia('(min-width: 701px)').matches;}
 let pfT;addEventListener('resize',()=>{clearTimeout(pfT);pfT=setTimeout(pageFit,60);});
 if(sw){viewSync();setTimeout(pageFit,0);sw.addEventListener('click',()=>setView(!panel.classList.contains('dc-page')));
  sw.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setView(!panel.classList.contains('dc-page'));}});}
})();
