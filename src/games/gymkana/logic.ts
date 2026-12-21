import type { GymCategory, GymTest } from '@/lib/types';
import { shuffle, uid } from '@/lib/text';
import { GameError, num, str, teamExists, teamName, type GameCtx, type GameLogic } from '../types';

export interface ChainTest {
  key: string;
  name: string;
  category: GymCategory | 'secreta';
  instructions: string;
  materials: string;
  seconds: number;
  difficulty: number;
  points: number;
  solution: string;
  source: 'banco' | 'secreta';
  teamId: string; // id de equipo o 'todos'
  status: 'pending' | 'active' | 'passed' | 'failed' | 'skipped';
  winner: string | null;
}

export interface GymState {
  mode: 'retos' | 'personalizada';
  phase: 'setup' | 'running' | 'finished';
  chain: ChainTest[];
  idx: number;
  secretWord: string;
  revealed: number;
  wordSolvedBy: string | null;
  showSolution: boolean;
}

function fromBank(t: GymTest, teamId: string): ChainTest {
  return {
    key: uid(8), name: t.name, category: t.category, instructions: t.instructions, materials: t.materials, seconds: t.seconds,
    difficulty: t.difficulty, points: t.points, solution: t.solution, source: 'banco', teamId, status: 'pending', winner: null,
  };
}

function assignTeam(ctx: GameCtx, rotation: string, i: number): string {
  if (rotation === 'todos') return 'todos';
  if (teamExists(ctx, rotation)) return rotation;
  const teams = ctx.event.teams;
  return teams.length ? teams[i % teams.length].id : 'todos';
}

function activate(s: GymState, idx: number, ctx: GameCtx) {
  const t = s.chain[idx];
  if (!t) throw new GameError('Prueba no encontrada');
  s.chain.forEach((c) => { if (c.status === 'active') c.status = 'pending'; });
  t.status = 'active';
  s.idx = idx;
  s.showSolution = false;
  ctx.timerSet(t.seconds, t.name);
  ctx.fx('whoosh');
}

