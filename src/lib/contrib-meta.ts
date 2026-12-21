import type { ContributionType } from './types';

export interface FieldDef {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'player' | 'letter' | 'photo';
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
  max?: number;
}

export interface ContribMeta {
  label: string;
  icon: string;
  description: string;
  usedIn: string;
  fields: FieldDef[];
}

const ROSCO_CATS = ['Anécdotas del grupo', 'Cultura general', 'Personajes', 'Fiestas', 'Frases míticas', 'Historias comprometidas', 'Lugares', 'Bromas internas'];

export const CONTRIB_TYPES: Record<ContributionType, ContribMeta> = {
  anecdota: {
    label: 'Anécdota del grupo', icon: '📖', usedIn: 'Gymkana personalizada y Mímica',
    description: 'Esa historia que siempre sale en las cenas.',
    fields: [
      { key: 'title', label: 'Título', type: 'text', required: true, placeholder: 'La noche del karaoke en Benidorm', max: 120 },
      { key: 'story', label: '¿Qué pasó?', type: 'textarea', required: true, max: 1500 },
      { key: 'protagonists', label: 'Protagonistas', type: 'text', placeholder: 'Nombres separados por comas', max: 200 },
      { key: 'when', label: '¿Cuándo / dónde?', type: 'text', max: 120 },
    ],
  },
  frase: {
    label: 'Frase mítica', icon: '💬', usedIn: '¿Quién dijo eso?',
    description: 'Mensajes absurdos, excusas memorables, frases fuera de contexto…',
    fields: [
      { key: 'text', label: 'La frase', type: 'textarea', required: true, max: 400 },
      { key: 'author', label: '¿Quién la dijo?', type: 'player', required: true },
      { key: 'context', label: 'Contexto (se muestra al revelar)', type: 'text', max: 200 },
    ],
  },
  rosco: {
    label: 'Pregunta para el rosco', icon: '🔤', usedIn: 'El Rosco de los Amigos',
    description: 'Una definición y su respuesta para una letra.',
    fields: [
      { key: 'letter', label: 'Letra', type: 'letter', required: true },
      { key: 'mode', label: 'Tipo', type: 'select', required: true, options: [{ value: 'empieza', label: 'Empieza por' }, { value: 'contiene', label: 'Contiene la' }] },
      { key: 'definition', label: 'Definición', type: 'textarea', required: true, max: 300 },
      { key: 'answer', label: 'Respuesta', type: 'text', required: true, max: 60 },
      { key: 'category', label: 'Categoría', type: 'select', options: ROSCO_CATS.map((c) => ({ value: c, label: c })) },
    ],
  },
  situacion: {
    label: 'Situación comprometida', icon: '😳', usedIn: 'El Juicio de los Amigos',
    description: 'Una pregunta tipo "¿Quién sería capaz de…?"',
    fields: [{ key: 'text', label: 'La situación', type: 'textarea', required: true, placeholder: '¿Quién sería capaz de…?', max: 300 }],
  },
  pregunta: {
    label: 'Pregunta sobre un amigo', icon: '❓', usedIn: 'El Gran Desafío',
    description: '¿Cuánto conocéis de verdad a vuestros amigos?',
    fields: [
      { key: 'question', label: 'Pregunta', type: 'textarea', required: true, placeholder: '¿Cuál fue el primer concierto de…?', max: 300 },
      { key: 'answer', label: 'Respuesta correcta', type: 'text', required: true, max: 120 },
      { key: 'about', label: '¿Sobre quién?', type: 'player' },
    ],
  },
  acusacion: {
    label: 'Acusación anónima', icon: '⚖️', usedIn: 'El Juicio de los Amigos',
    description: 'Señala sin que nadie sepa que has sido tú.',
    fields: [
      { key: 'text', label: 'La acusación', type: 'textarea', required: true, placeholder: '¿Quién ha…?', max: 300 },
      { key: 'accused', label: 'Tu veredicto (opcional, se usará como respuesta)', type: 'player' },
    ],
  },
  gymkana: {
    label: 'Idea para la gymkana', icon: '🕵️', usedIn: 'Gymkana: Expediente Secreto',
    description: 'Una prueba basada en algo nuestro.',
    fields: [
      { key: 'name', label: 'Nombre de la prueba', type: 'text', required: true, max: 120 },
      { key: 'instructions', label: 'Instrucciones', type: 'textarea', required: true, max: 1000 },
      { key: 'materials', label: 'Material necesario', type: 'text', max: 200 },
      { key: 'solution', label: 'Solución (si la hay)', type: 'text', max: 300 },
    ],
  },
  foto: {
    label: 'Fotografía', icon: '📸', usedIn: '¿Quién es ese?',
    description: 'Fotos de pequeños, antiguas o de situaciones del grupo.',
    fields: [
      { key: 'photo', label: 'Foto', type: 'photo', required: true },
      { key: 'kind', label: 'Tipo', type: 'select', required: true, options: [
        { value: 'peque', label: 'De pequeño/a' }, { value: 'antigua', label: 'Antigua' }, { value: 'grupo', label: 'Situación del grupo' }, { value: 'recortada', label: 'Para recortar' },
      ] },
      { key: 'who', label: '¿Quién sale?', type: 'player', required: true },
      { key: 'age', label: 'Edad que tenía', type: 'text', max: 20 },
      { key: 'year', label: 'Año de la foto', type: 'text', max: 20 },
      { key: 'anecdote', label: 'Anécdota relacionada', type: 'textarea', max: 500 },
    ],
  },
  reto: {
    label: 'Reto personalizado', icon: '🔥', usedIn: 'Gymkana: Expediente Secreto',
    description: 'Algo que alguien del grupo tenga que hacer sí o sí.',
    fields: [{ key: 'text', label: 'El reto', type: 'textarea', required: true, max: 500 }],
  },
};

export const CONTRIB_KEYS = Object.keys(CONTRIB_TYPES) as ContributionType[];

/** Qué tipos de aportación usa cada juego */
export const POOLS: Record<string, ContributionType[]> = {
  rosco: ['rosco'],
  'quien-dijo': ['frase'],
  juicio: ['acusacion', 'situacion'],
  'quien-es': ['foto'],
  gymkana: ['gymkana', 'reto', 'anecdota'],
  mimica: ['anecdota'],
  desafio: ['pregunta'],
};
