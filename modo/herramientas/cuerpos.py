"""Genera modo/cuerpos/ a partir de MakeHuman (CC0).
Uso: python3 cuerpos.py <carpeta makehuman/data> <salida>
Requiere: numpy scipy trimesh embreex
Todas las variantes comparten malla: el cuadrilátero n es el mismo punto anatómico en todas."""
import sys, json, os, itertools
import numpy as np, trimesh
from scipy import sparse
from scipy.sparse.linalg import spsolve
D, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
NV = 13380
V, F, grupo = [], [], ''
for l in open(f'{D}/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': grupo = p[1]
    elif p[0] == 'f' and grupo == 'body':
        F.append([int(x.split('/')[0]) - 1 for x in p[1:5]])
V = np.array(V); F = np.array(F)
assert F.shape[1] == 4 and F.max() < NV, F.max()

def objetivo(ruta):
    d = np.zeros_like(V)
    for l in open(f'{D}/targets/{ruta}.target'):
        if l[0] == '#' or not l.strip(): continue
        p = l.split(); d[int(p[0])] = [float(x) for x in p[1:4]]
    return d
_c = {}
def T(r):
    if r not in _c: _c[r] = objetivo(r)
    return _c[r]

def pesos(x, n):  # x en 0..1 -> min/average/max
    return {f'min{n}': max(0, 1 - 2*x), f'average{n}': 1 - abs(2*x - 1), f'max{n}': max(0, 2*x - 1)}  # x > 1 extrapola

W = json.load(open(f'{D}/rigs/default_weights.mhw'))['weights']
SK = json.load(open(f'{D}/rigs/default.mhskel'))
def peso(nombres):
    w = np.zeros(NV)
    for n in nombres:
        for i, x in W.get(n, []):
            if i < NV: w[i] += x
    return w
def articulacion(P, n): return P[SK['joints'][n]].mean(0)
def baja(raiz):
    r = [raiz]
    for b in r: r += [k for k, v in SK['bones'].items() if v['parent'] == b]
    return r
BRAZO = {s: peso(baja(f'upperarm01.{s}')) for s in 'LR'}
MEDIO = {s: peso([f'shoulder01.{s}']) for s in 'LR'}

def cuerpo(sexo, musculo, grasa, altura):
    P = V.copy()
    for e in ('african', 'asian', 'caucasian'): P += T(f'macrodetails/{e}-{sexo}-young') / 3
    for extra in (True, False):      # grasa > 1 prolonga la forma, no la estatura ni las proporciones
        for (m, a), (g, b) in itertools.product(pesos(musculo, 'muscle').items(), pesos(grasa if extra else min(grasa, 1), 'weight').items()):
            if not a*b: continue
            if extra: P += a*b*T(f'macrodetails/universal-{sexo}-young-{m}-{g}'); continue
            if altura: P += a*b*abs(altura)*T(f'macrodetails/height/{sexo}-young-{m}-{g}-{"max" if altura > 0 else "min"}height')
            P += a*b*.5*T(f'macrodetails/proportions/{sexo}-young-{m}-{g}-idealproportions')
    for s in ('left', 'right'): P += T(f'expression/units/caucasian/eye-{s}-closure')
    # Bajar un poco los brazos
    for s, sg in (('L', -1), ('R', 1)):
        c = articulacion(P, f'upperarm01.{s}____head'); an = sg*np.radians(13)*(BRAZO[s] + .35*MEDIO[s])[:, None]
        q = P[:NV] - c; co, se = np.cos(an[:, 0]), np.sin(an[:, 0])
        P[:NV] = c + np.stack([q[:, 0]*co - q[:, 1]*se, q[:, 0]*se + q[:, 1]*co, q[:, 2]], 1)
    B = P[:NV]*10                    # decímetros -> centímetros
    B[:, 1] -= B[:, 1].min()
    return B

# Vecindad y normales
E = np.vstack([F[:, [i, (i+1) % 4]] for i in range(4)])
A = sparse.coo_matrix((np.ones(2*len(E)), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), (NV, NV)).tocsr(); A.data[:] = 1
L = sparse.diags(1/np.maximum(A.sum(1).A1, 1)) @ A
def normales(B):
    n = np.cross(B[F[:, 2]] - B[F[:, 0]], B[F[:, 3]] - B[F[:, 1]]); v = np.zeros_like(B)
    for k in range(4): np.add.at(v, F[:, k], n)
    return n/np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None], v/np.maximum(np.linalg.norm(v, axis=1), 1e-9)[:, None]

