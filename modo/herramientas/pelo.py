"""Convierte peinados y cejas de MakeHuman a modo/pelo/.
Uso: python3 pelo.py <makehuman/data> <carpeta proxies (paquete npm makehuman-data)> <salida>
Cada vértice queda atado a tres vértices del cuerpo, así el pelo se ajusta a cualquier cabeza."""
import sys, json, os, numpy as np, importlib.util, io, contextlib
from PIL import Image
from scipy.spatial import cKDTree
D, X, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True)
aqui = os.path.dirname(os.path.abspath(__file__)); import tempfile
sp = importlib.util.spec_from_file_location('cuerpos', aqui + '/cuerpos.py'); C = importlib.util.module_from_spec(sp); sys.argv = ['', D, tempfile.mkdtemp()]
with contextlib.redirect_stdout(io.StringIO()): sp.loader.exec_module(C)
Ps = [C.cuerpo(s, .5, .5, 0, True)[0] for s in ('male', 'female')]; NV = C.NV; cab = np.unique(C.F[np.isin(C.z, [C.idx['cabeza']])])
lista = {}
for ruta, sal in [('hair/' + n, n.lower()) for n in 'short01 short02 short03 short04 afro01 bob01 bob02 long01 ponytail01 Braid01'.split()] + [('eyebrows/eyebrow001', 'cejas-f'), ('eyebrows/eyebrow009', 'cejas-m')]:
    n = ruta.split('/')[1]; d = json.load(open(f'{X}/{ruta}/{n}.json')); R = np.array(d['ref_vIdxs']); w = np.array(d['weights'], float); o = np.array(d['offsets'], float)*10
    pos = [(P[R]*w[..., None]).sum(1) + o for P in Ps]; lejos = (R >= NV).any(1) | (np.abs(w) > 3).any(1)
    if lejos.any():
        q = cab[cKDTree(Ps[0][cab]).query(pos[0][lejos])[1]]; R[lejos] = q[:, None]; w[lejos] = [1, 0, 0]; o[lejos] = sum(p[lejos] - P[q] for p, P in zip(pos, Ps))/2
    f = d['faces']; uv = np.array(d['uvs'][0]).reshape(-1, 2); i = 0; T, U = [], []
    while i < len(f):
        t = f[i]; i += 1; k = 4 if t & 1 else 3; v = f[i:i+k]; i += k; i += bool(t & 2); u = f[i:i+k]; i += k
        assert t & ~3 == 8, t
        for a in ((0, 1, 2), (0, 2, 3))[:k-2]: T.append([v[j] for j in a]); U.append([u[j] for j in a])
    par, tri = np.unique(np.stack([np.array(T).ravel(), np.array(U).ravel()], 1), axis=0, return_inverse=True); g = par[:, 0]; uu = np.clip(uv[par[:, 1]], 0, 1)
    with open(f'{O}/{sal}.bin', 'wb') as h:
        h.write(np.uint16([len(g), len(tri)]).tobytes() + R[g].astype('<u2').tobytes() + np.round(w[g]*10000).astype('<i2').tobytes() + np.round(np.clip(o[g], -60, 60)*500).astype('<i2').tobytes() + np.round(uu*65535).astype('<u2').tobytes() + tri.ravel().astype('<u2').tobytes())
    im = Image.open(f'{X}/{ruta}/' + d['materials'][0]['mapDiffuse']).convert('RGBA'); a = np.array(im).astype(float); l = a[..., :3].mean(2); m = a[..., 3] > 128
    lo, hi = np.percentile(l[m], [2, 99]); l = np.clip((l - lo)/(hi - lo + 1e-6), 0, 1); med = np.median(l[m]); l = l**(np.log(.42)/np.log(np.clip(med, .05, .9)))      # brillo parejo entre peinados: el color lo pone la página
    Image.fromarray(np.dstack([l*255]*3 + [a[..., 3]]).astype('u1')).save(f'{O}/{sal}.webp', quality=86, exact=True)
    th = [x for x in os.listdir(f'{X}/{ruta}') if 'thumb' in x]
    if ruta.startswith('hair'): Image.open(f'{X}/{ruta}/{th[0]}').convert('RGBA').resize((150, 150)).save(f'{O}/{sal}-mini.webp', quality=80)
    lista[sal] = (len(g), len(tri)//3, int(lejos.sum()), round(float(a[..., 3].mean()/255), 2))
print(lista)
