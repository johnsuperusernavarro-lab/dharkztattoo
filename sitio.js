{
const D = window.DATOS, $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
const E = D.estilos, T = D.trabajos;
const ICONO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-5-6 5z"/></svg>';

/* ---------- Mi plancha: hasta tres diseños guardados ---------- */
const ITEMS = {};
E.forEach(e => { ITEMS['e-' + e.archivo] = { tipo: 'estilo', nombre: e.nombre, mini: `img/estilos/${e.archivo}-mini.webp` }; });
T.forEach(t => { ITEMS['t-' + t.archivo] = { tipo: 'trabajo', nombre: t.nombre, mini: `img/${t.archivo}-mini.webp` }; });
let P = [];
try { P = (JSON.parse(localStorage.getItem('dharkz-plancha')) || []).filter(k => ITEMS[k]).slice(0, 3); } catch {}
const boton = k => `<button type="button" class="guardar" data-guarda="${k}">${ICONO}<span></span></button>`;
let aviso;
function alternar(k) {
  const i = P.indexOf(k);
  if (i >= 0) P.splice(i, 1);
  else if (P.length === 3) {
    const pl = $('plancha');
    pl.classList.remove('llena-ya'); void pl.offsetWidth; pl.classList.add('llena-ya');
    $('plancha-texto').textContent = 'Plancha llena. Quita uno para cambiarlo';
    pl.classList.remove('con'); clearTimeout(aviso); aviso = setTimeout(() => pintarPlancha(), 2600);
    return;
  } else { P.push(k); try { navigator.vibrate?.(14); } catch {} }
  try { localStorage.setItem('dharkz-plancha', JSON.stringify(P)); } catch {}
  pintarPlancha(i < 0 ? k : ''); pintar();
}
function pintarPlancha(nueva) {
  clearTimeout(aviso);
  $('ranuras').innerHTML = [0, 1, 2].map(i => { const k = P[i], x = ITEMS[k];
    return x ? `<li class="${k === nueva ? 'llena' : ''}" style="border:0"><button type="button" data-guarda="${k}" aria-label="Quitar ${x.nombre} de la plancha"><img src="${x.mini}" alt=""></button></li>` : '<li></li>'; }).join('');
  $('plancha-texto').textContent = P.length ? `Mi plancha: ${P.length} de 3` : 'Guarda lo que te guste';
  $('plancha').classList.toggle('con', !!P.length); $('plancha').classList.toggle('vacia', !P.length);
  $('usar').hidden = !P.length;
  $$('.guardar').forEach(b => {
    const si = P.includes(b.dataset.guarda), n = ITEMS[b.dataset.guarda]?.nombre;
    b.setAttribute('aria-pressed', si);
    b.setAttribute('aria-label', `Guardar ${n} en mi plancha`);
    b.querySelector('span').textContent = si ? 'Guardado' : 'Guardar en mi plancha';
  });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-guarda]'); if (b) alternar(b.dataset.guarda); });

/* ---------- Letras recortadas: cada una con su tipografía, algunas sobre una placa ---------- */
const CORTES = ['g', 'a', 'cp', 'g', 'b', 'ap', 'g', 'c', 'a', 'gp', 'b', 'a'];
/* Para que se lea: la i siempre en minúscula, con su punto, y la l siempre en mayúscula */
const corte = (l, n) => /[ií]/.test(l) ? ['c', 'b', 'cp'][n % 3] : l === 'l' ? ['a', 'ap', 'a'][n % 3] : CORTES[n % CORTES.length];
function recorta(el, desde = 0) {
  const t = el.textContent.trim(); let n = desde, i = 0;
  el.innerHTML = `<span class="oculto">${t}</span><span class="rec" aria-hidden="true">${t.split(/\s+/).map(p => `<span class="pal">${[...p].map(l => `<i class="${corte(l, n++)}" style="--n:${i++}">${l}</i>`).join('')}</span>`).join(' ')}</span>`;
}
$$('.opciones a').forEach((a, i) => recorta(a, i * 5));

/* ---------- Corte: tres tajos cruzan la pantalla y del otro lado ya estás en la sección ---------- */
let cortando = false;
function llegar(d) {
  const y = d.id === 'inicio' ? 0 : d.getBoundingClientRect().top + scrollY;
  scrollTo({ top: y, behavior: 'instant' });
  try { history.pushState(null, '', '#' + d.id); } catch {}
  const t = d.querySelector('h1,h2'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); }
}
function corta(d, nombre) {
  if (quieto.matches) return llegar(d);
  if (cortando) return; cortando = true;
  const c = $('corte'), b = c.lastElementChild; b.textContent = nombre; recorta(b, 2);
  c.classList.add('va');
  setTimeout(() => llegar(d), 440);
  setTimeout(() => { c.classList.remove('va'); cortando = false; }, 1000);
}

