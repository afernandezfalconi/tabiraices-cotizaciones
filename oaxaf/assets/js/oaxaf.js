/* OAXAF — comportamiento del marketplace.
   Un solo archivo para todas las páginas: cada bloque comprueba que su
   elemento exista antes de actuar, igual que en el sitio de TABIRAÍCES.
   Sin build, sin dependencias: se carga con <script defer>. */

(function () {
  'use strict';

  var WHATSAPP = '5219581234567';          // número que recibe los leads
  var CLAVE_FAVORITOS = 'oaxaf_favoritos'; // localStorage
  var POR_TANDA = 9;                       // resultados por "cargar más"

  var datos = window.OAXAF || {};
  var propiedades = datos.propiedades || [];

  /* ==================== UTILIDADES ==================== */

  var moneda = new Intl.NumberFormat('es-MX', {
    style: 'currency', currency: 'MXN', maximumFractionDigits: 0,
  });

  function precioTexto(p) {
    var base = moneda.format(p.precio);
    return p.operacion === 'renta' ? base + ' <small>/ mes</small>' : base;
  }

  function nombreTipo(id) {
    for (var i = 0; i < (datos.tipos || []).length; i++) {
      if (datos.tipos[i].id === id) { return datos.tipos[i].nombre; }
    }
    return id;
  }

  function nombreOperacion(id) {
    for (var i = 0; i < (datos.operaciones || []).length; i++) {
      if (datos.operaciones[i].id === id) { return datos.operaciones[i].nombre; }
    }
    return id;
  }

  /* Acentos fuera y minúsculas: buscar "juarez" debe encontrar "Juárez". */
  function normalizar(txt) {
    return String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function escapar(txt) {
    return String(txt == null ? '' : txt)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function porId(id) {
    for (var i = 0; i < propiedades.length; i++) {
      if (propiedades[i].id === id) { return propiedades[i]; }
    }
    return null;
  }

  var ICONOS = {
    pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    cama: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 17v-5h20v5M2 17v3M22 17v3M4 12V7h16v5M8 12V9h4v3"/></svg>',
    bano: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3ZM7 12V5a2 2 0 0 1 4 0"/></svg>',
    auto: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 15h14M6 15l1.5-5h9L18 15M6 15v3M18 15v3"/><circle cx="8" cy="15" r="1.4"/><circle cx="16" cy="15" r="1.4"/></svg>',
    regla: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4h16v16H4z"/><path d="M4 9h3M4 15h3M9 4v3M15 4v3"/></svg>',
    check: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="m5 13 4 4L19 7"/></svg>',
    corazon: '<svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.6-7-9.4A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7 3.6C19 15.4 12 20 12 20Z"/></svg>',
  };

  /* ==================== AVISO FLOTANTE ==================== */

  var aviso;
  function avisar(texto) {
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.className = 'aviso';
      aviso.setAttribute('role', 'status');
      document.body.appendChild(aviso);
    }
    aviso.textContent = texto;
    aviso.classList.add('visible');
    clearTimeout(avisar._t);
    avisar._t = setTimeout(function () { aviso.classList.remove('visible'); }, 2600);
  }

  /* ==================== FAVORITOS ====================
     Viven en el navegador del visitante. Sin cuenta de usuario no hay
     dónde guardarlos del lado del servidor, y perderlos al cambiar de
     página sería peor que no tenerlos. */

  function leerFavoritos() {
    try {
      var crudo = localStorage.getItem(CLAVE_FAVORITOS);
      var lista = crudo ? JSON.parse(crudo) : [];
      return Array.isArray(lista) ? lista : [];
    } catch (e) {
      return []; // modo privado o almacenamiento bloqueado
    }
  }

  function guardarFavoritos(lista) {
    try {
      localStorage.setItem(CLAVE_FAVORITOS, JSON.stringify(lista));
    } catch (e) {
      /* Sin almacenamiento el corazón sigue respondiendo en esta página. */
    }
  }

  function esFavorito(id) { return leerFavoritos().indexOf(id) !== -1; }

  function alternarFavorito(id) {
    var lista = leerFavoritos();
    var i = lista.indexOf(id);
    if (i === -1) { lista.push(id); } else { lista.splice(i, 1); }
    guardarFavoritos(lista);
    pintarConteoFavoritos();
    return i === -1;
  }

  function pintarConteoFavoritos() {
    var total = leerFavoritos().length;
    var marcas = document.querySelectorAll('[data-fav-conteo]');
    for (var i = 0; i < marcas.length; i++) {
      marcas[i].textContent = String(total);
      marcas[i].setAttribute('data-vacio', total ? 'no' : 'si');
    }
  }

  /* Un solo escucha para todos los corazones, incluidos los que se
     dibujan después de filtrar. */
  document.addEventListener('click', function (ev) {
    var boton = ev.target.closest ? ev.target.closest('[data-fav]') : null;
    if (!boton) { return; }
    ev.preventDefault();
    var id = boton.getAttribute('data-fav');
    var agregado = alternarFavorito(id);
    boton.setAttribute('aria-pressed', String(agregado));
    boton.setAttribute('aria-label', agregado ? 'Quitar de favoritos' : 'Guardar en favoritos');
    avisar(agregado ? 'Guardada en favoritos' : 'Quitada de favoritos');

    /* En la página de favoritos, quitar significa desaparecer. */
    if (document.body.getAttribute('data-pagina') === 'favoritos' && !agregado) {
      pintarFavoritos();
    }
  });

  /* ==================== TARJETA ==================== */

  function tarjeta(p) {
    var etiquetas = '<span class="insignia insignia--' + p.operacion + '">' + escapar(nombreOperacion(p.operacion)) + '</span>';
    if (p.destacada) { etiquetas += '<span class="insignia insignia--destacada">Destacada</span>'; }

    var datosFila = '';
    if (p.recamaras) { datosFila += '<span>' + ICONOS.cama + p.recamaras + (p.recamaras === 1 ? ' recámara' : ' recámaras') + '</span>'; }
    if (p.banos) { datosFila += '<span>' + ICONOS.bano + p.banos + (p.banos === 1 ? ' baño' : ' baños') + '</span>'; }
    if (p.estacionamientos) { datosFila += '<span>' + ICONOS.auto + p.estacionamientos + '</span>'; }
    var superficie = p.construccion || p.terreno;
    if (superficie) { datosFila += '<span>' + ICONOS.regla + superficie + ' m²</span>'; }

    var favorito = esFavorito(p.id);
    var enlace = 'propiedad.html?id=' + encodeURIComponent(p.id);

    return '' +
      '<article class="tarjeta">' +
        '<div class="tarjeta__foto">' +
          '<a href="' + enlace + '" tabindex="-1" aria-hidden="true">' +
            '<img src="assets/img/props/' + escapar(p.foto) + '" alt="" loading="lazy" width="1200" height="800">' +
          '</a>' +
          '<div class="tarjeta__etiquetas">' + etiquetas + '</div>' +
          '<button type="button" class="corazon" data-fav="' + escapar(p.id) + '" aria-pressed="' + favorito + '" ' +
            'aria-label="' + (favorito ? 'Quitar de favoritos' : 'Guardar en favoritos') + '">' + ICONOS.corazon + '</button>' +
        '</div>' +
        '<div class="tarjeta__cuerpo">' +
          '<p class="tarjeta__precio">' + precioTexto(p) + '</p>' +
          '<h3 class="tarjeta__titulo"><a href="' + enlace + '">' + escapar(p.titulo) + '</a></h3>' +
          '<p class="tarjeta__ubicacion">' + ICONOS.pin + escapar(p.colonia + ', ' + p.ciudad) + '</p>' +
          '<div class="tarjeta__datos">' + datosFila + '</div>' +
          '<div class="tarjeta__pie"><span>' + escapar(nombreTipo(p.tipo)) + '</span><span>' + escapar(p.asesor.agencia) + '</span></div>' +
        '</div>' +
      '</article>';
  }

  function pintarLista(contenedor, lista) {
    var html = '';
    for (var i = 0; i < lista.length; i++) { html += tarjeta(lista[i]); }
    contenedor.innerHTML = html;
  }

  /* ==================== MENÚ Y PIE ==================== */

  var botonMenu = document.getElementById('menu-btn');
  var menuMovil = document.getElementById('menu-movil');
  if (botonMenu && menuMovil) {
    botonMenu.addEventListener('click', function () {
      var abierto = menuMovil.classList.toggle('abierto');
      botonMenu.setAttribute('aria-expanded', String(abierto));
      botonMenu.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
    });
  }

  var anios = document.querySelectorAll('[data-anio]');
  for (var a = 0; a < anios.length; a++) {
    anios[a].textContent = String(new Date().getFullYear());
  }

  pintarConteoFavoritos();

  /* ==================== BUSCADOR DE PORTADA ==================== */

  var buscador = document.getElementById('buscador');
  if (buscador) {
    var opciones = buscador.querySelectorAll('.buscador__op');
    for (var o = 0; o < opciones.length; o++) {
      opciones[o].addEventListener('click', function () {
        for (var j = 0; j < opciones.length; j++) {
          opciones[j].setAttribute('aria-pressed', String(opciones[j] === this));
        }
        buscador.querySelector('[name="operacion"]').value = this.getAttribute('data-operacion');
      });
    }
  }

  /* ==================== PÁGINA: PORTADA ==================== */

  function iniciarPortada() {
    var destacadas = document.getElementById('destacadas');
    if (destacadas) {
      var lista = propiedades.filter(function (p) { return p.destacada; }).slice(0, 6);
      pintarLista(destacadas, lista);
    }

    /* Conteos reales por tipo, para no prometer inventario que no existe. */
    var contadores = document.querySelectorAll('[data-conteo-tipo]');
    for (var i = 0; i < contadores.length; i++) {
      var tipo = contadores[i].getAttribute('data-conteo-tipo');
      var total = propiedades.filter(function (p) { return p.tipo === tipo; }).length;
      contadores[i].textContent = total + (total === 1 ? ' propiedad' : ' propiedades');
    }

    var contadoresZona = document.querySelectorAll('[data-conteo-zona]');
    for (var z = 0; z < contadoresZona.length; z++) {
      var ciudad = contadoresZona[z].getAttribute('data-conteo-zona');
      var totalZona = propiedades.filter(function (p) { return p.ciudad === ciudad; }).length;
      contadoresZona[z].textContent = totalZona + (totalZona === 1 ? ' propiedad' : ' propiedades');
    }

    var totalGlobal = document.querySelector('[data-total-propiedades]');
    if (totalGlobal) { totalGlobal.textContent = propiedades.length; }
  }

  /* ==================== PÁGINA: RESULTADOS ==================== */

  function estadoDesdeURL() {
    var p = new URLSearchParams(window.location.search);
    var enteros = function (clave) {
      var v = parseInt(p.get(clave), 10);
      return isNaN(v) ? '' : v;
    };
    return {
      q: p.get('q') || '',
      operacion: p.get('operacion') || '',
      tipo: p.get('tipo') ? p.get('tipo').split(',').filter(Boolean) : [],
      ciudad: p.get('ciudad') || '',
      precioMin: enteros('precioMin'),
      precioMax: enteros('precioMax'),
      recamaras: enteros('recamaras'),
      amenidades: p.get('amenidades') ? p.get('amenidades').split(',').filter(Boolean) : [],
      orden: p.get('orden') || 'recientes',
    };
  }

  function urlDesdeEstado(estado) {
    var p = new URLSearchParams();
    if (estado.q) { p.set('q', estado.q); }
    if (estado.operacion) { p.set('operacion', estado.operacion); }
    if (estado.tipo.length) { p.set('tipo', estado.tipo.join(',')); }
    if (estado.ciudad) { p.set('ciudad', estado.ciudad); }
    if (estado.precioMin) { p.set('precioMin', estado.precioMin); }
    if (estado.precioMax) { p.set('precioMax', estado.precioMax); }
    if (estado.recamaras) { p.set('recamaras', estado.recamaras); }
    if (estado.amenidades.length) { p.set('amenidades', estado.amenidades.join(',')); }
    if (estado.orden && estado.orden !== 'recientes') { p.set('orden', estado.orden); }
    var qs = p.toString();
    return window.location.pathname + (qs ? '?' + qs : '');
  }

  function filtrar(estado) {
    var texto = normalizar(estado.q);

    var lista = propiedades.filter(function (p) {
      if (estado.operacion && p.operacion !== estado.operacion) { return false; }
      if (estado.tipo.length && estado.tipo.indexOf(p.tipo) === -1) { return false; }
      if (estado.ciudad && p.ciudad !== estado.ciudad) { return false; }
      if (estado.precioMin && p.precio < estado.precioMin) { return false; }
      if (estado.precioMax && p.precio > estado.precioMax) { return false; }
      if (estado.recamaras && p.recamaras < estado.recamaras) { return false; }

      for (var i = 0; i < estado.amenidades.length; i++) {
        if (p.amenidades.indexOf(estado.amenidades[i]) === -1) { return false; }
      }

      if (texto) {
        var bolsa = normalizar([p.titulo, p.ciudad, p.colonia, nombreTipo(p.tipo), p.descripcion].join(' '));
        if (bolsa.indexOf(texto) === -1) { return false; }
      }
      return true;
    });

    var ordenes = {
      recientes: function (a, b) { return b.publicado.localeCompare(a.publicado); },
      'precio-asc': function (a, b) { return a.precio - b.precio; },
      'precio-desc': function (a, b) { return b.precio - a.precio; },
      superficie: function (a, b) { return (b.construccion || b.terreno) - (a.construccion || a.terreno); },
    };
    return lista.sort(ordenes[estado.orden] || ordenes.recientes);
  }

  function iniciarResultados() {
    var rejilla = document.getElementById('resultados');
    if (!rejilla) { return; }

    var estado = estadoDesdeURL();
    var visibles = POR_TANDA;

    var elVacio = document.getElementById('sin-resultados');
    var elConteo = document.getElementById('conteo');
    var elTitulo = document.getElementById('titulo-resultados');
    var elChips = document.getElementById('chips');
    var elMas = document.getElementById('cargar-mas');
    var formFiltros = document.getElementById('filtros');

    function titular(total) {
      var partes = [];
      partes.push(estado.tipo.length === 1 ? nombreTipo(estado.tipo[0]) + 's' : 'Propiedades');
      if (estado.operacion) { partes.push('en ' + nombreOperacion(estado.operacion).toLowerCase()); }
      if (estado.ciudad) { partes.push('en ' + estado.ciudad); }
      elTitulo.textContent = partes.join(' ');
      elConteo.textContent = total + (total === 1 ? ' resultado' : ' resultados');
      document.title = elTitulo.textContent + ' | OAXAF';
    }

    function pintarChips() {
      var chips = [];
      var agrega = function (etiqueta, campo, valor) {
        chips.push('<span class="chip">' + escapar(etiqueta) +
          '<button type="button" data-quitar="' + campo + '" data-valor="' + escapar(valor || '') +
          '" aria-label="Quitar filtro ' + escapar(etiqueta) + '">&times;</button></span>');
      };
      if (estado.q) { agrega('“' + estado.q + '”', 'q'); }
      if (estado.operacion) { agrega(nombreOperacion(estado.operacion), 'operacion'); }
      estado.tipo.forEach(function (t) { agrega(nombreTipo(t), 'tipo', t); });
      if (estado.ciudad) { agrega(estado.ciudad, 'ciudad'); }
      if (estado.precioMin) { agrega('Desde ' + moneda.format(estado.precioMin), 'precioMin'); }
      if (estado.precioMax) { agrega('Hasta ' + moneda.format(estado.precioMax), 'precioMax'); }
      if (estado.recamaras) { agrega(estado.recamaras + '+ recámaras', 'recamaras'); }
      estado.amenidades.forEach(function (am) { agrega(am, 'amenidades', am); });

      elChips.innerHTML = chips.length
        ? chips.join('') + '<button type="button" class="btn btn--linea btn--sm" id="limpiar-todo">Limpiar todo</button>'
        : '';
    }

    function refrescar() {
      var lista = filtrar(estado);
      titular(lista.length);
      pintarChips();
      pintarLista(rejilla, lista.slice(0, visibles));
      elVacio.classList.toggle('oculto', lista.length > 0);
      rejilla.classList.toggle('oculto', lista.length === 0);
      elMas.classList.toggle('oculto', lista.length <= visibles);
      window.history.replaceState(null, '', urlDesdeEstado(estado));
    }

    function reiniciarYRefrescar() {
      visibles = POR_TANDA;
      refrescar();
    }

    /* --- Sincronizar los controles con el estado que trae la URL --- */
    if (formFiltros) {
      var texto = formFiltros.querySelector('[name="q"]');
      if (texto) { texto.value = estado.q; }
      var ciudad = formFiltros.querySelector('[name="ciudad"]');
      if (ciudad) { ciudad.value = estado.ciudad; }
      var min = formFiltros.querySelector('[name="precioMin"]');
      if (min) { min.value = estado.precioMin; }
      var max = formFiltros.querySelector('[name="precioMax"]');
      if (max) { max.value = estado.precioMax; }

      var botonesOp = formFiltros.querySelectorAll('[data-filtro-operacion]');
      for (var i = 0; i < botonesOp.length; i++) {
        botonesOp[i].setAttribute('aria-pressed', String(botonesOp[i].getAttribute('data-filtro-operacion') === estado.operacion));
        botonesOp[i].addEventListener('click', function () {
          var valor = this.getAttribute('data-filtro-operacion');
          estado.operacion = estado.operacion === valor ? '' : valor;
          for (var j = 0; j < botonesOp.length; j++) {
            botonesOp[j].setAttribute('aria-pressed', String(botonesOp[j].getAttribute('data-filtro-operacion') === estado.operacion));
          }
          reiniciarYRefrescar();
        });
      }

      var botonesRec = formFiltros.querySelectorAll('[data-filtro-recamaras]');
      for (var r = 0; r < botonesRec.length; r++) {
        botonesRec[r].setAttribute('aria-pressed', String(Number(botonesRec[r].getAttribute('data-filtro-recamaras')) === estado.recamaras));
        botonesRec[r].addEventListener('click', function () {
          var valor = Number(this.getAttribute('data-filtro-recamaras'));
          estado.recamaras = estado.recamaras === valor ? '' : valor;
          for (var j = 0; j < botonesRec.length; j++) {
            botonesRec[j].setAttribute('aria-pressed', String(Number(botonesRec[j].getAttribute('data-filtro-recamaras')) === estado.recamaras));
          }
          reiniciarYRefrescar();
        });
      }

      var casillasTipo = formFiltros.querySelectorAll('[data-filtro-tipo]');
      for (var t = 0; t < casillasTipo.length; t++) {
        casillasTipo[t].checked = estado.tipo.indexOf(casillasTipo[t].value) !== -1;
        casillasTipo[t].addEventListener('change', function () {
          estado.tipo = [];
          for (var j = 0; j < casillasTipo.length; j++) {
            if (casillasTipo[j].checked) { estado.tipo.push(casillasTipo[j].value); }
          }
          reiniciarYRefrescar();
        });
      }

      var casillasAmen = formFiltros.querySelectorAll('[data-filtro-amenidad]');
      for (var m = 0; m < casillasAmen.length; m++) {
        casillasAmen[m].checked = estado.amenidades.indexOf(casillasAmen[m].value) !== -1;
        casillasAmen[m].addEventListener('change', function () {
          estado.amenidades = [];
          for (var j = 0; j < casillasAmen.length; j++) {
            if (casillasAmen[j].checked) { estado.amenidades.push(casillasAmen[j].value); }
          }
          reiniciarYRefrescar();
        });
      }

      formFiltros.addEventListener('submit', function (ev) {
        ev.preventDefault();
        estado.q = (texto && texto.value.trim()) || '';
        estado.ciudad = (ciudad && ciudad.value) || '';
        estado.precioMin = min && min.value ? Number(min.value) : '';
        estado.precioMax = max && max.value ? Number(max.value) : '';
        reiniciarYRefrescar();
        if (window.innerWidth < 1000) { formFiltros.classList.add('oculto'); }
      });
    }

    var selOrden = document.getElementById('orden');
    if (selOrden) {
      selOrden.value = estado.orden;
      selOrden.addEventListener('change', function () {
        estado.orden = this.value;
        reiniciarYRefrescar();
      });
    }

    elMas.addEventListener('click', function () {
      visibles += POR_TANDA;
      refrescar();
    });

    /* Quitar filtros desde los chips. */
    elChips.addEventListener('click', function (ev) {
      var boton = ev.target.closest('button');
      if (!boton) { return; }

      if (boton.id === 'limpiar-todo') {
        estado = { q: '', operacion: '', tipo: [], ciudad: '', precioMin: '', precioMax: '', recamaras: '', amenidades: [], orden: estado.orden };
      } else {
        var campo = boton.getAttribute('data-quitar');
        var valor = boton.getAttribute('data-valor');
        if (campo === 'tipo' || campo === 'amenidades') {
          estado[campo] = estado[campo].filter(function (v) { return v !== valor; });
        } else {
          estado[campo] = '';
        }
      }
      sincronizarControles();
      reiniciarYRefrescar();
    });

    function sincronizarControles() {
      if (!formFiltros) { return; }
      var texto2 = formFiltros.querySelector('[name="q"]');
      if (texto2) { texto2.value = estado.q; }
      var ciudad2 = formFiltros.querySelector('[name="ciudad"]');
      if (ciudad2) { ciudad2.value = estado.ciudad; }
      var min2 = formFiltros.querySelector('[name="precioMin"]');
      if (min2) { min2.value = estado.precioMin; }
      var max2 = formFiltros.querySelector('[name="precioMax"]');
      if (max2) { max2.value = estado.precioMax; }
      var ops = formFiltros.querySelectorAll('[data-filtro-operacion]');
      for (var i = 0; i < ops.length; i++) {
        ops[i].setAttribute('aria-pressed', String(ops[i].getAttribute('data-filtro-operacion') === estado.operacion));
      }
      var recs = formFiltros.querySelectorAll('[data-filtro-recamaras]');
      for (var r2 = 0; r2 < recs.length; r2++) {
        recs[r2].setAttribute('aria-pressed', String(Number(recs[r2].getAttribute('data-filtro-recamaras')) === estado.recamaras));
      }
      var tipos = formFiltros.querySelectorAll('[data-filtro-tipo]');
      for (var t2 = 0; t2 < tipos.length; t2++) { tipos[t2].checked = estado.tipo.indexOf(tipos[t2].value) !== -1; }
      var amen = formFiltros.querySelectorAll('[data-filtro-amenidad]');
      for (var m2 = 0; m2 < amen.length; m2++) { amen[m2].checked = estado.amenidades.indexOf(amen[m2].value) !== -1; }
    }

    /* Filtros plegables en celular. */
    var abrirFiltros = document.getElementById('abrir-filtros');
    if (abrirFiltros && formFiltros) {
      if (window.innerWidth < 1000) { formFiltros.classList.add('oculto'); }
      abrirFiltros.addEventListener('click', function () {
        var oculto = formFiltros.classList.toggle('oculto');
        abrirFiltros.setAttribute('aria-expanded', String(!oculto));
      });
    }

    refrescar();
  }

  /* ==================== PÁGINA: DETALLE ==================== */

  function iniciarDetalle() {
    var raiz = document.getElementById('detalle');
    if (!raiz) { return; }

    var id = new URLSearchParams(window.location.search).get('id');
    var p = id ? porId(id) : null;

    if (!p) {
      raiz.innerHTML = '<div class="vacio"><h2>No encontramos esa propiedad</h2>' +
        '<p class="tenue">Puede que ya se haya vendido o que el enlace esté incompleto.</p>' +
        '<a class="btn btn--mar" href="propiedades.html">Ver todas las propiedades</a></div>';
      return;
    }

    document.title = p.titulo + ' | OAXAF';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) { meta.setAttribute('content', p.descripcion.slice(0, 155)); }

    var miga = document.getElementById('miga-actual');
    if (miga) { miga.textContent = p.titulo; }

    /* --- Galería --- */
    var principal = document.getElementById('foto-principal');
    var miniaturas = document.getElementById('miniaturas');
    principal.innerHTML = '<img src="assets/img/props/' + escapar(p.fotos[0]) + '" alt="' + escapar(p.titulo) + '" width="1200" height="800">';
    miniaturas.innerHTML = p.fotos.map(function (f, i) {
      return '<button type="button" class="galeria__mini" data-foto="' + escapar(f) + '" aria-current="' + (i === 0) + '">' +
        '<img src="assets/img/props/' + escapar(f) + '" alt="Vista ' + (i + 1) + ' de ' + escapar(p.titulo) + '" loading="lazy" width="1200" height="800"></button>';
    }).join('');
    miniaturas.addEventListener('click', function (ev) {
      var boton = ev.target.closest('.galeria__mini');
      if (!boton) { return; }
      var foto = boton.getAttribute('data-foto');
      principal.querySelector('img').src = 'assets/img/props/' + foto;
      var todos = miniaturas.querySelectorAll('.galeria__mini');
      for (var i = 0; i < todos.length; i++) { todos[i].setAttribute('aria-current', String(todos[i] === boton)); }
    });

    /* --- Encabezado y ficha --- */
    var ficha = [];
    if (p.recamaras) { ficha.push([p.recamaras === 1 ? 'Recámara' : 'Recámaras', p.recamaras]); }
    if (p.banos) { ficha.push([p.banos === 1 ? 'Baño' : 'Baños', p.banos]); }
    if (p.estacionamientos) { ficha.push(['Estacionamientos', p.estacionamientos]); }
    if (p.construccion) { ficha.push(['Construcción', p.construccion + ' m²']); }
    if (p.terreno) { ficha.push(['Terreno', p.terreno + ' m²']); }

    document.getElementById('cuerpo-detalle').innerHTML = '' +
      '<div class="tarjeta__etiquetas" style="position:static;margin-bottom:.8rem">' +
        '<span class="insignia insignia--' + p.operacion + '">' + escapar(nombreOperacion(p.operacion)) + '</span>' +
        '<span class="insignia insignia--destacada">' + escapar(nombreTipo(p.tipo)) + '</span>' +
      '</div>' +
      '<h1>' + escapar(p.titulo) + '</h1>' +
      '<p class="tarjeta__ubicacion">' + ICONOS.pin + escapar(p.referencia.calle + ' · ' + p.colonia + ', ' + p.ciudad + ', Oaxaca') + '</p>' +
      '<div class="ficha">' + ficha.map(function (f) {
        return '<div class="ficha__dato"><strong>' + escapar(f[1]) + '</strong><span>' + escapar(f[0]) + '</span></div>';
      }).join('') + '</div>' +
      '<section class="bloque"><h2>Descripción</h2><p>' + escapar(p.descripcion) + '</p></section>' +
      (p.amenidades.length
        ? '<section class="bloque"><h2>Amenidades</h2><ul class="lista-check">' +
            p.amenidades.map(function (am) { return '<li>' + ICONOS.check + escapar(am) + '</li>'; }).join('') +
          '</ul></section>'
        : '') +
      '<section class="bloque"><h2>Ubicación</h2>' +
        '<div class="mapa"><div><div class="mapa__pin">' + ICONOS.pin + '</div>' +
        '<p class="mapa__texto"><strong>' + escapar(p.referencia.mapa) + '</strong><br>' +
        'La ubicación exacta se comparte durante la visita agendada.</p></div></div>' +
      '</section>';

    /* --- Panel del asesor --- */
    var iniciales = p.asesor.nombre.split(' ').map(function (n) { return n[0]; }).slice(0, 2).join('');
    var favorito = esFavorito(p.id);
    var mensaje = 'Hola, me interesa la propiedad ' + p.id + ' — ' + p.titulo +
      ' (' + moneda.format(p.precio) + '). ¿Sigue disponible?';

    document.getElementById('panel-asesor').innerHTML = '' +
      '<p class="panel-asesor__precio">' + precioTexto(p) + '</p>' +
      '<p class="ayuda">Clave ' + escapar(p.id.toUpperCase()) + ' · Publicada el ' + escapar(fechaLarga(p.publicado)) + '</p>' +
      '<div class="asesor">' +
        '<span class="asesor__avatar">' + escapar(iniciales) + '</span>' +
        '<span><strong>' + escapar(p.asesor.nombre) + '</strong><span>' + escapar(p.asesor.agencia) + '</span></span>' +
      '</div>' +
      '<a class="btn btn--sol btn--bloque" href="https://wa.me/' + p.asesor.telefono + '?text=' + encodeURIComponent(mensaje) + '" target="_blank" rel="noopener">Escribir por WhatsApp</a>' +
      '<button type="button" class="btn btn--linea btn--bloque" data-fav="' + escapar(p.id) + '" aria-pressed="' + favorito + '" style="margin-top:.6rem">' +
        ICONOS.corazon + 'Guardar propiedad</button>' +
      '<button type="button" class="btn btn--linea btn--bloque" id="compartir" style="margin-top:.6rem">Compartir</button>' +
      '<p class="ayuda" style="margin-top:1rem">Agenda tu visita sin costo. Verificamos documentos antes de cualquier anticipo.</p>';

    var compartir = document.getElementById('compartir');
    compartir.addEventListener('click', function () {
      var url = window.location.href;
      if (navigator.share) {
        navigator.share({ title: p.titulo, url: url }).catch(function () { /* cancelado */ });
        return;
      }
      if (navigator.clipboard) {
        navigator.clipboard.writeText(url).then(function () { avisar('Enlace copiado'); });
      }
    });

    /* --- Similares: misma ciudad u operación, nunca la misma ficha --- */
    var similares = document.getElementById('similares');
    if (similares) {
      var lista = propiedades.filter(function (o) {
        return o.id !== p.id && (o.ciudad === p.ciudad || o.tipo === p.tipo);
      }).slice(0, 3);
      if (lista.length) {
        pintarLista(similares, lista);
      } else {
        similares.closest('section').classList.add('oculto');
      }
    }
  }

  function fechaLarga(iso) {
    var partes = iso.split('-');
    var fecha = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
    return fecha.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  /* ==================== PÁGINA: FAVORITOS ==================== */

  function pintarFavoritos() {
    var rejilla = document.getElementById('rejilla-favoritos');
    var vacio = document.getElementById('favoritos-vacio');
    if (!rejilla) { return; }

    var lista = leerFavoritos().map(porId).filter(Boolean);
    pintarLista(rejilla, lista);
    vacio.classList.toggle('oculto', lista.length > 0);
    rejilla.classList.toggle('oculto', lista.length === 0);

    var conteo = document.getElementById('conteo-favoritos');
    if (conteo) {
      conteo.textContent = lista.length + (lista.length === 1 ? ' propiedad guardada' : ' propiedades guardadas');
    }
  }

  /* ==================== PÁGINA: PUBLICAR ====================
     Sin backend propio todavía: el formulario arma el mensaje y lo
     entrega por WhatsApp, que es donde el equipo ya atiende. Cuando
     exista POST /api/propiedades se agrega aquí la llamada, antes de
     abrir WhatsApp, y el lead queda registrado por partida doble. */

  function iniciarPublicar() {
    var form = document.getElementById('form-publicar');
    if (!form) { return; }

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();

      var trampa = form.querySelector('[name="web_url"]');
      if (trampa && trampa.value) { return; } // bot

      var datosForm = new FormData(form);
      var v = function (campo) { return (datosForm.get(campo) || '').toString().trim(); };

      var texto = '*Nueva propiedad para publicar en OAXAF*\n\n' +
        '*Propietario:* ' + v('nombre') + '\n' +
        '*Teléfono:* ' + v('telefono') + '\n' +
        (v('email') ? '*Correo:* ' + v('email') + '\n' : '') +
        '\n*Operación:* ' + v('operacion') +
        '\n*Tipo:* ' + v('tipo') +
        '\n*Ubicación:* ' + v('colonia') + ', ' + v('ciudad') +
        '\n*Precio:* $' + v('precio') +
        (v('recamaras') ? '\n*Recámaras:* ' + v('recamaras') : '') +
        (v('banos') ? '\n*Baños:* ' + v('banos') : '') +
        (v('superficie') ? '\n*Superficie:* ' + v('superficie') + ' m²' : '') +
        (v('plan') ? '\n*Plan:* ' + v('plan') : '') +
        '\n\n*Descripción:*\n' + v('descripcion');

      var boton = form.querySelector('button[type="submit"]');
      if (boton) { boton.disabled = true; boton.textContent = 'Abriendo WhatsApp…'; }

      var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(texto);
      var ventana = window.open(url, '_blank', 'noopener');
      if (!ventana) { window.location.href = url; return; }

      avisar('Listo: revisa la conversación de WhatsApp');
      if (boton) { boton.disabled = false; boton.textContent = 'Enviar propiedad'; }
      form.reset();
    });

    /* Los botones de plan solo rellenan el campo oculto del formulario. */
    var planes = document.querySelectorAll('[data-plan]');
    for (var i = 0; i < planes.length; i++) {
      planes[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        var campo = form.querySelector('[name="plan"]');
        if (campo) { campo.value = this.getAttribute('data-plan'); }
        avisar('Plan ' + this.getAttribute('data-plan') + ' seleccionado');
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  /* ==================== ARRANQUE ==================== */

  var pagina = document.body.getAttribute('data-pagina');
  if (pagina === 'portada') { iniciarPortada(); }
  if (pagina === 'propiedades') { iniciarResultados(); }
  if (pagina === 'propiedad') { iniciarDetalle(); }
  if (pagina === 'favoritos') { pintarFavoritos(); }
  if (pagina === 'publicar') { iniciarPublicar(); }
})();
