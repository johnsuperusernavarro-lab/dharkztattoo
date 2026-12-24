/* Todo lo que cambia el estudio está en este archivo. */
window.DATOS = {
  // Número con código de país, solo cifras. Ej.: "593991234567".
  // Vacío: WhatsApp deja elegir el contacto al enviar.
  whatsapp: "593961107887",

  // Dirección de MODO TATUARSE. Vacía: la sección avisa que está en construcción.
  modoTatuarse: "modo/",

  // Estilos. "real: true" = tatuaje del estudio. Los demás se rotulan "Imagen de ejemplo".
  // "color" es el fondo de ese estilo y "letra" el color del texto encima (#fff o #000).
  // Imagen: img/estilos/<archivo>.webp (vertical 3:4) y <archivo>-mini.webp (160 x 160).
  estilos: [
    { archivo: "neotradicional", color: "#ff1f3d", letra: "#000", nombre: "Neotradicional", texto: "Contornos de distinto grosor, sombras suaves y color profundo. Para piezas con carácter que se leen de lejos." },
    { archivo: "blackwork", color: "#ffffff", letra: "#000", nombre: "Blackwork", texto: "Solo tinta negra, en masas sólidas. El dibujo lo termina la piel que queda libre." },
    { archivo: "linea-fina", color: "#ff6ad5", letra: "#000", nombre: "Línea fina", real: true, texto: "Trazo delgado y poca sombra. Funciona muy bien en piezas pequeñas y tatuajes a juego." },
    { archivo: "realismo", color: "#2436ff", letra: "#fff", nombre: "Realismo", texto: "Degradados de gris sin contorno, a partir de una foto. Pide tamaño para conservar el detalle." },
    { archivo: "japones", color: "#ff6b00", letra: "#000", nombre: "Japonés", texto: "Peces koi, olas y crisantemos que siguen la forma del cuerpo. Pensado para piezas grandes." },
    { archivo: "lettering", color: "#fcee0a", letra: "#000", nombre: "Lettering", real: true, texto: "Frases, nombres y fechas con letra dibujada a mano. Cada palabra se acomoda a la zona." },
    { archivo: "geometrico", color: "#6a00ff", letra: "#fff", nombre: "Geométrico", texto: "Simetría, línea precisa y sombra hecha punto a punto. Mandalas y patrones." },
    { archivo: "ilustrativo", color: "#00e5ff", letra: "#000", nombre: "Ilustrativo", real: true, texto: "Flores, animales y personajes que conservan el aspecto de un dibujo a tinta." }
  ],

  // Galería. "archivo" es el nombre en img/ (archivo.webp y archivo-mini.webp).
  // "modo" es el diseño equivalente en modo/catalogo.js; si falta, no sale el botón "Pruébalo en 3D".
  trabajos: [
    { archivo: "calavera", modo: "calavera", nombre: "Calavera", estilo: "Neotradicional", zona: "", ancho: 1078, alto: 1430,
      alt: "Tatuaje de una calavera con la boca abierta, contorno grueso y sombras grises" },
    { archivo: "mariposas", modo: "mariposas", nombre: "Mariposas y flores", estilo: "Línea y sombra", zona: "Antebrazo", ancho: 500, alto: 950,
      alt: "Tatuaje de dos mariposas entre flores que recorre todo el antebrazo" },
    { archivo: "mascaras", modo: "mascaras", nombre: "Las dos máscaras", estilo: "Línea y sombra", zona: "Muslo", ancho: 790, alto: 1000,
      alt: "Tatuaje de dos máscaras, una serena y otra con una lágrima, rodeadas de líneas curvas" },
    { archivo: "lettering", modo: "todo", nombre: "Todo tiene su tiempo", estilo: "Lettering", zona: "Antebrazo", ancho: 530, alto: 1060,
      alt: "Tatuaje de letras: Todo tiene su tiempo, nunca pierdas la fe" },
    { archivo: "arana", modo: "arana", nombre: "Araña", estilo: "Blackwork", zona: "Antebrazo", ancho: 680, alto: 790,
      alt: "Tatuaje de una araña negra bajo la palabra Resilient" },
    { archivo: "gatos", modo: "gatos", nombre: "Gatos a juego", estilo: "Línea fina", zona: "Antebrazos", ancho: 1080, alto: 590,
      alt: "Dos antebrazos con el mismo tatuaje de dos gatos en línea fina" }
  ]
};
