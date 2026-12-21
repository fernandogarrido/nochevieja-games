import { createEvent } from '@/server/store';
import { createEventDoc } from '@/server/factory';
import { handle, HttpError, json, readJson } from '@/server/http';
import { setSession } from '@/server/auth';
import { replaceContent } from '@/server/views';
import type { ContentKind, ProgramItem, Team } from '@/lib/types';
import { GAME_KEYS } from '@/lib/games-meta';
import { uid } from '@/lib/text';

export const dynamic = 'force-dynamic';

/** Importa un evento exportado (configuración + contenido). Nunca incluye aportaciones secretas. */
export const POST = handle(async (req: Request) => {
  const body = await readJson<{ hostPin?: string; data?: Record<string, unknown> }>(req, 20_000_000);
  const pin = String(body.hostPin ?? '');
  if (pin.length < 4) throw new HttpError(400, 'El PIN debe tener al menos 4 caracteres');
  const data = body.data;
  if (!data || data.format !== 'nochevieja-games/event@1') throw new HttpError(400, 'El archivo no es una exportación de NOCHEVIEJA GAMES');
  const teams: Team[] = Array.isArray(data.teams)
    ? (data.teams as Team[]).slice(0, 8).map((t) => ({
        id: uid(8), name: String(t.name ?? 'Equipo').slice(0, 60), color: String(t.color ?? '#3b82f6').slice(0, 20),
        avatar: typeof t.avatar === 'string' && !t.avatar.startsWith('/') ? t.avatar.slice(0, 8) : '🎉',
        players: Array.isArray(t.players) ? t.players.slice(0, 30).map((p) => ({ id: uid(8), name: String(p.name ?? '').slice(0, 60) })) : [],
      }))
    : [];
  const doc = createEventDoc({ name: String(data.name ?? 'Evento importado').slice(0, 80), hostPin: pin, teams: teams.length >= 2 ? teams : undefined });
  if (Array.isArray(data.program)) {
    const prog = (data.program as ProgramItem[]).filter((p) => GAME_KEYS.includes(p.game)).map((p) => ({
      id: uid(8), game: p.game, title: String(p.title ?? '').slice(0, 80), points: Number(p.points) || 1, seconds: Number(p.seconds) || 60, enabled: p.enabled !== false, done: false,
    }));
    if (prog.length) doc.program = prog;
  }
  const content = (data.content ?? {}) as Record<string, unknown>;
  for (const kind of ['roscos', 'phrases', 'accusations', 'gymTests', 'words', 'quiz'] as ContentKind[]) {
    if (Array.isArray(content[kind])) replaceContent(doc, kind, content[kind]);
  }
  if (data.settings && typeof data.settings === 'object') {
    const st = data.settings as Record<string, unknown>;
    doc.settings.style = String(st.style ?? doc.settings.style).slice(0, 80);
  }
  await createEvent(doc);
  await setSession(doc, 'host');
  return json({ id: doc.id });
});
