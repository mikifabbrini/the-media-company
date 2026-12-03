
/* 1/12: porta a una sezione, a un tema o a un'offerta di TMC Travel */
function tvVai(v){
  /* 3/12: sul sito a pagine (GitHub) la pagina Chi siamo non contiene le sezioni di TMC Travel:
     si va alla pagina TMC Travel con l'ancora della sezione */
  if(!document.getElementById('pg-travel')&&window.TMC_PAGINE&&TMC_PAGINE.url&&TMC_PAGINE.url.travel!==undefined){
    try{sessionStorage.setItem('tv-vai',v.sez||'');}catch(_){}
    location.href=new URL(TMC_PAGINE.url.travel,document.baseURI).href;return;
  }
  var go=function(){
    var el=null;
    if(v.tema!==undefined){ var b=document.querySelector('#tmc-travel-catalogo [data-tema-btn="'+v.tema+'"]'); if(b) b.click(); el=document.getElementById('tmc-travel-catalogo'); }
    else if(v.prodotto){ var bt=document.querySelector('#tmc-travel-catalogo [data-tmc-product="'+v.prodotto+'"]'); el=bt&&bt.closest('.tmc-product'); if(bt) setTimeout(function(){bt.click();},500); }
    else el=document.getElementById(v.sez);
    if(el){ var y=el.getBoundingClientRect().top+scrollY-110; window.scrollTo(0,y); }
  };
  var pg=document.getElementById('pg-travel');
  if(pg&&!pg.classList.contains('on')){ var l=document.querySelector('[data-go="travel"]'); if(l) l.click(); setTimeout(go,700); } else go();
}
if(window.TMC_PAGINE&&TMC_PAGINE.corrente==='travel'){
  var tvAncora='';try{tvAncora=sessionStorage.getItem('tv-vai')||'';sessionStorage.removeItem('tv-vai');}catch(_){}
  if(tvAncora&&tvAncora!=='travel'&&/^[a-z0-9-]+$/.test(tvAncora)&&document.getElementById(tvAncora)){
    window.addEventListener('load',function(){setTimeout(function(){tvVai({sez:tvAncora});},400);});
  }
}
window.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('[data-tv-vai]'); if(!a) return;
  e.preventDefault(); e.stopImmediatePropagation(); tvVai({sez:a.getAttribute('data-tv-vai')});
},true);
