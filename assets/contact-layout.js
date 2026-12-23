(()=>{

const tabs=Array.from(document.querySelectorAll('[role=tab]')),video=document.querySelector('.ct-media video, .contact-media video');
function select(tab){tabs.forEach(t=>{const on=t===tab;t.setAttribute('aria-selected',String(on));t.tabIndex=on?0:-1;document.getElementById(t.getAttribute('aria-controls')).hidden=!on;});if(tab.id==='tab-video'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){video&&video.play().catch(()=>{})}else if(video)video.pause();}
tabs.forEach((t,i)=>{t.addEventListener('click',()=>select(t));t.addEventListener('keydown',e=>{let n;if(e.key==='ArrowRight')n=(i+1)%tabs.length;else if(e.key==='ArrowLeft')n=(i+tabs.length-1)%tabs.length;else if(e.key==='Home')n=0;else if(e.key==='End')n=tabs.length-1;else return;e.preventDefault();select(tabs[n]);tabs[n].focus();});});

function openRequestedTab(){if(location.hash==='#intro'){const tab=document.getElementById('tab-video');if(tab)select(tab);}}
openRequestedTab();window.addEventListener('hashchange',openRequestedTab);

const trigger=document.getElementById('get-directions'),dialog=document.getElementById('directions-dialog'),frame=document.getElementById('directions-frame');
trigger.addEventListener('click',e=>{e.preventDefault();frame.src=frame.dataset.src;dialog.showModal();});
dialog.querySelector('.directions-close').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
dialog.addEventListener('close',()=>{frame.removeAttribute('src');trigger.focus();});
})();