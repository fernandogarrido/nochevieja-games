import { handle, json, loadEventByCode } from '@/server/http';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ code: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEventByCode((await params).code);
  return json({ eventId: event.id, name: event.name, players: event.teams.flatMap((t) => t.players.map((p) => ({ id: p.id, name: p.name, teamId: t.id }))) });
});
