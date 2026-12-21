'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ContentKind, EventDoc, HostEventView, HostLive, MediaMeta } from '@/lib/types';
import { uid } from '@/lib/text';
import { toast } from '@/components/Toaster';
import { applyLiveAction, hostLive, type LiveAction } from './live';
import { patchEvent, replaceContent, type EventPatch } from './content';
import { deleteEventDoc, deleteMediaBlob, getEventDoc, putEventDoc, putMediaBlob } from './db';
import { forgetMedia, rememberBlob } from './media';
import { mediaRef } from '@/lib/media-ref';

export const MAX_IMAGE = 25 * 1024 * 1024;
export const MAX_VIDEO = 1024 * 1024 * 1024;

export type SessionStatus = 'loading' | 'ready' | 'missing' | 'error';

export interface EventSession {
  status: SessionStatus;
  error: string | null;
  /** Vista para las pestañas de configuración (copia: se puede guardar en estado de React) */
  ev: HostEventView | null;
  /** Estado en directo completo (incluye respuestas: solo para los mandos) */
  live: HostLive | null;
  act(a: LiveAction): HostLive | null;
  patch(body: EventPatch): boolean;
  saveContent(kind: ContentKind, items: unknown[]): { ok: boolean; count: number };
  addMedia(blob: Blob, name: string): Promise<{ id: string; ref: string } | null>;
  removeMedia(id: string): void;
  flush(): Promise<void>;
  /** Borra el evento y sus archivos del móvil */
  destroy(): Promise<void>;
}

/** Carga un evento del móvil, aplica cambios en memoria y los guarda automáticamente. */
export function useEventSession(eventId: string | null): EventSession {
  const doc = useRef<EventDoc | null>(null);
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [error, setError] = useState<string | null>(null);
  const [rev, setRev] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const writing = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    if (!eventId) return;
    let alive = true;
    setStatus('loading');
    getEventDoc(eventId)
      .then((d) => {
        if (!alive) return;
        doc.current = d;
        setStatus(d ? 'ready' : 'missing');
        setRev((r) => r + 1);
      })
      .catch((e: Error) => {
        if (!alive) return;
        setError(e.message);
        setStatus('error');
      });
    return () => {
      alive = false;
    };
  }, [eventId]);

  const flush = useCallback(async () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const d = doc.current;
    if (!d) return;
    writing.current = writing.current
      .catch(() => {})
      .then(() => putEventDoc(d))
      .catch((e: Error) => toast(`No se pudo guardar: ${e.message}`, 'error'));
    await writing.current;
  }, []);

  const changed = useCallback(
    (touch: boolean) => {
      if (doc.current && touch) doc.current.updatedAt = Date.now();
      setRev((r) => r + 1);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => void flush(), 400);
    },
    [flush],
  );

  // Guardar al salir o al pasar la app a segundo plano (en el móvil es lo habitual)
  useEffect(() => {
    const h = () => {
      if (document.visibilityState === 'hidden') void flush();
    };
    document.addEventListener('visibilitychange', h);
    window.addEventListener('pagehide', h);
    return () => {
      document.removeEventListener('visibilitychange', h);
      window.removeEventListener('pagehide', h);
      void flush();
    };
  }, [flush]);

  const run = useCallback(
    <T,>(fn: (d: EventDoc) => T, touch: boolean): T | null => {
      const d = doc.current;
      if (!d) return null;
      try {
        const res = fn(d);
        changed(touch);
        return res;
      } catch (e) {
        toast((e as Error).message, 'error');
        return null;
      }
    },
    [changed],
  );

  const act = useCallback((a: LiveAction) => run((d) => (applyLiveAction(d, a), hostLive(d)), false), [run]);

  const patch = useCallback((body: EventPatch) => run((d) => (patchEvent(d, body), true), true) ?? false, [run]);

  const saveContent = useCallback(
    (kind: ContentKind, items: unknown[]) =>
      run((d) => {
        const r = replaceContent(d, kind, items);
        if (!r.ok) throw new Error(r.error);
        d.live.rev++;
        return { ok: true, count: r.count };
      }, true) ?? { ok: false, count: 0 },
    [run],
  );

  const addMedia = useCallback(
    async (blob: Blob, name: string) => {
      const d = doc.current;
      if (!d) return null;
      const kind: MediaMeta['kind'] | null = blob.type.startsWith('image/') ? 'image' : blob.type.startsWith('video/') ? 'video' : null;
      if (!kind) {
        toast('Solo se admiten fotos o vídeos', 'error');
        return null;
      }
      if (blob.size > (kind === 'image' ? MAX_IMAGE : MAX_VIDEO)) {
        toast(`Archivo demasiado grande (máx. ${kind === 'image' ? '25 MB' : '1 GB'})`, 'error');
        return null;
      }
      const id = uid(16);
      try {
        await putMediaBlob(id, blob);
      } catch (e) {
        toast(`No hay espacio en el móvil: ${(e as Error).message}`, 'error');
        return null;
      }
      rememberBlob(id, blob);
      d.media[id] = { id, kind, mime: blob.type, size: blob.size, name: name.slice(0, 120), createdAt: Date.now() };
      changed(true);
      await flush();
      return { id, ref: mediaRef(id) };
    },
    [changed, flush],
  );

  const removeMedia = useCallback(
    (id: string) => {
      const d = doc.current;
      if (!d || !d.media[id]) return;
      delete d.media[id];
      forgetMedia(id);
      void deleteMediaBlob(id);
      changed(true);
    },
    [changed],
  );

  const destroy = useCallback(async () => {
    const d = doc.current;
    if (!d) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    doc.current = null;
    await writing.current.catch(() => {});
    Object.keys(d.media).forEach(forgetMedia);
    await deleteEventDoc(d.id, Object.keys(d.media));
    setStatus('missing');
  }, []);

  // Copias para React: el documento vivo se muta en el motor, así que cada cambio genera vistas nuevas.
  const ev = useMemo<HostEventView | null>(() => {
    if (!doc.current || status !== 'ready') return null;
    const { live: _l, ...rest } = doc.current;
    return structuredClone(rest);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rev, status]);
  const live = useMemo<HostLive | null>(
    () => (doc.current && status === 'ready' ? structuredClone(hostLive(doc.current)) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [rev, status],
  );

  return { status, error, ev, live, act, patch, saveContent, addMedia, removeMedia, flush, destroy };
}
