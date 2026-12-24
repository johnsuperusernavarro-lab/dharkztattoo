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
V, F, FT, grupo = [], [], [], ''
for l in open(f'{D}/3dobjs/base.obj'):
    p = l.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': grupo = p[1]
    elif p[0] == 'f' and grupo == 'body':
        F.append([int(x.split('/')[0]) - 1 for x in p[1:5]])
    elif p[0] == 'f' and grupo == 'helper-tights':
        FT.append([int(x.split('/')[0]) - 1 for x in p[1:5]])
V = np.array(V); F = np.array(F); FT = np.array(FT); NT = len(V)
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
def peso_(nombres):
    w = np.zeros(NT)
    for n in nombres:
        for i, x in W.get(n, []): w[i] += x
    return w
peso = lambda nombres: peso_(nombres)[:NV]
def articulacion(P, n): return P[SK['joints'][n]].mean(0)
def baja(raiz):
    r = [raiz]
    for b in r: r += [k for k, v in SK['bones'].items() if v['parent'] == b]
    return r
BRAZO = {s: peso_(baja(f'upperarm01.{s}')) for s in 'LR'}
MEDIO = {s: peso_([f'shoulder01.{s}']) for s in 'LR'}

OJO = np.arange(14598, 14670)
def cuerpo(sexo, musculo, grasa, altura, todo=False):
    P = V.copy()
    for e in ('african', 'asian', 'caucasian'): P += T(f'macrodetails/{e}-{sexo}-young') / 3
    for extra in (True, False):      # grasa > 1 prolonga la forma, no la estatura ni las proporciones
        for (m, a), (g, b) in itertools.product(pesos(musculo, 'muscle').items(), pesos(grasa if extra else min(grasa, 1), 'weight').items()):
            if not a*b: continue
            if extra: P += a*b*T(f'macrodetails/universal-{sexo}-young-{m}-{g}'); continue
            if altura: P += a*b*abs(altura)*T(f'macrodetails/height/{sexo}-young-{m}-{g}-{"max" if altura > 0 else "min"}height')
            P += a*b*.5*T(f'macrodetails/proportions/{sexo}-young-{m}-{g}-idealproportions')
    # Articulaciones, antes de bajar los brazos
    Jt = {n: articulacion(P, n) for n in SK['joints']}
    for s, sg in (('L', -1), ('R', 1)):
        c = Jt[f'upperarm01.{s}____head']; an = sg*np.radians(13)*(BRAZO[s] + .35*MEDIO[s])[:, None]
        q = P - c; co, se = np.cos(an[:, 0]), np.sin(an[:, 0])
        P = c + np.stack([q[:, 0]*co - q[:, 1]*se, q[:, 0]*se + q[:, 1]*co, q[:, 2]], 1)
        k = Jt[f'lowerarm01.{s}____head'] - c; co, se = np.cos(sg*np.radians(13)), np.sin(sg*np.radians(13))
        Jt[f'lowerarm01.{s}____head'] = c + [k[0]*co - k[1]*se, k[0]*se + k[1]*co, k[2]]
    suelo = P[:NV, 1].min(); P[:, 1] -= suelo
    ojo = P[OJO]; Jt['radio'] = (np.ptp(ojo, axis=0).max()/2)
    for n in SK['joints']: Jt[n] = (Jt[n] - [0, suelo, 0])*10
    Jt['radio'] *= 10
    return (P*10, Jt) if todo else P[:NV]*10      # decímetros -> centímetros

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

