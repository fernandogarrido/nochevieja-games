import { handle, json, loadEvent, requireRole } from '@/server/http';
import { summarize } from '@/server/contributions';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** El presentador solo recibe recuentos, nunca los textos de las aportaciones. */
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  return json({ summary: summarize(event.id), open: event.settings.contributionsOpen, moderation: event.settings.moderation, hasModerator: !!event.auth.modHash });
});
