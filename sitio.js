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
  $('plancha').classList.toggle('con', !!P.length);
  $('usar').hidden = !P.length;
  $$('.guardar').forEach(b => {
    const si = P.includes(b.dataset.guarda), n = ITEMS[b.dataset.guarda]?.nombre;
    b.setAttribute('aria-pressed', si);
    b.setAttribute('aria-label', `Guardar ${n} en mi plancha`);
    b.querySelector('span').textContent = si ? 'Guardado' : 'Guardar en mi plancha';
  });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-guarda]'); if (b) alternar(b.dataset.guarda); });

/* ---------- Inicio ---------- */
const ops = $$('#opciones a'), fondos = $$('.fondo');
let opcion = 0;
function elegir(i) {
  opcion = (i + ops.length) % ops.length;
  const id = ops[opcion].hash.slice(1);
  ops.forEach((a, n) => a.classList.toggle('elegida', n === opcion));
  fondos.forEach(f => f.classList.toggle('activo', f.dataset.de === id));
  $('inicio').dataset.color = id;
}
ops.forEach((a, i) => { a.addEventListener('pointerenter', () => elegir(i)); a.addEventListener('focus', () => elegir(i)); });
let x0 = null;
$('fondos').addEventListener('pointerdown', e => { x0 = e.clientX; });
addEventListener('pointerup', e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) elegir(opcion + (dx < 0 ? 1 : -1)); });
addEventListener('pointercancel', () => { x0 = null; });

