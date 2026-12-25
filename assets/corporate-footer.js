(()=>{
 'use strict';
 const year = new Date().getFullYear();
 document.querySelectorAll('.copyright-year').forEach(label => { label.textContent = year; });
 // The two portal dialogs have a separate footer inside the panel.
 const mobile=matchMedia('(max-width: 700px)');
 document.querySelectorAll('footer.portal-footer > span:first-child').forEach(label=>{
  const original=label.textContent;
  function syncLabel(){
   const text=mobile.matches?'©'+year+' '+original:original;
   if(label.textContent!==text)label.textContent=text;
  }
  syncLabel();
  mobile.addEventListener('change',syncLabel);
 });
 const roots=document.querySelectorAll('.corp-portal-anim');
 if(!roots.length)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce), (max-width: 700px)');
 function init(root){
  const text=root.querySelector('.country-layout').textContent;
  const layer=document.createElement('span');
  layer.className='country-animation';
  layer.setAttribute('aria-hidden','true');
  const letters=Array.from(text,character=>{
   const span=document.createElement('span');
   span.className='country-character';span.textContent=character;
   layer.appendChild(span);return span;
  });
  const cursor=document.createElement('span');cursor.className='country-cursor';
  layer.appendChild(cursor);root.appendChild(layer);
  const characterDelay=70,cycleDuration=14000;
  let timer=null,index=0,cycleStart=0;
  function positionCursor(){
   if(!root.classList.contains('is-typing'))return;
   const bounds=root.getBoundingClientRect();
   const letter=letters[Math.max(0,index-1)].getBoundingClientRect();
   const x=(index?letter.right:letter.left)-bounds.left;
   const y=letter.top-bounds.top;
   cursor.style.left=Math.max(0,Math.min(x,bounds.width-cursor.offsetWidth))+'px';
   cursor.style.top=Math.max(0,y+(letter.height-cursor.offsetHeight)/2)+'px';
  }
  function reset(){
   cycleStart=performance.now();index=0;letters.forEach(letter=>letter.classList.remove('is-written'));
   positionCursor();timer=setTimeout(type,characterDelay);
  }
  function type(){
   letters[index].classList.add('is-written');index++;
   positionCursor();
   timer=setTimeout(index===letters.length?reset:type,index===letters.length?Math.max(0,cycleDuration-(performance.now()-cycleStart)):characterDelay);
  }
  function configure(){
   clearTimeout(timer);
   root.classList.toggle('is-typing',!reduced.matches);
   if(!reduced.matches)reset();
  }
  reduced.addEventListener('change',configure);
  if('ResizeObserver' in window)new ResizeObserver(positionCursor).observe(root);
  window.addEventListener('resize',positionCursor,{passive:true});
  configure();
 }
 function startDesktop(){
  if(mobile.matches)return;
  mobile.removeEventListener('change',startDesktop);
  roots.forEach(init);
 }
 if(mobile.matches)mobile.addEventListener('change',startDesktop);
 else startDesktop();
})();
