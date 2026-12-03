
/* 3/12: la foto si confronta trascinando la linea; i tre passi si accendono uno alla volta da soli,
   come il giro del barter: il mouse sopra ferma, il clic salta al passo */
(function(){
  var sp=document.querySelector('.tv-isc-split');
  if(sp){
    var man=sp.querySelector('.tv-isc-linea span'),tira=false;
    var lati={sx:sp.querySelectorAll('.tv-isc-lab--sx,.tv-isc-et--sx'),dx:sp.querySelectorAll('.tv-isc-lab--dx,.tv-isc-et--dx')};
    function guarda(){var x=sp.clientWidth*(parseFloat(sp.style.getPropertyValue('--pos'))||50)/100,fine=0,inizio=sp.clientWidth,i;
      for(i=0;i<lati.sx.length;i++)fine=Math.max(fine,lati.sx[i].offsetLeft+lati.sx[i].offsetWidth);
      for(i=0;i<lati.dx.length;i++)inizio=Math.min(inizio,lati.dx[i].offsetLeft);
      for(i=0;i<lati.sx.length;i++)lati.sx[i].classList.toggle('via',x<fine+8);
      for(i=0;i<lati.dx.length;i++)lati.dx[i].classList.toggle('via',x>inizio-8);}
    function metti(p){p=Math.max(4,Math.min(96,p));sp.style.setProperty('--pos',p+'%');man.setAttribute('aria-valuenow',Math.round(p));guarda();}
    window.addEventListener('resize',guarda);guarda();
    function daX(x){var r=sp.getBoundingClientRect();metti((x-r.left)/r.width*100);}
    sp.addEventListener('pointerdown',function(e){tira=true;sp.classList.add('tira');try{sp.setPointerCapture(e.pointerId);}catch(_){}daX(e.clientX);});
    sp.addEventListener('pointermove',function(e){if(tira)daX(e.clientX);});
    function lascia(){tira=false;sp.classList.remove('tira');}
    sp.addEventListener('pointerup',lascia);sp.addEventListener('pointercancel',lascia);
    man.addEventListener('keydown',function(e){var p=parseFloat(sp.style.getPropertyValue('--pos'))||50;
      if(e.key==='ArrowLeft'){metti(p-5);e.preventDefault();}else if(e.key==='ArrowRight'){metti(p+5);e.preventDefault();}});
  }
  var giro=document.querySelector('.tv-isc-giro');
  if(giro){
    var tappe=giro.querySelectorAll('li:not(.tv-isc-giunto)'),giunti=giro.querySelectorAll('.tv-isc-giunto'),bat=0,t=null;
    var poco=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    function battuta(n){bat=(n+3)%3;
      for(var i=0;i<tappe.length;i++){tappe[i].classList.toggle('qui',i===bat);var b=tappe[i].querySelector('button');if(i===bat)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');}
      for(var g=0;g<giunti.length;g++)giunti[g].classList.toggle('passa',bat>g);}
    function avvia(){clearInterval(t);if(poco||document.hidden)return;t=setInterval(function(){battuta(bat+1);},1900);}
    function ferma(){clearInterval(t);}
    for(var i=0;i<tappe.length;i++)(function(i){var b=tappe[i].querySelector('button');
      b.addEventListener('click',function(){battuta(i);avvia();});b.addEventListener('focus',function(){battuta(i);});})(i);
    giro.addEventListener('mouseenter',ferma);giro.addEventListener('mouseleave',avvia);
    giro.addEventListener('focusin',ferma);giro.addEventListener('focusout',function(e){if(!giro.contains(e.relatedTarget))avvia();});
    document.addEventListener('visibilitychange',function(){document.hidden?ferma():avvia();});
    battuta(0);avvia();
  }
})();
