/* Contenido dinámico: lee data/*.json y arma Grupos, Eventos, sedes y estadísticas.
   Si algo falla, se queda el HTML estático de respaldo que ya trae cada página. */
(function(){
  'use strict';

  function el(tag, attrs, children){
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function(k){
      if(k === 'class'){ n.className = attrs[k]; }
      else if(k === 'text'){ n.textContent = attrs[k]; }
      else { n.setAttribute(k, attrs[k]); }
    });
    (children || []).forEach(function(c){ if(c){ n.appendChild(c); } });
    return n;
  }
  function getJSON(path){
    return fetch(path, {cache:'no-cache'}).then(function(r){
      if(!r.ok){ throw new Error(path + ' ' + r.status); }
      return r.json();
    });
  }
  function onReady(fn){
    if(document.readyState !== 'loading'){ fn(); }
    else { document.addEventListener('DOMContentLoaded', fn); }
  }

  /* ---------- fechas (hora de Lima, sin depender del reloj del visitante) ---------- */
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  var DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  function hoyLima(){
    var p = new Intl.DateTimeFormat('en-CA', {timeZone:'America/Lima', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
    return p; // AAAA-MM-DD
  }
  function fechaLarga(iso){
    var a = iso.split('-').map(Number);
    var d = new Date(Date.UTC(a[0], a[1]-1, a[2]));
    return DIAS[d.getUTCDay()] + ' ' + a[2] + ' de ' + MESES[a[1]-1];
  }
  function cap(s){ return s.charAt(0).toUpperCase() + s.slice(1); }
  function hora12(h){
    var p = h.split(':').map(Number), s = p[0] >= 12 ? 'pm' : 'am', hh = p[0] % 12 || 12;
    return hh + ':' + (p[1] < 10 ? '0' : '') + p[1] + ' ' + s;
  }

  /* ---------- GRUPOS ---------- */
  function renderGrupos(list, grupos){
    var frag = document.createDocumentFragment();
    grupos.filter(function(g){ return g.visible !== false; }).forEach(function(g){
      var meta = [g.horario, g.lugar].filter(Boolean).join(' · ');
      var tags = el('div', {class:'gp-tags'});
      [['Sede', g.sede], ['Público', g.audiencia]].forEach(function(t){
        if(t[1]){ tags.appendChild(el('div', {}, [el('b', {text:t[0]}), document.createTextNode(t[1])])); }
      });
      if(g.estado === 'cerrado'){
        tags.appendChild(el('div', {}, [el('b', {text:'Estado'}), document.createTextNode('Inscripciones cerradas')]));
      } else if(g.lider){
        tags.appendChild(el('div', {}, [el('b', {text:'Líder'}), document.createTextNode(g.lider)]));
      }
      var contact = el('p', {class:'gp-contact'});
      if(g.whatsapp && g.estado !== 'cerrado'){
        var num = g.whatsapp.replace(/^51/, '').replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
        contact.appendChild(document.createTextNode('📱 '));
        contact.appendChild(el('a', {href:'https://wa.me/' + g.whatsapp, target:'_blank', rel:'noopener', text:num}));
      } else {
        contact.textContent = g.nota || 'Escríbenos por redes y te contamos.';
      }
      var img = el('img', {src:g.foto, alt:'Grupo pequeño ' + g.nombre, loading:'lazy'});
      var card = el('details', {class:'gp-card', 'data-publico':g.publico}, [
        el('div', {class:'gp-photo'}, [img]),
        el('summary', {}, [
          el('div', {}, [el('h3', {text:g.nombre}), el('div', {class:'meta', text:meta})]),
          el('span', {class:'plus', text:'+'})
        ]),
        el('div', {class:'gp-body'}, [el('p', {class:'desc', text:g.descripcion}), tags, contact])
      ]);
      frag.appendChild(card);
    });
    list.textContent = '';
    list.appendChild(frag);
    // respeta el filtro activo
    var active = document.querySelector('#filtros .chip.active');
    if(active && active.getAttribute('data-filter') !== 'todos'){
      var f = active.getAttribute('data-filter');
      list.querySelectorAll('.gp-card').forEach(function(c){ c.style.display = c.getAttribute('data-publico') === f ? '' : 'none'; });
    }
  }

  /* ---------- EVENTOS ---------- */
  function eventosVigentes(eventos){
    var hoy = hoyLima();
    return eventos.filter(function(e){ return e.visible !== false && e.fecha >= hoy; })
                  .sort(function(a, b){ return a.fecha < b.fecha ? -1 : 1; });
  }
  function renderEventos(host, eventos){
    var vig = eventosVigentes(eventos);
    host.textContent = '';
    if(!vig.length){
      host.appendChild(el('div', {class:'evento-vacio'}, [
        el('h3', {text:'Pronto anunciaremos el próximo evento'}),
        el('p', {text:'Síguenos en Instagram y Facebook para enterarte primero.'})
      ]));
      return;
    }
    vig.forEach(function(e, i){
      var meta = el('div', {class:'evento-meta'});
      [['📅 ', cap(fechaLarga(e.fecha))], ['🕡 ', hora12(e.hora)], ['📍 ', e.lugar], ['🙋 ', e.publico]].forEach(function(m){
        if(m[1]){ meta.appendChild(el('span', {}, [el('strong', {text:m[0] + m[1]})])); }
      });
      var social = el('div', {class:'evento-social'}, [
        el('a', {class:'btn btn-ghost on-light', target:'_blank', rel:'noopener', href:'https://www.instagram.com/ic.jel/', text:'Instagram'}),
        el('a', {class:'btn btn-ghost on-light', target:'_blank', rel:'noopener', href:'https://www.facebook.com/ICJesuselLibertador/', text:'Facebook'})
      ]);
      var body = el('div', {class:'evento-panel-body'}, [
        e.etiqueta ? el('span', {class:'eyebrow', text:e.etiqueta}) : null,
        el('h3', {text:e.titulo}),
        el('p', {text:e.descripcion}),
        meta, social
      ]);
      var photo = el('div', {class:'evento-photo'}, [el('img', {src:e.imagen, alt:e.titulo, loading:'lazy'})]);
      host.appendChild(el('div', {class:'evento-panel' + (i === 0 ? ' evento-destacado' : ''), style:'margin-bottom:28px'}, [photo, body]));
    });
  }

  /* Banda "Próximo evento" en la portada */
  function renderProximo(host, eventos){
    var vig = eventosVigentes(eventos);
    if(!vig.length){ host.hidden = true; return; }
    var e = vig[0];
    host.querySelector('[data-pe-titulo]').textContent = e.titulo;
    host.querySelector('[data-pe-detalle]').textContent = cap(fechaLarga(e.fecha)) + ' · ' + hora12(e.hora) + ' · ' + e.lugar;
    host.hidden = false;
  }

  /* ---------- SEDES (pie de página) ---------- */
  function renderSedes(sitio){
    document.querySelectorAll('[data-sedes]').forEach(function(ul){
      ul.textContent = '';
      sitio.sedes.forEach(function(s){ ul.appendChild(el('li', {text:s.nombre + ' — ' + s.horarios})); });
    });
  }

  onReady(function(){
    var needGrupos = document.getElementById('gp-list');
    var needEventos = document.getElementById('eventos-host');
    var needProximo = document.getElementById('proximo-evento');
    var needSedes = document.querySelector('[data-sedes]');
    var needStat = document.querySelector('[data-stat="grupos"]');

    if(needGrupos || needStat){
      getJSON('data/grupos.json').then(function(d){
        var vis = d.grupos.filter(function(g){ return g.visible !== false; });
        if(needGrupos){ renderGrupos(needGrupos, vis); }
        if(needStat){
          var abiertos = vis.filter(function(g){ return g.estado !== 'cerrado'; }).length;
          needStat.textContent = String(abiertos);
        }
      }).catch(function(){});
    }
    if(needEventos || needProximo){
      getJSON('data/eventos.json').then(function(d){
        if(needEventos){ renderEventos(needEventos, d.eventos); }
        if(needProximo){ renderProximo(needProximo, d.eventos); }
      }).catch(function(){});
    }
    if(needSedes){
      getJSON('data/sitio.json').then(renderSedes).catch(function(){});
    }
  });
})();
