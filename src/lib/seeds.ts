import type { Accusation, GymCategory, GymTest, Phrase, QuizQuestion, RoscoQuestion, Word } from './types';

// ------------------------------------------------------------------
// ROSCO DE DEMOSTRACIÓN (cultura general + Nochevieja). 27 letras.
// ------------------------------------------------------------------
export const DEMO_ROSCO: RoscoQuestion[] = [
  { letter: 'A', mode: 'empieza', definition: 'Capital de Grecia', answer: 'Atenas', category: 'Cultura general' },
  { letter: 'B', mode: 'empieza', definition: 'Mamífero marino enorme que respira por un orificio en la cabeza', answer: 'Ballena', category: 'Cultura general' },
  { letter: 'C', mode: 'empieza', definition: 'Vino espumoso catalán con el que se brinda en Nochevieja', answer: 'Cava', category: 'Fiestas' },
  { letter: 'D', mode: 'empieza', definition: 'Último mes del año', answer: 'Diciembre', category: 'Cultura general' },
  { letter: 'E', mode: 'empieza', definition: 'Continente en el que se encuentra España', answer: 'Europa', category: 'Cultura general' },
  { letter: 'F', mode: 'empieza', definition: 'Celebración con música y baile, normalmente nocturna', answer: 'Fiesta', category: 'Fiestas' },
  { letter: 'G', mode: 'empieza', definition: 'Bebida alcohólica destilada que se suele mezclar con tónica', answer: 'Ginebra', category: 'Fiestas' },
  { letter: 'H', mode: 'empieza', definition: 'Agua en estado sólido que se pone en las copas', answer: 'Hielo', category: 'Cultura general' },
  { letter: 'I', mode: 'empieza', definition: 'Porción de tierra rodeada de agua por todas partes', answer: 'Isla', category: 'Cultura general' },
  { letter: 'J', mode: 'empieza', definition: 'Prenda de punto con mangas que se mete por la cabeza', answer: 'Jersey', category: 'Cultura general' },
  { letter: 'K', mode: 'empieza', definition: 'Unidad de masa equivalente a mil gramos', answer: 'Kilogramo', category: 'Cultura general' },
  { letter: 'L', mode: 'empieza', definition: 'Satélite natural de la Tierra', answer: 'Luna', category: 'Cultura general' },
  { letter: 'M', mode: 'empieza', definition: 'Momento del día en el que suenan las campanadas de fin de año', answer: 'Medianoche', category: 'Fiestas' },
  { letter: 'N', mode: 'empieza', definition: 'Última noche del año', answer: 'Nochevieja', category: 'Fiestas' },
  { letter: 'Ñ', mode: 'contiene', definition: 'Periodo de doce meses', answer: 'Año', category: 'Cultura general' },
  { letter: 'O', mode: 'empieza', definition: 'Mamífero plantígrado que hiberna durante el invierno', answer: 'Oso', category: 'Cultura general' },
  { letter: 'P', mode: 'empieza', definition: 'La ___ del Sol: plaza madrileña donde se toman las uvas', answer: 'Puerta', category: 'Lugares' },
  { letter: 'Q', mode: 'empieza', definition: 'Producto lácteo que se obtiene cuajando la leche', answer: 'Queso', category: 'Cultura general' },
  { letter: 'R', mode: 'empieza', definition: 'Aparato que marca la hora y que en Nochevieja da las campanadas', answer: 'Reloj', category: 'Fiestas' },
  { letter: 'S', mode: 'empieza', definition: 'Estrella que nos da luz y calor durante el día', answer: 'Sol', category: 'Cultura general' },
  { letter: 'T', mode: 'empieza', definition: 'Dulce navideño típico hecho con almendras y miel', answer: 'Turrón', category: 'Fiestas' },
  { letter: 'U', mode: 'empieza', definition: 'Fruta de la que se toman doce granos con las campanadas', answer: 'Uvas', category: 'Fiestas' },
  { letter: 'V', mode: 'empieza', definition: 'Recipiente de cristal que se usa para beber', answer: 'Vaso', category: 'Cultura general' },
  { letter: 'W', mode: 'contiene', definition: 'Bocadillo hecho con pan de molde', answer: 'Sándwich', category: 'Cultura general' },
  { letter: 'X', mode: 'contiene', definition: 'Vehículo de alquiler con conductor que se coge para volver de fiesta', answer: 'Taxi', category: 'Fiestas' },
  { letter: 'Y', mode: 'contiene', definition: 'Arenal a la orilla del mar', answer: 'Playa', category: 'Lugares' },
  { letter: 'Z', mode: 'empieza', definition: 'Calzado que cubre el pie y no pasa del tobillo', answer: 'Zapato', category: 'Cultura general' },
];

