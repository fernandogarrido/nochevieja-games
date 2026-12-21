import { handle, HttpError, json, loadEvent, readJson } from '@/server/http';
import { checkPin, clearSession, hasRole, rateLimit, setSession, type Role } from '@/server/auth';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  return json({ name: event.name, host: await hasRole(event, 'host'), mod: await hasRole(event, 'mod'), hasModerator: !!event.auth.modHash });
});

export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  const body = await readJson<{ role?: Role; pin?: string }>(req);
  const role: Role = body.role === 'mod' ? 'mod' : 'host';
  const ip = req.headers.get('x-forwarded-for') ?? 'local';
  if (!rateLimit(`${event.id}:${role}:${ip}`)) throw new HttpError(429, 'Demasiados intentos. Espera 5 minutos.');
  if (!checkPin(event, role, String(body.pin ?? ''))) throw new HttpError(401, 'PIN incorrecto');
  await setSession(event, role);
  return json({ ok: true });
});

export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  const role: Role = new URL(req.url).searchParams.get('role') === 'mod' ? 'mod' : 'host';
  await clearSession(event.id, role);
  return json({ ok: true });
});
