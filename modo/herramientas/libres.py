#!/usr/bin/env python3
"""Diseños de dominio público de MODO TATUARSE.
   Baja las láminas escaneadas de la Biodiversity Heritage Library (datos abiertos), separa la tinta del papel y escribe:
     modo/disenos/libres/<id>.webp   diseño con fondo transparente (lado largo 1024)
     modo/disenos/mini/<id>.webp     versión pequeña para la lista (también de los diseños del estudio)
     modo/libres.js                  la lista que lee el catálogo
     modo/disenos/CREDITOS.md        obra, autor, año y página de cada uno
   Uso: python3 modo/herramientas/libres.py CARPETA_TEMPORAL [id …]      (necesita numpy, scipy, Pillow y curl)
   Para añadir uno: una línea en PIEZAS. caja = x0,y0,x1,y1 en fracciones de la página."""
import sys, os, json, glob, subprocess, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
Image.MAX_IMAGE_PIXELS = None
RAIZ = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')); D = RAIZ + '/disenos'
BHL = 'https://bhl-open-data.s3.amazonaws.com/images/'
LIBROS = {  # clave: (código en BHL, número de ejemplar, autor, título, año)
  'O': ('osteographiaana00ches', 266917, 'William Cheselden', 'Osteographia, or the Anatomy of the Bones', 1733),
  'K': ('kunstformenderna00haec', 104650, 'Ernst Haeckel', 'Kunstformen der Natur', 1904),
  'V': ('vlyssisaldrouand00aldr_0', 258921, 'Ulisse Aldrovandi', 'Serpentum et draconum historiae', 1640),
  'B': ('historyofbritish11797bewi', 233430, 'Thomas Bewick', 'History of British Birds', 1797),
  'G': ('anatdescsurgi00grayrich', 68038, 'Henry Gray y Henry Vandyke Carter', 'Anatomy, Descriptive and Surgical', 1867),
  'S': ('seamonstersunmas00leeh', 181953, 'Henry Lee', 'Sea Monsters Unmasked', 1883),
  'F': ('dehistoriastirpi00fuch', 260147, 'Leonhart Fuchs', 'De historia stirpium', 1542),
  'H': ('treatiseonsomeof00harr_0', 247364, 'Thaddeus William Harris', 'A Treatise on Some of the Insects Injurious to Vegetation', 1862),
  'M': ('pictorialmuseumo01knig', 264263, 'Charles Knight (editor)', 'The Pictorial Museum of Animated Nature', 1844),
}
# id | nombre | tema | estilo | cm | zona | nota | libro+página | caja | opciones
PIEZAS = '''
leon|León|Animales|Grabado|18|muslo-izq|Melena con mucho detalle: mejor grande.|M0017|.675,.035,1,.285|j=4 n=.1 b=.5
dragon-alado|Dragón alado|Mitos|Grabado|24|espalda|El dragón de un bestiario de 1640.|V0430|.08,.03,.98,.97|
craneo|Cráneo|Calaveras|Grabado|14|muslo-der|Sombra hecha solo con líneas.|O0179|.05,.04,.98,.45|n=.1 b=.45 j=3
kraken-barco|Kraken y barco|Mar|Blackwork|20|muslo-izq|Escena completa con marco.|S0048|.05,.12,.95,.83|j=4
serpiente-nudo|Serpiente anudada|Serpientes|Grabado|22|antebrazo-izq|Vertical, para brazo o pierna.|V0277|.02,.03,.98,.97|
lobo-cabeza|Cabeza de lobo|Animales|Grabado|12|hombro-der|De perfil, se lee bien en mediano.|M0217|.7,.405,.97,.525|j=4 n=.1 b=.45
esfinge|Polilla esfinge|Insectos|Blackwork|14|pecho|Simétrica, para centro o costado.|H0351|.02,.18,.98,.585|j=3
buho|Búho en la rama|Aves|Grabado|15|brazo-der|Mucho contraste.|B0084|.05,.08,.95,.55|
amapola|Amapola|Flores|Línea fina|17|antebrazo-der|Trazo limpio, sin sombra.|F0548|.03,.03,.95,.97|j=4 gr=4
corazon-pulmones|Corazón y pulmones|Anatomía|Grabado|18|pecho|Conserva los rótulos en inglés de la lámina.|G0722|.08,.28,.95,.75|
pulpo|Pulpo|Mar|Grabado|18|hombro-izq|Los brazos abrazan bien las curvas.|K0267|.02,.55,.56,.97|min j=2
golondrina|Golondrina|Aves|Grabado|9|mano-der|Un clásico, también en pequeño.|B0290|.05,.12,.95,.48|
tigre|Tigre|Animales|Grabado|18|muslo-der|Horizontal, con rayas marcadas.|M0020|.03,.035,.325,.2|j=4 n=.1 b=.5
craneo-toro|Cráneo de toro|Calaveras|Grabado|17|espalda|Simétrico, de frente.|M0168|.66,.24,1,.445|j=4 n=.08 b=.42
hidra|Hidra|Mitos|Grabado|22|pantorrilla-der|Siete cabezas coronadas.|V0398|.05,.08,.98,.97|
murcielago|Murciélago en vuelo|Animales|Línea fina|16|pecho|Alas abiertas, muy ancho.|K0331|.02,.17,.98,.38|j=2 n=.05 b=.35
rosal|Rosal silvestre|Flores|Línea fina|22|costado-der|Con espinas, botones y raíz.|F0689|.03,.03,.93,.97|j=4 gr=4
aguila-serpiente|Águila y serpiente|Aves|Grabado|17|pecho|Alas abiertas sobre su presa.|B0046|.05,.55,.95,.85|
vibora|Víbora|Serpientes|Blackwork|22|pantorrilla-izq|Negra y pareja de punta a punta.|V0125|.05,.05,.9,.97|
mano-huesos|Mano de huesos|Anatomía|Grabado|15|mano-izq|Conserva las letras de la lámina.|O0111|.05,.1,.95,.46|j=3
mariposa-cola|Mariposa cola de golondrina|Insectos|Grabado|12|hombro-der|Simétrica.|H0294|.03,.18,.97,.6|j=3
cuervo|Cuervo|Aves|Blackwork|15|brazo-izq|Cuerpo casi negro.|B0104|.02,.1,.95,.58|j=4
columna|Columna|Anatomía|Grabado|30|espalda|Larga y angosta, para seguir la espalda.|O0199|.45,.08,.95,.98|j=14 b=.45
velero|Velero y serpiente marina|Mar|Grabado|19|muslo-der|Escena horizontal.|S0010|.02,.1,.95,.9|g=-90
dragon-etiope|Dragón de Etiopía|Mitos|Grabado|23|espinilla-izq|Alas cortas y cola en lazo.|V0433|.02,.03,.75,.97|
helecho|Helecho|Flores|Línea fina|18|antebrazo-izq|Hojas menudas: no lo hagas muy pequeño.|F0627|.03,.03,.93,.97|j=4 gr=3
serpiente-negra|Serpiente negra|Serpientes|Blackwork|22|antebrazo-der|Escamas marcadas sobre negro.|V0281|.02,.03,.98,.97|
zorro|Zorro corriendo|Animales|Grabado|17|costado-izq|Con hierba y suelo.|M0220|.03,.045,.62,.325|j=4 n=.1 b=.48
leopardo-salto|Leopardo saltando|Animales|Grabado|18|costado-der|En diagonal, con movimiento.|M0020|.025,.43,.34,.675|j=4 n=.1 b=.5
esqueleto-hueso|Esqueleto con hueso|Anatomía|Grabado|24|espinilla-der|De pie, con paisaje.|O0125|.05,.08,.98,.93|n=.1 b=.42
nenufar|Nenúfar|Flores|Línea fina|18|antebrazo-izq|Flores, hojas y raíz.|F0567|.03,.03,.97,.97|j=4 gr=4
craneo-lobo|Cráneo de lobo|Calaveras|Grabado|15|antebrazo-der|De perfil.|M0216|.34,.325,.67,.44|j=4 n=.08 b=.42
vampiro|Murciélago vampiro|Animales|Blackwork|14|espalda|Alas abiertas y simétricas.|M0240|.03,.18,.38,.3|j=4 n=.1 b=.45
calamar-gigante|Calamar gigante|Mar|Línea fina|16|muslo-izq|Mitad fuera, mitad bajo el agua.|S0083|.15,.25,.95,.78|j=4
gallo|Gallo|Aves|Grabado|15|pantorrilla-der|Cola con mucho contraste.|B0314|.02,.1,.95,.6|j=4
serpiente-corona|Serpiente en espiral|Serpientes|Grabado|20|muslo-izq|Rodea bien la pierna.|V0318|.02,.03,.98,.97|
mandragora|Mandrágora|Flores|Línea fina|19|antebrazo-der|La raíz de los cuentos de brujas.|F0562|.03,.03,.98,.97|j=4 gr=4
leon-persa|León de frente|Animales|Grabado|15|hombro-izq|Mirada al frente.|M0017|.345,.07,.66,.285|j=4 n=.1 b=.5
craneo-felino|Cráneo de felino|Calaveras|Grabado|13|hombro-der|Colmillos al frente.|O0052|.15,.2,.85,.45|
serpiente-marina|Serpiente marina|Mitos|Grabado|20|brazo-izq|Enroscada, con la boca abierta.|V0308|.05,.1,.98,.97|
esfinge-espiral|Esfinge de trompa larga|Insectos|Blackwork|13|espalda-baja|Con la trompa en espiral.|H0350|.02,.08,.98,.5|j=2 r=.6
halcon|Azor|Aves|Grabado|15|antebrazo-izq|Plumaje rayado.|B0061|.02,.1,.95,.55|
ballena|Ballena|Mar|Grabado|17|costado-izq|Entre las olas.|M0253|.19,.225,.79,.49|j=4 n=.1 b=.5
carnero|Carnero de cuatro cuernos|Animales|Grabado|16|muslo-der|Cabeza sola.|M0161|.345,.725,.68,.975|j=4 n=.1 b=.5
serpiente-esqueleto|Esqueleto de serpiente|Serpientes|Línea fina|22|antebrazo-izq|Fina y larga.|V0283|.05,.05,.7,.97|j=12
estramonio|Estramonio|Flores|Línea fina|18|muslo-izq|Flor de trompeta y fruto con espinas.|F0722|.03,.03,.95,.97|j=4 gr=4
costillas|Costillas y columna|Anatomía|Grabado|26|espalda|Vista de espaldas.|O0101|.1,.05,.95,.98|b=.45
dragon-serpiente|Dragón serpiente|Mitos|Grabado|23|antebrazo-der|Vertical, con un ala.|V0429|.05,.03,.75,.97|
puma|Puma|Animales|Grabado|16|muslo-izq|Caminando, mira a un lado.|M0021|.035,.725,.35,.945|j=4 n=.1 b=.5
antiopa|Mariposa antíopa|Insectos|Blackwork|11|hombro-izq|Alas negras con borde claro.|H0322|.08,.35,.92,.8|j=3
paloma|Paloma|Aves|Grabado|14|pecho|Posada en una rama.|B0305|.02,.1,.95,.52|j=4
calamar|Calamar|Mar|Grabado|17|espinilla-der|Vertical y angosto.|K0267|.02,.05,.4,.62|min j=3 n=.1 b=.45
campanilla|Campanilla blanca|Flores|Línea fina|11|brazo-der|Funciona bien en pequeño.|F0518|.03,.03,.95,.97|j=4 gr=5
vibora-cornuda|Víbora cornuda|Serpientes|Blackwork|20|pantorrilla-der|Con cuernos y lengua.|V0185|.05,.12,.95,.97|
ibice|Íbice|Animales|Grabado|17|muslo-der|Cuernos en arco, sobre la roca.|M0160|.02,.255,.58,.63|j=4 n=.1 b=.5
lechuza|Lechuza|Aves|Grabado|15|muslo-der|Mirada de frente.|B0091|.05,.08,.95,.55|
basilisco|Basilisco|Mitos|Grabado|22|pantorrilla-izq|La serpiente con corona.|V0376|.05,.08,.98,.97|
margarita|Margarita|Flores|Línea fina|14|costado-izq|Tallo largo, muy delgada.|F0180|.03,.03,.95,.97|j=4 gr=5
argali|Cabeza de argalí|Animales|Grabado|13|brazo-der|Cuernos abiertos.|M0161|0,.55,.285,.7|j=4 n=.1 b=.5
virrey|Mariposa virrey|Insectos|Grabado|10|espalda-baja|Alas con venas marcadas.|H0308|.08,.2,.92,.48|j=3
murcielago-colgado|Murciélago de frente|Animales|Blackwork|15|espalda|Alas recogidas.|M0240|.665,.32,1,.505|j=4
dragon-seco|Dragón de feria|Mitos|Grabado|19|muslo-izq|Una raya disecada que se vendía como dragón.|V0325|.02,.05,.9,.9|
guepardo|Guepardo|Animales|Grabado|18|costado-der|Echado, muy horizontal.|M0020|.37,.45,.99,.635|j=4 n=.1 b=.5
vencejo|Vencejo|Aves|Blackwork|9|cuello|Pequeño y oscuro.|B0297|.02,.1,.95,.42|j=4
'''
P = [dict(zip('id nombre tema estilo cm zona nota pag caja op'.split(), l.split('|'))) for l in PIEZAS.strip().splitlines()]