export const gymkanaLogic: GameLogic<GymState> = {
  init() {
    return { mode: 'retos', phase: 'setup', chain: [], idx: -1, secretWord: '', revealed: 0, wordSolvedBy: null, showSolution: false };
  },
  reduce(s, a, ctx) {
    switch (a.type) {
      case 'build': {
        s.mode = a.mode === 'personalizada' ? 'personalizada' : 'retos';
        const rotation = str(a.rotation, 40) || 'rotar';
        const bank = ctx.event.content.gymTests.filter((t) => t.enabled);
        let tests: GymTest[];
        if (Array.isArray(a.testIds) && a.testIds.length) {
          tests = (a.testIds as unknown[]).map((id) => bank.find((t) => t.id === id)).filter((t): t is GymTest => !!t);
        } else {
          const cats = Array.isArray(a.categories) ? (a.categories as string[]) : [];
          const filtered = bank.filter((t) => (s.mode === 'personalizada' ? t.category === 'personalizada' : t.category !== 'personalizada') && (!cats.length || cats.includes(t.category)));
          tests = shuffle(filtered, ctx.rnd).slice(0, Math.max(1, Math.min(40, num(a.count, 6))));
        }
        s.chain = tests.map((t, i) => fromBank(t, assignTeam(ctx, rotation, i)));
        s.secretWord = str(a.secretWord, 30).toUpperCase().trim();
        s.revealed = 0;
        s.wordSolvedBy = null;
        s.idx = -1;
        s.phase = 'running';
        if (s.chain.length) activate(s, 0, ctx);
        return;
      }
      case 'add-test': {
        const t = ctx.event.content.gymTests.find((x) => x.id === a.testId);
        if (!t) throw new GameError('Prueba no encontrada');
        s.chain.push(fromBank(t, assignTeam(ctx, str(a.teamId, 40) || 'rotar', s.chain.length)));
        if (s.phase === 'setup') s.phase = 'running';
        return;
      }
      case 'add-secret': {
        const c = ctx.draw(['gymkana', 'reto', 'anecdota']);
        if (!c) throw new GameError('No quedan ideas secretas para la gymkana');
        const base = { key: uid(8), source: 'secreta' as const, teamId: assignTeam(ctx, str(a.teamId, 40) || 'rotar', s.chain.length), status: 'pending' as const, winner: null, seconds: ctx.item.seconds || 90, difficulty: 2, points: ctx.item.points || 5, category: 'secreta' as const };
        let test: ChainTest;
        if (c.type === 'gymkana') {
          test = { ...base, name: c.data.name, instructions: c.data.instructions, materials: c.data.materials ?? '', solution: c.data.solution ?? '' };
        } else if (c.type === 'reto') {
          test = { ...base, name: 'Reto secreto', instructions: c.data.text, materials: '', solution: '' };
        } else {
          test = {
            ...base, name: '¿Quién protagonizó esta historia?',
            instructions: `«${c.data.title}». ${c.data.story}${c.data.when ? ` (${c.data.when})` : ''}`,
            materials: '', solution: c.data.protagonists || 'El presentador decide',
          };
        }
        s.chain.push(test);
        if (s.phase === 'setup') s.phase = 'running';
        ctx.fx('card');
        return;
      }
      case 'remove': {
        const i = s.chain.findIndex((c) => c.key === a.key);
        if (i >= 0 && s.chain[i].status !== 'active') {
          s.chain.splice(i, 1);
          if (s.idx > i) s.idx--;
        }
        return;
      }
      case 'set-team': {
        const t = s.chain.find((c) => c.key === a.key);
        if (t && (a.teamId === 'todos' || teamExists(ctx, a.teamId))) t.teamId = a.teamId as string;
        return;
      }
      case 'activate':
        activate(s, num(a.idx, 0), ctx);
        return;
      case 'approve': {
        const t = s.chain[s.idx];
        if (!t || t.status !== 'active') throw new GameError('No hay prueba activa');
        const winner = teamExists(ctx, a.teamId) ? a.teamId : t.teamId;
        if (!teamExists(ctx, winner)) throw new GameError('Indica qué equipo la ha superado');
        t.status = 'passed';
        t.winner = winner;
        ctx.timerPause();
        ctx.award(winner, t.points, `Gymkana: ${t.name}`);
        if (s.secretWord && s.revealed < s.secretWord.replace(/ /g, '').length) s.revealed++;
        ctx.fx('correct');
        ctx.announce({ title: '¡PRUEBA SUPERADA!', subtitle: `${teamName(ctx, winner)} +${t.points}`, color: '#22c55e', icon: '✅' });
        return;
      }
      case 'reject': {
        const t = s.chain[s.idx];
        if (!t || t.status !== 'active') throw new GameError('No hay prueba activa');
        t.status = 'failed';
        ctx.timerPause();
        ctx.fx('wrong');
        return;
      }
      case 'skip': {
        const t = s.chain[s.idx];
        if (t && t.status === 'active') t.status = 'skipped';
        ctx.timerPause();
        return;
      }
      case 'next': {
        const n = s.chain.findIndex((c, i) => i > s.idx && c.status === 'pending');
        const any = n >= 0 ? n : s.chain.findIndex((c) => c.status === 'pending');
        if (any < 0) {
          s.phase = 'finished';
          ctx.fx('fanfare');
          return;
        }
        activate(s, any, ctx);
        return;
      }
      case 'solution':
        s.showSolution = !s.showSolution;
        return;
      case 'reveal-letter':
        if (s.secretWord) s.revealed = Math.min(s.secretWord.replace(/ /g, '').length, s.revealed + 1);
        return;
      case 'guess-word': {
        if (!s.secretWord || s.wordSolvedBy) throw new GameError('No hay palabra secreta pendiente');
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        if (a.correct) {
          s.wordSolvedBy = a.teamId;
          s.revealed = s.secretWord.replace(/ /g, '').length;
          ctx.award(a.teamId, (ctx.item.points || 5) * 2, 'Gymkana: palabra secreta');
          ctx.fx('fanfare');
          ctx.announce({ title: s.secretWord, subtitle: `¡${teamName(ctx, a.teamId)} descubre la palabra secreta!`, color: '#facc15', icon: '🔐' });
        } else {
          ctx.fx('wrong');
        }
        return;
      }
      case 'reset':
        Object.assign(s, gymkanaLogic.init(ctx));
        return;
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    let letters = 0;
    const masked = s.secretWord
      .split('')
      .map((ch) => {
        if (ch === ' ') return ' ';
        letters++;
        return letters <= s.revealed ? ch : '_';
      })
      .join('');
    const cur = s.chain[s.idx];
    return {
      mode: s.mode,
      phase: s.phase,
      idx: s.idx,
      chain: s.chain.map((c) => ({ key: c.key, name: c.name, category: c.category, status: c.status, teamId: c.teamId, winner: c.winner, points: c.points, source: c.source })),
      current: cur
        ? { ...cur, solution: s.showSolution || cur.status !== 'active' ? cur.solution : null }
        : null,
      secretWord: s.secretWord ? masked : '',
      wordSolvedBy: s.wordSolvedBy,
    };
  },
};
