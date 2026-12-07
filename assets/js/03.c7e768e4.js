
(function(){
  'use strict';
  /* Con le pagine separate questo blocco serve solo dove ci sono le sue
     sezioni: altrove non c'e' niente da far funzionare e uscire subito
     evita errori. Come pagina unica le sezioni ci sono sempre. */
  if(!document.getElementById('pg-travel') && !document.getElementById('pg-richiesta')){ return; }
  var data=JSON.parse(document.getElementById('tmc-data').textContent);
  var categories=data.categories, products=data.products, files=data.files;
  var byId=Object.create(null);products.forEach(function(p){byId[p.id]=p;});
  var dialog=document.getElementById('tmc-detail'),dialogBody=document.getElementById('tmc-detail-body');
  var lastFocus=null, reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function file(n){return typeof n==='number'?files[n]:(n||'');}
  function category(id){return categories.find(function(c){return c.id===id;});}
  function normalize(s){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
  function arrow(){return '<span class="tmc-arrow" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 17 17 7M9 7h8v8"/></svg></span>';}
  function price(p){var n=p.price;return '<div class="tmc-price">'+(n?'<small>Prezzo riservato</small>'+(p.regularPrice?'<del aria-label="Prezzo di listino '+esc(p.regularPrice)+'">'+esc(p.regularPrice)+'</del>':'')+'<strong>'+esc(n)+'</strong>':'<span class="tmc-no-price">'+(p.categories.indexOf('travel')!==-1?'Scopri il soggiorno':'Scopri l’offerta')+'</span>')+'</div>';}
  function amount(p){var m=p.price.match(/\d[\d.]*,\d{2}/);return m?Number(m[0].replace(/\./g,'').replace(',','.')):null;}
  function hydrate(root){root.querySelectorAll('[data-tmc-asset]').forEach(function(img){img.src=file(Number(img.getAttribute('data-tmc-asset')));});}
  function categoryLabel(p){return p.categories.map(function(id){return category(id)?.name||(id==='prenota'?'In prenotazione':id);}).join(' · ');}
  function requestLink(id,classes){return '<a class="'+classes+'" href="#richiesta/'+esc(id)+'" data-tmc-request="'+esc(id)+'">Richiedi informazioni <span aria-hidden="true">→</span></a>';}
  // Temporary, device-local preview access explicitly requested by the owner.
  // This is not server-side membership protection. Replace before real subscriber accounts.
  var member=false,currentProduct=null;
  try{member=sessionStorage.getItem('tmc-travel-demo-access')==='yes';}catch(e){}
  /* 2/12: back-end degli iscritti. Se il server risponde si usa quello (iscrizione, conferma,
     accesso, password nuova); se non risponde (anteprima su GitHub, file aperto dal Mac)
     resta la prova con le credenziali dimostrative. Nome e cognome restano in memoria,
     non vengono salvati nel browser. */
  var tvApi={attivo:false,csrf:'',profilo:null};
  /* 2/12: finche' il server non ha detto se si e' entrati, la pagina di richiesta aspetta
     invece di rimandare alla scheda col lucchetto (succedeva ricaricando da iscritti) */
  var accessoPronto=false,richiestaInAttesa=null;
  window.tvStato=function(){return {attivo:tvApi.attivo,iscritto:member,profilo:tvApi.profilo};};
  window.tvRichiesta=function(dati){return tvChiama('richiesta',dati);};
  async function tvChiama(nome,dati){
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},20000);
    try{
      var r=await fetch('/api/'+nome+'.php',{method:'POST',credentials:'same-origin',signal:controller.signal,
        headers:{'Content-Type':'application/json','Accept':'application/json','X-CSRF-Token':tvApi.csrf},body:JSON.stringify(dati||{})});
      var j={};try{j=await r.json();}catch(e){}
      if(j&&j.csrf)tvApi.csrf=j.csrf;
      return {ok:r.ok&&j.success===true,dati:j||{},stato:r.status};
    }finally{clearTimeout(timer);}
  }
  function lock(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>';}
  // Tutta la pagina TMC Travel e' riservata: prima lo era solo la selezione
  // Alpitour, ora il lucchetto vale anche sulle cinque strutture curate.
  // Vale pero' solo per le schede del catalogo: le voci di richiesta
  // ("Viaggio su misura", il volo) restano aperte, altrimenti per iscriversi
  // bisognerebbe essere gia' iscritti.
  function isLocked(p){return !!(p&&byId[p.id])&&!member;}
  function discountLabel(){return 'SCONTO TMC TRAVEL';}
  /* Finche' non si entra lo sconto non si accenna nemmeno: niente
     percentuale mascherata, niente etichetta. Compare solo da iscritti. */
  function discount(p){if(isLocked(p))return '';
    return '<div class="tmc-discount"><span>'+discountLabel(p)+'</span><strong>−'+esc(p.discount)+'%</strong></div>';}
  function operator(p){return '<div class="tmc-operator"><a href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer" aria-label="Vedi '+esc(p.name)+' sul sito '+esc(p.operator)+' (nuova scheda)"><img src="'+esc(p.operatorLogo)+'" alt="'+esc(p.operator)+'" width="194" height="40" loading="lazy" decoding="async"><span aria-hidden="true">↗</span></a><p>Offerta '+esc(p.operator)+'.<br>TMC Travel opera come agenzia di viaggi.</p></div>';}
  /* 2/12: lo sconto sulle card sta in un riquadro in vetro. Sulle offerte degli
     operatori la percentuale non si puo' scrivere: "Su richiesta", e il marchio
     va sotto il riquadro insieme alla nota sull'agenzia. */
  function cardSconto(p){
    var box='<div class="tmc-sconto-vetro"><span>'+discountLabel(p)+'</span><strong>'+(p.member?'Su richiesta':'−'+esc(p.discount)+'%')+'</strong></div>';
    if(!p.member)return box;
    return box+'<div class="tmc-sconto-op"><a href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer" aria-label="Vedi '+esc(p.name)+' sul sito '+esc(p.operator)+' (nuova scheda)"><img src="'+esc(p.operatorLogo)+'" alt="'+esc(p.operator)+'" width="194" height="40" loading="lazy" decoding="async"></a><p>Offerta '+esc(p.operator)+'. TMC Travel opera come agenzia di viaggi.</p></div>';}
  function card(p){var locked=isLocked(p);
    return '<article class="tmc-product tmc-product--travel'+(locked?' is-locked':'')+'"><div class="tmc-product-image"><img src="'+esc(file(p.image))+'" alt="'+esc(p.name)+'" loading="lazy" decoding="async">'+(locked?'<span class="tmc-card-lock" role="button" tabindex="0" aria-label="Riservato agli iscritti: vai all’iscrizione">'+lock()+'<span>Riservato agli iscritti</span></span>':'')+'<span class="tmc-product-tag">'+esc(p.member&&!locked?'Selezione '+p.operator:p.place.split(' · ').slice(-1)[0])+'</span></div><div class="tmc-product-content"><div class="tmc-product-k">'+esc(p.place)+'</div><h3><button type="button" data-tmc-product="'+esc(p.id)+'" aria-haspopup="dialog" aria-controls="tmc-detail">'+esc(p.name)+'</button></h3><p class="tmc-product-summary">'+esc(p.teaser)+'</p>'+'<div class="tmc-product-mid">'+(locked?'':cardSconto(p))+'</div>'+(locked?'<button class="tmc-product-request" type="button" data-tmc-product="'+esc(p.id)+'" aria-haspopup="dialog">Scopri l’offerta <span aria-hidden="true">→</span></button>':requestLink(p.id,'tmc-product-request'))+'</div></article>';
  }
  var collection=document.getElementById('tmc-travel-catalogo');
  var travelQuery=collection&&collection.querySelector('[data-tmc-query]'),travelSort=collection&&collection.querySelector('[data-tmc-sort]');
  /* Una griglia sola: le strutture curate e le proposte Alpitour stanno
     insieme, tanto si distinguono gia' da sole - le seconde portano il
     marchio dell'operatore. Due titoli per lo stesso pubblico erano solo
     pagina in piu' da scorrere. */
  /* Prova 30/11/2026: "Cosa cerchi?" filtra davvero. Un'offerta puo' stare sotto piu' temi. */
  var TEMI_TRAVEL={
    luna:['alpitour-1','be-vedetta','torre-coccaro'],
    famiglia:['salinello','alpitour-3','alpitour-5','tamra-beach','alpitour-4','alpitour-2','aqua-montis','2947'],
    avventura:['magic-giada'],
    mare:['alpitour-1','alpitour-2','alpitour-3','alpitour-4','alpitour-5','tamra-beach','salinello','torre-coccaro'],
    benessere:['aqua-montis','torre-coccaro']
  }, temaTravel='';
  var TEMA_INFO={
    luna:{nome:'Luna di miele',foto:'img/travel/alpitour-1.webp'},
    famiglia:{nome:'Viaggi in famiglia',foto:'img/travel/alpitour-5.webp'},
    avventura:{nome:'Avventura',foto:'img/travel/magic-giada.webp'},
    mare:{nome:'Mare',foto:'img/travel/alpitour-2.webp'},
    benessere:{nome:'Benessere',foto:'img/travel/aqua-montis.jpg'}
  }, temaAperto='';
  /* Prova 30/11/2026: ogni tema di "Cosa cerchi?" apre una pagina sua */
  function renderTema(){
    var box=document.getElementById('tv-tema'), info=TEMA_INFO[temaAperto]; if(!box||!info)return;
    var ids=TEMI_TRAVEL[temaAperto]||[], list=products.filter(function(p){return ids.indexOf(String(p.id))!==-1;});
    var altri=Object.keys(TEMA_INFO).filter(function(k){return k!==temaAperto;});
    box.innerHTML='<div class="wrap"><button type="button" class="tv-tema-indietro" data-tema-chiudi>← Tutte le offerte di TMC Travel</button></div>'+
      '<div class="tv-tema-hero"><img src="'+esc(file(info.foto))+'" alt="" loading="lazy" decoding="async"><div class="wrap"><p class="tv-tema-occhiello">Cosa cerchi</p><h1 class="tv-tema-tit">'+esc(info.nome)+'</h1><p class="tv-tema-conta">'+list.length+' '+(list.length===1?'offerta':'offerte')+' per gli iscritti</p></div></div>'+
      '<section class="sec tmc-collection"><div class="wrap"><div class="tmc-products">'+list.map(card).join('')+'</div></div></section>'+
      '<section class="sec tv-tema-altri"><div class="wrap"><h2 class="tv-cosa-tit">Altri modi di viaggiare</h2><div class="tv-tema-altri-g">'+
      altri.map(function(k){return '<a role="link" tabindex="0" data-tema="'+k+'"><img src="'+esc(file(TEMA_INFO[k].foto))+'" alt="" loading="lazy"><span>'+esc(TEMA_INFO[k].nome)+'</span></a>';}).join('')+'</div></div></section>';
  }
  function apriTema(t){
    if(!TEMA_INFO[t])return; temaAperto=t; renderTema();
    var pg=document.getElementById('pg-travel'); pg.classList.add('tema-aperto'); document.getElementById('tv-tema').hidden=false;
    window.scrollTo(0,0); if(window.lenis&&window.lenis.scrollTo)window.lenis.scrollTo(0,{immediate:true});
    window.dispatchEvent(new Event('scroll'));
  }
  function chiudiTema(){
    temaAperto=''; var pg=document.getElementById('pg-travel'); pg.classList.remove('tema-aperto'); document.getElementById('tv-tema').hidden=true;
    var cosa=document.querySelector('#pg-travel .tv-cosa'); if(cosa){var y=cosa.getBoundingClientRect().top+scrollY-90; window.scrollTo(0,y); if(window.lenis&&window.lenis.scrollTo)window.lenis.scrollTo(y,{immediate:true});}
    window.dispatchEvent(new Event('scroll'));
  }
  function scegliTema(t){temaTravel=t||'';renderTravel();}
  function renderTravel(){
    var q=normalize(travelQuery.value.trim());
    var list=products.filter(function(p){return (!q||normalize(p.name+' '+p.place+' '+p.teaser+' '+(p.operator||'')).indexOf(q)!==-1)&&(!temaTravel||(TEMI_TRAVEL[temaTravel]||[]).indexOf(String(p.id))!==-1);});
    collection.querySelectorAll('[data-tema-btn]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-tema-btn')===temaTravel?'true':'false');});
    /* 1/12: Italia = offerte in Italia, Mondo = tutte le altre */
    function inItalia(p){return /Puglia|Toscana|Abruzzo|Italia|Sicilia|Sardegna|Campania|Lazio|Veneto|Trentino|Liguria|Calabria|Marche|Umbria|Piemonte|Lombardia|Emilia|Friuli|Basilicata|Molise|Valle d/i.test(p.place||'');}
    if(travelSort.value==='italia')list=list.filter(inItalia);
    if(travelSort.value==='mondo')list=list.filter(function(p){return !inItalia(p);});
    if(travelSort.value==='name')list.sort(function(a,b){return a.name.localeCompare(b.name,'it');});
    collection.querySelector('.tmc-products').innerHTML=list.map(card).join('');
    collection.querySelector('[data-tmc-count]').textContent=list.length+' '+(list.length===1?'proposta':'proposte');
    if(window.tvMaschera) collection.querySelectorAll('.tmc-product.is-locked').forEach(window.tvMaschera);
    collection.querySelector('.tmc-empty').hidden=!!list.length;
    /* 1/12: la frase su Alpitour e Turisanda solo se tra le offerte mostrate ce n'e' almeno una loro */
    var nota=collection.querySelector('.tmc-original-note'); if(nota) nota.hidden=!list.some(function(p){return !!p.operator&&!isLocked(p);});
    if(temaAperto)renderTema();
  }
  function renderMembers(){
    /* i comandi di accesso sono ripetuti in ogni sezione: chi arriva a meta'
       pagina deve poter entrare senza risalire in cima */
    document.querySelectorAll('[data-member-access]').forEach(function(b){b.hidden=member;});
    document.querySelectorAll('[data-member-status]').forEach(function(b){b.hidden=!member;});
    document.querySelectorAll('[data-member-logout]').forEach(function(b){b.hidden=!member;});
    /* 2/12: cerchio con le iniziali di nome e cognome in alto a destra */
    var ut=null;if(tvApi.attivo){ut=member?tvApi.profilo:null;}else{try{ut=JSON.parse(sessionStorage.getItem('tmc-travel-utente')||'null');}catch(e){}}
    var nomeIntero=ut?((ut.nome||'')+' '+(ut.cognome||'')).trim():'';
    var iniz=ut?(((ut.nome||'').charAt(0))+((ut.cognome||'').charAt(0))).toUpperCase():'';
    document.querySelectorAll('.tv-iniziali').forEach(function(x){x.textContent=iniz||'•';});
    document.querySelectorAll('.tv-utente-nome').forEach(function(x){x.textContent=nomeIntero||'Area iscritti';});
    document.querySelectorAll('.tv-avatar').forEach(function(x){x.setAttribute('aria-label','Il tuo profilo'+(nomeIntero?': '+nomeIntero:''));});
    if(!member)document.querySelectorAll('.tv-utente-menu').forEach(function(m){m.hidden=true;});
    /* 3/12 (decisione di Michele): la mappa "TMC Travel ti porta ovunque" manda richieste che solo gli iscritti possono inviare,
       quindi prima dell'accesso la sezione non c'e' (e nemmeno il suo link nel pie' di pagina); compare dopo l'accesso */
    var ovq=document.getElementById('tv-ovunque');if(ovq)ovq.hidden=!member;
    document.querySelectorAll('[data-tv-vai="tv-ovunque"]').forEach(function(a){a.hidden=!member;});
    /* 3/12 (Michele): dopo l'accesso il blocco "Il tuo prossimo viaggio parte da qui" e "Come ci si iscrive" non c'e';
       la pagina parte da "La nostra selezione". Sparisce anche il link "Come funziona" nel pie' di pagina */
    var club=document.getElementById('tv-club');if(club)club.hidden=member;
    document.querySelectorAll('[data-tv-vai="tv-club"]').forEach(function(a){a.hidden=member;});
    renderVoli();renderSuMisura();
  }

  /* Il volo e' una scheda come le altre: sta in byId ma non fra i products,
     cosi' non finisce nelle griglie e passa comunque dal dialogo, dal
     lucchetto e dal modulo di richiesta. Sul banner la percentuale non
     compare: si legge dentro, dopo l'accesso. */
  /* I due voli sono schede come le altre: stanno in byId ma non fra i
     products, cosi' non finiscono nelle griglie e passano comunque dal
     dialogo, dal lucchetto e dal modulo di richiesta. Sul banner la
     percentuale non compare: si legge dentro, dopo l'accesso. */
  var VOLI=[
    {id:'voli-turkish',nome:'Turkish Airlines',
     titolo:'Vola con Turkish Airlines.',occhiello:'',
     foto:'img/travel/turkish-aereo.jpg',fotoAlt:'Code di aeromobili Turkish Airlines in aeroporto al tramonto',
     logo:'img/travel/turkish-logo.png',logoW:324,logoH:94,sito:'https://www.turkishairlines.com/it-it/',
     apertura:'La compagnia che tocca più Paesi di qualunque altra: 287 destinazioni, da Istanbul verso Europa, Asia, Africa e Americhe.',
     resto:'Cabine doppie e triple, con la Premium Economy in mezzo.',
     scheda:'<p>Turkish Airlines collega 287 destinazioni nel mondo, 51 delle quali in Turchia, con voli in 113 Paesi fra Europa, Asia, Africa e Americhe. A bordo, cabine doppie (Business ed Economy) e triple, con la Premium Economy in mezzo.</p>'},
    {id:'voli-aeroitalia',nome:'Aeroitalia',
     titolo:'Vola con Aeroitalia.',occhiello:'',
     foto:'img/travel/aeroitalia-aereo.jpg',fotoAlt:'Un Boeing 737 Aeroitalia in decollo al tramonto',
     logo:'img/travel/aeroitalia-logo.png',logoW:312,logoH:78,sito:'https://www.aeroitalia.com/',
     apertura:'La compagnia italiana: collegamenti fra le città del Paese e le isole, con una flotta di Boeing 737.',
     resto:'Dalle rotte nazionali ai voli internazionali, si parte dai principali aeroporti italiani. Il volo si prenota tramite TMC Travel, che segue il preventivo e la prenotazione.',
     scheda:'<p>Aeroitalia è una compagnia italiana con flotta Boeing 737. Collega le città del Paese e le isole, e affianca alle rotte nazionali una serie di collegamenti internazionali.</p>'}
  ];
  VOLI.forEach(function(v){
    byId[v.id]={id:v.id,name:v.titolo.replace(/\.$/,''),place:v.occhiello,
      teaser:v.apertura,image:v.foto,gallery:[v.foto],
      categories:['travel'],subcategories:[],member:false,discount:10,
      summary:v.scheda,
      panels:[{id:'offerta',html:'<h3>La convenzione TMC</h3><p>Sconto TMC Travel del <strong>10%</strong> su tutti i voli {C} la cui <strong>partenza iniziale avviene da un aeroporto italiano</strong>, qualunque sia la destinazione finale.</p><h3>Come si prenota</h3><p>Il volo si prenota tramite TMC Travel. Indica date, aeroporto di partenza, destinazione e numero di passeggeri: il consulente verifica classi disponibili e prepara il preventivo.</p><p>Tariffe, disponibilità e condizioni della compagnia vengono riconfermate nel preventivo.</p>'.replace('{C}',v.nome==='Turkish Airlines'?'Turkish Airlines':'Aeroitalia')}],
      price:'',regularPrice:'',priceText:'',available:true,preorder:false,url:'#richiesta/'+v.id};
  });

  /* Le destinazioni del menu a tendina, con la bandierina davanti. Una sola
     lista, riempie tutte le tendine marcate data-tmc-destinazioni. */
  var DESTINAZIONI=[['🇮🇹','Italia'],['🇬🇷','Grecia'],['🇪🇸','Spagna'],['🇵🇹','Portogallo'],
    ['🇫🇷','Francia'],['🇹🇷','Turchia'],['🇪🇬','Egitto'],['🇲🇦','Marocco'],['🇹🇿','Zanzibar'],
    ['🇨🇻','Capo Verde'],['🇲🇻','Maldive'],['🇦🇪','Emirati Arabi'],['🇹🇭','Thailandia'],
    ['🇮🇩','Indonesia'],['🇯🇵','Giappone'],['🇺🇸','Stati Uniti'],['🇲🇽','Messico'],
    ['🇧🇷','Brasile'],['🇨🇺','Cuba'],['🇩🇴','Repubblica Dominicana']];
  function opzioniDestinazioni(){
    return '<option value="">Scegli una destinazione…</option>'+
      DESTINAZIONI.map(function(d){return '<option value="'+esc(d[1])+'">'+d[0]+'  '+esc(d[1])+'</option>';}).join('')+
      '<option value="Altro">🌍  Altro</option>'+
      '<option value="Non ho ancora deciso">🧭  Non ho ancora deciso</option>';
  }

  /* Riquadro "su misura": chiuso invita a iscriversi, aperto manda al modulo
     di richiesta - quello grande ha gia' destinazione, date, viaggiatori e
     messaggio, quindi un secondo modulo qui sarebbe stato un doppione. */
  function vaiAllaRichiesta(){requestSelected=null;location.hash='#richiesta/travel';}
  function renderSuMisura(){
    var box=document.getElementById('tmc-sumisura');if(!box)return;
    if(!member){
      box.innerHTML='<div class="tmc-sumisura-chiuso"><span class="tmc-gate-icon">'+lock()+'</span>'+
        '<div><strong>Il modulo su misura è per gli iscritti.</strong>'+
        '<p>Iscriviti e raccontaci il viaggio che hai in mente: ti rispondiamo con una proposta.</p></div>'+
        '<button type="button" class="b b--pri" data-sumisura-accesso>Iscriviti <span aria-hidden="true">→</span></button></div>';
      box.querySelector('[data-sumisura-accesso]').addEventListener('click',function(){apriAccesso(this,vaiAllaRichiesta);});
      return;
    }
    box.innerHTML='<a class="b b--pri" href="#richiesta/travel" data-tmc-request="travel">Scrivici dove vuoi andare <span aria-hidden="true">→</span></a>';
  }

  var AEREO_VOLI='<span class="tv-aereo" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z"/></svg></span>';
  function renderVoli(){
    var box=document.getElementById('tmc-voli-banner');if(!box)return;
    var chiuso=!member;
    /* 3/12 (proposta 8 in vetro scelta da Michele): prima dell'iscrizione non si vedono le compagnie aeree,
       solo foto e paragrafo; dopo l'iscrizione il blocco resta come prima */
    var testaVoli=document.querySelector('#tmc-travel-voli .tmc-head');if(testaVoli)testaVoli.hidden=true;
    if(!chiuso){
      /* 3/12 (proposta 4 scelta da Michele): dopo l'accesso stesso riquadro con foto, titolo e paragrafo;
         sotto, in una fascia di vetro piu' chiaro, i due voli a carta d'imbarco. "Vedi la scheda" apre la scheda di sempre */
      box.innerHTML='<div class="tmc-voli-intro tmc-voli-iscritti">'+
        '<div class="tmc-voli-intro-foto"><img src="img/travel/voli-aereo-nuvole.webp" alt="Aereo di linea in volo tra le nuvole" loading="lazy" decoding="async" width="2400" height="1600"></div>'+
        '<div class="tmc-voli-intro-testo">'+
          '<h2 id="tmc-voli-intro-tit">Dall’Italia, verso ogni destinazione.</h2>'+
          '<p>Oltre a hotel, resort e pacchetti, TMC Travel organizza spostamenti di ogni tipo: voli, treni e altri mezzi di trasporto. Lavoriamo soprattutto con alcune compagnie aeree, sui voli che partono da un aeroporto italiano verso qualunque parte del mondo.</p>'+
        '</div>'+
        '<div class="tmc-voli-fascia"><p class="tmc-voli-fascia-tit">I voli per gli iscritti</p><div class="tmc-voli-biglietti">'+
        VOLI.map(function(v){
          var logo='<img src="'+esc(v.logo)+'" alt="'+esc(v.nome)+'" width="'+v.logoW+'" height="'+v.logoH+'" loading="lazy" decoding="async">';
          return '<article class="tmc-voli-biglietto"><div class="tmc-voli-biglietto-t">'+
            (v.sito?'<a class="tmc-voli-biglietto-logo" href="'+esc(v.sito)+'" target="_blank" rel="noopener noreferrer" aria-label="Vai al sito di '+esc(v.nome)+' (nuova scheda)">'+logo+'</a>':'<span class="tmc-voli-biglietto-logo">'+logo+'</span>')+
            '<h3>'+esc(v.titolo)+'</h3><p>'+esc(v.apertura)+'</p></div>'+
            '<div class="tmc-voli-biglietto-stub"><span class="tmc-voli-biglietto-sc">'+discountLabel()+'<strong>−10%</strong></span>'+
            '<button type="button" class="tmc-voli-biglietto-btn" data-tmc-product="'+esc(v.id)+'" aria-haspopup="dialog" aria-controls="tmc-detail">Vedi la scheda <span aria-hidden="true">→</span></button></div></article>';
        }).join('')+'</div></div></div>';
      return;
    }
    if(chiuso){
      box.innerHTML='<div class="tmc-voli-intro">'+
        '<div class="tmc-voli-intro-foto"><img src="img/travel/voli-aereo-nuvole.webp" alt="Aereo di linea in volo tra le nuvole" loading="lazy" decoding="async" width="2400" height="1600"></div>'+
        '<div class="tmc-voli-intro-testo">'+
          '<h2 id="tmc-voli-intro-tit">Dall’Italia, verso ogni destinazione.</h2>'+
          '<p>Oltre a hotel, resort e pacchetti, TMC Travel organizza spostamenti di ogni tipo: voli, treni e altri mezzi di trasporto. Lavoriamo soprattutto con alcune compagnie aeree, sui voli che partono da un aeroporto italiano verso qualunque parte del mondo.<span class="tmc-voli-intro-ultima">Con l’iscrizione scopri le offerte che dedichiamo ai nostri clienti.</span></p>'+
          '<button type="button" class="tmc-voli-intro-btn"><span class="tv-fisso">Iscriviti e scopri i voli</span>'+AEREO_VOLI.replace('class="tv-aereo"','class="tv-aereo tv-fisso"')+'<span class="tv-viaggio" aria-hidden="true"><i></i>'+AEREO_VOLI+'</span></button>'+
        '</div></div>';
      var bi=box.querySelector('.tmc-voli-intro-btn');
      /* 3/12 (bottone 3 scelto da Michele): al clic l'aeroplanino attraversa il bottone, poi si apre l'iscrizione */
      if(bi)bi.addEventListener('click',function(){
        var b=this,fermo=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
        if(fermo){apriAccesso(b);showSignup();return;}
        b.classList.remove('vola');void b.offsetWidth;b.classList.add('vola');
        setTimeout(function(){b.classList.remove('vola');apriAccesso(b);showSignup();},1100);
      });
      return;
    }
    box.innerHTML='<div class="tmc-voli-griglia">'+VOLI.map(function(v){
      return '<article class="tmc-voli-banner">'+
        '<div class="tmc-voli-foto'+(chiuso?' is-locked':'')+'">'+
          '<img src="'+esc(v.foto)+'" alt="'+esc(v.fotoAlt)+'" loading="lazy" decoding="async">'+
          (chiuso?'<span class="tmc-card-lock" role="button" tabindex="0" aria-label="Riservato agli iscritti: vai all’iscrizione">'+lock()+'<span>Riservato agli iscritti</span></span>':'')+
        '</div>'+
        '<div class="tmc-voli-testo">'+
          (v.occhiello?'<span class="occhiello">'+esc(v.occhiello)+'</span>':'')+
          '<h3>'+esc(v.titolo)+'</h3>'+
          '<div class="tmc-voli-descrizione"><p>'+esc(v.apertura)+'</p>'+
            (chiuso?'<p class="tmc-voli-velato" aria-hidden="true">'+esc(v.resto)+'</p>'
                   :'<p>'+esc(v.resto)+'</p>')+
          '</div>'+
          (chiuso?'<p class="tmc-voli-chiuso">'+lock()+'Il resto è riservato agli iscritti.</p>'
                 :'<div class="tmc-discount tmc-voli-sconto"><span>'+discountLabel()+'</span><strong>−10%</strong></div>')+
          /* una riga sola in fondo: il bottone a sinistra, il marchio a destra.
             La nota "TMC Travel opera come agenzia di viaggi" sta gia' sotto
             la griglia delle proposte e dentro la scheda, qui era di troppo. */
          '<div class="tmc-voli-azioni">'+
            '<button type="button" class="b b--pri" data-tmc-product="'+esc(v.id)+'" aria-haspopup="dialog" aria-controls="tmc-detail">'+
            (chiuso?'Iscriviti':'Vedi la scheda')+' <span aria-hidden="true">→</span></button>'+
            (v.sito
              ? '<a class="tmc-voli-marchio-targa" href="'+esc(v.sito)+'" target="_blank" rel="noopener noreferrer" aria-label="Vai al sito di '+esc(v.nome)+' (nuova scheda)"><img src="'+esc(v.logo)+'" alt="'+esc(v.nome)+'" width="'+v.logoW+'" height="'+v.logoH+'" loading="lazy" decoding="async"></a>'
              : '<span class="tmc-voli-marchio-targa"><img src="'+esc(v.logo)+'" alt="'+esc(v.nome)+'" width="'+v.logoW+'" height="'+v.logoH+'" loading="lazy" decoding="async"></span>')+'</div>'+
        '</div>'+
      '</article>';
    }).join('')+'</div>';
  }

  /* Un solo punto d'ingresso all'accesso, usato dai bottoni "Accedi" e
     "Iscriviti" sparsi per la pagina. */
  function apriAccesso(btn,dopo){apriIscrizione(btn,dopo);}
  function setup(){
    travelQuery.addEventListener('input',renderTravel);travelSort.addEventListener('change',renderTravel);
    collection.querySelector('[data-tmc-reset]').addEventListener('click',function(){travelQuery.value='';travelSort.value='default';temaTravel='';renderTravel();travelQuery.focus();});
    collection.querySelectorAll('[data-tema-btn]').forEach(function(b){b.addEventListener('click',function(){scegliTema(this.getAttribute('data-tema-btn'));});});
    /* in cattura sulla finestra: lo scorrimento morbido ferma il clic prima che arrivi al link; lo scorrimento al catalogo lo fa gia' lui */
    document.addEventListener('click',function(e){
      var a=e.target.closest&&e.target.closest('a[data-tema]'); if(a){e.preventDefault();apriTema(a.getAttribute('data-tema'));return;}
      if(e.target.closest&&e.target.closest('[data-tema-chiudi]'))chiudiTema();
    });
    document.addEventListener('keydown',function(e){
      if(e.key!=='Enter'&&e.key!==' ')return; var a=e.target.closest&&e.target.closest('a[data-tema]'); if(a){e.preventDefault();apriTema(a.getAttribute('data-tema'));}
    });
    document.addEventListener('tmc:page',function(){ if(temaAperto)chiudiTema(); });
    document.querySelectorAll('[data-tmc-kind="travel"]').forEach(function(b){b.addEventListener('click',function(){collection.scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});document.getElementById('tmc-travel-heading').focus({preventScroll:true});});});
    document.querySelectorAll('[data-member-access]').forEach(function(b){b.addEventListener('click',function(e){
      /* 7/12: dal menu del telefono "Accedi" e "Iscriviti" sono link: non devono ricaricare la pagina, e il menu si chiude prima di aprire la finestra */
      if(this.tagName==='A') e.preventDefault();
      if(this.closest('#menu')&&document.body.classList.contains('menu-open')){ var bg=document.querySelector('.burger'); if(bg) bg.click(); }
      apriAccesso(this);
      /* chi arriva da "Accedi" vede subito il modulo delle credenziali */
      if(this.hasAttribute('data-member-login')){ showLogin(); } else { showSignup(); }
    });});
    document.querySelectorAll('[data-member-logout]').forEach(function(b){b.addEventListener('click',function(){
      var sezione=this.closest('section');
      member=false;try{sessionStorage.removeItem('tmc-travel-demo-access');sessionStorage.removeItem('tmc-travel-utente');}catch(e){}
      if(tvApi.attivo){tvApi.profilo=null;tvChiama('esci').catch(function(){});}
      renderTravel();renderMembers();
      var torna=sezione&&sezione.querySelector('[data-member-access]');
      (torna||document.querySelector('[data-member-access]')).focus();
      if(currentProduct&&dialog.open)openProduct(currentProduct.id,lastFocus);
    });});

    /* Il lucchetto non e' un disegno: cliccandolo si apre la scheda con la
       finestra di iscrizione. Vale su tutte le schede della pagina, sul
       banner dei voli e sulla foto dentro al dialogo. */
    function daLucchetto(el){
      var scheda=el.closest('article,.tmc-voli-banner');
      var b=scheda&&scheda.querySelector('[data-tmc-product]');
      if(b){openProduct(b.getAttribute('data-tmc-product'),b);return;}
      var g=document.getElementById('tmc-members-gate');
      if(g){g.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
        var iscriviti=g.querySelector('[data-member-enroll]');if(iscriviti)iscriviti.focus({preventScroll:true});}
    }
    document.addEventListener('click',function(ev){
      var l=ev.target.closest&&ev.target.closest('.tmc-card-lock');
      if(l)daLucchetto(l);
    });
    document.addEventListener('keydown',function(ev){
      if(ev.key!=='Enter'&&ev.key!==' ')return;
      var l=ev.target.closest&&ev.target.closest('.tmc-card-lock[role="button"]');
      if(l){ev.preventDefault();daLucchetto(l);}
    });

    document.querySelectorAll('[data-tmc-destinazioni]').forEach(function(s){s.innerHTML=opzioniDestinazioni();});
    renderTravel();renderMembers();
    fetch('/api/io.php',{credentials:'same-origin',headers:{'Accept':'application/json'}})
      .then(function(r){return r.ok?r.json():null;})
      .then(function(j){
        if(!j||j.success!==true)return;
        tvApi.attivo=true;tvApi.csrf=j.csrf||'';tvApi.profilo=j.profilo||null;member=!!j.iscritto;
        try{sessionStorage.removeItem('tmc-travel-demo-access');sessionStorage.removeItem('tmc-travel-utente');}catch(e){}
        renderTravel();renderMembers();
      }).catch(function(){})
      .then(function(){accessoPronto=true;if(requestSelected&&requestForm)rqAdatta(requestSelected);if(richiestaInAttesa){var x=richiestaInAttesa;richiestaInAttesa=null;requestRender(x);}})
      .then(avvisoEsito);
  }
  /* 2/12: chi torna dal link di un'email vede una riga che dice com'e' andata */
  function avvisoEsito(){
    var q=new URLSearchParams(location.search),k=q.get('esito');
    var testi={confermata:'Indirizzo confermato. L’agenzia controlla la richiesta e ti scrive quando l’accesso è attivo.',
      scaduta:'Il link non è più valido: forse l’hai già usato o sono passate più di 48 ore. Se serve, ripeti l’iscrizione.',
      password:'Password salvata. Ora puoi accedere con la password nuova.'};
    if(!testi[k])return;
    q.delete('esito');try{history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash);}catch(e){}
    var d=document.createElement('div');d.className='tv-avviso-esito'+(k==='scaduta'?' tv-avviso-esito--ko':'');d.setAttribute('role','status');
    var t=document.createElement('p');t.textContent=testi[k];
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Chiudi');x.textContent='×';
    x.addEventListener('click',function(){d.remove();});
    d.appendChild(t);d.appendChild(x);document.body.appendChild(d);
    setTimeout(function(){if(d.isConnected)d.remove();},12000);
  }
  function gate(solo){return '<div class="tmc-gated-content">'+(solo?'':'<div class="tmc-blurred-preview" aria-hidden="true" inert><h3>La tua prossima vacanza</h3><p>Il piacere di partire, il tempo per rallentare. Un soggiorno da costruire intorno ai tuoi desideri, con spazi da vivere e nuovi luoghi da scoprire.</p><h3>Il soggiorno e i servizi</h3><p>Sistemazioni, esperienze e dettagli del viaggio si incontrano in una proposta pensata per te. Accedi per leggere tutti i particolari del soggiorno.</p></div>')+'<div class="tmc-members-gate" id="tmc-members-gate"><span class="tmc-gate-icon">'+lock()+'</span><span class="occhiello">Il tuo prossimo viaggio ti aspetta</span><h3 class="tmc-gate-iscr">Iscriviti alla nostra agenzia viaggi</h3><h3 class="tmc-gate-login tmc-gate-titolo">Bentornato a bordo.</h3><p class="tmc-gate-sub">Accedi e comincia a viaggiare.</p><p class="tmc-gate-iscr">Accedi alle descrizioni complete delle proposte selezionate.</p><button class="b b--pri" type="button" data-member-signup>Iscriviti <span aria-hidden="true">→</span></button><button class="tmc-login-switch" type="button" data-member-enroll>Sei già iscritto? Accedi</button><div class="tmc-gate-signup"><h3 class="tmc-gate-tit-s">Benvenuto a bordo.</h3><p class="tmc-gate-sub-s">Iscriviti e scopri le offerte che abbiamo scelto per te.</p></div><form class="tmc-member-form tmc-signup-form" id="tmc-signup-form" method="post" novalidate hidden><p>Richiedi l’iscrizione a TMC Travel. L’agenzia ti contatterà per l’attivazione. I campi con * sono obbligatori.</p><div class="tmc-f2"><div><label for="sg-nome">Nome *</label><input id="sg-nome" name="nome" autocomplete="given-name" maxlength="60" required></div><div><label for="sg-cognome">Cognome *</label><input id="sg-cognome" name="cognome" autocomplete="family-name" maxlength="60" required></div></div><div><label for="sg-email">Email *</label><input id="sg-email" name="email" type="email" autocomplete="username email" maxlength="254" required autocapitalize="none" spellcheck="false"></div><div><label for="sg-tel">Telefono</label><input id="sg-tel" name="telefono" type="tel" autocomplete="tel" maxlength="40"></div><div><label for="sg-pw">Password *</label><input id="sg-pw" name="password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required placeholder="Almeno 8 caratteri"></div><div><label for="sg-pw2">Conferma password *</label><input id="sg-pw2" name="password2" type="password" autocomplete="new-password" minlength="8" maxlength="128" required></div><div class="tmc-consensi"><label class="tmc-consenso"><input type="checkbox" id="sg-privacy" name="privacy" required><span>Ho letto l’<a href="#privacy" data-go="privacy" data-chiudi-dialogo>informativa privacy</a> per la gestione della mia richiesta. *</span></label><label class="tmc-consenso"><input type="checkbox" id="sg-marketing" name="marketing"><span>Voglio ricevere per email le offerte e le novità di TMC Travel. Posso cancellarmi quando voglio.</span></label></div><p class="tmc-member-error" id="tmc-signup-error" role="alert" hidden></p><div class="tv-esito" id="tmc-signup-esito" role="status" aria-live="polite"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 0a10 10 0 1 0 0 20A10 10 0 0 0 10 0Zm4.7 7.6-5.5 5.6a1 1 0 0 1-1.4 0L5.3 10.6a1 1 0 1 1 1.4-1.4l2 2 4.6-4.8a1 1 0 0 1 1.4 1.4Z"/></svg><span></span></div><button class="b b--pri tv-invia-freccia" type="submit" id="tmc-signup-invia"><span class="tv-invia-testo">Richiedi iscrizione</span><span class="tv-invia-vola" aria-hidden="true">→</span></button><button class="tmc-login-switch" type="button" data-member-enroll>Sei già iscritto? Accedi</button></form><form class="tmc-member-form" id="tmc-member-form" hidden><div><label for="tmc-member-user">Nome utente o email</label><input id="tmc-member-user" name="username" autocomplete="username" required autocapitalize="none" spellcheck="false"></div><div><label for="tmc-member-password">Password</label><input id="tmc-member-password" name="password" type="password" autocomplete="current-password" required></div><p class="tmc-member-error" id="tmc-member-error" role="alert" hidden></p><button class="b b--pri" type="submit">Accedi →</button><button class="tmc-login-switch" type="button" data-member-recupero>Password dimenticata?</button><button class="tmc-login-switch tmc-torna-iscr" type="button">Non sei ancora iscritto? Iscriviti</button></form><form class="tmc-member-form tmc-recupero-form" id="tmc-recupero-form" method="post" novalidate hidden><p>Scrivi la tua email: ti mandiamo un link per creare una password nuova. Per altri problemi scrivi a info@tmctravel.it.</p><div><label for="rc-email">Email</label><input id="rc-email" name="email" type="email" autocomplete="username email" maxlength="254" required autocapitalize="none" spellcheck="false"></div><p class="tmc-member-error" id="tmc-recupero-error" role="alert" hidden></p><p class="tmc-recupero-ok" id="tmc-recupero-ok" role="status" hidden></p><button class="b b--pri" type="submit" id="tmc-recupero-invia">Mandami il link →</button><button class="tmc-login-switch" type="button" data-member-enroll>Torna all’accesso</button></form></div></div>';}
  /* Il riquadro di iscrizione compare in due posti: dentro la scheda di una
     proposta e da solo, quando si arriva da un bottone "Iscriviti". Il
     cablaggio e' lo stesso, cambia solo cosa succede dopo l'accesso. */
  function collegaGate(dopo){
    dialogBody.querySelectorAll('[data-member-enroll]').forEach(function(b){b.addEventListener('click',showLogin);});
    dialogBody.querySelectorAll('.tmc-torna-iscr').forEach(function(b){b.addEventListener('click',showSignup);});
    dialogBody.querySelectorAll('[data-member-signup]').forEach(function(b){b.addEventListener('click',showSignup);});
    dialogBody.querySelectorAll('[data-member-recupero]').forEach(function(b){b.addEventListener('click',showRecupero);});
    collegaRecupero();
    dialogBody.querySelectorAll('[data-chiudi-dialogo]').forEach(function(a){a.addEventListener('click',function(){dialog.close();});});
    collegaIscrizione(dopo);
    var form=document.getElementById('tmc-member-form');if(!form)return;
    form.addEventListener('submit',async function(ev){
      ev.preventDefault();
      var u=form.elements.namedItem('username'),pw=form.elements.namedItem('password');
      var esitoAccesso='Nome utente, email o password non corretti. Riprova.';
      if(tvApi.attivo){
        var bt=form.querySelector('button[type="submit"]');bt.disabled=true;
        try{
          var ra=await tvChiama('accesso',{identificativo:u.value.trim(),password:pw.value});
          if(ra.ok){member=true;tvApi.profilo=ra.dati.profilo||null;esitoAccesso=true;pw.value='';}
          else if(ra.dati.messaggio){esitoAccesso=ra.dati.messaggio;}
        }catch(e){esitoAccesso='Non riesco a collegarmi. Controlla la connessione e riprova.';}
        bt.disabled=false;
      }else if(signIn(u.value,pw.value)){esitoAccesso=true;}
      if(esitoAccesso!==true){
        var error=document.getElementById('tmc-member-error');
        error.textContent=esitoAccesso;error.hidden=false;
        pw.setAttribute('aria-invalid','true');pw.setAttribute('aria-describedby','tmc-member-error');pw.focus();return;
      }
      renderTravel();renderMembers();
      if(dopo)dopo();
    });
  }

  /* "Iscriviti" apre una finestrella con dentro solo l'iscrizione: prima
     apriva la scheda della prima proposta Alpitour, che con la richiesta
     non c'entrava niente. */
  function apriIscrizione(btn,dopo){
    if(!dialog.open)lastFocus=btn||document.activeElement;
    currentProduct=null;
    dialog.querySelector('[data-tmc-detail-category]').textContent='TMC Travel';
    dialogBody.innerHTML=gate(true);
    dialog.classList.add('tmc-dialog--stretto');
    collegaGate(function(){dialog.close();if(dopo)dopo();});
    if(!dialog.open)dialog.showModal();
    document.body.classList.add('tmc-dialog-open');dialog.scrollTop=0;
    dialogBody.querySelector('[data-member-signup]').focus({preventScroll:true});
  }

  /* Nessuna credenziale o anagrafica conservata nel browser. */
  try{localStorage.removeItem('tmc-travel-conto');}catch(e){}
  async function inviaTravel(dati){
    var config=JSON.parse(document.getElementById('tmc-request-config').textContent);
    var endpoint=config.travelEndpoint||config.endpoint;
    if(!/^https:\/\//.test(endpoint))throw new Error('Servizio non configurato');
    var controller=new AbortController(),timer=setTimeout(function(){controller.abort();},20000);
    try{
      var r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
        credentials:'omit',signal:controller.signal,body:JSON.stringify(dati)});
      var j=await r.json();
      if(!r.ok||(j.success!==true&&j.success!=='true'))throw new Error('Invio non confermato');
    }finally{clearTimeout(timer);}
  }
  function collegaIscrizione(){
    var form=document.getElementById('tmc-signup-form');if(!form)return;
    var errore=document.getElementById('tmc-signup-error'),esito=document.getElementById('tmc-signup-esito'),busy=false;
    function mostraEsito(testo,ok){esito.querySelector('span').textContent=testo;esito.classList.toggle('tv-esito--ko',!ok);esito.classList.add('on');}
    form.addEventListener('input',function(){errore.hidden=true;form.elements.password2.setCustomValidity('');if(esito.classList.contains('tv-esito--ko'))esito.classList.remove('on');});
    form.addEventListener('submit',async function(ev){
      ev.preventDefault();
      /* la password si controlla qui e non viene mai mandata per email: la salvera' il back-end */
      var p2=form.elements.password2; p2.setCustomValidity(p2.value&&p2.value!==form.elements.password.value?'Le due password non coincidono.':'');
      if(busy||!form.reportValidity())return;
      var c=form.elements,invia=document.getElementById('tmc-signup-invia');
      /* 2/12: come "Invia la richiesta" nella pagina Contatti del sito TMC: la freccia scorre
         per almeno 1,9 secondi, poi "Richiesta inviata" e il riquadro con l'esito */
      var testo=invia.querySelector('.tv-invia-testo')||invia,partenza=Date.now(),riuscito=false;
      busy=true;invia.disabled=true;invia.setAttribute('aria-busy','true');errore.hidden=true;esito.classList.remove('on');
      invia.classList.remove('fatto');invia.classList.add('parte');testo.textContent='Invio in corso…';
      try{
        if(tvApi.attivo){
          /* la password va solo al nostro server, che la salva cifrata */
          var ri=await tvChiama('iscrizione',{nome:c.nome.value.trim(),cognome:c.cognome.value.trim(),email:c.email.value.trim(),
            telefono:c.telefono.value.trim(),password:c.password.value,privacy:c.privacy.checked,offerte_email:!!(c.marketing&&c.marketing.checked),
            testo_privacy:'Ho letto l’informativa privacy per la gestione della mia richiesta. (versione 18 settembre 2026)',
            testo_offerte:'Voglio ricevere per email le offerte e le novità di TMC Travel. Posso cancellarmi quando voglio.'});
          if(!ri.ok){var er=new Error('no');er.messaggio=ri.dati.messaggio;throw er;}
        }else
        await inviaTravel({_subject:'Richiesta iscrizione TMC Travel',_template:'table',_replyto:c.email.value.trim(),
          nome:c.nome.value.trim(),cognome:c.cognome.value.trim(),email:c.email.value.trim(),telefono:c.telefono.value.trim(),
          informativa_privacy:'Letta · versione 18 settembre 2026',consenso_offerte_email:(c.marketing&&c.marketing.checked?'Sì':'No')+' · '+new Date().toLocaleString('it-IT'),richiesta:'Iscrizione all’agenzia; nessun account creato automaticamente'});
        riuscito=true;form.reset();
        mostraEsito('Richiesta ricevuta. Ti abbiamo mandato un’email: apri il link per confermare l’indirizzo. Potrai accedere quando l’agenzia avrà approvato l’iscrizione.',true);
      }catch(e){
        mostraEsito((e&&e.messaggio)||'Invio non confermato. I dati sono ancora qui: riprova oppure scrivi a info@tmctravel.it.',false);
      }
      setTimeout(function(){
        invia.classList.remove('parte');invia.removeAttribute('aria-busy');
        if(riuscito){
          invia.classList.add('fatto');testo.textContent='Richiesta inviata';
          setTimeout(function(){invia.classList.remove('fatto');testo.textContent='Richiedi iscrizione';invia.disabled=false;busy=false;},2200);
        }else{testo.textContent='Richiedi iscrizione';invia.disabled=false;busy=false;}
      },Math.max(0,1900-(Date.now()-partenza)));
    });
  }
  function collegaRecupero(){
    var form=document.getElementById('tmc-recupero-form');if(!form)return;
    var errore=document.getElementById('tmc-recupero-error'),esito=document.getElementById('tmc-recupero-ok'),busy=false;
    form.addEventListener('submit',async function(ev){
      ev.preventDefault();if(busy||!form.reportValidity())return;
      var email=form.elements.email.value.trim(),invia=document.getElementById('tmc-recupero-invia');
      busy=true;invia.disabled=true;invia.textContent='Invio in corso…';errore.hidden=true;esito.hidden=true;
      try{
        if(tvApi.attivo){
          var rp=await tvChiama('password-dimenticata',{email:email});
          if(!rp.ok){var ep=new Error('no');ep.messaggio=rp.dati.messaggio;throw ep;}
        }else
        await inviaTravel({_subject:'Assistenza accesso TMC Travel',_replyto:email,email:email,richiesta:'Assistenza accesso all’agenzia'});
        esito.textContent='Se l’email è tra i nostri iscritti, ti abbiamo mandato il link per creare una password nuova.';esito.hidden=false;invia.textContent='Richiesta inviata';
      }catch(e){
        errore.textContent=(e&&e.messaggio)||'Invio non confermato. Riprova oppure scrivi a info@tmctravel.it.';errore.hidden=false;
        invia.disabled=false;invia.textContent='Mandami il link →';
      }finally{busy=false;}
    });
  }
  function showRecupero(){
    var rec = document.getElementById('tmc-recupero-form');
    if(!rec){ return; }
    var accesso = document.getElementById('tmc-member-form');
    var iscr = document.getElementById('tmc-signup-form');
    if(accesso){ accesso.hidden = true; }
    if(iscr){ iscr.hidden = true; }
    rec.hidden = false;
    rec.querySelectorAll('[data-member-enroll]').forEach(function(b){ b.hidden = false; });
    var utente = accesso && accesso.elements.username ? (accesso.elements.username.value || '').trim() : '';
    if(utente && !rec.elements.email.value){ rec.elements.email.value = utente; }
    rec.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
    document.getElementById('rc-email').focus({preventScroll:true});
  }
  function showSignup(){
    var form = document.getElementById('tmc-signup-form');
    var accesso = document.getElementById('tmc-member-form');
    if(!form){ return; }
    var gt = document.getElementById('tmc-members-gate'); if(gt){ gt.classList.remove('is-login'); }
    form.hidden = false;
    if(accesso){ accesso.hidden = true; }
    var rec = document.getElementById('tmc-recupero-form'); if(rec){ rec.hidden = true; }
    dialogBody.querySelectorAll('[data-member-signup]').forEach(function(b){ b.hidden = true; });
    form.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});
    document.getElementById('sg-nome').focus({preventScroll:true});
  }
  function showLogin(){var gt=document.getElementById('tmc-members-gate');if(gt)gt.classList.add('is-login');var iscr=document.getElementById('tmc-signup-form');if(iscr){iscr.hidden=true;}var rec=document.getElementById('tmc-recupero-form');if(rec){rec.hidden=true;}var form=document.getElementById('tmc-member-form');if(!form)return;form.hidden=false;dialogBody.querySelectorAll('[data-member-enroll]').forEach(function(b){b.hidden=true;});form.scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});document.getElementById('tmc-member-user').focus({preventScroll:true});}
  function entra(){ member=true;try{sessionStorage.setItem('tmc-travel-demo-access','yes');}catch(e){}return true; }
  function signIn(username,password){
    if(username.trim().toUpperCase()==='MICHELE'&&password==='0000'){ try{sessionStorage.setItem('tmc-travel-utente',JSON.stringify({nome:'Michele',cognome:'Fabbrini'}));}catch(e){} return entra(); }
    return false;
  }
  /* pulsante verso il sito di chi ospita o dell'operatore: si apre in una
     scheda nuova, cosi' la pagina di TMC resta aperta */
  /* 2/12 (proposta 3 scelta da Michele): nella scheda sconto, frase e pulsante
     stanno in un unico riquadro di vetro; il sito ufficiale e' un link piccolo sotto. */
  function schedaOfferta(p){
    var sito=(p.source&&!p.operator)?'<a class="tmc-offerta-sito" href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer">'+(/^voli-/.test(p.id)?'Vedi il sito della compagnia':'Vedi il sito della struttura')+' <span aria-hidden="true">↗</span></a>':'';
    return '<div class="tmc-offerta-box"><div class="tmc-offerta-riga"><div class="tmc-offerta-sconto"><span>'+discountLabel(p)+'</span><strong'+(p.member?' class="is-testo"':'')+'>'+(p.member?'Su richiesta':'−'+esc(p.discount)+'%')+'</strong></div><p>Clicca qui sotto e compila il modulo con date e partecipanti: un nostro personal travel specialist ti contatta e ti segue nell’organizzazione del viaggio.</p></div>'+requestLink(p.id,'b b--pri tmc-offerta-btn')+'</div>'+(p.member?operator(p):'')+sito;
  }
  function sitoLink(p){
    /* per le proposte degli operatori il collegamento e' gia' sul logo:
       un secondo pulsante sarebbe lo stesso invito due volte */
    if(!p.source || p.operator){ return ''; }
    return '<a class="b b--gh" href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer">Sito ufficiale <span aria-hidden="true">↗</span></a>';
  }
  function openProduct(id,button){var p=byId[id];if(!p)return;if(!dialog.open)lastFocus=button||document.activeElement;currentProduct=p;
    var gallery=p.gallery.length?p.gallery:[p.image],locked=isLocked(p);
    dialog.querySelector('[data-tmc-detail-category]').textContent=p.member&&!isLocked(p)?'TMC Travel · Selezione '+p.operator:'TMC Travel';
    dialogBody.innerHTML='<div class="tmc-detail-top"><div class="tmc-detail-gallery"><div class="tmc-detail-visual'+(locked?' is-locked':'')+'"><img class="tmc-detail-image is-travel" id="tmc-detail-image" src="'+esc(file(gallery[0]))+'" alt="'+esc(p.name)+'" loading="lazy" decoding="async">'+(locked?'<span class="tmc-card-lock">'+lock()+'</span>':'')+'</div>'+(!locked&&gallery.length>1?'<div class="tmc-thumbs" aria-label="Fotografie di '+esc(p.name)+'">'+gallery.map(function(im,i){return '<button type="button" data-tmc-photo="'+i+'" aria-label="Mostra foto '+(i+1)+' di '+gallery.length+'" aria-pressed="'+(i===0)+'"><img src="'+esc(file(im))+'" alt="" loading="lazy"></button>';}).join('')+'</div>':'')+'</div><div>'+(p.place?'<span class="occhiello">'+esc(p.place)+'</span>':'')+'<h2 id="tmc-detail-title" tabindex="-1">'+esc(p.name)+'</h2><div class="tmc-rich">'+(locked?'<p>'+esc(p.teaser)+'</p>':p.summary)+'</div>'+(locked?'<div class="tmc-detail-action'+(/^voli-/.test(p.id)?' tmc-detail-action--largo':'')+'">'+'<button type="button" class="b b--pri" data-member-scroll>Iscriviti e scopri l’offerta ↓</button>'+'</div>':schedaOfferta(p))+'</div></div>'+(locked?gate():'<div class="tmc-detail-panels">'+p.panels.map(function(panel){return '<section class="tmc-detail-panel tmc-rich">'+panel.html+'</section>';}).join('')+'</div>');
    hydrate(dialogBody);dialogBody.querySelectorAll('[data-tmc-photo]').forEach(function(b){b.addEventListener('click',function(){var n=Number(b.getAttribute('data-tmc-photo'));dialogBody.querySelector('#tmc-detail-image').src=file(gallery[n]);dialogBody.querySelectorAll('[data-tmc-photo]').forEach(function(x){x.setAttribute('aria-pressed',String(x===b));});});});
    var scroll=dialogBody.querySelector('[data-member-scroll]');if(scroll)scroll.addEventListener('click',function(){document.getElementById('tmc-members-gate').scrollIntoView({behavior:reduced?'auto':'smooth',block:'center'});dialogBody.querySelector('[data-member-enroll]').focus({preventScroll:true});});
    collegaGate(function(){openProduct(p.id,lastFocus);dialogBody.querySelector('#tmc-detail-title').focus({preventScroll:true});});
    dialog.classList.remove('tmc-dialog--stretto');
    if(!dialog.open)dialog.showModal();document.body.classList.add('tmc-dialog-open');dialog.scrollTop=0;dialog.querySelector('.tmc-close').focus({preventScroll:true});
  }
  document.addEventListener('click',function(ev){var button=ev.target.closest('[data-tmc-product]');if(button)openProduct(button.getAttribute('data-tmc-product'),button);});
  dialog.querySelector('.tmc-close').addEventListener('click',function(){dialog.close();});
  dialog.addEventListener('click',function(ev){if(ev.target===dialog){var r=dialog.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)dialog.close();}});
  dialog.addEventListener('close',function(){document.body.classList.remove('tmc-dialog-open');if(lastFocus&&lastFocus.isConnected)lastFocus.focus({preventScroll:true});});
  /* Richieste Travel: dati personali solo in memoria, invio AJAX
     attivabile dopo la conferma dell'indirizzo destinatario. */
  var requestForm=document.getElementById('tmc-request-form');
  var requestConfig=JSON.parse(document.getElementById('tmc-request-config').textContent);
  var requestEndpoint=String((requestConfig.travelEndpoint||requestConfig.endpoint)||'').trim();
  var requestReady=/^https:\/\//.test(requestEndpoint);
  var requestSelected=null,requestDrafts={},requestBusy=false,requestVersion=0;
  var requestServices=Object.assign(Object.create(null),{
    travel:{id:'travel',name:'Viaggio su misura · Personal Travel Specialist',categories:['travel'],image:'img/tmc-catalogo/viaggi-cat2021-b-30c593a6.jpg'}
  });
  function requestField(name){return requestForm.elements.namedItem(name);}
  function requestValue(name){return requestField(name).value.trim();}
  function requestSave(){
    if(!requestSelected)return;
    var draft={};Array.from(requestForm.elements).forEach(function(el){
      if(el.name&&el.name!=='website')draft[el.name]=el.type==='checkbox'?el.checked:el.value;
    });requestDrafts[requestSelected.id]=draft;
  }
  function requestDate(date){return date?date.split('-').reverse().join('/'):'Da definire';}
  /* 2/12: chi ha fatto l'accesso non riscrive i recapiti (li conosciamo gia');
     per un'offerta gia' scelta la destinazione non si chiede; adulti e bambini con i
     contatori come nella mappa, con l'eta' di ogni bambino. */
  var RQ_POS=[[2,1],[2,2],[1,1],[1,2],[2,3],[1,3]];
  function rqDestFissa(sel){return !!(sel&&byId[sel.id]&&!/^voli-/.test(sel.id));}
  function rqRecapiti(){
    var u=tvApi.attivo&&member?tvApi.profilo:null,noti=!!(u&&u.email);
    document.getElementById('rq-recapiti').hidden=noti;
    var chi=document.getElementById('rq-chi');chi.hidden=!noti;
    if(noti){
      requestField('nome').value=u.nome||'';requestField('cognome').value=u.cognome||'';
      requestField('email').value=u.email;requestField('telefono').value=u.telefono||'';requestField('preferenza').value='Email';
      chi.innerHTML='Richiesta a nome di <strong>'+esc((u.nome||'')+' '+(u.cognome||''))+'</strong>. Ti rispondiamo a <strong>'+esc(u.email)+'</strong>.';
    }
  }
  function rqEta(){
    var n=Number(requestField('bambini').value)||0,box=document.getElementById('rq-eta');
    var prima=[].map.call(box.querySelectorAll('select'),function(x){return x.value;});
    var bozza=requestSelected&&requestDrafts[requestSelected.id]||{};
    if(box.querySelectorAll('select').length===n)return;
    var h='';
    for(var i=0;i<n;i++){
      var v=prima[i]!==undefined?prima[i]:(bozza['eta'+(i+1)]||'');
      h+='<label class="ov-campo" style="grid-column:'+RQ_POS[i][0]+';grid-row:'+RQ_POS[i][1]+'"><span>Bambino '+(i+1)+'</span><select name="eta'+(i+1)+'"><option value="">Età</option>';
      for(var a=0;a<12;a++)h+='<option value="'+a+'"'+(v===String(a)?' selected':'')+'>'+(a===0?'Meno di 1 anno':(a===1?'1 anno':a+' anni'))+'</option>';
      h+='</select></label>';
    }
    box.innerHTML=h;box.hidden=!n;
  }
  function rqContatori(){
    requestForm.querySelectorAll('[data-rq-num]').forEach(function(n){n.querySelector('output').textContent=requestField(n.getAttribute('data-rq-num')).value;});
    rqEta();
  }
  /* i campi nascosti non tornano al valore iniziale con reset(): si rimettono a mano */
  function rqAzzera(){requestField('adulti').value='2';requestField('bambini').value='0';}
  function rqPronto(){return tvApi.attivo||requestReady;}
  function rqAdatta(sel){
    var fissa=rqDestFissa(sel);
    document.getElementById('rq-dest-campo').hidden=fissa;
    document.getElementById('rq-dest-campo').parentNode.classList.toggle('rq-solo',fissa);
    rqRecapiti();rqContatori();
    var sb=document.getElementById('tmc-request-submit');if(sb&&!requestBusy)sb.disabled=!rqPronto();
    document.getElementById('tmc-request-pending').hidden=rqPronto();
  }
  requestForm&&requestForm.querySelectorAll('[data-rq-num]').forEach(function(n){
    var k=n.getAttribute('data-rq-num'),f=requestField(k);
    n.addEventListener('click',function(e){
      var v=Number(f.value)||0;
      if(e.target.closest('[data-piu]'))v=Math.min(Number(f.max),v+1);
      else if(e.target.closest('[data-meno]'))v=Math.max(Number(f.min),v-1);
      else return;
      f.value=String(v);rqContatori();requestRecap();requestSave();
    });
  });
  function requestRecap(){
    if(!requestSelected)return;
    rqContatori();
    var rows=[['Destinazione',rqDestFissa(requestSelected)?(requestSelected.place||requestSelected.name):(requestValue('destinazione')||'Da definire')],['Partenza',requestDate(requestValue('partenza'))],['Rientro',requestDate(requestValue('rientro'))],['Viaggiatori',(function(){var a=Number(requestValue('adulti')||2),b=Number(requestValue('bambini')||0);return a+(a===1?' adulto':' adulti')+' · '+b+(b===1?' bambino':' bambini');})()]];
    rows.splice(1,0,['Città di partenza',requestValue('itinerario')||'Da definire']);
    var etaR=[].map.call(document.querySelectorAll('#rq-eta select'),function(x){return x.value===''?'?':(x.value==='0'?'<1':x.value);});
    if(etaR.length)rows.push(['Età bambini',etaR.join(', ')+(etaR.some(function(v){return v!=='?';})?' anni':'')]);
    document.getElementById('tmc-request-recap').innerHTML='<dl>'+rows.map(function(row){return '<div><dt>'+esc(row[0])+'</dt><dd>'+esc(row[1])+'</dd></div>';}).join('')+'</dl>';
  }
  function requestClearErrors(){
    requestForm.querySelectorAll('[aria-invalid]').forEach(function(el){el.removeAttribute('aria-invalid');});
    requestForm.querySelectorAll('.tmc-field-error').forEach(function(el){el.hidden=true;el.textContent='';});
  }
  function requestValidate(){
    requestClearErrors();var errors=[];
    function check(name,ok,message){
      if(ok)return;
      var field=requestField(name),error=document.getElementById(field.id+'-error');
      field.setAttribute('aria-invalid','true');error.textContent=message;error.hidden=false;errors.push(field);
    }
    check('nome',!!requestValue('nome'),'Inserisci il tuo nome.');
    check('cognome',!!requestValue('cognome'),'Inserisci il tuo cognome.');
    check('email',/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(requestValue('email'))&&requestField('email').validity.valid,'Inserisci un’email valida.');
    check('telefono',requestValue('preferenza')!=='Telefono'||requestValue('telefono').replace(/\D/g,'').length>=6,'Inserisci un numero a cui possiamo chiamarti.');
    ['adulti','bambini'].forEach(function(name){var f=requestField(name),v=Number(f.value);check(name,f.value!==''&&Number.isInteger(v)&&v>=Number(f.min)&&v<=Number(f.max),'Inserisci un numero valido di '+name+'.');});
    var start=requestValue('partenza'),end=requestValue('rientro'),today=new Date(),localToday=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0')+'-'+String(today.getDate()).padStart(2,'0');
    check('partenza',!start||start>=localToday,'Scegli una data da oggi in poi.');
    check('rientro',!end||(end>=localToday&&(!start||end>=start)),'Il rientro deve essere da oggi in poi e non precedere la partenza.');
    check('privacy',requestField('privacy').checked,'Conferma di aver letto l’informativa privacy.');
    return errors;
  }
  function requestStatus(message,error){
    var box=document.getElementById('tmc-request-status');box.textContent=message;box.classList.toggle('is-error',!!error);box.hidden=!message;
  }
  function requestRender(id){
    var selected=byId[id]||requestServices[id];
    if(selected&&isLocked(selected)){if(!accessoPronto){richiestaInAttesa=id;return;}window.tmcVai('travel');openProduct(id);return;}
    if(requestSelected&&requestSelected.id===id){requestRecap();return;}
    requestSave();requestSelected=selected||null;requestVersion++;requestBusy=false;
    document.getElementById('tmc-request-empty').hidden=!!selected;
    document.getElementById('tmc-request-layout').hidden=!selected;
    var tipo=document.getElementById('tmc-request-kind'); if(tipo){ tipo.textContent='TMC Travel'; }
    if(!selected)return;
    var back=document.querySelector('[data-request-back]');
    back.href='#travel';back.textContent='← Torna a TMC Travel';
    document.getElementById('tmc-request-product').innerHTML='<img class="tmc-request-photo is-travel" src="'+esc(file(selected.image))+'" alt="'+esc(selected.name)+'" loading="lazy" decoding="async"><div class="tmc-request-product-copy"><h3>'+esc(selected.name)+'</h3><p>Preventivo e disponibilità su richiesta.</p>'+(selected.discount||selected.member?'<div class="tmc-request-sconto"><span>'+discountLabel(selected)+'</span><strong>'+(selected.member?'Su richiesta':'−'+esc(selected.discount)+'%')+'</strong></div><p>Condizioni della proposta da confermare.</p>':'')+(selected.member?'<p>Proposta '+esc(selected.operator)+' · TMC Travel agenzia di viaggi.</p>':'')+'</div>';
    requestForm.reset();rqAzzera();if(selected.requestDeparture)requestField('partenza').value=selected.requestDeparture;requestClearErrors();requestStatus('');
    /* sul volo la partenza non e' un dettaglio qualsiasi: dev'essere italiana */
    var notaPartenza=document.getElementById('rq-itinerario-nota');
    if(notaPartenza)notaPartenza.hidden=selected.id!=='voli-turkish';
    rqAdatta(selected);
    var draft=requestDrafts[id];if(draft){Object.keys(draft).forEach(function(name){var field=requestField(name);if(field){if(field.type==='checkbox')field.checked=draft[name];else field.value=draft[name];}});}
    requestForm.removeAttribute('aria-busy');
    var submit=document.getElementById('tmc-request-submit');submit.disabled=!rqPronto();submit.textContent='Invia richiesta →';
    document.getElementById('tmc-request-pending').hidden=rqPronto();
    requestRecap();
  }
  function requestRoute(){
    var h=(location.hash||'').slice(1);
    /* con le pagine separate l'offerta sta nell'indirizzo della pagina
       richiesta (/richiesta/#offerta); come pagina unica e' #richiesta/offerta */
    if(window.TMC_PAGINE){ requestRender(h.indexOf('=') === -1 ? h : ''); return; }
    var route=h.split('/');
    if(route[0]==='richiesta')requestRender(route[1]||'');
  }
  function openRequest(id){
    if(!byId[id]&&!requestServices[id])return;
    if(byId[id]&&isLocked(byId[id])){openProduct(id);return;}
    if(dialog.open){lastFocus=null;dialog.close();}
    window.tmcVai('richiesta/'+id);
    document.getElementById('tmc-request-heading').focus({preventScroll:true});
  }
  document.addEventListener('tmc:page',function(event){
    if(dialog.open&&event.detail.page!=='travel'){lastFocus=null;dialog.close();}
    if(requestForm){ if(event.detail.page==='richiesta')requestRoute();else requestSave(); }
  });
  document.addEventListener('click',function(event){
    var link=event.target.closest('[data-tmc-request]');
    if(link){event.preventDefault();openRequest(link.getAttribute('data-tmc-request'));return;}
    var back=event.target.closest('[data-request-back]');
    if(back){event.preventDefault();window.tmcVai(back.getAttribute('href').slice(1));return;}
    if(event.target.closest('[data-request-privacy]')){event.preventDefault();requestSave();window.tmcVai('privacy');}
  });
  if(requestForm) requestForm.addEventListener('input',function(event){
    var field=event.target,error=document.getElementById(field.id+'-error');
    if(error){field.removeAttribute('aria-invalid');error.hidden=true;}
    requestRecap();requestSave();
  });
  if(requestForm) requestForm.addEventListener('change',function(){requestRecap();requestSave();});
  if(requestForm) requestForm.addEventListener('submit',async function(event){
    event.preventDefault();if(requestBusy||!requestSelected)return;
    if(!rqPronto()){requestStatus('L’invio delle richieste sarà disponibile a breve.',true);return;}
    var errors=requestValidate();if(errors.length){errors[0].focus();return;}
    if(requestValue('website'))return;
    var selected=requestSelected,version=requestVersion;
    var payload={_subject:'Richiesta TMC Travel · '+selected.name,_template:'table',
      offerta:selected.name,riferimento:selected.id,sezione:'TMC Travel',prezzo_indicativo:selected.price||'Su richiesta',sconto_tmc:!selected.member&&selected.discount?selected.discount+'%':'Non previsto',tour_operator:selected.member?selected.operator:'Su richiesta',
      nome:requestValue('nome'),cognome:requestValue('cognome'),email:requestValue('email'),telefono:requestValue('telefono'),azienda:requestValue('azienda'),preferenza_contatto:requestValue('preferenza'),messaggio:requestValue('messaggio'),informativa_privacy:'Letta · versione 18 settembre 2026',
      pagina:location.protocol==='file:'?'#richiesta/'+selected.id:location.origin+location.pathname+'#richiesta/'+selected.id};
    ['partenza','rientro','adulti','bambini','itinerario','destinazione'].forEach(function(name){payload[name]=requestValue(name);});
    if(rqDestFissa(selected))payload.destinazione=selected.place||selected.name;
    payload.eta_bambini=[].map.call(document.querySelectorAll('#rq-eta select'),function(x,i){return 'Bambino '+(i+1)+': '+(x.value===''?'non indicata':(x.value==='0'?'meno di 1 anno':x.value+(x.value==='1'?' anno':' anni')));}).join(' · ');
    requestBusy=true;requestForm.setAttribute('aria-busy','true');if(window.tmcCarica)window.tmcCarica.inizia('richiesta');
    var submit=document.getElementById('tmc-request-submit');submit.disabled=true;submit.textContent='Invio in corso…';requestStatus('');
    var controller=new AbortController(),timeout=setTimeout(function(){controller.abort();},20000);
    try{
      var risposta='';
      if(tvApi.attivo){
        /* 2/12: la richiesta va al back-end TMC Travel, che la manda per email all'agenzia */
        var r=await tvChiama('richiesta',{riferimento:selected.id,offerta:selected.name,provenienza:'Modulo di richiesta',
          destinazione:payload.destinazione,partenza:payload.partenza,rientro:payload.rientro,adulti:payload.adulti,bambini:payload.bambini,
          eta_bambini:payload.eta_bambini,citta_partenza:payload.itinerario,messaggio:payload.messaggio,
          nome:payload.nome,cognome:payload.cognome,email:payload.email,telefono:payload.telefono,azienda:payload.azienda,preferenza:payload.preferenza_contatto,
          privacy:requestField('privacy').checked,website:requestValue('website')});
        if(!r.ok){var er=new Error('Invio non confermato');er.messaggio=r.dati&&r.dati.messaggio;throw er;}
        risposta=r.dati.email||'';
      }else{
      var response=await fetch(requestEndpoint,{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),signal:controller.signal,credentials:'omit'});
      var result=await response.json();
      if(!response.ok||(result.success!==true&&result.success!=='true'))throw new Error('Invio non confermato');
      }
      delete requestDrafts[selected.id];
      if(version!==requestVersion)return;
      requestForm.reset();rqAzzera();rqAdatta(selected);requestRecap();requestStatus(risposta?'Richiesta inviata. Un nostro personal travel specialist ti risponde a '+risposta+'.':'Richiesta inviata. Il nostro team ti ricontatterà ai recapiti indicati.');
      document.getElementById('tmc-request-status').focus({preventScroll:true});
    }catch(error){
      if(version===requestVersion)requestStatus(error&&error.messaggio?error.messaggio:'Non è stato possibile confermare l’invio. I dati sono ancora qui: riprova tra poco.',true);
    }finally{
      clearTimeout(timeout);if(window.tmcCarica)window.tmcCarica.finisci('richiesta');
      if(version===requestVersion){requestBusy=false;requestForm.removeAttribute('aria-busy');submit.disabled=!rqPronto();submit.textContent='Invia richiesta →';}
    }
  });
  /* Ogni pezzo parte solo se la sua sezione e' in pagina: con le pagine
     separate il modulo di richiesta e il catalogo vivono su pagine diverse. */
  if(requestForm){ requestRoute(); }
  if(document.getElementById('pg-travel')){ setup('travel'); }
})();

