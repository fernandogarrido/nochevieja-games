import { beforeEach, describe, expect, it } from 'vitest';
import type { EventDoc } from '@/lib/types';
import { createEventDoc } from '@/server/factory';
import { createEvent, getContributions } from '@/server/store';
import { applyLiveAction, applyPublicAction, hostLive, publicLive, totals } from '@/server/live';
import { addContribution, drawContribution, generateRoscos, summarize } from '@/server/contributions';
import { hostEventView } from '@/server/views';
import type { RoscoState } from '@/games/rosco/logic';

let ev: EventDoc;
const idx = (game: string) => ev.program.findIndex((p) => p.game === game);
const total = (teamId: string) => totals(ev).find((t) => t.teamId === teamId)!.total;
const game = (action: Record<string, unknown>) => applyLiveAction(ev, { type: 'game', action: action as { type: string } });

beforeEach(async () => {
  ev = createEventDoc({ name: 'Test', hostPin: '1234' });
  await createEvent(ev);
});

describe('rosco en directo', () => {
  it('juega turnos, puntúa y no filtra respuestas a la TV', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('rosco') });
    game({ type: 'begin' });
    const [a, b] = ev.teams;
    game({ type: 'start' });
    game({ type: 'correct' });
    expect(total(a.id)).toBe(1);
    // la TV nunca recibe la respuesta de la letra actual
    const pub = JSON.stringify(publicLive(ev));
    expect(pub).not.toContain('"Ballena"');
    expect(pub).toContain('Mamífero marino');
    game({ type: 'wrong' }); // falla la B -> turno al equipo 2 y rebote
    const s = ev.live.game!.state as RoscoState;
    expect(s.active).toBe(b.id);
    expect(s.rebote?.teamId).toBe(a.id);
    game({ type: 'rebote-open' });
    game({ type: 'rebote-result', teamId: b.id });
    expect(total(b.id)).toBe(1);
    // tras el rebote la respuesta queda revelada
    expect(JSON.stringify(publicLive(ev))).toContain('"Ballena"');
    game({ type: 'pass' });
    expect((ev.live.game!.state as RoscoState).active).toBe(ev.teams[2].id);
    game({ type: 'finish' });
    expect((ev.live.game!.state as RoscoState).phase).toBe('finished');
  });

  it('carta DOBLE duplica los puntos del equipo en la prueba actual', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('rosco') });
    const a = ev.teams[0];
    applyLiveAction(ev, { type: 'card-give', teamId: a.id, cardType: 'doble' });
    applyLiveAction(ev, { type: 'card-use', teamId: a.id, cardId: ev.cards[a.id][0].id });
    game({ type: 'begin' });
    game({ type: 'correct' });
    expect(total(a.id)).toBe(2);
  });
});

describe('cartas y marcador', () => {
  it('robo transfiere puntos y apuesta se resuelve', () => {
    const [a, b] = ev.teams;
    applyLiveAction(ev, { type: 'score', teamId: b.id, points: 10 });
    applyLiveAction(ev, { type: 'card-give', teamId: a.id, cardType: 'robo' });
    applyLiveAction(ev, { type: 'card-use', teamId: a.id, cardId: ev.cards[a.id][0].id, targetTeamId: b.id, amount: 4 });
    expect(total(a.id)).toBe(4);
    expect(total(b.id)).toBe(6);
    expect(() => applyLiveAction(ev, { type: 'card-use', teamId: a.id, cardId: ev.cards[a.id][0].id, targetTeamId: b.id })).toThrow();
    applyLiveAction(ev, { type: 'card-give', teamId: b.id, cardType: 'apuesta' });
    applyLiveAction(ev, { type: 'card-use', teamId: b.id, cardId: ev.cards[b.id][0].id, amount: 3 });
    applyLiveAction(ev, { type: 'bet-resolve', effectId: ev.live.effects[0].id, won: false });
    expect(total(b.id)).toBe(3);
  });

  it('borrar una entrada del historial corrige el total', () => {
    const a = ev.teams[0];
    applyLiveAction(ev, { type: 'score', teamId: a.id, points: 7, reason: 'x' });
    applyLiveAction(ev, { type: 'score-delete', id: ev.scores[0].id });
    expect(total(a.id)).toBe(0);
  });
});

