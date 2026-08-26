/* =========================================================================
   IA & Salud Juvenil — comportamiento compartido
   Sin dependencias externas. Si el JS no carga, las páginas siguen legibles.
   ========================================================================= */
(function(){
'use strict';

var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var $  = function(s,c){ return (c||document).querySelector(s); };
var $$ = function(s,c){ return Array.prototype.slice.call((c||document).querySelectorAll(s)); };

/* ---------------------------------------------------------------------
   DATOS DEL INFORME
   Fuente: Informe Proyecto Colaborativo-Integral, 11mo B (24/08/2026),
   a partir de RAND Corporation / JAMA Pediatrics, N = 1.009.

   OJO: el informe no lista las frecuencias por clase en el texto; se
   reconstruyeron a partir de las Figuras 2 y 3. Si tenés los valores
   exactos, corregí este arreglo y todo el sitio se actualiza solo.
   --------------------------------------------------------------------- */
var N_TOTAL = 1009;
var CLASSES = [
  { lo:12, hi:14, mark:13, f:305 },
  { lo:14, hi:16, mark:15, f:166 },
  { lo:16, hi:18, mark:17, f:171 },
  { lo:18, hi:20, mark:19, f:185 },
  { lo:20, hi:22, mark:21, f:182 }
];

/* =====================================================================
   1. Sistema de aparición progresiva
   ===================================================================== */
var plan = [
  {sel:'.mark', base:0},
  {sel:'.page-head .eyebrow', base:.10},
  {sel:'.page-head h1', base:.18},
  {sel:'.page-head .lead', base:.28},
  {sel:'.hero > .eyebrow', base:.12},
  {sel:'.hero h1', base:.20},
  {sel:'.hero .lead', base:.30},
  {sel:'.pulse-wrap', base:.42},
  {sel:'.sec-num', base:0},
  {sel:'section h2', base:.08},
  {sel:'.sec-intro', base:.18},
  {sel:'.stat', base:.18, step:.12},
  {sel:'.duel', base:.24},
  {sel:'.duel-card > *', base:.36, step:.07},
  {sel:'.alert-box', base:.16, cls:'reveal-line'},
  {sel:'.alert-list li', base:.26, step:.12},
  {sel:'blockquote', base:.46},
  {sel:'.chart-box', base:.18},
  {sel:'.lens-stage', base:.18},
  {sel:'.lens-controls', base:.28},
  {sel:'.table-scroll', base:.18},
  {sel:'.chat', base:.18},
  {sel:'.checklist li', base:.12, step:.07},
  {sel:'.cards .card', base:.14, step:.10},
  {sel:'.rx', base:.16},
  {sel:'.rx-head', base:.28, cls:'reveal-line'},
  {sel:'.rx-item', base:.40, step:.12},
  {sel:'.obj-list li', base:.14, step:.09},
  {sel:'.author', base:.14, step:.06},
  {sel:'.refs-list li', base:0, step:.03},
  {sel:'.closing', base:.20},
  {sel:'.cta', base:.14},
  {sel:'.disclaimer', base:.10},
  {sel:'.site-foot p', base:0, step:.10},

  /* Capturas genéricas: cualquier párrafo, subtítulo o lista suelta dentro de una
     sección que no haya reclamado ninguna regla anterior. Sin escalonado, para que
     un bloque largo no acumule retrasos absurdos. */
  {sel:'section > p', base:.12},
  {sel:'section > h3', base:.10},
  {sel:'section > ul', base:.14},
  {sel:'section > ol', base:.14},
  {sel:'section > div', base:.14},
  {sel:'.page-head > p', base:.30}
];

var targets = [];
plan.forEach(function(p){
  $$(p.sel).forEach(function(el, i){
    if (el.dataset.revealed) return;
    el.dataset.revealed = '1';
    el.classList.add(p.cls || 'reveal');
    el.style.setProperty('--rd', ((p.base||0) + (p.step||0)*i).toFixed(2) + 's');
    targets.push(el);
  });
});

function show(el){
  el.classList.add('is-visible');
  if (el === pulseWrap) setEcgRunning(true);
  if (el.classList.contains('stat')) countUp(el);
  if (el.classList.contains('chart-box')) drawChartIn(el);

  /* Red de seguridad: si la pestaña estaba en segundo plano cuando se disparó
     la aparición, la transición puede quedarse congelada en opacidad 0 y el
     contenido no se vería nunca. Los temporizadores sí corren, así que pasado
     el tiempo de la transición se fija el estado final por las malas. */
  if (!reduce){
    var d = (parseFloat(el.style.getPropertyValue('--rd')) || 0) * 1000;
    setTimeout(function(){ el.classList.add('reveal-done'); }, d + 1200);
  }
}

/* =====================================================================
   2. ECG — el punto es la punta del lápiz.
   Su posición se lee del propio stroke-dashoffset del trazo, así que
   la línea siempre sale del punto y no pueden desincronizarse.
   ===================================================================== */
var pulseWrap = $('.pulse-wrap');
var livePath  = $('.ecg-live');
var trackPath = $('#ecgTrack');
var ecgDot    = $('.ecg-dot');
var SEG = 200, SPAN = 1000, FADE = 120;
var trackLen = trackPath ? trackPath.getTotalLength() : 0;
var ecgRunning = false;

function ecgFrame(){
  if (!ecgRunning) return;
  var off  = parseFloat(getComputedStyle(livePath).strokeDashoffset) || 0;
  var head = SEG - off;
  if (head <= 0 || head > SPAN + FADE) {
    ecgDot.setAttribute('opacity', '0');
  } else {
    var pt = trackPath.getPointAtLength(Math.min(head, SPAN) / SPAN * trackLen);
    ecgDot.setAttribute('transform', 'translate(' + pt.x.toFixed(2) + ',' + pt.y.toFixed(2) + ')');
    ecgDot.setAttribute('opacity', head <= SPAN ? '1' : ((SPAN + FADE - head) / FADE).toFixed(3));
  }
  requestAnimationFrame(ecgFrame);
}
function setEcgRunning(on){
  if (reduce || !livePath || on === ecgRunning) return;
  ecgRunning = on;
  if (on) requestAnimationFrame(ecgFrame);
  else ecgDot.setAttribute('opacity', '0');
}
if (!reduce && pulseWrap && 'IntersectionObserver' in window) {
  new IntersectionObserver(function(e){ setEcgRunning(e[0].isIntersecting); }).observe(pulseWrap);
}

/* Los grupos binarios reciben datos nuevos justo al encenderse */
function randomBits(n){
  var s = ''; for (var i=0;i<n;i++) s += (Math.random()<0.5 ? '0' : '1'); return s;
}
$$('.bit').forEach(function(t){
  function refresh(){ t.textContent = randomBits(t.textContent.length || 5); }
  t.addEventListener('animationstart', refresh);
  t.addEventListener('animationiteration', refresh);
});

/* =====================================================================
   3. Contadores
   ===================================================================== */
function countUp(stat){
  var el = $('[data-count]', stat);
  if (!el || el.dataset.done) return;
  el.dataset.done = '1';
  var target  = parseFloat(el.dataset.count);
  var dec     = parseInt(el.dataset.decimals || '0', 10);
  var suffix  = el.dataset.suffix || '';
  var fmt = function(v){ return v.toFixed(dec).replace('.', ',') + suffix; };
  if (reduce) { el.textContent = fmt(target); return; }
  var dur = 1300, t0 = null;
  function step(ts){
    if (t0 === null) t0 = ts;
    var p = Math.min(1, (ts - t0) / dur);
    var eased = 1 - Math.pow(1 - p, 3);
    el.textContent = fmt(target * eased);
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* =====================================================================
   4. Gráficos (SVG generado a mano, sin librerías)
   ===================================================================== */
var SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs){
  var e = document.createElementNS(SVGNS, tag);
  for (var k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) e.setAttribute(k, attrs[k]);
  return e;
}
function miles(v){ return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function drawChartIn(box){
  if (box.dataset.drawn) return;
  var kind = box.dataset.chart;
  if (!kind) return;
  box.dataset.drawn = '1';
  if (kind === 'donut')  drawDonut(box);
  if (kind === 'ages')   drawAges(box);
  if (kind === 'scales') drawScales(box);
  if (kind === 'dots')   drawDots(box);
  if (kind === 'bias')   drawBias(box);
}

/* Redibuja un gráfico cuando se cruza el punto de quiebre, para poder
   usar una disposición vertical (y texto legible) en pantallas chicas. */
function responsive(box, render){
  var mq = window.matchMedia('(max-width:680px)');
  var host = $('.chart-canvas', box);
  var cur = null;
  function go(){
    if (mq.matches === cur) return;
    cur = mq.matches;
    while (host.firstChild) host.removeChild(host.firstChild);
    render(host, cur);
  }
  go();
  if (mq.addEventListener) mq.addEventListener('change', go);
  else if (mq.addListener) mq.addListener(go);
}

/* --- Tres escalas: macro, meso, micro --- */
var SCALE_RINGS = [
  {k:'MACRO', who:'OMS · 2024',         what:'Escala global',    color:'var(--teal)'},
  {k:'MESO',  who:'CEPAL / BID · 2024', what:'Centroamérica',    color:'var(--gold)'},
  {k:'MICRO', who:'Nicaragua',          what:'Nuestro contexto', color:'var(--pulse)'}
];

function drawScales(box){ responsive(box, renderScales); }

function renderScales(host, narrow){
  var RS = narrow ? [132,86,43] : [158,104,52];
  var W  = narrow ? 330 : 620;
  var H  = narrow ? 470 : 380;
  var cx = narrow ? 165 : 185;
  var cy = narrow ? 145 : 190;
  var svg = svgEl('svg', {viewBox:'0 0 '+W+' '+H, role:'img',
    'aria-label':'Círculos concéntricos: la escala global de la OMS contiene a Centroamérica según CEPAL y BID, y esta a Nicaragua'});

  SCALE_RINGS.forEach(function(R, i){
    var r = RS[i];
    var g = svgEl('g', {class:'ring'});
    var c = svgEl('circle', {cx:cx, cy:cy, r:r, fill:R.color, 'fill-opacity':0.05,
      stroke:R.color, 'stroke-width':1.6, 'stroke-opacity':0.75});
    g.appendChild(c);

    if (narrow){
      /* etiquetas apiladas debajo: en un teléfono no hay ancho para ponerlas al lado */
      var y = 320 + i*50;
      g.appendChild(svgEl('rect', {x:4, y:y-11, width:12, height:12, rx:3, fill:R.color}));
      var k = svgEl('text', {x:26, y:y, 'font-family':'Space Mono, ui-monospace, monospace',
        'font-size':'13', 'letter-spacing':'.07em', fill:R.color});
      k.textContent = R.k + ' · ' + R.who;
      g.appendChild(k);
      var d = svgEl('text', {x:26, y:y+19, 'font-family':'Karla, sans-serif',
        'font-size':'14', fill:'var(--muted)'});
      d.textContent = R.what;
      g.appendChild(d);
    } else {
      var ly = [70,160,232][i];
      var dy = ly - cy;
      var lx = cx + Math.sqrt(Math.max(1, r*r - dy*dy));
      g.appendChild(svgEl('line', {x1:lx.toFixed(1), y1:ly, x2:392, y2:ly,
        stroke:R.color, 'stroke-width':1, 'stroke-opacity':.45, 'stroke-dasharray':'3 3'}));
      var k2 = svgEl('text', {x:400, y:ly-6, 'font-family':'Space Mono, ui-monospace, monospace',
        'font-size':'10.5', 'letter-spacing':'.1em', fill:R.color});
      k2.textContent = R.k + ' · ' + R.who;
      g.appendChild(k2);
      var d2 = svgEl('text', {x:400, y:ly+14, 'font-family':'Karla, sans-serif',
        'font-size':'13', fill:'var(--muted)'});
      d2.textContent = R.what;
      g.appendChild(d2);
    }

    svg.appendChild(g);

    if (!reduce){
      var len = 2*Math.PI*r;
      c.style.strokeDasharray = len;
      c.style.strokeDashoffset = len;
      g.style.opacity = 0;
      setTimeout(function(){
        g.style.transition = 'opacity .5s ease';
        g.style.opacity = 1;
        c.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.22,.61,.36,1)';
        c.style.strokeDashoffset = 0;
      }, 80 + i*260);
    }
  });
  host.appendChild(svg);
}

/* --- 1.009 puntos: uno por persona de la muestra --- */
function drawDots(box){
  var host  = $('.chart-canvas', box);
  var COLS=45, GAP=12.6, R=4.3, PAD=7;
  var rows  = Math.ceil(N_TOTAL/COLS);
  var W = PAD*2 + (COLS-1)*GAP, H = PAD*2 + (rows-1)*GAP;
  var used = 182;

  /* reparto estable (semilla fija) para que los 182 se vean repartidos, no en bloque */
  var seed = 20260824, rnd = function(){ seed = (seed*1103515245 + 12345) & 0x7fffffff; return seed/0x7fffffff; };
  var idx = [], i;
  for (i=0;i<N_TOTAL;i++) idx.push(i);
  for (i=N_TOTAL-1;i>0;i--){ var j = Math.floor(rnd()*(i+1)); var t=idx[i]; idx[i]=idx[j]; idx[j]=t; }
  var picked = {};
  for (i=0;i<used;i++) picked[idx[i]] = true;

  var svg = svgEl('svg', {viewBox:'0 0 '+W.toFixed(1)+' '+H.toFixed(1), role:'img',
    'aria-label':'Cuadrícula de 1.009 puntos, uno por participante; 182 están marcados: los que usan IA para consultas de salud'});

  for (i=0;i<N_TOTAL;i++){
    var c = svgEl('circle', {
      cx:(PAD + (i%COLS)*GAP).toFixed(1),
      cy:(PAD + Math.floor(i/COLS)*GAP).toFixed(1),
      r:R, fill: picked[i] ? 'var(--pulse)' : 'var(--ink)',
      'fill-opacity': reduce ? (picked[i] ? 1 : .2) : 0
    });
    if (picked[i]) c.setAttribute('class','dot-on');
    svg.appendChild(c);
    if (!reduce){
      (function(el, on, k){
        setTimeout(function(){
          el.style.transition = 'fill-opacity .45s ease';
          el.setAttribute('fill-opacity', on ? 1 : .2);
        }, on ? 700 + (k%COLS)*7 : 40 + Math.floor(k/COLS)*22);
      })(c, picked[i], i);
    }
  }
  host.appendChild(svg);
}

/* --- Cómo el sesgo atraviesa el sistema sin corregirse --- */
var SKEW = [1, .34, .22, .16];

function drawBias(box){ responsive(box, renderBias); }

function renderBias(host, narrow){
  var svg = svgEl('svg', {viewBox: narrow ? '0 0 300 470' : '26 40 598 145', role:'img',
    'aria-label':'Esquema: una distribución desigual de datos entra al modelo y sale igual de desigual en las recomendaciones'});

  function hist(x, y, scale){
    SKEW.forEach(function(h, i){
      var bh = h*scale;
      svg.appendChild(svgEl('rect', {x:x+i*19, y:y+scale-bh, width:14, height:bh, rx:2,
        fill:'#A64435', 'fill-opacity': 0.35 + h*0.5}));
    });
  }
  function txt(x, y, str, opts){
    var t = svgEl('text', {x:x, y:y, 'text-anchor': opts.a || 'middle',
      'font-family': opts.mono ? 'Space Mono, ui-monospace, monospace' : 'Karla, sans-serif',
      'font-size': opts.s, fill: opts.f || 'var(--muted)',
      'letter-spacing': opts.mono ? '.09em' : null,
      'font-style': opts.i ? 'italic' : null});
    t.textContent = str; svg.appendChild(t); return t;
  }
  function arrow(x1,y1,x2,y2,vertical){
    svg.appendChild(svgEl('line', {x1:x1, y1:y1, x2:x2, y2:y2,
      stroke:'var(--pulse)', 'stroke-width':1.8, 'stroke-opacity':.55, class:'flow-line'}));
    var head = vertical
      ? 'M'+(x2-4)+','+(y2-7)+' L'+x2+','+y2+' L'+(x2+4)+','+(y2-7)
      : 'M'+(x2-7)+','+(y2-4)+' L'+x2+','+y2+' L'+(x2-7)+','+(y2+4);
    svg.appendChild(svgEl('path', {d:head, fill:'none', stroke:'var(--pulse)',
      'stroke-width':1.8, 'stroke-opacity':.55}));
  }
  function modelBox(x,y,w,h,cx){
    svg.appendChild(svgEl('rect', {x:x, y:y, width:w, height:h, rx:4,
      fill:'var(--card)', stroke:'var(--line-strong)', 'stroke-width':1.4}));
    var t = svgEl('text', {x:cx, y:y+h/2-2, 'text-anchor':'middle',
      'font-family':'Fraunces, Georgia, serif', 'font-size':'15', 'font-weight':'600', fill:'var(--ink)'});
    t.textContent = 'Modelo'; svg.appendChild(t);
    txt(cx, y+h/2+18, 'BUSCA PATRONES', {s:'9.5', mono:true});
  }

  if (narrow){
    /* Apilado en vertical: en horizontal el texto quedaría a 5 px en un teléfono. */
    txt(150, 26, 'DATOS', {s:'12', mono:true});
    hist(114, 38, 64);
    txt(150, 128, 'Entrada desigual', {s:'14', f:'var(--ink)'});
    arrow(150, 146, 150, 182, true);
    modelBox(85, 196, 130, 76, 150);
    arrow(150, 288, 150, 324, true);
    txt(150, 348, 'RECOMENDACIONES', {s:'12', mono:true});
    hist(114, 360, 64);
    txt(150, 450, 'Salida igual de desigual', {s:'14', f:'var(--ink)'});
  } else {
    txt(86, 58, 'DATOS', {s:'10.5', mono:true});
    hist(52, 68, 64);
    txt(86, 154, 'Entrada desigual', {s:'13', f:'var(--ink)'});
    arrow(172, 100, 281, 100);
    modelBox(285, 62, 130, 76, 350);
    arrow(419, 100, 494, 100);
    txt(532, 58, 'RECOMENDACIONES', {s:'10.5', mono:true});
    hist(498, 68, 64);
    txt(532, 154, 'Salida igual de desigual', {s:'13', f:'var(--ink)'});
  }
  host.appendChild(svg);
}

/* =====================================================================
   5. Simulador óptico — la IA como lente mediadora
   La geometría se recalcula según el ancho: en un teléfono un diagrama
   800x380 quedaría en una franja de 150 px, así que se usa una versión
   más compacta que ocupa el mismo ancho pero es bastante más alta.
   ===================================================================== */
(function lens(){
  var stage = $('#lens-stage');
  if (!stage) return;
  var slider  = $('#lens-quality');
  var verdict = $('#lens-verdict');
  var explain = $('#lens-explain');

  var SPECTRUM=[
    ['#8B6BD9','violeta'],['#5B8DEF','azul'],['#3FB6C4','cian'],
    ['#5FB45F','verde'],['#E2C044','amarillo'],['#E08B3C','naranja'],['#D65A4A','rojo']
  ];
  var CREAM='#F3F0E4';

  var LEVELS=[
    {upTo:20, v:'Aberración cromática severa',
     e:'La lente no logra reunir la luz. Cada “color” —cada cuerpo real— se enfoca en un punto distinto: el algoritmo entrega dietas y rutinas construidas sobre un promedio que no corresponde a nadie en concreto.'},
    {upTo:45, v:'Aberración marcada',
     e:'El sesgo sigue dispersando el enfoque. Las recomendaciones aciertan con quienes se parecen a los datos de entrenamiento y fallan con el resto: es aquí donde aparece el sesgo de género que documenta la UNESCO (2022).'},
    {upTo:72, v:'Aberración leve',
     e:'La dispersión se reduce, pero el foco todavía no es único. Las respuestas sirven como orientación general y siguen necesitando la validación de un profesional de la salud.'},
    {upTo:92, v:'Enfoque casi corregido',
     e:'Con datos diversos y auditados, los rayos casi convergen. La IA se acerca a lo que debe ser: un apoyo que respeta la variabilidad biológica de cada persona.'},
    {upTo:101, v:'Punto focal único',
     e:'Toda la luz converge en un solo punto. Es el ideal del informe: una recomendación precisa, personalizada y segura, donde coinciden la evidencia médica y la realidad concreta de cada joven.'}
  ];

  var narrowQuery = window.matchMedia('(max-width:680px)');
  var G, svg, band, rayGroups, focLabel, focSub, built = null;

  function geometry(narrow){
    return narrow
      ? {W:500, H:380, AXIS:190, SRC:16, LENS:190, F0:390, SPREAD:140,
         HEIGHTS:[-84,-56,-28,28,56,84],
         lensPath:'M190,84 Q216,190 190,296 Q164,190 190,84 Z', lensLabelX:152}
      : {W:800, H:380, AXIS:190, SRC:30, LENS:330, F0:610, SPREAD:210,
         HEIGHTS:[-96,-64,-32,32,64,96],
         lensPath:'M330,74 Q362,190 330,306 Q298,190 330,74 Z', lensLabelX:292};
  }

  function txt(x,y,str,o){
    var t = svgEl('text',{x:x,y:y,class:'lens-label',
      'font-family':'Space Mono, ui-monospace, monospace','font-size':'11',
      fill:CREAM,'fill-opacity':o||.62,'letter-spacing':'.06em'});
    t.textContent = str; svg.appendChild(t); return t;
  }

  function build(narrow){
    G = geometry(narrow);
    while (stage.firstChild) stage.removeChild(stage.firstChild);

    svg = svgEl('svg', {viewBox:'0 0 '+G.W+' '+G.H, role:'img',
      'aria-label':'Diagrama de rayos: la luz blanca atraviesa una lente que representa el algoritmo y se dispersa según la calidad de los datos'});

    svg.appendChild(svgEl('line',{x1:G.SRC, x2:G.W-14, y1:G.AXIS, y2:G.AXIS,
      stroke:'rgba(243,240,228,.22)', 'stroke-dasharray':'3 5'}));

    G.HEIGHTS.forEach(function(h){
      svg.appendChild(svgEl('line',{x1:G.SRC, x2:G.LENS, y1:G.AXIS+h, y2:G.AXIS+h,
        stroke:CREAM, 'stroke-width':1.6, 'stroke-opacity':.85}));
    });

    svg.appendChild(svgEl('path',{d:G.lensPath,
      fill:'rgba(93,150,220,.16)', stroke:'rgba(200,220,255,.55)', 'stroke-width':1.4}));

    band = svgEl('rect',{y:G.AXIS-26, height:52, rx:3, fill:'rgba(190,78,62,.16)',
      stroke:'rgba(190,78,62,.5)', 'stroke-width':1, 'stroke-dasharray':'3 3'});

    rayGroups = SPECTRUM.map(function(){
      var g = svgEl('g',{});
      G.HEIGHTS.forEach(function(){ g.appendChild(svgEl('line',{'stroke-width':1.5,'stroke-opacity':.9})); });
      g.appendChild(svgEl('circle',{r:3.5, cy:G.AXIS}));
      svg.appendChild(g);
      return g;
    });
    svg.appendChild(band);          /* encima de los rayos, para que se lea */

    txt(G.SRC, 56, 'LUZ BLANCA');
    txt(G.SRC, 78, 'diversidad real de los cuerpos', .42);
    txt(G.lensLabelX, 336, 'LENTE = ALGORITMO');
    focLabel = txt(G.F0-52, G.AXIS-70, 'PUNTO FOCAL');
    focSub   = txt(G.F0-52, G.AXIS-48, 'recomendación segura', .42);

    stage.appendChild(svg);
    built = narrow;
    update();
  }

  function lerp(a,b,t){ return a+(b-a)*t; }
  function mixHex(h1,h2,t){
    var parse=function(h){return [parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)];};
    var a=parse(h1), b=parse(h2);
    return '#'+[0,1,2].map(function(i){
      return Math.round(lerp(a[i],b[i],t)).toString(16).padStart(2,'0');
    }).join('');
  }

  function update(){
    var quality = parseFloat(slider.value);
    var bias    = 1 - quality/100;
    var spread  = G.SPREAD * bias * bias;      /* cae rápido al mejorar los datos */
    var n = SPECTRUM.length;
    var minF=1e9, maxF=-1e9, xEnd = G.W-14;

    rayGroups.forEach(function(g,ci){
      var offset = n>1 ? (ci/(n-1) - 0.5) : 0;
      var fx = G.F0 + spread*offset;
      minF=Math.min(minF,fx); maxF=Math.max(maxF,fx);
      var col = mixHex(CREAM, SPECTRUM[ci][0], Math.min(1, bias*2.2));
      var lines = g.children;
      G.HEIGHTS.forEach(function(h,i){
        var y0 = G.AXIS+h;
        var slope = (G.AXIS - y0)/(fx - G.LENS);
        var ln = lines[i];
        ln.setAttribute('x1',G.LENS); ln.setAttribute('y1',y0);
        ln.setAttribute('x2',xEnd);   ln.setAttribute('y2',(y0 + slope*(xEnd-G.LENS)).toFixed(1));
        ln.setAttribute('stroke',col);
        ln.setAttribute('stroke-opacity', bias<0.04 ? 0.5 : 0.85);
      });
      var dotEl = lines[G.HEIGHTS.length];
      dotEl.setAttribute('cx', fx.toFixed(1));
      dotEl.setAttribute('fill', col);
      dotEl.setAttribute('fill-opacity', bias<0.04 ? 0.55 : 1);
    });

    var w = Math.max(6, maxF-minF);
    band.setAttribute('x', (minF-3).toFixed(1));
    band.setAttribute('width', (w+6).toFixed(1));
    band.setAttribute('stroke', bias<0.08 ? 'rgba(58,118,107,.75)' : 'rgba(190,78,62,.5)');
    band.setAttribute('fill',   bias<0.08 ? 'rgba(58,118,107,.16)' : 'rgba(190,78,62,.16)');
    focLabel.textContent = bias<0.08 ? 'PUNTO FOCAL ÚNICO' : 'ABERRACIÓN CROMÁTICA';
    focSub.textContent   = bias<0.08 ? 'recomendación precisa y segura' : 'recomendaciones desenfocadas';

    /* medimos el texto real para que la etiqueta nunca se salga del cuadro */
    var wide = 0;
    try { wide = Math.max(focLabel.getComputedTextLength(), focSub.getComputedTextLength()); } catch(e){}
    var lx = Math.min(minF, (G.W - 14) - wide);
    focLabel.setAttribute('x', lx.toFixed(1));
    focSub.setAttribute('x',   lx.toFixed(1));

    var lvl = LEVELS.find(function(l){ return quality < l.upTo; }) || LEVELS[LEVELS.length-1];
    verdict.textContent = lvl.v;
    verdict.style.color = bias<0.08 ? 'var(--teal)' : (bias>0.6 ? 'var(--pulse)' : 'var(--gold)');
    explain.textContent = lvl.e;
    slider.setAttribute('aria-valuetext', quality + ' por ciento — ' + lvl.v);
  }

  slider.addEventListener('input', function(){ update(); });
  build(narrowQuery.matches);
  var onChange = function(){ if (narrowQuery.matches !== built) build(narrowQuery.matches); };
  if (narrowQuery.addEventListener) narrowQuery.addEventListener('change', onChange);
  else if (narrowQuery.addListener) narrowQuery.addListener(onChange);
})();

/* =====================================================================
   6. Ejercicio: detectar señales de alerta
   ===================================================================== */
(function flags(){
  var chat = $('#redflags');
  if (!chat) return;
  var out   = $('#flag-list');
  var score = $('#flag-score');
  var btns  = $$('.flag', chat);
  var total = btns.length, found = 0;

  function tally(){
    score.textContent = 'Señales encontradas: ' + found + ' de ' + total;
    if (found === total){
      score.textContent += ' — las encontraste todas.';
      score.style.color = 'var(--teal)';
    }
  }
  btns.forEach(function(b){
    b.addEventListener('click', function(){
      if (b.classList.contains('found')) return;
      b.classList.add('found');
      b.setAttribute('aria-pressed','true');
      found++;
      var li = document.createElement('li');
      var st = document.createElement('strong'); st.textContent = b.dataset.title;
      var sp = document.createElement('span');   sp.textContent = b.dataset.why;
      li.appendChild(st); li.appendChild(sp);
      out.appendChild(li);
      tally();
    });
  });
  tally();
})();

/* =====================================================================
   7. Checklist con memoria local
   ===================================================================== */
(function checklist(){
  var list = $('#checklist');
  if (!list) return;
  var boxes = $$('input[type=checkbox]', list);
  var out = $('#check-progress');
  var KEY = 'iasalud.checklist.v1';
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch(e){ saved = {}; }

  function sync(){
    var done = boxes.filter(function(b){ return b.checked; }).length;
    out.textContent = done + ' de ' + boxes.length + ' hábitos marcados';
    var store = {};
    boxes.forEach(function(b){ store[b.id] = b.checked; });
    try { localStorage.setItem(KEY, JSON.stringify(store)); } catch(e){}
  }
  boxes.forEach(function(b){
    if (saved[b.id]) b.checked = true;
    b.addEventListener('change', sync);
  });
  sync();
})();

/* =====================================================================
   8. Navegación desplazable: avisar de que hay más páginas
   ===================================================================== */
(function navScroll(){
  var wrap = $('.nav-wrap'), nav = $('.nav');
  if (!wrap || !nav) return;

  function update(){
    var max = nav.scrollWidth - nav.clientWidth;
    wrap.classList.toggle('can-left',  nav.scrollLeft > 4);
    wrap.classList.toggle('can-right', nav.scrollLeft < max - 4);
  }
  nav.addEventListener('scroll', update, {passive:true});
  window.addEventListener('resize', update);

  /* dejar la página actual a la vista: así se ve que la lista continúa */
  var cur = $('[aria-current="page"]', nav);
  if (cur){
    var prev = nav.style.scrollBehavior;
    nav.style.scrollBehavior = 'auto';
    nav.scrollLeft = Math.max(0, cur.offsetLeft - 20);
    nav.style.scrollBehavior = prev;
  }
  update();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
})();

/* =====================================================================
   9. Progreso de lectura + cabecera compacta
   ===================================================================== */
(function scrollbits(){
  var bar  = $('.progress span');
  var head = $('.site-head');
  if (!bar && !head) return;
  var queued = false;
  function onScroll(){
    var doc = document.documentElement;
    var max = doc.scrollHeight - doc.clientHeight;
    var top = window.pageYOffset || doc.scrollTop;
    if (bar)  bar.style.transform = 'scaleX(' + (max>0 ? Math.min(1, top/max) : 0) + ')';
    if (head) head.classList.toggle('is-stuck', top > 10);
    queued = false;
  }
  window.addEventListener('scroll', function(){
    if (!queued){ queued = true; requestAnimationFrame(onScroll); }
  }, {passive:true});
  onScroll();
})();

/* =====================================================================
   10. Observador
   ===================================================================== */
if (reduce || !('IntersectionObserver' in window)) {
  targets.forEach(show);
} else {
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      /* Si el elemento ya quedó por encima de la ventana (enlace con ancla,
         recarga a media página, salto del navegador) nunca va a intersecar:
         se muestra en el acto para que no quede invisible para siempre. */
      if (!en.isIntersecting && en.boundingClientRect.bottom > 0) return;
      show(en.target);
      io.unobserve(en.target);
    });
  }, {threshold:0.12, rootMargin:'0px 0px -6% 0px'});
  targets.forEach(function(el){ io.observe(el); });

  /* Lo que ya está en pantalla al cargar no espera al observador: se muestra
     de una. El observador puede tardar en entregar la primera notificación
     (por ejemplo si la pestaña abrió en segundo plano) y la portada no puede
     depender de eso: quedaría en blanco. */
  var revealInView = function(){
    var vh = window.innerHeight || document.documentElement.clientHeight;
    targets.forEach(function(el){
      if (el.classList.contains('is-visible')) return;
      if (el.getBoundingClientRect().top < vh){ show(el); io.unobserve(el); }
    });
  };
  revealInView();
  window.addEventListener('load', revealInView);   /* por si las fuentes mueven el diseño */
}

})();
