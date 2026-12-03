
/* 3/12: pulsante lungo "Iscriviti ora" del blocco iscrizione: prima vola l'aeroplanino, poi si apre il modulo (come nel blocco voli) */
(function(){
  var b=document.querySelector('[data-isc-vola]');if(!b)return;
  b.addEventListener('click',function(e){
    if(b._via){b._via=false;return;}
    if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    e.stopImmediatePropagation();
    b.classList.remove('vola');void b.offsetWidth;b.classList.add('vola');
    setTimeout(function(){b.classList.remove('vola');b._via=true;b.click();},1100);
  },true);
})();
