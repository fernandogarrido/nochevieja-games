import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import type { EventDoc } from '@/lib/types';
import { createEventDoc } from '@/engine/factory';
import { applyLiveAction, publicLive, totals } from '@/engine/live';
import { patchEvent, replaceContent } from '@/engine/content';
import { buildBackup, importBackup } from '@/engine/backup';
import { getEventDoc, getMediaBlob, listEventDocs, putEventDoc, putMediaBlob } from '@/engine/db';
import type { RoscoState } from '@/games/rosco/logic';

let ev: EventDoc;
const idx = (game: string) => ev.program.findIndex((p) => p.game === game);
const total = (teamId: string) => totals(ev).find((t) => t.teamId === teamId)!.total;
const game = (action: Record<string, unknown>) => applyLiveAction(ev, { type: 'game', action: action as { type: string } });

beforeEach(() => {
  ev = createEventDoc({ name: 'Test' });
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

describe('frases, juicio y configuración', () => {
  it('¿Quién dijo eso?: el autor no llega al escenario hasta revelar', () => {
    ev.content.phrases = [{ id: 'f1', text: 'Esta noche no salgo', author: 'Jugador 1', context: '' }];
    applyLiveAction(ev, { type: 'start-game', index: idx('quien-dijo') });
    game({ type: 'draw', source: 'manual' });
    const pub = JSON.stringify(publicLive(ev));
    expect(pub).toContain('Esta noche no salgo');
    expect(pub).toContain('"author":null');
    game({ type: 'pick', teamId: ev.teams[0].id, name: 'Jugador 1' });
    game({ type: 'reveal' });
    expect(JSON.stringify(publicLive(ev))).toContain('"author":"Jugador 1"');
    expect(total(ev.teams[0].id)).toBe(ev.program[idx('quien-dijo')].points);
  });

  it('juicio: votación a mano alzada contada por quien presenta', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('juicio') });
    game({ type: 'draw', source: 'banco' });
    game({ type: 'hand', name: 'Jugador 2', delta: 1 });
    game({ type: 'hand', name: 'Jugador 2', delta: 1 });
    game({ type: 'hand', name: 'Jugador 3', delta: 1 });
    game({ type: 'hand', name: 'Jugador 3', delta: -1 });
    expect(() => game({ type: 'hand', name: 'Nadie', delta: 1 })).toThrow();
    const before = publicLive(ev).game!.view as { tally: Record<string, number>; voteCount: number };
    expect(before.tally).toEqual({});
    expect(before.voteCount).toBe(2);
    game({ type: 'pick', teamId: ev.teams[1].id, name: 'Jugador 2' });
    game({ type: 'reveal' });
    const v = publicLive(ev).game!.view as { verdict: string[]; tally: Record<string, number> };
    expect(v.verdict).toEqual(['Jugador 2']);
    expect(v.tally).toEqual({ 'Jugador 2': 2 });
    expect(total(ev.teams[1].id)).toBe(ev.program[idx('juicio')].points);
  });

  it('valida equipos y contenido al guardar', () => {
    expect(() => patchEvent(ev, { teams: [ev.teams[0]] })).toThrow();
    patchEvent(ev, { teams: [...ev.teams, { name: 'Nuevo', color: 'rojo', players: [{ name: ' Ana ' }, { name: '' }] }] });
    const t = ev.teams[3];
    expect(t.color).toBe('#3b82f6');
    expect(t.players.map((p) => p.name)).toEqual(['Ana']);
    expect(ev.cards[t.id]).toEqual([]);
    const r = replaceContent(ev, 'phrases', [{ text: 'Hola', author: 'Bea' }, { text: '' }]);
    expect(r).toEqual({ ok: true, count: 1 });
  });

  it('cambiar el programa quita la prueba en juego si se borra', () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('mimica') });
    patchEvent(ev, { program: ev.program.filter((p) => p.game !== 'mimica') });
    expect(ev.live.game).toBeNull();
    expect(ev.live.screen).toBe('lobby');
  });
});

describe('guardado en el móvil y copias', () => {
  it('guarda y recupera el evento completo, con el estado del juego', async () => {
    applyLiveAction(ev, { type: 'start-game', index: idx('rosco') });
    applyLiveAction(ev, { type: 'score', teamId: ev.teams[0].id, points: 3 });
    await putEventDoc(ev);
    const back = await getEventDoc(ev.id);
    expect(back?.live.game?.key).toBe('rosco');
    expect(back && totals(back)[0].total).toBe(3);
    expect((await listEventDocs()).some((e) => e.id === ev.id)).toBe(true);
  });

  it('la copia de seguridad incluye fotos y se importa como evento nuevo', async () => {
    const img = new Blob([new Uint8Array([137, 80, 78, 71, 1, 2, 3])], { type: 'image/png' });
    await putMediaBlob('foto1', img);
    ev.media.foto1 = { id: 'foto1', kind: 'image', mime: 'image/png', size: img.size, name: 'peque.png', createdAt: 1 };
    ev.media.video1 = { id: 'video1', kind: 'video', mime: 'video/mp4', size: 10, name: 'v.mp4', createdAt: 1 };
    await putMediaBlob('video1', new Blob(['xxxxxxxxxx'], { type: 'video/mp4' }));
    replaceContent(ev, 'photos', [{ mediaId: 'foto1', who: 'Jugador 4', kind: 'peque' }]);
    replaceContent(ev, 'videos', [{ mediaId: 'video1', title: 'Caída', seconds: 20 }, { url: 'https://youtu.be/abc', title: 'Link', seconds: 30 }]);
    ev.teams[0].avatar = 'media:foto1';
    await putEventDoc(ev);

    const { blob, skippedVideos } = await buildBackup(ev, { videos: false });
    expect(skippedVideos).toBe(1);
    const copy = await importBackup(await blob.text());
    expect(copy.id).not.toBe(ev.id);
    expect(copy.content.photos).toHaveLength(1);
    expect(copy.content.photos[0].who).toBe('Jugador 4');
    const newId = copy.content.photos[0].mediaId;
    expect(newId).not.toBe('foto1');
    const restored = await getMediaBlob(newId);
    expect(new Uint8Array(await restored!.arrayBuffer())).toEqual(new Uint8Array([137, 80, 78, 71, 1, 2, 3]));
    expect(copy.teams[0].avatar).toBe(`media:${newId}`);
    // el vídeo del móvil no viajó; el enlace sí
    expect(copy.content.videos.map((v) => v.title)).toEqual(['Link']);
    expect(copy.scores).toEqual([]);

    const full = await importBackup(await (await buildBackup(ev, { videos: true })).blob.text());
    expect(full.content.videos).toHaveLength(2);
  });

  it('rechaza archivos que no son copias', async () => {
    await expect(importBackup('{"hola":1}')).rejects.toThrow();
    await expect(importBackup('no json')).rejects.toThrow();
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
