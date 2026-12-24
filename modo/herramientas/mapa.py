"""Dibuja modo/cuerpos/mapa.json: silueta 2D de cada zona, de frente y de espaldas.
Uso: python3 mapa.py <modo/cuerpos>"""
import sys, json, numpy as np
from shapely.geometry import Polygon
from shapely.ops import unary_union
C = sys.argv[1]; info = json.load(open(f'{C}/cuerpos.json')); nv, nf = info['vertices'], info['caras']
b = open(f'{C}/malla.bin', 'rb').read(); F = np.frombuffer(b, '<u2', nf*4).reshape(-1, 4).astype(int); Z = np.frombuffer(b, 'u1', nf, nf*8)
P = np.frombuffer(open(f'{C}/m-media-media.bin', 'rb').read(), '<i2', nv*3).reshape(-1, 3)/100
n = np.cross(P[F[:, 2]]-P[F[:, 0]], P[F[:, 3]]-P[F[:, 1]])[:, 2]
def trazo(g, area):
    s = ''
    for p in getattr(g, 'geoms', [g]):
        if p.area < area: continue
        q = list(p.exterior.coords)[:-1]; s += 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in q) + 'Z'
    return s
sal = dict(alto=round(float(P[:, 1].max()), 1))
for vista, sg in (('frente', 1), ('espalda', -1)):
    sal[vista] = {}
    for zn, z in info['zonas'].items():
        q = np.where((Z == z['i']) & (n*sg > 0))[0]
        if not len(q): continue
        g = unary_union([Polygon(np.c_[P[F[i], 0]*sg, P[:, 1].max()-P[F[i], 1]]).buffer(.15) for i in q]).buffer(.6).buffer(-1.0).simplify(.25)
        if vista == 'espalda' and zn in ('pecho', 'abdomen') or vista == 'frente' and zn.startswith(('espalda', 'pantorrilla')) or vista == 'espalda' and zn.startswith('espinilla'): continue
        t = trazo(g, 6)
        if t:
            big = max(getattr(g, 'geoms', [g]), key=lambda p: p.area); c = big.representative_point()
            sal[vista][zn] = dict(d=t, c=[round(c.x, 1), round(c.y, 1)])
json.dump(sal, open(f'{C}/mapa.json', 'w'), separators=(',', ':')); print({k: list(v) for k, v in sal.items() if k != 'alto'})
