import 'server-only';
import type { Announcement, CardType, EventDoc, FxKind, HostLive, PublicLive, ScoreKind, TeamScore } from '@/lib/types';
import { CARD_DEFS, CARD_TYPES, SABOTAGES } from '@/lib/cards';
import { GAMES } from '@/lib/games-meta';
import { pickRandom, uid } from '@/lib/text';
import { makeTimer, timerAdd, timerPause, timerReset, timerStart } from '@/lib/timer';
import { LOGIC } from '@/games/registry';
import { GameError, num, str, teamExists, teamName, type GameAction, type GameCtx, type ViewCtx } from '@/games/types';
import { drawContribution, poolCounts } from './contributions';
import { saveEvent } from './store';
import { notify } from './bus';

export function mediaUrl(eventId: string, mediaId: string) {
  return `/api/media/${eventId}/${mediaId}`;
}

export function totals(event: EventDoc): TeamScore[] {
  return event.teams.map((t) => ({ teamId: t.id, total: event.scores.filter((s) => s.teamId === t.id).reduce((a, s) => a + s.points, 0) }));
}

function currentItemId(event: EventDoc): string | null {
  const i = event.live.programIndex;
  return i !== null && event.program[i] ? event.program[i].id : null;
}

export function addScore(event: EventDoc, teamId: string, points: number, reason: string, kind: ScoreKind = 'game') {
  const itemId = currentItemId(event);
  let pts = points;
  if (kind === 'game' && pts > 0) {
    const doble = event.live.effects.find((e) => e.type === 'doble' && e.teamId === teamId && e.programItemId === itemId);
    if (doble) {
      pts *= 2;
      reason += ' (×2 DOBLE)';
    }
  }
  event.scores.push({ id: uid(), teamId, points: pts, reason: reason.slice(0, 160), kind, programItemId: itemId, ts: Date.now() });
}

function setFx(event: EventDoc, kind: FxKind) {
  event.live.fx = { id: uid(6), kind };
}

function announce(event: EventDoc, a: Omit<Announcement, 'id' | 'at'>) {
  event.live.announcement = { ...a, id: uid(6), at: Date.now() };
}

function makeCtx(event: EventDoc, now: number): GameCtx {
  const item = event.live.programIndex !== null ? event.program[event.live.programIndex] : null;
  if (!item) throw new GameError('No hay prueba activa');
  return {
    event,
    item,
    now,
    rnd: Math.random,
    award: (teamId, points, reason, kind) => addScore(event, teamId, points, reason, kind),
    fx: (kind) => setFx(event, kind),
    announce: (a) => announce(event, a),
    draw: (types) => drawContribution(event, types, `${item.game}:${item.id}`),
    timerSet: (seconds, label, autostart) => {
      let t = makeTimer(seconds, label);
      if (autostart) t = timerStart(t, now);
      event.live.timer = t;
    },
    timerStart: () => { event.live.timer = timerStart(event.live.timer, now); },
    timerPause: () => { event.live.timer = timerPause(event.live.timer, now); },
    mediaUrl: (id) => mediaUrl(event.id, id),
  };
}

export type LiveAction = { type: string } & Record<string, unknown>;