# Zonas por cuadrilátero
ref = cuerpo('male', .5, .5, 0)
huesos = {}
def pon(z, ns):
    huesos[z] = peso([n for b in ns for n in W if n.split('.')[0] == b or n == b])
for s, sf in (('L', '-izq'), ('R', '-der')):
    f = lambda *b: peso([f'{x}.{s}' for x in b])
    huesos['hombro'+sf] = f('shoulder01', 'upperarm01'); huesos['brazo'+sf] = f('upperarm02')
    huesos['antebrazo'+sf] = f('lowerarm01', 'lowerarm02')
    huesos['mano'+sf] = f('wrist', *[f'metacarpal{i}' for i in range(1, 5)], *[f'finger{i}-{j}' for i in range(1, 6) for j in range(1, 4)])
    huesos['muslo'+sf] = f('upperleg01', 'upperleg02'); huesos['pierna'+sf] = f('lowerleg01', 'lowerleg02')
    huesos['pie'+sf] = f('foot', *[f'toe{i}-{j}' for i in range(1, 6) for j in range(1, 4)])
huesos['cuello'] = peso(['neck01', 'neck02', 'neck03'])
torso = ['root', 'spine01', 'spine02', 'spine03', 'spine04', 'spine05', 'breast.L', 'breast.R', 'clavicle.L', 'clavicle.R', 'pelvis.L', 'pelvis.R']
huesos['torso'] = peso(torso)
huesos['cabeza'] = peso([n for n in W if n not in torso and n.split('.')[0].rstrip('0123456789') in ('head', 'jaw', 'eye', 'levator', 'oculi', 'orbicularis', 'oris', 'risorius', 'special', 'tongue') or n == 'head'])
nom = list(huesos); M = np.stack([huesos[k] for k in nom], 1)
dom = np.argmax(M[F].sum(1), 1)
cf = ref[F].mean(1); nf, nv = normales(ref)
alto = ref[:, 1].max()
j = lambda n: articulacion  # noqa
Z = []
yp = cf[:, 1]/alto
for i, d in enumerate(dom):
    z = nom[d]
    if z == 'torso':
        lado = '-izq' if cf[i, 0] > 0 else '-der'
        if abs(nf[i, 0]) > .8 and .60 < yp[i] < .755: z = 'costado'+lado
        elif nf[i, 2] > 0: z = 'pecho' if yp[i] > .695 else 'abdomen'
        else: z = 'espalda' if yp[i] > .665 else 'espalda-baja'
    elif z.startswith('pierna'):
        z = ('espinilla' if nf[i, 2] > -.05 else 'pantorrilla') + z[6:]
    Z.append(z)
# suavizar fronteras por voto de vecinos
nombres = sorted(set(Z)); idx = {z: i for i, z in enumerate(nombres)}
z = np.array([idx[k] for k in Z])
VF = sparse.coo_matrix((np.ones(F.size), (F.ravel(), np.repeat(np.arange(len(F)), 4))), (NV, len(F))).tocsr()
FF = VF.T @ VF
for _ in range(12): z = np.argmax(FF @ np.eye(len(nombres))[z], 1)

