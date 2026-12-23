/* v438 - Download Center for visitors.
   Download Center links (footer, menu, Site Map) ask the portal whether the visitor is signed in:
   - signed in  -> the link is followed (Download Center page, VCR template, unchanged)
   - visitor    -> a bottom-sheet overlay opens on the current page with the public sections only
                   (TDS · SDS · CoA, Certificates, Disclosures). Documents open inside the sheet in a
                   view-only viewer (canvas + watermark), fetched with the X-DC-View header exactly like
                   the Download Center page; no download, print or copy.
   v440: centred portrait window, opens/closes at once; a document opens in the same window (← Documents, ×).
   Shortcuts: Esc (document -> list -> close), Left/Right (pages), backdrop click,
   browser Back (document -> list -> close, the visitor stays on the page).
   v439: a visitor who opens /download-center/ directly (typed address, bookmark) gets the same sheet over a
   plain background; closing it returns to the previous page of this site, or to the home page. */
(()=>{
 'use strict';
 if(window.__dlb)return;window.__dlb=1;
 const SOLO=/^\/download-center\/?(index\.html)?$/.test(location.pathname);   // the Download Center page itself
 const VCR='/document-portal/vcr.php',DC='/download-center/api.php',PDFJS='/download-center/pdfjs/',V='481';
 const css=document.createElement('link');css.rel='stylesheet';css.href='/assets/dl-basic.css?v='+V;document.head.append(css);
 const TABS=[['tds','TDS · SDS · CoA','Technical data sheets, safety data sheets and certificates of analysis'],['certificates','Certificates','Certificates and memberships'],['disclosures','Disclosures','Public corporate disclosures'],['catalogs','Catalogs','Product catalogs']];
 const ICON={pdf:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6 2h8l5 5v15H6z" fill="currentColor" opacity=".18"/><path d="M6 2h8l5 5v15H6z M14 2v5h5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><text x="12.5" y="18" font-size="5.6" font-weight="700" text-anchor="middle" fill="currentColor" font-family="Arial">PDF</text></svg>',
  img:'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" fill="currentColor" opacity=".18"/><rect x="3" y="4" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 17l4-5 3 3 2-2 3 4z" fill="currentColor"/></svg>',
  eye:'<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  lock:'<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2"/></svg>'};
 const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const size=b=>{b=+b||0;return b>=1048576?(b/1048576).toFixed(1)+' MB':b?Math.max(1,Math.round(b/1024))+' KB':'';};
 const kindOf=m=>m==='application/pdf'?'PDF document':m==='image/png'||m==='image/jpeg'?'Image':m&&m.includes('spreadsheet')?'Excel workbook':m&&m.includes('wordprocessing')?'Word document':'Document';
 const isDC=a=>{if(!a||!a.getAttribute)return false;const h=a.getAttribute('href')||'';return /^(https?:\/\/[^/]+)?\/download-center\/?(index\.html)?([?#].*)?$/.test(h)&&(!/^https?:/.test(h)||a.host===location.host);};

 // ---- portal session (signed in or not), asked once per page, cached ----
 // a reload while the window was open keeps its history state: clear it so Back works normally
 try{if(history.state&&history.state.dlb)history.replaceState(null,'',location.href);}catch{}
 let stateP=null;
 function signedIn(){
  if(!stateP)stateP=new Promise(res=>{const t=setTimeout(()=>res(false),2500);
   fetch(VCR+'?action=state&_='+Date.now(),{cache:'no-store',credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(d=>{clearTimeout(t);res(!!(d&&d.user));}).catch(()=>{clearTimeout(t);res(false);});});
  return stateP;
 }
 const warm=e=>{if(isDC(e.target.closest&&e.target.closest('a')))signedIn();};
 document.addEventListener('pointerover',warm,{passive:true});document.addEventListener('focusin',warm);document.addEventListener('touchstart',warm,{passive:true});
 document.addEventListener('click',async e=>{
  const a=e.target.closest&&e.target.closest('a');if(!isDC(a))return;
  if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(a.target&&a.target!=='_self'))return;
  e.preventDefault();e.stopImmediatePropagation();
  if(SOLO&&isOpen())return;
  if(await signedIn()){stateP=null;if(SOLO){document.documentElement.classList.remove('dlb-pending');return;}location.href=a.href;return;}
  open(a);
 },true);
 // Download Center page: members keep the VCR page; visitors get the sheet over a plain background
 if(SOLO){const go=async()=>{const m=await signedIn();if(m){document.documentElement.classList.remove('dlb-pending');return;}
   document.documentElement.classList.add('dlb-solo');document.documentElement.classList.remove('dlb-pending');open(null);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();}

 // ---- sheet ----
 let root=null,bd=null,opener=null,depth=0,tab='tds',page=1,per=9,cache={},inflight={},cur=null;
 const $=s=>root.querySelector(s);
 function build(){
  bd=document.createElement('div');bd.className='dlb-bd';bd.addEventListener('click',()=>close());
  root=document.createElement('div');root.className='dlb';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Download Center');
  root.innerHTML='<button type="button" class="dlb-x" aria-label="Close Download Center">×</button>'+
   '<div class="dlb-listview"><div class="dlb-hrow"><div><p class="dlb-eye">Direct Trade Ltd.</p><h2 id="dlb-title">Download Center</h2><p class="dlb-sub">Public product documents</p></div>'+
   '<div class="dlb-tabs" role="tablist">'+TABS.map(t=>'<button type="button" role="tab" data-tab="'+t[0]+'" title="'+esc(t[2])+'">'+esc(t[1])+' <em hidden></em></button>').join('')+'</div></div>'+
   '<p class="dlb-msg" role="status"></p><ul class="dlb-list"></ul>'+
   '<div class="dlb-foot"><nav class="dlb-pg" aria-label="Pages"></nav><span class="dlb-badge">'+ICON.eye+' Technical documents open in a watermarked viewer</span>'+
   '<a class="dlb-mem" href="/document-portal/">'+ICON.lock+'<span>Members: full access via Corporate Portal Login</span></a></div></div>'+
   '<div class="dlb-docview" hidden><div class="dlb-vbar"><button type="button" class="dlb-back">← Documents</button><div class="dlb-vt"><b></b><small></small></div>'+
   '<div class="dlb-nav"><button type="button" class="dlb-prev" aria-label="Previous page">‹</button><span class="dlb-pinfo"></span><button type="button" class="dlb-next" aria-label="Next page">›</button></div>'+
   '<span class="dlb-vo">View only</span></div><div class="dlb-vbody"><p class="dlb-vmsg" role="status"></p><canvas hidden></canvas></div></div>';
  document.body.append(bd,root);buildFlap($('#dlb-title'));
  $('.dlb-x').addEventListener('click',()=>close());
  $('.dlb-back').addEventListener('click',()=>history.back());
  $('.dlb-prev').addEventListener('click',()=>turn(-1));$('.dlb-next').addEventListener('click',()=>turn(1));
  root.querySelectorAll('.dlb-tabs button').forEach(b=>b.addEventListener('click',()=>{tab=b.dataset.tab;page=1;show();}));
  for(const t of ['contextmenu','dragstart','selectstart','copy','cut'])root.addEventListener(t,e=>e.preventDefault());
  let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(!isOpen())return;if(cur)draw();else show();},150);});
 }
 const isOpen=()=>document.documentElement.classList.contains('dlb-on');
 function open(a){
  if(!root)build();if(isOpen())return;
  delete cache.catalogs;
  opener=a||document.activeElement;cur=null;showList();
  document.body.classList.add('dlb-open');document.documentElement.style.overflow='hidden';
  document.documentElement.classList.add('dlb-on');
  try{if(history.state&&history.state.dlb)history.replaceState({dlb:1},'');else history.pushState({dlb:1},'');depth=1;}catch{depth=0;}
  TABS.forEach(t=>load(t[0]).then(()=>{counts();if(t[0]===tab)show();}).catch(()=>{counts();if(t[0]===tab)show();}));
  show();runFlap();setTimeout(()=>$('.dlb-x').focus({preventScroll:true}),50);
 }
 function close(){ // closes at once (on/off), then removes the history entries this window added
  if(!isOpen())return Promise.resolve();
  const d=(!SOLO&&history.state&&history.state.dlb)?depth:0;hide();
  if(!d)return Promise.resolve();
  return new Promise(res=>{let done=false;const f=()=>{if(done)return;done=true;removeEventListener('popstate',f);res();};
   addEventListener('popstate',f);try{history.go(-d);}catch{f();}setTimeout(f,700);});
 }
 function hide(){
  depth=0;stopDoc();
  document.documentElement.classList.remove('dlb-on');document.documentElement.style.overflow='';
  setTimeout(()=>{if(!isOpen())document.body.classList.remove('dlb-open');},350);
  if(SOLO&&document.documentElement.classList.contains('dlb-solo')){let back='/';try{const r=new URL(document.referrer);if(r.host===location.host&&!/^\/download-center\//.test(r.pathname))back=r.pathname+r.search+r.hash;}catch{}location.href=back;return;}
  try{opener&&opener.focus&&opener.focus({preventScroll:true});}catch{}
 }
 addEventListener('popstate',e=>{
  if(!root||!isOpen())return;const s=(e.state&&e.state.dlb)||0;
  if(s===0){hide();return;}
  if(s===1&&cur){stopDoc();showList();depth=1;}
 });
 document.addEventListener('keydown',e=>{
  if(!isOpen())return;
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(cur)history.back();else close();return;}
  if(cur&&(e.key==='ArrowLeft'||e.key==='ArrowRight')&&!/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement&&document.activeElement.tagName)){e.preventDefault();e.stopPropagation();turn(e.key==='ArrowLeft'?-1:1);return;}
  if((e.ctrlKey||e.metaKey)&&['s','p','c','x'].includes(e.key.toLowerCase())){e.preventDefault();return;}
  if(e.key==='Tab'){const f=[...root.querySelectorAll('button:not([disabled]),a[href]')].filter(x=>x.offsetParent!==null);if(!f.length)return;
   const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus();}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus();}}
 },true);

 // ---- lists (same public services the Download Center page uses) ----
 async function json(u){const r=await fetch(u,{cache:'no-store',credentials:'same-origin'});const d=await r.json().catch(()=>null);if(!r.ok||!d||!Array.isArray(d.documents))throw Error('list');return d;}
 function load(t){
  if(cache[t])return Promise.resolve(cache[t]);if(inflight[t])return inflight[t];
  return inflight[t]=(async()=>{
   let items;
   if(t==='tds'){let d;try{d=await json(DC+'?action=list&_='+Date.now());}catch{const r=await fetch('/download-center/documents.json',{cache:'no-store'});if(!r.ok)throw Error('list');d={documents:await r.json()};}
    items=d.documents.map(x=>({id:x.id,title:x.title,kind:x.kind||'PDF document',bytes:x.bytes,mime:'application/pdf',url:DC+'?action=file&id='+encodeURIComponent(x.id),view:true}));}
   else if(t==='catalogs'){
    const d=await json(DC+'?action=catalog-list');
    items=d.documents.map(x=>{
     const id=encodeURIComponent(x.id);
     return {...x,kind:'PDF',mime:'application/pdf',view:true,url:DC+'?action=catalog-open&id='+id,download:DC+'?action=catalog-download&id='+id};
    });
   }
   else{const d=await json(VCR+'?action=list&category='+t+'&_='+Date.now());
    items=d.documents.map(x=>({id:x.id,title:x.title,kind:kindOf(x.mime),bytes:x.bytes,mime:x.mime,url:VCR+'?action=file&id='+encodeURIComponent(x.id),view:['application/pdf','image/png','image/jpeg'].includes(x.mime)}));}
   return cache[t]=items;
  })().finally(()=>{delete inflight[t];});
 }
 function counts(){root.querySelectorAll('.dlb-tabs button').forEach(b=>{const c=cache[b.dataset.tab],em=b.querySelector('em');if(c){em.textContent=c.length;em.hidden=false;}});}
 function cols(){const v=root&&parseInt(getComputedStyle(root).getPropertyValue('--dlb-cols'));return innerWidth<=700?1:v>0?v:innerWidth<=1000?2:3;}
 function card(d){
  const viewButton='<button type="button" class="dlb-view">'+ICON.eye+'<span>View</span></button>';
  return '<li class="dlb-card'+(d.download?' can-view catalog-card':d.view?' can-view':'')+'" data-id="'+esc(d.id)+'"><span class="dlb-ic">'+(d.mime&&d.mime.startsWith('image/')?ICON.img:ICON.pdf)+'</span><span class="dlb-t"><b title="'+esc(d.title)+'">'+esc(d.title)+'</b><small>'+esc([d.kind,size(d.bytes)].filter(Boolean).join(' · '))+'</small></span>'+
  (d.download?'<span class="dlb-catalog-actions">'+viewButton+'<a class="dlb-view dlb-download" href="'+esc(d.download)+'" download><span aria-hidden="true">↓</span><span>Download</span></a></span>':d.view?viewButton:'<span class="dlb-lock">'+ICON.lock+' Members only</span>')+'</li>';}
 function show(){
  if(!root)return;
  root.querySelectorAll('.dlb-tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
  const list=$('.dlb-list'),msg=$('.dlb-msg'),pg=$('.dlb-pg'),items=cache[tab];
  if(!items){list.innerHTML='';pg.innerHTML='';msg.textContent=inflight[tab]?'Loading documents…':'The documents could not be loaded. Please try again later.';if(!inflight[tab])load(tab).then(show,()=>{});return;}
  msg.textContent=items.length?'':'No documents are available in this section yet.';
  // rows per page: as many as fit the sheet without an inner scrollbar (at least 2)
  const c=cols();list.innerHTML=items.slice(0,c).map(card).join('');
  const one=list.firstElementChild,rowH=one?one.offsetHeight+10:64;
  const rect=getComputedStyle(root).getPropertyValue('--dlb-rect').trim()==='1',cs=getComputedStyle(root),fixed=rect?$('.dlb-listview').offsetHeight-list.offsetHeight+parseFloat(cs.paddingTop)+parseFloat(cs.paddingBottom):root.offsetHeight-list.offsetHeight,avail=(rect?root.clientHeight:innerWidth>700?innerHeight-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--dt-footer-h'))||48)-16:innerHeight-10)-fixed;
  per=c*Math.max(2,Math.min(rect?12:innerWidth>700?4:6,Math.floor((avail+10)/rowH)));
  const pages=Math.max(1,Math.ceil(items.length/per));page=Math.min(page,pages);
  list.innerHTML=items.slice((page-1)*per,page*per).map(card).join('');
  list.querySelectorAll('.dlb-card.can-view').forEach(li=>li.addEventListener('click',e=>{
   if(e.target.closest('.dlb-download'))return;
   view(items.find(x=>String(x.id)===li.dataset.id));
  }));
  pg.innerHTML='';if(pages>1){for(let n=1;n<=pages;n++){const b=document.createElement('button');b.type='button';b.textContent=n;if(n===page)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{page=n;show();});pg.append(b);}}
 }
 window.addEventListener('storage',e=>{
  if(e.key!=='dt-download-center-updated'||!isOpen())return;
  delete cache.catalogs;
  load('catalogs').then(()=>{counts();if(tab==='catalogs'&&!cur)show();}).catch(()=>{if(tab==='catalogs'&&!cur)show();});
 });
 function showList(){if(!root)return;$('.dlb-listview').hidden=false;$('.dlb-docview').hidden=true;root.classList.remove('dlb-doc');}

 // ---- view-only viewer (same rendering and watermark as the Download Center page) ----
 let CV={seq:0,doc:null,img:null,page:1,pages:1},pdfReady=null;
 function pdfjs(){if(window.pdfjsLib)return Promise.resolve();if(pdfReady)return pdfReady;
  return pdfReady=new Promise((res,rej)=>{const s=document.createElement('script');s.src=PDFJS+'pdf.min.js?v=3.11.174';s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.js?v=3.11.174';res();};s.onerror=()=>{pdfReady=null;rej(Error('The viewer could not be loaded.'));};document.head.append(s);});}
 function stamp(){const t=new Date();return 'Direct Trade Ltd. · View only · '+String(t.getDate()).padStart(2,'0')+'.'+String(t.getMonth()+1).padStart(2,'0')+'.'+t.getFullYear();}
 function watermark(ctx,w,h,k){ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-Math.PI/6);ctx.font='700 '+Math.round(22*k)+'px Arial, sans-serif';ctx.fillStyle='rgba(7,29,50,.13)';ctx.textAlign='center';
  const t=stamp(),dx=ctx.measureText(t).width+80*k,dy=110*k,R=Math.hypot(w,h);let row=0;for(let y=-R;y<R;y+=dy,row++)for(let x=-R;x<R;x+=dx)ctx.fillText(t,x+(row%2?dx/2:0),y);ctx.restore();}
 function vmsg(t){const m=$('.dlb-vmsg');m.textContent=t;m.hidden=!t;}
 function stopDoc(){CV.seq++;if(CV.task){try{CV.task.cancel();}catch{}CV.task=null;}try{CV.doc&&CV.doc.destroy();}catch{}CV.doc=null;CV.img=null;cur=null;if(root){const c=$('.dlb-docview canvas');c.hidden=true;c.width=c.height=0;}}
 async function view(d){
  if(!d||!d.view)return;stopDoc();cur=d;const seq=CV.seq;
  $('.dlb-listview').hidden=true;$('.dlb-docview').hidden=false;root.classList.add('dlb-doc');
  $('.dlb-vt b').textContent=d.title;$('.dlb-vt small').textContent=[d.kind,size(d.bytes)].filter(Boolean).join(' · ');
  $('.dlb-pinfo').textContent='';$('.dlb-prev').disabled=$('.dlb-next').disabled=true;vmsg('Loading…');
  try{history.pushState({dlb:2},'');depth=2;}catch{}
  setTimeout(()=>$('.dlb-back').focus({preventScroll:true}),50);
  try{
   const r=await fetch(d.url,{headers:{'X-DC-View':'1'},credentials:'same-origin',cache:'no-store'});
   if(!r.ok)throw Error('The document could not be loaded.');
   const buf=await r.arrayBuffer();if(seq!==CV.seq)return;
   if((d.mime||'').startsWith('image/')){CV.img=await createImageBitmap(new Blob([buf],{type:d.mime}));CV.pages=1;}
   else{await pdfjs();if(seq!==CV.seq)return;CV.doc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf),isEvalSupported:false,cMapUrl:PDFJS+'cmaps/',cMapPacked:true,standardFontDataUrl:PDFJS+'standard_fonts/'}).promise;CV.pages=CV.doc.numPages;}
   if(seq!==CV.seq)return;CV.page=1;vmsg('');await draw();
  }catch(e){if(seq===CV.seq)vmsg(e.message||'The document could not be loaded.');}
 }
 function turn(n){if(!cur||!CV.doc)return;const p=CV.page+n;if(p<1||p>CV.pages)return;CV.page=p;draw();}
 // v453: page size rule - the whole page fits the viewer both ways, for every document and screen:
 // width = min(box width - 24, 760, free height x page width / page height); the free height is measured, never fixed
 function fitW(box,pw,ph){const cs=getComputedStyle(box),aw=box.clientWidth-24,ah=box.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-2;
  return Math.max(120,Math.floor(Math.min(aw,760,ah*pw/ph)));}
 async function draw(){
  if(!cur||(!CV.doc&&!CV.img))return;const seq=CV.seq,c=$('.dlb-docview canvas'),box=$('.dlb-vbody'),dpr=Math.min(2,window.devicePixelRatio||1);let W;
  c.hidden=false;
  if(CV.img){W=fitW(box,CV.img.width,CV.img.height);const k=W/CV.img.width;c.width=Math.round(W*dpr);c.height=Math.round(CV.img.height*k*dpr);c.style.width=W+'px';c.style.height=Math.round(CV.img.height*k)+'px';
   const ctx=c.getContext('2d');ctx.drawImage(CV.img,0,0,c.width,c.height);watermark(ctx,c.width,c.height,dpr*W/800);$('.dlb-nav').hidden=true;return;}
  $('.dlb-nav').hidden=false;
  const pg=await CV.doc.getPage(CV.page);if(seq!==CV.seq)return;
  const v1=pg.getViewport({scale:1});W=fitW(box,v1.width,v1.height);const vp=pg.getViewport({scale:W/v1.width*dpr});
  c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.style.width=W+'px';c.style.height=Math.round(vp.height/dpr)+'px';
  const ctx=c.getContext('2d');if(CV.task){try{CV.task.cancel();}catch{}}const task=CV.task=pg.render({canvasContext:ctx,viewport:vp});
  try{await task.promise;}catch(e){if(e&&e.name==='RenderingCancelledException')return;throw e;}finally{if(CV.task===task)CV.task=null;}if(seq!==CV.seq)return;
  watermark(ctx,c.width,c.height,dpr*W/800);
  $('.dlb-pinfo').textContent=CV.page+' / '+CV.pages;$('.dlb-prev').disabled=CV.page<=1;$('.dlb-next').disabled=CV.page>=CV.pages;box.scrollTop=0;
 }

 // ---- v440: window title "Download Center" as a split-flap board, flips once each time the window opens ----
 const FL={CH:'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',FLIP:75,STAG:45,MIN:6,MAX:14,cells:[],seq:0};
 function buildFlap(h2){
  const txt=h2.textContent.trim();h2.innerHTML='<span class="dlb-tt">'+esc(txt)+'</span>';
  const board=document.createElement('span');board.className='dlb-flap';board.setAttribute('aria-hidden','true');
  txt.split(' ').forEach(w=>{const row=document.createElement('span');row.className='sf-row';
   w.split('').forEach(c=>{const d=document.createElement('span');d.className='sf-c';
    d.innerHTML='<b class="sf-t"><i></i></b><b class="sf-b"><i></i></b><b class="sf-ft"><i></i></b><b class="sf-fb"><i></i></b>';row.append(d);FL.cells.push({el:d,ch:c,cur:' '});});
   board.append(row);});
  h2.append(board);
 }
 function fset(el,sel,c){el.querySelector(sel+' i').textContent=c;}
 function fflip(cell,next,seq,done){if(seq!==FL.seq)return;const el=cell.el,cur=cell.cur;fset(el,'.sf-t',next);fset(el,'.sf-b',cur);fset(el,'.sf-ft',cur);fset(el,'.sf-fb',next);
  const ft=el.querySelector('.sf-ft'),fb=el.querySelector('.sf-fb'),end=()=>{cell.cur=next;fset(el,'.sf-b',next);fset(el,'.sf-ft',next);done&&done();};
  if(!ft.animate){end();return;}
  ft.animate([{transform:'rotateX(0deg)'},{transform:'rotateX(-90deg)'}],{duration:FL.FLIP/2,easing:'ease-in',fill:'forwards'});
  fb.animate([{transform:'rotateX(90deg)'},{transform:'rotateX(90deg)',offset:.5},{transform:'rotateX(0deg)'}],{duration:FL.FLIP,easing:'ease-out',fill:'forwards'}).onfinish=end;}
 function runFlap(){
  const seq=++FL.seq;
  FL.cells.forEach(c=>{c.cur=' ';['.sf-t','.sf-b','.sf-ft','.sf-fb'].forEach(k=>fset(c.el,k,' '));c.el.querySelectorAll('b').forEach(b=>b.getAnimations&&b.getAnimations().forEach(a=>a.cancel()));});
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){FL.cells.forEach(c=>{c.cur=c.ch;['.sf-t','.sf-b','.sf-ft','.sf-fb'].forEach(k=>fset(c.el,k,c.ch));});return;}
  FL.cells.forEach((cell,i)=>setTimeout(()=>{let n=FL.MIN+Math.floor(Math.random()*(FL.MAX-FL.MIN+1));
   (function step(){if(seq!==FL.seq)return;if(n--<=0){fflip(cell,cell.ch,seq);return;}fflip(cell,FL.CH[Math.floor(Math.random()*FL.CH.length)],seq,step);})();},150+i*FL.STAG));
 }
 window.DTDownload={open:()=>open(null),close};
})();

