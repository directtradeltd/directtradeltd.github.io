/* Download Center page protection; the embedded PDF viewer is independent. */
(()=>{
 'use strict';
 function editable(target){return !!target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');}
 for(const type of ['contextmenu','selectstart','copy','dragstart']){
  document.addEventListener(type,event=>{if(!editable(event.target))event.preventDefault();});
 }
 document.addEventListener('keydown',event=>{
  const k=event.key.toLowerCase();if(!editable(event.target)&&(event.ctrlKey||event.metaKey)&&(k==='c'||((k==='s'||k==='p')&&document.querySelector('#dc-viewer.dc-viewonly[open]'))))event.preventDefault();
 });
})();
