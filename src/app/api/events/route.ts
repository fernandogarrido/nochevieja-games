import { createEvent, listEvents } from '@/server/store';
import { createEventDoc } from '@/server/factory';
import { handle, HttpError, json, readJson } from '@/server/http';
import { hasRole, setSession } from '@/server/auth';

export const dynamic = 'force-dynamic';

export const GET = handle(async () => {
  const events = await Promise.all(
    listEvents().map(async (e) => ({
      id: e.id, name: e.name, createdAt: e.createdAt, updatedAt: e.updatedAt, teams: e.teams.length,
      players: e.teams.reduce((a, t) => a + t.players.length, 0), isHost: await hasRole(e, 'host'),
    })),
  );
  return json({ events });
});

export const POST = handle(async (req: Request) => {
  const body = await readJson<{ name?: string; hostPin?: string; teamCount?: number; perTeam?: number }>(req);
  const pin = String(body.hostPin ?? '');
  if (pin.length < 4) throw new HttpError(400, 'El PIN debe tener al menos 4 caracteres');
  const doc = createEventDoc({
    name: String(body.name ?? 'NOCHEVIEJA GAMES').slice(0, 80),
    hostPin: pin,
    teamCount: Math.max(2, Math.min(6, Number(body.teamCount) || 3)),
    perTeam: Math.max(0, Math.min(15, Number(body.perTeam ?? 6))),
  });
  await createEvent(doc);
  await setSession(doc, 'host');
  return json({ id: doc.id, code: doc.code });
});