def pagina(tmp, pag):
    cod = LIBROS[pag[0]][0]; n = f'{cod}_{pag[1:]}.jp2'; f = os.path.join(tmp, n)
    if not os.path.exists(f):
        subprocess.run(['curl', '-sf', '-m', '90', '-o', f + '.t', f'{BHL}{cod}/{n}'], check=True); os.rename(f + '.t', f)
    return Image.open(f).convert('RGB')


def tinta(i, o):
    """n y b: qué gris cuenta como papel y cuál como negro. j: px que unen trazos del mismo dibujo. r: tamaño mínimo
       de las demás partes frente a la mayor. gr: engrosa el trazo. g: giro. min: láminas a color."""
    if 'g' in o:
        i = i.rotate(float(o['g']), expand=True, fillcolor=tuple(int(v) for v in np.percentile(np.asarray(i).reshape(-1, 3)[::50], 90, axis=0)))
    i.thumbnail((1800, 1800), Image.LANCZOS); a = np.asarray(i, float); g = a.min(2) if 'min' in o else a @ [.3, .59, .11]
    p = Image.fromarray(g.astype('uint8')); p.thumbnail((260, 260))     # el tono del papel, zona por zona
    q = nd.gaussian_filter(nd.percentile_filter(np.asarray(p, float), 88, size=61), 9)
    papel = np.asarray(Image.fromarray(q.astype('float32')).resize(i.size, Image.BICUBIC))
    n, b = float(o.get('n', .14)), float(o.get('b', .55)); t = np.clip((1 - g / np.maximum(papel, 30) - n) / (b - n), 0, 1)
    if 'gr' in o: t = np.clip(nd.gaussian_filter(nd.grey_dilation(t, size=int(o['gr'])), .7) * 1.25, 0, 1)
    L, k = nd.label(nd.binary_dilation(t > .3, iterations=int(o.get('j', 7)))); s = nd.sum(t > .3, L, range(1, k + 1))   # fuera textos y vecinos
    ok = np.r_[False, s >= s.max() * float(o.get('r', .25))]; t = t * nd.gaussian_filter(ok[L].astype(float), 1.5)
    L, k = nd.label(t > .08); s = nd.sum(np.ones_like(t), L, range(1, k + 1)); t = t * np.r_[False, s >= 14][L]             # y las motas
    ys, xs = np.where(t > .2); t = t[max(0, ys.min() - 6):ys.max() + 7, max(0, xs.min() - 6):xs.max() + 7]
    A = Image.fromarray((t * 255).astype('uint8')); A.thumbnail((1024, 1024), Image.LANCZOS)
    s = Image.new('RGBA', A.size, (16, 14, 18, 0)); s.putalpha(A); return s


