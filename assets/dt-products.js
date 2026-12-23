/* Boolean modal state rules: AND (&&), OR (||), NOT (!). */
(function(){
 'use strict';
 function shouldOpen(isCategory,hasPanel,isOpen){return isCategory && hasPanel && !isOpen;}
 function shouldClose(isOpen,closeControl,escapeKey,outsidePanel){return isOpen && (closeControl || escapeKey || outsidePanel);}
 if(typeof module!=='undefined' && module.exports){module.exports={shouldOpen,shouldClose};}
 if(typeof document==='undefined')return;
 const panel=document.querySelector('.catalog-modal');
 const isCategory=Boolean(document.body.dataset.productCategory);
 if(!panel || !isCategory)return;
 const returnUrl=panel.dataset.back;
 const main=document.querySelector('main');
 let isOpen=false;
 function closeCategory(closeControl,escapeKey,outsidePanel){
  if(shouldClose(isOpen,closeControl,escapeKey,outsidePanel)){isOpen=false;window.location.assign(returnUrl);}
 }
 if(shouldOpen(isCategory,Boolean(panel),isOpen)){
  if(typeof panel.showModal==='function'){panel.removeAttribute('open');panel.showModal();}
  else{const backdrop=document.createElement('div');backdrop.className='modal-fallback-backdrop';document.body.append(backdrop);panel.classList.add('fallback');backdrop.addEventListener('click',()=>closeCategory(false,false,true));}
  isOpen=true;if(main)main.inert=true;
  panel.querySelector('[autofocus]')?.focus();
 }
 panel.querySelectorAll('[data-products-close]').forEach(link=>link.addEventListener('click',event=>{
  if(event.button===0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey){event.preventDefault();closeCategory(true,false,false);}
 }));
 panel.addEventListener('cancel',event=>{event.preventDefault();closeCategory(false,true,false);});
 document.addEventListener('keydown',event=>{if(panel.classList.contains('fallback') && event.key==='Escape'){event.preventDefault();closeCategory(false,true,false);}});
 panel.addEventListener('click',event=>{
  const box=panel.getBoundingClientRect();
  const outside=event.clientX<box.left || event.clientX>box.right || event.clientY<box.top || event.clientY>box.bottom;
  closeCategory(false,false,event.target===panel && outside);
 });
 document.querySelectorAll('.heading-video').forEach(video=>video.pause());
})();

/* Block = protected page AND NOT editable AND (content event OR copy shortcut). */
(function(){
 'use strict';
 function shouldBlock(protectedPage,editable,contentEvent,shortcut){return protectedPage && !editable && (contentEvent || shortcut);}
 if(typeof module!=='undefined' && module.exports)module.exports.shouldBlock=shouldBlock;
 if(typeof document==='undefined')return;
 const protectedPage=document.body.classList.contains('products-preview');
 function editable(target){return target instanceof Element && Boolean(target.closest('input,textarea,select,[contenteditable="true"]'));}
 for(const type of ['copy','cut','contextmenu','selectstart','dragstart']){
  document.addEventListener(type,event=>{if(shouldBlock(protectedPage,editable(event.target),true,false))event.preventDefault();},{capture:true});
 }
 document.addEventListener('keydown',event=>{
  const key=event.key.toLowerCase();
  const shortcut=((event.ctrlKey || event.metaKey) && ['a','c','x','s','u'].includes(key)) || (event.ctrlKey && key==='insert') || (event.shiftKey && key==='f10');
  if(shouldBlock(protectedPage,editable(event.target),false,shortcut))event.preventDefault();
 },{capture:true});
})();