# Ropa: máscara 0..1 por vértice (corte en .5), definida en el cuerpo de referencia de cada sexo
def ropa(sexo):
    R = cuerpo(sexo, .5, .5, 0); h = R[:, 1].max(); y = R[:, 1]/h; x = np.abs(R[:, 0])/h
    libre = 1 - np.clip(sum(huesos[k] for k in huesos if k.startswith(('mano', 'antebrazo', 'brazo'))), 0, 1)
    paso = lambda v, a: np.clip(.5 + (v - a)/.03, 0, 1)
    if sexo == 'male': corto = np.minimum(paso(y, .415), 1 - paso(y, .565))
    else: corto = np.minimum(paso(y, .455 + x*.33), 1 - paso(y, .552))
    m = corto*(libre > .5)
    if sexo == 'female':
        t = np.clip(huesos['torso'], 0, 1)
        z_ = R[:, 2]
        atras = np.clip((2 - z_)/5, 0, 1)   # por detrás, solo una tira
        busto = np.minimum(paso(y, .690 + atras*.022), 1 - paso(y, .757 - atras*.017))
        brazo = np.clip(sum(huesos[k] for k in huesos if k.startswith(('hombro', 'brazo'))), 0, 1)
        m = np.maximum(m, busto*np.clip((.75 - brazo)*4, 0, 1)*(libre > .5))
    return m
ROPA = {s: ropa(s) for s in ('male', 'female')}

def tensar(B):   # la tela pasa recta sobre la punta del busto: relleno biarmónico con pesos cotangentes
    B = B.copy()
    for punta in (SK['joints']['breast.L____tail'], SK['joints']['breast.R____tail']):
        p = B[punta].mean(0); d = np.linalg.norm(B - p, axis=1); libre = np.where(d < 4.2)[0]
        t3 = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); t3 = t3[(d[t3] < 12).all(1)]; I_, J_, W_ = [], [], []; ar = np.zeros(NV)
        for a, b, c in ((0, 1, 2), (1, 2, 0), (2, 0, 1)):
            u, v = B[t3[:, a]] - B[t3[:, c]], B[t3[:, b]] - B[t3[:, c]]; cr = np.linalg.norm(np.cross(u, v), axis=1) + 1e-9
            w = np.clip((u*v).sum(1)/cr, .02, 20)/2; I_ += [t3[:, a], t3[:, b]]; J_ += [t3[:, b], t3[:, a]]; W_ += [w, w]; np.add.at(ar, t3[:, a], cr/6)
        K = sparse.coo_matrix((np.concatenate(W_), (np.concatenate(I_), np.concatenate(J_))), (NV, NV)).tocsr(); K = sparse.diags(K.sum(1).A1) - K
        Q_ = (K @ sparse.diags(1/np.maximum(ar, 1e-6)) @ K).tocsr(); fijo = np.setdiff1d(np.where(d < 12)[0], libre)
        B[libre] = spsolve(Q_[libre][:, libre].tocsc(), -(Q_[libre][:, fijo] @ B[fijo]))
    return B

COMPLEXION = {'delgada': (.42, .12), 'media': (.5, .5), 'atletica': (.92, .46), 'robusta': (.5, 1.0), 'grande': (.42, 1.45)}
ESTATURA = {'baja': -.35, 'media': 0, 'alta': .17}
tri = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
rng = np.random.default_rng(1); rayos = rng.normal(size=(160, 3)); rayos /= np.linalg.norm(rayos, axis=1)[:, None]
alturas = {}; AO = {}
for sexo, corto in (('male', 'm'), ('female', 'f')):
    m = ROPA[sexo]
    for c, (mu, gr) in COMPLEXION.items():
        for e, al in ESTATURA.items():
            B = cuerpo(sexo, mu, gr, al)
            k = np.clip(m*2 - .6, 0, 1)[:, None]   # la tela alisa lo que cubre
            for _ in range(24): B = B*(1 - k) + (L @ B)*k
            if sexo == 'female': B = tensar(B)
            if (sexo, c) not in AO:
                _, n = normales(B); me = trimesh.Trimesh(B, tri, process=False); oc = np.zeros(NV); to = np.zeros(NV)
                for r in rayos:
                    cs = n @ r; ok = cs > .02
                    hit = me.ray.intersects_first(B[ok] + n[ok]*.25, np.tile(r, (ok.sum(), 1))) >= 0
                    to[ok] += cs[ok]; oc[ok] += cs[ok]*~hit
                a = oc/np.maximum(to, 1e-6)
                AO[sexo, c] = np.clip((L @ a)*.5 + a*.5, 0, 1)
            alturas[f'{corto}-{c}-{e}'] = round(float(B[:, 1].max()), 1)
            q = np.round(B*100).astype('<i2')      # décimas de milímetro
            open(f'{OUT}/{corto}-{c}-{e}.bin', 'wb').write(q.tobytes() + np.round(AO[sexo, c]*255).astype('u1').tobytes())

