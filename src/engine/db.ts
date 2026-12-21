'use client';
// Almacenamiento en el propio móvil (IndexedDB): eventos completos y archivos (fotos y vídeos).
// No hay servidor: nada sale del dispositivo salvo que el usuario exporte un archivo.
import type { EventDoc } from '@/lib/types';

const DB_NAME = 'nochevieja-games';
const VERSION = 1;
let dbPromise: Promise<IDBDatabase> | null = null;
let memory: { events: Map<string, EventDoc>; media: Map<string, Blob> } | null = null;

function open(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('Este navegador no permite guardar datos'));
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('events')) db.createObjectStore('events', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('media')) db.createObjectStore('media');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir el almacenamiento'));
    req.onblocked = () => reject(new Error('Cierra otras pestañas de la app y vuelve a intentarlo'));
  });
  dbPromise.catch(() => {
    // Modo privado antiguo o navegador sin IndexedDB: se trabaja en memoria (se pierde al cerrar).
    memory ??= { events: new Map(), media: new Map() };
  });
  return dbPromise;
}

/** true si los datos se guardan de verdad (false = solo en memoria hasta cerrar la pestaña) */
export async function storageAvailable(): Promise<boolean> {
  try {
    await open();
    return true;
  } catch {
    return false;
  }
}

/** Pide al navegador que no borre los datos automáticamente cuando falte espacio. */
export async function requestPersistence(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e ? { usage: e.usage ?? 0, quota: e.quota ?? 0 } : null;
  } catch {
    return null;
  }
}

function tx<T>(store: 'events' | 'media', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(store, mode);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => resolve(req ? (req.result as T) : (undefined as T));
        t.onerror = () => reject(t.error ?? new Error('Error al guardar'));
        t.onabort = () => reject(t.error ?? new Error('No hay espacio suficiente en el móvil'));
      }),
  );
}

const usingMemory = () => memory !== null;

export async function listEventDocs(): Promise<EventDoc[]> {
  try {
    return (await tx<EventDoc[]>('events', 'readonly', (s) => s.getAll())) ?? [];
  } catch {
    return [...(memory?.events.values() ?? [])];
  }
}

export async function getEventDoc(id: string): Promise<EventDoc | null> {
  try {
    return (await tx<EventDoc | undefined>('events', 'readonly', (s) => s.get(id))) ?? null;
  } catch {
    return memory?.events.get(id) ?? null;
  }
}

export async function putEventDoc(doc: EventDoc): Promise<void> {
  // structuredClone: lo que se guarda es una foto del estado, no la referencia viva
  const copy = structuredClone(doc);
  if (usingMemory()) return void memory!.events.set(doc.id, copy);
  try {
    await tx('events', 'readwrite', (s) => void s.put(copy));
  } catch (e) {
    if (usingMemory()) memory!.events.set(doc.id, copy);
    else throw e;
  }
}

export async function deleteEventDoc(id: string, mediaIds: string[]): Promise<void> {
  if (usingMemory()) {
    memory!.events.delete(id);
    mediaIds.forEach((m) => memory!.media.delete(m));
    return;
  }
  await tx('events', 'readwrite', (s) => void s.delete(id));
  await tx('media', 'readwrite', (s) => mediaIds.forEach((m) => s.delete(m)));
}

export async function putMediaBlob(id: string, blob: Blob): Promise<void> {
  if (usingMemory()) return void memory!.media.set(id, blob);
  try {
    await tx('media', 'readwrite', (s) => void s.put(blob, id));
  } catch (e) {
    if (usingMemory()) memory!.media.set(id, blob);
    else throw e;
  }
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  if (usingMemory()) return memory!.media.get(id) ?? null;
  try {
    return (await tx<Blob | undefined>('media', 'readonly', (s) => s.get(id))) ?? null;
  } catch {
    return null;
  }
}

export async function deleteMediaBlob(id: string): Promise<void> {
  if (usingMemory()) return void memory!.media.delete(id);
  await tx('media', 'readwrite', (s) => void s.delete(id)).catch(() => {});
}