export const ROSCO_CATEGORIES = [
  'Anécdotas del grupo', 'Cultura general', 'Personajes', 'Fiestas', 'Frases míticas',
  'Historias comprometidas', 'Lugares', 'Bromas internas',
];

// ------------------------------------------------------------------
// GYMKANA: banco de pruebas (≥ 40 retos + plantillas personalizadas)
// ------------------------------------------------------------------
type G = [name: string, category: GymCategory, instructions: string, materials: string, seconds: number, difficulty: 1 | 2 | 3, points: number, solution?: string];

const GYM: G[] = [
  // Habilidad
  ['Canasta de papel', 'habilidad', 'Desde 3 metros, encestad bolas de papel en una papelera. Cada miembro tira 2 veces. Hacen falta 5 canastas.', 'Papel, papelera', 90, 1, 5],
  ['Pirámide de vasos', 'habilidad', 'Construid una pirámide de 10 vasos (4-3-2-1) y desmontadla en una torre sin que se caiga.', '10 vasos de plástico', 60, 2, 5],
  ['Globo eterno', 'habilidad', 'Mantened un globo en el aire pasándolo entre todos. Nadie puede tocarlo dos veces seguidas. Si toca el suelo, se reinicia.', 'Globo', 45, 1, 4],
  ['Transporte sin manos', 'habilidad', 'Llevad una naranja de un extremo a otro de la sala pasándola de cuello a cuello, sin usar las manos.', 'Naranja', 90, 2, 6],
  ['Diana de calcetines', 'habilidad', 'Lanzad calcetines enrollados a una diana dibujada en el suelo. Hay que sumar 30 puntos (centro 10, medio 5, fuera 2).', 'Calcetines, cinta o tiza', 90, 2, 5],
  ['Galleta en la cara', 'habilidad', 'Con la cabeza hacia atrás, colocad una galleta en la frente y llevadla hasta la boca solo con gestos de la cara. Dos miembros deben conseguirlo.', 'Galletas', 60, 2, 6],
  ['Moneda en el vaso', 'habilidad', 'Haced botar una moneda en la mesa para que caiga dentro de un vaso. Hacen falta 3 aciertos.', 'Monedas, vaso', 90, 2, 5],
  // Velocidad
  ['Arcoíris exprés', 'velocidad', 'Traed un objeto de cada color: rojo, naranja, amarillo, verde, azul y morado.', 'Objetos de la casa', 60, 1, 5],
  ['Diez marcas', 'velocidad', 'Un jugador debe decir diez marcas de coches en 15 segundos sin repetir.', '-', 15, 1, 3],
  ['Palabra desordenada', 'velocidad', 'Resolved el anagrama: "LOJER SADANAPMAC" (pista: Nochevieja).', '-', 45, 2, 4, 'RELOJ CAMPANADAS'],
  ['Ráfaga de preguntas', 'velocidad', 'El presentador hace 8 preguntas rápidas de cultura general. Hay que acertar al menos 6 en 40 segundos.', 'Preguntas del Gran Desafío', 40, 2, 5],
  ['Busca y trae', 'velocidad', 'Traed: un calcetín, una cuchara, una foto, un cargador y algo que empiece por la letra P.', 'Objetos de la casa', 60, 1, 4],
  ['Cadena de palabras', 'velocidad', 'Por turnos, cada jugador dice una palabra que empiece por la última sílaba de la anterior. 15 palabras sin fallar.', '-', 45, 2, 4],
  ['Zapatos al centro', 'velocidad', 'Todo el equipo se quita un zapato, se mezclan con los del rival y hay que volver a ponérselo atado.', 'Zapatos', 60, 1, 4],
  // Memoria
  ['Bandeja de 15 objetos', 'memoria', 'Mirad 15 objetos durante 30 segundos. Se tapan y hay que recordar al menos 12.', '15 objetos, una manta', 90, 2, 6],
  ['Secuencia imposible', 'memoria', 'El presentador dice una secuencia de 10 números. Un jugador debe repetirla. Si falla, otro lo intenta con una nueva.', '-', 60, 2, 5],
  ['Foto reconstruida', 'memoria', 'Mirad una foto del grupo 20 segundos. Después responded 5 preguntas: quién llevaba gafas, qué había detrás, etc.', 'Una foto del grupo', 90, 2, 5],
  ['Historia con detalles', 'memoria', 'El presentador lee una historia corta con muchos datos. Luego hace 5 preguntas de detalles. Hay que acertar 4.', 'Una historia', 90, 2, 5],
  ['¿Qué ha cambiado?', 'memoria', 'Un jugador del equipo rival cambia 5 cosas de su aspecto. Hay que adivinar al menos 4.', '-', 60, 1, 4],
  ['Lista de la compra', 'memoria', 'Cada jugador repite la lista y añade un producto. Si alguien falla, se acaba. Hay que llegar a 12 productos.', '-', 90, 2, 5],
  // Interpretación
  ['Película en 30 segundos', 'interpretacion', 'Representad una película elegida por el presentador para que vuestro propio equipo la adivine… pero el resto del equipo está de espaldas y solo puede mirar uno.', 'Lista de películas', 60, 2, 5],
  ['Imita al amigo', 'interpretacion', 'Un jugador imita a alguien del grupo (sin decir nombres) y los demás deben adivinar a quién.', '-', 45, 1, 4],
  ['Escena mítica', 'interpretacion', 'Recread una escena mítica del grupo elegida por el presentador. El público vota de 1 a 10. Con un 7 se supera.', '-', 90, 2, 6],
  ['Sin palabras', 'interpretacion', 'Representad sin hablar: "Perder el último metro y tener que volver andando". Vuestro equipo debe adivinarlo.', '-', 60, 1, 4],
  ['Telediario del grupo', 'interpretacion', 'Presentad un telediario de 45 segundos con las noticias más importantes del grupo este año.', '-', 90, 2, 5],
  ['Doblaje en directo', 'interpretacion', 'Poned un vídeo sin sonido y doblad la escena en directo. Gana si el público se ríe.', 'Un vídeo', 60, 2, 5],
  ['Anuncio de teletienda', 'interpretacion', 'Vended un objeto inútil de la casa como si fuera el invento del siglo.', 'Un objeto inútil', 60, 1, 4],
  // Ingenio
  ['El acertijo del barquero', 'ingenio', 'Un granjero debe cruzar un río con un lobo, una cabra y una col. La barca solo admite al granjero y una cosa. ¿Cómo lo hace sin que nada sea comido?', '-', 120, 2, 6, 'Cruza la cabra, vuelve, cruza el lobo, vuelve con la cabra, cruza la col, vuelve y cruza la cabra.'],
  ['Mensaje cifrado', 'ingenio', 'Descifrad: "GFMJA BOP ÑVFWP" (cada letra se ha desplazado una posición en el abecedario español, con Ñ).', '-', 120, 2, 6, 'FELIZ AÑO NUEVO'],
  ['Enigma del reloj', 'ingenio', 'Son las 3:15. ¿Qué ángulo forman las agujas del reloj?', 'Papel y boli', 90, 3, 6, '7,5 grados'],
  ['Solución creativa', 'ingenio', 'Tenéis que abrir una botella sin abridor. Proponed 3 métodos seguros y convincentes. El presentador decide.', '-', 60, 1, 4],
  ['Adivinanza', 'ingenio', '¿Qué es lo que cuanto más le quitas, más grande es?', '-', 45, 1, 3, 'Un agujero'],
  ['Más rápido que el ordenador', 'ingenio', 'Si 5 máquinas tardan 5 minutos en hacer 5 vasos, ¿cuánto tardan 100 máquinas en hacer 100 vasos?', '-', 60, 2, 4, '5 minutos'],
  ['Hermanos', 'ingenio', 'Ana tiene 4 hermanos. Cada hermano tiene una hermana. ¿Cuántos hijos hay en total?', '-', 45, 1, 3, '5 (Ana es la única hermana)'],
  // Absurdas
  ['Prohibido decir "sí"', 'absurdas', 'Un jugador habla 30 segundos respondiendo preguntas del presentador sin decir "sí" ni "no".', '-', 30, 2, 5],
  ['Declaración de amor', 'absurdas', 'Haced una declaración de amor apasionada a un objeto que elija el equipo rival.', '-', 45, 1, 4],
  ['Solo preguntas', 'absurdas', 'Dos jugadores mantienen una conversación de 45 segundos usando únicamente preguntas. Si alguien responde sin pregunta, fallan.', '-', 45, 2, 5],
  ['Triple imitación', 'absurdas', 'Un jugador imita a tres personas del grupo seguidas. El resto de equipos debe adivinar al menos dos.', '-', 60, 2, 5],
  ['Haz reír al rival', 'absurdas', 'Tenéis 45 segundos para que alguien del equipo rival se ría. Sin tocar.', '-', 45, 2, 5],
  ['Poema de Nochevieja', 'absurdas', 'Improvisad un poema de 4 versos que rime y mencione a tres personas del grupo.', '-', 60, 1, 4],
  ['El camarero', 'absurdas', 'Recorred la sala con una bandeja con un vaso lleno de agua en la cabeza.', 'Bandeja, vaso con agua', 60, 2, 5],
  ['Coreografía exprés', 'absurdas', 'Inventad y bailad una coreografía de 20 segundos con la canción que elija el presentador.', 'Música', 90, 1, 4],
  ['Voz de pito', 'absurdas', 'Explicad cómo se hace una tortilla de patatas hablando como un dibujo animado durante 30 segundos.', '-', 30, 1, 3],
];

