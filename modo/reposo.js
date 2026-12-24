/* Animación de reposo: respira, cambia el peso, parpadea y de vez en cuando hace un gesto.
   Once huesos sencillos. `fuerza` va de 0 (quieto, para tatuar) a 1. */
import { Matrix4, Vector3, Quaternion } from './lib/three.min.js';
export const NH = 11;
const [FIJO, PIERNA_I, PIERNA_D, CADERA, CINTURA, PECHO, CABEZA, BRAZO_I, BRAZO_D, ANTE_I, ANTE_D] = Array(NH).keys();
const V = a => new Vector3(...a), X = V([1, 0, 0]), Y = V([0, 1, 0]), Z = V([0, 0, 1]), suave = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
export function crearReposo() {
  const H = Array.from({ length: NH }, () => new Matrix4()), q = new Quaternion(), a = new Matrix4(), b = new Matrix4();
  let J = null, gesto = null, proximo = 5, parpadeo = 2, ultimo = -1, pedido = null; const r = { H, fuerza: 0, cierre: 0 };
  /* m = padre · giro alrededor de p */
  const gira = (m, padre, p, ...giros) => { m.copy(padre).multiply(a.makeTranslation(p)); for (const [e, g] of giros) m.multiply(b.makeRotationFromQuaternion(q.setFromAxisAngle(e, g))); return m.multiply(a.makeTranslation(-p.x, -p.y, -p.z)); };
  const GESTOS = {                                     // k: 0..1..0, t: segundos dentro del gesto
    miraIzq: [4.6, (k, t, p) => { p.bi[0] += .28 * k; p.ai += 1.0 * k; p.cy += .42 * k; p.cx += .34 * k; p.tw += .08 * k; p.ri = Math.sin(t * 2.2) * .1 * k; }],
    miraDer: [4.6, (k, t, p) => { p.bd[0] += .28 * k; p.ad += 1.0 * k; p.cy -= .42 * k; p.cx += .34 * k; p.tw -= .08 * k; p.ri = Math.sin(t * 2.2) * .1 * k; }],
    alrededor: [4.4, (k, t, p) => { p.cy += Math.sin(t / 4.4 * Math.PI * 2) * .55 * k; p.tw += Math.sin(t / 4.4 * Math.PI * 2) * .1 * k; }],
    hombros: [3.4, (k, t, p) => { p.pecho -= .09 * k; p.cx -= .12 * k; p.bi[1] += .16 * k; p.bd[1] += .16 * k; p.bi[0] -= .22 * k; p.bd[0] -= .22 * k; p.tw += Math.sin(t * 3.7) * .07 * k; }],
    abajo: [3.8, (k, t, p) => { p.cx += .5 * k; p.pecho += .05 * k; p.cz += Math.sin(t * 1.7) * .06 * k; }],
    cuello: [3.2, (k, t, p) => { p.cz += Math.sin(t / 3.2 * Math.PI * 2) * .24 * k; }]
  };
  r.articulaciones = h => { J = h && { tI: V(h[0]), tD: V(h[1]), cin: V(h[2]), pe: V(h[3]), cu: V(h[4]), hI: V(h[5]), hD: V(h[6]), cI: V(h[7]), cD: V(h[8]) }; };
  r.pide = n => { pedido = GESTOS[n] ? n : null; };
  r.poner = t => {
    const f = r.fuerza; if (!J || f <= 0) { for (const m of H) m.identity(); r.cierre = 0; return; }
    const s = Math.sin, resp = s(t * 1.75), peso = s(t * .72) + .3 * s(t * .31 + 1), p = { pecho: 0, tw: 0, cx: 0, cy: 0, cz: 0, ai: 0, ad: 0, ri: 0, bi: [0, 0], bd: [0, 0] };
    if (gesto) { const u = t - gesto.t0, [d, fn] = GESTOS[gesto.n]; if (u > d) { gesto = null; proximo = t + 4 + Math.random() * 5; } else fn(suave(u / .9) * suave((d - u) / .9), u, p); }
    else if (pedido && f > .3) { gesto = { n: pedido, t0: t }; pedido = null; }
    else if (t > proximo) { const l = Object.keys(GESTOS); let i; do i = Math.floor(Math.random() * l.length); while (i === ultimo); ultimo = i; gesto = { n: l[i], t0: t }; }
    // piernas: los pies no se mueven, la cadera se desplaza
    const dx = peso * 1.7 * f; for (const [m, j] of [[H[PIERNA_I], J.tI], [H[PIERNA_D], J.tD]]) gira(m, H[FIJO].identity(), j, [Z, -Math.atan2(dx, J.cin.y - j.y)]);
    H[CADERA].makeTranslation(dx * .93, 0, 0);
    gira(H[CINTURA], H[CADERA], J.cin, [Z, peso * .028 * f], [Y, (s(t * .5) * .03 + p.tw) * f]);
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
    if (t > parpadeo + .2) parpadeo = t + (Math.random() < .2 ? .25 : 2.2 + Math.random() * 3.5);
    const c = (t - parpadeo) / .2; r.cierre = c > 0 && c < 1 ? Math.sin(c * Math.PI) : 0;
  };
  return r;
}