# ---------- Prendas: se cortan de la capa auxiliar "tights" y tienen malla, dobladillo y caída propias ----------
def catmull(Q, n):
    """matriz (vértices nuevos x n) y cuadriláteros de una subdivisión de Catmull-Clark; los bordes abiertos quedan lineales"""
    e = np.sort(np.stack([Q, np.roll(Q, -1, 1)], -1).reshape(-1, 2), 1); u, inv, cu = np.unique(e, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(-1, 4)
    nq, ne = len(Q), len(u); f = np.repeat(np.arange(nq), 4)
    Fp = sparse.csr_matrix((np.full(nq*4, .25), (f, Q.ravel())), (nq, n)); Em = sparse.csr_matrix((np.full(ne*2, .5), (np.repeat(np.arange(ne), 2), u.ravel())), (ne, n))
    EF = sparse.csr_matrix((np.ones(nq*4), (inv.ravel(), f)), (ne, nq)); dentro = (cu == 2).astype(float)
    Ep = sparse.diags(1 - dentro) @ Em + sparse.diags(dentro) @ (Em*.5 + EF @ Fp*.25)
    VE = sparse.csr_matrix((np.ones(ne*2), (u.ravel(), np.repeat(np.arange(ne), 2))), (n, ne)); VF_ = sparse.csr_matrix((np.ones(nq*4), (Q.ravel(), f)), (n, nq))
    val = np.maximum(VE.sum(1).A1, 1); nf_ = np.maximum(VF_.sum(1).A1, 1); borde = (VE @ (1 - dentro)) > 0; libre = (~borde) & (VF_.sum(1).A1 > 0); d = libre.astype(float)
    Vp = sparse.diags(1 - d) + sparse.diags(d/val/nf_) @ VF_ @ Fp + sparse.diags(2*d/val/val) @ VE @ Em + sparse.diags(d*(val - 3)/val)
    q = np.stack([Q, n + inv, np.repeat(n + ne + np.arange(nq), 4).reshape(-1, 4), n + np.roll(inv, 1, 1)], -1).reshape(-1, 4)
    return sparse.vstack([Vp, Ep, Fp]).tocsr(), q
S1, Q1 = catmull(FT, NT); S2, Q2 = catmull(Q1, S1.shape[0]); ST = (S2 @ S1).tocsr()
SB, QB = catmull(F, NV)                                  # cuerpo subdividido, igual que en el navegador
TB = np.vstack([QB[:, [0, 1, 2]], QB[:, [0, 2, 3]]])
brazos = peso_([n for n in W if n.split('.')[0].rstrip('0123456789-') in ('upperarm', 'lowerarm', 'wrist', 'metacarpal', 'finger')])
hombros = peso_(['shoulder01.L', 'shoulder01.R'])

def corte(sexo, X, br, h):
    """campos en cm: positivo dentro de cada prenda"""
    x, y, z = np.abs(X[:, 0]), X[:, 1], X[:, 2]; sin = (.5 - br)*24
    if sexo == 'male':
        return [np.minimum.reduce([h*.572 - y - .012*x*x*(z > 0)*0, y - h*.424 - .10*np.clip(x - 8, 0, 9), sin])]
    baja = np.minimum.reduce([h*.562 - y, y - (h*.452 + x*.36), sin, 24 - x])
    t = np.clip((z - 1)/6, 0, 1)                           # 0 espalda, 1 frente
    borde = (h*.716 + 0*x)*(1 - t) + (h*.738 + .045*x*x*(x < 9) + (x >= 9)*(3.6 - .75*(x - 9)))*t
    tira = np.minimum(1.35 - np.abs(x - 8.2 - .10*np.clip(y - h*.75, 0, 9)), y - h*.70)
    arriba = np.minimum.reduce([y - h*.686, np.maximum(borde - y, tira), sin, 17.5 - x])
    return [baja, arriba]

def recorta(Q, phi, n):
    T_ = np.vstack([Q[:, [0, 1, 2]], Q[:, [0, 2, 3]]]); T_ = T_[(phi[T_] > 0).any(1)]; mapa, filas, tri_ = {}, [], []
    def vert(i, j=None):
        k = (i, i) if j is None else (min(i, j), max(i, j))
        if k not in mapa:
            a, b = k; t = 0 if j is None else phi[a]/(phi[a] - phi[b]); mapa[k] = len(filas); filas.append((a, b, min(max(t, 0), 1)))
        return mapa[k]
    for t in T_:
        s_ = phi[t] > 0; k = s_.sum()
        if k == 3: tri_.append([vert(i) for i in t]); continue
        r = int(np.argmax(s_)) if k == 1 else (int(np.argmin(s_)) + 1) % 3; a, b, c = t[r], t[(r+1) % 3], t[(r+2) % 3]
        if k == 1: tri_.append([vert(a), vert(a, b), vert(a, c)])
        else: p, q = vert(b, c), vert(a, c); tri_ += [[vert(a), vert(b), p], [vert(a), p, q]]
    a = np.array(filas); m = len(a); i = np.arange(m)
    C = sparse.csr_matrix((np.r_[1 - a[:, 2], a[:, 2]], (np.r_[i, i], np.r_[a[:, 0], a[:, 1]].astype(int))), (m, n)); return C, np.array(tri_)

from scipy.spatial import cKDTree
def nor(X, T_):
    n = np.cross(X[T_[:, 1]] - X[T_[:, 0]], X[T_[:, 2]] - X[T_[:, 0]]); v = np.zeros_like(X)
    for k in range(3): np.add.at(v, T_[:, k], n)
    return v/np.maximum(np.linalg.norm(v, axis=1), 1e-9)[:, None]
def difuso(X, T_, s):
    """promedio gaussiano por distancia y área: alisa igual donde la malla es densa y donde no"""
    a = np.zeros(len(X)); ar = np.linalg.norm(np.cross(X[T_[:, 1]] - X[T_[:, 0]], X[T_[:, 2]] - X[T_[:, 0]]), axis=1)
    for k in range(3): np.add.at(a, T_[:, k], ar)
    t = cKDTree(X); D = t.sparse_distance_matrix(t, s*2.3, output_type='coo_matrix').tocsr(); D.data = np.exp(-(D.data/s)**2/2); D = D + sparse.identity(len(X)) - sparse.diags(D.diagonal()); D = D @ sparse.diags(a)
    return sparse.diags(1/np.maximum(D.sum(1).A1, 1e-9)) @ D
ROPA = {}
for sexo in ('male', 'female'):
    P, Jt = cuerpo(sexo, .5, .5, 0, True); h = P[:NV, 1].max(); X = ST @ P; piezas = []
    for phi in corte(sexo, X, ST @ brazos, h): piezas.append(recorta(Q2, phi, ST.shape[0]))
    M = sparse.vstack([c @ ST for c, _ in piezas]).tocsr(); off = np.cumsum([0] + [c.shape[0] for c, _ in piezas]); T_ = np.vstack([t + o for (_, t), o in zip(piezas, off)])
    T_ = T_[(T_[:, 0] != T_[:, 1]) & (T_[:, 1] != T_[:, 2]) & (T_[:, 0] != T_[:, 2])]
    e = np.vstack([T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]]); clave = {(a, b) for a, b in e}; bo = np.array([(a, b) for a, b in e if (b, a) not in clave])
    bv = np.unique(bo); n0 = M.shape[0]; rv = {v: n0 + i for i, v in enumerate(bv)}
    borde = np.array([[b, a, rv[a]] for a, b in bo] + [[b, rv[a], rv[b]] for a, b in bo])
    m = n0; ad = sparse.coo_matrix((np.ones(len(e)*2), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (m, m)).tocsr(); ad.data[:] = 1
    fila = {v: i for i, v in enumerate(bv)}; LB = sparse.coo_matrix((np.ones(len(bo)*2), ([fila[a] for a, b in bo] + [fila[b] for a, b in bo], [b for a, b in bo] + [a for a, b in bo])), (len(bv), m)).tocsr(); LB = sparse.diags(1/LB.sum(1).A1) @ LB
    Xr = M @ P; db = cKDTree(np.vstack([Xr[bo[:, 0]]*(1 - t) + Xr[bo[:, 1]]*t for t in np.arange(0, 1, .1)])).query(Xr)[0]
    fb = np.max(corte(sexo, P[:NV], brazos[:NV], h), axis=0)
    if sexo == 'male': fb = np.minimum(fb, P[:NV, 1] - h*.5)
    XB = SB @ P[:NV]; horma = np.clip((np.max(corte(sexo, XB, SB @ brazos[:NV], h), axis=0) - 1.3)/2.5, 0, 1)[:, None]*.9
    oculto = np.where(horma[:, 0] > 0)[0]; KB = difuso(XB, TB, 3.0 if sexo == 'female' else 2.)
    ROPA[sexo] = dict(horma=horma, KB=KB, KX=difuso(Xr, T_, 2.2 if sexo == 'female' else .9), M=M, T=T_, borde=borde, bv=bv, LB=LB, L=sparse.diags(1/np.maximum(ad.sum(1).A1, 1)) @ ad, db=db, h=h, arriba=(h*.572 - Xr[:, 1])/h, cubre=np.clip(.5 + (fb - .8)/6, 0, 1))
    print(sexo, 'prenda', n0 + len(bv), 'vértices', len(T_) + len(borde), 'triángulos')

def viste(sexo, P, Jt):
    R = ROPA[sexo]; X = R['M'] @ P; h = P[:NV, 1].max(); B = SB @ P[:NV]; nb = nor(B, TB)
    # horma: bajo la prenda (donde la piel no se dibuja) el cuerpo se alisa, y la tela se apoya en eso, tersa
    B = B*(1 - R['horma']) + (R['KB'] @ B)*R['horma']
    nb = nor(B, TB)
    arbol = cKDTree(B)
    libre = np.ones(len(X))
    if sexo == 'male':                                    # pantaloneta: la tela se separa de la pierna y hace pliegues
        cad = (Jt['upperleg01.L____head'][1]); hem = X[:, 1].min(); k = np.clip((cad + 3 - X[:, 1])/(cad + 3 - hem), 0, 1)
        for s_, sg in (('L', 1), ('R', -1)):
            a, b = Jt[f'upperleg01.{s_}____head'], Jt[f'lowerleg01.{s_}____head']; m = X[:, 0]*sg > 0; t = (X[:, 1] - a[1])/(b[1] - a[1]); eje = a + np.outer(t, b - a)
            r = X - eje; r[:, 1] = 0; l = np.maximum(np.linalg.norm(r, axis=1), 1e-6); an = np.arctan2(r[:, 2], r[:, 0]*sg); fuera = np.clip(.5 + .5*r[:, 0]*sg/l + .35, 0, 1)
            pl = .55*np.sin(an*5 + .7*sg + X[:, 1]*.05) + .35*np.sin(an*9 + 1.3 + X[:, 1]*.13)
            q = k**1.15*(2.5*fuera + .25 + pl*k*fuera); q += .35*np.exp(-((X[:, 1] - cad - 1)/3.5)**2)*np.sin(X[:, 1]*1.5 + an*2)*fuera
            X[m] += (r/l[:, None]*q[:, None])[m]
    for v in range(6):
        d, i = arbol.query(X); s_ = ((X - B[i])*nb[i]).sum(1); falta = np.clip((.45 if sexo == 'male' else .38) - s_, 0, None)
        for _ in range(3 if v < 4 else (0 if sexo == 'male' else 6)): falta = np.maximum(falta, R['L'] @ falta)
        X = X + nb[i]*falta[:, None]
        if v < 4:                                         # tela tersa por dentro; el borde no se mueve
            w = np.clip(R['db']/2.5, 0, 1)[:, None]
            X = X*(1 - w) + (R['KX'] @ X)*w
    for _ in range(14):                                   # borde limpio: se alisa a lo largo del corte
        X[R['bv']] = X[R['bv']]*.5 + (R['LB'] @ X)*.5
    n = nor(X, R['T']); rim = X[R['bv']] - n[R['bv']]*(.55 if sexo == 'male' else .33)
    return np.vstack([X, rim])

COMPLEXION = {'delgada': (.42, .12), 'media': (.5, .5), 'atletica': (.92, .46), 'robusta': (.5, 1.0), 'grande': (.42, 1.45)}
ESTATURA = {'baja': -.35, 'media': 0, 'alta': .17}
tri = np.vstack([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
rng = np.random.default_rng(1); rayos = rng.normal(size=(160, 3)); rayos /= np.linalg.norm(rayos, axis=1)[:, None]
def oclusion(X, n, me):
    oc = np.zeros(len(X)); to = np.zeros(len(X))
    for r in rayos:
        cs = n @ r; ok = cs > .02; hit = me.ray.intersects_first(X[ok] + n[ok]*.25, np.tile(r, (ok.sum(), 1))) >= 0; to[ok] += cs[ok]; oc[ok] += cs[ok]*~hit
    return oc/np.maximum(to, 1e-6)
alturas, huesos_ = {}, {}
JN = ['foot.L', 'foot.R', 'spine05', 'spine03', 'neck02', 'upperarm01.L', 'upperarm01.R', 'lowerarm01.L', 'lowerarm01.R', 'eye.L', 'eye.R']
for sexo, corto in (('male', 'm'), ('female', 'f')):
    R = ROPA[sexo]; TT = np.vstack([R['T'], R['borde']])
    for c, (mu, gr) in COMPLEXION.items():
        ao = None
        for e, al in ESTATURA.items():
            P, Jt = cuerpo(sexo, mu, gr, al, True); B = P[:NV]; X = viste(sexo, P, Jt)
            if ao is None:
                me = trimesh.Trimesh(np.vstack([B, X]), np.vstack([tri[~(R['cubre'][tri] > .5).any(1)], TT + NV]), process=False); a = oclusion(B, normales(B)[1], me); a = (L @ a)*.5 + a*.5
                g = oclusion(X, nor(X, TT), me); g[:len(R['T']) and R['M'].shape[0]] = (R['L'] @ g[:R['M'].shape[0]])*.6 + g[:R['M'].shape[0]]*.4
                ao = [np.round(np.clip(q, 0, 1)*255).astype('u1').tobytes() for q in (a, g)]
            idc = f'{corto}-{c}-{e}'; alturas[idc] = round(float(B[:, 1].max()), 1); huesos_[idc] = [[round(float(t), 2) for t in Jt[n + '____head']] for n in JN] + [round(float(Jt['radio']), 3)]
            q = lambda a: np.round(a*100).astype('<i2').tobytes()
            open(f'{OUT}/{idc}.bin', 'wb').write(q(B) + q(X) + ao[0] + ao[1])   # centésimas de cm
    P, Jt = cuerpo(sexo, .5, .5, 0, True); X = viste(sexo, P, Jt); cerca = cKDTree(P[:NV]).query(X)[1]; n0 = R['M'].shape[0]
    d1 = np.r_[R['db'], np.zeros(len(R['bv']))]; ar = np.r_[R['arriba'], R['arriba'][R['bv']]]*R['h']; z0 = (Jt['upperleg01.L____head'][2])
    lado = np.where(np.abs(X[:, 0]) > np.abs(Jt['upperleg01.L____head'][0]), np.abs(X[:, 2] - z0 + .5), 9)
    R['n'] = len(X); u = lambda a: np.round(np.clip(a*25, 0, 255)).astype('u1').tobytes()
    open(f'{OUT}/ropa-{corto}.bin', 'wb').write(TT.astype('<u2').tobytes() + cerca.astype('<u2').tobytes() + u(d1) + u(ar) + u(lado))
    R['nt'] = len(TT)
# Huesos simplificados para la animación de reposo, y párpados
GR = [['foot', 'toe'], ['upperleg.L', 'lowerleg.L'], ['upperleg.R', 'lowerleg.R'], ['root', 'pelvis'], ['spine04', 'spine05'], ['spine01', 'spine02', 'spine03', 'clavicle', 'breast', 'shoulder'], None, ['upperarm.L'], ['upperarm.R'], ['lowerarm.L', 'wrist.L', 'metacarpal.L', 'finger.L'], ['lowerarm.R', 'wrist.R', 'metacarpal.R', 'finger.R']]
import re
HU = np.zeros((NV, len(GR)))
for n in W:
    b, _, l = n.partition('.'); r = re.sub(r'[\d-]+$', '', b); g = next((i for i, q in enumerate(GR) if q and (b in q or r in q or f'{r}.{l}' in q)), 6)
    if r == 'neck': k = {'neck01': .25, 'neck02': .55, 'neck03': .85}[b]; w = peso([n]); HU[:, 6] += w*k; HU[:, 5] += w*(1 - k)
    else: HU[:, g] += peso([n])
HU /= np.maximum(HU.sum(1), 1e-9)[:, None]
par = sum(T(f'expression/units/caucasian/eye-{s}-closure') for s in ('left', 'right'))[:NV]*10; pi = np.where(np.abs(par).max(1) > 1e-3)[0]
open(f'{OUT}/huesos.bin', 'wb').write(np.round(HU*255).astype('u1').T.tobytes() + pi.astype('<u2').tobytes() + np.round(par[pi]*1000).astype('<i2').tobytes())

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
    if zn.startswith('muslo'): c[1] = alto*.352                                        # por debajo de la pantaloneta
    r = cf[q] - c; r -= np.outer(r @ v, v)
    coste = np.linalg.norm(r, axis=1)/np.linalg.norm(r, axis=1).max() - 1.2*(nf[q] @ v)
    if zn == 'pecho': coste = np.linalg.norm(cf[q][:, :2] - [0, alto*.785], axis=1)   # sobre el escote
    if zn == 'espalda': coste = np.linalg.norm(cf[q][:, :2] - [0, alto*.798], axis=1)
    zonas[zn] = dict(i=idx[zn], cara=int(q[np.argmin(coste)]), vista=[round(float(t), 3) for t in v], arriba=[round(float(t), 3) for t in arr(zn)])
json.dump(dict(vertices=NV, caras=len(F), zonas=zonas, alturas=alturas, huesos=huesos_, nHuesos=len(GR), parpado=len(pi), ropa={k: [ROPA[s]['n'], ROPA[s]['nt']] for k, s in (('m', 'male'), ('f', 'female'))}), open(f'{OUT}/cuerpos.json', 'w'), ensure_ascii=False, separators=(',', ':'))
# malla.bin: caras u16x4, zona u8 por cara, piel cubierta (m y f) u8 por vértice
open(f'{OUT}/malla.bin', 'wb').write(F.astype('<u2').tobytes() + z.astype('u1').tobytes() + b''.join(np.round(ROPA[s]['cubre']*255).astype('u1').tobytes() for s in ('male', 'female')))
print(alturas['m-media-media'], len(pi))
