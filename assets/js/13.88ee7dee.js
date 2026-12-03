
/* 3/12: nelle pagine di TMC Travel il logo in alto (The Media Company | TMC Travel) porta alla home di TMC Travel;
   nel resto del sito continua a portare alla home di The Media Company. "Vai a The Media Company" resta per tornare al sito principale. */
(function(){
  var m=document.querySelector('.hdr .mark');if(!m)return;
  function agg(){
    var tv=document.documentElement.classList.contains('in-travel');
    m.setAttribute('href',tv?'#travel':'#home');
    m.setAttribute('data-go',tv?'travel':'home');
    m.setAttribute('aria-label',tv?'TMC Travel, vai alla home di TMC Travel':'The Media Company, vai alla home');
  }
  agg();
  new MutationObserver(agg).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
})();
