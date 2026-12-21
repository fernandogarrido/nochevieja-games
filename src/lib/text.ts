import type { RoscoQuestion } from './types';

/** Abecedario español de 27 letras, incluida la Ñ */
export const ALPHABET = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'Ñ',
  'O', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
] as const;

/**
 * Normaliza para comparar respuestas: minúsculas, sin tildes ni diéresis,
 * sin signos, conservando la Ñ (que es una letra distinta de la N).
 */
export function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0000/g, 'ñ')
    .replace(/[^a-z0-9ñ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function letterKey(letter: string): string {
  return normalize(letter).replace(/ /g, '');
}

export interface RoscoIssue {
  letter: string;
  level: 'error' | 'warning';
  message: string;
}

/** Comprueba que una pregunta corresponde a su letra y tiene sentido. */
export function validateQuestion(q: RoscoQuestion): RoscoIssue[] {
  const issues: RoscoIssue[] = [];
  const L = letterKey(q.letter);
  const ans = normalize(q.answer);
  if (!q.definition.trim()) issues.push({ letter: q.letter, level: 'error', message: 'Falta la definición' });
  if (!ans) {
    issues.push({ letter: q.letter, level: 'error', message: 'Falta la respuesta' });
    return issues;
  }
  const compact = ans.replace(/ /g, '');
  if (q.mode === 'empieza') {
    if (!compact.startsWith(L)) {
      issues.push({ letter: q.letter, level: 'error', message: `"${q.answer}" no empieza por ${q.letter}` });
    }
  } else if (!compact.includes(L)) {
    issues.push({ letter: q.letter, level: 'error', message: `"${q.answer}" no contiene la ${q.letter}` });
  }
  if (q.mode === 'contiene' && compact.startsWith(L)) {
    issues.push({ letter: q.letter, level: 'warning', message: `"${q.answer}" empieza por ${q.letter}: mejor usar "Empieza por"` });
  }
  const def = normalize(q.definition);
  if (ans.length > 2 && def.split(' ').includes(ans)) {
    issues.push({ letter: q.letter, level: 'error', message: 'La definición contiene la propia respuesta' });
  }
  if (q.definition.trim().length < 8) {
    issues.push({ letter: q.letter, level: 'warning', message: 'Definición muy corta' });
  }
  return issues;
}

export function validateRosco(questions: RoscoQuestion[]): RoscoIssue[] {
  const issues: RoscoIssue[] = [];
  const seen = new Set<string>();
  for (const q of questions) {
    if (seen.has(q.letter)) issues.push({ letter: q.letter, level: 'error', message: 'Letra repetida' });
    seen.add(q.letter);
    issues.push(...validateQuestion(q));
  }
  for (const l of ALPHABET) {
    if (!seen.has(l)) issues.push({ letter: l, level: 'warning', message: 'Letra sin pregunta (se saltará)' });
  }
  return issues;
}

/** Comparación tolerante de una respuesta dada con la correcta (tildes, mayúsculas, artículos, 1 errata). */
export function answersMatch(given: string, expected: string): boolean {
  const strip = (s: string) =>
    normalize(s)
      .replace(/^(el|la|los|las|un|una|unos|unas) /, '')
      .replace(/ /g, '');
  const a = strip(given);
  const b = strip(expected);
  if (!a || !b) return false;
  if (a === b) return true;
  if (b.length >= 5 && levenshtein(a, b) <= 1) return true;
  return false;
}

export function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return dp[a.length][b.length];
}

export function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickRandom<T>(arr: T[], rnd: () => number = Math.random): T | undefined {
  if (!arr.length) return undefined;
  return arr[Math.floor(rnd() * arr.length)];
}

export function uid(len = 10): string {
  const chars = 'abcdefghijkmnpqrstuvwxyz23456789';
  let out = '';
  const bytes = new Uint8Array(len);
  globalThis.crypto.getRandomValues(bytes);
  for (let i = 0; i < len; i++) out += chars[bytes[i] % chars.length];
  return out;
}
