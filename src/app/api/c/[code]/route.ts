import { handle, HttpError, json, loadEventByCode, readJson } from '@/server/http';
import { addContribution } from '@/server/contributions';
import { rateLimit } from '@/server/auth';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ code: string }> };

/** Datos públicos mínimos para el formulario de aportaciones. */
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEventByCode((await params).code);
  return json({
    name: event.name,
    open: event.settings.contributionsOpen,
    teams: event.teams.map((t) => ({ name: t.name, color: t.color, avatar: t.avatar, players: t.players.map((p) => p.name) })),
  });
});

export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEventByCode((await params).code);
  if (!event.settings.contributionsOpen) throw new HttpError(403, 'El buzón de aportaciones está cerrado');
  if (!rateLimit(`contrib:${event.id}:${req.headers.get('x-forwarded-for') ?? 'local'}`, 120, 10 * 60_000)) throw new HttpError(429, 'Vas muy rápido. Espera un poco.');
  const body = await readJson<{ type?: string; author?: string; data?: Record<string, unknown>; mediaId?: string }>(req);
  const res = addContribution(event, { type: String(body.type), author: body.author ?? null, data: body.data ?? {}, mediaId: body.mediaId });
  if (!res.ok) throw new HttpError(400, res.error);
  return json({ id: res.id, token: res.token, flagged: res.flagged });
});
