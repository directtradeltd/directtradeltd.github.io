/* v527 — seasonal greeting and golden particles, Istanbul calendar, homepage only. */
(function(){
 'use strict';
 var root=document.documentElement, hero=document.querySelector('body.home .hv');
 if(!hero)return;
 // The same Istanbul calendar controls the header greeting and the gold particles.
 var calendar=new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Istanbul',year:'numeric',month:'numeric',day:'numeric'});
 function greetingYear(date){
  var parts=calendar.formatToParts(date);
  function value(type){return Number(parts.find(p=>p.type===type).value)}
  var m=value('month'),d=value('day');
  if(m===12&&d>=15)return value('year')+1;
  if(m===1&&d<=8)return value('year');
  return 0;
 }
 var brand=document.querySelector('body.home > header > .brand'), greeting, shownYear=0;
 // Individual vector numerals keep the lettering consistent without a web font.
 var digits=[
  'M22 0C7 0 0 14 0 31S7 60 21 60S43 47 43 29S36 0 22 0ZM22 10C29 10 31 18 31 29S28 50 21 50S12 43 12 31S15 10 22 10Z',
  'M4 12L21 1H32V49H42V59H5V49H19V15L8 22Z',
  'M0 18C3 6 11 0 22 0C34 0 41 7 41 17C41 27 35 33 27 40L17 48H43L40 59H0V50L20 32Q29 24 29 18C29 8 17 7 10 18Z',
  'M1 14Q6 0 22 0C42 0 48 20 33 29C50 36 44 60 21 60Q5 60 0 45L11 41C15 55 32 51 31 41Q30 34 15 35V25C36 26 32 10 22 10Q15 10 12 18Z',
  'M25 1H38V36H44V46H38V59H26V46H0V37ZM26 16L12 36H26Z',
  'M5 1H41L39 12H15L14 23C29 17 43 25 43 39C43 63 9 68 0 47L10 42C16 55 31 51 31 40C31 29 19 27 12 34L2 31Z',
  'M42 13L32 18C26 5 14 10 12 27C24 16 43 23 43 40C43 66 0 71 0 33C0 -4 32 -8 42 13ZM22 31C9 31 10 50 22 50C34 50 34 31 22 31Z',
  'M0 1H45V10C31 27 24 42 20 59H6C11 41 20 24 31 12H0Z',
  'M10 28C-6 17 3 0 22 0C41 0 49 18 33 28C51 37 45 60 22 60C-2 60 -7 37 10 28ZM22 10C11 10 12 24 22 24C32 24 33 10 22 10ZM22 34C9 34 9 50 22 50C35 50 35 34 22 34Z',
  'M1 47L11 42C17 55 29 50 31 33C19 44 0 37 0 20C0 -6 43 -11 43 27C43 64 11 68 1 47ZM21 29C34 29 33 10 21 10C9 10 9 29 21 29Z'
 ];
 function updateGreeting(year){
  if(!brand||year===shownYear)return;
  shownYear=year;
  if(greeting){greeting.remove();greeting=null}
  brand.parentNode.classList.toggle('dt-festive',!!year);
  if(!year)return;
  var numerals=String(year).split('').map(function(d,i){
   return '<path transform="translate('+(i*44)+' 0)" d="'+digits[d]+'"/>';
  }).join('');
  greeting=document.createElement('span');
  greeting.className='dt-greeting';
  greeting.setAttribute('role','img');
  greeting.setAttribute('aria-label','Merry Christmas & Happy '+year);
  greeting.innerHTML=`
   <svg viewBox="0 0 392 108" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">
    <defs>
     <linearGradient id="dt-foil" x2=".22" y2="1">
      <stop stop-color="#ffe277"/><stop offset=".42" stop-color="#fff1a7"/>
      <stop offset=".78" stop-color="#ffdc61"/><stop offset="1" stop-color="#e9ad2f"/>
     </linearGradient>
     <path id="dt-star" d="M0 -5 1.5 -1.6 5 -1.5 2.2 .9 3.2 4.2 0 2.3 -3.2 4.2 -2.2 .9 -5 -1.5 -1.5 -1.6Z"/>
    </defs>
    <g fill="#fffbed" font-family="Arial,Helvetica,sans-serif" font-weight="900" text-anchor="middle" stroke="#fffbed" stroke-width=".55">
     <text x="82.5" y="60" font-size="21" textLength="163" lengthAdjust="spacingAndGlyphs">MERRY CHRISTMAS</text>
     <text x="99" y="88" font-size="31" textLength="126" lengthAdjust="spacingAndGlyphs">&amp; HAPPY</text>
    </g>
    <g fill="url(#dt-foil)">
     <path d="M337 40Q320 24 304 37Q315 16 337 40 M338 40Q331 23 311 15Q334 17 338 40 M339 38Q340 18 328 8Q345 16 339 38 M341 38Q345 9 366 13Q349 19 341 38 M344 39Q361 12 382 25Q364 22 344 39 M347 41Q378 25 385 46Q373 34 347 41 M347 43Q376 40 381 67Q371 48 347 43 M347 46Q370 55 358 77Q361 60 347 46 M344 50Q359 66 346 75Q350 62 344 50"/>
     <use href="#dt-star" x="302" y="29"/><use href="#dt-star" x="325" y="12"/>
     <use href="#dt-star" x="354" y="6"/><use href="#dt-star" x="381" y="22"/>
     <use href="#dt-star" x="386" y="59"/><use href="#dt-star" x="349" y="83"/>
     <g transform="translate(179 40) skewX(-10) scale(.943 1)" fill-rule="evenodd">${numerals}</g>
    </g>
   </svg>`;
  brand.after(greeting);
 }
 var reduced=matchMedia('(prefers-reduced-motion: reduce)');
 var canvas,ctx,points=[],frame=0,last=0,w=0,h=0,resizeObserver;
 function resize(){
  var rect=hero.getBoundingClientRect();w=rect.width;h=rect.height;
  var scale=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
  ctx.setTransform(scale,0,0,scale,0,0);
 }
 function draw(now){
  var dt=last?Math.min((now-last)/1000,.05):0;last=now;
  ctx.clearRect(0,0,w,h);
  points.forEach(function(p,i){
   p.y=(p.y-dt*p.speed+1)%1;p.phase+=dt*.8;
   var x=(p.x+Math.sin(p.phase)*.018)*w,y=p.y*h;
   ctx.globalAlpha=.25+.6*Math.abs(Math.sin(p.phase));
   ctx.fillStyle='#f4c668';ctx.beginPath();ctx.arc(x,y,p.r,0,Math.PI*2);ctx.fill();
   if(i%8===0){
    ctx.strokeStyle='#ffe5a0';ctx.lineWidth=.7;ctx.beginPath();
    ctx.moveTo(x-p.r*2,y);ctx.lineTo(x+p.r*2,y);ctx.moveTo(x,y-p.r*2);ctx.lineTo(x,y+p.r*2);ctx.stroke();
   }
  });
  ctx.globalAlpha=1;
  if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(draw);
 }
 function stop(){
  cancelAnimationFrame(frame);frame=0;last=0;
  if(resizeObserver)resizeObserver.disconnect();
  if(canvas)canvas.remove();canvas=null;
 }
 function sync(){
  var year=(!document.hidden&&!root.classList.contains('dt-intro-hold'))?greetingYear(new Date()):0;
  updateGreeting(year);
  if(!year){stop();return}
  if(canvas)return;
  canvas=document.createElement('canvas');canvas.className='dt-holiday-gold';canvas.setAttribute('aria-hidden','true');
  ctx=canvas.getContext('2d');if(!ctx){canvas=null;return}
  hero.appendChild(canvas);
  points=Array.from({length:innerWidth<=700?48:105},()=>({x:Math.random(),y:Math.random(),r:.5+Math.random()*2.3,speed:.03+Math.random()*.09,phase:Math.random()*Math.PI*2}));
  resize();
  if('ResizeObserver' in window){resizeObserver=new ResizeObserver(function(){resize();if(reduced.matches)draw(performance.now())});resizeObserver.observe(hero)}
  draw(performance.now());
 }
 new MutationObserver(sync).observe(root,{attributes:true,attributeFilter:['class']});
 document.addEventListener('visibilitychange',sync);
 addEventListener('pageshow',sync);
 reduced.addEventListener('change',function(){stop();sync()});
 addEventListener('resize',function(){if(canvas){resize();if(reduced.matches)draw(performance.now())}});
 setInterval(sync,1000);
 sync();
})();
