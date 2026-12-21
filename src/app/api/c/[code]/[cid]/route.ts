import { handle, HttpError, json, loadEventByCode } from '@/server/http';
import { getContributions, saveContributions } from '@/server/store';
import { safeEqual, sha256 } from '@/server/auth';
import { deleteMedia } from '@/server/media';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ code: string; cid: string }> };

/** El autor puede retirar su aportación con el token que recibió al enviarla. */
export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  const { code, cid } = await params;
  const event = loadEventByCode(code);
  const token = req.headers.get('x-delete-token') ?? '';
  const list = getContributions(event.id);
  const i = list.findIndex((c) => c.id === cid);
  if (i < 0) throw new HttpError(404, 'Aportación no encontrada');
  if (!token || !safeEqual(sha256(token), list[i].deleteTokenHash)) throw new HttpError(403, 'No puedes borrar esta aportación');
  if (list[i].usedAt) throw new HttpError(409, 'Esta aportación ya ha salido en el concurso');
  const [c] = list.splice(i, 1);
  if (c.mediaId) await deleteMedia(event, c.mediaId);
  saveContributions(event.id);
  return json({ ok: true });
});