/* ---------- Menú ---------- */
const menu = $('menu');
$('abre-menu').addEventListener('click', () => { menu.showModal(); });
$('menu-cerrar').addEventListener('click', () => menu.close());

/* ---------- Inicio ---------- */
for (const l of $$('.opciones')) l.addEventListener('keydown', e => {
  const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return;
  const a = $$('a', l); e.preventDefault(); a[(a.indexOf(document.activeElement) + d + a.length) % a.length].focus();
});
const ops = $$('#opciones a'), fondos = $$('.fondo');
let opcion = 0;
function elegir(i) {
  opcion = (i + ops.length) % ops.length;
  const id = ops[opcion].hash.slice(1);
  ops.forEach((a, n) => a.classList.toggle('elegida', n === opcion));
  if ($('inicio').dataset.color !== id) fondos.forEach(f => { f.classList.toggle('antes', f.classList.contains('activo')); f.classList.toggle('activo', f.dataset.de === id); });
  $('inicio').dataset.color = id; $('rayos').style.rotate = `${opcion * 17}deg`;
}
ops.forEach((a, i) => { a.addEventListener('pointerenter', () => elegir(i)); a.addEventListener('focus', () => elegir(i)); });
let x0 = null;
$('fondos').addEventListener('pointerdown', e => { x0 = e.clientX; });
addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) elegir(opcion + (dx < 0 ? 1 : -1)); });
addEventListener('pointercancel', () => { x0 = null; });

/* ---------- Estilos ---------- */
$('laminas').innerHTML = E.map(e => `<img src="img/estilos/${e.archivo}.webp" alt="" loading="lazy">`).join('');
$('pasos-estilo').innerHTML = E.map(e => `<li><h3>${e.nombre}</h3><p>${e.texto}</p>${boton('e-' + e.archivo)}</li>`).join('');
$$('#pasos-estilo h3').forEach((h, i) => recorta(h, i * 3 + 1));
/* Selector: como elegir personaje, salta directo a un estilo sin pasar por los demás */
$('selector').innerHTML = E.map((e, i) => `<li><button type="button" data-ir="${i}" aria-label="${e.nombre}"><img src="img/estilos/${e.archivo}-mini.webp" alt="" loading="lazy"></button></li>`).join('');
const fichas = $$('#selector button');
$('selector').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const r = pasosE[b.dataset.ir].getBoundingClientRect();
  const arriba = innerWidth <= 820 ? $$('.vitrina')[0].offsetHeight : (innerHeight - r.height) / 2;
  scrollTo({ top: r.top + scrollY - arriba, behavior: 'instant' });
});
const laminas = $$('#laminas img'), pasosE = $$('#pasos-estilo li');
let estilo = -1;
const telas = $$('.tela i');
telas.forEach(t => t.addEventListener('animationend', () => { $('estilos').style.setProperty('--c', E[estilo].color); telas.forEach(x => x.classList.remove('crece')); }));
function verEstilo(i) {
  if (i === estilo) return;
  laminas.forEach((m, n) => { m.classList.toggle('sale', n === estilo); m.classList.toggle('entra', n === i); });
  pasosE.forEach((p, n) => p.classList.toggle('vista', n === i));
  const s = $('estilos').style, salta = estilo < 0 || quieto.matches;
  if (!salta) s.setProperty('--c', E[estilo].color);   // el color nuevo crece como una mancha sobre el anterior
  estilo = i; s.setProperty('--l', E[i].letra);
  if (salta) s.setProperty('--c', E[i].color);
  else telas.forEach(t => { t.style.background = E[i].color; t.classList.remove('crece'); void t.offsetWidth; t.classList.add('crece'); });
  $('rotulo').textContent = E[i].real ? 'Trabajo de DharkzTattoo' : 'Imagen de ejemplo';
  fichas.forEach((f, n) => n === i ? f.setAttribute('aria-current', 'true') : f.removeAttribute('aria-current'));
}