/** Plantillas de la gymkana personalizada (el presentador las adapta a vuestras historias) */
const GYM_PERSONAL: G[] = [
  ['El objeto de la historia', 'personalizada', 'Encontrad en la casa un objeto relacionado con la anécdota que lea el presentador y explicad la relación.', 'Objetos escondidos', 120, 2, 6],
  ['¿Quién fue?', 'personalizada', 'El presentador cuenta una anécdota sin nombres. Descubrid quién la protagonizó.', '-', 60, 1, 5],
  ['La noche de…', 'personalizada', 'Resolved el acertijo basado en una noche concreta del grupo: dónde fue, quién estaba y cómo acabó.', 'Pistas escritas', 120, 3, 8],
  ['Reconstrucción de los hechos', 'personalizada', 'Ordenad cronológicamente 6 tarjetas con los acontecimientos de una fiesta mítica.', '6 tarjetas con hechos', 120, 2, 6],
  ['Foto antigua', 'personalizada', 'Reconoced a la persona de una foto antigua y decid dónde se hizo.', 'Una foto antigua', 60, 1, 5],
  ['La pista escondida', 'personalizada', 'Hay una pista escondida en la habitación que indique el presentador. Encontradla y leedla en voz alta.', 'Pista escondida', 180, 2, 6],
  ['Palabra secreta', 'personalizada', 'Cada prueba superada revela una letra. Adivinad la palabra secreta antes que nadie.', '-', 60, 3, 10],
  ['El mensaje del pasado', 'personalizada', 'Leed un mensaje real (anónimo) del grupo y adivinad quién lo escribió y a quién.', 'Captura de mensaje', 60, 2, 5],
  ['Recrea la foto', 'personalizada', 'Recread lo más fielmente posible una foto mítica del grupo. El público puntúa.', 'Foto original', 120, 2, 6],
  ['Interrogatorio', 'personalizada', 'El presentador hace 5 preguntas sobre un viaje del grupo. Hay que acertar 4.', 'Preguntas preparadas', 90, 2, 6],
];

