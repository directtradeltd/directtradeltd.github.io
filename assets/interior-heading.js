(()=>{
const selectors='.page-heading>.heading-copy,.am-hero>.am-hero-text,.hero>.hero-copy';
function fit(){document.querySelectorAll(selectors).forEach(copy=>{copy.style.transform='none';const hero=copy.parentElement,css=getComputedStyle(hero);const available=hero.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);const natural=copy.offsetHeight;const scale=Math.min(1,available/Math.max(1,natural),copy.clientWidth/Math.max(1,copy.scrollWidth));copy.style.transform='scale('+Math.max(.01,scale)+')';});}
let pending=false;function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;fit();});}
addEventListener('resize',schedule);addEventListener('load',schedule);if(document.fonts)document.fonts.ready.then(schedule);schedule();
})();