/* v365 — desktop: dialogs open without blocking the footer (footer stays visible and clickable above the dimmed page) */
(function(){if(!window.HTMLDialogElement||!window.matchMedia||!matchMedia('(min-width: 701px)').matches)return;
  HTMLDialogElement.prototype.showModal=function(){if(this.open)return;var d=this;d.classList.add('dt-modal');d.show();
    var bd=document.createElement('div');bd.className='dt-modal-bd';d.parentNode.insertBefore(bd,d);d._dtbd=bd;
    var fin=function(){if(d._dtbd){d._dtbd.remove();d._dtbd=null}d.classList.remove('dt-modal');d.removeEventListener('close',fin)};d.addEventListener('close',fin);
    try{var f=d.querySelector('[autofocus],button,a[href],input,select,textarea');(f||d).focus({preventScroll:true})}catch(e){}};
})();