/* MODO TATUARSE: estado, paneles y solicitud. La parte 3D está en escena.js y cuerpo.js. */
import { DISENOS, ZONAS, TONOS, PELOS, COLORES, TEMAS } from './catalogo.js';
import { cargarMalla, apuntar, girar, marco } from './cuerpo.js';

const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const SITIO = window.DATOS || {}, CLAVE = 'modo-tatuarse';
const OPC = { sexo: { f: 'Femenino', m: 'Masculino' }, comp: { delgada: 'Delgada', media: 'Media', atletica: 'Atlética', robusta: 'Robusta', grande: 'Grande' }, est: { baja: 'Baja', media: 'Media', alta: 'Alta' } };
const limpio = () => ({ sexo: 'm', comp: 'media', est: 'media', tono: 3, pelo: 'short02', color: 1, tats: [] });
let S = limpio(), sel = null, zona = null, punto = null, malla, E = null, sin3d = false, mapa;
const propias = new Map();                           // imágenes subidas: viven solo en este navegador
const base = z => z.replace(/-(izq|der)$/, ''), nombreZona = z => ZONAS[base(z)][0] + (z.endsWith('-izq') ? ' izquierdo' : z.endsWith('-der') ? ' derecho' : '').replace(/o$/, ['mano', 'espinilla', 'pantorrilla'].includes(base(z)) ? 'a' : 'o');
const actual = () => S.tats.find(t => t.id === sel), num = x => x.toLocaleString('es', { maximumFractionDigits: 1 });

/* ---------- Diseños ---------- */
const listos = new Map();
const imagen = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
const enLienzo = (i, w, h, lado) => { const k = lado / Math.max(w, h), c = document.createElement('canvas'), m = 6; c.width = Math.round(w * k) + m * 2; c.height = Math.round(h * k) + m * 2; c.getContext('2d').drawImage(i, m, m, c.width - m * 2, c.height - m * 2); return c; };
function diseno(id) {
  if (!listos.has(id)) listos.set(id, (async () => {
    const c = DISENOS.find(d => d.id === id), p = propias.get(id); let l;
    if (c || p) { const i = await imagen(c ? 'disenos/' + c.archivo : p.src); l = enLienzo(i, i.naturalWidth || 400, i.naturalHeight || 1000, 1024); }
    else {                                             // enlace con una imagen que no está en este navegador
      l = document.createElement('canvas'); l.width = 600; l.height = 600; const x = l.getContext('2d'); x.strokeStyle = x.fillStyle = '#15131c'; x.lineWidth = 10; x.setLineDash([34, 22]); x.strokeRect(12, 12, 576, 576); x.font = '600 64px Hanken,sans-serif'; x.textAlign = 'center'; x.fillText('Imagen', 300, 290); x.fillText('del cliente', 300, 365);
    }
    return { id, lienzo: l, asp: l.width / l.height };
  })().catch(e => { listos.delete(id); throw e; }));
  return listos.get(id);
}
const datosDe = id => DISENOS.find(d => d.id === id) || propias.get(id) || { nombre: 'Imagen del cliente', estilo: 'Referencia propia', cm: 12 };
const fuente = id => { const c = DISENOS.find(d => d.id === id); return c ? 'disenos/' + (c.mini || c.archivo) : propias.get(id)?.src || ''; };

/* ---------- Historia y memoria ---------- */
let pasado = [], futuro = [], foto = '';
const CAMPOS = ['id', 'd', 't', 'u', 'v', 'a', 'b', 'cm', 'esp', 'zona', 'g2'];
const copia = () => JSON.stringify({ ...S, tats: S.tats.map(t => Object.fromEntries(CAMPOS.map(c => [c, t[c]]))) });
function anotar() { const n = copia(); if (n === foto) return; pasado.push(foto); if (pasado.length > 80) pasado.shift(); futuro = []; foto = n; guardar(); pintar(); }
function guardar() {
  const usa = [...propias].filter(([id]) => S.tats.some(t => t.d === id));
  try { localStorage.setItem(CLAVE, JSON.stringify({ s: foto, p: usa })); } catch { try { localStorage.setItem(CLAVE, JSON.stringify({ s: foto, p: [] })); } catch { } }
}
const DE_SERIE = { m: 'short02', f: 'ponytail01' };
const conPelo = n => { if (!PELOS.some(p => p[0] === n.pelo)) n.pelo = DE_SERIE[n.sexo]; if (!COLORES[n.color]) n.color = 1; return n; };
const peinado = () => { if (!E) return; E.colorPelo(COLORES[S.color][1]); E.ponerPelo('pelo', S.pelo === 'nada' ? null : S.pelo).catch(() => pista('No se pudo cargar ese peinado. Revisa tu conexión.')); E.ponerPelo('cejas', 'cejas-' + S.sexo).catch(() => { }); };
async function restaurar(txt, animar = true) {
  const n = conPelo(JSON.parse(txt)); await Promise.all(n.tats.map(async t => { t.dd = await diseno(t.d); }));
  const cambia = idCuerpo(n) !== idCuerpo(S); S = n; foto = txt; if (!actual()) sel = null;
  dibujaTats(); E?.ponerTono(TONOS[S.tono]); peinado(); if (cambia) await cuerpo(animar); pintar();
}
const mover = (de, a) => async () => { if (!de().length) return; a().push(foto); await restaurar(de().pop()); guardar(); pintar(); };
$('deshacer').onclick = mover(() => pasado, () => futuro); $('rehacer').onclick = mover(() => futuro, () => pasado);
for (const ev of ['input', 'click']) document.querySelector('.panel').addEventListener(ev, () => { E?.despertar(); E?.interrumpe(); });
addEventListener('keydown', e => {
  if (e.target.closest('input[type=text],input[type=search],textarea,dialog')) return; const k = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); $(e.shiftKey ? 'rehacer' : 'deshacer').click(); }
  else if ((k === 'delete' || k === 'backspace') && sel != null) $('quitar').click();
});

