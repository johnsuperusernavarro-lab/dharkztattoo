/* Catálogo de MODO TATUARSE. Los diseños del estudio van aquí; los de dominio público, en libres.js.
   Para añadir uno: imagen en modo/disenos/ y una línea en esta lista.
   archivo: imagen con fondo transparente en modo/disenos/.  cm: lado largo con el que aparece.
   zona: dónde aparece si la persona aún no eligió lugar.  real: diseño hecho en el estudio.
   tema: filtro en el que aparece.  mini: versión pequeña para la lista (opcional). */
import { LIBRES } from './libres.js';
export const DISENOS = [
  { id: 'calavera', tema: 'Calaveras', archivo: 'calavera.webp', mini: 'mini/calavera.webp', nombre: 'Calavera', estilo: 'Neotradicional', cm: 19, zona: 'muslo-izq', real: true, nota: 'Contorno grueso y sombra gris.' },
  { id: 'mariposas', tema: 'Insectos', archivo: 'mariposas.webp', mini: 'mini/mariposas.webp', nombre: 'Mariposas y flores', estilo: 'Ilustrativo', cm: 21, zona: 'antebrazo-izq', real: true, nota: 'Pieza larga, pensada para el antebrazo.' },
  { id: 'crisantemo', tema: 'Flores', archivo: 'crisantemo.webp', mini: 'mini/crisantemo.webp', nombre: 'Crisantemo', estilo: 'Ilustrativo', cm: 18, zona: 'espalda', real: true, nota: 'Ilustración del artista.' },
  { id: 'mascaras', tema: 'Mitos', archivo: 'mascaras.webp', mini: 'mini/mascaras.webp', nombre: 'Las dos máscaras', estilo: 'Ilustrativo', cm: 20, zona: 'muslo-der', real: true, nota: 'Línea fina con sombras suaves.' },
  { id: 'arana', tema: 'Insectos', archivo: 'arana.webp', mini: 'mini/arana.webp', nombre: 'Araña', estilo: 'Blackwork', cm: 9, zona: 'antebrazo-der', real: true, nota: 'Tinta negra sólida.' },
  { id: 'todo', tema: 'Letras', archivo: 'todo-tiene-su-tiempo.webp', mini: 'mini/todo-tiene-su-tiempo.webp', nombre: 'Todo tiene su tiempo', estilo: 'Lettering', cm: 21, zona: 'antebrazo-der', real: true, nota: 'Letra dibujada a mano.' },
  { id: 'gatos', tema: 'Animales', archivo: 'gatos.webp', mini: 'mini/gatos.webp', nombre: 'Gatos a juego', estilo: 'Línea fina', cm: 6, zona: 'antebrazo-izq', real: true, nota: 'Pequeño, para compartir.' },
  { id: 'mandala', tema: 'Símbolos', archivo: 'mandala.webp', mini: 'mini/mandala.webp', nombre: 'Mandala', estilo: 'Geométrico', cm: 16, zona: 'espalda' , nota: 'Sombra hecha punto a punto.' },
  { id: 'serpiente', tema: 'Serpientes', archivo: 'serpiente.svg', nombre: 'Serpiente', estilo: 'Blackwork', cm: 20, zona: 'pantorrilla-izq', nota: 'Vertical, para brazo o pierna.' },
  { id: 'daga', tema: 'Símbolos', archivo: 'daga.svg', nombre: 'Daga', estilo: 'Neotradicional', cm: 17, zona: 'espinilla-der', nota: 'Vertical y simétrica.' },
  { id: 'rama', tema: 'Flores', archivo: 'rama.svg', nombre: 'Rama', estilo: 'Línea fina', cm: 13, zona: 'costado-izq', nota: 'Trazo delgado, sin sombra.' },
  { id: 'luna', tema: 'Símbolos', archivo: 'luna.svg', nombre: 'Luna y estrellas', estilo: 'Línea fina', cm: 7, zona: 'hombro-izq', nota: 'Funciona bien en pequeño.' },
  ...LIBRES
];
export const TEMAS = ['Animales', 'Serpientes', 'Aves', 'Mar', 'Insectos', 'Flores', 'Mitos', 'Calaveras', 'Anatomía', 'Símbolos', 'Letras'];
/* nombre visible y ancho x alto máximos en cm de cada zona */
export const ZONAS = {
  cabeza: ['Cabeza', 14, 14], cuello: ['Cuello', 12, 9], pecho: ['Pecho', 32, 20], abdomen: ['Abdomen', 28, 28],
  espalda: ['Espalda alta', 38, 32], 'espalda-baja': ['Espalda baja', 30, 20], costado: ['Costado', 18, 28],
  hombro: ['Hombro', 15, 15], brazo: ['Brazo', 18, 18], antebrazo: ['Antebrazo', 15, 23], mano: ['Mano', 8, 9],
  muslo: ['Muslo', 26, 34], espinilla: ['Espinilla', 15, 30], pantorrilla: ['Pantorrilla', 18, 28], pie: ['Pie', 8, 13]
};
export const TONOS = ['#f3dccb', '#ecc9ae', '#e2b592', '#d29f78', '#bd8559', '#a26c45', '#855435', '#683f29', '#4c2e20', '#352119'];
/* Peinados: archivo en modo/pelo/ y nombre */
export const PELOS = [['nada', 'Sin pelo'], ['short04', 'Rapado'], ['short01', 'Corto'], ['short02', 'Despeinado'], ['short03', 'Con raya'], ['afro01', 'Afro'], ['bob02', 'Melena'], ['bob01', 'Melena ladeada'], ['long01', 'Largo'], ['ponytail01', 'Coleta'], ['braid01', 'Trenza']];
/* Color de pelo: nombre, color en 3D y color de la muestra */
export const COLORES = [['Negro', '#15100f', '#1c1716'], ['Castaño oscuro', '#38211a', '#3d261c'], ['Castaño', '#6b412a', '#6b432c'], ['Cobrizo', '#a8481f', '#a84a22'], ['Rubio', '#d6a862', '#d3a761'], ['Gris', '#b9b5b8', '#b5b1b4'], ['Rojo', '#b8142c', '#b5122b'], ['Violeta', '#5a35d8', '#5a37d2']];
