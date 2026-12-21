import { pickRandom } from '@/lib/text';
import { GameError, num, str, teamExists, teamName, type GameCtx, type GameLogic } from '../types';

export type MimicaMode = 'mimica' | 'tabu' | 'dibujar' | 'explicar';

export interface Stroke {
  c: string;
  w: number;
  p: number[];
}

export interface MimicaState {
  mode: MimicaMode;
  categories: string[];
  difficulty: number; // 0 = todas
  roundSeconds: number;
  foulPenalty: number;
  phase: 'ready' | 'running' | 'ended';
  turnTeam: string | null;
  turnCount: number;
  card: { id: string; word: string; category: string; taboo: string[]; source: 'banco' | 'secreta' } | null;
  turnLog: { word: string; result: 'ok' | 'skip' | 'foul'; teamId: string }[];
  used: string[];
  strokes: Stroke[];
}

function drawCard(s: MimicaState, ctx: GameCtx) {
  const words = ctx.event.content.words.filter((w) => (!s.categories.length || s.categories.includes(w.category)) && (!s.difficulty || w.difficulty === s.difficulty));
  if (!words.length) throw new GameError('No hay palabras con esos filtros');
  let pool = words.filter((w) => !s.used.includes(w.id));
  if (!pool.length) {
    s.used = s.used.filter((id) => !words.some((w) => w.id === id));
    pool = words;
  }
  const w = pickRandom(pool, ctx.rnd)!;
  s.used.push(w.id);
  s.card = { id: w.id, word: w.word, category: w.category, taboo: w.taboo, source: 'banco' };
  s.strokes = [];
}

export const mimicaLogic: GameLogic<MimicaState> = {
  init(ctx) {
    return {
      mode: 'mimica', categories: [], difficulty: 0, roundSeconds: ctx.item.seconds || 60, foulPenalty: 1, phase: 'ready',
      turnTeam: ctx.event.teams[0]?.id ?? null, turnCount: 0, card: null, turnLog: [], used: [], strokes: [],
    };
  },
  reduce(s, a, ctx) {
    switch (a.type) {
      case 'config': {
        if (a.mode && ['mimica', 'tabu', 'dibujar', 'explicar'].includes(String(a.mode))) s.mode = a.mode as MimicaMode;
        if (Array.isArray(a.categories)) s.categories = (a.categories as unknown[]).map((c) => String(c));
        if (a.difficulty !== undefined) s.difficulty = Math.max(0, Math.min(3, num(a.difficulty, 0)));
        if (a.roundSeconds !== undefined) s.roundSeconds = Math.max(10, Math.min(300, num(a.roundSeconds, 60)));
        if (a.foulPenalty !== undefined) s.foulPenalty = Math.max(0, num(a.foulPenalty, 1));
        if (a.teamId !== undefined && teamExists(ctx, a.teamId)) s.turnTeam = a.teamId;
        return;
      }
      case 'start-turn': {
        const teamId = teamExists(ctx, a.teamId) ? a.teamId : s.turnTeam;
        if (!teamId) throw new GameError('Elige equipo');
        s.turnTeam = teamId;
        s.turnCount++;
        s.phase = 'running';
        drawCard(s, ctx);
        ctx.timerSet(s.roundSeconds, `${teamName(ctx, teamId)}`, true);
        ctx.fx('whoosh');
        return;
      }
      case 'hit':
      case 'skip':
      case 'foul': {
        if (s.phase !== 'running' || !s.card || !s.turnTeam) throw new GameError('No hay turno en marcha');
        const result = a.type === 'hit' ? 'ok' : a.type;
        s.turnLog.push({ word: s.card.word, result, teamId: s.turnTeam });
        if (a.type === 'hit') {
          ctx.award(s.turnTeam, ctx.item.points || 1, `Mímica: ${s.card.word}`);
          ctx.fx('correct');
        } else if (a.type === 'foul') {
          if (s.foulPenalty) ctx.award(s.turnTeam, -s.foulPenalty, `Tabú: palabra prohibida`, 'penalty');
          ctx.fx('buzzer');
        } else ctx.fx('pass');
        drawCard(s, ctx);
        return;
      }
      case 'secret-card': {
        const c = ctx.draw(['anecdota']);
        if (!c) throw new GameError('No quedan anécdotas secretas');
        s.card = { id: c.id, word: c.data.title, category: 'Anécdota del grupo', taboo: (c.data.protagonists ?? '').split(',').map((x) => x.trim()).filter(Boolean), source: 'secreta' };
        s.strokes = [];
        return;
      }
      case 'end-turn': {
        s.phase = 'ended';
        s.card = null;
        ctx.timerPause();
        ctx.fx('buzzer');
        const order = ctx.event.teams.map((t) => t.id);
        if (s.turnTeam) s.turnTeam = order[(order.indexOf(s.turnTeam) + 1) % order.length];
        return;
      }
      case 'stroke': {
        const st = a.stroke as Stroke | undefined;
        if (!st || !Array.isArray(st.p) || st.p.length > 4000) throw new GameError('Trazo no válido');
        if (s.strokes.length > 400) s.strokes.shift();
        s.strokes.push({ c: str(st.c, 20) || '#fff', w: Math.max(1, Math.min(40, num(st.w, 6))), p: st.p.map((n) => Math.round(num(n) * 1000) / 1000) });
        return;
      }
      case 'clear':
        s.strokes = [];
        return;
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    // La palabra NUNCA se envía a la tele mientras se juega: solo la categoría.
    return {
      mode: s.mode,
      phase: s.phase,
      turnTeam: s.turnTeam,
      category: s.card?.category ?? null,
      cardSource: s.card?.source ?? null,
      turnLog: s.turnLog.slice(-30),
      strokes: s.mode === 'dibujar' ? s.strokes : [],
      turnCount: s.turnCount,
    };
  },
};
