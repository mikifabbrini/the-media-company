
(function(){
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.tv-avatar');
    document.querySelectorAll('.tv-utente').forEach(function(u){
      var m=u.querySelector('.tv-utente-menu'),a=u.querySelector('.tv-avatar');
      var apri=b&&u.contains(b)?m.hidden:false;
      if(b&&u.contains(b)||!u.contains(e.target)){m.hidden=!apri;a.setAttribute('aria-expanded',apri?'true':'false');}
      if(e.target.closest&&e.target.closest('.tv-utente-esci')){m.hidden=true;a.setAttribute('aria-expanded','false');}
    });
  },true);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')document.querySelectorAll('.tv-utente-menu').forEach(function(m){m.hidden=true;});});
})();
