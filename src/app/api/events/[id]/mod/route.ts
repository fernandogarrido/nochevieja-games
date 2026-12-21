import { handle, HttpError, json, loadEvent, readJson, requireRole } from '@/server/http';
import { getContributions, saveContributions } from '@/server/store';
import { deleteMedia, } from '@/server/media';
import { mediaUrl } from '@/server/live';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Solo el moderador (con su propio PIN) puede leer y moderar las aportaciones. */
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'mod');
  const list = getContributions(event.id).map(({ deleteTokenHash: _t, ...c }) => ({ ...c, mediaUrl: c.mediaId ? mediaUrl(event.id, c.mediaId) : null }));
  return json({ name: event.name, contributions: list.sort((a, b) => b.createdAt - a.createdAt) });
});

export const PATCH = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'mod');
  const { id, status } = await readJson<{ id?: string; status?: string }>(req);
  const c = getContributions(event.id).find((x) => x.id === id);
  if (!c) throw new HttpError(404, 'Aportación no encontrada');
  if (status !== 'ok' && status !== 'approved' && status !== 'rejected') throw new HttpError(400, 'Estado no válido');
  c.status = status;
  saveContributions(event.id);
  return json({ ok: true });
});

export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'mod');
  const id = new URL(req.url).searchParams.get('cid');
  const list = getContributions(event.id);
  const i = list.findIndex((x) => x.id === id);
  if (i < 0) throw new HttpError(404, 'Aportación no encontrada');
  const [c] = list.splice(i, 1);
  if (c.mediaId) await deleteMedia(event, c.mediaId);
  saveContributions(event.id);
  return json({ ok: true });
});