/* ---------- Escena ---------- */
const idCuerpo = s => `${s.sexo}-${s.comp}-${s.est}`;
const cuerpo = animar => E ? E.ponerCuerpo(idCuerpo(S), S.sexo === 'm' ? 0 : 1, animar).catch(() => pista('No se pudo cargar ese cuerpo. Revisa tu conexión.')) : null;
function dibujaTats() { if (E) { const t = actual(); E.apartar(!!t && E.tapaPelo(t)); } if (E) E.tatuajes(S.tats.map(vista), sel); else if (sin3d) plano(); }
const caras = new WeakMap();                         // la escena espera t.d = diseño ya cargado
function vista(t) { let v = caras.get(t); if (!v) caras.set(t, v = {}); return Object.assign(v, t, { d: t.dd }); }
const calma = matchMedia('(prefers-reduced-motion: reduce)'), anima = (e, k, o) => calma.matches || !e?.animate ? null : e.animate(k, { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)', ...o });
let reloj; function pista(t, ms = 5000) { clearTimeout(reloj); const p = $('pista'), nuevo = p.textContent !== t || p.classList.contains('fuera'); p.textContent = t; p.classList.remove('fuera'); if (nuevo) anima(p, { translate: ['0 -14px', '0 0'], opacity: [0, 1] }); if (ms) reloj = setTimeout(() => p.classList.add('fuera'), ms); }
/* La hoja del diseño vuela del catálogo al cuerpo */
function vuela(im) {
  if (calma.matches || !im || !E) return; const a = im.getBoundingClientRect(), r = $('escena').getBoundingClientRect(); if (!a.width) return;
  const c = im.cloneNode(); c.className = 'vuela'; Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' }); document.body.append(c);
  const dx = r.left + r.width / 2 - a.left - a.width / 2, dy = r.top + r.height / 2 - a.top - a.height / 2;
  c.animate([{ transform: 'none' }, { transform: `translate(${dx * .55}px,${dy * .55 - 50}px) rotate(-9deg) scale(1.15)`, offset: .5 }, { transform: `translate(${dx}px,${dy}px) rotate(3deg) scale(.6)`, opacity: .2 }], { duration: 520, easing: 'cubic-bezier(.45,.1,.4,1)' }).finished.finally(() => c.remove());
}
/* Golpe: una estrella de un solo destello, en el centro de la escena o donde tocaste */
function golpe(x, y, espera = 0) {
  if (calma.matches || !E) return; const g = document.createElement('i'); g.className = 'golpe'; g.style.left = x; g.style.top = y; $('escena').append(g);
  g.animate([{ scale: .1, rotate: '-30deg', opacity: 1 }, { scale: 1, rotate: '6deg', opacity: 1, offset: .45 }, { scale: 1.25, rotate: '14deg', opacity: 0 }], { duration: 380, delay: espera, fill: 'both', easing: 'cubic-bezier(.2,.9,.3,1)' }).finished.finally(() => g.remove());
}
const GUSTA = z => /brazo|mano|hombro/.test(z) ? (z.endsWith('-izq') ? 'gustaIzq' : 'gustaDer') : /espalda|pantorrilla/.test(z) ? 'gustaEspalda' : /cabeza|cuello/.test(z) ? 'gustaPelo' : /muslo|espinilla|pie/.test(z) ? 'gustaPierna' : 'gustaTorso';

function limites(t) { const [, w, h] = ZONAS[base(t.zona)], a = t.dd.asp; return Math.max(3, Math.floor(2 * Math.min(a >= 1 ? w : w / a, a >= 1 ? h * a : h)) / 2); }
const arriba = z => malla.info.zonas[z].arriba;
function ponerEn(t, p, z) { Object.assign(t, { t: p.t, u: p.u, v: p.v, zona: z }); if (E) apuntar(malla, E.P, E.N, t, arriba(z)); else Object.assign(t, { a: 0, b: 1 }); t.cm = Math.min(t.cm, limites(t)); }
function angulo(t) {
  if (!E) return t.g2 || 0; const r = { ...t }; apuntar(malla, E.P, E.N, r, arriba(t.zona)); const o = marco(malla, E.P, E.N, r), y = marco(malla, E.P, E.N, t).y, d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return Math.round(Math.atan2(d(y, o.x), d(y, o.y)) * 180 / Math.PI);
}
const siguiente = () => S.tats.reduce((m, t) => Math.max(m, t.id), 0) + 1;

async function elegir(id, im) {
  let dd; try { dd = await diseno(id); } catch { return pista('No se pudo cargar ese diseño. Inténtalo otra vez.'); }
  const t = actual(); vuela(im); if (!t) golpe('50%', '50%', im ? 430 : 60); try { navigator.vibrate?.(12); } catch { }
  if (t) { t.d = id; t.dd = dd; t.cm = Math.min(t.cm, limites(t)); dibujaTats(); anotar(); return pista('Diseño cambiado, en el mismo lugar.', 2500); }
  if (S.tats.length >= 8) return pista('Ya hay ocho tatuajes. Quita uno para añadir otro.');
  const c = datosDe(id), z = zona || c.zona || 'antebrazo-izq', n = { id: siguiente(), d: id, dd, cm: c.cm || 12, esp: false, a: 0, b: 1 };
  ponerEn(n, punto && zona === z ? punto : malla.inicio(z), z); S.tats.push(n); escoge(n.id); anotar(); ficha('ajustar'); E?.enfocar(n, z); E?.estrena(vista(n), GUSTA(z)); pista(E ? deCita ? 'Acomódalo y toca «Listo» para volver a tu cita.' : 'Arrástralo para acomodarlo.' : 'Cambia el tamaño y el giro aquí, o el lugar en «Lugar».');
}
function escoge(id) { sel = id; zona = punto = null; E?.resaltar(null); dibujaTats(); pintar(); }
function irAZona(z, p = null) {
  const t = actual();
  if (t) { ponerEn(t, p || malla.inicio(z), z); dibujaTats(); anotar(); E?.enfocar(t, z); return pista(nombreZona(z), 2000); }
  zona = z; punto = p; E?.resaltar(z); E?.enfocar(p || malla.inicio(z), z); if (sin3d) plano(); pintar(); pista(`${nombreZona(z)}. Ahora elige un diseño.`);
}
const avisos = {
  alTocar(h, id) {
    if (id != null) { escoge(id); return ficha('ajustar'); }
    if (!h) { if (sel != null || zona) escoge(null); return; }
    if (h.tela) return pista('Esa parte va cubierta por la ropa.', 2500);
    if (sel != null) { sel = null; dibujaTats(); }
    irAZona(malla.zonaDe(h.t), { t: h.t, u: h.u, v: h.v }); ficha('diseno');
  },
  alArrastrar(h) { const t = actual(), y = marco(malla, E.P, E.N, t).y; Object.assign(t, { t: h.t, u: h.u, v: h.v, zona: malla.zonaDe(h.t) }); apuntar(malla, E.P, E.N, t, y); dibujaTats(); pintaAjustes(); },
  alSoltar() { anotar(); },
  alPintar() { const t = actual(), a = $('asa'); if (!t || !E) { a.hidden = true; return; } const s = E.asa(vista(t)), r = $('escena').getBoundingClientRect(); a.hidden = !s.ve; a.style.transform = `translate(${Math.max(24, Math.min(r.width - 24, s.e[0] - r.left))}px,${Math.max(24, Math.min(r.height - 24, s.e[1] - r.top))}px)`; }
};
/* Asa: estirar agranda, rodear gira */
{ const a = $('asa'); let g;
  a.onpointerdown = e => { const t = actual(), { c } = E.asa(vista(t)); a.setPointerCapture(e.pointerId); E.asaEnUso(true); g = { c, r: Math.hypot(e.clientX - c[0], e.clientY - c[1]), an: Math.atan2(e.clientY - c[1], e.clientX - c[0]), cm: t.cm, a: t.a, b: t.b }; e.preventDefault(); };
  a.onpointermove = e => { if (!g) return; const t = actual(), x = e.clientX - g.c[0], y = e.clientY - g.c[1]; t.cm = Math.max(2, Math.min(limites(t), Math.round(g.cm * Math.hypot(x, y) / g.r * 2) / 2)); let d = Math.atan2(y, x) - g.an; d = Math.atan2(Math.sin(d), Math.cos(d)); t.a = g.a; t.b = g.b; if (Math.abs(d) > .05) girar(malla, E.P, E.N, t, d); dibujaTats(); pintaAjustes(); };
  a.onpointerup = a.onpointercancel = () => { if (g) { g = null; E.asaEnUso(false); anotar(); } };
  a.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !E) return; e.preventDefault(); const c = E.asa(vista(actual())).c, h = E.golpe(c[0] + d[0] * 9, c[1] + d[1] * 9); if (h && !h.tela) { avisos.alArrastrar(h); anotar(); } };
}