/* ---------- Trabajos ---------- */
$('muro').innerHTML = T.map((t, i) => `<li><button type="button" class="ver" data-i="${i}"><img src="img/${t.archivo}.webp" width="${t.ancho}" height="${t.alto}" alt="${t.alt}" loading="lazy"><span>${t.nombre}</span></button>${boton('t-' + t.archivo)}</li>`).join('');
const visor = $('visor');
let pieza = 0;
function ver(i) {
  pieza = (i + T.length) % T.length;
  const t = T[pieza];
  $('v-img').src = `img/${t.archivo}.webp`; $('v-img').alt = t.alt;
  $('v-nombre').textContent = t.nombre; $('v-datos').textContent = [t.estilo, t.zona].filter(Boolean).join(', ');
  $('v-guardar').dataset.guarda = 't-' + t.archivo; $('v-guardar').innerHTML = ICONO + '<span></span>';
  const m = D.modoTatuarse && t.modo; $('v-modo').hidden = !m; if (m) $('v-modo').href = `${D.modoTatuarse}index.html#d=${t.modo}`;
  pintarPlancha();
}
$('muro').addEventListener('click', e => { const b = e.target.closest('.ver'); if (b) { ver(+b.dataset.i); visor.showModal(); } });
$('v-ant').addEventListener('click', () => ver(pieza - 1));
$('v-sig').addEventListener('click', () => ver(pieza + 1));
$('v-cerrar').addEventListener('click', () => visor.close());
visor.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) ver(pieza + d); });
/* ---------- Modo Tatuarse: el personaje gira con el scroll o con el dedo ---------- */
const VISTAS = 24; let giroMano = 0, giroScroll = 0, vistaPuesta = -1;
function girar() {
  const v = ((Math.round(giroScroll + giroMano) % VISTAS) + VISTAS) % VISTAS; if (v === vistaPuesta) return; vistaPuesta = v;
  $('maniqui-fig').style.backgroundPosition = `${v % 6 * 20}% ${Math.floor(v / 6) * 100 / 3}%`;
}
if (D.modoTatuarse) {
  $('modo-ir').href = D.modoTatuarse + 'index.html'; $('modo-listo').hidden = false; $$('.beta')[0].hidden = false; $('modo-pronto').hidden = true; $('maniqui').hidden = false; $('modo').classList.add('con-maniqui');
  const flash = T.filter(t => t.modo).slice(0, 4);
  $('modo-flash').innerHTML = flash.map(t => `<li><a href="${D.modoTatuarse}index.html#d=${t.modo}" aria-label="Probar ${t.nombre} en 3D"><img src="${D.modoTatuarse}disenos/${t.modo === 'todo' ? 'todo-tiene-su-tiempo' : t.modo}.webp" alt="" loading="lazy"></a></li>`).join('');
  const fig = $('maniqui-fig'); let g = null;
  new IntersectionObserver((e, o) => { if (!e[0].isIntersecting) return; o.disconnect(); fig.classList.add('lista');
    if (!navigator.connection?.saveData) for (const u of ['lib/three.min.js', 'escena.js', 'cuerpo.js', 'cuerpos/malla.bin', 'cuerpos/m-media-media.bin']) { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = D.modoTatuarse + u; document.head.append(l); } }, { rootMargin: '60% 0px' }).observe($('modo'));
  fig.addEventListener('pointerdown', e => { g = { x: e.clientX, v: giroMano }; fig.setPointerCapture(e.pointerId); });
  fig.addEventListener('pointermove', e => { if (g) { giroMano = g.v + (e.clientX - g.x) / 16; girar(); } });
  for (const ev of ['pointerup', 'pointercancel']) fig.addEventListener(ev, () => { g = null; });
}

