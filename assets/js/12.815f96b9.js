
/* 2/12: appuntamento in sede. Calendario dei giorni feriali da domani a tre mesi; la richiesta
   va al back-end (api/richiesta.php, riferimento "appuntamento") e arriva per email all'agenzia. */
(function(){
  var d=document.getElementById('tv-app'); if(!d) return;
  var f=d.querySelector('form'), box=d.querySelector('.tv-cal-giorni'), meseEl=d.querySelector('.tv-cal-mese'), esito=d.querySelector('.tv-app-esito');
  var MESI=['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
  var GIORNI=['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  var oggi=new Date(); oggi.setHours(0,0,0,0);
  var min=new Date(oggi); min.setDate(min.getDate()+1);
  var max=new Date(oggi); max.setMonth(max.getMonth()+3);
  var vista=new Date(min.getFullYear(),min.getMonth(),1), scelto=null;
  /* festivi: si chiude anche il 29 giugno (santi patroni di Roma) e il lunedì dopo Pasqua */
  var FESTE=['01-01','01-06','04-25','05-01','06-02','06-29','08-15','11-01','12-08','12-25','12-26'];
  function pasquetta(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mm=Math.floor((h+l-7*m+114)/31),dd=((h+l-7*m+114)%31)+1;return new Date(y,mm-1,dd+1);}
  function festivo(x){var md=String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');return FESTE.indexOf(md)>=0||iso(pasquetta(x.getFullYear()))===iso(x);}
  function iso(x){return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');}
  function bello(x){return GIORNI[x.getDay()]+' '+x.getDate()+' '+MESI[x.getMonth()]+' '+x.getFullYear();}
  function disegna(){
    meseEl.textContent=MESI[vista.getMonth()].replace(/^./,function(c){return c.toUpperCase();})+' '+vista.getFullYear();
    var h='',primo=(new Date(vista.getFullYear(),vista.getMonth(),1).getDay()+6)%7,n=new Date(vista.getFullYear(),vista.getMonth()+1,0).getDate();
    for(var k=0;k<primo;k++)h+='<span></span>';
    for(var g=1;g<=n;g++){
      var x=new Date(vista.getFullYear(),vista.getMonth(),g),wd=x.getDay(),no=x<min||x>max||wd===0||wd===6||festivo(x);
      h+='<button type="button" data-g="'+iso(x)+'"'+(no?' disabled':'')+(scelto&&iso(scelto)===iso(x)?' class="is-on" aria-pressed="true"':'')+'>'+g+'</button>';
    }
    box.innerHTML=h;
    d.querySelector('[data-cal="-1"]').disabled=vista<=new Date(min.getFullYear(),min.getMonth(),1);
    d.querySelector('[data-cal="1"]').disabled=vista>=new Date(max.getFullYear(),max.getMonth(),1);
  }
  function chi(){
    var st=window.tvStato?window.tvStato():null,u=st&&st.attivo&&st.iscritto&&st.profilo&&st.profilo.email?st.profilo:null;
    d.querySelector('.tv-app-recapiti').hidden=!!u;
    var c=d.querySelector('.tv-app-chi');c.hidden=!u;
    if(u){c.textContent='';c.append('Richiesta a nome di ');var b=document.createElement('strong');b.textContent=(u.nome||'')+' '+(u.cognome||'');c.append(b,'. Ti rispondiamo a ');var e=document.createElement('strong');e.textContent=u.email;c.append(e,'.');}
    return u;
  }
  function apri(){esito.hidden=true;chi();disegna();if(!d.open)d.showModal();}
  document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('[data-tv-appuntamento]');if(t){e.preventDefault();apri();}});
  d.addEventListener('click',function(e){
    if(e.target===d||e.target.closest('[data-app-chiudi]')){d.close();return;}
    if(e.target.closest('[data-go="privacy"]')){d.close();return;}
    var m=e.target.closest('[data-cal]');if(m&&!m.disabled){vista.setMonth(vista.getMonth()+Number(m.getAttribute('data-cal')));disegna();return;}
    var g=e.target.closest('[data-g]');if(g&&!g.disabled){var p=g.getAttribute('data-g').split('-');scelto=new Date(+p[0],+p[1]-1,+p[2]);disegna();
      d.querySelector('.tv-app-scelta').innerHTML='Giorno scelto: <strong></strong>';d.querySelector('.tv-app-scelta strong').textContent=bello(scelto);}
  });
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var u=chi(),manca=[];
    if(!scelto)manca.push('il giorno');
    if(!u){
      if(!f.nome.value.trim())manca.push('il nome');
      if(!f.cognome.value.trim())manca.push('il cognome');
      if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email.value.trim()))manca.push('un’email valida');
      if(!f.privacy.checked)manca.push('la conferma dell’informativa privacy');
    }
    esito.hidden=false;
    if(manca.length){esito.textContent='Manca '+manca.join(', ')+'.';return;}
    var st=window.tvStato?window.tvStato():null;
    if(!st||!st.attivo){esito.textContent='Richiesta pronta. In questa prova non parte nessuna mail: nel sito vero arriva all’agenzia.';return;}
    var bt=f.querySelector('.tv-app-invia');bt.disabled=true;esito.textContent='Invio in corso…';
    window.tvRichiesta({riferimento:'appuntamento',offerta:'Appuntamento in sede',provenienza:'Come raggiungerci',
      giorno:iso(scelto),fascia:f.querySelector('input[name=fascia]:checked').value,messaggio:f.messaggio.value,
      nome:f.nome.value,cognome:f.cognome.value,email:f.email.value,telefono:f.telefono.value,privacy:f.privacy.checked,website:f.website.value})
    .then(function(r){
      if(!r.ok){esito.textContent=(r.dati&&r.dati.messaggio)||'Non è stato possibile inviare la richiesta. Riprova tra poco.';return;}
      esito.textContent='Richiesta inviata per '+bello(scelto)+', '+f.querySelector('input[name=fascia]:checked').value.toLowerCase()+'. Ti confermiamo l’appuntamento a '+(r.dati.email||'la tua email')+'.';
      f.messaggio.value='';
    })
    .catch(function(){esito.textContent='Non è stato possibile inviare la richiesta. Riprova tra poco.';})
    .then(function(){bt.disabled=false;});
  });
})();
