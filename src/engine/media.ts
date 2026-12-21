'use client';
// Fotos y vídeos guardados en el móvil. En el estado del juego se guardan como "media:<id>"
// y se convierten en una URL temporal (blob:) solo al dibujarlos.
import { useEffect, useState } from 'react';
import { getMediaBlob } from './db';
import { isMediaRef, mediaIdOf } from '@/lib/media-ref';

export { isMediaRef, mediaIdOf, mediaRef } from '@/lib/media-ref';

const urls = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();

export function rememberBlob(id: string, blob: Blob): string {
  const old = urls.get(id);
  if (old) URL.revokeObjectURL(old);
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}

export function forgetMedia(id: string) {
  const u = urls.get(id);
  if (u) URL.revokeObjectURL(u);
  urls.delete(id);
}

export function loadMediaUrl(id: string): Promise<string | null> {
  const known = urls.get(id);
  if (known) return Promise.resolve(known);
  let p = pending.get(id);
  if (!p) {
    p = getMediaBlob(id).then((b) => (b ? rememberBlob(id, b) : null));
    pending.set(id, p);
    void p.finally(() => pending.delete(id));
  }
  return p;
}

/** Devuelve una URL utilizable para <img>/<video>: resuelve "media:<id>" o deja pasar URLs normales. */
export function useMediaSrc(src: string | undefined | null): string | undefined {
  const ref = isMediaRef(src) ? src : null;
  const [url, setUrl] = useState<string | undefined>(() => (ref ? urls.get(mediaIdOf(ref)) : src ?? undefined));
  useEffect(() => {
    if (!ref) {
      setUrl(src ?? undefined);
      return;
    }
    const id = mediaIdOf(ref);
    const known = urls.get(id);
    if (known) return setUrl(known);
    let alive = true;
    void loadMediaUrl(id).then((u) => alive && setUrl(u ?? undefined));
    return () => {
      alive = false;
    };
  }, [ref, src]);
  return url;
}
