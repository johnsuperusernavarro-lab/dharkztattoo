{
const D = window.DATOS, $ = id => document.getElementById(id), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion:reduce)');
const RUTAS = { menu: 'DharkzTattoo', trabajos: 'Trabajos', artista: 'El artista', modo: 'Modo Tatuarse', cita: 'Pide tu cita' };

/* ---------- Pantallas ---------- */
let actual = '', turno = 0;
function mostrar(id, foco) {
  actual = id;
  $$('.pantalla').forEach(p => p.classList.toggle('vista', p.id === id));
  document.body.className = 'en-' + id;
  document.title = id === 'menu' ? RUTAS.menu : RUTAS[id] + ' | DharkzTattoo';
  scrollTo(0, 0);
  if (foco) $('t-' + id).focus({ preventScroll: true });
  if (id === 'trabajos') irA(pieza, true);
}
function ruta() {
  const id = RUTAS[location.hash.slice(1)] ? location.hash.slice(1) : 'menu';
  if (id === actual) return;
  if (!actual || quieto.matches) return mostrar(id, !!actual);
  const b = $('barrido'), t = ++turno;
  b.classList.remove('pasa'); void b.offsetWidth; b.classList.add('pasa');
  setTimeout(() => t === turno && mostrar(id, true), 370);
  setTimeout(() => t === turno && b.classList.remove('pasa'), 820);
}
addEventListener('hashchange', ruta);

/* ---------- Menú ---------- */
const ops = $$('#opciones a'), fondos = $$('.fondo');
let opcion = 0;
function elegir(i) {
  opcion = (i + ops.length) % ops.length;
  const id = ops[opcion].hash.slice(1);
  ops.forEach((a, n) => a.classList.toggle('elegida', n === opcion));
  fondos.forEach(f => {
    const si = f.dataset.de === id, v = f.querySelector('video');
    f.classList.toggle('activo', si);
    if (v) si && !quieto.matches ? v.play().catch(() => {}) : v.pause();
  });
  $('pista').textContent = ops[opcion].dataset.pista;
}
fondos.forEach(f => {
  const src = D.videos[f.dataset.de];
  if (!src) return;
  const v = document.createElement('video');
  Object.assign(v, { src, muted: true, loop: true, playsInline: true, preload: 'metadata' });
  f.append(v);
});
ops.forEach((a, i) => { a.addEventListener('pointerenter', () => elegir(i)); a.addEventListener('focus', () => elegir(i)); });
let x0 = null;
$('fondos').addEventListener('pointerdown', e => { x0 = e.clientX; });
addEventListener('pointerup', e => {
  if (x0 === null) return;
  const dx = e.clientX - x0; x0 = null;
  if (Math.abs(dx) > 40) elegir(opcion + (dx < 0 ? 1 : -1));
});
addEventListener('pointercancel', () => { x0 = null; });

/* ---------- Trabajos ---------- */
const T = D.trabajos, visor = $('visor'), tira = $('tira');
let pieza = 0;
T.forEach((t, i) => {
  const f = document.createElement('figure'), g = new Image(t.ancho, t.alto);
  g.alt = t.alt; g.loading = i ? 'lazy' : 'eager'; g.src = `img/${t.archivo}.webp`; f.append(g); visor.append(f);
  const b = document.createElement('button'), m = new Image();
  b.type = 'button'; b.setAttribute('aria-label', t.nombre); m.alt = ''; m.src = `img/${t.archivo}-mini.webp`;
  b.append(m); b.addEventListener('click', () => irA(i)); tira.append(b);
});
function ficha(i) {
  pieza = i;
  const t = T[i];
  $('f-nombre').textContent = t.nombre; $('f-estilo').textContent = t.estilo; $('f-zona').textContent = t.zona;
  $('f-fila-zona').hidden = !t.zona;
  [...tira.children].forEach((b, n) => b.setAttribute('aria-current', n === i));
  const b = tira.children[i];
  tira.scrollTo({ left: b.offsetLeft - tira.offsetLeft - (tira.clientWidth - b.clientWidth) / 2, behavior: quieto.matches ? 'auto' : 'smooth' });
}
function irA(i, yaMismo) {
  i = (i + T.length) % T.length;
  ficha(i);
  visor.scrollTo({ left: i * visor.clientWidth, behavior: yaMismo || quieto.matches ? 'auto' : 'smooth' });
}
let espera;
visor.addEventListener('scroll', () => {
  clearTimeout(espera);
  espera = setTimeout(() => { const i = Math.round(visor.scrollLeft / visor.clientWidth); if (T[i] && i !== pieza) ficha(i); }, 90);
});
addEventListener('resize', () => actual === 'trabajos' && irA(pieza, true));
$('ant').addEventListener('click', () => irA(pieza - 1));
$('sig').addEventListener('click', () => irA(pieza + 1));
$('f-quiero').addEventListener('click', () => { S.ref = T[pieza].archivo; S.paso = 0; pintar(); location.hash = 'cita'; });