/* ---------- Paneles ---------- */
const FICHAS = ['diseno', 'zona', 'ajustar', 'cuerpo']; let abierta = 'diseno', filtro = '', busco = '';
function ficha(n) { document.querySelector('main').dataset.f = n; $('fichas').style.setProperty('--i', FICHAS.indexOf(n)); abierta = n; for (const f of FICHAS) { const s = f === n; $('f-' + f).setAttribute('aria-selected', s); $('f-' + f).tabIndex = s ? 0 : -1; $('p-' + f).hidden = !s; } }
FICHAS.forEach((f, i) => { $('f-' + f).onclick = () => ficha(f); $('f-' + f).onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = FICHAS[(i + d + 4) % 4]; ficha(n); $('f-' + n).focus(); } }; });
const ponHTML = (e, h) => { if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } };

/* Lo que se guardó en la página del estudio aparece primero */
let plancha = []; try { plancha = (JSON.parse(localStorage.getItem('dharkz-plancha')) || []).map(k => (SITIO.trabajos || []).find(t => 't-' + t.archivo === k)?.modo).filter(Boolean); } catch { }
const enPlancha = id => plancha.includes(id);
const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function pintaDisenos() {
  const est = ['Del estudio', ...TEMAS.filter(k => DISENOS.some(d => d.tema === k))], t = actual();
  ponHTML($('filtros'), ['', ...est].map(e => `<button type="button" data-e="${esc(e)}">${esc(e || 'Todos')}</button>`).join(''));
  for (const b of $('filtros').children) b.setAttribute('aria-pressed', b.dataset.e === filtro);
  const mias = [...propias].map(([id, p]) => ({ id, ...p }));
  ponHTML($('disenos'), `<li><button type="button" class="subir" id="subir"><span class="im"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/></svg></span><b>Sube el tuyo</b><small>PNG, JPG o WebP</small></button></li>` +
    [...mias, ...DISENOS.filter(d => enPlancha(d.id)), ...DISENOS.filter(d => !enPlancha(d.id))].filter(d => busco ? llano([d.nombre, d.estilo, d.tema, d.nota].join(' ')).includes(busco) : !filtro || (filtro === 'Del estudio' ? d.real : d.tema === filtro)).map(d => `<li><button type="button" data-d="${esc(d.id)}"><span class="im"><img src="${esc(fuente(d.id))}" alt="" loading="lazy"></span><b>${esc(d.nombre)}</b><small>${esc(d.estilo + (d.fuente ? ', ' + d.fuente.slice(-4) : ''))}${d.real ? ', del estudio' : ''}</small>${enPlancha(d.id) ? '<i class="mia">En tu plancha</i>' : ''}</button></li>`).join('') || '');
  $('nada').hidden = $('disenos').children.length > 1;
  for (const b of $('disenos').querySelectorAll('[data-d]')) b.setAttribute('aria-pressed', !!t && t.d === b.dataset.d);
  $('cambiando').hidden = !t; [...$('disenos').children].forEach((l, i) => l.style.setProperty('--n', Math.min(i, 9)));
}
$('filtros').onclick = e => { const b = e.target.closest('button'); if (b) { filtro = b.dataset.e; busco = $('buscar').value = ''; pintaDisenos(); $('p-diseno').scrollTop = 0; b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: calma.matches ? 'auto' : 'smooth' }); } };
$('buscar').oninput = e => { busco = llano(e.target.value.trim()); if (busco) filtro = ''; pintaDisenos(); $('filtros').scrollLeft = 0; };
$('disenos').onclick = e => { const b = e.target.closest('button'); if (!b) return; b.id === 'subir' ? $('archivo').click() : malla && elegir(b.dataset.d, b.querySelector('img')); };
const otro = () => { escoge(null); ficha('diseno'); pista('Elige el siguiente diseño, o toca antes otra parte del cuerpo.'); };
$('otro-1').onclick = $('otro-2').onclick = otro; $('ir-diseno').onclick = $('cambiar').onclick = () => ficha('diseno');

