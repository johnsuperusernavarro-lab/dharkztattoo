# DharkzTattoo

Sitio web del estudio. HTML, CSS y JavaScript sin compilación, listo para GitHub Pages.

- `datos.js`: WhatsApp, enlace a MODO TATUARSE, estilos y galería. Es lo único que hay que tocar para actualizar el contenido.
- `index.html`, `estilos.css`, `sitio.js`: secciones, aspecto y comportamiento.
- `img/`: cada trabajo lleva `nombre.webp` (unos 1100 px de ancho) y `nombre-mini.webp` (200 px).

- `img/estilos/`: una imagen por estilo. Si es un tatuaje del estudio, poner `real: true` en `datos.js`; si no, el sitio la rotula «Imagen de ejemplo».

Los ejemplos japonés, blackwork, neotradicional y realismo se generaron con IA y se pasaron a puntillismo. El geométrico está dibujado por código.

El scroll es siempre el nativo: `sitio.js` solo lee la posición. La primera versión, con pantallas separadas, está en la etiqueta `v1-menu`.

Probar: `npx http-server . -p 8080`

La ilustración y los tatuajes son obra de DharkzTattoo. Tipografías: Grenze Gotisch y Hanken Grotesk (licencia OFL).
