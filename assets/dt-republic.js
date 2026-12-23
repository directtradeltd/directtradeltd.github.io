/* v521 — Republic Day badge, Turkey time, home only */
(function(){
 'use strict';
 var root=document.documentElement, menu=document.querySelector('body.home header .menu-toggle');
 if(!menu)return;
 var header=menu.closest('header'), badge, canvas, ctx, source, frame=0, start=0;
 var reduced=matchMedia('(prefers-reduced-motion: reduce)');
 var calendar=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',month:'numeric',day:'numeric',hour:'numeric',hourCycle:'h23'});
 function festive(date){
  var p=calendar.formatToParts(date),get=t=>Number(p.find(x=>x.type===t).value);
  return get('month')===10&&(get('day')===29||(get('day')===28&&get('hour')>=13));
 }
 function position(){
  if(!badge)return;
  var m=menu.getBoundingClientRect(),h=header.getBoundingClientRect();
  badge.style.width=m.width+'px';badge.style.height=m.height+'px';
  badge.style.left=(m.left-h.left-m.width-8)+'px';badge.style.top=(m.top-h.top)+'px';
 }
 function paint(now){
  if(!badge)return;
  var t=reduced.matches?0:(now-start)/1000;
  ctx.clearRect(0,0,180,120);
  for(var i=0;i<90;i++){
   var u=i/90,a=u*9-t*2.1,amp=4*(.35+u*.65),y=8+Math.sin(a)*amp;
   var height=104-2*Math.cos(a);
   ctx.drawImage(source,i*600/90,0,600/90,400,12+i*156/90,y,156/90+.4,height);
   var light=Math.cos(a)*.14;
   ctx.fillStyle=light>0?'rgba(255,255,255,'+light+')':'rgba(0,0,0,'+(-light)+')';
   ctx.fillRect(12+i*156/90,y,156/90+.4,height);
  }
  if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(paint);
 }
 function stop(){
  cancelAnimationFrame(frame);frame=0;
  if(badge)badge.remove();badge=null;
 }
 function sync(){
  if(!festive(new Date())||root.classList.contains('dt-intro-hold')||document.hidden){stop();return}
  if(badge){position();return}
  badge=document.createElement('div');badge.className='dt-republic-badge';badge.setAttribute('role','img');badge.setAttribute('aria-label','Republic Day — 29 October');
  canvas=document.createElement('canvas');canvas.width=180;canvas.height=120;canvas.setAttribute('aria-hidden','true');
  var label=document.createElement('span');label.textContent='REPUBLIC DAY';
  badge.append(canvas,label);header.insertBefore(badge,menu);
  ctx=canvas.getContext('2d');source=document.createElement('canvas');source.width=600;source.height=400;
  var s=source.getContext('2d');s.fillStyle='#e30a17';s.fillRect(0,0,600,400);
  s.fillStyle='#fff';s.beginPath();s.arc(200,200,100,0,Math.PI*2);s.fill();
  s.fillStyle='#e30a17';s.beginPath();s.arc(225,200,80,0,Math.PI*2);s.fill();
  s.fillStyle='#fff';s.beginPath();
  for(var i=0;i<10;i++){var a=Math.PI+i*Math.PI/5,r=i%2?50*.381966:50,x=333.333+r*Math.cos(a),y=200+r*Math.sin(a);if(i)s.lineTo(x,y);else s.moveTo(x,y)}
  s.closePath();s.fill();position();start=performance.now();paint(start);
 }
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
 if('ResizeObserver' in window)new ResizeObserver(position).observe(header);
 addEventListener('resize',position);document.addEventListener('visibilitychange',sync);
 reduced.addEventListener('change',function(){stop();sync()});setInterval(sync,1000);sync();
})();
