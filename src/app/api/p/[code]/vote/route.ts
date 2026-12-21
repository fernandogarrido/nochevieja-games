import { handle, HttpError, json, loadEventByCode, readJson } from '@/server/http';
import { applyPublicAction } from '@/server/live';
import { rateLimit } from '@/server/auth';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ code: string }> };

export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEventByCode((await params).code);
  if (!rateLimit(`vote:${event.id}:${req.headers.get('x-forwarded-for') ?? 'local'}`, 300, 10 * 60_000)) throw new HttpError(429, 'Demasiados votos');
  const body = await readJson<{ voterId?: string; name?: string }>(req);
  const res = applyPublicAction(event, { type: 'vote', voterId: body.voterId, name: body.name });
  if (!res.ok) throw new HttpError(400, res.error ?? 'No se pudo votar');
  return json({ ok: true });
});
