import 'server-only';
import fs from 'node:fs/promises';
import fss from 'node:fs';
import path from 'node:path';
import type { Contribution, EventDoc } from '@/lib/types';

/**
 * Almacenamiento local en disco (JSON + ficheros). Pensado para un único proceso
 * (el ordenador del presentador o un VPS). Cada evento vive en data/events/<id>/:
 *   event.json          configuración, contenido, marcador y estado en directo
 *   contributions.json  aportaciones secretas (separadas a propósito)
 *   media/              fotos y vídeos subidos
 */
export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
const EVENTS_DIR = path.join(DATA_DIR, 'events');

interface StoreCache {
  loaded: boolean;
  events: Map<string, EventDoc>;
  contribs: Map<string, Contribution[]>;
  chains: Map<string, Promise<void>>;
  timers: Map<string, NodeJS.Timeout>;
}

const g = globalThis as unknown as { __ngStore?: StoreCache };
const cache: StoreCache = (g.__ngStore ??= {
  loaded: false,
  events: new Map(),
  contribs: new Map(),
  chains: new Map(),
  timers: new Map(),
});

function eventDir(id: string) {
  if (!/^[a-z0-9]+$/.test(id)) throw new Error('id inválido');
  return path.join(EVENTS_DIR, id);
}

export function mediaDir(id: string) {
  return path.join(eventDir(id), 'media');
}

function loadAll() {
  if (cache.loaded) return;
  fss.mkdirSync(EVENTS_DIR, { recursive: true });
  for (const id of fss.readdirSync(EVENTS_DIR)) {
    try {
      const doc = JSON.parse(fss.readFileSync(path.join(EVENTS_DIR, id, 'event.json'), 'utf8')) as EventDoc;
      cache.events.set(doc.id, doc);
      const cfile = path.join(EVENTS_DIR, id, 'contributions.json');
      cache.contribs.set(doc.id, fss.existsSync(cfile) ? JSON.parse(fss.readFileSync(cfile, 'utf8')) : []);
    } catch (err) {
      console.error('[store] no se pudo cargar el evento', id, err);
    }
  }
  cache.loaded = true;
}

async function writeAtomic(file: string, data: string) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, data, 'utf8');
  await fs.rename(tmp, file);
}

function enqueue(key: string, fn: () => Promise<void>) {
  const prev = cache.chains.get(key) ?? Promise.resolve();
  const next = prev.then(fn).catch((err) => console.error('[store] error de escritura', key, err));
  cache.chains.set(key, next);
  return next;
}

/** Guarda con un pequeño retardo para agrupar cambios rápidos (p.ej. trazos de dibujo). */
function scheduleWrite(key: string, file: string, getData: () => string, delay = 150) {
  const t = cache.timers.get(key);
  if (t) clearTimeout(t);
  cache.timers.set(
    key,
    setTimeout(() => {
      cache.timers.delete(key);
      void enqueue(key, () => writeAtomic(file, getData()));
    }, delay),
  );
}

export function listEvents(): EventDoc[] {
  loadAll();
  return [...cache.events.values()].sort((a, b) => b.updatedAt - a.updatedAt);
}

export function getEvent(id: string): EventDoc | null {
  loadAll();
  return cache.events.get(id) ?? null;
}

export function getEventByCode(code: string): EventDoc | null {
  loadAll();
  const c = code.toUpperCase();
  for (const e of cache.events.values()) if (e.code === c) return e;
  return null;
}

export function saveEvent(doc: EventDoc, opts: { touch?: boolean } = {}) {
  loadAll();
  if (opts.touch !== false) doc.updatedAt = Date.now();
  cache.events.set(doc.id, doc);
  const file = path.join(eventDir(doc.id), 'event.json');
  scheduleWrite(`e:${doc.id}`, file, () => JSON.stringify(cache.events.get(doc.id)));
}

export async function createEvent(doc: EventDoc) {
  loadAll();
  cache.events.set(doc.id, doc);
  cache.contribs.set(doc.id, []);
  await fs.mkdir(mediaDir(doc.id), { recursive: true });
  await enqueue(`e:${doc.id}`, () => writeAtomic(path.join(eventDir(doc.id), 'event.json'), JSON.stringify(doc)));
  await enqueue(`c:${doc.id}`, () => writeAtomic(path.join(eventDir(doc.id), 'contributions.json'), '[]'));
}

export async function deleteEvent(id: string) {
  loadAll();
  cache.events.delete(id);
  cache.contribs.delete(id);
  await fs.rm(eventDir(id), { recursive: true, force: true });
}

export function getContributions(eventId: string): Contribution[] {
  loadAll();
  let list = cache.contribs.get(eventId);
  if (!list) {
    list = [];
    cache.contribs.set(eventId, list);
  }
  return list;
}

export function saveContributions(eventId: string) {
  const file = path.join(eventDir(eventId), 'contributions.json');
  scheduleWrite(`c:${eventId}`, file, () => JSON.stringify(cache.contribs.get(eventId) ?? []), 50);
}

/** Espera a que todas las escrituras pendientes terminen (tests y apagado). */
export async function flushAll() {
  for (const [key, t] of cache.timers) {
    clearTimeout(t);
    cache.timers.delete(key);
    const [kind, id] = key.split(':');
    if (kind === 'e') {
      const doc = cache.events.get(id);
      if (doc) void enqueue(key, () => writeAtomic(path.join(eventDir(id), 'event.json'), JSON.stringify(doc)));
    } else {
      void enqueue(key, () => writeAtomic(path.join(eventDir(id), 'contributions.json'), JSON.stringify(cache.contribs.get(id) ?? [])));
    }
  }
  await Promise.all(cache.chains.values());
}