# Punto inicial, cámara y eje "arriba" de cada zona
S2 = .7071
vista = {'pecho': (0, 0, 1), 'abdomen': (0, 0, 1), 'espalda': (0, 0, -1), 'espalda-baja': (0, 0, -1), 'cabeza': (1, .1, -.1), 'cuello': (.8, 0, .6)}
def camara(zn):
    b, _, l = zn.rpartition('-'); s = 1 if l == 'izq' else -1
    return vista.get(zn) or {'costado': (s, 0, .25), 'hombro': (s*.8, .1, .6), 'brazo': (s*.75, 0, .66), 'antebrazo': (s*.35, 0, .94), 'mano': (s*.8, .3, .5), 'muslo': (s*.35, 0, .94), 'espinilla': (s*.3, 0, .95), 'pantorrilla': (s*.25, 0, -.97), 'pie': (s*.3, .75, .6)}[b]
def arr(zn):
    b, _, l = zn.rpartition('-'); s = {'izq': 'L', 'der': 'R'}.get(l)
    P = ref
    pares = {'hombro': None, 'brazo': ('brazo', 'hombro'), 'antebrazo': ('antebrazo', 'brazo'), 'mano': ('mano', 'antebrazo')}
    if b in pares and pares[b]:
        a0, a1 = [cf[z == idx[f'{q}-{l}']].mean(0) for q in pares[b]]; d = a1 - a0
    elif b == 'pie': d = np.array([0, .3, -1.])
    else: d = np.array([0, 1., 0])
    return (d/np.linalg.norm(d))
zonas = {}
for zn in nombres:
    q = np.where(z == idx[zn])[0]; v = np.array(camara(zn), float); v /= np.linalg.norm(v); c = cf[q].mean(0)
    r = cf[q] - c; r -= np.outer(r @ v, v)
    coste = np.linalg.norm(r, axis=1)/np.linalg.norm(r, axis=1).max() - 1.2*(nf[q] @ v)
    if zn == 'pecho': coste = np.linalg.norm(cf[q][:, :2] - [0, alto*.785], axis=1)   # sobre el escote
    if zn == 'espalda': coste = np.linalg.norm(cf[q][:, :2] - [0, alto*.798], axis=1)
    zonas[zn] = dict(i=idx[zn], cara=int(q[np.argmin(coste)]), vista=[round(float(t), 3) for t in v], arriba=[round(float(t), 3) for t in arr(zn)])
json.dump(dict(vertices=NV, caras=len(F), zonas=zonas, alturas=alturas), open(f'{OUT}/cuerpos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
# malla.bin: caras u16x4, zona u8 por cara, ropa m u8 y ropa f u8 por vértice
open(f'{OUT}/malla.bin', 'wb').write(F.astype('<u2').tobytes() + z.astype('u1').tobytes() + b''.join(np.round(ROPA[s]*255).astype('u1').tobytes() for s in ('male', 'female')))
print(len(F), nombres, alturas, [(n, int((z == i).sum())) for n, i in idx.items()])
