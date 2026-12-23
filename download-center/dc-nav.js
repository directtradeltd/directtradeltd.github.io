(function(){var a=document.querySelector(".dc-top nav [aria-current]");if(!a)return;var n=a.parentNode;function c(){if(n.scrollWidth>n.clientWidth)n.scrollLeft=a.offsetLeft-(n.clientWidth-a.offsetWidth)/2}c();window.addEventListener("resize",c)})();
/* v389: PAGE view is the default; MONITOR only when the visitor chose it (applied before first paint). */
(function(){var v=null;try{v=localStorage.getItem("dt-dc-view")}catch(e){}if(v!=="monitor"){var p=document.querySelector(".dc-panel");if(p)p.classList.add("dc-page")}})();
