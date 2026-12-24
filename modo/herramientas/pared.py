"""Remata el mural del escenario. Uso: python3 pared.py <captura 4096x2048 de pared.html> <salida modo/fondo>"""
import sys, os, numpy as np
from PIL import Image
im = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float)/255; H, W = im.shape[:2]; rng = np.random.default_rng(4); os.makedirs(sys.argv[2], exist_ok=True)
fx, fy = np.fft.rfftfreq(W)*W, np.fft.fftfreq(H)*W; R = np.hypot(fx[None], fy[:, None]); R[0, 0] = 1
def ruido(p, lo): n = np.fft.irfft2(np.fft.rfft2(rng.normal(size=(H, W)))*np.where(R < lo, 0, R**-p), (H, W)); return n/n.std()
a, b = ruido(1.5, 3), ruido(.7, 60); im *= np.clip(1 + .11*a + .05*b, .5, 1.5)[..., None]       # concreto: periódico, no deja costura
desgaste = np.clip((ruido(1.2, 8) - 1.15)*2, 0, 1)[..., None]; im = im*(1 - .45*desgaste) + np.array([.13, .115, .16])*.45*desgaste
y = np.linspace(0, 1, H)[:, None, None]; luz = np.exp(-((y - .60)/.27)**2)*.78 + .05; x = np.linspace(0, 1, W, endpoint=False)[None, :, None]
im = im*luz*(.86 + .14*np.cos(x*4*np.pi + 2)) ; fondo = np.array([23, 21, 27])/255; k = np.clip((.2 - y)/.2, 0, 1); im = im*(1 - k) + fondo*k*.75
o = Image.fromarray((np.clip(im, 0, 1)*255).astype('u1')); o.save(sys.argv[2] + '/pared.webp', quality=74, method=6); o.resize((2048, 1024), Image.LANCZOS).save(sys.argv[2] + '/pared-m.webp', quality=74, method=6)
# Suelo: concreto con un círculo pintado
N = 1024; im = o; g = np.array(im.resize((N, N)))*0; c = np.linspace(-1, 1, N); X, Y = np.meshgrid(c, c); r = np.hypot(X, Y); n1 = (a[:N, :N]*.1 + b[:N, :N]*.07 + 1)[..., None]
col = np.array([.17, .15, .2])*n1; pint = np.clip(1 - 1.3*np.clip(ruido(1.1, 6)[:N, :N] - .6, 0, 1), 0, 1); an = ((r > .33) & (r < .355)) | ((r > .375) & (r < .381)); col = np.where((an*1.)[..., None]*pint[..., None] > .3, np.array([.8, .58, .15])*n1, col)
col *= (np.exp(-(r/.55)**2)*1.05 + .16)[..., None]; Image.fromarray((np.clip(col, 0, 1)*255).astype('u1')).save(sys.argv[2] + '/suelo.webp', quality=80)
print({f: os.path.getsize(sys.argv[2] + '/' + f)//1024 for f in os.listdir(sys.argv[2])})