const figura = (v, extra = '') => `<svg viewBox="-68 -3 136 ${mapa.alto + 6}" role="group" aria-label="${v === 'frente' ? 'De frente' : 'De espaldas'}">${Object.entries(mapa[v]).map(([z, p]) => `<path data-z="${z}" d="${p.d}" tabindex="0" role="button" aria-label="${nombreZona(z)}"><title>${nombreZona(z)}</title></path>`).join('')}${extra}</svg>`;
function pintaZonas() {
  if (!mapa) return; const t = actual(), z = t ? t.zona : zona;
  ponHTML($('mapas'), ['frente', 'espalda'].map(v => `<div>${figura(v)}${v === 'frente' ? 'De frente' : 'De espaldas'}</div>`).join(''));
  for (const p of $('mapas').querySelectorAll('path')) p.setAttribute('aria-pressed', p.dataset.z === z);
  $('guia-zona').textContent = t ? `Toca adónde quieres mover «${datosDe(t.d).nombre}».` : 'Toca la parte del cuerpo donde lo quieres.'; $('zona-nombre').textContent = z ? nombreZona(z) : '';
}
const tocaMapa = e => { const p = e.target.closest?.('path[data-z]'); if (p && malla) irAZona(p.dataset.z); };
$('mapas').onclick = $('plano').onclick = tocaMapa; $('mapas').onkeydown = $('plano').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tocaMapa(e); } };

const textoMedida = t => { const a = t.dd.asp, w = a >= 1 ? t.cm : t.cm * a, h = a >= 1 ? t.cm / a : t.cm; return `${num(w)} × ${num(h)} cm`; };
const textoGiro = g => g ? `${Math.abs(g)}° a la ${g > 0 ? 'derecha' : 'izquierda'}` : 'Recto';
function pintaAjustes() {
  const t = actual(); $('sin-tatuaje').hidden = S.tats.length > 0; $('con-tatuaje').hidden = !S.tats.length; if (!S.tats.length) return;
  ponHTML($('puestos'), S.tats.map(t => `<li><button type="button" data-t="${t.id}" aria-label="${esc(datosDe(t.d).nombre)}, ${nombreZona(t.zona)}"><img src="${esc(fuente(t.d))}" alt=""></button></li>`).join(''));
  for (const b of $('puestos').querySelectorAll('button')) b.setAttribute('aria-pressed', +b.dataset.t === sel);
  for (const i of ['tamano', 'giro', 'enderezar', 'espejo', 'cambiar', 'quitar']) $(i).disabled = !t;
  if (!t) { $('t-nombre').textContent = 'Toca un tatuaje'; $('t-zona').textContent = 'para volver a ajustarlo'; $('v-tamano').textContent = $('v-giro').textContent = ''; return; }
  const g = angulo(t); $('t-nombre').textContent = datosDe(t.d).nombre; $('t-zona').textContent = nombreZona(t.zona);
  $('tamano').max = Math.max(limites(t), t.cm); $('tamano').value = t.cm; $('tamano').style.setProperty('--v', `${(t.cm - 2) / ($('tamano').max - 2) * 100}%`); $('v-tamano').textContent = textoMedida(t); $('tamano').setAttribute('aria-valuetext', textoMedida(t));
  $('giro').value = g; $('v-giro').textContent = textoGiro(g); $('giro').setAttribute('aria-valuetext', textoGiro(g)); $('espejo').setAttribute('aria-pressed', !!t.esp);
}
$('puestos').onclick = e => { const b = e.target.closest('button'); if (!b) return; escoge(+b.dataset.t); const t = actual(); E?.enfocar(t, t.zona); };
$('tamano').oninput = e => { actual().cm = +e.target.value; dibujaTats(); pintaAjustes(); }; $('tamano').onchange = $('giro').onchange = anotar;
const fijaGiro = g => { const t = actual(); if (Math.abs(g) < 4) g = 0; if (E) { apuntar(malla, E.P, E.N, t, arriba(t.zona)); girar(malla, E.P, E.N, t, g * Math.PI / 180); } else t.g2 = g; dibujaTats(); pintaAjustes(); };
$('giro').oninput = e => fijaGiro(+e.target.value); $('enderezar').onclick = () => { fijaGiro(0); anotar(); };
$('espejo').onclick = () => { const t = actual(); t.esp = !t.esp; dibujaTats(); anotar(); };
$('quitar').onclick = () => { if (!actual()) return; S.tats = S.tats.filter(t => t.id !== sel); escoge(S.tats.at(-1)?.id ?? null); anotar(); pista('Tatuaje quitado. Puedes deshacerlo con la flecha de arriba.'); };