/* v456: Download Center window - a short split-flap "clack" when the mouse moves onto a document row.
   Mouse only (no sound on phones and tablets), volume 45 %, at most one sound per 0.1 s.
   The sound is made in the browser (Web Audio); no audio file is loaded. Browsers allow sound only after the
   visitor has clicked on the page once - opening the window from the footer link counts. */
(function(){
 if(!window.matchMedia||!matchMedia('(hover:hover) and (pointer:fine)').matches)return;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 const VOL=.45;let ctx=null,out=null,last=0;
 function ready(){try{if(!ctx){ctx=new AC();out=ctx.createGain();out.gain.value=VOL;out.connect(ctx.destination);}if(ctx.state==='suspended')ctx.resume();}catch(e){ctx=null;}}
 function noise(dur){const b=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*dur),ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ctx.createBufferSource();s.buffer=b;return s;}
 function env(g,t,a,peak,rel){g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(0.0001,t+a+rel);}
 function clack(){const t=ctx.currentTime+.005;
  for(let i=0;i<3;i++){const s=t+i*.045,n=noise(.03),bp=ctx.createBiquadFilter(),g=ctx.createGain();bp.type='bandpass';bp.frequency.value=2400-i*300;bp.Q.value=3;
   n.connect(bp).connect(g).connect(out);env(g,s,.002,.75-i*.15,.025);n.start(s);n.stop(s+.03);
   const o=ctx.createOscillator(),og=ctx.createGain();o.type='square';o.frequency.value=180;o.connect(og).connect(out);env(og,s,.002,.08,.02);o.start(s);o.stop(s+.03);}}
 document.addEventListener('pointerdown',ready,true);
 document.addEventListener('pointerover',e=>{
  if(e.pointerType!=='mouse'||!ctx||ctx.state!=='running')return;
  const r=e.target.closest&&e.target.closest('.dlb-list .dlb-card');if(!r||(e.relatedTarget&&r.contains(e.relatedTarget)))return;
  const now=performance.now();if(now-last<100)return;last=now;try{clack();}catch(err){}
 },true);
})();
