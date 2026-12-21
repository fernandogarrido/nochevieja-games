import { handle, HttpError, json, loadEventByCode } from '@/server/http';
import { saveUpload } from '@/server/media';
import { rateLimit } from '@/server/auth';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ code: string }> };

/** Foto de una aportación: queda sellada hasta que salga en el juego. */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEventByCode((await params).code);
  if (!event.settings.contributionsOpen) throw new HttpError(403, 'El buzón de aportaciones está cerrado');
  if (!rateLimit(`upload:${event.id}:${req.headers.get('x-forwarded-for') ?? 'local'}`, 60, 10 * 60_000)) throw new HttpError(429, 'Demasiadas subidas. Espera un poco.');
  const meta = await saveUpload(event, req, { sealed: true, allowVideo: false });
  return json({ mediaId: meta.id });
});
