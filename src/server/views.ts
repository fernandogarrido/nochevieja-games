import 'server-only';
import type {
  Accusation, Content, ContentKind, EventDoc, GymCategory, GymTest, HostEventView, Phrase, Photo, PhotoKind, QuizQuestion, Rosco, RoscoQuestion, Video, Word,
} from '@/lib/types';
import { ALPHABET, uid } from '@/lib/text';

export function hostEventView(event: EventDoc): HostEventView {
  const { auth, content, live: _live, ...rest } = event;
  return {
    ...rest,
    hasModerator: !!auth.modHash,
    content: {
      ...content,
      roscos: content.roscos.map((r) =>
        r.sealed
          ? { ...r, questions: r.questions.map((q) => (q.fromContribution ? { letter: q.letter, mode: q.mode, sealed: true as const, fromContribution: true } : q)) }
          : r,
      ),
    },
  };
}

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
  if (existing?.sealed) {
    // Rosco sellado: solo se puede renombrar / cambiar temática. Las preguntas secretas nunca llegan al cliente.
    return { ...existing, name: s(r.name, 80) || existing.name, theme: s(r.theme, 80), difficulty: d(r.difficulty) };
  }
  const qs = Array.isArray(r.questions) ? (r.questions as Record<string, unknown>[]).map(cleanQuestion).filter((q): q is RoscoQuestion => !!q) : [];
  return { id: id(r.id), name: s(r.name, 80) || 'Rosco sin nombre', theme: s(r.theme, 80), difficulty: d(r.difficulty), sealed: false, questions: qs, createdAt: existing?.createdAt ?? Date.now() };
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
