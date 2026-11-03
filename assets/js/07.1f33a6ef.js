
/* 3/11/2026: le foto messe dentro una variabile CSS (--img, --sfondo) vanno rese assolute.
   Nel sito pubblicato lo stile sta in assets/css/ e il browser cercherebbe le foto da li'. */
(function(){var b=document.baseURI;
document.querySelectorAll('[style*="url("]').forEach(function(el){var st=el.getAttribute('style');
var n=st.replace(/(--[\w-]+\s*:\s*url\()\s*(['"]?)([^'")]+)\2\s*\)/g,function(m,p,q,u){
if(/^(data:|https?:|\/)/.test(u))return m;return p+'"'+new URL(u,b).href+'")';});
if(n!==st)el.setAttribute('style',n);});})();
