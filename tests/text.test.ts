import { describe, expect, it } from 'vitest';
import { ALPHABET, answersMatch, normalize, validateQuestion, validateRosco } from '@/lib/text';
import { DEMO_ROSCO } from '@/lib/seeds';

describe('texto y rosco', () => {
  it('el abecedario tiene 27 letras e incluye la Ñ', () => {
    expect(ALPHABET).toHaveLength(27);
    expect(ALPHABET).toContain('Ñ');
  });

  it('normaliza quitando tildes pero conservando la ñ', () => {
    expect(normalize('Árbol  Ñandú!')).toBe('arbol ñandu');
    expect(normalize('PINGÜINO')).toBe('pinguino');
  });

  it('valida que la respuesta empieza por / contiene la letra', () => {
    expect(validateQuestion({ letter: 'A', mode: 'empieza', definition: 'Capital de Grecia', answer: 'Atenas' })).toEqual([]);
    expect(validateQuestion({ letter: 'B', mode: 'empieza', definition: 'Capital de Grecia', answer: 'Atenas' })[0].level).toBe('error');
    expect(validateQuestion({ letter: 'Ñ', mode: 'contiene', definition: 'Periodo de doce meses', answer: 'Año' })).toEqual([]);
    // N no es Ñ
    expect(validateQuestion({ letter: 'Ñ', mode: 'empieza', definition: 'Última noche del año', answer: 'Nochevieja' }).some((i) => i.level === 'error')).toBe(true);
  });

  it('detecta definiciones que contienen la respuesta', () => {
    const issues = validateQuestion({ letter: 'S', mode: 'empieza', definition: 'El sol que nos alumbra', answer: 'Sol' });
    expect(issues.some((i) => i.message.includes('contiene la propia respuesta'))).toBe(true);
  });

  it('el rosco de demostración es válido y completo', () => {
    const issues = validateRosco(DEMO_ROSCO);
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
    expect(new Set(DEMO_ROSCO.map((q) => q.letter)).size).toBe(27);
  });

  it('compara respuestas con tolerancia', () => {
    expect(answersMatch('turron', 'Turrón')).toBe(true);
    expect(answersMatch('el reloj', 'Reloj')).toBe(true);
    expect(answersMatch('Nochevija', 'Nochevieja')).toBe(true);
    expect(answersMatch('Sol', 'Sal')).toBe(false);
  });
});
