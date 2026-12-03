
/* 2/12: per chi non e' iscritto, cliccare un'offerta (o il lucchetto) apre la finestrella veloce invece della scheda grande */
(function(){
  var v=document.getElementById('tv-veloce'); if(!v) return;
  function apri(card){
    var img=card.querySelector('.tmc-product-image img'), luogo=card.querySelector('.tmc-product-k');
    v.querySelector('.tv-veloce-foto img').src=img?img.getAttribute('src'):'';
    v.querySelector('.tv-veloce-luogo').textContent=luogo?luogo.textContent:'';
    if(!v.open) v.showModal();
  }
  window.addEventListener('click',function(e){
    var t=e.target.closest&&e.target.closest('[data-tmc-product], .tmc-card-lock'); if(!t) return;
    var card=t.closest('.tmc-product.is-locked'); if(!card) return;
    e.preventDefault(); e.stopImmediatePropagation(); apri(card);
  },true);
  v.addEventListener('click',function(e){
    if(e.target===v||e.target.closest('[data-veloce-chiudi]')){ v.close(); return; }
    var b=e.target.closest('[data-veloce]'); if(!b) return;
    v.close();
    var sel=b.getAttribute('data-veloce')==='accedi'?'[data-member-access][data-member-login]':'[data-member-access]:not([data-member-login])';
    var bersaglio=[].find.call(document.querySelectorAll(sel),function(x){return !v.contains(x);});
    if(bersaglio) bersaglio.click();
    /* da "Iscriviti" si va dritti al modulo, senza il riquadro intermedio */
    if(b.getAttribute('data-veloce')!=='accedi'){ var s=document.querySelector('#tmc-detail [data-member-signup]'); if(s&&s.offsetParent) s.click(); }
  });
})();
