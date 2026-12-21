import type { CardType } from './types';

export const CARD_DEFS: Record<CardType, { name: string; icon: string; color: string; description: string }> = {
  doble: { name: 'DOBLE PUNTOS', icon: '✖️2', color: '#facc15', description: 'Duplica los puntos del equipo en la prueba actual.' },
  robo: { name: 'ROBO', icon: '🦹', color: '#f43f5e', description: 'Roba puntos a otro equipo.' },
  rebote: { name: 'REBOTE', icon: '🛡️', color: '#38bdf8', description: 'Si fallas, el otro equipo no puede rebotar tu pregunta.' },
  revancha: { name: 'REVANCHA', icon: '🔁', color: '#a78bfa', description: 'Permite repetir una prueba.' },
  sabotaje: { name: 'SABOTAJE', icon: '💣', color: '#fb923c', description: 'Añade una dificultad a otro equipo.' },
  comodin: { name: 'COMODÍN', icon: '🃏', color: '#4ade80', description: 'Permite pedir una pista.' },
  apuesta: { name: 'APUESTA', icon: '🎲', color: '#e879f9', description: 'Arriesga puntos: si ganas la prueba los duplicas, si pierdes los pierdes.' },
};

export const CARD_TYPES = Object.keys(CARD_DEFS) as CardType[];

export const SABOTAGES = [
  'Responderán con una mano en la cabeza',
  'El portavoz debe hablar con acento andaluz exagerado',
  'Tendrán 10 segundos menos',
  'Un miembro del equipo rival elige quién responde',
  'Deben responder cantando',
  'Tienen que hacer la prueba a la pata coja',
  'Solo puede hablar el jugador más joven',
  'Deben responder con los ojos cerrados',
];
