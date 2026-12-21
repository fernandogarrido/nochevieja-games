import { handle, HttpError, json, loadEvent, readJson, requireRole } from '@/server/http';
import { hostEventView, replaceContent } from '@/server/views';
import { saveEvent } from '@/server/store';
import type { ContentKind } from '@/lib/types';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string; kind: string }> };

export const PUT = handle(async (req: Request, { params }: Ctx) => {
  const { id, kind } = await params;
  const event = loadEvent(id);
  await requireRole(event, 'host');
  const body = await readJson<{ items?: unknown }>(req, 20_000_000);
  const res = replaceContent(event, kind as ContentKind, body.items);
  if (!res.ok) throw new HttpError(400, res.error);
  saveEvent(event);
  return json({ ok: true, count: res.count, content: hostEventView(event).content[kind as ContentKind] });
});
