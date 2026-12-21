import { handle, HttpError, json, loadEvent, readJson, requireRole } from '@/server/http';
import { hostEventView } from '@/server/views';
import { deleteEvent, saveEvent } from '@/server/store';
import { notify } from '@/server/bus';
import { GAME_KEYS } from '@/lib/games-meta';
import type { EventSettings, ProgramItem, Team } from '@/lib/types';
import { uid } from '@/lib/text';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  return json(hostEventView(event));
});

function cleanTeams(input: unknown, prev: Team[]): Team[] {
  if (!Array.isArray(input) || input.length < 2 || input.length > 8) throw new HttpError(400, 'Debe haber entre 2 y 8 equipos');
  return input.map((t: Record<string, unknown>) => {
    const old = prev.find((p) => p.id === t.id);
    const players = Array.isArray(t.players) ? (t.players as Record<string, unknown>[]).slice(0, 30) : [];
    return {
      id: old ? old.id : uid(8),
      name: String(t.name ?? '').trim().slice(0, 60) || 'Equipo',
      color: /^#[0-9a-fA-F]{6}$/.test(String(t.color)) ? String(t.color) : '#3b82f6',
      avatar: String(t.avatar ?? '🎉').slice(0, 200),
      players: players
        .map((p) => ({ id: typeof p.id === 'string' && p.id.length <= 20 ? p.id : uid(8), name: String(p.name ?? '').trim().slice(0, 60) }))
        .filter((p) => p.name),
    };
  });
}

function cleanProgram(input: unknown, prev: ProgramItem[]): ProgramItem[] {
  if (!Array.isArray(input) || input.length > 60) throw new HttpError(400, 'Programa no válido');
  return input
    .filter((p: Record<string, unknown>) => GAME_KEYS.includes(p.game as never))
    .map((p: Record<string, unknown>) => {
      const old = prev.find((x) => x.id === p.id);
      return {
        id: old ? old.id : uid(8),
        game: p.game as ProgramItem['game'],
        title: String(p.title ?? '').slice(0, 80) || 'Prueba',
        points: Math.max(-100, Math.min(1000, Number(p.points) || 0)),
        seconds: Math.max(5, Math.min(3600, Number(p.seconds) || 60)),
        enabled: p.enabled !== false,
        done: !!p.done,
      };
    });
}

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const body = await readJson(req);
  if (typeof body.name === 'string') event.name = body.name.trim().slice(0, 80) || event.name;
  if (body.teams !== undefined) {
    event.teams = cleanTeams(body.teams, event.teams);
    for (const t of event.teams) event.cards[t.id] ??= [];
  }
  if (body.program !== undefined) {
    const before = event.live.programIndex !== null ? event.program[event.live.programIndex]?.id : null;
    event.program = cleanProgram(body.program, event.program);
    const idx = before ? event.program.findIndex((p) => p.id === before) : -1;
    event.live.programIndex = idx >= 0 ? idx : null;
    if (idx < 0) {
      event.live.game = null;
      if (event.live.screen === 'game' || event.live.screen === 'intro') event.live.screen = 'lobby';
    }
  }
  if (body.settings && typeof body.settings === 'object') {
    const st = body.settings as Partial<EventSettings>;
    if (typeof st.style === 'string') event.settings.style = st.style.slice(0, 80);
    if (typeof st.publicUrl === 'string') event.settings.publicUrl = st.publicUrl.trim().replace(/\/+$/, '').slice(0, 200);
    if (typeof st.soundOnTv === 'boolean') event.settings.soundOnTv = st.soundOnTv;
    if (typeof st.contributionsOpen === 'boolean') event.settings.contributionsOpen = st.contributionsOpen;
    if (st.moderation === 'auto' || st.moderation === 'moderador') event.settings.moderation = st.moderation;
  }
  event.live.rev++;
  saveEvent(event);
  notify(event.id);
  return json(hostEventView(event));
});

export const DELETE = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  await deleteEvent(event.id);
  return json({ ok: true });
});