/** Reductor global de acciones del presentador. Muta el evento, lo guarda y notifica. */
export function applyLiveAction(event: EventDoc, a: LiveAction) {
  const now = Date.now();
  const live = event.live;
  switch (a.type) {
    case 'goto': {
      const screen = str(a.screen, 20);
      if (!['lobby', 'scoreboard', 'podium', 'blank', 'game', 'intro'].includes(screen)) throw new GameError('Pantalla no válida');
      if ((screen === 'game' || screen === 'intro') && live.programIndex === null) throw new GameError('No hay prueba seleccionada');
      live.screen = screen as typeof live.screen;
      if (screen === 'podium') setFx(event, 'fanfare');
      else setFx(event, 'whoosh');
      break;
    }
    case 'intro': {
      const idx = num(a.index, -1);
      if (!event.program[idx]) throw new GameError('Prueba no encontrada');
      live.programIndex = idx;
      live.screen = 'intro';
      if (!live.game || live.game.itemId !== event.program[idx].id) live.game = null;
      setFx(event, 'drum');
      break;
    }
    case 'start-game': {
      const idx = a.index !== undefined ? num(a.index, -1) : live.programIndex ?? -1;
      const item = event.program[idx];
      if (!item) throw new GameError('Prueba no encontrada');
      live.programIndex = idx;
      if (!live.game || live.game.itemId !== item.id || a.restart) {
        const ctx = makeCtx(event, now);
        live.timer = makeTimer(item.seconds, GAMES[item.game].name);
        live.game = { key: item.game, itemId: item.id, state: LOGIC[item.game].init(ctx) };
      }
      live.screen = 'game';
      setFx(event, 'whoosh');
      break;
    }
    case 'end-game': {
      const idx = live.programIndex;
      if (idx !== null && event.program[idx]) event.program[idx].done = true;
      live.timer = timerPause(live.timer, now);
      live.screen = 'scoreboard';
      setFx(event, 'fanfare');
      break;
    }
    case 'game': {
      if (!live.game) throw new GameError('No hay juego en marcha');
      const ctx = makeCtx(event, now);
      const action = a.action as GameAction;
      if (!action || typeof action.type !== 'string') throw new GameError('Acción de juego no válida');
      LOGIC[live.game.key].reduce(live.game.state as never, action, ctx);
      break;
    }
    case 'timer': {
      const op = str(a.op, 10);
      if (op === 'start') live.timer = timerStart(live.timer, now);
      else if (op === 'pause') live.timer = timerPause(live.timer, now);
      else if (op === 'reset') live.timer = timerReset(live.timer, a.seconds !== undefined ? num(a.seconds, 60) : undefined);
      else if (op === 'add') live.timer = timerAdd(live.timer, num(a.seconds, 10), now);
      else if (op === 'set') live.timer = makeTimer(num(a.seconds, 60), str(a.label, 60));
      else throw new GameError('Operación de temporizador no válida');
      if (a.label !== undefined) live.timer.label = str(a.label, 60);
      break;
    }
    case 'score': {
      if (!teamExists({ event }, a.teamId)) throw new GameError('Equipo no válido');
      const pts = Math.round(num(a.points, 0));
      if (!pts) throw new GameError('Puntos no válidos');
      const kind = (['bonus', 'penalty', 'tiebreak', 'game'].includes(String(a.kind)) ? a.kind : pts > 0 ? 'bonus' : 'penalty') as ScoreKind;
      addScore(event, a.teamId, pts, str(a.reason, 160) || (pts > 0 ? 'Bonificación' : 'Penalización'), kind);
      setFx(event, pts > 0 ? 'correct' : 'wrong');
      break;
    }
    case 'score-delete': {
      event.scores = event.scores.filter((s) => s.id !== a.id);
      break;
    }
    case 'scores-reset': {
      event.scores = [];
      event.program.forEach((p) => (p.done = false));
      live.effects = [];
      break;
    }
    case 'card-give': {
      if (!teamExists({ event }, a.teamId)) throw new GameError('Equipo no válido');
      const type = (CARD_TYPES.includes(a.cardType as CardType) ? a.cardType : pickRandom(CARD_TYPES)) as CardType;
      (event.cards[a.teamId] ??= []).push({ id: uid(8), type, used: false, usedAt: null });
      setFx(event, 'card');
      announce(event, { title: `${CARD_DEFS[type].icon} ${CARD_DEFS[type].name}`, subtitle: `Nueva carta para ${teamName({ event }, a.teamId)}`, color: CARD_DEFS[type].color, icon: '🎴' });
      break;
    }
    case 'card-use': {
      if (!teamExists({ event }, a.teamId)) throw new GameError('Equipo no válido');
      const card = (event.cards[a.teamId] ?? []).find((c) => c.id === a.cardId && !c.used);
      if (!card) throw new GameError('Carta no disponible');
      const def = CARD_DEFS[card.type];
      const team = teamName({ event }, a.teamId);
      const target = teamExists({ event }, a.targetTeamId) ? a.targetTeamId : null;
      let subtitle = `${team} usa ${def.name}`;
      if (card.type === 'doble') {
        live.effects.push({ id: uid(6), type: 'doble', teamId: a.teamId, programItemId: currentItemId(event) });
        subtitle = `${team} duplica sus puntos en esta prueba`;
      } else if (card.type === 'robo') {
        if (!target || target === a.teamId) throw new GameError('Elige a quién robar');
        const amount = Math.max(1, Math.round(num(a.amount, 5)));
        addScore(event, target, -amount, `Robo de ${team}`, 'card');
        addScore(event, a.teamId, amount, `Robo a ${teamName({ event }, target)}`, 'card');
        subtitle = `${team} roba ${amount} puntos a ${teamName({ event }, target)}`;
      } else if (card.type === 'apuesta') {
        const amount = Math.max(1, Math.round(num(a.amount, 5)));
        live.effects.push({ id: uid(6), type: 'apuesta', teamId: a.teamId, programItemId: currentItemId(event), amount });
        subtitle = `${team} apuesta ${amount} puntos`;
      } else if (card.type === 'sabotaje') {
        if (!target || target === a.teamId) throw new GameError('Elige a quién sabotear');
        subtitle = `${teamName({ event }, target)}: ${str(a.note, 160) || pickRandom(SABOTAGES)}`;
      } else if (a.note) {
        subtitle = `${team}: ${str(a.note, 160)}`;
      }
      card.used = true;
      card.usedAt = now;
      setFx(event, 'card');
      announce(event, { title: `${def.icon} ${def.name}`, subtitle, color: def.color, icon: def.icon });
      break;
    }
    case 'bet-resolve': {
      const eff = live.effects.find((e) => e.id === a.effectId && e.type === 'apuesta');
      if (!eff) throw new GameError('Apuesta no encontrada');
      const amount = eff.amount ?? 0;
      if (a.won) addScore(event, eff.teamId, amount * 2, 'Apuesta ganada', 'card');
      else addScore(event, eff.teamId, -amount, 'Apuesta perdida', 'card');
      live.effects = live.effects.filter((e) => e.id !== eff.id);
      setFx(event, a.won ? 'fanfare' : 'wrong');
      announce(event, { title: a.won ? '🎲 ¡APUESTA GANADA!' : '🎲 APUESTA PERDIDA', subtitle: `${teamName({ event }, eff.teamId)} ${a.won ? '+' + amount * 2 : '-' + amount}`, color: a.won ? '#22c55e' : '#ef4444', icon: '🎲' });
      break;
    }
    case 'effect-remove':
      live.effects = live.effects.filter((e) => e.id !== a.id);
      break;
    case 'announce': {
      const title = str(a.title, 120);
      if (!title) throw new GameError('Escribe un mensaje');
      announce(event, { title, subtitle: str(a.subtitle, 200), color: str(a.color, 20) || '#facc15', icon: str(a.icon, 8) || '📢' });
      if (a.fx) setFx(event, a.fx as FxKind);
      break;
    }
    case 'announce-clear':
      live.announcement = null;
      break;
    case 'fx': {
      const kind = str(a.kind, 20) as FxKind;
      if (!['correct', 'wrong', 'pass', 'fanfare', 'whoosh', 'drum', 'card', 'tick', 'buzzer'].includes(kind)) throw new GameError('Efecto no válido');
      setFx(event, kind);
      break;
    }
    default:
      throw new GameError(`Acción desconocida: ${a.type}`);
  }
  live.rev++;
  saveEvent(event, { touch: false });
  notify(event.id);
}

