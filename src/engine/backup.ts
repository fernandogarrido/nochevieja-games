'use client';
// Copias de seguridad: todo el evento en un único archivo .json (fotos incluidas).
// Sirve para pasar el concurso a otro móvil o para no perderlo si se borran los datos del navegador.
import type { ContentKind, EventDoc, ProgramItem, Team } from '@/lib/types';
import { GAME_KEYS } from '@/lib/games-meta';
import { uid } from '@/lib/text';
import { createEventDoc } from './factory';
import { replaceContent } from './content';
import { getMediaBlob, putEventDoc, putMediaBlob } from './db';

const FORMAT = 'nochevieja-games/backup@2';
const LEGACY = 'nochevieja-games/event@1';

async function blobToDataUrl(b: Blob): Promise<string> {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${b.type || 'application/octet-stream'};base64,${btoa(bin)}`;
}

function dataUrlToBlob(url: string): Blob {
  const [head, data] = url.split(',', 2);
  const mime = /data:([^;]+)/.exec(head)?.[1] ?? 'application/octet-stream';
  const bin = atob(data ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mime });
}

/** Crea el archivo de copia. Los vídeos solo se incluyen si se pide (pueden pesar mucho). */
export async function buildBackup(doc: Omit<EventDoc, 'live'> & { live?: unknown }, opts: { videos: boolean }): Promise<{ blob: Blob; skippedVideos: number }> {
  const media: Record<string, string> = {};
  let skippedVideos = 0;
  for (const m of Object.values(doc.media)) {
    if (m.kind === 'video' && !opts.videos) {
      skippedVideos++;
      continue;
    }
    const b = await getMediaBlob(m.id);
    if (b) media[m.id] = await blobToDataUrl(b);
  }
  const { live: _live, ...rest } = doc;
  const json = JSON.stringify({ format: FORMAT, exportedAt: new Date().toISOString(), event: rest, media });
  return { blob: new Blob([json], { type: 'application/json' }), skippedVideos };
}

/** Importa una copia (o una exportación de la versión con servidor) como evento NUEVO. */
export async function importBackup(text: string): Promise<EventDoc> {
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('El archivo no es válido');
  }
  if (data.format === FORMAT) return importFull(data);
  if (data.format === LEGACY) return importLegacy(data);
  throw new Error('El archivo no es una copia de NOCHEVIEJA GAMES');
}

async function importFull(data: Record<string, unknown>): Promise<EventDoc> {
  const src = data.event as EventDoc;
  const media = (data.media ?? {}) as Record<string, string>;
  const base = createEventDoc({ name: String(src?.name ?? 'Evento importado') });
  // Nuevos ids para los archivos, para no pisar los de otro evento del mismo móvil
  const idMap = new Map<string, string>();
  const doc: EventDoc = { ...base, settings: { ...base.settings, ...(src.settings ?? {}) } };
  for (const [oldId, meta] of Object.entries(src.media ?? {})) {
    if (!media[oldId]) continue;
    const id = uid(16);
    idMap.set(oldId, id);
    await putMediaBlob(id, dataUrlToBlob(media[oldId]));
    doc.media[id] = { ...meta, id };
  }
  const remap = (ref: string) => (ref.startsWith('media:') ? (idMap.has(ref.slice(6)) ? `media:${idMap.get(ref.slice(6))}` : '🎉') : ref);
  doc.teams = (src.teams ?? base.teams).map((t) => ({ ...t, avatar: remap(t.avatar) }));
  doc.cards = Object.fromEntries(doc.teams.map((t) => [t.id, (src.cards?.[t.id] ?? []).map((c) => ({ ...c }))]));
  doc.program = (src.program ?? base.program).map((p) => ({ ...p }));
  doc.scores = (src.scores ?? []).map((s) => ({ ...s }));
  const content = src.content ?? ({} as EventDoc['content']);
  for (const kind of Object.keys(base.content) as ContentKind[]) {
    let items = content[kind] as unknown[] | undefined;
    if (!Array.isArray(items)) continue;
    if (kind === 'photos' || kind === 'videos') {
      items = (items as { mediaId?: string }[])
        .map((x) => (x.mediaId ? (idMap.has(x.mediaId) ? { ...x, mediaId: idMap.get(x.mediaId) } : null) : x))
        .filter(Boolean);
    }
    replaceContent(doc, kind, items);
  }
  await putEventDoc(doc);
  return doc;
}

async function importLegacy(data: Record<string, unknown>): Promise<EventDoc> {
  const teams: Team[] = Array.isArray(data.teams)
    ? (data.teams as Team[]).slice(0, 8).map((t) => ({
        id: uid(8), name: String(t.name ?? 'Equipo').slice(0, 60), color: String(t.color ?? '#3b82f6').slice(0, 20),
        avatar: typeof t.avatar === 'string' && !t.avatar.startsWith('/') ? t.avatar.slice(0, 8) : '🎉',
        players: Array.isArray(t.players) ? t.players.slice(0, 30).map((p) => ({ id: uid(8), name: String(p.name ?? '').slice(0, 60) })) : [],
      }))
    : [];
  const doc = createEventDoc({ name: String(data.name ?? 'Evento importado').slice(0, 80), teams: teams.length >= 2 ? teams : undefined });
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
  await putEventDoc(doc);
  return doc;
}
