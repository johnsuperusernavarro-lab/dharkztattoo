/* Todo lo que cambia el estudio está en este archivo. */
window.DATOS = {
  // Número con código de país, solo cifras. Ej.: "593991234567".
  // Vacío: WhatsApp deja elegir el contacto al enviar.
  whatsapp: "",

  // Dirección de MODO TATUARSE. Vacía: la pantalla avisa que está en construcción.
  modoTatuarse: "",

  // Vídeo de fondo opcional para cada opción del menú (mp4 corto y sin sonido).
  videos: { trabajos: "", artista: "", modo: "", cita: "" },

  // Galería. "archivo" es el nombre en img/ (archivo.webp y archivo-mini.webp).
  trabajos: [
    { archivo: "calavera", nombre: "Calavera", estilo: "Neotradicional", zona: "", ancho: 1078, alto: 1430,
      alt: "Tatuaje de una calavera con la boca abierta, contorno grueso y sombras grises" },
    { archivo: "mariposas", nombre: "Mariposas y flores", estilo: "Línea y sombra", zona: "Antebrazo", ancho: 500, alto: 950,
      alt: "Tatuaje de dos mariposas entre flores que recorre todo el antebrazo" },
    { archivo: "mascaras", nombre: "Las dos máscaras", estilo: "Línea y sombra", zona: "Muslo", ancho: 790, alto: 1000,
      alt: "Tatuaje de dos máscaras, una serena y otra con una lágrima, rodeadas de líneas curvas" },
    { archivo: "lettering", nombre: "Todo tiene su tiempo", estilo: "Lettering", zona: "Antebrazo", ancho: 530, alto: 1060,
      alt: "Tatuaje de letras: Todo tiene su tiempo, nunca pierdas la fe" },
    { archivo: "arana", nombre: "Araña", estilo: "Blackwork", zona: "Antebrazo", ancho: 680, alto: 790,
      alt: "Tatuaje de una araña negra bajo la palabra Resilient" },
    { archivo: "gatos", nombre: "Gatos a juego", estilo: "Línea fina", zona: "Antebrazos", ancho: 1080, alto: 590,
      alt: "Dos antebrazos con el mismo tatuaje de dos gatos en línea fina" }
  ]
};
