import { handle, HttpError, json, loadEvent, readJson, requireRole } from '@/server/http';
import { generateRoscos } from '@/server/contributions';
import { saveEvent } from '@/server/store';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const body = await readJson<{ count?: number; fill?: boolean; name?: string }>(req);
  const count = Math.max(1, Math.min(8, Number(body.count) || event.teams.length));
  const res = generateRoscos(event, count, body.fill !== false, String(body.name || 'Rosco secreto').slice(0, 60));
  if (!res.fromContrib) throw new HttpError(400, 'Todavía no hay preguntas de rosco aportadas (o ya se usaron todas)');
  event.content.roscos.push(...res.roscos);
  saveEvent(event);
  return json({ created: res.roscos.length, fromContrib: res.fromContrib, missing: res.missing });
});