/** Acción pública (p.ej. votos desde el móvil) */
export function applyPublicAction(event: EventDoc, a: LiveAction): { ok: boolean; error?: string } {
  const g = event.live.game;
  if (!g) return { ok: false, error: 'No hay juego en marcha' };
  const logic = LOGIC[g.key];
  if (!logic.publicAction) return { ok: false, error: 'Este juego no acepta votos' };
  const res = logic.publicAction(g.state as never, a as GameAction, makeCtx(event, Date.now()));
  if (res.ok) {
    event.live.rev++;
    saveEvent(event, { touch: false });
    notify(event.id);
  }
  return res;
}

export function publicLive(event: EventDoc): PublicLive {
  const now = Date.now();
  const live = event.live;
  const viewCtx: ViewCtx = { event, now, mediaUrl: (id) => mediaUrl(event.id, id) };
  return {
    eventId: event.id,
    name: event.name,
    code: event.code,
    teams: event.teams,
    totals: totals(event),
    recentScores: event.scores.slice(-8),
    cards: Object.fromEntries(Object.entries(event.cards).map(([k, v]) => [k, v.map((c) => ({ type: c.type, used: c.used }))])),
    screen: live.screen,
    program: event.program.map((p) => ({ id: p.id, game: p.game, title: p.title, points: p.points, seconds: p.seconds, done: p.done, enabled: p.enabled })),
    programIndex: live.programIndex,
    game: live.game ? { key: live.game.key, itemId: live.game.itemId, view: LOGIC[live.game.key].publicView(live.game.state as never, viewCtx) } : null,
    timer: live.timer,
    announcement: live.announcement,
    fx: live.fx,
    effects: live.effects,
    soundOnTv: event.settings.soundOnTv,
    rev: live.rev,
    serverNow: now,
  };
}

export function hostLive(event: EventDoc): HostLive {
  return {
    ...publicLive(event),
    gameState: event.live.game?.state ?? null,
    scores: event.scores,
    cardsFull: event.cards,
    contributionPools: poolCounts(event.id),
  };
}