describe('privacidad de las aportaciones', () => {
  it('el presentador solo ve recuentos y la TV no ve el autor hasta revelar', () => {
    const r = addContribution(ev, { type: 'frase', data: { text: 'Esta noche no salgo', author: 'Jugador 1' } });
    expect(r.ok).toBe(true);
    const sum = summarize(ev.id);
    expect(sum.byType.frase.available).toBe(1);
    expect(JSON.stringify(sum)).not.toContain('Esta noche');
    expect(JSON.stringify(hostLive(ev))).not.toContain('Esta noche');

    applyLiveAction(ev, { type: 'start-game', index: idx('quien-dijo') });
    game({ type: 'draw', source: 'secreta' });
    const pub = JSON.stringify(publicLive(ev));
    expect(pub).toContain('Esta noche no salgo');
    expect(pub).not.toContain('"author":"Jugador 1"');
    game({ type: 'pick', teamId: ev.teams[0].id, name: 'Jugador 1' });
    game({ type: 'reveal' });
    expect(JSON.stringify(publicLive(ev))).toContain('"author":"Jugador 1"');
    expect(total(ev.teams[0].id)).toBe(ev.program[idx('quien-dijo')].points);
    expect(summarize(ev.id).used).toBe(1);
  });

  it('rechaza preguntas de rosco que no encajan con su letra', () => {
    const r = addContribution(ev, { type: 'rosco', data: { letter: 'B', mode: 'empieza', definition: 'Capital de Grecia', answer: 'Atenas' } });
    expect(r.ok).toBe(false);
  });

  it('el contenido marcado como ofensivo no entra en juego sin aprobación', () => {
    const r = addContribution(ev, { type: 'acusacion', data: { text: '¿Quién es más subnormal?' } });
    expect(r.ok && r.flagged).toBe(true);
    expect(drawContribution(ev, ['acusacion'], 'test')).toBeNull();
    getContributions(ev.id)[0].status = 'approved';
    expect(drawContribution(ev, ['acusacion'], 'test')).not.toBeNull();
  });

  it('en modo moderador nada se juega hasta que se aprueba', () => {
    ev.settings.moderation = 'moderador';
    addContribution(ev, { type: 'frase', data: { text: 'Mañana empiezo el gimnasio', author: 'Jugador 2' } });
    expect(summarize(ev.id).available).toBe(0);
    expect(summarize(ev.id).pendingReview).toBe(1);
    expect(drawContribution(ev, ['frase'], 'test')).toBeNull();
    getContributions(ev.id)[0].status = 'approved';
    expect(summarize(ev.id).available).toBe(1);
    expect(drawContribution(ev, ['frase'], 'test')?.data.text).toBe('Mañana empiezo el gimnasio');
  });

  it('los roscos generados con aportaciones quedan sellados para el presentador', () => {
    addContribution(ev, { type: 'rosco', data: { letter: 'A', mode: 'empieza', definition: 'Pueblo de la casa rural del verano pasado', answer: 'Albarracín' } });
    const g = generateRoscos(ev, 1, true, 'Secreto');
    ev.content.roscos.push(...g.roscos);
    expect(g.fromContrib).toBe(1);
    const view = JSON.stringify(hostEventView(ev));
    expect(view).not.toContain('Albarracín');
    expect(view).not.toContain('casa rural');
    expect(g.roscos[0].sealed).toBe(true);
    expect(g.roscos[0].questions).toHaveLength(27);
  });

  it('votación del juicio desde móviles', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('juicio') });
    game({ type: 'draw', source: 'banco' });
    expect(applyPublicAction(ev, { type: 'vote', voterId: 'p1', name: 'Jugador 2' }).ok).toBe(false); // cerrada
    game({ type: 'vote-open' });
    expect(applyPublicAction(ev, { type: 'vote', voterId: 'p1', name: 'Jugador 2' }).ok).toBe(true);
    expect(applyPublicAction(ev, { type: 'vote', voterId: 'p2', name: 'Jugador 2' }).ok).toBe(true);
    expect(applyPublicAction(ev, { type: 'vote', voterId: 'p3', name: 'Nadie' }).ok).toBe(false);
    const pubBefore = publicLive(ev).game!.view as { tally: Record<string, number> };
    expect(pubBefore.tally).toEqual({});
    game({ type: 'pick', teamId: ev.teams[1].id, name: 'Jugador 2' });
    game({ type: 'reveal' });
    const v = publicLive(ev).game!.view as { verdict: string[] };
    expect(v.verdict).toEqual(['Jugador 2']);
    expect(total(ev.teams[1].id)).toBe(ev.program[idx('juicio')].points);
  });
});

describe('otros juegos', () => {
  it('desafío: estimación premia al más cercano y oculta la respuesta antes', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('desafio') });
    const q = ev.content.quiz.find((x) => x.type === 'estimacion')!;
    game({ type: 'pick', questionId: q.id });
    expect(JSON.stringify(publicLive(ev).game!.view)).not.toContain(`"answer":"${q.answer}"`);
    const [a, b] = ev.teams;
    game({ type: 'answer', teamId: a.id, value: String(Number(q.answer) + 5) });
    game({ type: 'answer', teamId: b.id, value: String(Number(q.answer) - 50) });
    game({ type: 'reveal' });
    expect(total(a.id)).toBeGreaterThan(0);
    expect(total(b.id)).toBe(0);
  });

  it('mímica nunca envía la palabra a la TV', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('mimica') });
    game({ type: 'start-turn', teamId: ev.teams[0].id });
    const word = (ev.live.game!.state as { card: { word: string } }).card.word;
    expect(JSON.stringify(publicLive(ev))).not.toContain(`"${word}"`);
    game({ type: 'hit' });
    expect(total(ev.teams[0].id)).toBe(1);
  });

  it('gymkana: aprobar suma puntos y revela letras de la palabra secreta', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('gymkana') });
    game({ type: 'build', mode: 'retos', count: 3, rotation: ev.teams[0].id, secretWord: 'UVAS' });
    const pts = (ev.live.game!.state as { chain: { points: number }[] }).chain[0].points;
    game({ type: 'approve' });
    expect(total(ev.teams[0].id)).toBe(pts);
    expect((publicLive(ev).game!.view as { secretWord: string }).secretWord).toBe('U___');
  });

  it('no te rías: los supervivientes puntúan', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('no-te-rias') });
    game({ type: 'setup', mode: 'equipo', teamIds: [ev.teams[0].id], water: true });
    const s = ev.live.game!.state as { participants: { key: string }[] };
    expect(s.participants).toHaveLength(6);
    game({ type: 'lose', key: s.participants[0].key });
    game({ type: 'award' });
    expect(total(ev.teams[0].id)).toBe(5 * ev.program[idx('no-te-rias')].points);
  });
});
