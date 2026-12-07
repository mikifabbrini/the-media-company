
/* 7/12/2026: nella mappa "TMC Travel ti porta ovunque" si sceglie Mondo o Italia.
   Mondo = la mappa di adesso; Italia = l'Italia divisa in regioni (confini ISTAT 2026 da openpolis, CC-BY).
   Michele ha scelto la A; nell'Europa l'Italia e' d'oro e porta alle regioni. */
(function(){
  function pronto(fn){ if(document.readyState!=='loading') fn(); else document.addEventListener('DOMContentLoaded',fn); }
  pronto(function(){
    var box=document.getElementById('tv-ovunque'); if(!box||!window.d3) return;
    var mappa=box.querySelector('.ov-mappa'), svgBox=box.querySelector('.ov-svg-box');
    var dest=box.querySelector('input[name=destinazione]');
    var W=960,H=520, PICCOLO={W:240,H:150};
    var nomiCorti={"Valle d'Aosta/Vallée d'Aoste":"Valle d'Aosta","Trentino-Alto Adige/Südtirol":"Trentino-Alto Adige"};

    /* --- le due schede Mondo / Italia --- */
    var scelta=document.createElement('div'); scelta.className='mi-scelta'; scelta.setAttribute('role','tablist'); scelta.setAttribute('aria-label','Dove vuoi andare');
    scelta.innerHTML=
      '<button type="button" role="tab" class="mi-tab" data-vista="mondo" aria-selected="true"><svg class="mi-mini" viewBox="0 0 240 150" aria-hidden="true"></svg><span class="mi-nome">Mondo</span><span class="mi-sotto">Tutti i continenti</span></button>'+
      '<button type="button" role="tab" class="mi-tab" data-vista="italia" aria-selected="false"><svg class="mi-mini" viewBox="0 0 240 150" aria-hidden="true"></svg><span class="mi-nome">Italia</span><span class="mi-sotto">Tutte le regioni</span></button>';
    mappa.insertBefore(scelta, mappa.querySelector('.ov-barra'));

    /* --- la mappa dell'Italia, accanto a quella del mondo --- */
    var itBox=document.createElement('div'); itBox.className='mi-italia'; itBox.hidden=true;
    itBox.innerHTML='<div class="mi-barra"><span class="mi-dove">Inizia da una regione</span></div><svg class="mi-svg" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Mappa dell\'Italia divisa in regioni"></svg><p class="mi-fonte">Confini delle regioni: ISTAT 2026, tramite openpolis (CC BY)</p>';
    svgBox.parentNode.insertBefore(itBox, svgBox.nextSibling);
    var itDove=itBox.querySelector('.mi-dove');

    var mondoParti=[box.querySelector('.ov-barra'), svgBox, box.querySelector('.ov-cont-btn'), box.querySelector('.ov-mete')];
    var nascostiMondo=[];
    function vista(v){
      box.setAttribute('data-vista',v);
      scelta.querySelectorAll('.mi-tab').forEach(function(b){ b.setAttribute('aria-selected', String(b.getAttribute('data-vista')===v)); });
      if(v==='italia'){
        nascostiMondo=mondoParti.map(function(el){ return el?el.hidden:true; });
        mondoParti.forEach(function(el){ if(el) el.hidden=true; });
        itBox.hidden=false;
      } else {
        itBox.hidden=true;
        mondoParti.forEach(function(el,i){ if(el) el.hidden=nascostiMondo.length?nascostiMondo[i]:false; });
        if(svgBox) svgBox.hidden=false;
        var bar=box.querySelector('.ov-barra'); if(bar) bar.hidden=false;
      }
      box.classList.add('mi-scelto');
    }
    scelta.addEventListener('click',function(e){ var b=e.target.closest('.mi-tab'); if(b) vista(b.getAttribute('data-vista')); });
    box.setAttribute('data-vista','mondo');

    /* --- disegno --- */
    Promise.all([d3.json('lib-mappa/paesi.geojson'), d3.json('lib-mappa/regioni.geojson')]).then(function(r){
      var paesi=r[0].features.filter(function(f){ return f.properties.CONTINENT!=='Antarctica'; });
      var regioni=r[1].features;
      regioni.forEach(function(f){ f.properties.corto=nomiCorti[f.properties.nome]||f.properties.nome; });
      /* d3 vuole gli anelli in senso orario: se un'area esce enorme, si girano */
      regioni.forEach(function(f){ if(d3.geoArea(f)>2*Math.PI){ var g=f.geometry; var giro=function(p){return p.map(function(a){return a.slice().reverse();});};
        g.coordinates = g.type==='Polygon'?giro(g.coordinates):g.coordinates.map(giro); } });

      /* miniature */
      var mm=d3.select(scelta.querySelector('[data-vista=mondo] .mi-mini'));
      var pm=d3.geoNaturalEarth1().fitExtent([[4,4],[PICCOLO.W-4,PICCOLO.H-4]],{type:'FeatureCollection',features:paesi});
      mm.selectAll('path').data(paesi).enter().append('path').attr('d',d3.geoPath(pm));
      var mi=d3.select(scelta.querySelector('[data-vista=italia] .mi-mini'));
      var pi=d3.geoMercator().fitExtent([[4,4],[PICCOLO.W-4,PICCOLO.H-4]],{type:'FeatureCollection',features:regioni});
      mi.selectAll('path').data(regioni).enter().append('path').attr('d',d3.geoPath(pi));

      /* Italia grande */
      var svg=d3.select(itBox.querySelector('.mi-svg'));
      var proj=d3.geoMercator().fitExtent([[20,14],[W-20,H-14]],{type:'FeatureCollection',features:regioni});
      var path=d3.geoPath(proj);
      var scelto=null;
      var gReg=svg.append('g'), gEt=svg.append('g');
      gReg.selectAll('path').data(regioni).enter().append('path').attr('d',path)
        .attr('tabindex',0).attr('role','button').attr('aria-label',function(f){return f.properties.corto;})
        .on('mouseenter',function(e,f){ if(!scelto) itDove.textContent='Italia · '+f.properties.corto; })
        .on('mouseleave',function(){ if(!scelto) itDove.textContent='Inizia da una regione'; })
        .on('click',function(e,f){ prendi(f); })
        .on('keydown',function(e,f){ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); prendi(f); } });
      function prendi(f){
        scelto=f.properties.nome;
        gReg.selectAll('path').classed('scelto',function(x){return x.properties.nome===scelto;});
        itDove.textContent='Italia · '+f.properties.corto;
        if(dest) dest.value=f.properties.corto+', Italia';
        gEt.selectAll('*').remove();
        var c=path.centroid(f);
        var g=gEt.append('g').attr('class','mi-pill');
        var rr=g.append('rect').attr('rx',13).attr('ry',13);
        var t=g.append('text').attr('text-anchor','middle').attr('dominant-baseline','middle').text(f.properties.corto);
        var w=t.node().getComputedTextLength()+26, h=26, x=Math.max(w/2+6,Math.min(W-w/2-6,c[0]+ (c[0]<W/2? -w/2-30 : w/2+30))), y=Math.max(h/2+4,Math.min(H-h/2-4,c[1]));
        t.attr('x',x).attr('y',y+.5); rr.attr('x',x-w/2).attr('y',y-h/2).attr('width',w).attr('height',h);
        gEt.append('line').attr('class','mi-filo').attr('x1',c[0]).attr('y1',c[1]).attr('x2',x+(c[0]<x?-w/2:w/2)).attr('y2',y);
        gEt.append('circle').attr('class','mi-punto').attr('cx',c[0]).attr('cy',c[1]).attr('r',4);
      }
    });

    box.classList.add('mi-a','mi-scelto');

    /* 7/12: nella mappa del mondo, aperta l'Europa, l'Italia ha un altro colore e porta alle regioni */
    var svgMondo=box.querySelector('.ov-svg');
    /* 7/12: sfumatura d'oro per l'Italia */
    (function(){ var ns='http://www.w3.org/2000/svg', d=svgMondo.querySelector('defs')||svgMondo.insertBefore(document.createElementNS(ns,'defs'),svgMondo.firstChild);
      var g=document.createElementNS(ns,'linearGradient'); g.setAttribute('id','mi-oro'); g.setAttribute('x1','0'); g.setAttribute('y1','0'); g.setAttribute('x2','1'); g.setAttribute('y2','1');
      [['0','#f3dc95'],['.45','#d4ad4f'],['1','#9c7424']].forEach(function(c){ var st=document.createElementNS(ns,'stop'); st.setAttribute('offset',c[0]); st.setAttribute('stop-color',c[1]); g.appendChild(st); });
      d.appendChild(g); })();
    function segnaItalia(){
      svgMondo.querySelectorAll('path').forEach(function(p){ var v=p.__data__; var ita=!!(v&&v.f&&v.f.properties&&v.f.properties.ADM0_A3==='ITA'); p.classList.toggle('mi-ita',ita); });
    }
    new MutationObserver(segnaItalia).observe(svgMondo,{childList:true,subtree:true});
    segnaItalia();
    function versoItalia(e){ e.preventDefault(); e.stopPropagation(); vista('italia'); itBox.scrollIntoView({block:'nearest'}); }
    svgMondo.addEventListener('click',function(e){
      var p=e.target.closest&&e.target.closest('path.mi-ita');
      if(p&&svgMondo.classList.contains('liv-cont')) versoItalia(e);
    },true);
    /* anche il pulsante "Italia" tra le mete piu' richieste dell'Europa */
    box.querySelector('.ov-mete').addEventListener('click',function(e){
      var b=e.target.closest('[data-meta]'); if(b&&b.getAttribute('data-meta')==='Italia') versoItalia(e);
    },true);
  });
})();