export function seedGymTests(makeId: () => string): GymTest[] {
  return [...GYM, ...GYM_PERSONAL].map(([name, category, instructions, materials, seconds, difficulty, points, solution]) => ({
    id: makeId(), name, category, instructions, materials, seconds, difficulty, points, solution: solution ?? '', enabled: true,
  }));
}

// ------------------------------------------------------------------
// EL GRAN DESAFÍO
// ------------------------------------------------------------------
type Q = [type: QuizQuestion['type'], category: string, question: string, options: string[], correct: number, answer: string, unit?: string];

const QUIZ: Q[] = [
  ['opciones', 'Cultura general', '¿Cuántas uvas se comen en Nochevieja en España?', ['10', '12', '13', '24'], 1, ''],
  ['opciones', 'Cultura general', '¿Qué gas forma la mayor parte del aire que respiramos?', ['Oxígeno', 'Nitrógeno', 'Dióxido de carbono', 'Argón'], 1, ''],
  ['opciones', 'Cultura general', '¿Cuál es el hueso más largo del cuerpo humano?', ['Húmero', 'Tibia', 'Fémur', 'Radio'], 2, ''],
  ['opciones', 'Cultura general', '¿Cuántos lados tiene un hexágono?', ['5', '6', '7', '8'], 1, ''],
  ['opciones', 'Música', '¿Qué grupo cantaba "Bohemian Rhapsody"?', ['The Beatles', 'Queen', 'ABBA', 'Rolling Stones'], 1, ''],
  ['opciones', 'Música', '¿De qué país es el grupo ABBA?', ['Noruega', 'Dinamarca', 'Suecia', 'Finlandia'], 2, ''],
  ['opciones', 'Música', '¿Cuántas cuerdas tiene una guitarra española estándar?', ['4', '5', '6', '7'], 2, ''],
  ['opciones', 'Cine', '¿Qué película ganó el Óscar a mejor película en 1998 con un barco hundiéndose?', ['Titanic', 'Poseidón', 'Waterworld', 'Master and Commander'], 0, ''],
  ['opciones', 'Cine', '¿Cómo se llama el muñeco vaquero de Toy Story?', ['Buzz', 'Woody', 'Jessie', 'Andy'], 1, ''],
  ['opciones', 'Cine', '¿Quién dirigió "Mujeres al borde de un ataque de nervios"?', ['Amenábar', 'Almodóvar', 'Berlanga', 'Bayona'], 1, ''],
  ['opciones', 'Deportes', '¿Cuántos jugadores tiene un equipo de baloncesto en pista?', ['5', '6', '7', '11'], 0, ''],
  ['opciones', 'Deportes', '¿En qué ciudad se celebraron los Juegos Olímpicos de 1992?', ['Madrid', 'Sevilla', 'Barcelona', 'Atlanta'], 2, ''],
  ['opciones', 'Deportes', '¿Cada cuántos años se celebra el Mundial de fútbol?', ['2', '3', '4', '5'], 2, ''],
  ['opciones', 'Geografía', '¿Cuál es el río más largo de España?', ['Ebro', 'Tajo', 'Duero', 'Guadalquivir'], 1, ''],
  ['opciones', 'Geografía', '¿Cuál es la capital de Australia?', ['Sídney', 'Melbourne', 'Canberra', 'Perth'], 2, ''],
  ['opciones', 'Geografía', '¿Qué país tiene forma de bota?', ['Grecia', 'Italia', 'Portugal', 'Chile'], 1, ''],
  ['opciones', 'Historia', '¿En qué año llegó Colón a América?', ['1452', '1492', '1512', '1592'], 1, ''],
  ['opciones', 'Historia', '¿Qué civilización construyó Machu Picchu?', ['Azteca', 'Maya', 'Inca', 'Olmeca'], 2, ''],
  ['opciones', 'Historia', '¿En qué año cayó el Muro de Berlín?', ['1985', '1989', '1991', '1993'], 1, ''],
  ['opciones', 'Curiosidades', '¿Cuántos corazones tiene un pulpo?', ['1', '2', '3', '4'], 2, ''],
  ['opciones', 'Curiosidades', '¿Qué animal es el más rápido del mundo en picado?', ['Guepardo', 'Halcón peregrino', 'Águila real', 'Pez vela'], 1, ''],
  ['opciones', 'Curiosidades', '¿De qué color es la sangre de un pulpo?', ['Roja', 'Verde', 'Azul', 'Negra'], 2, ''],
  ['estimacion', 'Geografía', '¿Cuántos metros mide el Everest?', [], 0, '8849', 'm'],
  ['estimacion', 'Historia', '¿En qué año se inauguró la Torre Eiffel?', [], 0, '1889', ''],
  ['estimacion', 'Curiosidades', '¿Cuántas teclas tiene un piano de cola estándar?', [], 0, '88', 'teclas'],
  ['estimacion', 'Curiosidades', '¿Cuántos kilómetros hay de Madrid a Barcelona en línea recta (aprox.)?', [], 0, '505', 'km'],
  ['estimacion', 'Cultura general', '¿Cuántos huesos tiene el cuerpo humano adulto?', [], 0, '206', 'huesos'],
  ['estimacion', 'Deportes', '¿Cuántos metros mide una maratón? (en metros)', [], 0, '42195', 'm'],
  ['estimacion', 'Cine', '¿En qué año se estrenó la primera película de Harry Potter?', [], 0, '2001', ''],
  ['estimacion', 'Geografía', '¿Cuántos países hay en la Unión Europea?', [], 0, '27', 'países'],
  ['rapida', 'Cultura general', '¿Cuál es el planeta más grande del sistema solar?', [], 0, 'Júpiter'],
  ['rapida', 'Música', '¿Quién canta "Despacito" junto a Daddy Yankee?', [], 0, 'Luis Fonsi'],
  ['rapida', 'Cine', '¿Cómo se llama el león protagonista de "El Rey León"?', [], 0, 'Simba'],
  ['rapida', 'Deportes', '¿En qué deporte destaca Rafa Nadal?', [], 0, 'Tenis'],
  ['rapida', 'Geografía', '¿Cuál es la capital de Portugal?', [], 0, 'Lisboa'],
  ['rapida', 'Historia', '¿Qué emperador francés fue derrotado en Waterloo?', [], 0, 'Napoleón'],
  ['rapida', 'Curiosidades', '¿Qué fruta se asocia con Isaac Newton y la gravedad?', [], 0, 'Manzana'],
  ['rapida', 'Cultura general', '¿Cuál es el símbolo químico del oro?', [], 0, 'Au'],
  ['rapida', 'Música', '¿Qué instrumento tocaba Paco de Lucía?', [], 0, 'Guitarra'],
  ['rapida', 'Cine', '¿Cuál es el nombre del mago de "El Señor de los Anillos" que dice "No puedes pasar"?', [], 0, 'Gandalf'],
  ['opciones', 'Fiestas', '¿Desde qué edificio se retransmiten las campanadas en la Puerta del Sol?', ['Ayuntamiento', 'Real Casa de Correos', 'Palacio Real', 'Congreso'], 1, ''],
  ['opciones', 'Fiestas', '¿En qué país es tradición comer lentejas en Nochevieja para atraer dinero?', ['Italia', 'Francia', 'Alemania', 'Suecia'], 0, ''],
  ['estimacion', 'Cultura general', '¿Cuántos días tiene un año bisiesto?', [], 0, '366', 'días'],
  ['rapida', 'Fiestas', '¿De qué color es la ropa interior que da suerte en Nochevieja según la tradición?', [], 0, 'Roja'],
];