/* ---------- Teclado, como en un menú de juego ---------- */
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'Escape' && actual !== 'menu') location.hash = 'menu';
  const v = { ArrowDown: 1, ArrowUp: -1 }[e.key], h = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (actual === 'menu' && v) { e.preventDefault(); const f = ops.includes(document.activeElement); ops[f ? (opcion + v + ops.length) % ops.length : opcion].focus(); }
  if (actual === 'trabajos' && h) { e.preventDefault(); irA(pieza + h); }
});

/* ---------- Artista y Modo Tatuarse ---------- */
const rango = $('rango'), cmp = $('comparar');
const corte = p => { rango.value = p; cmp.style.setProperty('--p', rango.value + '%'); };
rango.addEventListener('input', () => corte(rango.value));
const arrastra = e => { const r = cmp.getBoundingClientRect(); corte((e.clientX - r.left) / r.width * 100); };
rango.addEventListener('pointerdown', e => { e.preventDefault(); rango.focus({ focusVisible: false }); rango.setPointerCapture(e.pointerId); arrastra(e); });
rango.addEventListener('pointermove', e => rango.hasPointerCapture(e.pointerId) && arrastra(e));
if (D.modoTatuarse) { $('modo-ir').href = D.modoTatuarse; $('modo-listo').hidden = false; $('modo-pronto').hidden = true; }

/* ---------- Cita ---------- */
const ZONAS = ['Antebrazo', 'Brazo', 'Hombro', 'Mano', 'Cuello', 'Pecho', 'Costillas', 'Espalda', 'Muslo', 'Pantorrilla', 'Tobillo o pie', 'Aún no lo sé'];
const TAMANOS = [['Pequeño', 'Hasta 5 cm', 26], ['Mediano', 'De 5 a 12 cm', 48], ['Grande', 'De 12 a 25 cm', 74], ['Pieza completa', 'Cubre la zona', 100]];
const radio = (n, v, dentro) => `<label class="op"><input type="radio" name="${n}" value="${v}"><span>${dentro}</span></label>`;
$('zonas').innerHTML = ZONAS.map(z => radio('zona', z, z)).join('');
$('tamanos').innerHTML = TAMANOS.map(([n, d, t]) => radio('tamano', n, `<i style="--t:${t}%"></i>${n}<small>${d}</small>`)).join('');

const vacio = { paso: 0, ref: '', idea: '', zona: '', tamano: '', nombre: '' };
let S = { ...vacio };
try { S = { ...S, ...JSON.parse(sessionStorage.getItem('dharkz-cita')) }; } catch {}
const form = $('form'), pasos = $$('.paso', form), pestanas = $$('#pasos li');
const FALTA = [
  () => !S.idea.trim() && !S.ref && 'Escribe tu idea, aunque sea en pocas palabras.',
  () => !S.zona && 'Elige una zona, o «Aún no lo sé».',
  () => !S.tamano && 'Elige un tamaño aproximado.',
  () => !S.nombre.trim() && 'Escribe tu nombre para saber quién nos habla.'
];
const refPieza = () => T.find(t => t.archivo === S.ref);
function mensaje() {
  const r = refPieza(), t = TAMANOS.find(x => x[0] === S.tamano);
  return [`Hola, soy ${S.nombre.trim()}. Quiero pedir una cita.`, '',
    S.idea.trim() && `Idea: ${S.idea.trim()}`, r && `Referencia: ${r.nombre} (${r.estilo})`,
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
  const r = refPieza();
  $('ref').hidden = !r;
  if (r) { $('ref-img').src = `img/${r.archivo}-mini.webp`; $('ref-nombre').textContent = r.nombre; }
  $('nav-form').hidden = S.paso === 4; $('atras').hidden = S.paso === 0;
  $('continuar').textContent = S.paso === 3 ? 'Preparar mi solicitud' : 'Continuar';
  if (S.paso === 4) {
    $('resumen').textContent = mensaje();
    $('wa').href = `https://wa.me/${D.whatsapp}?text=${encodeURIComponent(mensaje())}`;
  }
  guardar();
  if (foco) pasos[S.paso].querySelector('legend,h3').focus();
}
function guardar() { try { sessionStorage.setItem('dharkz-cita', JSON.stringify(S)); } catch {} }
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
$('ref-quitar').addEventListener('click', () => { S.ref = ''; pintar(); $('idea').focus(); });
pestanas.forEach((li, i) => li.firstElementChild.addEventListener('click', () => { S.paso = i; pintar(true); }));
$('copiar').addEventListener('click', async e => {
  const b = e.currentTarget;
  try { await navigator.clipboard.writeText(mensaje()); b.textContent = 'Mensaje copiado'; }
  catch { getSelection().selectAllChildren($('resumen')); b.textContent = 'Texto seleccionado, cópialo'; }
  setTimeout(() => { b.textContent = 'Copiar mensaje'; }, 2500);
});

elegir(0); ficha(0); pintar(); ruta();
}
