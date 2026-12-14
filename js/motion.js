/* Capa de movimiento e interacción. Todo es opcional: si algo falla, el sitio funciona igual. */
(function(){
  'use strict';
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fino = window.matchMedia && window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var movil = window.matchMedia && window.matchMedia('(max-width:760px)').matches;
  var raf = window.requestAnimationFrame.bind(window);
  if(!reduce){ document.documentElement.classList.add('js-motion'); }

  function ready(fn){ if(document.readyState !== 'loading'){ fn(); } else { document.addEventListener('DOMContentLoaded', fn); } }

  ready(function(){
    var nav = document.getElementById('siteNav');

    /* ---------- barra de progreso ---------- */
    var sp = document.createElement('div'); sp.className = 'sp'; sp.setAttribute('aria-hidden', 'true'); document.body.appendChild(sp);

    /* ---------- barra de acciones en celular ---------- */
    var dock = document.createElement('nav'); dock.className = 'dock'; dock.setAttribute('aria-label', 'Acciones rápidas');
    var pagina = location.pathname.replace(/\/$/, '').split('/').pop().replace('.html', '');
    function item(href, texto, svg, id, extra){
      return '<a href="' + href + '"' + (pagina === id ? ' class="on" aria-current="page"' : '') + '><span class="' + (extra || '') + '">' + svg + '</span>' + texto + '</a>';
    }
    var S = function(d){ return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
    dock.innerHTML =
      item('index.html', 'Inicio', S('<path d="M3 11.5 12 4l9 7.5"/><path d="M5 10v10h14V10"/>'), 'index') +
      item('en-vivo.html', 'En vivo', S('<rect x="3" y="6" width="18" height="12" rx="3"/><path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor"/>'), 'en-vivo', 'live-dot') +
      item('oracion.html', 'Oración', S('<path d="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"/>'), 'oracion') +
      item('grupos.html#sedes', 'Visítanos', S('<path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'), 'visitanos');
    document.body.appendChild(dock);

    /* ---------- scroll: progreso, dock, nav, hero ---------- */
    var hero = document.querySelector('.hero');
    var heroInner = document.querySelector('.hero .hero-inner');
    var last = 0, ticking = false;
    function onScroll(){
      var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
      sp.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0) + ')';
      dock.classList.toggle('show', y > 260);
      if(nav && movil && !document.body.classList.contains('nav-open')){
        nav.classList.toggle('hide', y > last + 6 && y > 140);
        if(y < last - 6 || y < 80){ nav.classList.remove('hide'); }
      }
      last = y;
      if(!reduce && heroInner && y < window.innerHeight){
        var p = y / window.innerHeight;
        heroInner.style.transform = 'translate3d(0,' + (y * 0.12).toFixed(1) + 'px,0)';
        heroInner.style.opacity = String(Math.max(0, 1 - p * 1.25));
      }
      ticking = false;
    }
    window.addEventListener('scroll', function(){ if(!ticking){ ticking = true; raf(onScroll); } }, {passive:true});
    onScroll();

    if(reduce){ return; }

    /* ---------- títulos palabra por palabra ---------- */
    document.querySelectorAll('.hero h1, .page-header h1').forEach(function(h){
      if(h.dataset.split){ return; }
      var texto = h.textContent.trim().replace(/\s+/g, ' ');
      h.setAttribute('aria-label', texto); h.dataset.split = '1';
      h.textContent = '';
      texto.split(' ').forEach(function(pal, i, arr){
        var w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
        var s = document.createElement('span'); s.textContent = pal; s.style.setProperty('--i', i);
        w.appendChild(s); h.appendChild(w);
        if(i < arr.length - 1){ h.appendChild(document.createTextNode(' ')); }
      });
    });

    /* ---------- portada: puntos de luz + brillo + parallax ---------- */
    if(hero){
      var cv = document.createElement('canvas'); cv.className = 'luz'; cv.setAttribute('aria-hidden', 'true');
      var ov = hero.querySelector('.media-overlay');
      (ov && ov.nextSibling) ? hero.insertBefore(cv, ov.nextSibling) : hero.appendChild(cv);
      var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
      var N = movil ? 22 : 46, ps = [], corriendo = false, visible = true;
      var sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
      var sc = sprite.getContext('2d'), g = sc.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(190,225,255,1)'); g.addColorStop(.25, 'rgba(120,190,255,.55)'); g.addColorStop(1, 'rgba(63,160,255,0)');
      sc.fillStyle = g; sc.fillRect(0, 0, 64, 64);
      function medir(){ W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
      function nueva(inicio){
        return { x: Math.random() * W, y: inicio ? Math.random() * H : H + 20, r: 4 + Math.random() * 12,
                 v: 8 + Math.random() * 22, a: .15 + Math.random() * .5, f: Math.random() * 6.28, s: .3 + Math.random() * .6 };
      }
      medir(); for(var i = 0; i < N; i++){ ps.push(nueva(true)); }
      var t0 = performance.now();
      function frame(t){
        if(!corriendo){ return; }
        var dt = Math.min(.05, (t - t0) / 1000); t0 = t;
        ctx.clearRect(0, 0, W, H);
        for(var i = 0; i < ps.length; i++){
          var p = ps[i]; p.y -= p.v * dt; p.f += p.s * dt; p.x += Math.sin(p.f) * 10 * dt;
          if(p.y < -20){ ps[i] = p = nueva(false); }
          var fade = Math.min(1, p.y / (H * .25), (H - p.y) / 60 + .2);
          ctx.globalAlpha = Math.max(0, p.a * fade * (.7 + .3 * Math.sin(p.f * 2)));
          ctx.drawImage(sprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
        }
        raf(frame);
      }
      function iniciar(){ if(!corriendo && visible && !document.hidden){ corriendo = true; t0 = performance.now(); raf(frame); } }
      function parar(){ corriendo = false; }
      new IntersectionObserver(function(e){ visible = e[0].isIntersecting; visible ? iniciar() : parar(); }).observe(hero);
      document.addEventListener('visibilitychange', function(){ document.hidden ? parar() : iniciar(); });
      window.addEventListener('resize', function(){ medir(); }, {passive:true});
      iniciar();

      if(fino){
        var glow = document.createElement('div'); glow.className = 'hero-glow'; glow.setAttribute('aria-hidden', 'true'); hero.appendChild(glow);
        var bg = hero.querySelector('.media-bg'), px = 0, py = 0, pend = false;
        hero.addEventListener('pointermove', function(e){
          var r = hero.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5;
          glow.style.setProperty('--gx', (e.clientX - r.left) + 'px'); glow.style.setProperty('--gy', (e.clientY - r.top) + 'px');
          if(!pend){ pend = true; raf(function(){ if(bg){ bg.style.transform = 'translate3d(' + (px * -18).toFixed(1) + 'px,' + (py * -12).toFixed(1) + 'px,0)'; } pend = false; }); }
        }, {passive:true});
      }
    }

    /* ---------- fotos que se descubren ---------- */
    var ioImg = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); ioImg.unobserve(e.target); } });
    }, {threshold:.12, rootMargin:'0px 0px -40px 0px'});
    function escanear(){
      document.querySelectorAll('.photo-frame, .gp-photo, .evento-photo, .gallery-item, .areas-photo-grid .area-photo-card, .books-grid .book-card').forEach(function(el){
        if(el.dataset.mv){ return; } el.dataset.mv = '1';
        if(!el.querySelector('img')){ return; }
        var r = el.getBoundingClientRect();
        if(r.top < window.innerHeight * .9 && r.bottom > 0){ return; }   // ya visibles: no ocultar
        el.classList.add('img-pre'); ioImg.observe(el);
      });
      if(fino){ prepararTilt(); }
      prepararMagnetico();
    }

    /* ---------- tarjetas con inclinación ---------- */
    function prepararTilt(){
      document.querySelectorAll('.gp-card, .book-card, .hi-card, .sede-card, .mv-card, .area-photo-card, .reassure-item, .verse-card').forEach(function(c){
        if(c.dataset.tilt){ return; } c.dataset.tilt = '1'; c.classList.add('tilt');
        c.addEventListener('pointermove', function(e){
          if(c.hasAttribute('open')){ return; }
          var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
          c.style.transition = 'transform .12s ease-out, box-shadow .35s ease';
          c.style.transform = 'perspective(900px) rotateX(' + (y * -5).toFixed(2) + 'deg) rotateY(' + (x * 6).toFixed(2) + 'deg) translateY(-4px)';
        });
        c.addEventListener('pointerleave', function(){
          c.style.transition = 'transform .6s cubic-bezier(.2,.8,.2,1), box-shadow .35s ease'; c.style.transform = '';
        });
      });
    }

    /* ---------- botones magnéticos ---------- */
    function prepararMagnetico(){
      if(!fino){ return; }
      document.querySelectorAll('.hero .btn, .nav-cta, .cta-band .btn, .prayer-band .btn').forEach(function(b){
        if(b.dataset.mag){ return; } b.dataset.mag = '1';
        b.addEventListener('pointermove', function(e){
          var r = b.getBoundingClientRect(); var x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
          b.style.transform = 'translate(' + (x * .18).toFixed(1) + 'px,' + (y * .28).toFixed(1) + 'px)';
        });
        b.addEventListener('pointerleave', function(){ b.style.transition = 'transform .5s cubic-bezier(.2,.8,.2,1)'; b.style.transform = ''; });
      });
    }
    escanear();
    ['gp-list', 'eventos-host'].forEach(function(id){
      var host = document.getElementById(id);
      if(host){ new MutationObserver(function(){ escanear(); }).observe(host, {childList:true}); }
    });

    /* ---------- contadores ---------- */
    var ioNum = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting){ return; } ioNum.unobserve(e.target);
        var b = e.target, m = b.textContent.match(/^(\d+)(.*)$/); if(!m){ return; }
        var fin = parseInt(m[1], 10), suf = m[2], ini = fin > 1900 ? fin - 30 : 0, t0 = performance.now(), dur = 1400;
        (function paso(t){
          var k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
          b.textContent = Math.round(ini + (fin - ini) * ease) + suf;
          if(k < 1){ raf(paso); }
        })(t0);
      });
    }, {threshold:.6});
    document.querySelectorAll('.stat b').forEach(function(b){ ioNum.observe(b); });

    /* ---------- cinta de versículo (solo en la portada) ---------- */
    if(pagina === 'index' || pagina === ''){
      var st = document.querySelector('.stats-band');
      if(st && !document.querySelector('.cinta')){
        var frases = [['Mateo 11:28', 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.'],
                      ['Salmo 34:18', 'Cercano está Jehová a los quebrantados de corazón.'],
                      ['Isaías 41:10', 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo.'],
                      ['1 Pedro 5:7', 'Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.']];
        var html = frases.map(function(f){ return '<span><b>' + f[0] + '</b> · ' + f[1] + '</span>'; }).join('');
        var c = document.createElement('div'); c.className = 'cinta'; c.setAttribute('aria-hidden', 'true');
        c.innerHTML = '<div class="cinta-pista">' + html + html + '</div>';
        st.parentNode.insertBefore(c, st.nextSibling);
      }
    }

    /* ---------- salida suave entre páginas ---------- */
    document.addEventListener('click', function(e){
      var a = e.target.closest && e.target.closest('a[href]');
      if(!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0 || a.target === '_blank' || a.hasAttribute('download')){ return; }
      var u; try{ u = new URL(a.href, location.href); }catch(_){ return; }
      if(u.origin !== location.origin || (u.pathname === location.pathname && u.hash)){ return; }
      e.preventDefault(); document.body.classList.add('leaving');
      window.setTimeout(function(){ location.href = a.href; }, 200);
    });
    window.addEventListener('pageshow', function(){ document.body.classList.remove('leaving'); });
  });
})();
