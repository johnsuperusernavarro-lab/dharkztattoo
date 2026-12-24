"""Saca la tinta de las fotos del estudio: PNG/WebP transparente para modo/disenos/.
Uso: python3 disenos.py <img del sitio> <salida>"""
import sys, os, numpy as np, cv2
I, O = sys.argv[1], sys.argv[2]; os.makedirs(O, exist_ok=True)
TINTA = (0x1c, 0x13, 0x15)  # BGR
def guarda(n, a, lado=1000, tinta=TINTA):
    ys, xs = np.where(a > .12); a = a[ys.min():ys.max()+1, xs.min():xs.max()+1]
    k = lado/max(a.shape); a = np.clip(cv2.resize(a.astype(np.float32), None, fx=k, fy=k, interpolation=cv2.INTER_AREA if k < 1 else cv2.INTER_CUBIC), 0, 1)
    a = np.pad(a, 12); im = np.zeros((*a.shape, 4), np.uint8); im[..., :3] = tinta; im[..., 3] = np.round(a*255)
    cv2.imwrite(f'{O}/{n}.webp', im, [cv2.IMWRITE_WEBP_QUALITY, 82]); print(n, im.shape, os.path.getsize(f'{O}/{n}.webp')//1024, 'KB'); return im
def paso(x, a, b): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def foto(n, sal, caja, poli, k, lo, hi, esc=3, lado=1000, borra=(), minimo=30, fondo='cierre', macizo=0):
    g = cv2.imread(f'{I}/{n}.webp').astype(np.float32); x0, y0, x1, y1 = caja; g = g[y0:y1, x0:x1]
    g = cv2.resize(g, None, fx=esc, fy=esc, interpolation=cv2.INTER_CUBIC); L = cv2.GaussianBlur(g[..., 2], (0, 0), esc*.45)
    m = np.zeros(L.shape, np.uint8); cv2.fillPoly(m, [((np.array(poli)-[x0, y0])*esc).astype(np.int32)], 255)
    if fondo == 'cierre':
        s = cv2.resize(L, None, fx=1/esc, fy=1/esc, interpolation=cv2.INTER_AREA)
        b = cv2.morphologyEx(s, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))); b = cv2.resize(cv2.GaussianBlur(b, (0, 0), k*.35), L.shape[::-1])
    else:  # superficie suave ajustada a la piel libre
        yy, xx = np.mgrid[0:L.shape[0], 0:L.shape[1]].astype(np.float32); yy = yy/L.shape[0]-.5; xx = xx/L.shape[1]-.5
        B = np.stack([np.ones_like(xx), xx, yy, xx*yy, xx**2, yy**2], -1); q = (m == 0) & (L > np.percentile(L, 25)); c = np.linalg.lstsq(B[q][::50], L[q][::50], rcond=None)[0]; b = B @ c
    a = 1 - paso(L/np.maximum(b, 1), lo, hi)
    if macizo: a = cv2.GaussianBlur(cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((macizo, macizo))), (0, 0), 1.5)
    a *= cv2.GaussianBlur(m, (0, 0), esc)/255
    for p in borra: cv2.fillPoly(a, [((np.array(p)-[x0, y0])*esc).astype(np.int32)], 0)
    nn, lab, st, _ = cv2.connectedComponentsWithStats((a > .2).astype(np.uint8)); chico = st[:, 4] < minimo*esc*esc; chico[0] = False
    a[chico[lab]] = 0; a[cv2.dilate((a > .2).astype(np.uint8), np.ones((5, 5))) == 0] *= .6
    guarda(sal, a, lado)
foto('calavera', 'calavera', (90, 60, 920, 1340), [(112,560),(125,300),(300,115),(480,85),(620,110),(800,250),(890,430),(890,660),(850,860),(790,965),(765,1000),(775,1130),(755,1185),(620,1250),(500,1325),(400,1300),(290,1220),(255,1000),(195,880),(130,820)], 0, .30, .86, 1, 1300, fondo='sup')
foto('mariposas', 'mariposas', (130, 50, 390, 940), [(130,320),(150,110),(260,110),(285,60),(330,60),(372,80),(384,200),(380,300),(372,400),(384,420),(380,520),(366,640),(362,800),(345,870),(240,880),(140,800),(140,620),(130,430)], 41, .40, .90, 4, 1300)
foto('mascaras', 'mascaras', (110, 60, 700, 940), [(130,250),(330,90),(420,70),(600,60),(690,230),(690,620),(590,760),(480,930),(290,930),(130,800)], 75, .38, .86, 2, 1200)
foto('lettering', 'todo-tiene-su-tiempo', (60, 20, 460, 1010), [(80,150),(140,90),(280,68),(370,90),(410,190),(432,290),(428,380),(396,420),(396,520),(375,650),(352,690),(338,830),(296,900),(300,975),(200,995),(75,960),(78,820),(88,600),(100,480),(80,320)], 61, .45, .84, 3, 1300)
foto('arana', 'arana', (225, 215, 520, 600), [(240,310),(320,225),(430,240),(515,290),(450,540),(370,595),(290,560),(235,450)], 71, .62, .86, 3, 900, macizo=9)
foto('gatos', 'gatos', (105, 170, 385, 380), [(120,200),(360,185),(375,360),(130,375)], 41, .52, .82, 5, 800, minimo=60)
# Ilustración del artista: el crisantemo dentro de un círculo
c = cv2.imread(f'{I}/crisantemo.webp', -1); a = c[..., 3].astype(np.float32)/255
R = 470; cx, cy = 480, 2220-R-10; yy, xx = np.mgrid[0:a.shape[0], 0:a.shape[1]]; r = np.hypot(xx-cx, yy-cy)
a = np.maximum(np.clip(a*1.25, 0, 1)*(r < R-14), 1-paso(np.abs(r-R+6), 4, 6)); guarda('crisantemo', a, 1000)
m = cv2.imread(f'{I}/estilos/geometrico.webp', -1); a = m[..., 3].astype(np.float32)/255
print('mandala', m.shape, a.mean(), m[..., :3][a > .5].mean(0))
h, w = a.shape; yy, xx = np.mgrid[0:h, 0:w]; r = np.hypot(yy-h/2, xx-w/2)
guarda('mandala', a*(1-paso(r, w*.478, w*.484)), 1000)
