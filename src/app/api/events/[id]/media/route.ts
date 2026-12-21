import { handle, json, loadEvent, requireRole } from '@/server/http';
import { deleteMedia, saveUpload } from '@/server/media';
import { HttpError } from '@/server/http';
import { mediaUrl } from '@/server/live';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Subida en crudo: body = archivo, Content-Type = tipo MIME, X-Filename = nombre */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const meta = await saveUpload(event, req, { sealed: false, allowVideo: true });
  return json({ id: meta.id, url: mediaUrl(event.id, meta.id), kind: meta.kind, name: meta.name, size: meta.size });
});

/** Borra un archivo subido por el presentador (nunca los de aportaciones secretas). */
export const DELETE = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const mid = new URL(req.url).searchParams.get('mid') ?? '';
  const m = event.media[mid];
  if (!m) throw new HttpError(404, 'Archivo no encontrado');
  if (m.sealed) throw new HttpError(403, 'No se pueden borrar archivos de aportaciones secretas');
  await deleteMedia(event, mid);
  return json({ ok: true });
});
