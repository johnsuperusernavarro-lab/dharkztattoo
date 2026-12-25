# DharkzTattoo

Sitio web del estudio. HTML, CSS y JavaScript sin compilación, listo para GitHub Pages.

- `datos.js`: WhatsApp, enlace a MODO TATUARSE, estilos y galería. Es lo único que hay que tocar para actualizar el contenido.
- `index.html`, `estilos.css`, `sitio.js`: secciones, aspecto y comportamiento.
- `img/`: cada trabajo lleva `nombre.webp` (unos 1100 px de ancho) y `nombre-mini.webp` (200 px).

- `img/estilos/`: una imagen por estilo. Si es un tatuaje del estudio, poner `real: true` en `datos.js`; si no, el sitio la rotula «Imagen de ejemplo».

Los ejemplos japonés, blackwork, neotradicional y realismo se generaron con IA y se pasaron a puntillismo. El geométrico está dibujado por código.

El scroll es siempre el nativo: `sitio.js` solo lee la posición. La primera versión, con pantallas separadas, está en el commit `8474a5e`.

## La cita

Cuatro preguntas que se responden tocando y avanzan solas; lo único que se escribe es el nombre. En pantallas de hasta 820 px el formulario se mueve a `dialog#hoja` y se abre a pantalla completa; en PC queda dentro de la sección. El cuerpo para elegir la zona es `modo/cuerpos/mapa.json`; si no carga, quedan los botones con los nombres. Las opciones están en `sitio.js` (`TEMAS`, `ZONAS`, `TAMANOS`, `DIAS`, `HORAS`).

## Estética

Neón plano con un acento por pantalla, letras recortadas y todo en ángulo, inspirado en los menús de Persona 5 y el color de Cyberpunk: Edgerunners (no usa material de esas obras). Los colores están en `estilos.css`, bloque «Neón», y los de cada estilo en `datos.js`. `recorta()` arma las letras y `corta()` la transición entre secciones; los saltos cortos usan scroll normal. Las fotos de la galería conservan su color real. Bajo la imagen de cada estilo hay un selector que salta directo a cualquiera de ellos, y la plancha solo aparece cuando hay algo guardado.

## Motion

Cada elemento se anima una sola vez al entrar en pantalla (clase `vivo`). La cinta de estilos se mueve con el scroll. Con «reducir movimiento» activado en el dispositivo, todo aparece quieto.

## MODO TATUARSE (`modo/`)

Probador de tatuajes en 3D. Es una página aparte: quien visita el sitio no descarga nada del 3D hasta que entra.

- `catalogo.js`: diseños, zonas con su tamaño máximo y tonos de piel, peinados y colores de pelo. Para añadir un diseño, poner la imagen con fondo transparente en `modo/disenos/` y una línea aquí; `tema` decide en qué filtro aparece.
- `cuerpo.js`: malla y cálculo de la tinta sobre la piel. `escena.js`: cámara, luz y gestos. `reposo.js`: animación de reposo (respira, cambia el peso, parpadea, hace gestos). `modo.js`: paneles, historial, ficha y solicitud.
- `cuerpos/`: 30 cuerpos (2 modelos, 5 complexiones, 3 estaturas), de unos 150 KB cada uno, con su pantaloneta o su traje de baño ya ajustados; se descarga solo el que se elige.
- `pelo/`: diez peinados y dos cejas; cada mechón va atado a la cabeza y se ajusta a cualquier cuerpo. `fondo/`: el mural y el suelo del estudio.
- `libres.js`: 64 diseños de dominio público (grabados de 1542 a 1904), que salen después de los del estudio. Lo genera `herramientas/libres.py`; para añadir, quitar o renombrar uno se cambia su línea en ese script. La obra, el autor y la página de cada uno están en `disenos/CREDITOS.md`.
- `herramientas/`: scripts que generaron cuerpos, prendas, pelo, mural, tinta de las fotos y el giro de la portada (`img/modo-giro.webp`). No hacen falta para publicar.

Cómo se conserva el lugar del tatuaje: todos los cuerpos comparten la misma malla, así que un punto se guarda como triángulo y posición dentro de él, y es el mismo punto anatómico en cualquiera. El tamaño se guarda en centímetros. Si se cambia la malla (`cuerpos/malla.bin`), los enlaces de propuestas anteriores dejan de valer.

No hay servidor. La composición se guarda en el navegador y viaja completa en el enlace que va en el mensaje de WhatsApp (`#c=…`). Las imágenes que sube el cliente no caben en el enlace: van en la ficha y se adjuntan en el chat. `modo/?2d` fuerza la versión sin 3D.

La página principal enlaza con diseños: `modo/#d=<id>` abre el modo con ese diseño puesto. En `datos.js`, el campo `modo` de cada trabajo dice qué diseño le corresponde. Lo guardado en «Mi plancha» sale primero en el catálogo.

Cuerpos, prendas, peinados y cejas derivados de MakeHuman (CC0). 3D con three.js (MIT). Serpiente, daga, rama, luna y mandala se dibujaron por código y son de ejemplo.

Probar: `npx http-server . -p 8080`

La ilustración y los tatuajes son obra de DharkzTattoo. Tipografías: Grenze Gotisch, Anton, Bowlby One, Chakra Petch y Hanken Grotesk (licencia OFL).

## Reacciones y prueba desde la cita

- **Reacciones** (`modo/reposo.js`, gestos `gusta…`): al estrenar un tatuaje o un peinado, el personaje se mira, asiente y sonríe. Son solo código, sin archivos extra. Cualquier toque las corta y con «movimiento reducido» no aparecen.
- **Imagen en la cita**: es opcional. Vive en `sessionStorage` (`dharkz-cita-img`) y no se sube a ningún servidor. «Probarla en 3D» abre `modo/index.html#cita`; allí, «Listo» guarda la prueba (`dharkz-cita-3d`) y vuelve a la cita con zona y tamaño contestados.
- WhatsApp no permite adjuntar archivos desde un enlace: el cliente envía su imagen y su ficha 3D en el chat.
- **Trucos secretos**: la estrella al final de «Cuerpo», o escribir FLIP o DANCE en el teclado. Son los gestos `mortal` y `baile` de `modo/reposo.js`.
