import { handle, json, loadEvent, readJson, requireRole } from '@/server/http';
import { hasRole } from '@/server/auth';
import { applyLiveAction, hostLive, publicLive, type LiveAction } from '@/server/live';
import { HttpError } from '@/server/http';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  return json((await hasRole(event, 'host')) ? hostLive(event) : publicLive(event));
});

export const POST = handle(async (req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const action = await readJson<LiveAction>(req);
  if (!action || typeof action.type !== 'string') throw new HttpError(400, 'Acción no válida');
  applyLiveAction(event, action);
  return json(hostLive(event));
});
