/* v371 — desktop: the portal window always fits above the site footer (scales down proportionally, never clipped or scrolled) */
(function(){var D=document.getElementById('portal');if(!D)return;
  function fit(){if(innerWidth<=700){D.style.zoom='';D.style.removeProperty('max-height');return}
    D.style.zoom='';D.style.setProperty('max-height','none','important');
    var need=D.offsetHeight,avail=innerHeight-48-32;if(!need)return;
    var k=Math.min(1,avail/need);D.style.zoom=k<1?Math.max(.5,k-.005).toFixed(3):''}
  var t;function later(){clearTimeout(t);t=setTimeout(fit,60)}
  addEventListener('resize',later);if(document.readyState==='complete')fit();else addEventListener('load',fit);
  new MutationObserver(later).observe(D,{childList:true,subtree:true,attributes:true,attributeFilter:['open','hidden']});
})();
