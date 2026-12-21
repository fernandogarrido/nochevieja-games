import type { GameKey } from './types';

export interface GameMeta {
  key: GameKey;
  name: string;
  tagline: string;
  icon: string;
  gradient: string;
  defaultPoints: number;
  defaultSeconds: number;
  rules: string[];
}

export const GAMES: Record<GameKey, GameMeta> = {
  rosco: {
    key: 'rosco', name: 'El Rosco de los Amigos', tagline: 'De la A a la Z… pasando por la Ñ', icon: '🔤',
    gradient: 'from-sky-500 via-blue-600 to-indigo-700', defaultPoints: 1, defaultSeconds: 150,
    rules: ['Cada equipo tiene su rosco y su tiempo', 'Acierto suma, fallo pasa el turno', 'Pasapalabra para la letra y pasa el turno', 'Si fallas, los demás pueden rebotar'],
  },
  'quien-dijo': {
    key: 'quien-dijo', name: '¿Quién dijo eso?', tagline: 'Frases que nunca debieron decirse', icon: '💬',
    gradient: 'from-fuchsia-500 via-pink-600 to-rose-700', defaultPoints: 3, defaultSeconds: 30,
    rules: ['Aparece una frase mítica', 'Cada equipo apuesta por un autor', 'El presentador revela la verdad'],
  },
  juicio: {
    key: 'juicio', name: 'El Juicio de los Amigos', tagline: 'Se abre la sesión… nadie es inocente', icon: '⚖️',
    gradient: 'from-amber-500 via-orange-600 to-red-700', defaultPoints: 3, defaultSeconds: 45,
    rules: ['Se lee la acusación', 'Los equipos deliberan y señalan a alguien', 'Se revela el veredicto (o la votación popular)', 'Acertar el veredicto da puntos'],
  },
  'no-te-rias': {
    key: 'no-te-rias', name: 'NO TE RÍAS', tagline: 'Agua en la boca y cara de póker', icon: '😐',
    gradient: 'from-cyan-400 via-teal-500 to-emerald-700', defaultPoints: 2, defaultSeconds: 60,
    rules: ['Los concursantes se sientan juntos (con agua en la boca o sin ella)', 'Se reproducen vídeos', 'Quien se ría o escupa queda eliminado', 'Cada superviviente suma puntos'],
  },
  gymkana: {
    key: 'gymkana', name: 'Gymkana: Expediente Secreto', tagline: 'Pruebas encadenadas, pistas y caos', icon: '🕵️',
    gradient: 'from-lime-400 via-green-600 to-emerald-800', defaultPoints: 5, defaultSeconds: 90,
    rules: ['Las pruebas se encadenan', 'El presentador aprueba o rechaza', 'Cada prueba superada puede revelar una letra de la palabra secreta'],
  },
  'quien-es': {
    key: 'quien-es', name: '¿Quién es ese?', tagline: 'Antes de ser lo que somos', icon: '📸',
    gradient: 'from-violet-500 via-purple-600 to-indigo-800', defaultPoints: 3, defaultSeconds: 30,
    rules: ['Aparece una foto (a veces solo un trozo)', 'Adivina quién es, qué edad tenía o de qué año es', 'Gana el que acierte o más se acerque'],
  },
  mimica: {
    key: 'mimica', name: 'Mímica y Tabú', tagline: 'Sin hablar… o sin decir lo que quieres decir', icon: '🎭',
    gradient: 'from-yellow-400 via-amber-500 to-orange-700', defaultPoints: 1, defaultSeconds: 60,
    rules: ['Un jugador explica, su equipo adivina', 'Mímica, Tabú, Dibujo o Explicar', 'Cada palabra acertada suma', 'Decir una palabra prohibida penaliza'],
  },
  desafio: {
    key: 'desafio', name: 'El Gran Desafío', tagline: 'Preguntas rápidas, nervios lentos', icon: '⚡',
    gradient: 'from-rose-500 via-red-600 to-purple-800', defaultPoints: 2, defaultSeconds: 20,
    rules: ['Preguntas de opciones, estimación y respuesta rápida', 'Los tres equipos responden a la vez', 'En estimación gana el más cercano'],
  },
};

export const GAME_KEYS = Object.keys(GAMES) as GameKey[];

export const TEAM_COLORS = ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#ec4899', '#14b8a6'];
export const TEAM_AVATARS = ['🦊', '🐙', '🦄', '🐯', '🦖', '🐧', '🦉', '🐝', '🍾', '🎆', '👑', '🔥'];
