import type { QuizType } from '@/lib/types';
import { answersMatch, pickRandom } from '@/lib/text';
import { GameError, str, teamExists, type GameLogic } from '../types';

export interface DesafioState {
  categories: string[];
  types: QuizType[];
  tiebreak: boolean;
  phase: 'idle' | 'asking' | 'revealed';
  question: { id: string; type: QuizType; category: string; question: string; options: string[]; correct: number; answer: string; unit: string; source: 'banco' | 'secreta' } | null;
  answers: Record<string, string>;
  marks: Record<string, boolean>;
  winners: string[];
  used: string[];
  round: number;
}

function parseNum(v: string): number | null {
  const n = Number(v.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, ''));
  return Number.isFinite(n) && v.trim() !== '' ? n : null;
}

export const desafioLogic: GameLogic<DesafioState> = {
  init() {
    return { categories: [], types: [], tiebreak: false, phase: 'idle', question: null, answers: {}, marks: {}, winners: [], used: [], round: 0 };
  },
  reduce(s, a, ctx) {
    const start = () => {
      s.phase = 'asking';
      s.answers = {};
      s.marks = {};
      s.winners = [];
      s.round++;
      ctx.fx('whoosh');
      ctx.timerSet(ctx.item.seconds || 20, s.tiebreak ? 'DESEMPATE' : 'Tiempo', false);
    };
    switch (a.type) {
      case 'config':
        if (Array.isArray(a.categories)) s.categories = (a.categories as unknown[]).map(String);
        if (Array.isArray(a.types)) s.types = (a.types as unknown[]).map(String).filter((t): t is QuizType => ['opciones', 'estimacion', 'rapida'].includes(t));
        if (a.tiebreak !== undefined) s.tiebreak = !!a.tiebreak;
        return;
      case 'next':
      case 'pick': {
        const bank = ctx.event.content.quiz;
        let q;
        if (a.type === 'pick') q = bank.find((x) => x.id === a.questionId);
        else {
          const forcedType = s.tiebreak ? 'estimacion' : str(a.qtype, 20);
          const filt = bank.filter((x) => (!s.categories.length || s.categories.includes(x.category)) && (forcedType ? x.type === forcedType : !s.types.length || s.types.includes(x.type)));
          q = pickRandom(filt.filter((x) => !s.used.includes(x.id)), ctx.rnd) ?? pickRandom(filt, ctx.rnd);
        }
        if (!q) throw new GameError('No hay preguntas con esos filtros');
        if (!s.used.includes(q.id)) s.used.push(q.id);
        s.question = { ...q, source: 'banco' };
        start();
        return;
      }
      case 'draw': {
        const c = ctx.draw(['pregunta']);
        if (!c) throw new GameError('No quedan preguntas secretas sobre el grupo');
        s.question = { id: c.id, type: 'rapida', category: 'Nuestro grupo', question: c.data.question, options: [], correct: 0, answer: c.data.answer, unit: '', source: 'secreta' };
        start();
        return;
      }
      case 'answer': {
        if (s.phase !== 'asking') throw new GameError('No se puede responder ahora');
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        const v = str(a.value, 80);
        if (v) s.answers[a.teamId] = v; else delete s.answers[a.teamId];
        return;
      }
      case 'mark': {
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        s.marks[a.teamId] = !!a.ok;
        return;
      }
      case 'reveal': {
        if (!s.question || s.phase !== 'asking') return;
        s.phase = 'revealed';
        ctx.timerPause();
        const q = s.question;
        const entries = Object.entries(s.answers);
        if (q.type === 'opciones') {
          s.winners = entries.filter(([, v]) => Number(v) === q.correct).map(([t]) => t);
        } else if (q.type === 'estimacion') {
          const target = parseNum(q.answer);
          const diffs = entries.map(([t, v]) => [t, parseNum(v)] as const).filter(([, n]) => n !== null && target !== null).map(([t, n]) => [t, Math.abs((n as number) - (target as number))] as const);
          if (diffs.length) {
            const best = Math.min(...diffs.map(([, d]) => d));
            s.winners = diffs.filter(([, d]) => d === best).map(([t]) => t);
          }
        } else {
          const teams = new Set([...Object.keys(s.answers), ...Object.keys(s.marks)]);
          s.winners = [...teams].filter((t) => (t in s.marks ? s.marks[t] : answersMatch(s.answers[t] ?? '', q.answer)));
        }
        for (const t of s.winners) ctx.award(t, s.tiebreak ? 1 : ctx.item.points, s.tiebreak ? 'Desempate' : `Gran Desafío: ${q.category}`, s.tiebreak ? 'tiebreak' : 'game');
        ctx.fx(s.winners.length ? 'correct' : 'wrong');
        return;
      }
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    const q = s.question;
    const revealed = s.phase === 'revealed';
    return {
      phase: s.phase,
      tiebreak: s.tiebreak,
      round: s.round,
      question: q ? { type: q.type, category: q.category, question: q.question, options: q.options, unit: q.unit, source: q.source, correct: revealed ? q.correct : null, answer: revealed ? q.answer : null } : null,
      answered: Object.keys(s.answers),
      answers: revealed ? s.answers : {},
      winners: s.winners,
    };
  },
};
