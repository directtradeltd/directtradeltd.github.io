/* Protect static login content while preserving all editable-field behavior. */
(()=>{
 'use strict';
 const login=document.getElementById('login-view');
 function editable(target){return !!target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])');}
 function shouldBlock(event){return !!login&&!login.hidden&&!editable(event.target);}
 for(const type of ['contextmenu','selectstart','copy','cut','dragstart']){
  document.addEventListener(type,event=>{if(shouldBlock(event))event.preventDefault();});
 }
 document.addEventListener('keydown',event=>{
  if(shouldBlock(event)&&(event.ctrlKey||event.metaKey)&&['c','x'].includes(event.key.toLowerCase()))event.preventDefault();
 });
})();
