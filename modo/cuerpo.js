/* Cuerpo: malla compartida por todas las complexiones y cálculo de la tinta sobre la piel.
   Un punto de la piel se guarda como {t, u, v}: triángulo de la malla y posición dentro de él.
   Como todos los cuerpos usan la misma malla, ese punto es el mismo lugar anatómico en todos. */
const BASE = new URL('cuerpos/', import.meta.url);
const leer = async f => { const r = await fetch(new URL(f, BASE)); if (!r.ok) throw Error(f); return r; };

export async function cargarMalla() {
  const [info, bin] = await Promise.all([leer('cuerpos.json').then(r => r.json()), leer('malla.bin').then(r => r.arrayBuffer())]);
  const nv = info.vertices, nf = info.caras, F = new Uint16Array(bin, 0, nf * 4);
  const zona = new Uint8Array(bin, nf * 8, nf), ropa = [0, 1].map(i => new Uint8Array(bin, nf * 9 + nv * i, nv));

  // Subdivisión de Catmull-Clark: aristas únicas
  const mapa = new Map(), ea = [], eb = [], suma = [], cuantas = [], E = new Uint32Array(nf * 4);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) {
    const a = F[f * 4 + k], b = F[f * 4 + (k + 1) % 4], c = Math.min(a, b) * 65536 + Math.max(a, b);
    let e = mapa.get(c); if (e === undefined) { mapa.set(c, e = ea.length); ea.push(a); eb.push(b); cuantas.push(0); suma.push([]); }
    E[f * 4 + k] = e; cuantas[e]++; suma[e].push(f);
  }
  const ne = ea.length, N = nv + ne + nf, val = new Uint8Array(nv);
  for (let e = 0; e < ne; e++) { val[ea[e]]++; val[eb[e]]++; }
  const Q = new Uint32Array(nf * 16), I = new Uint32Array(nf * 24);
  for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) {
    const q = [F[f * 4 + k], nv + E[f * 4 + k], nv + ne + f, nv + E[f * 4 + (k + 3) % 4]], i = f * 4 + k;
    Q.set(q, i * 4); I.set([q[0], q[1], q[2], q[0], q[2], q[3]], i * 6);
  }
  function subdividir(P, d) {
    const R = new Float32Array(N * d), fo = (nv + ne) * d, eo = nv * d;
    for (let f = 0; f < nf; f++) for (let j = 0; j < d; j++) { let s = 0; for (let k = 0; k < 4; k++) s += P[F[f * 4 + k] * d + j]; R[fo + f * d + j] = s / 4; }
    const G = new Float32Array(nv * d);
    for (let e = 0; e < ne; e++) for (let j = 0; j < d; j++) {
      const a = P[ea[e] * d + j], b = P[eb[e] * d + j], c = suma[e];
      R[eo + e * d + j] = c.length === 2 ? (a + b + R[fo + c[0] * d + j] + R[fo + c[1] * d + j]) / 4 : (a + b) / 2;
      G[ea[e] * d + j] += a + b; G[eb[e] * d + j] += a + b;              // 2 x punto medio
    }
    const H = new Float32Array(nv * d);
    for (let f = 0; f < nf; f++) for (let k = 0; k < 4; k++) for (let j = 0; j < d; j++) H[F[f * 4 + k] * d + j] += R[fo + f * d + j];
    for (let i = 0; i < nv; i++) for (let j = 0; j < d; j++) { const n = val[i]; R[i * d + j] = (H[i * d + j] / n + G[i * d + j] / n + (n - 3) * P[i * d + j]) / n; }
    return R;
  }

  // Vecinos (con diagonales) y triángulos de cada vértice, en listas compactas
  const nq = nf * 4, cuenta = new Uint32Array(N + 1);
  for (let i = 0; i < nq * 4; i++) cuenta[Q[i] + 1]++;
  for (let i = 0; i < N; i++) cuenta[i + 1] += cuenta[i];
  const deQ = new Uint32Array(nq * 4), pos = cuenta.slice();
  for (let i = 0; i < nq * 4; i++) deQ[pos[Q[i]]++] = i >> 2;

  const zonaDe = t => zona[t >> 3], porIndice = [];
  for (const [n, z] of Object.entries(info.zonas)) porIndice[z.i] = n;
  return { info, N, Q, I, cuenta, deQ, subdividir, nv, zona, zonaDe: t => porIndice[zonaDe(t)],
    cubre: ropa.map(r => subdividir(Float32Array.from(r, x => x / 255), 1)),
    inicio: z => ({ t: info.zonas[z].cara * 8 + 1, u: .5, v: .5 }) };
}

