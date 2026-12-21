// Validación y limpieza de todo lo que se guarda (equipos, programa, contenido, ajustes).
import type {
  Accusation, Content, ContentKind, EventDoc, EventSettings, GymCategory, GymTest, Phrase, Photo, PhotoKind, ProgramItem, QuizQuestion, Rosco,
  RoscoQuestion, Team, Video, Word,
} from '@/lib/types';
import { GAME_KEYS } from '@/lib/games-meta';
import { ALPHABET, uid } from '@/lib/text';
import { GameError } from '@/games/types';

const s = (v: unknown, max = 500) => (typeof v === 'string' ? v.slice(0, max) : '');
const n = (v: unknown, def: number, min: number, max: number) => {
  const x = Number(v);
  return Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : def;
};
const d = (v: unknown) => n(v, 1, 1, 3) as 1 | 2 | 3;
const id = (v: unknown) => (typeof v === 'string' && /^[a-z0-9]{4,20}$/.test(v) ? v : uid());

function cleanQuestion(q: Record<string, unknown>): RoscoQuestion | null {
  const letter = s(q.letter, 2).toUpperCase();
  if (!(ALPHABET as readonly string[]).includes(letter)) return null;
  return { letter, mode: q.mode === 'contiene' ? 'contiene' : 'empieza', definition: s(q.definition, 400), answer: s(q.answer, 80), category: s(q.category, 60) };
}

function cleanRosco(r: Record<string, unknown>, existing: Rosco | undefined): Rosco {
  const qs = Array.isArray(r.questions) ? (r.questions as Record<string, unknown>[]).map(cleanQuestion).filter((q): q is RoscoQuestion => !!q) : [];
  return { id: id(r.id), name: s(r.name, 80) || 'Rosco sin nombre', theme: s(r.theme, 80), difficulty: d(r.difficulty), questions: qs, createdAt: existing?.createdAt ?? Date.now() };
}

const GYM_CATS: GymCategory[] = ['habilidad', 'velocidad', 'memoria', 'interpretacion', 'ingenio', 'absurdas', 'personalizada'];
const PHOTO_KINDS: PhotoKind[] = ['peque', 'antigua', 'recortada', 'grupo'];