const cintas = $$('.cinta p');
/* ---------- Scroll: siempre el nativo; aquí solo se lee la posición ---------- */
const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const secciones = ['estilos', 'trabajos', 'modo'].map($), enlaces = $$('.barra nav a');
let pedido = false;
function leer() {
  pedido = false;
  const vh = innerHeight, caja = id => $(id).getBoundingClientRect();
  $('tinta').style.setProperty('--avance', entre(scrollY / (document.documentElement.scrollHeight - vh)));
  const p = caja('proceso'), a = entre(-p.top / (p.height - vh)), y = quieto.matches ? .5 : entre((a - .12) / .7);
  $('lienzo').style.setProperty('--y', y);
  $$('#frases li').forEach((f, i) => f.classList.toggle('vista', i === (y <= 0 ? 0 : y < 1 ? 1 : 2)));
  const movil = innerWidth <= 820, mira = movil ? vh * .66 : vh * .5;
  let cerca = 0, d = 1e9;
  pasosE.forEach((li, i) => { const r = li.getBoundingClientRect(), m = Math.abs(entre(mira, r.top, r.bottom) - mira); if (m < d) { d = m; cerca = i; } });
  verEstilo(cerca);
  $$('.flor[data-mueve]').forEach(f => { const r = f.parentElement.getBoundingClientRect(); if (r.top < vh && r.bottom > 0 && !quieto.matches) f.style.translate = `0 ${(r.top / vh * f.dataset.mueve).toFixed(1)}px`; });
  const ci = caja('cintas'); if (ci.top < vh && ci.bottom > 0 && !quieto.matches) cintas.forEach((p, i) => { p.style.transform = `translateX(${(i ? ci.bottom / vh * 26 - 32 : -ci.bottom / vh * 26).toFixed(2)}%)`; });
  const m = caja('modo');
  $$('.modo .flor')[0].style.setProperty('--brota', quieto.matches ? 1 : entre((vh * .8 - m.top) / (vh * .75)));
  if (m.top < vh && m.bottom > 0) { giroScroll = quieto.matches ? 2 : 2 - entre((m.top) / vh, -1, 1) * 7; girar(); $('maniqui').style.setProperty('--sube', quieto.matches ? 1 : entre((vh - m.top) / (vh * .7))); }
  const c = caja('cita');
  document.body.classList.toggle('en-inicio', caja('inicio').bottom > vh * .35);
  document.body.classList.toggle('sin-plancha', caja('estilos').top > vh * .6 || c.top < vh * .7);
  secciones.forEach((s, i) => { const r = s.getBoundingClientRect(); r.top < vh / 2 && r.bottom > vh / 2 ? enlaces[i].setAttribute('aria-current', 'true') : enlaces[i].removeAttribute('aria-current'); });
}
const pide = () => { if (!pedido) { pedido = true; requestAnimationFrame(leer); } };
addEventListener('scroll', pide, { passive: true });
addEventListener('resize', pide);

/* ---------- Cita: se responde tocando, avanza sola y solo se escribe el nombre ---------- */
const TEMAS = ['Flores', 'Animales', 'Calaveras', 'Letras', 'Rostros', 'Símbolos', 'Cubrir un tatuaje', 'Ayúdenme con la idea'];
const ZONAS = ['Cabeza', 'Cuello', 'Hombro', 'Pecho', 'Costado', 'Abdomen', 'Espalda', 'Brazo', 'Antebrazo', 'Mano', 'Muslo', 'Espinilla', 'Pantorrilla', 'Pie', 'Aún no lo sé'];
const TAMANOS = [['Pequeño', 'Hasta 5 cm', 'Como tu pulgar', 26], ['Mediano', 'De 5 a 12 cm', 'Como tu palma', 48], ['Grande', 'De 12 a 25 cm', 'Como tu mano abierta', 74], ['Pieza completa', 'Más de 25 cm', 'Cubre toda la zona', 100]];
const DIAS = ['Entre semana', 'Fin de semana', 'Cualquiera'], HORAS = ['Mañana', 'Tarde', 'Cualquiera'];
const op = (tipo, n, v, dentro = v) => `<label class="op"><input type="${tipo}" name="${n}" value="${v}"><span>${dentro}</span></label>`;
$('temas').innerHTML = TEMAS.map(t => op('checkbox', 'temas', t)).join('');
$('zonas').innerHTML = ZONAS.map(z => op('radio', 'zona', z)).join('');
$('tamanos').innerHTML = TAMANOS.map(([n, d, c, t]) => op('radio', 'tamano', n, `<i style="--t:${t}%"></i><b>${n}</b><small>${c}</small><small>${d}</small>`)).join('');
$('dias').innerHTML = DIAS.map(d => op('radio', 'dia', d)).join('');
$('horas').innerHTML = HORAS.map(d => op('radio', 'hora', d)).join('');

