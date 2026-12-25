/* Animación de reposo: respira, cambia el peso, parpadea y de vez en cuando hace un gesto.
   También reacciona: al estrenar tatuaje o peinado se mira, asiente y sonríe un poco (gestos «gusta…»).
   Once huesos sencillos. `fuerza` va de 0 (quieto, para tatuar) a 1. */
import { Matrix4, Vector3, Quaternion } from './lib/three.min.js';
export const NH = 11;
const [FIJO, PIERNA_I, PIERNA_D, CADERA, CINTURA, PECHO, CABEZA, BRAZO_I, BRAZO_D, ANTE_I, ANTE_D] = Array(NH).keys();
const V = a => new Vector3(...a), X = V([1, 0, 0]), Y = V([0, 1, 0]), Z = V([0, 0, 1]), suave = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export function crearReposo() {
  const H = Array.from({ length: NH }, () => new Matrix4()), q = new Quaternion(), a = new Matrix4(), b = new Matrix4(), raiz = new Matrix4();
  let J = null, gesto = null, proximo = 5, parpadeo = 2, resto = [0, 0], ultimo = -1, pedido = null, ya = false, pose = null, antes = 0; const r = { H, fuerza: 0, cierre: 0, sonrisa: 0, gustos: [] };
  const dura = 2.9, sube = (t, a, b) => suave((t - a) / (b - a)), tramo = (t, a, b, c, d) => sube(t, a, b) * (1 - sube(t, c, d));
  /* dos cabeceos: el segundo más corto, como quien dice «sí, sí» */
  const si = t => { const u = (t - 1.45) / .46; return u > 0 && u < 2 ? Math.sin(u * Math.PI % Math.PI) ** 2 * (u < 1 ? 1 : .7) : 0; };
  const agrado = (p, t, m = .24) => { p.cx += m * si(t) - .07 * tramo(t, 1.1, 1.45, 2.4, 2.8); p.so = tramo(t, .9, 1.5, 2.5, 2.9); };
  const mira = t => tramo(t, .05, .5, 1.05, 1.45);
  /* Trucos secretos. El cuerpo entero se mueve con rx (voltereta), gy (vuelta), y (altura) y ap (aplastarse, como en los dibujos animados) */
  const TAU = Math.PI * 2;
  const mortal = (p, t) => {
    const u = (t - .95) / .95, aire = u > 0 && u < 1, carga = tramo(t, .25, .75, .86, .97), cae = tramo(t, 1.88, 1.96, 1.98, 2.3), bola = tramo(t, 1.05, 1.25, 1.5, 1.8), fin = tramo(t, 2.15, 2.4, 3.1, 3.4);
    if (aire) { p.y = 300 * u * (1 - u); p.rx = -TAU * (.45 * u + .55 * suave(u)); }
    const alza = tramo(t, .86, 1, 1.1, 1.3), atras = Math.max(carga, cae * .6);
    p.ap = -.13 * carga - .12 * cae + .05 * tramo(t, .92, 1, 1.02, 1.2); p.dob = .5 * carga + .42 * cae + .75 * bola; p.cx += .3 * bola - .25 * carga - .12 * fin;
    for (const q of [p.bi, p.bd]) { q[0] += 1.5 * alza + .7 * bola - .75 * atras - .3 * fin; q[1] += .3 * alza + .3 * fin; }
    p.ai += 1.1 * bola; p.ad += 1.1 * bola; p.pecho -= .12 * fin; p.so = fin;
  };
  const baile = (p, t) => {
    const g = tramo(t, .1, .5, 3.1, 3.5), fl = tramo(t, 3.1, 3.5, 6.3, 6.7), ar = tramo(t, 6.3, 6.7, 9.1, 9.6), w = t * TAU, s = Math.sin(w), v = t * TAU * 1.25, z = Math.sin(v), bote = Math.sin(w) ** 2;
    // 1: caderas y puños alternados
    p.dx += 4.5 * s * g; p.tw += .16 * s * g; p.ai += (1.25 + .35 * s) * g; p.ad += (1.25 - .35 * s) * g; p.bi[0] += (.45 + .45 * s) * g; p.bd[0] += (.45 - .45 * s) * g;
    // 2: los dos brazos a un lado, la cadera al otro, y un brazo pasa por delante
    const de = Math.sin(v / 2) > 0 ? 1 : -1; p.dx -= 6 * z * fl; p.bi[1] += (.5 * z - .1) * fl; p.bd[1] += (-.5 * z - .1) * fl; p.bi[0] += .5 * z * de * fl; p.bd[0] -= .5 * z * de * fl;
    // 3: manos arriba, saltitos y una vuelta
    p.bi[1] += (1.6 + .2 * s) * ar; p.bd[1] += (1.6 - .2 * s) * ar; p.ai += (.15 + .4 * bote) * ar; p.ad += (.15 + .4 * bote) * ar; p.dx += 3.5 * s * ar; p.y = 5 * bote * ar; p.gy = TAU * sube(t, 7.4, 8.5);
    p.ap = -.03 * (1 - bote) * (g + fl + ar); p.cx += .16 * bote * (g + ar) + .05 * fl; p.cz += .1 * s * (g + ar) - .1 * z * fl; p.so = tramo(t, .2, .8, 9, 9.6);
  };
  /* m = padre · giro alrededor de p */
  const gira = (m, padre, p, ...giros) => { m.copy(padre).multiply(a.makeTranslation(p)); for (const [e, g] of giros) m.multiply(b.makeRotationFromQuaternion(q.setFromAxisAngle(e, g))); return m.multiply(a.makeTranslation(-p.x, -p.y, -p.z)); };
  const GESTOS = {                                     // k: 0..1..0, t: segundos dentro del gesto
    miraIzq: [4.6, (k, t, p) => { p.bi[0] += .28 * k; p.ai += 1.0 * k; p.cy += .42 * k; p.cx += .34 * k; p.tw += .08 * k; p.ri = Math.sin(t * 2.2) * .1 * k; }],
    miraDer: [4.6, (k, t, p) => { p.bd[0] += .28 * k; p.ad += 1.0 * k; p.cy -= .42 * k; p.cx += .34 * k; p.tw -= .08 * k; p.ri = Math.sin(t * 2.2) * .1 * k; }],
    alrededor: [4.4, (k, t, p) => { p.cy += Math.sin(t / 4.4 * Math.PI * 2) * .55 * k; p.tw += Math.sin(t / 4.4 * Math.PI * 2) * .1 * k; }],
    hombros: [3.4, (k, t, p) => { p.pecho -= .09 * k; p.cx -= .12 * k; p.bi[1] += .16 * k; p.bd[1] += .16 * k; p.bi[0] -= .22 * k; p.bd[0] -= .22 * k; p.tw += Math.sin(t * 3.7) * .07 * k; }],
    abajo: [3.8, (k, t, p) => { p.cx += .5 * k; p.pecho += .05 * k; p.cz += Math.sin(t * 1.7) * .06 * k; }],
    cuello: [3.2, (k, t, p) => { p.cz += Math.sin(t / 3.2 * Math.PI * 2) * .24 * k; }],
    saluda: [1.5, (k, t, p) => { p.cx -= .2 * tramo(t, .1, .4, .5, .95); p.so = tramo(t, .1, .5, .9, 1.4); }, .2],
    gustaIzq: [dura, (k, t, p) => { const b = tramo(t, 0, .55, 2.2, 2.9), m = mira(t); const l = b * (.3 + .7 * m); p.bi[0] += .3 * l; p.ai += 1.05 * l; p.cy += .42 * m; p.cx += .34 * m; p.tw += .07 * b; p.ri = Math.sin(t * 4.6) * .22 * m; agrado(p, t); }, .2],
    gustaDer: [dura, (k, t, p) => { const b = tramo(t, 0, .55, 2.2, 2.9), m = mira(t); const l = b * (.3 + .7 * m); p.bd[0] += .3 * l; p.ad += 1.05 * l; p.cy -= .42 * m; p.cx += .34 * m; p.tw -= .07 * b; p.ri = Math.sin(t * 4.6) * .22 * m; agrado(p, t); }, .2],
    gustaTorso: [dura, (k, t, p) => { const m = mira(t), o = tramo(t, 1.1, 1.5, 2.2, 2.9); p.cx += .5 * m; p.pecho += .05 * m - .08 * o; p.bi[1] += .12 * o; p.bd[1] += .12 * o; p.bi[0] -= .14 * o; p.bd[0] -= .14 * o; agrado(p, t); }, .2],
    gustaPierna: [dura, (k, t, p) => { const m = mira(t); p.cx += .46 * m; p.pecho += .13 * m; p.tw += .1 * m; p.cz += .07 * m; agrado(p, t); }, .2],
    gustaEspalda: [dura, (k, t, p) => { const b = tramo(t, 0, .6, 2.3, 2.9); p.cy += .72 * b; p.tw += .16 * b; p.cx += .16 * mira(t); agrado(p, t, .2); }, .2],
    gustaPelo: [dura, (k, t, p) => { p.cy += Math.sin(sube(t, .05, 1.4) * Math.PI * 2) * .5; p.cz += Math.sin(sube(t, .05, 1.4) * Math.PI * 2) * .07; agrado(p, t); }, .2],
    mortal: [3.4, (k, t, p) => mortal(p, t), .2],
    baile: [9.6, (k, t, p) => baile(p, t), .2]
  };
  const SUELTOS = ['miraIzq', 'miraDer', 'alrededor', 'hombros', 'abajo', 'cuello'];
  /* La postura persigue al gesto en vez de saltar a él: encadenar o cortar gestos nunca da tirones */
  const persigue = (p, t) => {
    const d = t - antes; antes = t; const n = [p.pecho, p.tw, p.cx, p.cy, p.cz, p.ai, p.ad, p.ri, ...p.bi, ...p.bd, p.so, p.dx, p.dob, p.ap], k = !pose || d < 0 || d > .4 ? 1 : 1 - Math.exp(-d * 17);
    pose = pose ? pose.map((x, i) => x + (n[i] - x) * k) : n; [p.pecho, p.tw, p.cx, p.cy, p.cz, p.ai, p.ad, p.ri, p.bi[0], p.bi[1], p.bd[0], p.bd[1], p.so, p.dx, p.dob, p.ap] = pose;
    // si se corta a media vuelta, termina de girar por el lado corto
    const q = Math.exp(-Math.max(0, d) * 9); resto = resto.map(x => x * q); p.gy += resto[0]; p.y += resto[1]; r.gy = p.gy; r.alto = p.y;
  };
  r.articulaciones = h => { J = h && { tI: V(h[0]), tD: V(h[1]), cin: V(h[2]), pe: V(h[3]), cu: V(h[4]), hI: V(h[5]), hD: V(h[6]), cI: V(h[7]), cD: V(h[8]) }; };
  r.pide = (n, ahora = false) => { pedido = GESTOS[n] ? n : null; ya = ahora && !!pedido; };
  r.corta = () => { resto = [Math.atan2(Math.sin(r.gy || 0), Math.cos(r.gy || 0)), r.alto || 0]; gesto = pedido = null; ya = false; proximo = antes + 4; };
  r.dura = n => GESTOS[n][0] * 1000;
  r.poner = t => {
    const f = r.fuerza; if (!J || f <= 0) { for (const m of H) m.identity(); r.cierre = r.sonrisa = r.alto = r.gy = 0; resto = [0, 0]; pose = null; return; }
    const s = Math.sin, resp = s(t * 1.75), peso = s(t * .72) + .3 * s(t * .31 + 1), p = { pecho: 0, tw: 0, cx: 0, cy: 0, cz: 0, ai: 0, ad: 0, ri: 0, bi: [0, 0], bd: [0, 0], so: 0, dx: 0, dob: 0, ap: 0, rx: 0, gy: 0, y: 0 };
    if (ya) { gesto = { n: pedido, t0: t }; pedido = null; ya = false; }
    if (gesto) { const u = t - gesto.t0, [d, fn, orilla = .9] = GESTOS[gesto.n]; if (u > d) { gesto = null; proximo = t + 4 + Math.random() * 5; } else fn(suave(u / orilla) * suave((d - u) / orilla), u, p); }
    else if (pedido && f > .3) { gesto = { n: pedido, t0: t }; pedido = null; }
    else if (t > proximo) { const l = [...SUELTOS, ...r.gustos]; let i;   // si ya tiene tatuajes, de vez en cuando se los mira
      do i = Math.floor(Math.random() * l.length); while (i === ultimo); ultimo = i; gesto = { n: l[i], t0: t }; }
    persigue(p, t); r.sonrisa = p.so * f;
    // piernas: los pies no se mueven, la cadera se desplaza
    const dx = (peso * 1.7 + p.dx) * f; for (const [m, j] of [[H[PIERNA_I], J.tI], [H[PIERNA_D], J.tD]]) gira(m, H[FIJO].identity(), j, [Z, -Math.atan2(dx, J.cin.y - j.y)]);
    H[CADERA].makeTranslation(dx * .93, 0, 0);
    gira(H[CINTURA], H[CADERA], J.cin, [Z, peso * .028 * f], [Y, (s(t * .5) * .03 + p.tw) * f], [X, p.dob * f]);
    gira(H[PECHO], H[CINTURA], J.pe, [Z, peso * .012 * f], [Y, p.tw * f], [X, (p.pecho - resp * .012) * f]);
    gira(H[CABEZA], H[PECHO], J.cu, [Y, (s(t * .43 + 2) * .07 + p.cy) * f], [Z, (-peso * .03 + p.cz) * f], [X, (s(t * .9) * .02 + p.cx + resp * .012) * f]);
    const brazo = (m, n, h, c, sg, pose, codo) => {
      gira(H[m], H[PECHO], h, [Z, sg * (-.13 + resp * .012 + s(t * .72 + sg) * .012 + pose[1]) * f], [X, (-(s(t * .8 + sg) * .025 + pose[0])) * f]);
      const eje = V([c.x - h.x, c.y - h.y, c.z - h.z]).normalize().cross(Z).normalize();
      gira(H[n], H[m], c, [eje, (.16 + s(t * .9 + sg * 2) * .03 + codo) * f], ...(codo ? [[X, p.ri * f]] : []));
    };
    brazo(BRAZO_I, ANTE_I, J.hI, J.cI, 1, p.bi, p.ai); brazo(BRAZO_D, ANTE_D, J.hD, J.cD, -1, p.bd, p.ad);
    // el pecho se hincha: la caja torácica, no los brazos ni la cabeza
    H[PECHO].multiply(a.makeTranslation(J.pe)).multiply(b.makeScale(1 + .006 * resp * f, 1 + .004 * resp * f, 1 + .018 * resp * f)).multiply(a.makeTranslation(-J.pe.x, -J.pe.y, -J.pe.z));
    if (p.y || p.rx || p.gy || Math.abs(p.ap) > .001) {  // el cuerpo entero, alrededor de su centro
      const c = J.cin, e = p.ap * f, m = raiz.makeTranslation(0, p.y * f + c.y, c.z).multiply(b.makeRotationFromQuaternion(q.setFromAxisAngle(Y, p.gy * f))).multiply(b.makeRotationFromQuaternion(q.setFromAxisAngle(X, p.rx * f))).multiply(a.makeTranslation(0, -c.y, -c.z)).multiply(b.makeScale(1 - e * .4, 1 + e, 1 - e * .4));
      for (const h of H) h.premultiply(m);
    }
    if (t > parpadeo + .2) parpadeo = t + (Math.random() < .2 ? .25 : 2.2 + Math.random() * 3.5);
    const c = (t - parpadeo) / .2; r.cierre = c > 0 && c < 1 ? Math.sin(c * Math.PI) : 0;
  };
  return r;
}