def mini(f, id):
    i = Image.open(f).convert('RGBA'); i.thumbnail((260, 260), Image.LANCZOS); i.save(f'{D}/mini/{id}.webp', quality=60, alpha_quality=70, method=6)


def hace(a):
    tmp, p = a; i = pagina(tmp, p['pag']); W, H = i.size; x = [float(v) for v in p['caja'].split(',')]
    o = dict((v.split('=') + ['1'])[:2] for v in p['op'].split()); s = tinta(i.crop((int(x[0] * W), int(x[1] * H), int(x[2] * W), int(x[3] * H))), o)
    f = f'{D}/libres/{p["id"]}.webp'; s.save(f, quality=60, alpha_quality=55, method=6); mini(f, p['id']); return p['id'], os.path.getsize(f) // 1024


if __name__ == '__main__':
    tmp = sys.argv[1]; solo = sys.argv[2:]; os.makedirs(tmp, exist_ok=True)
    for c in ('libres', 'mini'): os.makedirs(f'{D}/{c}', exist_ok=True)
    assert len({p['id'] for p in P}) == len(P)
    for f in glob.glob(D + '/*.webp'): mini(f, os.path.basename(f)[:-5])
    R = list(cf.ProcessPoolExecutor(4).map(hace, [(tmp, p) for p in P if not solo or p['id'] in solo])); print(len(R), 'diseños,', sum(k for _, k in R), 'KB')
    J = lambda v: json.dumps(v, ensure_ascii=False)
    with open(RAIZ + '/libres.js', 'w') as s:
        s.write('/* Diseños de dominio público. Archivo generado por herramientas/libres.py: los cambios se hacen allí. */\nexport const LIBRES = [\n')
        s.write(',\n'.join('  { ' + ', '.join(f'{k}: {J(v)}' for k, v in dict(id=p['id'], tema=p['tema'], archivo=f'libres/{p["id"]}.webp', mini=f'mini/{p["id"]}.webp', nombre=p['nombre'], estilo=p['estilo'], cm=int(p['cm']), zona=p['zona'], nota=p['nota'], fuente=f'{LIBROS[p["pag"][0]][2]}, {LIBROS[p["pag"][0]][4]}').items()) + ' }' for p in P) + '\n];\n')
    with open(D + '/CREDITOS.md', 'w') as s:
        s.write('# De dónde salen los diseños de dominio público\n\nSon grabados de libros publicados entre 1542 y 1904, escaneados por la [Biodiversity Heritage Library](https://www.biodiversitylibrary.org) y tomados de sus datos abiertos. Por su antigüedad ya no tienen derechos de autor: se pueden tatuar, imprimir y modificar. Citar la obra es cortesía, no obligación.\n\nLos demás diseños de esta carpeta son del estudio. Este archivo lo genera `herramientas/libres.py`.\n')
        for c, (cod, item, autor, tit, an) in LIBROS.items():
            s.write(f'\n## {autor}, *{tit}* ({an})\n\n[Ver el libro](https://www.biodiversitylibrary.org/item/{item})\n\n' + ''.join(f'- {p["nombre"]}: imagen {int(p["pag"][1:])} del escaneo\n' for p in P if p['pag'][0] == c))