const LS = 'dharkz-cita-3';
let S = { paso: 0, temas: [], idea: '', zona: '', tamano: '', dia: '', hora: '', nombre: '' };
try { S = { ...S, ...JSON.parse(sessionStorage.getItem(LS)) }; } catch {}
/* Imagen propia (opcional) y su prueba en 3D. Viven solo en esta pestaña: nada se sube a ningún servidor. */
const IMG = 'dharkz-cita-img', TRES = 'dharkz-cita-3d', saca = k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } };
let img = null, prueba = null, llegada = -1;
function traeImagen() {
  img = saca(IMG); prueba = saca(TRES); if (!img || prueba?.img !== img.id) prueba = null; if (!prueba?.nueva) return false;
  delete prueba.nueva; prueba.medida = prueba.medida.replace(/ /g, '\u00a0'); try { sessionStorage.setItem(TRES, JSON.stringify(prueba)); } catch {}
  S.zona = zonaDe(prueba.zona) || S.zona; S.tamano = TAMANOS[prueba.cm <= 5 ? 0 : prueba.cm <= 12 ? 1 : prueba.cm <= 25 ? 2 : 3][0];
  const f = FALTA.findIndex(f => f()); S.paso = llegada = f < 0 ? 4 : f; return true;
}
const form = $('form'), pasos = $$('.paso', form), pestanas = $$('#pasos li');
const FALTA = [
  () => !S.temas.length && !S.idea.trim() && !P.length && !img && 'Toca al menos una opción. Si no tienes clara la idea, elige «Ayúdenme con la idea».',
  () => !S.zona && 'Elige una zona, o «Aún no lo sé».',
  () => !S.tamano && 'Elige un tamaño aproximado.',
  () => !(S.dia && S.hora) && 'Elige días y horario. «Cualquiera» también vale.'
];
const cuando = () => S.dia === 'Cualquiera' && S.hora === 'Cualquiera' ? 'Cualquier día y hora'
  : `${S.dia === 'Cualquiera' ? 'Cualquier día' : S.dia}, ${{ 'Mañana': 'en la mañana', 'Tarde': 'en la tarde', 'Cualquiera': 'a cualquier hora' }[S.hora]}`;
const ideas = () => [...(img ? ['Mi imagen'] : []), ...P.map(k => ITEMS[k].nombre), ...S.temas];
const RESPUESTA = [
  () => { const l = ideas(); return l.length ? l[0] + (l.length > 1 ? ` +${l.length - 1}` : '') : S.idea.trim(); },
  () => S.zona, () => S.tamano, () => S.dia && S.hora ? (S.dia === 'Cualquiera' ? 'Cualquier día' : S.dia) : ''
];
function mensaje() {
  const t = TAMANOS.find(x => x[0] === S.tamano), n = S.nombre.trim();
  return [`Hola${n ? `, soy ${n}` : ''}. Quiero pedir una cita.`, '',
    S.temas.length && `Idea: ${S.temas.join(', ')}`, S.idea.trim() && `Detalle: ${S.idea.trim()}`,
    P.length && `Referencias: ${P.map(k => ITEMS[k].nombre + (ITEMS[k].tipo === 'estilo' ? ' (estilo)' : ' (trabajo del estudio)')).join(', ')}`,
    img && 'Imagen: tengo una referencia propia, la adjunto en este chat.',
    prueba && `Probado en 3D: ${prueba.nombre ? prueba.nombre + ', ' : ''}${prueba.lugar}, ${prueba.medida}`,
    `Zona: ${S.zona}`, t && `Tamaño: ${t[0]} (${t[1].toLowerCase()})`, `Prefiero: ${cuando()}`, prueba?.enlace && `\nVer en 3D: ${prueba.enlace}`].filter((l, i) => l || i === 1).join('\n');
}
/* El cuerpo es el mismo mapa del Modo Tatuarse. Si no carga, quedan los botones con los nombres. */
let mapa = null;
const zonaDe = z => { const b = z.replace(/-(izq|der|baja)$/, ''); return ZONAS.find(n => n.toLowerCase() === b) || ''; };
const figura = v => `<svg viewBox="-49 -2 98 178">${Object.entries(mapa[v]).map(([z, p]) => `<path data-zona="${zonaDe(z)}" d="${p.d}"${zonaDe(z) === S.zona ? ' class="si"' : ''}/>`).join('')}</svg>`;
function pintarMapa() { if (mapa) $('mapa').innerHTML = ['frente', 'espalda'].map(v => `<div>${figura(v)}<span>${v === 'frente' ? 'De frente' : 'De espaldas'}</span></div>`).join(''); }
let pidiendo = false;
function traerMapa() {
  if (pidiendo) return; pidiendo = true;
  fetch('modo/cuerpos/mapa.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(m => { mapa = m; pintarMapa(); if (S.paso === 4) pintarBoleto(); }).catch(() => {});
}
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); traerMapa(); } }, { rootMargin: '80% 0px' }).observe($('cita'));

