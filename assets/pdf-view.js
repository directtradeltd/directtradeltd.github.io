/* v394 — product pages: documents are viewed only (no download, print or copy). Pages are drawn on a canvas
   with a "View only" watermark, at most 760px wide. Files come from the Download Center service, which serves
   them only to this viewer (X-DC-View header); direct /assets/*.pdf access is blocked on the server. */
(()=>{
 'use strict';
 const views=[...document.querySelectorAll('.pv[data-doc]')];if(!views.length)return;
 const BASE='/download-center/pdfjs/';let ready=null;
 function pdfjs(){if(window.pdfjsLib)return Promise.resolve();if(ready)return ready;
  ready=new Promise((res,rej)=>{const s=document.createElement('script');s.src=BASE+'pdf.min.js?v=3.11.174';s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc=BASE+'pdf.worker.min.js?v=3.11.174';res();};s.onerror=()=>{ready=null;rej(Error('The viewer could not be loaded.'));};document.head.append(s);});return ready;}
 function stamp(){const t=new Date();return 'Direct Trade Ltd. · View only · '+String(t.getDate()).padStart(2,'0')+'.'+String(t.getMonth()+1).padStart(2,'0')+'.'+t.getFullYear();}
 function watermark(ctx,w,h,k){ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-Math.PI/6);ctx.font='700 '+Math.round(22*k)+'px Arial, sans-serif';ctx.fillStyle='rgba(7,29,50,.13)';ctx.textAlign='center';
  const t=stamp(),dx=ctx.measureText(t).width+80*k,dy=110*k,R=Math.hypot(w,h);let row=0;for(let y=-R;y<R;y+=dy,row++)for(let x=-R;x<R;x+=dx)ctx.fillText(t,x+(row%2?dx/2:0),y);ctx.restore();}
 // v453: page size rule - the whole page fits the viewer both ways, for every document and screen:
 // width = min(box width - 24, 760, free height x page width / page height); the free height is measured, never fixed
 function fitW(box,pw,ph){const cs=getComputedStyle(box),aw=box.clientWidth-24,ah=box.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom)-2;
  return Math.max(120,Math.floor(Math.min(aw,760,ah*pw/ph)));}
 function viewer(root){
  const box=root.querySelector('.pv-box'),c=root.querySelector('.pv-canvas'),msg=root.querySelector('.pv-msg'),nav=root.querySelector('.pv-nav'),info=root.querySelector('.pv-info'),prev=root.querySelector('.pv-prev'),next=root.querySelector('.pv-next');
  let doc=null,page=1,busy=0,task=null;
  async function draw(){
   if(!doc)return;const my=++busy,dpr=Math.min(2,window.devicePixelRatio||1),pg=await doc.getPage(page);if(my!==busy)return;
   const v1=pg.getViewport({scale:1}),W=fitW(box,v1.width,v1.height),vp=pg.getViewport({scale:W/v1.width*dpr});
   c.width=Math.round(vp.width);c.height=Math.round(vp.height);c.style.width=W+'px';c.style.height=Math.round(vp.height/dpr)+'px';
   const ctx=c.getContext('2d');if(task){try{task.cancel()}catch(e){}}task=pg.render({canvasContext:ctx,viewport:vp});
   try{await task.promise}catch(e){return}if(my!==busy)return;watermark(ctx,c.width,c.height,dpr*W/800);
   info.textContent='Page '+page+' of '+doc.numPages;prev.disabled=page<=1;next.disabled=page>=doc.numPages;box.scrollTop=0;
  }
  prev.addEventListener('click',()=>{if(page>1){page--;draw();}});next.addEventListener('click',()=>{if(doc&&page<doc.numPages){page++;draw();}});
  let t;addEventListener('resize',()=>{clearTimeout(t);t=setTimeout(draw,150);});
  for(const ev of ['contextmenu','dragstart','selectstart','copy'])root.addEventListener(ev,e=>e.preventDefault());
  (async()=>{try{
   const r=await fetch('/download-center/api.php?action=file&id='+encodeURIComponent(root.dataset.doc),{headers:{'X-DC-View':'1'},cache:'no-store',credentials:'same-origin'});
   if(!r.ok)throw Error('The document could not be loaded.');const buf=await r.arrayBuffer();await pdfjs();
   doc=await window.pdfjsLib.getDocument({data:new Uint8Array(buf),isEvalSupported:false,cMapUrl:BASE+'cmaps/',cMapPacked:true,standardFontDataUrl:BASE+'standard_fonts/'}).promise;
   msg.hidden=true;nav.hidden=false;await draw();
  }catch(e){msg.textContent=e.message||'The document could not be loaded.';}})();
 }
 views.forEach(viewer);
 document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if((e.ctrlKey||e.metaKey)&&(k==='s'||k==='p'))e.preventDefault();});
})();

/* v410 — product document windows: a close (✕) button in the top-right corner. It returns the visitor to where
   they came from on this site; visitors arriving directly or from another site go to the Products page. Esc does the same. */
(()=>{
 const panel=document.getElementById('pdf-panel');if(!panel||!document.querySelector('.pv[data-doc]'))return;
 const b=document.createElement('button');b.type='button';b.className='pv-x';b.setAttribute('aria-label','Close');b.innerHTML='<span aria-hidden="true">✕</span>';
 panel.appendChild(b);panel.classList.add('has-pv-x');
 if(!panel.querySelector('.pv-tabs')){const sp=document.createElement('div');sp.className='pv-xbar';sp.setAttribute('aria-hidden','true');panel.insertBefore(sp,panel.firstChild)}  /* room for the ✕ above the viewer */
 let internal=false;try{internal=!!document.referrer&&new URL(document.referrer).origin===location.origin}catch(e){}
 function leave(){if(internal&&history.length>1){history.back();setTimeout(()=>{location.href='/products/'},700)}else location.href='/products/'}
 b.addEventListener('click',leave);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!e.defaultPrevented)leave()});
})();