function pintaCuerpo() {
  const op = (id, c, dib = () => '') => { ponHTML($(id), Object.entries(OPC[c]).map(([k, n]) => `<button type="button" data-c="${c}" data-k="${k}">${dib(k)}${n}</button>`).join('')); for (const b of $(id).children) b.setAttribute('aria-pressed', S[c] === b.dataset.k); };
  // icono: ancho de hombros, cintura y cadera
  const G = { delgada: [9, 6, 7], media: [11, 8, 9], atletica: [14, 8, 9], robusta: [14, 13, 13], grande: [16, 18, 17] };
  op('o-sexo', 'sexo'); op('o-est', 'est'); op('o-comp', 'comp', k => { const [h, c, d] = G[k], b = 2.2 + h / 6; return `<svg viewBox="0 0 44 70" aria-hidden="true"><circle cx="22" cy="8" r="6"/><path d="M${22 - h} 19Q22 13 ${22 + h} 19L${22 + h + 2} 42 ${22 + h + 2 - b} 42 ${22 + c + .5} 28 ${22 + c} 34 ${22 + d} 43 ${22 + d * .8} 68 ${23.5} 68 22 48 20.500 68 ${22 - d * .8} 68 ${22 - d} 43 ${22 - c} 34 ${22 - c - .5} 28 ${22 - h - 2 + b} 42 ${22 - h - 2} 42Z"/></svg>`; });
  ponHTML($('o-tono'), TONOS.map((c, i) => `<button type="button" data-c="tono" data-k="${i}" aria-label="Tono ${i + 1} de ${TONOS.length}" style="--t:${c};--m:${i < 5 ? '#000' : '#fff'}"></button>`).join(''));
  ponHTML($('o-pelo'), PELOS.map(([k, n]) => `<button type="button" data-c="pelo" data-k="${k}"><span>${k === 'nada' ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M6.500 17.500l11-11"/></svg>' : `<img src="pelo/${k}-mini.webp" alt="" loading="lazy">`}</span>${n}</button>`).join('')); for (const b of $('o-pelo').children) b.setAttribute('aria-pressed', S.pelo === b.dataset.k);
  ponHTML($('o-color'), COLORES.map(([n, , m], i) => `<button type="button" data-c="color" data-k="${i}" aria-label="${n}" title="${n}" style="--t:${m};--m:${i > 3 && i < 6 ? '#000' : '#fff'}"></button>`).join('')); for (const b of $('o-color').children) b.setAttribute('aria-pressed', S.color === +b.dataset.k);
  for (const b of $('o-tono').children) b.setAttribute('aria-pressed', S.tono === +b.dataset.k);
  document.documentElement.style.setProperty('--tono', TONOS[S.tono]);
}
$('p-cuerpo').onclick = async e => {
  const b = e.target.closest('[data-c]'); if (!b || !malla) return; const { c, k } = b.dataset;
  if (c === 'tono') { S.tono = +k; E?.ponerTono(TONOS[S.tono]); if (sin3d) plano(); return anotar(); }
  if (c === 'pelo' || c === 'color') { S[c] = c === 'color' ? +k : k; peinado(); E?.peina(); return anotar(); }
  if (c === 'sexo' && S.pelo === DE_SERIE[S.sexo]) S.pelo = DE_SERIE[k];
  S[c] = k; if (c === 'sexo') peinado(); E?.pide('hombros'); anotar(); const giros = S.tats.map(t => [t, angulo(t)]);
  if (await cuerpo(true)) {                            // mismo giro respecto al cuerpo nuevo
    if (E) { for (const [t, g] of giros) if (S.tats.includes(t)) { apuntar(malla, E.P, E.N, t, arriba(t.zona)); girar(malla, E.P, E.N, t, g * Math.PI / 180); } dibujaTats(); foto = copia(); guardar(); }
    pintaAjustes();
  }
  if (c === 'sexo' && S.tats.some(t => (k === 'f' ? ['pecho', 'espalda'] : ['muslo']).includes(base(t.zona)))) pista('Si la ropa tapa tu tatuaje, arrástralo un poco.');
};
/* ---------- Trucos secretos: la estrella del final de «Cuerpo», o escribir FLIP o DANCE en el teclado ---------- */
const TRUCOS = { flip: 'mortal', dance: 'baile', baila: 'baile' };
function destapa(avisa) { if (!$('trucos').hidden) return; $('trucos').hidden = false; $('secreto').hidden = true; try { localStorage.setItem('modo-trucos', '1'); } catch { } if (avisa) { golpe('50%', '40%'); pista('Trucos desbloqueados. En el teclado: FLIP y DANCE.', 4000); } }
function truco(n) {
  if (!E) return; if (calma.matches) return pista('Tu equipo pide menos movimiento, así que los trucos están en pausa.');
  if (sel != null) escoge(null); if (!E.truco(n)) return; $('pista').classList.add('fuera');
  if (n === 'mortal') { setTimeout(golpe, 1900, '50%', '80%'); try { navigator.vibrate?.([0, 1950, 45]); } catch { } }
}
$('secreto').onclick = () => { destapa(true); $('trucos').scrollIntoView({ block: 'nearest' }); $('trucos').querySelector('button').focus({ preventScroll: true }); };
$('trucos').onclick = e => { const b = e.target.closest('[data-truco]'); if (b) truco(b.dataset.truco); };
try { if (localStorage.getItem('modo-trucos')) destapa(false); } catch { }
let tecleado = '';
addEventListener('keydown', e => {
  if (e.key.length !== 1 || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input:not([type=range]):not([type=checkbox]),textarea,dialog')) return;
  tecleado = (tecleado + e.key.toLowerCase()).slice(-5); const k = Object.keys(TRUCOS).find(k => tecleado.endsWith(k)); if (k) { tecleado = ''; destapa(false); truco(TRUCOS[k]); }
});
function pintar() {
  pintaDisenos(); pintaZonas(); if (malla) pintaAjustes(); pintaCuerpo();
  $('deshacer').disabled = !pasado.length; $('rehacer').disabled = !futuro.length; if ($('revisar').disabled && S.tats.length) anima($('revisar'), { scale: [1, 1.14, 1] }, { duration: 420 }); $('revisar').disabled = !S.tats.length;
}
$('camara').onclick = e => { const b = e.target.closest('button'); if (!b || !E) return; b.dataset.z ? E.acercar(+b.dataset.z) : E.vista(b.dataset.v); };

/* ---------- Imagen propia ---------- */
/* Quien llega desde «Pide una cita» (#cita) trae su imagen y, al tocar Listo, vuelve con zona, tamaño y ficha */
const CITA = 'dharkz-cita-', leeCita = k => { try { return JSON.parse(sessionStorage.getItem(CITA + k)); } catch { return null; } };
const deCita = location.hash === '#cita' ? leeCita('img') : null;
let cruda = null, lista = null;
$('archivo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) return pista('Ese archivo no sirve. Usa una imagen PNG, JPG o WebP.');
  if (f.size > 15e6) return pista('La imagen pesa más de 15 MB. Prueba con una más ligera.');
  const url = URL.createObjectURL(f);
  try { abrePrevia(await imagen(url), f.name.replace(/\.\w+$/, '').slice(0, 40)); }
  catch { pista('No se pudo abrir esa imagen.'); } finally { URL.revokeObjectURL(url); }
};
function abrePrevia(i, nombre, id) {
    const k = Math.min(1, 1000 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, i.naturalWidth * k); c.height = Math.max(1, i.naturalHeight * k); c.getContext('2d', { willReadFrequently: true }).drawImage(i, 0, 0, c.width, c.height);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let claro = 0; for (let j = 3; j < d.length; j += 4) if (d[j] < 200) claro++;
    cruda = { c, id, nombre: nombre || 'Mi imagen' }; const yaLimpia = claro > d.length / 4 * .05; $('quitar-fondo').checked = !yaLimpia; $('quitar-fondo').parentElement.hidden = yaLimpia; procesa(); $('previa').hidden = false; $('disenos').hidden = $('filtros').hidden = $('buscar').hidden = true; $('p-diseno').scrollTop = 0;
}
/* Foto sobre piel o con sombras: el fondo cambia de tono, así que se estima por partes.
   Devuelve null si el papel es parejo (un dibujo escaneado): ahí basta un solo tono. */
function fondoLocal(d, w, h, papel) {
  let borde = 0, parejo = 0; const mide = i => { borde++; if (Math.abs(Math.min(d[i], d[i + 1], d[i + 2]) - papel) < papel * .1) parejo++; };
  for (let x = 0; x < w; x += 3) { mide(x * 4); mide(((h - 1) * w + x) * 4); } for (let y = 0; y < h; y += 3) { mide(y * w * 4); mide((y * w + w - 1) * 4); }
  if (parejo > borde * .8) return null;
  const n = 16, lado = Math.max(w, h) / n, gw = Math.ceil(w / lado), gh = Math.ceil(h / lado), casillas = Array.from({ length: gw * gh }, () => []);
  for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const i = (y * w + x) * 4; casillas[(y / lado | 0) * gw + (x / lado | 0)].push(Math.min(d[i], d[i + 1], d[i + 2])); }
  let g = casillas.map(c => { c.sort((a, b) => a - b); return c[c.length * .8 | 0] || papel; });
  const vecinos = f => { g = g.map((_, i) => { const x = i % gw, y = i / gw | 0, v = []; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) if (x + a >= 0 && x + a < gw && y + b >= 0 && y + b < gh) v.push(g[(y + b) * gw + x + a]); return f(v); }); };
  vecinos(v => v.sort((a, b) => a - b)[v.length * .6 | 0]); vecinos(v => v.reduce((a, b) => a + b) / v.length); g = g.map(v => Math.max(v, papel * .4));
  return (x, y) => { const a = Math.max(0, Math.min(gw - 1, x / lado - .5)), b = Math.max(0, Math.min(gh - 1, y / lado - .5)), i = a | 0, j = b | 0, I = Math.min(gw - 1, i + 1), J = Math.min(gh - 1, j + 1), u = a - i, v = b - j; return (g[j * gw + i] * (1 - u) + g[j * gw + I] * u) * (1 - v) + (g[J * gw + i] * (1 - u) + g[J * gw + I] * u) * v; };
}
function procesa() {
  const { width: w, height: h } = cruda.c, im = cruda.c.getContext('2d').getImageData(0, 0, w, h), d = im.data;
  if ($('quitar-fondo').checked) {                     // el papel es el tono claro más común; lo oscuro es tinta
    const H = new Uint32Array(256); for (let i = 0; i < d.length; i += 4) H[Math.min(d[i], d[i + 1], d[i + 2])]++;
    let papel = 255, mejor = 0; for (let v = 90; v < 256; v++) { const n = H[v] + (H[v - 1] || 0) + (H[v + 1] || 0); if (n > mejor) { mejor = n; papel = v; } }
    const local = fondoLocal(d, w, h, papel), tope = local ? .84 : .93, global = papel;
    for (let i = 0; i < d.length; i += 4) { const papel = local ? local(i / 4 % w, i / 4 / w | 0) : global, a = Math.max(0, Math.min(1, (papel * tope - Math.min(d[i], d[i + 1], d[i + 2])) / (papel * (local ? .45 : .6)))); if (a > 0) for (let q = 0; q < 3; q++) d[i + q] = Math.max(0, Math.min(255, (d[i + q] - papel * (1 - a)) / a)); d[i + 3] = Math.round(a * 255); }
  }
  let x0 = w, y0 = h, x1 = 0, y1 = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 25) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  lista = null; const p = $('previa-img'); if (x1 <= x0 || y1 <= y0) { p.width = p.height = 1; $('usar-previa').disabled = true; return pista('No queda nada visible. Prueba sin quitar el fondo.'); }
  const t = document.createElement('canvas'); t.width = w; t.height = h; t.getContext('2d').putImageData(im, 0, 0); p.width = x1 - x0 + 1; p.height = y1 - y0 + 1; p.getContext('2d').drawImage(t, -x0, -y0); lista = p; $('usar-previa').disabled = false;
}
$('quitar-fondo').onchange = procesa;
const cierraPrevia = () => { $('previa').hidden = true; $('disenos').hidden = $('filtros').hidden = $('buscar').hidden = false; cruda = lista = null; };
$('cerrar-previa').onclick = cierraPrevia;
$('usar-previa').onclick = () => { if (!lista) return; const id = cruda.id || 'p' + Date.now().toString(36); listos.delete(id); propias.set(id, { nombre: cruda.nombre, estilo: 'Tu imagen', cm: 12, src: lista.toDataURL('image/webp', .85) }); cierraPrevia(); filtro = busco = $('buscar').value = ''; pintaDisenos(); elegir(id); };