const limpio = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function pintarBoleto() {
  const t = TAMANOS.find(x => x[0] === S.tamano), atras = mapa && !Object.keys(mapa.frente).some(z => zonaDe(z) === S.zona);
  const filas = [['Idea', [...ideas(), S.idea.trim()].filter(Boolean).join(', ')], ['Zona', S.zona], ['Tamaño', `${t[0]}, ${t[1].toLowerCase()}`], ['Cuándo', cuando()]];
  if (prueba) filas.splice(3, 0, ['Probado en 3D', `${prueba.lugar}, ${prueba.medida}`]);
  $('boleto').innerHTML = `<div class="b-fig">${prueba ? `<img src="${prueba.mini}" alt="Tu tatuaje probado en 3D">` : mapa ? figura(atras && S.zona !== 'Aún no lo sé' ? 'espalda' : 'frente') : ''}</div><dl>${filas.map(([a, b]) => `<div><dt>${a}</dt><dd>${limpio(b)}</dd></div>`).join('')}</dl><i class="b-flor"></i>`;
}
function pintaImagen() {
  $('img-sube').hidden = !!img; $('img-mia').hidden = !img; $('adjunta').hidden = !img; $('ficha-3d').hidden = !prueba?.ficha; $('img-3d').hidden = !D.modoTatuarse;
  $('vuelta').hidden = !prueba || S.paso !== llegada; if (S.paso !== llegada) llegada = -1; if (!img) return;
  if (prueba && !$('vuelta').hidden) $('vuelta').innerHTML = `<img src="${prueba.mini}" alt=""><p><b>Así te queda</b>${limpio(prueba.lugar)}, ${limpio(prueba.medida)}. Zona y tamaño ya están listos.</p>`;
  const v = prueba ? prueba.mini : img.src; if ($('img-ver').src !== v) $('img-ver').src = v;
  $('img-texto').textContent = prueba ? `${prueba.lugar}, ${prueba.medida}` : 'Mira cómo te queda antes de pedir la cita.';
  $('img-3d').textContent = prueba ? 'Ajustarla en 3D' : 'Probarla en 3D'; $('img-3d').href = `${D.modoTatuarse}index.html#cita`;
}
let antes = S.paso;
function pintar(foco) {
  const primero = FALTA.findIndex(f => f());
  if (primero >= 0) S.paso = Math.min(S.paso, primero);
  form.style.setProperty('--va', S.paso < antes ? -1 : 1); antes = S.paso;
  pasos.forEach((p, i) => p.classList.toggle('vista', i === S.paso));
  pestanas.forEach((li, i) => {
    const b = li.firstElementChild;
    li.classList.toggle('actual', i === S.paso); li.classList.toggle('hecho', !FALTA[i]());
    b.lastElementChild.textContent = RESPUESTA[i]() || '';
    b.disabled = primero >= 0 && i > primero;
    i === S.paso ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
  });
  $('idea').value = S.idea; $('nombre').value = S.nombre;
  $$('input[type=radio]', form).forEach(r => { r.checked = S[r.name] === r.value; });
  $$('#temas input').forEach(c => { c.checked = S.temas.includes(c.value); });
  $$('#mapa path').forEach(p => p.classList.toggle('si', !!S.zona && p.dataset.zona === S.zona));
  $('refs').hidden = !P.length; pintaImagen();
  $('refs-lista').innerHTML = P.map(k => `<li><img src="${ITEMS[k].mini}" alt="">${ITEMS[k].nombre}<button type="button" class="quitar" data-k="${k}" aria-label="Quitar ${ITEMS[k].nombre}">×</button></li>`).join('');
  $('atras').hidden = S.paso === 0; $('continuar').hidden = S.paso === 4; $('wa').hidden = S.paso !== 4;
  $('empezar').textContent = S.paso === 4 ? 'Revisar y enviar' : S.paso || !FALTA[0]() ? 'Seguir con mi cita' : 'Empezar';
  if (S.paso === 4) { pintarBoleto(); armar(); }
  guardar();
  if (foco) {
    $('cuerpo').scrollTop = 0;
    pasos[S.paso].querySelector('legend,h3').focus({ preventScroll: true });
    if (!$('hoja').open && form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' });
  }
}
const armar = () => { $('resumen').textContent = mensaje(); $('wa').href = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(mensaje())}`; };
function guardar() { try { sessionStorage.setItem(LS, JSON.stringify(S)); } catch {} }
form.addEventListener('input', e => {
  const c = e.target;
  if (c.name === 'temas') S.temas = $$('#temas input').filter(x => x.checked).map(x => x.value);
  else if (c.name in S) S[c.name] = c.value; else return;
  if (S.paso === 4) armar();
  pasos[S.paso].querySelector('.error').textContent = ''; c.removeAttribute('aria-invalid');
  if (S.paso < 4) { pestanas[S.paso].classList.toggle('hecho', !FALTA[S.paso]()); pestanas[S.paso].querySelector('b').textContent = RESPUESTA[S.paso]() || ''; }
  if (c.name === 'zona') $$('#mapa path').forEach(p => p.classList.toggle('si', p.dataset.zona === S.zona));
  guardar();
});
const errIdea = t => { pasos[0].querySelector('.error').textContent = t; };
$('img-sube').addEventListener('click', () => $('img-archivo').click());
$('img-archivo').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return; errIdea('');
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) return errIdea('Ese archivo no sirve. Usa una imagen PNG, JPG o WebP.');
  if (f.size > 15e6) return errIdea('La imagen pesa más de 15 MB. Prueba con una más ligera.');
  const url = URL.createObjectURL(f);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'), x = c.getContext('2d');
    c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k); x.drawImage(i, 0, 0, c.width, c.height);
    let src = c.toDataURL('image/webp', .85);
    if (!src.startsWith('data:image/webp')) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); src = c.toDataURL('image/jpeg', .85); }   // Safari no escribe WebP
    const n = { id: 'c' + Date.now().toString(36), nombre: 'Mi imagen', src };
    sessionStorage.removeItem(TRES); sessionStorage.setItem(IMG, JSON.stringify(n)); img = n; prueba = null; pintar(); $('img-mia').scrollIntoView({ block: 'nearest' }); $('img-3d').focus({ preventScroll: true });
  } catch { errIdea('No se pudo abrir esa imagen. Prueba con otra, o adjúntala después en el chat.'); } finally { URL.revokeObjectURL(url); }
});
$('img-quitar').addEventListener('click', () => { try { sessionStorage.removeItem(IMG); sessionStorage.removeItem(TRES); } catch {} img = prueba = null; pintar(); $('img-sube').focus({ preventScroll: true }); });
$('ficha-3d').addEventListener('click', async () => {
  const f = new File([await (await fetch(prueba.ficha)).blob()], `${prueba.folio}.jpg`, { type: 'image/jpeg' });
  if (chico.matches && navigator.canShare?.({ files: [f] })) return navigator.share({ files: [f] }).catch(() => {});
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
});
/* Al tocar una respuesta única se ve marcada y pasa a la siguiente. Con teclado no: ahí se usa Continuar. */
let salto;
function seguir() {
  clearTimeout(salto); try { navigator.vibrate?.(12); } catch {}
  const de = S.paso; salto = setTimeout(() => { if (S.paso === de && !FALTA[de]()) { S.paso++; pintar(true); } }, 480);
}
form.addEventListener('click', e => {
  if (e.target.type === 'radio' && e.detail > 0) seguir();
  const z = e.target.dataset?.zona;
  if (z && e.target.closest('#mapa')) { const r = $$('#zonas input').find(x => x.value === z); r.checked = true; r.dispatchEvent(new Event('input', { bubbles: true })); seguir(); }
});
form.addEventListener('submit', e => {
  e.preventDefault(); clearTimeout(salto);
  if (S.paso > 3) { $('wa').click(); return; }
  const falta = FALTA[S.paso]();
  if (falta) {
    const er = pasos[S.paso].querySelector('.error'); er.textContent = falta;
    er.scrollIntoView({ block: 'nearest' }); pasos[S.paso].querySelector('input:not([type=hidden])').focus({ preventScroll: true });
    return;
  }
  S.paso++; pintar(true);
});
$('wa').addEventListener('click', e => {
  if (S.nombre.trim()) return;
  e.preventDefault(); $('err-nombre').textContent = 'Escribe tu nombre para que el estudio sepa quién eres.';
  $('nombre').setAttribute('aria-invalid', 'true'); $('nombre').focus();
});
$('atras').addEventListener('click', () => { clearTimeout(salto); S.paso--; pintar(true); });
$('refs-lista').addEventListener('click', e => { const k = e.target.dataset.k; if (k) { alternar(k); pasos[0].querySelector('legend').focus({ preventScroll: true }); } });
pestanas.forEach((li, i) => li.firstElementChild.addEventListener('click', () => { clearTimeout(salto); S.paso = i; pintar(true); }));
$('copiar').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(mensaje()); b.textContent = 'Mensaje copiado'; }
  catch { getSelection().selectAllChildren($('resumen')); b.textContent = 'Texto seleccionado, cópialo'; }
  setTimeout(() => { b.textContent = 'Copiar mensaje'; }, 2500);
});

/* En el teléfono la cita se abre a pantalla completa y, al cerrarla, sigues donde estabas */
const chico = matchMedia('(max-width:820px)'), hoja = $('hoja');
function colocar() { if (chico.matches) hoja.append(form); else { if (hoja.open) hoja.close(); $('cita-aqui').append(form); } }
chico.addEventListener('change', colocar); colocar();
function abrirCita() {
  traerMapa(); if (hoja.open) return;
  hoja.showModal(); pintar(true); document.documentElement.classList.add('con-hoja');
  try { history.pushState({ cita: 1 }, ''); } catch {}
}
hoja.addEventListener('close', () => { clearTimeout(salto); document.documentElement.classList.remove('con-hoja'); if (history.state?.cita) history.back(); });
addEventListener('popstate', () => { if (hoja.open) hoja.close(); });
$('hoja-cerrar').addEventListener('click', () => hoja.close());
$('empezar').addEventListener('click', abrirCita);
document.addEventListener('click', e => { if (chico.matches && e.target.closest('a[href="#cita"]:not(.saltar)')) { e.preventDefault(); if (menu.open) menu.close(); abrirCita(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]:not(.saltar)'); if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const d = document.getElementById(a.hash.slice(1)); if (!d) return;
  if (menu.open) menu.close(); else if (Math.abs(d.getBoundingClientRect().top) < innerHeight * 1.5) return;   // cerca: scroll normal
  e.preventDefault(); corta(d, a.closest('.opciones') ? a.querySelector('.oculto').textContent : d.id === 'inicio' ? 'DharkzTattoo' : d.querySelector('h2 .oculto').textContent);
});

/* ---------- Motion: cada cosa se anima una vez, al entrar en pantalla ---------- */
cintas.forEach(p => { p.innerHTML = [0, 1, 2].map(() => E.map(e => `<span>${e.nombre}</span>`).join('')).join(''); });
$$('main h2').forEach((t, i) => recorta(t, i * 4));
const mira = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { e.target.classList.add('vivo'); mira.unobserve(e.target); } }), { threshold: .15 });
$$('main h2, #muro li, .cita-aqui, .firma').forEach(e => mira.observe(e));

const vuelve = traeImagen();
elegir(0); pintarPlancha(); pintar(); leer(); if (vuelve && chico.matches) abrirCita();
addEventListener('pageshow', e => { if (e.persisted) { traeImagen(); pintar(); } });
if (location.hash.length > 1) { const h = document.getElementById(location.hash.slice(1)); h && requestAnimationFrame(() => h.scrollIntoView({ behavior: 'instant' })); }
}