const cleaners: { [K in ContentKind]: (x: Record<string, unknown>, ev: EventDoc) => Content[K][number] | null } = {
  roscos: (x, ev) => cleanRosco(x, ev.content.roscos.find((r) => r.id === x.id)),
  phrases: (x): Phrase | null => (s(x.text) ? { id: id(x.id), text: s(x.text, 400), author: s(x.author, 80), context: s(x.context, 200) } : null),
  accusations: (x): Accusation | null => (s(x.text) ? { id: id(x.id), text: s(x.text, 300) } : null),
  videos: (x, ev): Video | null => {
    const mediaId = typeof x.mediaId === 'string' && ev.media[x.mediaId] ? x.mediaId : undefined;
    const url = s(x.url, 600);
    if (!mediaId && !/^https?:\/\//.test(url)) return null;
    return { id: id(x.id), title: s(x.title, 120) || 'Vídeo', mediaId, url: mediaId ? undefined : url, seconds: n(x.seconds, 60, 5, 1800), tags: s(x.tags, 120), enabled: x.enabled !== false };
  },
  gymTests: (x): GymTest | null =>
    s(x.name)
      ? {
          id: id(x.id), name: s(x.name, 120), category: GYM_CATS.includes(x.category as GymCategory) ? (x.category as GymCategory) : 'absurdas',
          instructions: s(x.instructions, 1500), materials: s(x.materials, 300), seconds: n(x.seconds, 60, 5, 3600), difficulty: d(x.difficulty),
          points: n(x.points, 5, -100, 1000), solution: s(x.solution, 500), enabled: x.enabled !== false,
        }
      : null,
  photos: (x, ev): Photo | null => {
    if (typeof x.mediaId !== 'string' || !ev.media[x.mediaId]) return null;
    return { id: id(x.id), mediaId: x.mediaId, kind: PHOTO_KINDS.includes(x.kind as PhotoKind) ? (x.kind as PhotoKind) : 'antigua', who: s(x.who, 80), year: s(x.year, 20), age: s(x.age, 20), anecdote: s(x.anecdote, 600), hint: s(x.hint, 200) };
  },
  words: (x): Word | null =>
    s(x.word) ? { id: id(x.id), word: s(x.word, 80), category: s(x.category, 60) || 'Objetos', taboo: Array.isArray(x.taboo) ? (x.taboo as unknown[]).map((t) => s(t, 40)).filter(Boolean).slice(0, 8) : [], difficulty: d(x.difficulty) } : null,
  quiz: (x): QuizQuestion | null => {
    const type = x.type === 'estimacion' || x.type === 'rapida' ? x.type : 'opciones';
    if (!s(x.question)) return null;
    const options = type === 'opciones' && Array.isArray(x.options) ? (x.options as unknown[]).map((o) => s(o, 120)).slice(0, 6) : [];
    return { id: id(x.id), type, category: s(x.category, 60) || 'Cultura general', question: s(x.question, 400), options, correct: n(x.correct, 0, 0, Math.max(0, options.length - 1)), answer: s(x.answer, 120), unit: s(x.unit, 20) };
  },
};

export function replaceContent(event: EventDoc, kind: ContentKind, items: unknown): { ok: true; count: number } | { ok: false; error: string } {
  if (!(kind in cleaners)) return { ok: false, error: 'Tipo de contenido desconocido' };
  if (!Array.isArray(items)) return { ok: false, error: 'Se esperaba una lista' };
  if (items.length > 3000) return { ok: false, error: 'Demasiados elementos' };
  const clean = (items as Record<string, unknown>[])
    .filter((x) => x && typeof x === 'object')
    .map((x) => cleaners[kind](x, event))
    .filter(Boolean);
  // ids únicos
  const seen = new Set<string>();
  for (const c of clean as { id: string }[]) {
    if (seen.has(c.id)) c.id = uid();
    seen.add(c.id);
  }
  (event.content as unknown as Record<string, unknown[]>)[kind] = clean;
  return { ok: true, count: clean.length };
}

export function cleanTeams(input: unknown, prev: Team[]): Team[] {
  if (!Array.isArray(input) || input.length < 2 || input.length > 8) throw new GameError('Debe haber entre 2 y 8 equipos');
  return input.map((t: Record<string, unknown>) => {
    const old = prev.find((p) => p.id === t.id);
    const players = Array.isArray(t.players) ? (t.players as Record<string, unknown>[]).slice(0, 30) : [];
    return {
      id: old ? old.id : uid(8),
      name: String(t.name ?? '').trim().slice(0, 60) || 'Equipo',
      color: /^#[0-9a-fA-F]{6}$/.test(String(t.color)) ? String(t.color) : '#3b82f6',
      avatar: String(t.avatar ?? '🎉').slice(0, 200),
      players: players
        .map((p) => ({ id: typeof p.id === 'string' && p.id.length <= 20 ? p.id : uid(8), name: String(p.name ?? '').trim().slice(0, 60) }))
        .filter((p) => p.name),
    };
  });
}

export function cleanProgram(input: unknown, prev: ProgramItem[]): ProgramItem[] {
  if (!Array.isArray(input) || input.length > 60) throw new GameError('Programa no válido');
  return input
    .filter((p: Record<string, unknown>) => GAME_KEYS.includes(p.game as never))
    .map((p: Record<string, unknown>) => {
      const old = prev.find((x) => x.id === p.id);
      return {
        id: old ? old.id : uid(8),
        game: p.game as ProgramItem['game'],
        title: String(p.title ?? '').slice(0, 80) || 'Prueba',
        points: Math.max(-100, Math.min(1000, Number(p.points) || 0)),
        seconds: Math.max(5, Math.min(3600, Number(p.seconds) || 60)),
        enabled: p.enabled !== false,
        done: !!p.done,
      };
    });
}

export type EventPatch = { name?: string; teams?: unknown; program?: unknown; settings?: Partial<EventSettings> };

/** Cambios de configuración (nombre, equipos, programa, ajustes). Muta el evento. */
export function patchEvent(event: EventDoc, body: EventPatch) {
  if (typeof body.name === 'string') event.name = body.name.trim().slice(0, 80) || event.name;
  if (body.teams !== undefined) {
    event.teams = cleanTeams(body.teams, event.teams);
    for (const t of event.teams) event.cards[t.id] ??= [];
  }
  if (body.program !== undefined) {
    const before = event.live.programIndex !== null ? event.program[event.live.programIndex]?.id : null;
    event.program = cleanProgram(body.program, event.program);
    const idx = before ? event.program.findIndex((p) => p.id === before) : -1;
    event.live.programIndex = idx >= 0 ? idx : null;
    if (idx < 0) {
      event.live.game = null;
      if (event.live.screen === 'game' || event.live.screen === 'intro') event.live.screen = 'lobby';
    }
  }
  if (body.settings && typeof body.settings === 'object') {
    const st = body.settings;
    if (typeof st.style === 'string') event.settings.style = st.style.slice(0, 80);
    if (typeof st.soundOnTv === 'boolean') event.settings.soundOnTv = st.soundOnTv;
  }
  event.live.rev++;
}
