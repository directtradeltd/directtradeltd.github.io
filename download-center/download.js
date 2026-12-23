'use strict';
// v376: one list/viewer engine for every source. Mobile always shows the technical library ("tds") as before;
// on desktop the VCR panel (vcr.js) chooses the section through window.DCList.
(()=>{
 const el=id=>document.getElementById(id),dialog=el('dc-viewer');let size=9;
 const desktop=window.matchMedia?matchMedia('(min-width: 701px)'):{matches:false};
 const VCR_API='/document-portal/vcr.php';
 let docs=[],selected=null,page=1,sequence=0,opener=null,loaded=false,source=null;
 const vcrActive=()=>!!el('vcr-stage')&&desktop.matches;
 const HINT={tds:'Technical data sheets, safety data sheets and certificates of analysis.',certificates:'Certificates and memberships.',disclosures:'Public corporate disclosures.',financial:'Financial documents available to your account.',contracts:'Contracts and agreements available to your account.',company:'Statutory records available to your account.'};
 function emit(name,detail){document.dispatchEvent(new CustomEvent(name,{detail}));}
 function kindOf(mime){return mime==='application/pdf'?'PDF document':mime==='image/png'||mime==='image/jpeg'?'Image':mime&&mime.includes('spreadsheet')?'Excel workbook':mime&&mime.includes('wordprocessing')?'Word document':'Document';}
 function badgeOf(d){return d.mime==='application/pdf'||!d.mime?'PDF':d.mime.startsWith('image/')?'IMG':d.mime.includes('spreadsheet')?'XLS':d.mime.includes('wordprocessing')?'DOC':'FILE';}
 // Normalise both document shapes (packaged/uploaded technical PDFs and portal documents).
 function normal(d,src){
  if(src==='tds'){
   const staticPDF=typeof d.path==='string'&&/^assets\/[a-f0-9]+\.pdf$/.test(d.path);
   const url=staticPDF?'/'+d.path:'/download-center/api.php?action=file&id='+encodeURIComponent(d.id);
   // v392: visitors view only (no download link); signed-in users go through the portal service, which can download.
  if(!signedIn)return {id:d.id,title:d.title,kind:d.kind,bytes:d.bytes,filename:d.filename,url:'/download-center/api.php?action=file&id='+encodeURIComponent(d.id),dl:null,inline:true,locked:false,view:true,mime:'application/pdf'};
  const su=VCR_API+'?action=dcfile&id='+encodeURIComponent(d.id);
  return {id:d.id,title:d.title,kind:d.kind,bytes:d.bytes,filename:d.filename,url:su,dl:su+'&download=1',inline:true,locked:false};
  }
  const url=VCR_API+'?action=file&id='+encodeURIComponent(d.id)+(guestView?'&as=guest':'');
  const inl=['application/pdf','image/png','image/jpeg'].includes(d.mime);
  if(!signedIn)return {id:d.id,title:d.title,kind:kindOf(d.mime),bytes:d.bytes,filename:d.filename,mime:d.mime,url,dl:null,inline:inl,locked:false,view:true};
  return {id:d.id,title:d.title,kind:kindOf(d.mime),bytes:d.bytes,filename:d.filename,mime:d.mime,url,dl:url+'&download=1',inline:inl,locked:src==='certificates'&&!d.public};
 }
 function closePDF(){if(dialog.open)dialog.close();cvReset();el('dc-frame').removeAttribute('src');selected=null;for(const b of el('dc-documents').children)b.setAttribute('aria-pressed','false');if(opener?.isConnected)opener.focus();opener=null;}
 function select(d,button){
  if(d.view){if(!d.inline){el('dc-status').textContent='Please sign in to download this file.';return;}viewOnly(d,button);return;}
  if(!d.inline){const a=document.createElement('a');a.href=d.dl;a.download=d.filename||'';document.body.append(a);a.click();a.remove();return;}
  selected=d.id;opener=button;
  for(const b of el('dc-documents').children)b.setAttribute('aria-pressed',String(b.dataset.id===d.id));
  el('dc-selected').textContent=d.title;el('dc-meta').textContent=d.kind+' · '+Math.ceil(d.bytes/1024)+' KB';
  el('dc-frame').title=d.title;el('dc-frame').src=d.url;el('dc-open').href=d.url;el('dc-download').href=d.dl;el('dc-download').setAttribute('download',d.filename||'document.pdf');
  if(!dialog.open){if(vcrActive())dialog.show();else dialog.showModal();}el('dc-close').focus();
  emit('dc:play',{source,id:d.id});
 }
 function render(){
  const pageView=vcrActive()&&document.querySelector('.dc-panel.dc-page');
  // v393: in page view the list grows with the measured height of the reading area (3 columns x as many 78px rows as fit, at least 3)
  if(pageView){const h=el('dc-documents').clientHeight;size=3*Math.max(3,Math.floor((h+12)/(78+12)));}
  else size=vcrActive()?6:9; // v385: 2 x 3 inside the monitor
  const pages=Math.max(1,Math.ceil(docs.length/size));page=Math.max(1,Math.min(page,pages));
  el('dc-documents').replaceChildren();
  for(const d of docs.slice((page-1)*size,page*size)){
   const b=document.createElement('button');b.type='button';b.className='dc-document'+(d.locked?' dc-restricted':'');b.dataset.id=d.id;b.setAttribute('aria-pressed',String(selected===d.id));if(d.inline)b.setAttribute('aria-haspopup','dialog');
   const badge=document.createElement('span');badge.className='dc-pdf';badge.textContent=badgeOf(d);
   const label=document.createElement('span'),title=document.createElement('strong'),info=document.createElement('small');title.textContent=d.title;info.textContent=d.kind+' · '+Math.ceil(d.bytes/1024)+' KB'+(d.locked?' · Restricted':'')+(d.inline?'':(d.view?' · Sign in to download':' · Download'));label.append(title,info);b.append(badge,label);b.addEventListener('click',()=>select(d,b));el('dc-documents').append(b);
  }
  const nav=el('dc-pagination');nav.replaceChildren();nav.hidden=docs.length<=size;
  function control(label,target,disabled,current=false){const b=document.createElement('button');b.type='button';b.textContent=label;b.disabled=disabled;if(current)b.setAttribute('aria-current','page');b.addEventListener('click',()=>{page=target;render();const active=nav.querySelector('[aria-current="page"]');if(active)active.focus();el('dc-documents').scrollIntoView({block:'start',behavior:'auto'});});nav.append(b);}
  control('Previous',page-1,page===1);for(let n=1;n<=pages;n++)control(String(n),n,false,n===page);control('Next',page+1,page===pages);
  el('dc-count').textContent=shown===null?(source===null?'':'Loading documents…'):docs.length+(shown==='tds'?' PDF documents':' documents');
  el('dc-range').textContent=docs.length?'Showing '+((page-1)*size+1)+'–'+Math.min(page*size,docs.length)+' of '+docs.length:'';
 }
 async function getJSON(url,opts={}){
  const response=await fetch(url,{cache:'no-store',credentials:'same-origin',...opts});
  let data=null;try{data=await response.json();}catch{}
  if(!response.ok){const e=Error((data&&data.error)||'HTTP '+response.status);e.status=response.status;throw e;}
  if(!data||!Array.isArray(data.documents))throw Error('Invalid document list');
  return data;
 }
 // v379: lists are cached per section and prefetched, so switching keys never shows an empty screen.
 const cache={},inflight={},RESTRICTED=['financial','contracts','company'];let shown=null,guestView=false,gen=0,signedIn=false;
 async function fetchSource(src){
  if(src!=='tds'){const d=await getJSON(VCR_API+'?action=list&category='+encodeURIComponent(src)+(guestView?'&as=guest':'')+'&_='+Date.now());return {items:d.documents,note:''};}
  try{let d;try{d=await getJSON('/download-center/api.php?action=list&_='+Date.now());}catch{d=await getJSON('/download-center/api.php?action=list');}
   return {items:d.documents,note:d.uploads_unavailable?'Uploaded documents are temporarily unavailable. Packaged PDFs remain available.':''};}
  catch(err){if(cache.tds)throw err;
   const r=await fetch('/download-center/documents.json',{cache:'no-store'});if(!r.ok)throw err;const items=await r.json();if(!Array.isArray(items))throw err;
   return {items,note:'Showing packaged PDFs only. Uploaded documents could not be retrieved.'};}
 }
 function load(src){
  if(inflight[src])return inflight[src];
  const g=gen;return inflight[src]=fetchSource(src).then(r=>{if(g===gen)cache[src]=r;return r;}).finally(()=>{if(g===gen)delete inflight[src];});
 }
 // Swap the visible list in one step (no intermediate empty state).
 function display(src){
  if(src!==source||!cache[src])return;const entry=cache[src],list=entry.items.map(d=>normal(d,src));
  if(shown!==src)page=1;
  if(shown!==src||JSON.stringify(docs)!==JSON.stringify(list)){docs=list;shown=src;if(selected&&!docs.some(d=>d.id===selected))closePDF();loaded=true;render();}
  loaded=true;el('dc-count').textContent=docs.length+(src==='tds'?' PDF documents':' documents');
  el('dc-status').textContent=entry.note||(docs.length?'':(src==='tds'?'No documents have been published yet.':'No documents are available in this section yet.'));
  emit('dc:loaded',{source:src,count:docs.length});
 }
 async function refresh(){
  const src=source;if(src===null)return;
  try{await load(src);display(src);}
  catch(err){
   if(src!==source)return;
   if(err.status===401){delete cache[src];emit('dc:auth',{source:src});return;}
   if(shown===src)el('dc-status').textContent='The list could not be refreshed. Previously loaded documents remain displayed.';
   else el('dc-status').textContent='The document service is unavailable. Please try again shortly.';
   emit('dc:error',{source:src});
  }
 }
 function prefetch(list){for(const src of list)load(src).then(()=>{if(src===source)display(src);}).catch(()=>{});}
 function show(src){
  if(src===source&&shown===src){refresh();return;}
  closePDF();source=src;
  el('dc-hint').textContent=vcrActive()&&HINT[src]||'Select a document to open it.';
  if(cache[src])display(src);   // instant from cache; the previous list stays until new data arrives otherwise
  else if(shown===null)render();
  refresh();
 }
 function clear(){
  closePDF();source=null;shown=null;docs=[];loaded=false;page=1;
  el('dc-hint').textContent='Press a key on the panel to load a section.';el('dc-status').textContent='';render();
 }
 // Sign-in state changes what Certificates and the restricted sections contain.
 document.addEventListener('dc:session',e=>{
  for(const k of ['certificates',...RESTRICTED])delete cache[k];
  prefetch(['certificates',...(e.detail.signedIn?RESTRICTED:[])]);
 });
 // ---- v392: view-only viewer for visitors: pages drawn on a canvas with a watermark; no download, print or text copy ----
 const CV={doc:null,img:null,page:1,pages:1,seq:0};let pdfjsReady=null;
 function loadPdfjs(){if(window.pdfjsLib)return Promise.resolve();if(pdfjsReady)return pdfjsReady;
  pdfjsReady=new Promise((res,rej)=>{const sc=document.createElement('script');sc.src='/download-center/pdfjs/pdf.min.js?v=3.11.174';sc.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='/download-center/pdfjs/pdf.worker.min.js?v=3.11.174';res();};sc.onerror=()=>{pdfjsReady=null;rej(Error('The viewer could not be loaded.'));};document.head.append(sc);});return pdfjsReady;}
 function stamp(){const t=new Date();return 'Direct Trade Ltd. · View only · '+String(t.getDate()).padStart(2,'0')+'.'+String(t.getMonth()+1).padStart(2,'0')+'.'+t.getFullYear();}
 function watermark(ctx,w,h,k){ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-Math.PI/6);ctx.font='700 '+Math.round(22*k)+'px Arial, sans-serif';ctx.fillStyle='rgba(7,29,50,.13)';ctx.textAlign='center';
  const txt=stamp(),dx=ctx.measureText(txt).width+80*k,dy=110*k,R=Math.hypot(w,h);let row=0;for(let y=-R;y<R;y+=dy,row++)for(let x=-R;x<R;x+=dx)ctx.fillText(txt,x+(row%2?dx/2:0),y);ctx.restore();}
 function cvMsg(t){const m=el('dc-cv-msg');m.textContent=t||'';m.hidden=!t;}
 function cvReset(){CV.seq++;if(CV.doc){try{CV.doc.destroy();}catch{}}CV.doc=null;if(CV.img){try{CV.img.close&&CV.img.close();}catch{}}CV.img=null;
  const c=el('dc-canvas');c.width=c.height=0;el('dc-cv').hidden=true;el('dc-pnav').hidden=true;dialog.classList.remove('dc-viewonly');el('dc-frame').hidden=false;cvMsg('');}
 // v453: page size rule - the whole page fits the viewer both ways, for every document and screen:
 // width = min(box width - 24, 760, free height x page width / page height); the free height is measured, never fixed
 function fitW(box,pw,ph){const cs=getComputedStyle(box),aw=box.clientWidth-24,ah=box.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-2;
  return Math.max(120,Math.floor(Math.min(aw,760,ah*pw/ph)));}
 async function drawPage(){
  // v394: reading size - pages at most 760px wide, centred; scroll inside the viewer
  const seq=CV.seq,c=el('dc-canvas'),box=el('dc-cv'),dpr=Math.min(2,window.devicePixelRatio||1);let W;
  if(CV.img){W=fitW(box,CV.img.width,CV.img.height);const k=W/CV.img.width;c.width=Math.round(W*dpr);c.height=Math.round(CV.img.height*k*dpr);c.style.width=W+'px';c.style.height=Math.round(CV.img.height*k)+'px';
   const ctx=c.getContext('2d');ctx.drawImage(CV.img,0,0,c.width,c.height);watermark(ctx,c.width,c.height,dpr*W/800);return;}
  const page=await CV.doc.getPage(CV.page);if(seq!==CV.seq)return;
  const v1=page.getViewport({scale:1});W=fitW(box,v1.width,v1.height);const scale=W/v1.width,vp=page.getViewport({scale:scale*dpr});
  c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.style.width=W+'px';c.style.height=Math.round(vp.height/dpr)+'px';
  const ctx=c.getContext('2d');await page.render({canvasContext:ctx,viewport:vp}).promise;if(seq!==CV.seq)return;
  watermark(ctx,c.width,c.height,dpr*W/800);
  el('dc-pinfo').textContent='Page '+CV.page+' of '+CV.pages;el('dc-prev').disabled=CV.page<=1;el('dc-next').disabled=CV.page>=CV.pages;box.scrollTop=0;
 }
 async function viewOnly(d,button){
  cvReset();const seq=CV.seq;selected=d.id;opener=button;
  for(const b of el('dc-documents').children)b.setAttribute('aria-pressed',String(b.dataset.id===d.id));
  el('dc-selected').textContent=d.title;el('dc-meta').textContent=d.kind+' · '+Math.ceil(d.bytes/1024)+' KB · View only';
  dialog.classList.add('dc-viewonly');el('dc-frame').hidden=true;el('dc-frame').removeAttribute('src');el('dc-cv').hidden=false;cvMsg('Loading…');
  if(!dialog.open){if(vcrActive())dialog.show();else dialog.showModal();}el('dc-close').focus();emit('dc:play',{source,id:d.id});
  try{
   const r=await fetch(d.url,{headers:{'X-DC-View':'1'},credentials:'same-origin',cache:'no-store'});
   if(!r.ok)throw Error(r.status===401?'Please sign in to view this document.':'The document could not be loaded.');
   const buf=await r.arrayBuffer();if(seq!==CV.seq)return;
   if((d.mime||'application/pdf').startsWith('image/')){CV.img=await createImageBitmap(new Blob([buf],{type:d.mime}));CV.pages=1;CV.page=1;}
   else{await loadPdfjs();if(seq!==CV.seq)return;CV.doc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf),isEvalSupported:false,cMapUrl:'/download-center/pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'/download-center/pdfjs/standard_fonts/'}).promise;CV.pages=CV.doc.numPages;CV.page=1;}
   if(seq!==CV.seq)return;cvMsg('');el('dc-pnav').hidden=!!CV.img;await drawPage();
  }catch(e){if(seq===CV.seq)cvMsg(e.message||'The document could not be loaded.');}
 }
 el('dc-prev').addEventListener('click',()=>{if(CV.doc&&CV.page>1){CV.page--;drawPage();}});
 el('dc-next').addEventListener('click',()=>{if(CV.doc&&CV.page<CV.pages){CV.page++;drawPage();}});
 let cvT;addEventListener('resize',()=>{clearTimeout(cvT);cvT=setTimeout(()=>{if(!el('dc-cv').hidden&&(CV.doc||CV.img))drawPage();},150);});
 el('dc-cv').addEventListener('contextmenu',e=>e.preventDefault());el('dc-cv').addEventListener('dragstart',e=>e.preventDefault());
 function setAuth(on){on=!!on;if(on===signedIn)return;signedIn=on;closePDF();if(shown!==null&&cache[shown]){const s0=shown;shown=null;display(s0);}else render();}
 // v384: administrator public-view preview. Lists and files are fetched fresh, answered by the server as for a visitor.
 function setGuestView(on){guestView=!!on;gen++;for(const k in cache)delete cache[k];for(const k in inflight)delete inflight[k];prefetch(['tds','certificates','disclosures']);if(source!==null)refresh();}
 function relayout(){page=1;render();}
 window.DCList={show,clear,refresh,prefetch,setGuestView,relayout,setAuth,closeViewer:closePDF,get source(){return source;},get viewerOpen(){return dialog.open;}};
 el('dc-close').addEventListener('click',closePDF);dialog.addEventListener('cancel',e=>{e.preventDefault();closePDF();});dialog.addEventListener('close',()=>{el('dc-frame').removeAttribute('src');selected=null;emit('dc:stop',{});});
 el('dc-refresh').addEventListener('click',refresh);
 window.addEventListener('focus',refresh);window.addEventListener('pageshow',refresh);window.addEventListener('storage',e=>{if(e.key==='dt-download-center-updated'&&source==='tds')refresh();});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});setInterval(()=>{if(!document.hidden)refresh();},30000);
 const modeChange=()=>{if(vcrActive())clear();else show('tds');emit('dc:mode',{desktop:vcrActive()});};
 if(desktop.addEventListener)desktop.addEventListener('change',modeChange);
 // Portal lists wait for the panel's first session check so every request shares one portal session.
 document.addEventListener('dc:ready',()=>prefetch(['certificates','disclosures']),{once:true});
 if(vcrActive()){clear();prefetch(['tds']);}else show('tds');
})();
