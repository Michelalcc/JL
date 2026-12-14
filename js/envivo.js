/* Página "En vivo": ventana de transmisión, cuenta regresiva y reproductor de YouTube.
   Configuración en data/sitio.json -> "envivo". Hora de Lima (UTC-5, sin horario de verano). */
(function(){
  'use strict';
  var OFFSET_MIN = -5 * 60;
  var DIAS = ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

  function $(id){ return document.getElementById(id); }
  function pad(n){ return n < 10 ? '0' + n : String(n); }

  // Marca de tiempo UTC (ms) de la próxima vez que ocurre dia/hora en Lima, y de la actual si está en curso
  function ocurrencias(cfg, ahora){
    var hm = cfg.hora.split(':').map(Number);
    var limaAhora = new Date(ahora + OFFSET_MIN * 60000);
    var diff = (cfg.dia_semana - limaAhora.getUTCDay() + 7) % 7;
    var base = Date.UTC(limaAhora.getUTCFullYear(), limaAhora.getUTCMonth(), limaAhora.getUTCDate() + diff, hm[0], hm[1]);
    var inicioHoy = base - OFFSET_MIN * 60000;              // esta semana (puede ser pasado)
    return { esta: inicioHoy, siguiente: inicioHoy + 7 * 86400000 };
  }

  function fechaTexto(utcMs){
    var l = new Date(utcMs + OFFSET_MIN * 60000);
    var h = l.getUTCHours(), m = l.getUTCMinutes();
    return DIAS[l.getUTCDay()].replace(/^./, function(c){ return c.toUpperCase(); }) + ' ' + l.getUTCDate() + ' de ' + MESES[l.getUTCMonth()] +
           ' · ' + (h % 12 || 12) + ':' + pad(m) + ' ' + (h >= 12 ? 'pm' : 'am');
  }

  function init(cfg){
    var frame = $('evFrame'), estado = $('evEstado'), estadoTxt = $('evEstadoTexto');
    var cuenta = $('evCuenta'), tabV = $('tabVivo'), tabG = $('tabGrabados'), yt = $('evYoutube');
    var canal = cfg.canal_id;
    var urlVivo = 'https://www.youtube.com/embed/live_stream?channel=' + encodeURIComponent(canal) + '&rel=0&modestbranding=1';
    var urlGrabados = 'https://www.youtube.com/embed/videoseries?list=' + encodeURIComponent('UU' + canal.slice(2)) + '&rel=0&modestbranding=1';
    var urlCanal = 'https://www.youtube.com/channel/' + encodeURIComponent(canal);
    var urlCanalLive = urlCanal + '/live';
    var modo = null, usuarioElige = false;

    function setModo(m){
      if(modo === m){ return; }
      modo = m;
      var vivo = m === 'vivo';
      tabV.classList.toggle('active', vivo); tabV.setAttribute('aria-selected', String(vivo));
      tabG.classList.toggle('active', !vivo); tabG.setAttribute('aria-selected', String(!vivo));
      frame.src = vivo ? urlVivo : urlGrabados;
      yt.href = vivo ? urlCanalLive : urlCanal;
    }
    tabV.addEventListener('click', function(){ usuarioElige = true; setModo('vivo'); });
    tabG.addEventListener('click', function(){ usuarioElige = true; setModo('grabados'); });

    var dur = (cfg.duracion_min || 120) * 60000, antes = 10 * 60000; // se abre 10 min antes
    function tick(){
      var ahora = Date.now(), oc = ocurrencias(cfg, ahora);
      var enCurso = ahora >= oc.esta - antes && ahora <= oc.esta + dur;
      var proxima = ahora < oc.esta - antes ? oc.esta : oc.siguiente;

      estado.classList.toggle('on-air', enCurso);
      if(enCurso){
        estadoTxt.textContent = ahora < oc.esta ? 'Estamos por comenzar' : 'Transmisión en vivo ahora';
        cuenta.hidden = true;
        if(!usuarioElige){ setModo('vivo'); }
      } else {
        estadoTxt.textContent = 'Por ahora no hay transmisión en curso';
        cuenta.hidden = false;
        $('evCuentaFecha').textContent = fechaTexto(proxima);
        var s = Math.max(0, Math.floor((proxima - ahora) / 1000));
        $('cd-d').textContent = Math.floor(s / 86400);
        $('cd-h').textContent = pad(Math.floor(s % 86400 / 3600));
        $('cd-m').textContent = pad(Math.floor(s % 3600 / 60));
        $('cd-s').textContent = pad(s % 60);
        if(!usuarioElige){ setModo('grabados'); }
      }
    }
    tick();
    window.setInterval(tick, 1000);
  }

  fetch('data/sitio.json', {cache:'no-cache'})
    .then(function(r){ if(!r.ok){ throw new Error(r.status); } return r.json(); })
    .then(function(d){ init(d.envivo); })
    .catch(function(){
      $('evEstadoTexto').textContent = 'Mira nuestros mensajes en YouTube';
      $('evPlayer').hidden = true;
    });
})();
