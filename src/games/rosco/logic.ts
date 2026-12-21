import type { RoscoMode } from '@/lib/types';
import { ALPHABET, answersMatch } from '@/lib/text';
import { GameError, num, teamExists, teamName, type GameCtx, type GameLogic } from '../types';

export type LetterStatus = 'pending' | 'correct' | 'wrong' | 'passed';

export interface RQ {
  letter: string;
  mode: RoscoMode;
  definition: string;
  answer: string;
  status: LetterStatus;
  revealed: boolean;
  fromContribution: boolean;
}

export interface RoscoTeam {
  roscoId: string;
  roscoName: string;
  questions: RQ[];
  idx: number;
  remainingMs: number;
  runningSince: number | null;
  done: boolean;
  rebotesWon: number;
}

export interface RoscoState {
  phase: 'setup' | 'playing' | 'finished';
  seconds: number;
  pointsCorrect: number;
  pointsWrong: number;
  pointsRebote: number;
  assign: Record<string, string>;
  order: string[];
  teams: Record<string, RoscoTeam>;
  active: string | null;
  rebote: { teamId: string; idx: number; open: boolean } | null;
  lastCheck: { given: string; ok: boolean } | null;
}

export function teamRemaining(t: RoscoTeam, now: number) {
  return Math.max(0, t.remainingMs - (t.runningSince ? now - t.runningSince : 0));
}

function stopClock(t: RoscoTeam, now: number) {
  t.remainingMs = teamRemaining(t, now);
  t.runningSince = null;
}

function nextOpenIdx(t: RoscoTeam, from: number): number {
  const n = t.questions.length;
  for (let k = 1; k <= n; k++) {
    const i = (from + k) % n;
    const s = t.questions[i].status;
    if (s === 'pending' || s === 'passed') return i;
  }
  return -1;
}

function hasOpen(t: RoscoTeam) {
  return t.questions.some((q) => q.status === 'pending' || q.status === 'passed');
}

function finishTeamIfNeeded(t: RoscoTeam, now: number) {
  if (!hasOpen(t) || teamRemaining(t, now) <= 0) {
    stopClock(t, now);
    t.done = true;
  }
}

function passTurn(s: RoscoState, ctx: GameCtx) {
  const cur = s.active;
  const order = s.order;
  const start = cur ? order.indexOf(cur) : -1;
  for (let k = 1; k <= order.length; k++) {
    const id = order[(start + k) % order.length];
    if (!s.teams[id].done) {
      s.active = id;
      return;
    }
  }
  // nadie más puede jugar
  s.active = null;
  s.phase = 'finished';
  for (const t of Object.values(s.teams)) t.questions.forEach((q) => (q.revealed = true));
  ctx.fx('fanfare');
}

export function sortQuestions<T extends { letter: string }>(qs: T[]): T[] {
  const order = ALPHABET as readonly string[];
  return qs.slice().sort((a, b) => order.indexOf(a.letter) - order.indexOf(b.letter));
}

