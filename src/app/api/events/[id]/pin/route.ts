import { handle, HttpError, json, loadEvent, readJson, requireRole } from '@/server/http';
import { hashSecret, newSalt, setSession } from '@/server/auth';
import { saveEvent } from '@/server/store';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Cambia el PIN del presentador (cierra el resto de sesiones). */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const { newPin } = await readJson<{ newPin?: string }>(req);
  if (!newPin || newPin.length < 4) throw new HttpError(400, 'El PIN debe tener al menos 4 caracteres');
  event.auth.hostSalt = newSalt();
  event.auth.hostHash = hashSecret(newPin, event.auth.hostSalt);
  event.auth.version++;
  saveEvent(event);
  await setSession(event, 'host');
  return json({ ok: true });
});
