/* Prova 1/12/2026 (v3): TMC Travel ti porta ovunque.
   Primo livello: continenti dello stesso colore con confini netti tra loro.
   Secondo livello: il continente si apre e si sceglie lo stato (uno solo).
   Il campo Destinazione e la mappa sono collegati nei due sensi. */
(function(){
  var box=document.getElementById('tv-ovunque'); if(!box||!window.d3) return;
  var DATI='lib-mappa/paesi.geojson';
  var W=960,H=520;
  var CONT={
    'Europe':{it:'Europa',bb:[[-25,34],[45,71]],et:[22,49]},
    'Africa':{it:'Africa',bb:[[-26,-36],[60,38]],et:[21,6]},
    'Asia':{it:'Asia',bb:[[25,-11],[150,56]],et:[93,33]},
    'NordAm':{it:'Nord America',bb:[[-170,22],[-50,75]],et:[-104,44]},
    'CentroAm':{it:'Centro America',bb:[[-118,6],[-59,33]],et:[-112,3],fuori:[-90,15]},
    'South America':{it:'Sud America',bb:[[-85,-57],[-33,13]],et:[-59,-9],righe:['Sud','America']},
    'Oceania':{it:'Oceania',bb:[[110,-48],[180,0]],et:[134,-25]}
  };
  /* Mete da confermare con Michele */
  var METE={
    'Europe':['Grecia','Spagna','Portogallo','Croazia','Italia','Francia','Malta'],
    'Africa':['Egitto','Marocco','Kenya','Tanzania','Capo Verde','Mauritius','Seychelles','Madagascar'],
    'Asia':['Maldive','Emirati Arabi Uniti','Oman','Thailandia','Sri Lanka','Indonesia','Giappone','Singapore'],
    'NordAm':['Stati Uniti d\'America','Canada'],
    'CentroAm':['Messico','Cuba','Repubblica Dominicana','Giamaica','Bahamas','Costa Rica','Trinidad e Tobago'],
    'South America':['Brasile','Argentina','Perù'],
    'Oceania':['Australia','Nuova Zelanda','Polinesia francese']
  };
  /* Isole che nella mappa 1:110m non ci sono: punto cliccabile */
  var ISOLE=[
    {nome:'Maldive',cont:'Asia',c:[73.2,3.2]},{nome:'Mauritius',cont:'Africa',c:[57.55,-20.25]},
    {nome:'Seychelles',cont:'Africa',c:[55.49,-4.68]},{nome:'Capo Verde',cont:'Africa',c:[-23.6,15.1]},
    {nome:'Polinesia francese',cont:'Oceania',c:[-149.4,-17.65]},{nome:'Malta',cont:'Europe',c:[14.4,35.9]},
    {nome:'Singapore',cont:'Asia',c:[103.82,1.35]}
  ];
  /* Nomi che la gente scrive davvero */
  var ALIAS={'usa':'Stati Uniti d\'America','stati uniti':'Stati Uniti d\'America','america':'Stati Uniti d\'America','inghilterra':'Regno Unito','uk':'Regno Unito','gran bretagna':'Regno Unito','olanda':'Paesi Bassi','emirati':'Emirati Arabi Uniti','dubai':'Emirati Arabi Uniti','abu dhabi':'Emirati Arabi Uniti','santo domingo':'Repubblica Dominicana','zanzibar':'Tanzania','sharm':'Egitto','sharm el sheikh':'Egitto','marsa alam':'Egitto','bali':'Indonesia','rodi':'Grecia','creta':'Grecia','mykonos':'Grecia','santorini':'Grecia','tenerife':'Spagna','canarie':'Spagna','baleari':'Spagna','ibiza':'Spagna','maiorca':'Spagna','sal':'Capo Verde','boa vista':'Capo Verde','tahiti':'Polinesia francese','bora bora':'Polinesia francese','new york':'Stati Uniti d\'America','miami':'Stati Uniti d\'America','tokyo':'Giappone','parigi':'Francia','londra':'Regno Unito'};

  var svg=d3.select(box.querySelector('.ov-svg')).attr('viewBox','0 0 '+W+' '+H);
  var defs=svg.append('defs');
  var f=defs.append('filter').attr('id','ov-bordo').attr('x','-10%').attr('y','-10%').attr('width','120%').attr('height','120%');
  f.append('feMorphology').attr('in','SourceAlpha').attr('operator','dilate').attr('radius',1.4).attr('result','d');
  f.append('feFlood').attr('flood-color','#0b0f16').attr('flood-opacity',.95);
  f.append('feComposite').attr('in2','d').attr('operator','in').attr('result','b');
  var m=f.append('feMerge'); m.append('feMergeNode').attr('in','b'); m.append('feMergeNode').attr('in','SourceGraphic');
  var gMappa=svg.append('g'), gIsole=svg.append('g'), gEtich=svg.append('g');
  var btnIndietro=box.querySelector('.ov-indietro'), dove=box.querySelector('.ov-dove');
  var contBtn=box.querySelector('.ov-cont-btn'), mete=box.querySelector('.ov-mete'), meteG=box.querySelector('.ov-mete-g');
  var dest=box.querySelector('input[name=destinazione]'), avviso=box.querySelector('.ov-avviso');
  var paesi=[], voci=[], contAperto=null, scelto=null, path=null, proj=null;

  function norm(s){return (s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[’']/g,"'").replace(/\s+/g,' ').trim();}
  function contDi(p){if(p.CONTINENT==='North America') return p.SUBREGION==='Northern America'?'NordAm':'CentroAm'; return p.CONTINENT;}
  function chiave(v){return v.isola?'I-'+v.nome:v.f.properties.ADM0_A3;}

  function disegna(){
    path=d3.geoPath(proj);
    var gruppi=gMappa.selectAll('g.ov-cont').data(Object.keys(CONT),function(k){return k;});
    gruppi=gruppi.enter().append('g').attr('class','ov-cont').merge(gruppi);
    gruppi.attr('filter',contAperto?null:'url(#ov-bordo)')
      .classed('dentro',function(k){return contAperto===k;})
      .classed('fuori',function(k){return contAperto&&contAperto!==k;});
    gruppi.each(function(k){
      var sel=d3.select(this).selectAll('path').data(voci.filter(function(v){return !v.isola&&v.cont===k;}),chiave);
      sel.enter().append('path').merge(sel).attr('d',function(v){return path(v.f);})
        .classed('scelto',function(v){return scelto===chiave(v);});
    });
    var isole=gIsole.selectAll('circle').data(contAperto?voci.filter(function(v){return v.isola&&v.cont===contAperto;}):[],chiave);
    isole.exit().remove();
    isole.enter().append('circle').attr('r',6).merge(isole)
      .attr('cx',function(v){return proj(v.c)[0];}).attr('cy',function(v){return proj(v.c)[1];})
      .classed('scelto',function(v){return scelto===chiave(v);});
  }
  function fuori(x,y,n){
    var g=gEtich.append('g').attr('class','ov-pill');
    var r=g.append('rect').attr('rx',11).attr('ry',11);
    var t=g.append('text').attr('class','ov-etich-pill').attr('text-anchor','middle').attr('dominant-baseline','middle').text(n);
    var w=t.node().getComputedTextLength()+22, h=22;
    x=Math.max(6+w/2,Math.min(W-6-w/2,x)); y=Math.max(6+h/2,Math.min(H-6-h/2,y));
    t.attr('x',x).attr('y',y+.5); r.attr('x',x-w/2).attr('y',y-h/2).attr('width',w).attr('height',h);
  }
  function fascia(r,lw){
    /* la riga orizzontale dove lo stato e' piu' largo: li' ci sta il nome */
    var ys=r.map(function(q){return q[1];}), y0=Math.max(0,Math.min.apply(null,ys)), y1=Math.min(H,Math.max.apply(null,ys)), best=null;
    for(var k=1;k<40;k++){
      var y=y0+(y1-y0)*k/40, xs=[];
      for(var i=0,j=r.length-1;i<r.length;j=i++){var a=r[j],b=r[i]; if((a[1]>y)!==(b[1]>y)) xs.push(a[0]+(y-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
      xs.sort(function(p,q){return p-q;});
      if(y<16||y>H-16) continue;
      for(var m=0;m+1<xs.length;m+=2){var a0=Math.max(8,xs[m]),a1=Math.min(W-8,xs[m+1]); xs[m]=a0; xs[m+1]=a1; var w=a1-a0; var cen=Math.abs(k-20); if(!best||w-cen*2>best.s){best={x:(xs[m]+xs[m+1])/2,y:y,w:w,s:w-cen*2};}}
    }
    return best;
  }
  function interno(r){
    var xs=r.map(function(q){return q[0];}), ys=r.map(function(q){return q[1];});
    var x0=Math.max(0,Math.min.apply(null,xs)), x1=Math.min(W,Math.max.apply(null,xs)), y0=Math.max(0,Math.min.apply(null,ys)), y1=Math.min(H,Math.max.apply(null,ys));
    var best={x:(x0+x1)/2,y:(y0+y1)/2,d:0}, n=36;
    function dist(px,py){var m=Infinity;for(var i=0,j=r.length-1;i<r.length;j=i++){var ax=r[j][0],ay=r[j][1],bx=r[i][0],by=r[i][1],dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/l)):0,ex=ax+t*dx-px,ey=ay+t*dy-py,d=ex*ex+ey*ey;if(d<m)m=d;}return Math.sqrt(m);}
    for(var i=0;i<=n;i++)for(var j=0;j<=n;j++){var px=x0+(x1-x0)*i/n, py=y0+(y1-y0)*j/n; if(!d3.polygonContains(r,[px,py])) continue; var d=Math.min(dist(px,py),px-4,W-4-px,py-4,H-4-py); if(d>best.d) best={x:px,y:py,d:d};}
    return best;
  }
  function etichettaScelto(){
    gEtich.selectAll('*').remove();
    if(!contAperto){
      Object.keys(CONT).forEach(function(k){
        var c=CONT[k], p=proj(c.et); if(!p) return;
        if(c.fuori){ var q=proj(c.fuori); gEtich.append('line').attr('class','ov-filo').attr('x1',p[0]+10).attr('y1',p[1]-8).attr('x2',q[0]).attr('y2',q[1]);
          /* 2/12: scritta centrata nel Pacifico, cosi' non esce dal bordo ora che la mappa e' piu' stretta */
          gEtich.append('text').attr('class','ov-etich-cont ov-etich-mare').attr('data-k',k).attr('x',p[0]).attr('y',p[1]+4).attr('text-anchor','middle').text(c.it); return; }
        var tx=gEtich.append('text').attr('class','ov-etich-cont').attr('data-k',k).attr('x',p[0]).attr('y',p[1]).attr('text-anchor','middle').attr('dominant-baseline','middle');
        if(c.righe){ c.righe.forEach(function(r,i){tx.append('tspan').attr('x',p[0]).attr('dy',i?'1.05em':'-0.5em').text(r);}); } else tx.text(c.it);
      });
      return;
    }
    var v=voci.find(function(x){return chiave(x)===scelto;}); if(!v||v.cont!==contAperto) return;
    if(v.isola){ var q=proj(v.c); fuori(q[0],q[1]-20,v.nome); return; }
    /* il punto piu' "interno" del pezzo di terra piu' grande dello stato, non il baricentro (che negli USA cade in Canada) */
    var poli=v.f.geometry.type==='Polygon'?[v.f.geometry.coordinates]:v.f.geometry.coordinates;
    var anelli=poli.map(function(pl){return pl[0].map(function(pt){return proj(pt);}).filter(function(p){return p&&isFinite(p[0]);});}).filter(function(r){return r.length>2;});
    var vis=anelli.filter(function(r){return r.some(function(p){return p[0]>=0&&p[0]<=W&&p[1]>=0&&p[1]<=H;});});
    if(!vis.length) return;
    var grande=vis.reduce(function(a,b){return Math.abs(d3.polygonArea(b))>Math.abs(d3.polygonArea(a))?b:a;});
    var p=interno(grande);
    var tx=gEtich.append('text').attr('class','ov-etich-stato').attr('x',p.x).attr('y',p.y).attr('text-anchor','middle').attr('dominant-baseline','middle').text(v.nome);
    var lw=tx.node().getComputedTextLength(), f=fascia(grande,lw);
    if(lw+16>p.d*2&&f&&f.w>=lw+18&&p.d>=8){ tx.attr('x',f.x).attr('y',f.y); }
    else if(lw+16>p.d*2||p.d<8){ tx.remove(); var xs=grande.map(function(q){return q[0];}), ys=grande.map(function(q){return q[1];}); fuori((Math.min.apply(null,xs)+Math.max.apply(null,xs))/2, Math.min.apply(null,ys)-16, v.nome); }
  }
  function mondo(){
    contAperto=null; svg.classed('liv-mondo',true).classed('liv-cont',false);
    proj=d3.geoNaturalEarth1().fitExtent([[6,6],[W-6,H-6]],{type:'FeatureCollection',features:paesi});
    disegna(); etichettaScelto();
    btnIndietro.hidden=true; dove.textContent='Inizia da un continente'; mete.hidden=true; contBtn.hidden=false;
  }
  function apri(k){
    contAperto=k; svg.classed('liv-mondo',false).classed('liv-cont',true);
    var bb=CONT[k].bb;
    if(CONT[k].az){ /* Nord America: proiezione centrata sul continente, cosi' la Groenlandia si vede tutta e non si deforma */
      proj=d3.geoAzimuthalEqualArea().rotate(CONT[k].az).fitExtent([[14,14],[W-14,H-14]],{type:'FeatureCollection',features:voci.filter(function(v){return !v.isola&&v.cont===k;}).map(function(v){return v.f;})});
    } else proj=d3.geoMercator().fitExtent([[14,14],[W-14,H-14]],{type:'MultiPoint',coordinates:[bb[0],bb[1],[bb[0][0],bb[1][1]],[bb[1][0],bb[0][1]]]});
    gMappa.style('opacity',0); disegna(); gMappa.transition().duration(320).style('opacity',1);
    etichettaScelto();
    btnIndietro.hidden=false; contBtn.hidden=true;
    var v=voci.find(function(x){return chiave(x)===scelto;});
    dove.textContent=CONT[k].it+(v&&v.cont===k?' · '+v.nome:' · scegli il paese');
    meteG.innerHTML=METE[k].map(function(n){return '<button type="button" data-meta="'+n.replace(/"/g,'&quot;')+'">'+n+'</button>';}).join('');
    mete.hidden=false; segnaMete();
  }
  function scegli(v){
    scelto=chiave(v); dest.value=v.nome; avviso.hidden=true;
    if(contAperto!==v.cont) apri(v.cont); else { disegna(); etichettaScelto(); }
    dove.textContent=CONT[v.cont].it+' · '+v.nome; segnaMete();
  }
  function segnaMete(){meteG.querySelectorAll('button').forEach(function(b){b.classList.toggle('scelto',norm(b.getAttribute('data-meta'))===norm(dest.value));});}
  function trova(testo){
    var t=norm(testo); if(!t) return null;
    if(ALIAS[t]) t=norm(ALIAS[t]);
    var esatto=voci.find(function(v){return v.nomi.indexOf(t)!==-1;}); if(esatto) return esatto;
    var inizio=voci.filter(function(v){return v.nomi.some(function(n){return n.indexOf(t)===0;});});
    return inizio.length===1?inizio[0]:null;
  }
  function cercaScritto(){
    var v=trova(dest.value);
    if(v){ scegli(v); return; }
    scelto=null; disegna(); etichettaScelto(); segnaMete(); if(contAperto) dove.textContent=CONT[contAperto].it+' · scegli il paese';
    if(dest.value.trim()){ avviso.textContent='Non trovo «'+dest.value.trim()+'» sulla mappa: lo teniamo come lo hai scritto.'; avviso.hidden=false; }
  }

  svg.on('mouseover',function(ev){
    if(contAperto) return; var g=ev.target.closest&&ev.target.closest('g.ov-cont');
    gMappa.selectAll('g.ov-cont').classed('su',function(){return this===g;});
    var kk=g?d3.select(g).datum():null; gEtich.selectAll('.ov-etich-cont').classed('su',function(){return !this.classList.contains('ov-etich-mare')&&this.getAttribute('data-k')===kk;});
  }).on('mouseleave',function(){gMappa.selectAll('g.ov-cont').classed('su',false);gEtich.selectAll('.ov-etich-cont').classed('su',false);})
    .on('click',function(ev){
    var el=ev.target; var v=d3.select(el).datum();
    if(!contAperto){ var g=el.closest&&el.closest('g.ov-cont'); if(g) apri(d3.select(g).datum()); return; }
    if(v&&v.cont===contAperto&&(el.tagName==='path'||el.tagName==='circle')) scegli(v);
  });
  btnIndietro.addEventListener('click',mondo);
  contBtn.innerHTML=Object.keys(CONT).map(function(k){return '<button type="button" data-cont="'+k+'">'+CONT[k].it+'</button>';}).join('');
  contBtn.addEventListener('click',function(e){var b=e.target.closest('[data-cont]'); if(b) apri(b.getAttribute('data-cont'));});
  meteG.addEventListener('click',function(e){var b=e.target.closest('[data-meta]'); if(!b) return; dest.value=b.getAttribute('data-meta'); cercaScritto();});
  dest.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();cercaScritto();}});
  dest.addEventListener('change',cercaScritto);
  dest.addEventListener('input',function(){avviso.hidden=true;segnaMete();});

  d3.json(DATI).then(function(g){
    paesi=g.features.filter(function(x){return x.properties.CONTINENT!=='Antarctica'&&x.properties.CONTINENT!=='Seven seas (open ocean)';});
    /* 2/12: via le isole all'estremo ovest (Hawaii, pezzi di Russia e Figi oltre la linea del cambio di data, isole dello Stretto di Bering):
       nessuno ci clicca e rubavano spazio; la mappa si stringe e il modulo a destra respira */
    paesi.forEach(function(x){ var gm=x.geometry; if(!gm||gm.type!=='MultiPolygon')return;
      var tenuti=gm.coordinates.filter(function(pl){var c=d3.geoCentroid({type:'Polygon',coordinates:pl});return !(c[0]<-168||(c[0]<-150&&c[1]<30));});
      if(tenuti.length&&tenuti.length<gm.coordinates.length) gm.coordinates=tenuti; });
    voci=paesi.filter(function(x){return CONT[contDi(x.properties)];}).map(function(x){var p=x.properties;return {f:x,cont:contDi(p),nome:p.NAME_IT||p.NAME,nomi:[p.NAME_IT,p.NAME,p.NAME_LONG,p.ADMIN].filter(Boolean).map(norm)};})
      .concat(ISOLE.map(function(i){return {isola:true,nome:i.nome,cont:i.cont,c:i.c,nomi:[norm(i.nome)]};}));
    var dl=document.createElement('datalist'); dl.id='ov-paesi';
    dl.innerHTML=voci.map(function(v){return v.nome;}).sort(function(a,b){return a.localeCompare(b,'it');}).map(function(n){return '<option value="'+n.replace(/"/g,'&quot;')+'">';}).join('');
    box.appendChild(dl); dest.setAttribute('list','ov-paesi');
    box.querySelector('.ov-carica').remove(); mondo();
  }).catch(function(){box.querySelector('.ov-carica').textContent='La mappa non si è caricata.';});

  /* contatori adulti e bambini, eta' dei bambini */
  var cont={adulti:2,bambini:0}, MAX={adulti:9,bambini:6}, MIN={adulti:1,bambini:0};
  var etaBox=box.querySelector('.ov-eta');
  function etichetta(i){return i===0?'Meno di 1 anno':(i===1?'1 anno':i+' anni');}
  function etaHtml(){
    if(!cont.bambini){etaBox.hidden=true;etaBox.innerHTML='';return;}
    var vecchi=[].map.call(etaBox.querySelectorAll('select'),function(s){return s.value;});
    // 2/12: i primi due sotto "Bambini", il terzo e il quarto sotto "Adulti", poi destra e sinistra
    var POS=[[2,1],[2,2],[1,1],[1,2],[2,3],[1,3]];
    var h='';
    for(var i=0;i<cont.bambini;i++){
      h+='<label class="ov-campo" style="grid-column:'+POS[i][0]+';grid-row:'+POS[i][1]+'"><span>Bambino '+(i+1)+'</span><select name="eta'+(i+1)+'"><option value="">Età</option>';
      for(var a=0;a<18;a++) h+='<option value="'+a+'"'+(vecchi[i]===String(a)?' selected':'')+'>'+etichetta(a)+'</option>';
      h+='</select></label>';
    }
    etaBox.innerHTML=h; etaBox.hidden=false;
  }
  box.querySelectorAll('.ov-num').forEach(function(n){
    var k=n.getAttribute('data-num'), out=n.querySelector('output');
    n.addEventListener('click',function(e){
      if(e.target.closest('[data-piu]')) cont[k]=Math.min(MAX[k],cont[k]+1);
      else if(e.target.closest('[data-meno]')) cont[k]=Math.max(MIN[k],cont[k]-1);
      else return;
      out.textContent=cont[k]; if(k==='bambini') etaHtml();
    });
  });
  var form=box.querySelector('.ov-form'), esito=box.querySelector('.ov-esito');
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var manca=[];
    if(!dest.value.trim()) manca.push('la destinazione');
    if(!form.andata.value) manca.push('la data di andata');
    if(!form.ritorno.value) manca.push('la data di ritorno');
    if(!form.partenza.value) manca.push('da dove parti');
    esito.hidden=false;
    if(manca.length){esito.textContent='Manca '+manca.join(', ')+'.';return;}
    /* 2/12: con il back-end la richiesta parte davvero e arriva a info@tmctravel.it;
       chi non ha fatto l'accesso viene invitato a entrare, perche' i recapiti li prendiamo dall'account */
    var st=window.tvStato?window.tvStato():null;
    if(!st||!st.attivo){esito.textContent='Richiesta pronta. In questa prova non parte nessuna mail: nel sito vero arriva all’agenzia.';return;}
    if(!st.iscritto){
      esito.innerHTML='Per mandare la richiesta entra con il tuo account: i recapiti li prendiamo da lì. <button type="button" class="ov-esito-entra">Accedi</button>';
      var en=esito.querySelector('.ov-esito-entra');if(en)en.addEventListener('click',function(){var a=document.querySelector('.vs-accedi');if(a)a.click();});
      return;
    }
    var tr=form.querySelector('input[name=trattamento]:checked');
    var eta=[].map.call(etaBox.querySelectorAll('select'),function(x,i){return 'Bambino '+(i+1)+': '+(x.value===''?'non indicata':(x.value==='0'?'meno di 1 anno':x.value+(x.value==='1'?' anno':' anni')));}).join(' · ');
    var bt=form.querySelector('.ov-invia');bt.disabled=true;var testoBt=bt.textContent;bt.textContent='Invio in corso…';
    esito.textContent='';esito.hidden=true;
    window.tvRichiesta({riferimento:'ovunque',offerta:'TMC Travel ti porta ovunque',provenienza:'Mappa',
      destinazione:dest.value.trim(),dettagli:form.dettagli?form.dettagli.value:'',citta_partenza:form.partenza.value,
      partenza:form.andata.value,rientro:form.ritorno.value,adulti:cont.adulti,bambini:cont.bambini,eta_bambini:eta,
      trattamento:tr?tr.value:''})
    .then(function(r){
      esito.hidden=false;
      if(!r.ok){esito.textContent=(r.dati&&r.dati.messaggio)||'Non è stato possibile inviare la richiesta. Riprova tra poco.';return;}
      esito.textContent='Richiesta inviata. Un nostro personal travel specialist ti risponde a '+(r.dati.email||'la tua email')+'.';
    })
    .catch(function(){esito.hidden=false;esito.textContent='Non è stato possibile inviare la richiesta. Riprova tra poco.';})
    .then(function(){bt.disabled=false;bt.textContent=testoBt;});
  });
})();
