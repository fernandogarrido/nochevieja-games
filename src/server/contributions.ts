import 'server-only';
import type { Contribution, ContributionSummary, ContributionType, EventDoc, Rosco, RoscoMode, RoscoQuestion } from '@/lib/types';
import { CONTRIB_KEYS, CONTRIB_TYPES, POOLS } from '@/lib/contrib-meta';
import { ALPHABET, normalize, shuffle, uid, validateQuestion } from '@/lib/text';
import { DEMO_ROSCO } from '@/lib/seeds';
import { getContributions, getEvent, saveContributions, saveEvent } from './store';
import { randomToken, sha256 } from './auth';

// Lista básica para marcar contenido potencialmente ofensivo. No bloquea: lo marca
// para que el moderador lo revise (o, en modo automático, se excluye del juego).
const FLAG_WORDS = [
  'puta', 'puto', 'maricon', 'marica', 'subnormal', 'retrasado', 'mongolo', 'negrata', 'sudaca', 'moro de mierda',
  'gitano de mierda', 'zorra', 'violar', 'violacion', 'suicid', 'matate', 'muerete', 'nazi', 'polla', 'coño',
  'follar', 'pene', 'vagina', 'tetas', 'drogas', 'cocaina', 'farlopa', 'gorda de mierda', 'gordo de mierda', 'feo de mierda',
  'cancer', 'abort', 'aborto', 'infiel', 'cuernos', 'paja', 'porno',
];

export function flagText(texts: string[]): string[] {
  const joined = ` ${normalize(texts.join(' '))} `;
  const hits = new Set<string>();
  for (const w of FLAG_WORDS) {
    const nw = normalize(w);
    if (joined.includes(` ${nw}`)) hits.add(w);
  }
  return [...hits];
}

export interface NewContributionInput {
  type: string;
  author?: string | null;
  data: Record<string, unknown>;
  mediaId?: string;
}

export function validateContribution(event: EventDoc, input: NewContributionInput):
  | { ok: true; type: ContributionType; data: Record<string, string>; author: string | null }
  | { ok: false; error: string } {
  if (!CONTRIB_KEYS.includes(input.type as ContributionType)) return { ok: false, error: 'Tipo de aportación desconocido' };
  const type = input.type as ContributionType;
  const meta = CONTRIB_TYPES[type];
  const data: Record<string, string> = {};
  for (const f of meta.fields) {
    if (f.type === 'photo') continue;
    const raw = input.data?.[f.key];
    const v = typeof raw === 'string' ? raw.trim() : '';
    if (f.required && !v) return { ok: false, error: `Falta: ${f.label}` };
    if (v.length > (f.max ?? 500)) return { ok: false, error: `${f.label}: demasiado largo` };
    if (f.type === 'letter' && v && !(ALPHABET as readonly string[]).includes(v)) return { ok: false, error: 'Letra no válida' };
    if (f.type === 'select' && v && f.options && !f.options.some((o) => o.value === v)) return { ok: false, error: `${f.label}: opción no válida` };
    if (v) data[f.key] = v;
  }
  if (type === 'foto') {
    if (!input.mediaId || !event.media[input.mediaId]) return { ok: false, error: 'Falta la foto' };
  }
  if (type === 'rosco') {
    const issues = validateQuestion({
      letter: data.letter, mode: data.mode as RoscoMode, definition: data.definition, answer: data.answer,
    }).filter((i) => i.level === 'error');
    if (issues.length) return { ok: false, error: issues.map((i) => i.message).join('. ') };
  }
  const author = typeof input.author === 'string' && input.author.trim() ? input.author.trim().slice(0, 60) : null;
  return { ok: true, type, data, author };
}

export function addContribution(event: EventDoc, input: NewContributionInput) {
  const v = validateContribution(event, input);
  if (!v.ok) return v;
  const list = getContributions(event.id);
  if (list.length >= 2000) return { ok: false as const, error: 'Se ha alcanzado el máximo de aportaciones' };
  const token = randomToken();
  const flags = flagText(Object.values(v.data));
  const c: Contribution = {
    id: uid(12),
    type: v.type,
    createdAt: Date.now(),
    author: v.author,
    data: v.data,
    mediaId: v.type === 'foto' ? input.mediaId : undefined,
    status: 'ok',
    flagged: flags.length > 0,
    flagReasons: flags,
    usedAt: null,
    usedIn: null,
    deleteTokenHash: sha256(token),
  };
  list.push(c);
  saveContributions(event.id);
  return { ok: true as const, id: c.id, token, flagged: c.flagged };
}

