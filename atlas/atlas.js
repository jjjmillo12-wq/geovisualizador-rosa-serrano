/* Atlas del sector Rosa Serrano: temas, ficha de cada terreno y camino al hospital. Las capas (layer_…) las crea Qgis2web en index.html. */
(() => {
'use strict';
const $ = s => document.querySelector(s), K = {}, celular = matchMedia('(max-width:760px)'), acostado = matchMedia('(max-height:480px) and (orientation:landscape)');
const CAPAS = {};      // las capas de Qgis2web por su nombre corto
for (const [k, v] of Object.entries(D.capas)) CAPAS[k] = eval('layer_' + v);
const datos = k => window['json_' + D.capas[k]].features.map(f => f.properties);
const num = (v, d = 0) => { const [e, c] = (Math.round(v * 10 ** d + 1e-7) / 10 ** d).toFixed(d).split('.'); return (e.length > 4 ? e.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : e) + (c ? ',' + c : ''); };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
map.attributionControl.addAttribution('© OpenStreetMap, Overture Maps'); 
// escala propia: dos tramos iguales con 0, la mitad y el total; siempre un número redondo que quepa en el ancho
const Escala = L.Control.extend({options: {position: 'bottomright'}, onAdd(m) {
  const d = this.d = L.DomUtil.create('div', 'escala'); d.innerHTML = '<div class="n"><i>0</i><i></i><i></i></div><div class="b"><u></u><u></u></div>'; d.setAttribute('role', 'img'); m.on('move zoomend resize', this.pon, this); m.whenReady(this.pon, this); return d;
}, onRemove(m) { m.off('move zoomend resize', this.pon, this); }, pon() {
  const y = map.getSize().y / 2, tope = celular.matches ? 84 : 112, max = map.distance(map.containerPointToLatLng([0, y]), map.containerPointToLatLng([tope, y])); if (!(max > 0)) return;
  const p = 10 ** Math.floor(Math.log10(max)), v = [5, 2, 1].map(k => k * p).find(k => k <= max), km = v >= 1000, n = x => String(km ? x / 1000 : x).replace('.', ','), [, a, b] = this.d.querySelectorAll('i');
  this.d.style.setProperty('--w', Math.round(tope * v / max / 2) * 2 + 'px'); this.d.classList.toggle('corta', tope * v / max < 66); a.textContent = n(v / 2); b.textContent = n(v); b.dataset.u = km ? 'km' : 'm'; this.d.setAttribute('aria-label', `Escala: la barra mide ${n(v)} ${km ? 'kilómetros' : 'metros'}`);
}}); new Escala().addTo(map);

/* manzanas de alrededor */
map.createPane('entorno').style.zIndex = 390;
const entorno = L.geoJSON(D.entorno, {pane: 'entorno', interactive: false, style: {pane: 'entorno', stroke: false, fillColor: '#E9E6F2', fillOpacity: 1}}).addTo(map);
map.createPane('camino').style.zIndex = 450; map.createPane('elegido').style.zIndex = 445;

/* qué se ve en cada tema */
const VER = {riesgo: ['terrenos', 'anegadas'], relieve: ['altitud', 'curvas'], hospital: ['terrenos'], escuelas: ['terrenos'], parques: ['terrenos', 'parques'], poblacion: ['terrenos'], uso: ['terrenos'], cobertura: ['manzanas'], cuenca: ['cuenca', 'cauce', 'canal']};
const SITIOS = {riesgo: ['Salud', 'Educación'], hospital: ['Salud'], escuelas: ['Educación'], uso: ['Salud', 'Educación', 'Culto'], relieve: ['Salud', 'Educación']}, RADIO = {hospital: 'Salud pública', escuelas: 'Escuela', parques: 'Parque'};
const E = {tema: 'riesgo', agua: false, sola: -1, sel: null, edificios: false, agua_calles: false, est: false, hoja: 'tema', lugares: true, calles: true, radios: false, division: false, satelite: false};
const tema = () => D.temas.find(t => t.id === E.tema), vista = () => { const t = tema(); return E.agua && t.agua ? {...t, ...t.agua} : t; };
const clase = (v, p) => { if (v.val) return v.val.indexOf(p[v.campo]); let i = 0; while (i < v.cortes.length && p[v.campo] > v.cortes[i]) i++; return i; };

/* lugares: círculos pequeños con su símbolo */
const SIM = {Salud: ['#D81E05', 'M12 4v16M4 12h16'], 'Educación': ['#0A6FD6', 'M3 9l9-4 9 4-9 4zM7 12v5c3 2 7 2 10 0v-5'], Culto: ['#4E342E', 'M12 3v18M7 8h10']};
const lugares = window['json_' + D.capas.lugares].features.map(f => { const p = f.properties, g = p.nombre === 'Hospital General Teófilo Dávila', t = g ? 30 : 20, ll = g ? D.camino.fin : [f.geometry.coordinates.flat(1)[1], f.geometry.coordinates.flat(1)[0]];      // el hospital, en su puerta de emergencia
  return {p, ll, m: L.marker(ll, {interactive: false, keyboard: false, zIndexOffset: g ? 500 : 0, icon: L.divIcon({className: 'lugar' + (g ? ' g' : ''), iconSize: [t, t], html: `<svg viewBox="0 0 24 24"><path d="${SIM[p.tipo][1]}"/></svg>` + (p.nombre === 'Establecimiento de salud' ? '' : `<em>${esc(p.nombre)}</em>`)})})}; });
lugares.forEach(q => q.m.on('add', () => q.m.getElement().style.setProperty('--c', SIM[q.p.tipo][0])));

/* parroquias y barrio */
const ZON = [['Parroquia Jubones', -3.2526, -79.9524, ''], ['Parroquia Machala', -3.2590, -79.9569, ''], ['Barrio 3 de Noviembre', -3.2574, -79.9524, 'b']].map(([n, y, x, c]) => L.marker([y, x], {interactive: false, keyboard: false, zIndexOffset: 900, icon: L.divIcon({className: 'zona ' + c, iconSize: [0, 0], html: `<span>${n}</span>`})}));

/* nombres de calles */
const rot = (l, c) => l.map(([y, x, a, n]) => Object.assign(L.marker([y, x], {interactive: false, keyboard: false, icon: L.divIcon({className: 'calle ' + c, iconSize: [0, 0], html: `<span style="--a:${a}deg">${esc(n)}</span>`})}), {dato: [y, x, a, n]}));
const nomD = rot(D.rotulos.dentro, ''), nomF = rot(D.rotulos.fuera, 'f');
map.createPane('nombres').style.zIndex = 440; [...nomD, ...nomF].forEach(m => { m.options.pane = 'nombres'; });
const poner = (l, si) => { if (si !== map.hasLayer(l)) si ? map.addLayer(l) : map.removeLayer(l); };
const ancho = {}; function nombres() {      // solo se escriben los que no chocan con otro
  const z = map.getZoom(), b = map.getBounds().pad(.05), M = $('#map').classList, puestos = []; M.toggle('cerca', z >= 17.4); M.toggle('lejos', z < 16.7);
  const cabe = m => { const [, , a, n] = m.dato, p = map.latLngToContainerPoint(m.getLatLng()), l = (ancho[n] ||= n.length * 5.6) / 2, u = Math.cos(a * Math.PI / 180), v = Math.sin(a * Math.PI / 180), P = [-1, -.6, -.2, .2, .6, 1].map(k => [p.x + u * l * k, p.y + v * l * k]); if (puestos.some(q => q.n === n && Math.hypot(q.p.x - p.x, q.p.y - p.y) < 260) || puestos.some(q => q.P.some(([x, y]) => P.some(([X, Y]) => Math.hypot(x - X, y - Y) < (z < 16.5 ? 34 : 17))))) return false; puestos.push({n, p, P}); return true; };
  const van = new Set(); if (E.calles && E.tema !== 'cuenca') { if (z >= 15.6) nomD.forEach(m => b.contains(m.getLatLng()) && cabe(m) && van.add(m)); if (z >= 16.8 && !E.satelite) nomF.forEach(m => b.contains(m.getLatLng()) && cabe(m) && van.add(m)); }
  [...nomD, ...nomF].forEach(m => poner(m, van.has(m)));
}
map.on('moveend zoomend', nombres);

/* sombra suave de lo que cubre cada servicio: va debajo de los terrenos para no cambiarles el color */
const TONO = {hospital: '#D81E05', escuelas: '#0A6FD6', parques: '#1FA34A'}; map.createPane('sombra').style.zIndex = 402; map.getPane('sombra').style.pointerEvents = 'none';
const sombra = L.geoJSON(CAPAS.radios.toGeoJSON(), {pane: 'sombra', interactive: false, style: {pane: 'sombra', stroke: false}});

/* pintar */
const op = {}; function estilos() {
  const v = vista(), s = E.sola, cl = v.clases;
  if (v.campo) CAPAS[v.id === 'cobertura' ? 'manzanas' : 'terrenos'].setStyle(f => { const i = clase(v, f.properties), si = s < 0 || s === i; return {fill: true, fillColor: cl[i][1], fillOpacity: si ? (E.satelite ? .62 : .88) : .07, color: E.satelite ? '#FFFFFF' : si ? '#FFFFFF' : '#D9D5E8', weight: .7, opacity: 1}; });
  if (v.id === 'relieve') CAPAS.altitud.setStyle(f => { const i = cl.findIndex(c => c[0] === f.properties.n); return {fillColor: cl[i][1], stroke: false, fillOpacity: s < 0 || s === i ? (E.satelite ? .55 : .85) : .07}; });
  if (v.id === 'cuenca') CAPAS.cuenca.setStyle(f => { const i = cl.findIndex(c => f.properties.modelo.startsWith(c[0])), si = s < 0 || s === i; return {fillColor: cl[i][1], color: cl[i][1], fillOpacity: si ? .16 : 0, opacity: si ? 1 : .12, weight: 2}; });
}
CAPAS.anegadas.setStyle(f => f.properties.precision === 'Tramo exacto' ? {color: '#1D4ED8', weight: 6, opacity: .95} : {color: '#1D4ED8', weight: 1.6, dashArray: '4 4', opacity: .95});
CAPAS.edificios.setStyle({stroke: false, fillColor: '#1E1B3A', fillOpacity: .2}); CAPAS.curvas.setStyle({color: '#7B4B2A', weight: 1, opacity: .7}); CAPAS.limite.setStyle({fill: false, color: '#1E1B3A', weight: 2.2}); CAPAS.parques.setStyle({fillColor: '#1FA34A', fillOpacity: .55, color: '#0F5A28', weight: 1.5});
CAPAS.cauce.setStyle({color: '#0077C8', weight: 3.5}); CAPAS.canal.setStyle({color: '#0077C8', weight: 3.5}); for (const k of ['vias', 'satelite', 'lugares', 'division']) map.removeLayer(CAPAS[k]);      // los lugares se dibujan con su símbolo
function capas() {
  const v = VER[E.tema], ciudad = E.tema !== 'cuenca';
  for (const k of ['cuenca', 'cauce', 'altitud', 'manzanas', 'parques', 'terrenos', 'curvas', 'canal']) poner(CAPAS[k], v.includes(k) && !(k === 'canal' && v.includes('cauce')));
  poner(CAPAS.anegadas, ciudad && (E.agua_calles || E.tema === 'riesgo' || (E.tema === 'hospital' && E.agua))); poner(CAPAS.edificios, ciudad && E.edificios); poner(CAPAS.satelite, E.satelite); poner(entorno, !E.satelite);
  const rd = E.radios && E.tema in RADIO, cr = TONO[E.tema]; poner(CAPAS.radios, rd); CAPAS.radios.setStyle(f => f.properties.servicio === RADIO[E.tema] ? {fill: false, color: E.satelite ? '#FFFFFF' : cr, weight: 1.4, dashArray: '3 4', opacity: .9} : {fill: false, opacity: 0});
  poner(sombra, rd); sombra.setStyle(f => ({stroke: false, fillColor: cr, fillOpacity: f.properties.servicio === RADIO[E.tema] ? (E.satelite ? .2 : .1) : 0}));
  lugares.forEach(q => poner(q.m, E.lugares && (SITIOS[E.tema] || []).includes(q.p.tipo) && (q.p.donde === 'Dentro del área' || E.tema === 'escuelas') && !(E.tema === 'escuelas' && q.p.nombre.startsWith('Academia')) && (E.tema !== 'hospital' || q.p.nombre === 'Hospital General Teófilo Dávila')));
  CAPAS.division.setStyle(f => f.properties.tipo === 'Barrio' ? {fillColor: '#6D28D9', fillOpacity: .1, color: '#6D28D9', weight: 3.5} : {fill: false, color: '#9A4E1C', weight: 1.7, dashArray: '5 4'}); poner(CAPAS.division, ciudad && E.division); ZON.forEach(m => poner(m, ciudad && E.division));
  CAPAS.limite.setStyle({color: E.satelite ? '#FFFFFF' : '#1E1B3A'}); estilos(); nombres();
}

/* encuadre: deja libre el sitio de las tarjetas */
function margen() {
  if (acostado.matches) return {paddingTopLeft: [282, 12], paddingBottomRight: [12, 56]};
  if (celular.matches) { const h = (E.sel ? $('#ficha') : $('#tema')).offsetHeight; return {paddingTopLeft: [10, 10], paddingBottomRight: [10, 78 + h + 8]}; }
  return {paddingTopLeft: [340, 14], paddingBottomRight: [document.body.classList.contains('est') ? 510 : E.sel && E.tema === 'hospital' ? 380 : 70, 128]};
}
const encuadra = (anima = true) => map.fitBounds(D.caja[E.tema === 'cuenca' ? 'cuenca' : 'area'], {...margen(), animate: anima, maxZoom: 18});
map.options.zoomSnap = .25; map.options.zoomDelta = .5; map.options.wheelPxPerZoomLevel = 90; CAPAS.satelite.options.maxNativeZoom = 18; CAPAS.satelite.options.maxZoom = 20;

/* tarjeta del tema */
function tarjeta() {
  const t = tema(), v = vista(); $('#tit').textContent = t.tit; $('#cifra').textContent = v.cifra; $('#que').textContent = v.que; $('#txt').textContent = v.txt; $('#pie').textContent = v.pie; $('#fu').textContent = 'Fuente: ' + v.fu + '.';
  $('#agua').hidden = !t.agua; document.querySelectorAll('#agua button').forEach(b => { b.classList.toggle('on', !!+b.dataset.a === E.agua); b.setAttribute('aria-pressed', !!+b.dataset.a === E.agua); });
  $('#clases').innerHTML = v.clases.map(([n, c, p, s], i) => `<li><button data-i="${i}" aria-pressed="${E.sola === i}" class="${E.sola === i ? 'on' : E.sola >= 0 ? 'off' : ''}"><i style="background:${c}"></i>${esc(n)}<span>${v.id === 'cuenca' ? '' : esc(s)}</span><b>${v.id === 'cuenca' ? esc(s.replace(' km²', '')) : num(p, 1) + ' %'}</b><em style="--p:${p}%;--c:${c}"></em></button></li>`).join('');
  document.querySelectorAll('#tira button').forEach(b => { const si = b.dataset.t === E.tema; b.classList.toggle('on', si); b.setAttribute('aria-current', si); });
  alto();
}
const alto = () => document.documentElement.style.setProperty('--hoja', (celular.matches && !acostado.matches ? (E.sel ? $('#ficha') : $('#tema')).offsetHeight + 4 : 0) + 'px');
function cambia(id, mover = true) {
  const antes = E.tema; E.tema = id; E.sola = -1; if (id !== 'hospital') E.agua = false; if (id === 'cuenca') cierra();
  $('#tema').scrollTop = 0; tarjeta(); capas(); lista(); if (E.sel) { ficha(E.sel); camino(); } history.replaceState(null, '', '#' + id); const b = $(`#tira [data-t=${id}]`), n = $('#tira'); n.scrollTo({left: b.offsetLeft - n.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth'});
  panel(true); if (mover && (antes === 'cuenca') !== (id === 'cuenca')) encuadra();
}

/* camino al hospital: se siguen los nodos de la red de calles hasta la puerta de emergencia */
let trazos = []; const quita = () => { trazos.forEach(l => map.removeLayer(l)); trazos = []; };
const ruta = (cod, k) => { const C = D.camino, r = []; for (let i = C.de[cod], n = 0; i >= 0 && n < 3000; i = C[k][i], n++) r.push([C.y[i], C.x[i]]); return [...r, C.fin]; };
function camino() {
  quita(); const s = E.sel; if (!s || s.clase !== 'terreno' || E.tema !== 'hospital' || !(s.p.cod in D.camino.de)) return;
  const pinta = (r, c, w, d) => trazos.push(L.polyline(r, {pane: 'camino', color: '#FFFFFF', weight: w + 4, interactive: false}).addTo(map), L.polyline(r, {pane: 'camino', color: c, weight: w, dashArray: d, interactive: false}).addTo(map));
  const n = ruta(s.p.cod, 'n'); if (!E.agua) return pinta(n, '#1E1B3A', 4); const a = ruta(s.p.cod, 'a'); if (a.join() !== n.join()) pinta(n, '#8F8BA6', 3, '2 7'); pinta(a, '#1E1B3A', 4);
}
const mira = () => trazos.length && map.fitBounds(L.featureGroup(trazos).getBounds(), {...(m => ({...m, paddingBottomRight: [m.paddingBottomRight[0], m.paddingBottomRight[1] + 34], paddingTopLeft: [m.paddingTopLeft[0], 24]}))(margen()), maxZoom: 17.5}); let movido = false; $('#map').addEventListener('pointerdown', () => { movido = true; }); $('#map').addEventListener('wheel', () => { movido = true; }, {passive: true});

/* ficha */
let borde = null; const fila = (a, b, c = '') => `<div><dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ''}</dd></div>`, m = v => num(v) + ' m';
const cuadro = c => `<i style="background:${c}"></i>`, RIE = Object.fromEntries(D.temas[0].val.map((v, i) => [v, D.temas[0].clases[i][1]]));
const CALLE = {No: 'No', 'Calle nombrada': 'Sí, sin tramo preciso', 'Tramo exacto': 'Sí, en ese tramo'};
function ficha(s) {
  const p = s.p; let tit, sub, d, pie = '', pie0 = '';
  if (s.clase === 'terreno') {
    tit = p.uso; sub = `Terreno ${p.cod} · ${num(p.area)} m²`; pie0 = `Parroquia ${p.parr}${+p.bar ? ', barrio 3 de Noviembre' : ''}`; d = fila('Riesgo de anegamiento', cuadro(RIE[p.riesgo]) + p.riesgo) + fila('Altura', num(p.cota, 2) + ' m', p.terreno + ' del sector') + fila('Valor de referencia', '80 USD/m²', 'Guía del curso; no es un avalúo') + fila('Su calle salió en prensa con agua', CALLE[p.calle]) + (p.lote ? fila('Habitantes (estimado)', num(p.hab)) + fila('Hospital, por las calles', m(p.c_hos), +p.aum > 0 ? `Con agua: ${num(p.aum, 1)} % más` : 'Con agua: igual') + fila('Escuela, en línea recta', m(p.d_esc), esc(p.escuela)) + fila('Parque, en línea recta', m(p.d_par)) : '');
    if (p.lote) pie = E.tema !== 'hospital' ? '<button class="ir" data-ir="hospital">Ver su camino al hospital</button>' : E.agua && +p.aum > 0 && ruta(p.cod, 'a').join() !== ruta(p.cod, 'n').join() ? '<p class="trazo"><span style="--c:#1E1B3A">Con agua</span><span style="--c:#8F8BA6">Sin lluvia</span></p>' : '';
  } else if (s.clase === 'lugar') { tit = p.nombre; sub = p.tipo; d = fila('Ubicación', p.donde) + (+p.capacidad ? fila('Camas', num(p.capacidad)) : ''); }
  else if (s.clase === 'anegada') { tit = p.calle; sub = 'Calle con agua según la prensa'; d = fila('Fechas', esc(p.fechas)) + fila('Tramo', esc(p.tramo)) + fila('Largo', m(p.longitud_m)) + fila('Fuente', esc(p.fuente)); }
  else if (s.clase === 'manzana') { tit = 'Manzana ' + p.manzana; sub = p.calles; d = fila('Con plantas', num(p.verde, 1) + ' %', 'según el satélite') + fila('Superficie', num(p.area) + ' m²') + fila('Terrenos', num(p.n)) + fila('Habitantes (estimado)', num(p.hab)); }
  else if (s.clase === 'parque') { tit = p.nombre; sub = 'Área verde'; d = fila('Superficie', num(p.area_m2) + ' m²') + fila('Ubicación', p.donde); }
  else { tit = p.nombre; sub = `Vía ${p.tipo_via.toLowerCase()}`; d = fila('Sentido', p.sentido) + fila('Ancho entre fachadas', num(p.ancho_m, 1) + ' m'); }
  const f = $('#ficha'); f.innerHTML = `<header><div><h2>${esc(tit)}</h2><p>${esc(sub)}</p>${pie0 ? `<p>${pie0}</p>` : ''}</div><button class="ico x" aria-label="Cerrar"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header><dl>${d}</dl>${pie}`; f.hidden = false; f.scrollTop = 0; $('#capas').hidden = true; $('#b-capas').classList.remove('on'); $('#tema').hidden = celular.matches && !acostado.matches; alto(); panel();
}
function elige(s) {
  E.sel = s; if (celular.matches) E.est = false; if (borde) map.removeLayer(borde); borde = null;
  if (s.f && s.f.geometry.type !== 'Point') borde = L.geoJSON(s.f, {pane: 'elegido', interactive: false, style: {pane: 'elegido', fill: false, color: s.clase === 'anegada' ? '#F43F5E' : '#1E1B3A', weight: ['terreno', 'parque', 'manzana'].includes(s.clase) ? 3 : 5}}).addTo(map);
  ficha(s); camino(); if (trazos.length) return mira(); if (!celular.matches && s.ll) { const q = map.latLngToContainerPoint(s.ll), x = innerWidth - 385; if (q.x > x && q.y < $('#ficha').offsetHeight + 30) map.panBy([q.x - x + 30, 0]); }
  if (celular.matches && s.ll) { const y = map.latLngToContainerPoint(s.ll).y, libre = $('#map').clientHeight - 78 - $('#ficha').offsetHeight; if (y > libre - 30) map.panBy([0, y - libre / 2]); }
}
function cierra() { E.sel = null; if (borde) map.removeLayer(borde); borde = null; quita(); $('#ficha').hidden = true; $('#tema').hidden = false; alto(); panel(); }

/* estadísticas: se abren al lado del mapa y siguen al tema */
let puesto = ''; function panel(nuevo) {
  const si = E.est && !E.sel, b = document.body.classList, antes = b.contains('est'); b.toggle('est', si); $('#est').hidden = !si; for (const k of ['#b-est', '#b-est2']) { $(k).classList.toggle('on', si); $(k).setAttribute('aria-expanded', si); } GRAF.oculta(); if (!si) return;
  document.querySelectorAll('#est [data-e]').forEach(x => { if (x.dataset.e === 'tema') x.textContent = tema().nom; x.classList.toggle('on', x.dataset.e === E.hoja); x.setAttribute('aria-pressed', x.dataset.e === E.hoja); });
  const k = E.hoja === 'sector' ? 'sector' : E.tema; if (k !== puesto) { puesto = k; GRAF.pon($('#graf'), D.est[k]); $('#graf').scrollTop = 0; if (k === 'sector') { const d = document.createElement('button'); d.className = 'ir'; d.textContent = 'Descargar los terrenos en una tabla (CSV)'; d.onclick = baja; $('#graf').append(d); } }
  if (!antes && !nuevo && !celular.matches && !movido) encuadra();
}
function abre(v = !E.est) { if (v && E.sel) cierra(); E.est = v; if (!v) { suelta(); } panel(); if (!v && !celular.matches && !movido) encuadra(); }
const suelta = () => { if (!E.sel && borde) { map.removeLayer(borde); borde = null; } };
function senala(tipo, v) {      // al tocar una fila de un gráfico
  suelta(); if (celular.matches) { abre(false); } let q;
  if (tipo === 'manzana' && (q = F('manzanas').find(f => f.properties.manzana === v))) { if (celular.matches) return elige({clase: 'manzana', p: q.properties, f: q, ll: L.latLng((q.caja[1] + q.caja[3]) / 2, (q.caja[0] + q.caja[2]) / 2)}); borde = L.geoJSON(q, {pane: 'elegido', interactive: false, style: {pane: 'elegido', fill: false, color: '#1E1B3A', weight: 4}}).addTo(map); }
  if (tipo === 'lugar' && (q = lugares.find(l => l.p.nombre === v))) borde = L.circleMarker(q.ll, {pane: 'elegido', radius: 17, color: '#1E1B3A', weight: 3, fill: false, interactive: false}).addTo(map);
  if (borde) map.fitBounds(borde.getBounds ? borde.getBounds() : [borde.getLatLng(), borde.getLatLng()], {...margen(), maxZoom: 17});
}
function baja() {
  const C = [['cod', 'Terreno'], ['mz', 'Manzana'], ['uso', 'Uso'], ['area', 'Superficie m2'], ['edif', 'Edificios'], ['hab', 'Habitantes estimados'], ['cota', 'Altura msnm'], ['riesgo', 'Riesgo'], ['c_hos', 'Hospital por calles m'], ['aum', 'Aumento con agua %'], ['d_esc', 'Escuela m'], ['escuela', 'Escuela cercana'], ['d_par', 'Parque m']], solo = ['c_hos', 'aum', 'd_esc', 'escuela', 'd_par'];
  const t = [C.map(c => c[1]).join(';'), ...datos('terrenos').map(p => C.map(([k]) => !+p.lote && solo.includes(k) ? '' : typeof p[k] === 'number' ? String(p[k]).replace('.', ',') : p[k]).join(';'))].join('\r\n'), a = Object.assign(document.createElement('a'), {href: URL.createObjectURL(new Blob(['\ufeff' + t], {type: 'text/csv'})), download: 'terrenos_rosa_serrano.csv'}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* qué se tocó */
const F = k => window['json_' + D.capas[k]].features, partes = g => g.type.startsWith('Multi') ? g.coordinates : [g.coordinates];
for (const f of [...F('terrenos'), ...F('parques'), ...F('manzanas')]) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const q of partes(f.geometry)) for (const [x, y] of q[0]) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } f.caja = [a, b, c, d]; }
const anillo = (r, x, y) => { let s = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) s = !s; return s; };
const dentro = (f, x, y) => x >= f.caja[0] && x <= f.caja[2] && y >= f.caja[1] && y <= f.caja[3] && partes(f.geometry).some(q => anillo(q[0], x, y) && !q.slice(1).some(h => anillo(h, x, y)));
const cerca = (fs, pt) => { let g = [1e9]; for (const f of fs) for (const l of partes(f.geometry)) { const P = l.map(([x, y]) => map.latLngToContainerPoint([y, x])); for (let i = 1; i < P.length; i++) { const d = L.LineUtil.pointToSegmentDistance(pt, P[i - 1], P[i]); if (d < g[0]) g = [d, f]; } } return g; };
map.on('click', e => {
  $('#capas').hidden = true; $('#b-capas').classList.remove('on'); $('#halla').hidden = true; if (E.tema === 'cuenca') return;
  const pt = e.containerPoint, {lat: y, lng: x} = e.latlng, dedo = celular.matches ? 18 : 13; let g = [1e9]; lugares.forEach(q => { if (map.hasLayer(q.m)) { const d = map.latLngToContainerPoint(q.ll).distanceTo(pt); if (d < g[0]) g = [d, q]; } });
  if (g[0] < dedo) return elige({clase: 'lugar', p: g[1].p, ll: e.latlng}); let q;
  if (E.tema === 'parques' && (q = F('parques').find(f => dentro(f, x, y)))) return elige({clase: 'parque', p: q.properties, f: q, ll: e.latlng});
  if (E.tema === 'cobertura' && (q = F('manzanas').find(f => dentro(f, x, y)))) return elige({clase: 'manzana', p: q.properties, f: q, ll: e.latlng});
  if ((q = F('terrenos').find(f => dentro(f, x, y)))) return elige({clase: 'terreno', p: q.properties, f: q, ll: e.latlng});
  if (map.hasLayer(CAPAS.anegadas) && (q = cerca(F('anegadas'), pt))[0] < dedo) return elige({clase: 'anegada', p: q[1].properties, f: q[1], ll: e.latlng});
  if ((q = cerca(F('vias'), pt))[0] < dedo) return elige({clase: 'via', p: q[1].properties, f: q[1], ll: e.latlng}); cierra();
});

/* capas a gusto */
const OPC = [['lugares', 'Equipamientos', () => E.tema in SITIOS], ['calles', 'Nombres de calles', () => true], ['division', 'Parroquias y barrio', () => E.tema !== 'cuenca'], ['edificios', 'Edificios', () => E.tema !== 'cuenca'], ['agua_calles', 'Calles con agua según la prensa', () => !['cuenca', 'riesgo'].includes(E.tema) && !E.agua], ['radios', 'Radio de servicio', () => E.tema in RADIO], ['satelite', 'Imagen satelital', () => true]];
function lista() { $('#lista').innerHTML = OPC.map(([k, n, s]) => { const fijo = k === 'agua_calles' && (E.tema === 'riesgo' || E.agua); return `<label class="${s() ? '' : 'no'}">${n}<input type="checkbox" data-k="${k}" ${E[k] || fijo ? 'checked' : ''} ${s() ? '' : 'disabled'}></label>`; }).join(''); }
$('#lista').addEventListener('change', e => { E[e.target.dataset.k] = e.target.checked; capas(); });
let fallas = 0; CAPAS.satelite.on('tileerror', () => { if (++fallas === 4 && E.satelite) { E.satelite = false; capas(); lista(); aviso('La imagen satelital necesita internet.'); } }).on('tileload', () => { fallas = 0; });
function aviso(t) { const l = document.createElement('p'); l.style.cssText = 'padding:8px 0 4px;border-top:1px solid var(--linea);color:#B42318;font-size:12.5px'; l.setAttribute('role', 'status'); l.textContent = t; $('#lista').append(l); }

/* buscador */
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), q = $('#q'); let res = [], pos = 0;
function busca() { const t = llano(q.value.trim()); res = t ? D.buscar.filter(b => llano(b[0]).includes(t)).sort((a, b) => llano(b[0]).startsWith(t) - llano(a[0]).startsWith(t)).slice(0, 7) : []; pos = 0; $('#halla').hidden = !t; $('#halla').innerHTML = res.length ? res.map((b, i) => `<li><button type="button" data-i="${i}" class="${i ? '' : 'on'}">${esc(b[0])}<span>${b[1]}</span></button></li>`).join('') : '<li class="nada">No está en el sector.</li>'; }
function ir(b) {
  q.value = b[0]; q.blur(); $('#halla').hidden = true; $('#busca').classList.remove('on'); if (E.tema === 'cuenca') cambia('riesgo', false);
  if (b[1] === 'Barrio') { cierra(); E.division = true; capas(); lista(); movido = true; map.fitBounds(b[2], {...margen(), maxZoom: 18}); }
  else if (b[1] === 'Calle') { const f = F('vias').filter(f => f.properties.nombre === b[0]); elige({clase: 'via', p: f[0].properties, f: {type: 'FeatureCollection', features: f, geometry: {type: 'x'}}}); map.fitBounds(b[2], {...margen(), maxZoom: 18}); }
  else { const l = lugares.find(l => l.p.nombre === b[0]), k = F('parques').find(f => f.properties.nombre === b[0]); if (l) { if (!(SITIOS[E.tema] || []).includes(l.p.tipo)) cambia('uso', false); elige({clase: 'lugar', p: l.p}); } else if (k) { cambia('parques', false); elige({clase: 'parque', p: k.properties, f: k}); } map.fitBounds([b[2], b[2]], {...margen(), maxZoom: 18}); }
}
q.addEventListener('input', busca); $('#busca').addEventListener('submit', e => { e.preventDefault(); if (res[pos]) ir(res[pos]); });
q.addEventListener('keydown', e => { if (e.key === 'Escape') { $('#halla').hidden = true; $('#busca').classList.remove('on'); } if (!res.length || !/Arrow(Down|Up)/.test(e.key)) return; e.preventDefault(); pos = (pos + (e.key === 'ArrowDown' ? 1 : res.length - 1)) % res.length; document.querySelectorAll('#halla button').forEach((b, i) => b.classList.toggle('on', i === pos)); });
$('#halla').addEventListener('click', e => { const b = e.target.closest('button'); if (b) ir(res[+b.dataset.i]); });

/* botones */
const hoja = k => { document.querySelectorAll('#info [data-p]').forEach(b => { b.classList.toggle('on', b.dataset.p === k); b.setAttribute('aria-selected', b.dataset.p === k); }); document.querySelectorAll('#info [data-h]').forEach(d => { d.hidden = d.dataset.h !== k; }); $('#info').scrollTop = 0; };
$('#b-est').onclick = () => abre(); $('#b-est2').onclick = e => { e.stopPropagation(); E.hoja = 'tema'; sube(false); abre(); };
$('#est').addEventListener('click', e => { const x = e.target.closest('[data-e]'), f = e.target.closest('[data-ir]'); if (e.target.closest('.x')) abre(false); else if (x) { E.hoja = x.dataset.e; panel(); } else if (f) senala(f.dataset.ir, f.dataset.v); });
$('#tira').innerHTML = D.temas.map(t => `<button data-t="${t.id}"><img src="atlas/mini_${t.id}.png" alt="" width="88" height="56">${t.nom}</button>`).join('');
$('#tira').addEventListener('click', e => { const b = e.target.closest('button'); if (b) cambia(b.dataset.t); });
$('#clases').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; E.sola = E.sola === i ? -1 : i; tarjeta(); estilos(); $(`#clases [data-i="${i}"]`).focus({preventScroll: true}); });
$('#agua').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; E.agua = !!+b.dataset.a; E.sola = -1; tarjeta(); capas(); lista(); if (E.sel) { ficha(E.sel); camino(); } });
$('#ficha').addEventListener('click', e => { if (e.target.closest('.x')) cierra(); const b = e.target.closest('.ir'); if (b) { cambia(b.dataset.ir); mira(); } });
const sube = v => { const t = $('#tema'); if (v !== false) { $('#capas').hidden = true; $('#b-capas').classList.remove('on'); } t.classList.toggle('sube', v); $('#b-sube').setAttribute('aria-expanded', t.classList.contains('sube')); alto(); if (celular.matches && !movido) encuadra(); };
$('#b-sube').onclick = () => sube(); $('#tema .cab').onclick = () => celular.matches && sube();
$('#b-mas').onclick = () => map.zoomIn(.5); $('#b-menos').onclick = () => map.zoomOut(.5); $('#b-todo').onclick = () => { movido = false; encuadra(); };
$('#b-capas').onclick = () => { const c = $('#capas'), si = c.hidden; if (si) lista(); c.hidden = !si; $('#b-capas').classList.toggle('on', si); $('#b-capas').setAttribute('aria-expanded', si); if (si && !celular.matches && E.sel) cierra(); if (si && celular.matches) sube(false); };
$('#b-busca').onclick = () => { $('#capas').hidden = true; $('#b-capas').classList.remove('on'); $('#busca').classList.add('on'); q.focus(); }; $('#b-info').onclick = () => { hoja('proy'); $('#info').showModal(); }; $('#info .pest').addEventListener('click', e => e.target.dataset.p && hoja(e.target.dataset.p)); $('#info').addEventListener('click', e => { if (e.target.id === 'info' || e.target.closest('.cierra')) $('#info').close(); });
document.addEventListener('click', e => { if (!e.target.closest('#busca,#b-busca')) { $('#halla').hidden = true; $('#busca').classList.remove('on'); } });
document.addEventListener('gesturestart', e => { if (!e.target.closest('#map')) e.preventDefault(); });
for (const c of [celular, acostado]) c.addEventListener('change', () => { $('#tema').hidden = !!E.sel && celular.matches && !acostado.matches; map.invalidateSize(); alto(); encuadra(false); });
addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h in VER && h !== E.tema) cambia(h); });

const h = location.hash.slice(1); E.tema = h in VER ? h : 'riesgo'; map.invalidateSize(); tarjeta(); capas(); lista(); E.est = innerWidth >= 1360 && innerHeight > 600; panel(); encuadra(false); tarjeta();
window.ATLAS = {E, cambia, elige, cierra, ruta, F, vista, clase, encuadra};      // para las pruebas
})();
