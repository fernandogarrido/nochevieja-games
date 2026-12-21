import fs from 'node:fs';
import { Readable } from 'node:stream';
import { handle, HttpError, loadEvent } from '@/server/http';
import { hasRole } from '@/server/auth';
import { mediaPath } from '@/server/media';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ eventId: string; mediaId: string }> };

export const GET = handle(async (req: Request, { params }: Ctx) => {
  const { eventId, mediaId } = await params;
  const event = loadEvent(eventId);
  const m = event.media[mediaId];
  if (!m) throw new HttpError(404, 'No encontrado');
  // Las fotos de aportaciones secretas solo se sirven al moderador o cuando ya han salido en el juego.
  if (m.sealed && !m.revealed && !(await hasRole(event, 'mod'))) throw new HttpError(403, 'Contenido secreto todavía no revelado');
  const file = mediaPath(event, m);
  let stat: fs.Stats;
  try {
    stat = fs.statSync(file);
  } catch {
    throw new HttpError(404, 'Archivo no encontrado');
  }
  const headers: Record<string, string> = {
    'Content-Type': m.mime,
    'Accept-Ranges': 'bytes',
    'Cache-Control': m.sealed ? 'private, no-store' : 'private, max-age=3600',
  };
  const range = req.headers.get('range');
  if (range) {
    const match = range.match(/bytes=(\d*)-(\d*)/);
    let start = match && match[1] ? Number(match[1]) : 0;
    let end = match && match[2] ? Number(match[2]) : stat.size - 1;
    if (match && !match[1] && match[2]) {
      start = Math.max(0, stat.size - Number(match[2]));
      end = stat.size - 1;
    }
    if (start >= stat.size || end >= stat.size || start > end) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${stat.size}` } });
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    headers['Content-Length'] = String(end - start + 1);
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, { status: 206, headers });
  }
  headers['Content-Length'] = String(stat.size);
  return new Response(Readable.toWeb(fs.createReadStream(file)) as ReadableStream, { status: 200, headers });
});
