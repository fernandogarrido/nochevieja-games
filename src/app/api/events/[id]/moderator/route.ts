import { handle, HttpError, json, loadEvent, readJson, requireRole } from '@/server/http';
import { hashSecret, newSalt, randomToken, rateLimit, safeEqual, setSession, sha256 } from '@/server/auth';
import { saveEvent } from '@/server/store';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/**
 * El presentador genera una invitación de un solo uso para el moderador.
 * El moderador elige su propio PIN: el presentador nunca lo conoce y por tanto
 * no puede leer las aportaciones. Generar una nueva invitación revoca al moderador anterior.
 */
export const POST = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const token = randomToken(18);
  event.auth.modInviteHash = sha256(token);
  event.auth.modHash = null;
  event.auth.modSalt = null;
  event.auth.version++; // invalida sesiones de moderación anteriores (y obliga al presentador a reentrar)
  saveEvent(event);
  // El presentador sigue dentro: renovamos su cookie con la nueva versión
  await setSession(event, 'host');
  return json({ token });
});

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  const { token, pin } = await readJson<{ token?: string; pin?: string }>(req);
  if (!rateLimit(`${event.id}:invite:${req.headers.get('x-forwarded-for') ?? 'local'}`)) throw new HttpError(429, 'Demasiados intentos');
  if (!event.auth.modInviteHash || !token || !safeEqual(sha256(token), event.auth.modInviteHash)) throw new HttpError(401, 'Invitación no válida o ya usada');
  if (!pin || pin.length < 4) throw new HttpError(400, 'El PIN debe tener al menos 4 caracteres');
  event.auth.modSalt = newSalt();
  event.auth.modHash = hashSecret(pin, event.auth.modSalt);
  event.auth.modInviteHash = null;
  saveEvent(event);
  await setSession(event, 'mod');
  return json({ ok: true });
});
