'use client';
import { useEffect } from 'react';
import { asset } from '@/lib/base';

/** Registra el service worker: la app funciona sin internet una vez abierta. */
export function RegisterSW() {
  useEffect(() => {
    if ('serviceWorker' in navigator && window.isSecureContext && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker.register(asset('/sw.js'), { scope: asset('/') }).catch(() => {});
    }
  }, []);
  return null;
}