const guardados = new Map();
const unaVez = (id, f) => { if (!guardados.has(id)) guardados.set(id, f().catch(e => { guardados.delete(id); throw e; })); return guardados.get(id); };
const deByte = (b, i, n) => Float32Array.from(new Uint8Array(b, i, n), x => x / 255);
/* Un cuerpo y su prenda, ya vestida: P y ao son la piel; G y aoG, la tela */
export const cargarCuerpo = (m, id) => unaVez(id, async () => {
  const b = await leer(id + '.bin').then(r => r.arrayBuffer()), nv = m.nv, ng = m.info.ropa[id[0]][0], q = nv * 6 + ng * 6;
  return { P: m.subdividir(Float32Array.from(new Int16Array(b, 0, nv * 3), x => x / 100), 3), G: Float32Array.from(new Int16Array(b, nv * 6, ng * 3), x => x / 100), ao: m.subdividir(deByte(b, q, nv), 1), aoG: deByte(b, q + nv, ng) };
});
/* Malla de la prenda: triángulos, vértice de piel más cercano y distancias (cm) para costuras y franjas */
export const cargarRopa = (m, s) => unaVez('ropa-' + s, async () => {
  const b = await leer(`ropa-${s}.bin`).then(r => r.arrayBuffer()), [n, t] = m.info.ropa[s], q = t * 6 + n * 2, cm = i => Float32Array.from(new Uint8Array(b, q + n * i, n), x => x / 25), M = new Float32Array(n * 3);
  [cm(0), cm(1), cm(2)].forEach((c, j) => c.forEach((x, i) => { M[i * 3 + j] = x; }));
  return { I: new Uint16Array(b, 0, t * 3), cerca: new Uint16Array(b, t * 6, n), M };
});
/* Pesos de los huesos (los 4 mayores por vértice) y desplazamiento de los párpados */
export const cargarHuesos = m => unaVez('huesos', async () => {
  const b = await leer('huesos.bin').then(r => r.arrayBuffer()), nh = m.info.nHuesos, np = m.info.parpado, { N, nv } = m, W = [];
  for (let h = 0; h < nh; h++) W.push(m.subdividir(deByte(b, h * nv, nv), 1));
  const I = new Uint8Array(N * 4), K = new Float32Array(N * 4);
  for (let v = 0; v < N; v++) { let s = 0; for (let k = 0; k < 4; k++) { let g = 0, x = 0; for (let h = 0; h < nh; h++) { const w = W[h][v]; if (w > x && !(k && (I[v * 4] === h || k > 1 && I[v * 4 + 1] === h || k > 2 && I[v * 4 + 2] === h))) { x = w; g = h; } } I[v * 4 + k] = g; K[v * 4 + k] = x; s += x; } for (let k = 0; k < 4; k++) K[v * 4 + k] /= s || 1; }
  const o = nh * nv, pi = new Uint16Array(b.slice(o, o + np * 2)), pd = new Int16Array(b.slice(o + np * 2, o + np * 8)), D = new Float32Array(nv * 3);
  pi.forEach((v, i) => { for (let j = 0; j < 3; j++) D[v * 3 + j] = pd[i * 3 + j] / 1000; });
  return { I, K, parpado: m.subdividir(D, 3) };
});
const PELO = new URL('pelo/', import.meta.url);
export const cargarPelo = n => unaVez('pelo-' + n, async () => {
  const r = await fetch(new URL(n + '.bin', PELO)); if (!r.ok) throw Error(n); const b = await r.arrayBuffer(), [v, t] = new Uint16Array(b, 0, 2), img = new Image(); img.src = new URL(n + '.webp', PELO); await img.decode();
  return { n: v, ref: new Uint16Array(b, 4, v * 3), w: new Int16Array(b, 4 + v * 6, v * 3), o: new Int16Array(b, 4 + v * 12, v * 3), uv: Float32Array.from(new Uint16Array(b, 4 + v * 18, v * 2), x => x / 65535), I: new Uint16Array(b, 4 + v * 22, t), img };
});
export function peinar(h, P, R) {                   // coloca cada mechón según la cabeza que toque
  for (let i = 0; i < h.n * 3; i++) { const c = i % 3, k = i - c; R[i] = h.o[i] / 500 + (P[h.ref[k] * 3 + c] * h.w[k] + P[h.ref[k + 1] * 3 + c] * h.w[k + 1] + P[h.ref[k + 2] * 3 + c] * h.w[k + 2]) / 10000; }
}

