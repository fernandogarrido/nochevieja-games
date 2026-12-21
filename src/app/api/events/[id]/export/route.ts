import { handle, loadEvent, requireRole } from '@/server/http';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

/** Exporta configuración y contenido (sin PIN, sin aportaciones, sin roscos sellados, sin archivos). */
export const GET = handle(async (_req: Request, { params }: Ctx) => {
  const event = loadEvent((await params).id);
  await requireRole(event, 'host');
  const data = {
    format: 'nochevieja-games/event@1',
    exportedAt: new Date().toISOString(),
    name: event.name,
    settings: { style: event.settings.style },
    teams: event.teams.map((t) => ({ name: t.name, color: t.color, avatar: t.avatar.startsWith('/') ? '🎉' : t.avatar, players: t.players.map((p) => ({ name: p.name })) })),
    program: event.program,
    content: {
      roscos: event.content.roscos.filter((r) => !r.sealed),
      phrases: event.content.phrases,
      accusations: event.content.accusations,
      gymTests: event.content.gymTests,
      words: event.content.words,
      quiz: event.content.quiz,
    },
  };
  const safe = event.name.replace(/[^\w-]+/g, '_').slice(0, 40) || 'evento';
  return new Response(JSON.stringify(data, null, 2), {
    headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="${safe}.nochevieja.json"` },
  });
});
