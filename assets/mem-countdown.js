/* v452 - Corporate Memberships window: 5 s countdown ring next to ENTER.
   Closing is still done by the v437 script in index.html (1.5 s fade in, 5 s hold, 1.2 s fade out;
   a click on [data-close] starts the fade out at once). The ring only shows the 5 s hold, so it
   starts once the fade in is over and reaches 0 exactly when the fade out begins. */
(function(){var d=document.getElementById('membership');if(!d)return;
  var n=d.querySelector('.mem-n'),SEC=5,IN=1500,iv=null,to=null;
  function stop(){clearInterval(iv);clearTimeout(to);iv=to=null}
  function run(){var s=SEC;if(n)n.textContent=s;d.classList.add('mem-run');
    iv=setInterval(function(){s--;if(n)n.textContent=Math.max(s,0);if(s<=0)clearInterval(iv)},1000)}
  function start(){if(iv||to||!d.open)return;if(n)n.textContent=SEC;
    to=setTimeout(run,document.documentElement.classList.contains('dt-mem-intro')?IN:0)}
  d.addEventListener('close',function(){stop();d.classList.remove('mem-run')});
  if(d.open)start();else new MutationObserver(function(){if(d.open)start()}).observe(d,{attributes:true,attributeFilter:['open']});
})();