export function normales(m, P, R) {
  const { Q } = m; R.fill(0);
  for (let i = 0; i < Q.length; i += 4) {
    const a = Q[i] * 3, b = Q[i + 1] * 3, c = Q[i + 2] * 3, d = Q[i + 3] * 3;
    const x1 = P[c] - P[a], y1 = P[c + 1] - P[a + 1], z1 = P[c + 2] - P[a + 2], x2 = P[d] - P[b], y2 = P[d + 1] - P[b + 1], z2 = P[d + 2] - P[b + 2];
    const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2;
    for (const v of [a, b, c, d]) { R[v] += x; R[v + 1] += y; R[v + 2] += z; }
  }
  for (let i = 0; i < R.length; i += 3) { const l = Math.hypot(R[i], R[i + 1], R[i + 2]) || 1; R[i] /= l; R[i + 1] /= l; R[i + 2] /= l; }
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unidad = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const plano = (d, n) => { const k = dot(d, n); return unidad([d[0] - n[0] * k, d[1] - n[1] * k, d[2] - n[2] * k]); };
const lee = (P, i) => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];

/* Marco local de un ancla: punto p, normal n, y = arriba del diseño, x = su derecha.
   (a, b) guarda "arriba" en el sistema del propio triángulo, así gira con el cuerpo. */
export function marco(m, P, NN, k) {
  const [i, j, l] = [0, 1, 2].map(q => m.I[k.t * 3 + q]), A = lee(P, i), B = lee(P, j), C = lee(P, l), w = 1 - k.u - k.v;
  const p = A.map((x, q) => x * w + B[q] * k.u + C[q] * k.v), n = unidad(lee(NN, i).map((x, q) => x * w + NN[j * 3 + q] * k.u + NN[l * 3 + q] * k.v));
  const e1 = B.map((x, q) => x - A[q]), e2 = C.map((x, q) => x - A[q]);
  const y = plano(e1.map((x, q) => x * k.a + e2[q] * k.b), n);
  return { p, n, y, x: cruz(y, n), e1, e2 };
}
export function apuntar(m, P, NN, k, d) {        // fija "arriba" hacia la dirección d
  const { n, e1, e2 } = marco(m, P, NN, { ...k, a: 1, b: 0 }), y = plano(d, n);
  const a = dot(e1, e1), b = dot(e1, e2), c = dot(e2, e2), r = dot(y, e1), s = dot(y, e2), det = a * c - b * b || 1;
  k.a = (c * r - b * s) / det; k.b = (a * s - b * r) / det;
}
export function girar(m, P, NN, k, ang) {        // sentido horario visto de frente
  const { x, y } = marco(m, P, NN, k), c = Math.cos(ang), s = Math.sin(ang);
  apuntar(m, P, NN, k, y.map((q, i) => q * c + x[i] * s));
}

/* Mapa exponencial discreto (Schmidt et al., 2006): recorre la piel desde el ancla
   y da a cada vértice sus coordenadas en cm sobre el papel del diseño. */
