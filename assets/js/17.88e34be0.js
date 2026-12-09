/* 4/12: la nostra storia in Chi siamo: anno pieno di video, passaggio 2001 → 2014 → Tu, tappe cliccabili */
(function(){
  var el=document.getElementById('tv-storia');if(!el)return;
  function maschera(a){var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 190" preserveAspectRatio="none"><text x="230" y="160" text-anchor="middle" font-family="Iowan Old Style, Charter, Georgia, serif" font-weight="700" font-size="196" letter-spacing="-6" fill="#000">'+a+'</text></svg>';return 'url("data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)+'")'}
  el.querySelectorAll('.tv-storia-cifra').forEach(function(c){var m=maschera(c.getAttribute('data-anno'));c.style.webkitMaskImage=m;c.style.maskImage=m});
  var video=el.querySelector('video'),tappe=el.querySelectorAll('.tv-storia-tappa'),blocchi=el.querySelectorAll('.tv-storia-blocco'),timer=[],fermo=matchMedia('(prefers-reduced-motion:reduce)').matches,partita=false;
  function fase(n){
    el.setAttribute('data-fase',n);el.classList.toggle('dopo',n>0);
    tappe.forEach(function(t){t.setAttribute('aria-pressed',String(+t.getAttribute('data-fase')===n))});
    blocchi.forEach(function(b){b.classList.toggle('on',+b.getAttribute('data-fase')===n)});
  }
  function ferma(){timer.forEach(clearTimeout);timer=[]}
  tappe.forEach(function(t){t.addEventListener('click',function(){ferma();partita=true;fase(+t.getAttribute('data-fase'))})});
  fase(0);
  if(!('IntersectionObserver' in window)){fase(2);return}
  new IntersectionObserver(function(v){v.forEach(function(x){
    if(x.isIntersecting){if(video&&!fermo){el.querySelectorAll('video').forEach(function(vd){var p=vd.play();if(p&&p.catch)p.catch(function(){})})}
      if(!partita){partita=true;if(fermo){fase(2);return}timer.push(setTimeout(function(){fase(1)},4200));timer.push(setTimeout(function(){fase(2)},8600))}}
    else if(video){el.querySelectorAll('video').forEach(function(vd){vd.pause()})}
  })},{threshold:.35}).observe(el);
})();