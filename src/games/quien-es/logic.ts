import { answersMatch, pickRandom } from '@/lib/text';
import { GameError, allPlayerNames, num, str, teamExists, type GameLogic } from '../types';

export type QEMode = 'quien' | 'edad' | 'ano' | 'parte' | 'anecdota';

export interface QEState {
  photo: { id: string; src: string; kind: string; who: string; year: string; age: string; anecdote: string; hint: string; source: 'manual' | 'secreta' } | null;
  mode: QEMode;
  zoom: number; // 1..6 (solo en modo "parte")
  focus: { x: number; y: number };
  blur: boolean;
  revealed: boolean;
  showHint: boolean;
  picks: Record<string, string>;
  winners: string[];
  used: string[];
  round: number;
  options: string[];
}

function firstNumber(v: string): number | null {
  const m = v.replace(',', '.').match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

export const quienEsLogic: GameLogic<QEState> = {
  init(ctx) {
    return { photo: null, mode: 'quien', zoom: 4, focus: { x: 50, y: 40 }, blur: false, revealed: false, showHint: false, picks: {}, winners: [], used: [], round: 0, options: allPlayerNames(ctx.event) };
  },
  reduce(s, a, ctx) {
    const reset = () => {
      s.picks = {}; s.winners = []; s.revealed = false; s.showHint = false; s.zoom = 4; s.round++;
      s.focus = { x: 30 + ctx.rnd() * 40, y: 25 + ctx.rnd() * 40 };
      ctx.fx('whoosh');
      ctx.timerSet(ctx.item.seconds, '¿Quién es?');
    };
    switch (a.type) {
      case 'show':
      case 'random': {
        const photos = ctx.event.content.photos;
        const p = a.type === 'show' ? photos.find((x) => x.id === a.photoId) : pickRandom(photos.filter((x) => !s.used.includes(x.id)), ctx.rnd);
        if (!p) throw new GameError(a.type === 'show' ? 'Foto no encontrada' : 'No quedan fotos en la biblioteca');
        if (!s.used.includes(p.id)) s.used.push(p.id);
        s.photo = { id: p.id, src: ctx.mediaUrl(p.mediaId), kind: p.kind, who: p.who, year: p.year, age: p.age, anecdote: p.anecdote, hint: p.hint, source: 'manual' };
        reset();
        return;
      }
      case 'draw': {
        const c = ctx.draw(['foto']);
        if (!c || !c.mediaId) throw new GameError('No quedan fotos secretas');
        s.photo = { id: c.id, src: ctx.mediaUrl(c.mediaId), kind: c.data.kind ?? 'antigua', who: c.data.who ?? '', year: c.data.year ?? '', age: c.data.age ?? '', anecdote: c.data.anecdote ?? '', hint: '', source: 'secreta' };
        reset();
        return;
      }
      case 'mode': {
        const m = str(a.mode, 20) as QEMode;
        if (!['quien', 'edad', 'ano', 'parte', 'anecdota'].includes(m)) throw new GameError('Modo no válido');
        s.mode = m;
        return;
      }
      case 'zoom':
        s.zoom = Math.max(1, Math.min(8, s.zoom + num(a.delta, -1)));
        return;
      case 'focus':
        s.focus = { x: Math.max(0, Math.min(100, num(a.x, 50))), y: Math.max(0, Math.min(100, num(a.y, 50))) };
        return;
      case 'blur':
        s.blur = !s.blur;
        return;
      case 'hint':
        s.showHint = !s.showHint;
        return;
      case 'pick': {
        if (!s.photo || s.revealed) throw new GameError('No se puede responder ahora');
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        const v = str(a.value, 80);
        if (v) s.picks[a.teamId] = v; else delete s.picks[a.teamId];
        return;
      }
      case 'reveal': {
        if (!s.photo || s.revealed) return;
        s.revealed = true;
        s.zoom = 1;
        s.blur = false;
        ctx.timerPause();
        const entries = Object.entries(s.picks);
        if (s.mode === 'edad' || s.mode === 'ano') {
          const target = firstNumber(s.mode === 'edad' ? s.photo.age : s.photo.year);
          if (target !== null) {
            const diffs = entries.map(([t, v]) => [t, firstNumber(v)] as const).filter(([, n]) => n !== null).map(([t, n]) => [t, Math.abs((n as number) - target)] as const);
            if (diffs.length) {
              const best = Math.min(...diffs.map(([, d]) => d));
              s.winners = diffs.filter(([, d]) => d === best).map(([t]) => t);
            }
          }
        } else if (s.mode !== 'anecdota') {
          s.winners = entries.filter(([, v]) => answersMatch(v, s.photo!.who)).map(([t]) => t);
        }
        for (const t of s.winners) ctx.award(t, ctx.item.points, '¿Quién es ese?');
        ctx.fx(s.winners.length ? 'correct' : 'fanfare');
        return;
      }
      case 'award-team': {
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        if (!s.winners.includes(a.teamId)) s.winners.push(a.teamId);
        ctx.award(a.teamId, ctx.item.points, '¿Quién es ese? (decisión del presentador)');
        ctx.fx('correct');
        return;
      }
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    const p = s.photo;
    return {
      round: s.round,
      mode: s.mode,
      zoom: s.zoom,
      focus: s.focus,
      blur: s.blur,
      revealed: s.revealed,
      picks: s.picks,
      winners: s.winners,
      photo: p
        ? {
            src: p.src, kind: p.kind, source: p.source,
            hint: s.showHint ? p.hint : null,
            anecdote: s.mode === 'anecdota' || s.revealed ? p.anecdote : null,
            who: s.revealed ? p.who : null,
            year: s.revealed ? p.year : null,
            age: s.revealed ? p.age : null,
          }
        : null,
    };
  },
};
