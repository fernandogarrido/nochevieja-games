import { describe, expect, it } from 'vitest';
import { seedGymTests, seedQuiz, seedWords, seedAccusations } from '@/lib/seeds';

let n = 0;
const id = () => `id${n++}`;

describe('contenido inicial', () => {
  it('hay al menos 40 pruebas de gymkana de retos en las 6 categorías', () => {
    const tests = seedGymTests(id).filter((t) => t.category !== 'personalizada');
    expect(tests.length).toBeGreaterThanOrEqual(40);
    expect(new Set(tests.map((t) => t.category))).toEqual(new Set(['habilidad', 'velocidad', 'memoria', 'interpretacion', 'ingenio', 'absurdas']));
    for (const t of tests) {
      expect(t.name && t.instructions && t.materials).toBeTruthy();
      expect(t.seconds).toBeGreaterThan(0);
      expect(t.points).toBeGreaterThan(0);
      expect([1, 2, 3]).toContain(t.difficulty);
    }
  });

  it('las preguntas de opciones tienen 4 opciones y un índice correcto válido', () => {
    for (const q of seedQuiz(id)) {
      if (q.type === 'opciones') {
        expect(q.options).toHaveLength(4);
        expect(q.correct).toBeGreaterThanOrEqual(0);
        expect(q.correct).toBeLessThan(4);
      } else {
        expect(q.answer).not.toBe('');
      }
      if (q.type === 'estimacion') expect(Number.isFinite(Number(q.answer))).toBe(true);
    }
  });

  it('palabras de tabú con palabras prohibidas y acusaciones', () => {
    expect(seedWords(id).every((w) => w.taboo.length >= 3)).toBe(true);
    expect(seedAccusations(id).length).toBeGreaterThanOrEqual(25);
  });
});
