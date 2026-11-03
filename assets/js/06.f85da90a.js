
/* TMC Travel, lavori in corso: la frase compare una parola alla volta */
document.querySelectorAll('[data-parole]').forEach(function(p){
  var parole=p.textContent.trim().split(/\s+/);
  p.textContent='';
  parole.forEach(function(w,i){var s=document.createElement('span');s.textContent=w;s.style.animationDelay=(0.3+i*0.12)+'s';p.appendChild(s);p.appendChild(document.createTextNode(' '));});
});

/* Pagine OOH e Maxi affissioni, DOOH e Maxi LED: scelta del formato */
document.querySelectorAll('.mx-sel').forEach(function(r){
r.addEventListener('click',function(e){var b=e.target.closest('button[data-k]');if(!b)return;
r.querySelectorAll('button[data-k]').forEach(function(x){x.setAttribute('aria-selected',x===b?'true':'false')});
r.querySelectorAll('.mx-pan').forEach(function(p){p.hidden=p.dataset.k!==b.dataset.k;p.querySelectorAll('video').forEach(function(v){if(p.hidden)v.pause();else if(!matchMedia('(prefers-reduced-motion: reduce)').matches)v.play().catch(function(){})})})})});
