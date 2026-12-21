import { normalize, pickRandom } from '@/lib/text';
import { GameError, allPlayerNames, str, teamExists, type GameLogic } from '../types';

export interface QDState {
  phrase: { text: string; author: string; context: string; source: 'manual' | 'secreta' } | null;
  picks: Record<string, string>;
  revealed: boolean;
  winners: string[];
  used: string[];
  round: number;
  options: string[];
  remainingManual: number;
}

export const quienDijoLogic: GameLogic<QDState> = {
  init(ctx) {
    return { phrase: null, picks: {}, revealed: false, winners: [], used: [], round: 0, options: allPlayerNames(ctx.event), remainingManual: ctx.event.content.phrases.length };
  },
  reduce(s, a, ctx) {
    switch (a.type) {
      case 'draw': {
        const source = a.source === 'secreta' ? 'secreta' : 'manual';
        if (source === 'secreta') {
          const c = ctx.draw(['frase']);
          if (!c) throw new GameError('No quedan frases secretas');
          s.phrase = { text: c.data.text, author: c.data.author, context: c.data.context ?? '', source };
        } else {
          const pool = ctx.event.content.phrases.filter((p) => !s.used.includes(p.id));
          const p = typeof a.phraseId === 'string' ? ctx.event.content.phrases.find((x) => x.id === a.phraseId) : pickRandom(pool, ctx.rnd);
          if (!p) throw new GameError('No quedan frases manuales');
          s.used.push(p.id);
          s.phrase = { text: p.text, author: p.author, context: p.context, source };
        }
        s.remainingManual = ctx.event.content.phrases.filter((p) => !s.used.includes(p.id)).length;
        const names = allPlayerNames(ctx.event);
        if (!names.some((n) => normalize(n) === normalize(s.phrase!.author))) names.push(s.phrase.author);
        s.options = names.sort((x, y) => x.localeCompare(y, 'es'));
        s.picks = {};
        s.revealed = false;
        s.winners = [];
        s.round++;
        ctx.fx('whoosh');
        ctx.timerSet(ctx.item.seconds, 'Deliberación');
        return;
      }
      case 'pick': {
        if (!s.phrase || s.revealed) throw new GameError('No se puede elegir ahora');
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        const name = str(a.name, 80);
        if (name) s.picks[a.teamId] = name; else delete s.picks[a.teamId];
        return;
      }
      case 'reveal': {
        if (!s.phrase || s.revealed) return;
        s.revealed = true;
        ctx.timerPause();
        s.winners = Object.entries(s.picks).filter(([, n]) => normalize(n) === normalize(s.phrase!.author)).map(([t]) => t);
        for (const t of s.winners) ctx.award(t, ctx.item.points, '¿Quién dijo eso?');
        ctx.fx(s.winners.length ? 'correct' : 'wrong');
        return;
      }
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    return {
      round: s.round,
      phrase: s.phrase ? { text: s.phrase.text, source: s.phrase.source, author: s.revealed ? s.phrase.author : null, context: s.revealed ? s.phrase.context : null } : null,
      picks: s.picks,
      revealed: s.revealed,
      winners: s.winners,
    };
  },
};
