import fsp from 'node:fs/promises';
import path from 'node:path';
import { handle, json, loadEvent, readJson, requireRole } from '@/server/http';
import { createEvent, mediaDir } from '@/server/store';
import { setSession } from '@/server/auth';
import { defaultLive, newCode } from '@/server/factory';
import { uid } from '@/lib/text';
import type { EventDoc } from '@/lib/types';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Duplica un evento para reutilizarlo (mismo PIN, marcador a cero, sin aportaciones secretas). */
export const POST = handle(async (req: Request, { params }: Ctx) => {
  const src = loadEvent((await params).id);
  await requireRole(src, 'host');
  const body = await readJson<{ name?: string }>(req);
  const copy: EventDoc = JSON.parse(JSON.stringify(src));
  copy.id = uid(14);
  copy.code = newCode();
  copy.name = String(body.name || `${src.name} (copia)`).slice(0, 80);
  copy.createdAt = copy.updatedAt = Date.now();
  copy.scores = [];
  copy.cards = Object.fromEntries(copy.teams.map((t) => [t.id, []]));
  copy.live = defaultLive();
  copy.program.forEach((p) => (p.done = false));
  copy.auth.modHash = copy.auth.modSalt = copy.auth.modInviteHash = null;
  // Los roscos sellados dependen de aportaciones del evento original: no se copian.
  copy.content.roscos = copy.content.roscos.filter((r) => !r.sealed);
  copy.media = Object.fromEntries(Object.entries(copy.media).filter(([, m]) => !m.sealed));
  await createEvent(copy);
  for (const m of Object.values(copy.media)) {
    await fsp.copyFile(path.join(mediaDir(src.id), m.file), path.join(mediaDir(copy.id), m.file)).catch(() => {});
  }
  await setSession(copy, 'host');
  return json({ id: copy.id });
});