/* ---------- Sin 3D ---------- */
function plano() {
  const marca = v => S.tats.map(t => { const c = mapa[v][t.zona]?.c; if (!c || v === 'espalda' && mapa.frente[t.zona]) return ''; const a = t.dd.asp, w = a >= 1 ? t.cm : t.cm * a, h = a >= 1 ? t.cm / a : t.cm; return `<image href="${esc(t.dd.lienzo.toDataURL())}" x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" preserveAspectRatio="none" transform="translate(${c}) rotate(${t.g2 || 0}) scale(${t.esp ? -1 : 1} 1)" pointer-events="none"/>`; }).join('');
  $('plano').innerHTML = figura('frente', marca('frente')) + figura('espalda', marca('espalda')); for (const p of $('plano').querySelectorAll('path')) p.classList.toggle('z', p.dataset.z === zona);
}

/* ---------- Ficha y solicitud ---------- */
let folio = '', folioDe = '', blob = null;
const b64 = { de: s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''), a: s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) };
const r3 = x => Math.round(x * 1000) / 1000;
const codigo = () => b64.de(JSON.stringify([1, folio, S.sexo, S.comp, S.est, S.tono, S.tats.map(t => [t.d, t.t, r3(t.u), r3(t.v), r3(t.a), r3(t.b), t.cm, t.esp ? 1 : 0]), S.pelo, S.color]));
function deCodigo(c) {
  const [v, f, sexo, comp, est, tono, tats, pelo, color] = JSON.parse(b64.a(c)); if (v !== 1 || !OPC.sexo[sexo] || !OPC.comp[comp] || !OPC.est[est] || !TONOS[tono] || !Array.isArray(tats)) throw 0;
  const n = { sexo, comp, est, tono, pelo, color, tats: tats.slice(0, 8).map(([d, t, u, v, a, b, cm, e], i) => { const N = [t, u, v, a, b, cm]; if (!N.every(Number.isFinite) || !Number.isInteger(t) || t < 0 || t >= malla.I.length / 3) throw 0; return { id: i + 1, d: String(d), t, u, v, a, b, cm: Math.max(2, Math.min(45, cm)), esp: !!e, zona: malla.zonaDe(t) }; }) };
  return { n, f: String(f).replace(/[^\w-]/g, '').slice(0, 20) };
}
const publico = () => /^https?:$/.test(location.protocol) && !('claude' in window);
const enlace = () => location.origin + location.pathname + '#c=' + codigo();
const lineas = () => [`Modelo ${OPC.sexo[S.sexo].toLowerCase()}, complexión ${OPC.comp[S.comp].toLowerCase()}, estatura ${OPC.est[S.est].toLowerCase()}, tono ${S.tono + 1} de ${TONOS.length}`];
const detalle = t => `${nombreZona(t.zona)}, ${textoMedida(t)}, giro: ${textoGiro(angulo(t)).toLowerCase()}${t.esp ? ', en espejo' : ''}`;
function mensaje() {
  const v = i => $(i).value.trim(), f = v('fecha') && v('fecha').split('-').reverse().join('/'), propia = S.tats.some(t => !DISENOS.some(d => d.id === t.d));
  return [`Hola, soy ${v('nombre')}. Quiero pedir una cita.`, `Propuesta ${folio}`, '', ...S.tats.map((t, i) => `${i + 1}. ${datosDe(t.d).nombre}: ${detalle(t)}`), '', ...lineas(), !!f && `Día preferido: ${f}`, !!v('contacto') && `Contacto: ${v('contacto')}`, !!v('notas') && `Notas: ${v('notas')}`, publico() && `\nVer en 3D: ${enlace()}`, propia && 'Uso una imagen propia, la adjunto en este chat.'].filter(x => x !== false && x !== undefined).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
async function hacerFicha() {
  await Promise.all(['600 40px Grenze', '400 20px Hanken', '700 20px Hanken'].map(f => document.fonts.load(f))).catch(() => { });
  const n = S.tats.length, W = 1500, fila = 470, H = Math.max(1130, 190 + n * fila + 110), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H;
  const tx = (s, X, Y, f, col = '#000', max) => { x.font = f; x.fillStyle = col; x.fillText(s, X, Y, max); }, T = 'Grenze,Georgia,serif', B = 'Hanken,sans-serif', caja = (X, Y, w, h) => { const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, '#3a3542'); g.addColorStop(1, '#201d26'); x.fillStyle = g; x.fillRect(X, Y, w, h); };
  x.fillStyle = '#ebe7ef'; x.fillRect(0, 0, W, H); x.fillStyle = '#000'; x.fillRect(0, 0, W, 130);
  tx('Modo Tatuarse', 50, 88, `600 66px ${T}`, '#fff'); x.textAlign = 'right'; tx(folio, W - 50, 84, `700 34px ${B}`, '#fcee0a'); x.textAlign = 'left';
  const h1 = Math.min(H - 300, 1000), foco = S.tats[0]; caja(50, 170, 470, h1); if (E) x.drawImage(E.foto(470, h1, 'cuerpo', vista(foco)), 50, 170);
  const y = 170 + h1 + 42;
  tx(`Modelo ${OPC.sexo[S.sexo].toLowerCase()}, complexión ${OPC.comp[S.comp].toLowerCase()}`, 50, y, `700 23px ${B}`, '#000', 470); tx(`Estatura ${OPC.est[S.est].toLowerCase()}, tono de piel ${S.tono + 1} de ${TONOS.length}`, 50, y + 32, `400 22px ${B}`, '#000', 470); x.fillStyle = TONOS[S.tono]; x.fillRect(50, y + 48, 470, 14);
  S.tats.forEach((t, i) => {
    const Y = 170 + i * fila, a = 330; if (E) { caja(560, Y, a, a); x.drawImage(E.foto(a, a, 'cerca', vista(t)), 560, Y); caja(905, Y, a, a); x.drawImage(E.foto(a, a, 'angulo', vista(t)), 905, Y); }
    x.fillStyle = '#fff'; x.fillRect(1250, Y, 200, a); const l = t.dd.lienzo, k = Math.min(176 / l.width, 306 / l.height); x.drawImage(l, 1350 - l.width * k / 2, Y + a / 2 - l.height * k / 2, l.width * k, l.height * k);
    tx(datosDe(t.d).nombre, 560, Y + a + 50, `600 44px ${T}`, '#000', 890); tx(detalle(t), 560, Y + a + 86, `400 24px ${B}`, '#000', 890);
  });
  tx('Referencia orientativa. Las medidas son aproximadas y el diseño final lo define el artista.', 560, H - 40, `400 20px ${B}`, '#4a4553', 890);
  return c;
}
const ponFolio = () => { const f = copia(); if (f !== folioDe) { folioDe = f; const az = crypto.getRandomValues(new Uint8Array(5)); folio = `MT-${new Date().getFullYear()}-${[...az].map(b => '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'[b & 31]).join('')}`; } };
async function vuelveACita() {
  const t = S.tats.find(t => t.d === deCita.id) || actual() || S.tats.at(-1); ponFolio(); $('revisar').disabled = true; pista('Llevando tu prueba a la cita…', 0);
  const c = await hacerFicha(), m = document.createElement('canvas'), x = m.getContext('2d'); m.width = m.height = 360; x.fillStyle = '#26222d'; x.fillRect(0, 0, 360, 360);
  if (E) x.drawImage(E.foto(360, 360, 'angulo', vista(t)), 0, 0); else { const l = t.dd.lienzo, k = 320 / Math.max(l.width, l.height); x.fillStyle = '#fff'; x.fillRect(0, 0, 360, 360); x.drawImage(l, 180 - l.width * k / 2, 180 - l.height * k / 2, l.width * k, l.height * k); }
  const r = { nueva: true, img: deCita.id, folio, zona: t.zona, lugar: nombreZona(t.zona), medida: textoMedida(t), cm: t.cm, nombre: t.d === deCita.id ? '' : datosDe(t.d).nombre, enlace: publico() ? enlace() : '', mini: m.toDataURL('image/jpeg', .85), ficha: c.toDataURL('image/jpeg', .88) };
  const guarda = v => { try { sessionStorage.setItem(CITA + '3d', JSON.stringify(v)); return true; } catch { return false; } };
  if (guarda(r) || guarda({ ...r, ficha: '' })) location.href = '../index.html#cita'; else { $('revisar').disabled = false; pista('Tu navegador no dejó guardar la prueba. Vuelve con la flecha de arriba.', 7000); }
}
$('revisar').onclick = async () => {
  if (deCita) return vuelveACita(); ponFolio();
  $('ficha').removeAttribute('src'); $('final').showModal(); if (E) E.pausa = true; $('final').scrollTop = 0; $('t-final').focus({ preventScroll: true });
  const hoy = new Date(); $('fecha').min = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
  const c = await hacerFicha(); blob = await new Promise(r => c.toBlob(r, 'image/png')); const u = $('ficha').src; if (u.startsWith('blob:')) URL.revokeObjectURL(u); $('ficha').src = URL.createObjectURL(blob); arma();
  try { $('compartir').hidden = !navigator.canShare?.({ files: [archivo()] }) || !publico(); } catch { $('compartir').hidden = true; }
};
const archivo = () => new File([blob], `${folio}.png`, { type: 'image/png' });
const arma = () => { $('wa').href = `https://wa.me/${SITIO.whatsapp || ''}?text=${encodeURIComponent(mensaje())}`; };
$('nota-wa').textContent = 'WhatsApp se abre con el mensaje escrito. Adjunta allí la imagen de tu ficha; nada se envía hasta que tú lo confirmes.' + (SITIO.whatsapp ? '' : ' Te pedirá elegir el contacto del estudio.');
const conNombre = () => { const ok = !!$('nombre').value.trim(); $('e-nombre').textContent = ok ? '' : 'Escribe tu nombre para que el estudio sepa quién eres.'; $('nombre').toggleAttribute('aria-invalid', !ok); if (!ok) $('nombre').focus(); return ok; };
$('pedir').oninput = () => { if ($('nombre').value.trim()) $('e-nombre').textContent = ''; arma(); };
$('pedir').onsubmit = e => { e.preventDefault(); $('wa').click(); };
$('wa').onclick = e => { if (!conNombre()) e.preventDefault(); else arma(); };
$('copiar').onclick = async () => { if (!conNombre()) return; try { await navigator.clipboard.writeText(mensaje()); $('copiar').textContent = 'Mensaje copiado'; } catch { $('copiar').textContent = 'No se pudo copiar'; } setTimeout(() => $('copiar').textContent = 'Copiar el mensaje', 2500); };
$('bajar').onclick = async () => {
  if (!blob) return; const d = window.claude?.use ? await window.claude.use('downloads').catch(() => null) : null;
  if (d) return d.save({ filename: `${folio}.png`, data: blob }).catch(() => { });
  const a = document.createElement('a'); a.href = $('ficha').src; a.download = `${folio}.png`; a.click();
};
$('compartir').onclick = () => navigator.share({ files: [archivo()], title: `Propuesta ${folio}` }).catch(() => { });
$('final').onclose = () => { if (E) E.pausa = false; };
$('cerrar').onclick = () => $('final').close(); $('final').onclick = e => { if (e.target === $('final')) $('final').close(); };