/**
 * ¿Puede salir en juego? En modo automático basta con no estar marcada por el filtro
 * (o haber sido aprobada). En modo "moderador" TODAS deben aprobarse antes de jugar.
 */
export function isEligible(c: Contribution, mode: EventDoc['settings']['moderation'] = 'auto'): boolean {
  if (c.status === 'rejected' || c.usedAt !== null) return false;
  if (mode === 'moderador') return c.status === 'approved';
  if (c.flagged && c.status !== 'approved') return false;
  return true;
}

function modeOf(eventId: string) {
  return getEvent(eventId)?.settings.moderation ?? 'auto';
}

export function summarize(eventId: string): ContributionSummary {
  const list = getContributions(eventId);
  const byType = Object.fromEntries(CONTRIB_KEYS.map((k) => [k, { total: 0, available: 0 }])) as ContributionSummary['byType'];
  const mode = modeOf(eventId);
  let available = 0, used = 0, rejected = 0, flaggedPending = 0, pendingReview = 0;
  for (const c of list) {
    byType[c.type].total++;
    if (c.status === 'ok' && !c.usedAt) pendingReview++;
    if (isEligible(c, mode)) { byType[c.type].available++; available++; }
    if (c.usedAt) used++;
    if (c.status === 'rejected') rejected++;
    if (c.flagged && c.status === 'ok') flaggedPending++;
  }
  return { total: list.length, available, used, rejected, flaggedPending, pendingReview, byType };
}

export function poolCounts(eventId: string): Record<string, number> {
  const list = getContributions(eventId);
  const mode = modeOf(eventId);
  const out: Record<string, number> = {};
  for (const [game, types] of Object.entries(POOLS)) {
    out[game] = list.filter((c) => types.includes(c.type) && isEligible(c, mode)).length;
  }
  return out;
}

/** Saca al azar una aportación secreta no usada y la marca como usada (momento de "revelado"). */
export function drawContribution(event: EventDoc, types: ContributionType[], usedIn: string, rnd = Math.random): Contribution | null {
  const list = getContributions(event.id);
  const candidates = list.filter((c) => types.includes(c.type) && isEligible(c, event.settings.moderation));
  if (!candidates.length) return null;
  const c = candidates[Math.floor(rnd() * candidates.length)];
  c.usedAt = Date.now();
  c.usedIn = usedIn;
  if (c.mediaId && event.media[c.mediaId]) {
    event.media[c.mediaId].revealed = true;
    saveEvent(event, { touch: false });
  }
  saveContributions(event.id);
  return c;
}

/**
 * Genera N roscos sellados con las preguntas aportadas. Las letras sin aportación
 * se rellenan (opcionalmente) con el rosco de cultura general.
 */
export function generateRoscos(event: EventDoc, count: number, fill: boolean, name: string): { roscos: Rosco[]; fromContrib: number; missing: number } {
  const list = getContributions(event.id);
  const pool = shuffle(list.filter((c) => c.type === 'rosco' && isEligible(c, event.settings.moderation)));
  const roscos: Rosco[] = [];
  let fromContrib = 0;
  let missing = 0;
  for (let i = 0; i < count; i++) {
    const id = uid();
    const questions: RoscoQuestion[] = [];
    for (const letter of ALPHABET) {
      const idx = pool.findIndex((c) => c.data.letter === letter);
      if (idx >= 0) {
        const c = pool.splice(idx, 1)[0];
        c.usedAt = Date.now();
        c.usedIn = `rosco:${id}`;
        questions.push({
          letter, mode: (c.data.mode as RoscoMode) || 'empieza', definition: c.data.definition, answer: c.data.answer,
          category: c.data.category || 'Anécdotas del grupo', fromContribution: true,
        });
        fromContrib++;
      } else if (fill) {
        const d = DEMO_ROSCO.find((q) => q.letter === letter);
        if (d) questions.push({ ...d });
      } else {
        missing++;
      }
    }
    roscos.push({
      id, name: count > 1 ? `${name} ${i + 1}` : name, theme: 'Aportaciones del grupo', difficulty: 2,
      sealed: questions.some((q) => q.fromContribution), questions, createdAt: Date.now(),
    });
  }
  saveContributions(event.id);
  return { roscos, fromContrib, missing };
}
