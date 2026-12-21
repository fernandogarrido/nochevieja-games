import { normalize, pickRandom } from '@/lib/text';
import { GameError, allPlayerNames, str, teamExists, type GameLogic } from '../types';

export interface JuicioState {
  accusation: { text: string; source: 'manual' | 'secreta'; suggested: string } | null;
  answer: string;
  picks: Record<string, string>;
  /** Votación a mano alzada: votos contados por quien presenta */
  voting: { open: boolean; hands: Record<string, number> };
  revealed: boolean;
  verdict: string[];
  tally: Record<string, number>;
  winners: string[];
  used: string[];
  round: number;
  options: string[];
}

function computeTally(hands: Record<string, number>) {
  return Object.fromEntries(Object.entries(hands).filter(([, v]) => v > 0));
}
const handCount = (s: JuicioState) => Object.values(s.voting.hands).reduce((a, b) => a + b, 0);

export const juicioLogic: GameLogic<JuicioState> = {
  init(ctx) {
    return {
      accusation: null, answer: '', picks: {}, voting: { open: false, hands: {} }, revealed: false, verdict: [], tally: {},
      winners: [], used: [], round: 0, options: allPlayerNames(ctx.event),
    };
  },
  reduce(s, a, ctx) {
    switch (a.type) {
      case 'draw': {
        if (a.source === 'secreta') {
          const c = ctx.draw(['acusacion', 'situacion']);
          if (!c) throw new GameError('No quedan acusaciones secretas');
          s.accusation = { text: c.data.text, source: 'secreta', suggested: c.data.accused ?? '' };
        } else if (a.source === 'libre') {
          const text = str(a.text, 300).trim();
          if (!text) throw new GameError('Escribe la acusación');
          s.accusation = { text, source: 'manual', suggested: '' };
        } else {
          const pool = ctx.event.content.accusations.filter((x) => !s.used.includes(x.id));
          const p = pickRandom(pool, ctx.rnd);
          if (!p) throw new GameError('No quedan acusaciones en el banco');
          s.used.push(p.id);
          s.accusation = { text: p.text, source: 'manual', suggested: '' };
        }
        s.options = allPlayerNames(ctx.event);
        s.answer = '';
        s.picks = {};
        s.voting = { open: false, hands: {} };
        s.revealed = false;
        s.verdict = [];
        s.tally = {};
        s.winners = [];
        s.round++;
        ctx.fx('drum');
        ctx.timerSet(ctx.item.seconds, 'Deliberación');
        return;
      }
      case 'pick': {
        if (!s.accusation || s.revealed) throw new GameError('No se puede elegir ahora');
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        const name = str(a.name, 80);
        if (name) s.picks[a.teamId] = name; else delete s.picks[a.teamId];
        return;
      }
      case 'vote-open':
        if (!s.accusation || s.revealed) throw new GameError('No hay acusación');
        s.voting.open = true;
        return;
      case 'hand': {
        if (!s.accusation || s.revealed) throw new GameError('No hay votación');
        const name = str(a.name, 80);
        if (!s.options.includes(name)) throw new GameError('Nombre no válido');
        const delta = Number(a.delta) < 0 ? -1 : 1;
        s.voting.open = true;
        s.voting.hands[name] = Math.max(0, (s.voting.hands[name] ?? 0) + delta);
        return;
      }
      case 'vote-close':
        s.voting.open = false;
        return;
      case 'set-answer':
        s.answer = str(a.name, 80);
        return;
      case 'reveal': {
        if (!s.accusation || s.revealed) return;
        s.voting.open = false;
        s.revealed = true;
        ctx.timerPause();
        s.tally = computeTally(s.voting.hands);
        if (s.answer) s.verdict = [s.answer];
        else if (Object.keys(s.tally).length) {
          const max = Math.max(...Object.values(s.tally));
          s.verdict = Object.entries(s.tally).filter(([, v]) => v === max).map(([k]) => k);
        } else if (s.accusation.suggested) s.verdict = [s.accusation.suggested];
        else s.verdict = [];
        const vset = new Set(s.verdict.map(normalize));
        s.winners = Object.entries(s.picks).filter(([, n]) => vset.has(normalize(n))).map(([t]) => t);
        for (const t of s.winners) ctx.award(t, ctx.item.points, 'El Juicio');
        ctx.fx('fanfare');
        return;
      }
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    return {
      round: s.round,
      accusation: s.accusation ? { text: s.accusation.text, source: s.accusation.source } : null,
      picks: s.picks,
      votingOpen: s.voting.open,
      voteCount: handCount(s),
      options: s.options,
      revealed: s.revealed,
      verdict: s.revealed ? s.verdict : [],
      tally: s.revealed ? s.tally : {},
      winners: s.winners,
    };
  },
};