/* ---------- Estilos ---------- */
$('laminas').innerHTML = E.map(e => `<img src="img/estilos/${e.archivo}.webp" alt="" loading="lazy">`).join('');
$('pasos-estilo').innerHTML = E.map(e => `<li><h3>${e.nombre}</h3><p>${e.texto}</p>${boton('e-' + e.archivo)}</li>`).join('');
const laminas = $$('#laminas img'), pasosE = $$('#pasos-estilo li');
let estilo = -1;
function verEstilo(i) {
  if (i === estilo) return;
  laminas.forEach((m, n) => { m.classList.toggle('sale', n === estilo); m.classList.toggle('entra', n === i); });
  pasosE.forEach((p, n) => p.classList.toggle('vista', n === i));
  estilo = i;
  $('estilos').style.setProperty('--c', E[i].color); $('estilos').style.setProperty('--l', E[i].letra);
  $('rotulo').textContent = E[i].real ? 'Trabajo de DharkzTattoo' : 'Imagen de ejemplo';
  $('cuenta').textContent = `${i + 1} de ${E.length}`;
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

/* ---------- Cita ---------- */
const ZONAS = ['Antebrazo', 'Brazo', 'Hombro', 'Mano', 'Cuello', 'Pecho', 'Costillas', 'Espalda', 'Muslo', 'Pantorrilla', 'Tobillo o pie', 'Aún no lo sé'];
const TAMANOS = [['Pequeño', 'Hasta 5 cm', 26], ['Mediano', 'De 5 a 12 cm', 48], ['Grande', 'De 12 a 25 cm', 74], ['Pieza completa', 'Cubre la zona', 100]];
const radio = (n, v, dentro) => `<label class="op"><input type="radio" name="${n}" value="${v}"><span>${dentro}</span></label>`;
$('zonas').innerHTML = ZONAS.map(z => radio('zona', z, z)).join('');
$('tamanos').innerHTML = TAMANOS.map(([n, d, t]) => radio('tamano', n, `<i style="--t:${t}%"></i>${n}<small>${d}</small>`)).join('');

const LS = 'dharkz-cita-2';
const vacio = { paso: 0, idea: '', zona: '', tamano: '', nombre: '' };
let S = { ...vacio };
try { S = { ...S, ...JSON.parse(sessionStorage.getItem(LS)) }; } catch {}
const form = $('form'), pasos = $$('.paso', form), pestanas = $$('#pasos li');
const FALTA = [
  () => !S.idea.trim() && !P.length && 'Escribe tu idea, aunque sea en pocas palabras.',
  () => !S.zona && 'Elige una zona, o «Aún no lo sé».',
  () => !S.tamano && 'Elige un tamaño aproximado.',
  () => !S.nombre.trim() && 'Escribe tu nombre para saber quién nos habla.'
];
function mensaje() {
  const t = TAMANOS.find(x => x[0] === S.tamano);
  return [`Hola, soy ${S.nombre.trim()}. Quiero pedir una cita.`, '',
    S.idea.trim() && `Idea: ${S.idea.trim()}`, P.length && `Referencias: ${P.map(k => ITEMS[k].nombre + (ITEMS[k].tipo === 'estilo' ? ' (estilo)' : ' (trabajo del estudio)')).join(', ')}`,
    `Zona: ${S.zona}`, t && `Tamaño: ${t[0]} (${t[1].toLowerCase()})`].filter(l => l || l === '').filter((l, i) => l !== '' || i === 1).join('\n');
}
function pintar(foco) {
  const primero = FALTA.findIndex(f => f());
  if (primero >= 0) S.paso = Math.min(S.paso, primero);
  pasos.forEach((p, i) => p.classList.toggle('vista', i === S.paso));
  pestanas.forEach((li, i) => {
    li.classList.toggle('actual', i === S.paso); li.classList.toggle('hecho', !FALTA[i]());
    const b = li.firstElementChild;
    b.disabled = primero >= 0 && i > primero;
    i === S.paso ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
  });
  $('idea').value = S.idea; $('nombre').value = S.nombre;
  $$('input[type=radio]', form).forEach(r => { r.checked = S[r.name] === r.value; });
  $('refs').hidden = !P.length;
  $('refs-lista').innerHTML = P.map(k => `<li><img src="${ITEMS[k].mini}" alt="">${ITEMS[k].nombre}<button type="button" class="quitar" data-k="${k}" aria-label="Quitar ${ITEMS[k].nombre}">×</button></li>`).join('');
  $('nav-form').hidden = S.paso === 4; $('atras').hidden = S.paso === 0;
  $('continuar').textContent = S.paso === 3 ? 'Preparar mi solicitud' : 'Continuar';
  if (S.paso === 4) {
    $('resumen').textContent = mensaje();
    $('wa').href = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(mensaje())}`;
  }
  guardar();
  if (foco) pasos[S.paso].querySelector('legend,h3').focus({ preventScroll: true });
  if (foco && form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: 'start' });
}
function guardar() { try { sessionStorage.setItem(LS, JSON.stringify(S)); } catch {} }
form.addEventListener('input', e => {
  if (!(e.target.name in S)) return;
  S[e.target.name] = e.target.value;
  pasos[S.paso].querySelector('.error').textContent = '';
  e.target.removeAttribute('aria-invalid');
  pestanas[S.paso].classList.toggle('hecho', !FALTA[S.paso]());
  guardar();
});
form.addEventListener('submit', e => {
  e.preventDefault();
  if (S.paso > 3) return;
  const falta = FALTA[S.paso]();
  if (falta) {
    const c = pasos[S.paso].querySelector('textarea,input');
    pasos[S.paso].querySelector('.error').textContent = falta;
    c.setAttribute('aria-invalid', 'true'); c.focus();
    return;
  }
  S.paso++; pintar(true);
});
$('atras').addEventListener('click', () => { S.paso--; pintar(true); });
$('editar').addEventListener('click', () => { S.paso = 0; pintar(true); });
$('refs-lista').addEventListener('click', e => { const k = e.target.dataset.k; if (k) { alternar(k); $('idea').focus(); } });
pestanas.forEach((li, i) => li.firstElementChild.addEventListener('click', () => { S.paso = i; pintar(true); }));
$('copiar').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(mensaje()); b.textContent = 'Mensaje copiado'; }
  catch { getSelection().selectAllChildren($('resumen')); b.textContent = 'Texto seleccionado, cópialo'; }
  setTimeout(() => { b.textContent = 'Copiar mensaje'; }, 2500);
});

elegir(0); pintarPlancha(); pintar(); leer();
if (location.hash.length > 1) { const h = document.getElementById(location.hash.slice(1)); h && requestAnimationFrame(() => h.scrollIntoView({ behavior: 'instant' })); }
}