export function seedQuiz(makeId: () => string): QuizQuestion[] {
  return QUIZ.map(([type, category, question, options, correct, answer, unit]) => ({
    id: makeId(), type, category, question, options, correct, answer, unit: unit ?? '',
  }));
}

export const QUIZ_CATEGORIES = ['Cultura general', 'Música', 'Cine', 'Deportes', 'Geografía', 'Historia', 'Curiosidades', 'Fiestas', 'Nuestro grupo'];

// ------------------------------------------------------------------
// MÍMICA Y TABÚ
// ------------------------------------------------------------------
type W = [word: string, category: string, taboo: string[], difficulty: 1 | 2 | 3];

const WORDS: W[] = [
  ['Titanic', 'Películas', ['barco', 'hielo', 'hundir', 'Leonardo'], 1],
  ['El Rey León', 'Películas', ['Simba', 'Disney', 'animal', 'selva'], 1],
  ['Torrente', 'Películas', ['Santiago Segura', 'policía', 'gordo', 'Atleti'], 2],
  ['Harry Potter', 'Películas', ['mago', 'gafas', 'Hogwarts', 'varita'], 1],
  ['Jurassic Park', 'Películas', ['dinosaurio', 'parque', 'isla', 'T-Rex'], 1],
  ['Tiburón', 'Películas', ['mar', 'pez', 'dientes', 'playa'], 1],
  ['Ocho apellidos vascos', 'Películas', ['País Vasco', 'Sevilla', 'boda', 'comedia'], 2],
  ['Matrix', 'Películas', ['Neo', 'pastilla', 'realidad', 'Keanu'], 2],
  ['Frozen', 'Películas', ['hielo', 'Elsa', 'princesa', 'Let it go'], 1],
  ['Regreso al futuro', 'Películas', ['DeLorean', 'tiempo', 'Marty', 'coche'], 2],
  ['La Casa de Papel', 'Series', ['atraco', 'Profesor', 'Dalí', 'máscara'], 1],
  ['Friends', 'Series', ['amigos', 'Central Perk', 'Ross', 'Nueva York'], 1],
  ['Los Simpson', 'Series', ['amarillo', 'Homer', 'Bart', 'dibujos'], 1],
  ['Juego de Tronos', 'Series', ['dragón', 'trono', 'invierno', 'Stark'], 2],
  ['Aquí no hay quien viva', 'Series', ['comunidad', 'vecinos', 'portero', 'Desengaño'], 2],
  ['Stranger Things', 'Series', ['niños', 'Once', 'demogorgon', 'años ochenta'], 2],
  ['Breaking Bad', 'Series', ['química', 'Walter', 'droga', 'profesor'], 3],
  ['Cuéntame', 'Series', ['Alcántara', 'familia', 'Imanol', 'Transición'], 2],
  ['Shakira', 'Personajes', ['Colombia', 'cantante', 'Piqué', 'caderas'], 1],
  ['Cristóbal Colón', 'Personajes', ['América', 'carabela', '1492', 'descubrir'], 1],
  ['Papá Noel', 'Personajes', ['Navidad', 'regalos', 'renos', 'barba'], 1],
  ['Einstein', 'Personajes', ['relatividad', 'científico', 'pelo', 'física'], 2],
  ['Mr. Bean', 'Personajes', ['inglés', 'osito', 'Mini', 'muecas'], 1],
  ['Spiderman', 'Personajes', ['araña', 'telaraña', 'Peter Parker', 'Marvel'], 1],
  ['Cleopatra', 'Personajes', ['Egipto', 'reina', 'faraón', 'Marco Antonio'], 2],
  ['Michael Jackson', 'Personajes', ['Thriller', 'moonwalk', 'pop', 'guante'], 1],
  ['Dalí', 'Personajes', ['bigote', 'pintor', 'surrealismo', 'relojes'], 2],
  ['Chiquito de la Calzada', 'Personajes', ['fistro', 'humor', 'Málaga', 'pecador'], 2],
  ['Paraguas', 'Objetos', ['lluvia', 'mojar', 'abrir', 'agua'], 1],
  ['Tostadora', 'Objetos', ['pan', 'desayuno', 'calentar', 'cocina'], 1],
  ['Mando a distancia', 'Objetos', ['televisión', 'botón', 'sofá', 'canal'], 1],
  ['Patinete', 'Objetos', ['ruedas', 'eléctrico', 'calle', 'manillar'], 1],
  ['Ventilador', 'Objetos', ['aire', 'calor', 'aspas', 'verano'], 1],
  ['Cepillo de dientes', 'Objetos', ['boca', 'pasta', 'limpiar', 'baño'], 1],
  ['Gafas de sol', 'Objetos', ['ojos', 'verano', 'playa', 'cristales'], 1],
  ['Brújula', 'Objetos', ['norte', 'orientar', 'aguja', 'mapa'], 2],
  ['Cafetera', 'Objetos', ['café', 'mañana', 'cocina', 'italiana'], 1],
  ['Árbol de Navidad', 'Objetos', ['bolas', 'luces', 'abeto', 'estrella'], 1],
  ['Perder el último metro', 'Situaciones', ['tren', 'noche', 'andar', 'transporte'], 2],
  ['Atragantarse con las uvas', 'Situaciones', ['campanadas', 'Nochevieja', 'tos', 'doce'], 2],
  ['Quedarse dormido en una boda', 'Situaciones', ['novios', 'iglesia', 'sueño', 'ceremonia'], 2],
  ['Primera cita desastrosa', 'Situaciones', ['ligar', 'cena', 'nervios', 'pareja'], 2],
  ['Hacer cola en la discoteca', 'Situaciones', ['portero', 'esperar', 'entrada', 'noche'], 2],
  ['Mandar un audio al grupo equivocado', 'Situaciones', ['WhatsApp', 'móvil', 'mensaje', 'vergüenza'], 3],
  ['Quedarse encerrado en el ascensor', 'Situaciones', ['botón', 'atrapado', 'piso', 'subir'], 2],
  ['Bailar en una boda', 'Situaciones', ['novios', 'música', 'baile', 'fiesta'], 1],
  ['Resaca de Año Nuevo', 'Situaciones', ['dolor', 'cabeza', 'alcohol', 'despertar'], 2],
  ['Montar un mueble de Ikea', 'Situaciones', ['instrucciones', 'tornillo', 'sueco', 'llave'], 2],
  ['Hasta luego, Lucas', 'Frases míticas', ['adiós', 'Lucas', 'chao', 'despedida'], 2],
  ['Te lo juro por Snoopy', 'Frases míticas', ['jurar', 'Snoopy', 'perro', 'promesa'], 2],
  ['Que la fuerza te acompañe', 'Frases míticas', ['Star Wars', 'fuerza', 'Jedi', 'galaxia'], 2],
  ['Hasta el infinito y más allá', 'Frases míticas', ['Buzz', 'Toy Story', 'espacio', 'infinito'], 1],
  ['Houston, tenemos un problema', 'Frases míticas', ['NASA', 'Apolo', 'espacio', 'problema'], 2],
  ['Sobrevivir a una cena familiar', 'Situaciones', ['familia', 'Navidad', 'cuñado', 'política'], 2],
  ['Montaña rusa', 'Objetos', ['parque', 'atracción', 'vagón', 'vértigo'], 1],
  ['Karaoke', 'Situaciones', ['cantar', 'micrófono', 'letra', 'bar'], 1],
  ['Selfie', 'Objetos', ['foto', 'móvil', 'cara', 'Instagram'], 1],
  ['Fuegos artificiales', 'Objetos', ['cielo', 'explosión', 'colores', 'pólvora'], 1],
  ['Cotillón', 'Situaciones', ['fiesta', 'Nochevieja', 'matasuegras', 'gorrito'], 2],
  ['Atasco', 'Situaciones', ['coches', 'tráfico', 'carretera', 'pitar'], 1],
];

