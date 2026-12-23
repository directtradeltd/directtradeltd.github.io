/* v369 — desktop: the Download Center panel always fits between the top links and the footer (scales down proportionally, never scrolls) */
(function(){var P=document.querySelector('.dc-panel'),T=document.querySelector('.dc-top');if(!P)return;
  function fit(){if(innerWidth<=700){P.style.zoom='';document.documentElement.style.overflow='';return}
    P.style.zoom='';var cs=getComputedStyle(P),need=P.offsetHeight+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom);
    var avail=innerHeight-48-(T?T.offsetHeight:0);var k=Math.min(1,avail/need);if(k<1){P.style.zoom=Math.max(.55,k-.005).toFixed(3)}
    // v384: settle in the same frame if the estimate still leaves a scrollbar (deterministic, no visible steps)
    var R=document.documentElement;for(var i=0;i<4&&R.scrollHeight>innerHeight+1;i++){var z=parseFloat(P.style.zoom||'1');if(z<=.55)break;P.style.zoom=Math.max(.55,z*innerHeight/R.scrollHeight-.003).toFixed(3)}
    document.documentElement.style.overflow=document.documentElement.scrollHeight>innerHeight+1?'':'hidden'}
  var t;addEventListener('resize',function(){clearTimeout(t);t=setTimeout(fit,100)});
  if(document.readyState==='complete')fit();else addEventListener('load',fit);
  new MutationObserver(function(){clearTimeout(t);t=setTimeout(fit,60)}).observe(P,{childList:true,subtree:true});
})();