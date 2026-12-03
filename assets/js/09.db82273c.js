
/* 1/12: il nome della struttura non si legge (e non c'e' nella pagina) per chi non e' iscritto.
   Al suo posto lettere finte sfocate della stessa lunghezza; il luogo resta leggibile. */
function tvFinto(t){return (t||'').replace(/[A-Za-zÀ-ÿ]/g,function(c){return c===c.toUpperCase()?'X':'x';}).replace(/[0-9]/g,'0');}
function tvMaschera(card){
  var b=card.querySelector('h3 [data-tmc-product]')||card.querySelector('h3');
  if(b&&!b.querySelector('.tv-nascosto')){ var n=b.textContent; b.innerHTML='<span class="tv-nascosto" aria-hidden="true">'+tvFinto(n)+'</span><span class="sr-only">Iscriviti e scopri l\u2019offerta</span>'; }
  var p=card.querySelector('.tmc-product-summary'); if(p&&!p.classList.contains('tv-nascosto')){ p.textContent=tvFinto(p.textContent); p.classList.add('tv-nascosto'); }
  card.querySelectorAll('img').forEach(function(i){ if(i.getAttribute('alt')) i.alt=''; });
}
(function(){
  var d=document.getElementById('tmc-detail'); if(!d) return;
  function sistema(){
    if(!d.open) return;
    if(!d.querySelector('.tmc-detail-visual.is-locked')) return;
    var h=d.querySelector('#tmc-detail-title'); if(h&&!h.querySelector('.tv-nascosto')) h.innerHTML='<span class="tv-nascosto" aria-hidden="true">'+tvFinto(h.textContent)+'</span>';
    var r=d.querySelector('.tmc-detail-top .tmc-rich'); if(r&&!r.classList.contains('tv-nascosto')){ r.querySelectorAll('p').forEach(function(p){p.textContent=tvFinto(p.textContent);}); r.classList.add('tv-nascosto'); }
    d.querySelectorAll('img').forEach(function(i){ if(i.getAttribute('alt')) i.alt=''; });
  }
  var osserva=new MutationObserver(function(){ osserva.disconnect(); try{ sistema(); } finally { osserva.observe(d,{attributes:true,attributeFilter:['open'],childList:true,subtree:true}); } });
  osserva.observe(d,{attributes:true,attributeFilter:['open'],childList:true,subtree:true});
})();
document.querySelectorAll('#tmc-travel-catalogo .tmc-product.is-locked').forEach(tvMaschera);
