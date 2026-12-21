import 'server-only';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { EventDoc, MediaMeta } from '@/lib/types';
import { uid } from '@/lib/text';
import { HttpError } from './http';
import { mediaDir, saveEvent } from './store';

const EXT: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/heic': 'heic', 'image/heif': 'heif', 'image/avif': 'avif',
  'video/mp4': 'mp4', 'video/webm': 'webm', 'video/quicktime': 'mov', 'video/ogg': 'ogv', 'video/x-m4v': 'm4v',
};

export const LIMITS = { image: 15 * 1024 * 1024, video: 1024 * 1024 * 1024 };

/** Guarda en disco el cuerpo de la petición (subida en crudo, sin cargarla entera en memoria). */
export async function saveUpload(event: EventDoc, req: Request, opts: { sealed: boolean; allowVideo: boolean }): Promise<MediaMeta> {
  const mime = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const ext = EXT[mime];
  const kind = mime.startsWith('video/') ? 'video' : mime.startsWith('image/') ? 'image' : null;
  if (!ext || !kind) throw new HttpError(415, 'Formato no admitido (usa JPG, PNG, WEBP, GIF, HEIC, MP4, WEBM o MOV)');
  if (kind === 'video' && !opts.allowVideo) throw new HttpError(415, 'Aquí solo se admiten imágenes');
  const declared = Number(req.headers.get('content-length') || 0);
  const limit = LIMITS[kind];
  if (declared > limit) throw new HttpError(413, `Archivo demasiado grande (máx. ${Math.round(limit / 1024 / 1024)} MB)`);
  if (!req.body) throw new HttpError(400, 'Archivo vacío');
  const id = uid(16);
  const file = `${id}.${ext}`;
  const dir = mediaDir(event.id);
  await fsp.mkdir(dir, { recursive: true });
  const full = path.join(/*turbopackIgnore: true*/ dir, file);
  let size = 0;
  const counter = new Transform({
    transform(chunk, _enc, cb) {
      size += chunk.length;
      if (size > limit) cb(new HttpError(413, 'Archivo demasiado grande'));
      else cb(null, chunk);
    },
  });
  try {
    await pipeline(Readable.fromWeb(req.body as never), counter, fs.createWriteStream(full));
  } catch (err) {
    await fsp.rm(full, { force: true });
    throw err instanceof HttpError ? err : new HttpError(400, 'Error al subir el archivo');
  }
  if (!size) {
    await fsp.rm(full, { force: true });
    throw new HttpError(400, 'Archivo vacío');
  }
  const name = decodeURIComponent(req.headers.get('x-filename') || file).slice(0, 120);
  const meta: MediaMeta = { id, kind, mime, size, file, name, sealed: opts.sealed, revealed: false, createdAt: Date.now() };
  event.media[id] = meta;
  saveEvent(event, { touch: false });
  return meta;
}

export async function deleteMedia(event: EventDoc, id: string) {
  const m = event.media[id];
  if (!m) return;
  delete event.media[id];
  await fsp.rm(path.join(/*turbopackIgnore: true*/ mediaDir(event.id), m.file), { force: true });
  saveEvent(event, { touch: false });
}

export function mediaPath(event: EventDoc, m: MediaMeta) {
  return path.join(/*turbopackIgnore: true*/ mediaDir(event.id), m.file);
}