const mem = {};
export function envolver(m, P, NN, k, ancho, alto) {
  if (!mem.est || mem.est.length !== m.N) Object.assign(mem, { est: new Uint32Array(m.N), vez: 0, U: new Float32Array(m.N * 2), X: new Float32Array(m.N * 3), D: new Float32Array(m.N) });
  const { est, U, X, D } = mem, { Q, cuenta, deQ } = m, abierto = (mem.vez += 2) - 1, hecho = mem.vez;
  const o = marco(m, P, NN, k), hw = ancho / 2 + 2.5, hh = alto / 2 + 2.5;
  const M = [], sube = (d, i) => { let c = M.push([d, i]) - 1; while (c) { const p = (c - 1) >> 1; if (M[p][0] <= M[c][0]) break; [M[p], M[c]] = [M[c], M[p]]; c = p; } };
  const baja = () => { const r = M[0], f = M.pop(); if (M.length) { M[0] = f; let c = 0; for (;;) { let h = c * 2 + 1; if (h >= M.length) break; if (h + 1 < M.length && M[h + 1][0] < M[h][0]) h++; if (M[c][0] <= M[h][0]) break; [M[c], M[h]] = [M[h], M[c]]; c = h; } } return r; };
  const semilla = new Set();
  for (const v of [0, 1, 2].map(q => m.I[k.t * 3 + q])) for (let i = cuenta[v]; i < cuenta[v + 1]; i++) for (let q = 0; q < 4; q++) semilla.add(Q[deQ[i] * 4 + q]);
  const fija = new Set();
  for (const v of semilla) {
    const d = [P[v * 3] - o.p[0], P[v * 3 + 1] - o.p[1], P[v * 3 + 2] - o.p[2]], l = Math.fround(Math.hypot(...d)), n = lee(NN, v);
    if (dot(n, o.n) < .3) continue;
    let a = dot(d, o.x), b = dot(d, o.y); const r = Math.hypot(a, b) || 1; a *= l / r; b *= l / r;
    U[v * 2] = a; U[v * 2 + 1] = b; X.set(plano(o.x, n), v * 3); D[v] = l; est[v] = abierto; fija.add(v); sube(l, v);
  }
  const orden = [];
  while (M.length) {
    const [d, v] = baja(); if (est[v] === hecho || d > D[v]) continue;
    const n = lee(NN, v), pv = lee(P, v);
    if (!fija.has(v)) {                            // media de los vecinos ya resueltos
      let sw = 0, u0 = 0, u1 = 0; const sx = [0, 0, 0];
      for (let i = cuenta[v]; i < cuenta[v + 1]; i++) for (let q = 0; q < 4; q++) {
        const r = Q[deQ[i] * 4 + q]; if (r === v || est[r] !== hecho) continue;
        const nr = lee(NN, r), xr = lee(X, r), yr = cruz(nr, xr), e = [pv[0] - P[r * 3], pv[1] - P[r * 3 + 1], pv[2] - P[r * 3 + 2]], l = Math.hypot(...e) || 1e-6;
        const a = dot(e, xr), b = dot(e, yr), h = l / (Math.hypot(a, b) || 1), w = 1 / l;
        u0 += w * (U[r * 2] + a * h); u1 += w * (U[r * 2 + 1] + b * h); for (let j = 0; j < 3; j++) sx[j] += w * xr[j]; sw += w;
      }
      if (!sw) continue;
      U[v * 2] = u0 / sw; U[v * 2 + 1] = u1 / sw; X.set(plano(sx, n), v * 3);
    }
    est[v] = hecho; orden.push(v);
    if (Math.abs(U[v * 2]) > hw || Math.abs(U[v * 2 + 1]) > hh) continue;
    for (let i = cuenta[v]; i < cuenta[v + 1]; i++) for (let q = 0; q < 4; q++) {
      const r = Q[deQ[i] * 4 + q]; if (est[r] === hecho) continue;
      const nd = Math.fround(d + Math.hypot(P[r * 3] - pv[0], P[r * 3 + 1] - pv[1], P[r * 3 + 2] - pv[2]));
      if (est[r] !== abierto || nd < D[r]) { est[r] = abierto; D[r] = nd; sube(nd, r); }
    }
  }
  // Cuadriláteros que toca el diseño
  const nuevo = new Map(), idx = [], vistos = new Set(), src = [];
  for (const v of orden) for (let i = cuenta[v]; i < cuenta[v + 1]; i++) {
    const c = deQ[i]; if (vistos.has(c)) continue; vistos.add(c);
    const q = [Q[c * 4], Q[c * 4 + 1], Q[c * 4 + 2], Q[c * 4 + 3]]; if (q.some(x => est[x] !== hecho)) continue;
    const us = q.map(x => U[x * 2]), vs = q.map(x => U[x * 2 + 1]);
    if (Math.max(...us) < -ancho / 2 || Math.min(...us) > ancho / 2 || Math.max(...vs) < -alto / 2 || Math.min(...vs) > alto / 2) continue;
    let roto = false;                              // donde el papel se encuentra consigo mismo, no se dibuja
    for (let e = 0; e < 4; e++) { const a = q[e], b = q[(e + 1) % 4]; if (Math.hypot(us[e] - us[(e + 1) % 4], vs[e] - vs[(e + 1) % 4]) > 2.2 * Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) + .15) roto = true; }
    if (roto) continue;
    const s = q.map(x => { let y = nuevo.get(x); if (y === undefined) { nuevo.set(x, y = src.length); src.push(x); } return y; });
    idx.push(s[0], s[1], s[2], s[0], s[2], s[3]);
  }
  const uv = new Float32Array(src.length * 2);
  src.forEach((v, i) => { uv[i * 2] = U[v * 2] / ancho + .5; uv[i * 2 + 1] = U[v * 2 + 1] / alto + .5; });
  return { src, idx, uv, o };
}