/* ---------- Arranque ---------- */
ficha('diseno'); pintar();
(async () => {
  [malla, mapa] = await Promise.all([cargarMalla(), fetch('cuerpos/mapa.json').then(r => r.json())]);
  let inicio = null, abierto = '';
  const c = location.hash.match(/^#c=([\w-]+)$/);
  if (c) try { const { n, f } = deCodigo(c[1]); inicio = JSON.stringify(conPelo(n)); abierto = f; } catch { pista('Ese enlace no se pudo leer.'); }
  if (!inicio) try { const g = JSON.parse(localStorage.getItem(CLAVE)); if (g) { for (const [id, p] of g.p) propias.set(id, p); const s = JSON.parse(g.s); if (TONOS[s.tono] && OPC.comp[s.comp] && s.tats.every(t => ZONAS[base(t.zona)] && t.t < malla.I.length / 3)) inicio = g.s; } } catch { }
  try { const m = await import('./escena.js'); if (new URLSearchParams(location.search).has('2d')) throw Error('2d'); E = m.crearEscena($('lienzo'), malla, avisos); }
  catch (e) { E = null; sin3d = true; document.body.classList.add('plano'); $('plano').hidden = false; }
  if (inicio) S = { ...conPelo(JSON.parse(inicio)), tats: [] };
  if (E) { E.ponerTono(TONOS[S.tono]); await cuerpo(false); }
  if (inicio) await restaurar(inicio, false); else { foto = copia(); peinado(); }
  if (abierto) { folio = abierto; folioDe = foto; }
  if (sin3d) plano(); pintar();
  if (E) await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r))));   // la cortina se abre cuando el cuerpo ya está dibujado
  $('carga').classList.add('fuera'); E?.decorar().catch(() => { });
  if (deCita) {
    document.querySelector('.volver').href = '../index.html#cita'; $('revisar').setAttribute('aria-label', 'Listo, volver a mi cita');
    const ya = S.tats.find(t => t.d === deCita.id); if (ya) { escoge(ya.id); ficha('ajustar'); E?.enfocar(ya, ya.zona); return pista('Acomódala y toca «Listo» para volver a tu cita.', 7000); }
    const z = llano(leeCita('3')?.zona || ''), k = ['', '-izq'].map(q => z + q).find(q => malla.info.zonas[q]); escoge(null); zona = k || null; ficha('diseno'); E?.entrada();
    try { abrePrevia(await imagen(deCita.src), deCita.nombre, deCita.id); return pista('Pruébala en el cuerpo. Con «Listo» vuelves a tu cita.', 7000); } catch { }
  }
  const pedido = location.hash.match(/^#d=([\w-]+)$/)?.[1], ya = pedido && S.tats.find(t => t.d === pedido);   // viene de la página con un diseño elegido
  if (pedido) history.replaceState(null, '', location.pathname + location.search);
  if (ya) { escoge(ya.id); ficha('ajustar'); E?.enfocar(ya, ya.zona); return; } if (DISENOS.some(d => d.id === pedido)) { sel = null; return elegir(pedido); }
  if (!abierto) E?.entrada();
  if (abierto) { const t = S.tats[0]; if (t && E) E.enfocar(t, t.zona); pista(`Propuesta ${abierto}`); }
  else if (sin3d) pista('Tu equipo no muestra 3D. Puedes elegir lugar y diseño sobre la silueta.', 7000);
  else if (!S.tats.length) pista('Elige un diseño o toca el cuerpo.', 6000);
})().catch(e => { console.error(e); $('carga').innerHTML = '<p>No se pudo cargar. Revisa tu conexión y recarga la página.</p>'; });