export const roscoLogic: GameLogic<RoscoState> = {
  init(ctx) {
    const roscos = ctx.event.content.roscos;
    const assign: Record<string, string> = {};
    ctx.event.teams.forEach((t, i) => {
      const r = roscos[i] ?? roscos[0];
      if (r) assign[t.id] = r.id;
    });
    return {
      phase: 'setup',
      seconds: ctx.item.seconds || 150,
      pointsCorrect: ctx.item.points || 1,
      pointsWrong: 0,
      pointsRebote: ctx.item.points || 1,
      assign,
      order: ctx.event.teams.map((t) => t.id),
      teams: {},
      active: null,
      rebote: null,
      lastCheck: null,
    };
  },

  reduce(s, a, ctx) {
    const now = ctx.now;
    const active = s.active ? s.teams[s.active] : null;
    switch (a.type) {
      case 'configure': {
        if (s.phase !== 'setup') throw new GameError('El rosco ya ha empezado');
        if (a.assign && typeof a.assign === 'object') {
          for (const [teamId, roscoId] of Object.entries(a.assign as Record<string, string>)) {
            if (teamExists(ctx, teamId) && ctx.event.content.roscos.some((r) => r.id === roscoId)) s.assign[teamId] = roscoId;
          }
        }
        if (a.seconds !== undefined) s.seconds = Math.min(900, Math.max(10, num(a.seconds, 150)));
        if (a.pointsCorrect !== undefined) s.pointsCorrect = num(a.pointsCorrect, 1);
        if (a.pointsWrong !== undefined) s.pointsWrong = num(a.pointsWrong, 0);
        if (a.pointsRebote !== undefined) s.pointsRebote = num(a.pointsRebote, 1);
        if (Array.isArray(a.order)) {
          const ord = (a.order as unknown[]).filter((id): id is string => teamExists(ctx, id));
          if (ord.length) s.order = ord;
        }
        return;
      }
      case 'begin': {
        if (s.phase !== 'setup') throw new GameError('El rosco ya ha empezado');
        const teams: Record<string, RoscoTeam> = {};
        for (const teamId of s.order) {
          const r = ctx.event.content.roscos.find((x) => x.id === s.assign[teamId]);
          if (!r) throw new GameError(`Asigna un rosco a ${teamName(ctx, teamId)}`);
          const qs = sortQuestions(r.questions.filter((q) => q.definition && q.answer));
          if (!qs.length) throw new GameError(`El rosco "${r.name}" no tiene preguntas`);
          teams[teamId] = {
            roscoId: r.id, roscoName: r.name, idx: 0, remainingMs: s.seconds * 1000, runningSince: null, done: false, rebotesWon: 0,
            questions: qs.map((q) => ({
              letter: q.letter, mode: q.mode, definition: q.definition, answer: q.answer, status: 'pending', revealed: false,
              fromContribution: !!q.fromContribution,
            })),
          };
        }
        s.teams = teams;
        s.phase = 'playing';
        s.active = s.order[0];
        ctx.fx('whoosh');
        return;
      }
      case 'select-team': {
        if (!teamExists(ctx, a.teamId) || !s.teams[a.teamId]) throw new GameError('Equipo no válido');
        if (active) stopClock(active, now);
        s.active = a.teamId;
        return;
      }
      case 'start': {
        if (!active || active.done) throw new GameError('No hay equipo activo');
        if (!active.runningSince) active.runningSince = now;
        return;
      }
      case 'pause': {
        if (active) stopClock(active, now);
        return;
      }
      case 'check': {
        if (!active) return;
        const given = String(a.given ?? '').slice(0, 80);
        s.lastCheck = { given, ok: answersMatch(given, active.questions[active.idx].answer) };
        return;
      }
      case 'correct':
      case 'wrong':
      case 'pass': {
        if (!active || active.done || s.phase !== 'playing') throw new GameError('No hay turno en juego');
        const teamId = s.active!;
        const q = active.questions[active.idx];
        s.lastCheck = null;
        s.rebote = null;
        if (a.type === 'correct') {
          q.status = 'correct';
          ctx.award(teamId, s.pointsCorrect, `Rosco: letra ${q.letter}`);
          ctx.fx('correct');
          const nxt = nextOpenIdx(active, active.idx);
          if (nxt < 0) {
            active.done = true;
            stopClock(active, now);
            ctx.fx('fanfare');
            ctx.announce({ title: '¡ROSCO COMPLETO!', subtitle: teamName(ctx, teamId), color: '#22c55e', icon: '🏆' });
            passTurn(s, ctx);
          } else {
            active.idx = nxt;
            if (!active.runningSince) active.runningSince = now;
          }
          finishTeamIfNeeded(active, now);
          return;
        }
        stopClock(active, now);
        if (a.type === 'wrong') {
          q.status = 'wrong';
          if (s.pointsWrong) ctx.award(teamId, -Math.abs(s.pointsWrong), `Rosco: fallo en ${q.letter}`, 'penalty');
          ctx.fx('wrong');
          s.rebote = { teamId, idx: active.idx, open: false };
        } else {
          q.status = 'passed';
          ctx.fx('pass');
        }
        const nxt = nextOpenIdx(active, active.idx);
        if (nxt >= 0) active.idx = nxt;
        finishTeamIfNeeded(active, now);
        passTurn(s, ctx);
        return;
      }
      case 'timeout': {
        if (!active) return;
        if (teamRemaining(active, now) > 600) return; // el reloj del servidor manda
        stopClock(active, now);
        active.remainingMs = 0;
        active.done = true;
        ctx.fx('buzzer');
        ctx.announce({ title: '¡TIEMPO!', subtitle: teamName(ctx, s.active!), color: '#ef4444', icon: '⏰' });
        passTurn(s, ctx);
        return;
      }
      case 'rebote-open': {
        if (!s.rebote) throw new GameError('No hay pregunta para rebotar');
        s.rebote.open = true;
        ctx.fx('drum');
        return;
      }
      case 'rebote-result': {
        if (!s.rebote) return;
        const owner = s.teams[s.rebote.teamId];
        const q = owner.questions[s.rebote.idx];
        if (teamExists(ctx, a.teamId) && a.teamId !== s.rebote.teamId) {
          ctx.award(a.teamId, s.pointsRebote, `Rebote: letra ${q.letter}`);
          if (s.teams[a.teamId]) s.teams[a.teamId].rebotesWon++;
          ctx.fx('correct');
        } else {
          ctx.fx('wrong');
        }
        q.revealed = true;
        s.rebote = null;
        return;
      }
      case 'reveal': {
        const teamId = typeof a.teamId === 'string' ? a.teamId : s.rebote?.teamId ?? s.active;
        if (!teamId || !s.teams[teamId]) return;
        const t = s.teams[teamId];
        const idx = typeof a.idx === 'number' ? a.idx : s.rebote?.idx ?? t.idx;
        if (t.questions[idx]) t.questions[idx].revealed = true;
        if (s.rebote && s.rebote.idx === idx && s.rebote.teamId === teamId) s.rebote = null;
        return;
      }
      case 'add-time': {
        if (!active) return;
        active.remainingMs = Math.max(0, active.remainingMs + num(a.seconds, 10) * 1000);
        if (active.done && active.remainingMs > 0 && hasOpen(active)) active.done = false;
        return;
      }
      case 'finish': {
        for (const t of Object.values(s.teams)) {
          stopClock(t, now);
          t.done = true;
          t.questions.forEach((q) => (q.revealed = true));
        }
        s.phase = 'finished';
        s.active = null;
        s.rebote = null;
        ctx.fx('fanfare');
        return;
      }
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },

  publicView(s, ctx) {
    const now = ctx.now;
    const teams: Record<string, unknown> = {};
    for (const [id, t] of Object.entries(s.teams)) {
      const rem = teamRemaining(t, now);
      teams[id] = {
        roscoName: t.roscoName,
        idx: t.idx,
        remainingMs: rem,
        endsAt: t.runningSince ? now + rem : null,
        running: !!t.runningSince,
        done: t.done,
        rebotesWon: t.rebotesWon,
        correct: t.questions.filter((q) => q.status === 'correct').length,
        wrong: t.questions.filter((q) => q.status === 'wrong').length,
        questions: t.questions.map((q) => ({
          letter: q.letter, mode: q.mode, status: q.status,
          answer: q.revealed ? q.answer : null,
        })),
      };
    }
    const act = s.active ? s.teams[s.active] : null;
    const current = act && !act.done ? act.questions[act.idx] : null;
    const reb = s.rebote ? s.teams[s.rebote.teamId].questions[s.rebote.idx] : null;
    return {
      phase: s.phase,
      seconds: s.seconds,
      order: s.order,
      active: s.active,
      teams,
      current: current ? { letter: current.letter, mode: current.mode, definition: current.definition } : null,
      rebote: s.rebote && reb ? { teamId: s.rebote.teamId, open: s.rebote.open, letter: reb.letter, mode: reb.mode, definition: s.rebote.open ? reb.definition : null } : null,
    };
  },
};