export function seedWords(makeId: () => string): Word[] {
  return WORDS.map(([word, category, taboo, difficulty]) => ({ id: makeId(), word, category, taboo, difficulty }));
}

export const WORD_CATEGORIES = ['Películas', 'Series', 'Personajes', 'Objetos', 'Situaciones', 'Personas del grupo', 'Bromas internas', 'Frases míticas'];

// ------------------------------------------------------------------
// EL JUICIO DE LOS AMIGOS
// ------------------------------------------------------------------
const ACCUSATIONS = [
  '¿Quién es más probable que acabe detenido?',
  '¿Quién ha mentido más para ligar?',
  '¿Quién sería el peor compañero de piso?',
  '¿Quién desaparecería primero en una isla desierta?',
  '¿Quién tiene más posibilidades de hacerse famoso por algo ridículo?',
  '¿Quién sería capaz de llegar tarde a su propia boda?',
  '¿Quién se gastaría el premio de la lotería en una semana?',
  '¿Quién lloraría viendo un anuncio de turrones?',
  '¿Quién sobreviviría menos en una película de terror?',
  '¿Quién mandaría un audio de 7 minutos para decir que sí?',
  '¿Quién es más probable que acabe viviendo en el pueblo con 15 gatos?',
  '¿Quién se perdería con el GPS puesto?',
  '¿Quién sería el primero en abandonar un reality?',
  '¿Quién tiene el historial de búsquedas más vergonzoso?',
  '¿Quién se quedaría dormido en las campanadas?',
  '¿Quién se haría influencer a los 50?',
  '¿Quién confundiría a su pareja con otra persona en la discoteca?',
  '¿Quién se presentaría a alcalde de su pueblo?',
  '¿Quién se pediría lo más caro de la carta cuando invita otro?',
  '¿Quién acabaría casado en Las Vegas sin recordarlo?',
  '¿Quién tiene más probabilidades de salir en el telediario?',
  '¿Quién sería el peor conductor de autobús?',
  '¿Quién es el que más tarda en contestar al grupo de WhatsApp?',
  '¿Quién robaría la última croqueta sin remordimientos?',
  '¿Quién se tatuaría el nombre de alguien a la semana de conocerle?',
  '¿Quién sería el primero en morir en un apocalipsis zombi?',
  '¿Quién ha dicho más veces "esta noche no salgo" y ha acabado a las 7?',
  '¿Quién se comería las uvas antes de tiempo?',
  '¿Quién sería el mejor espía (porque nadie sospecharía)?',
  '¿Quién pediría el libro de reclamaciones en una boda?',
];

export function seedAccusations(makeId: () => string): Accusation[] {
  return ACCUSATIONS.map((text) => ({ id: makeId(), text }));
}

export const EXAMPLE_PHRASES: Omit<Phrase, 'id'>[] = [
  { text: 'Hasta el infinito… ¡y más allá!', author: 'Buzz Lightyear', context: 'Ejemplo: borra y añade las vuestras' },
  { text: 'Que la fuerza te acompañe.', author: 'Obi-Wan Kenobi', context: 'Ejemplo: borra y añade las vuestras' },
];
