'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { PublicLive } from './types';

/** Suscripción en tiempo real (SSE) con corrección del desfase de reloj con el servidor. */
export function useLive<T extends PublicLive>(eventId: string | null, role: 'host' | 'tv') {
  const [live, setLiveState] = useState<T | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offset = useRef(0);

  const setLive = useCallback((d: T) => {
    offset.current = d.serverNow - Date.now();
    setLiveState((prev) => (prev && prev.rev > d.rev && prev.eventId === d.eventId ? prev : d));
  }, []);

  useEffect(() => {
    if (!eventId) return;
    let es: EventSource | null = null;
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | null = null;
    const connect = () => {
      es = new EventSource(`/api/events/${eventId}/stream?role=${role}`);
      es.onopen = () => {
        setConnected(true);
        setError(null);
      };
      es.onmessage = (e) => {
        try {
          const d = JSON.parse(e.data) as T;
          offset.current = d.serverNow - Date.now();
          setLiveState(d);
        } catch {}
      };
      es.onerror = () => {
        setConnected(false);
        if (es?.readyState === EventSource.CLOSED && !stopped) {
          es.close();
          retry = setTimeout(connect, 2000);
        }
      };
    };
    connect();
    return () => {
      stopped = true;
      if (retry) clearTimeout(retry);
      es?.close();
    };
  }, [eventId, role]);

  const now = useCallback(() => Date.now() + offset.current, []);
  return { live, setLive, connected, error, now };
}

/** Fuerza re-render periódico para relojes y cuentas atrás. */
export function useTicker(ms = 200, active = true) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms, active]);
}

/** Calcula la URL base para los QR: URL pública configurada, o IP local si estamos en localhost. */
export function useBaseUrl(publicUrl?: string) {
  const [base, setBase] = useState('');
  useEffect(() => {
    if (publicUrl) {
      setBase(publicUrl.replace(/\/+$/, ''));
      return;
    }
    const { hostname, origin } = window.location;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1') {
      fetch('/api/net')
        .then((r) => r.json())
        .then((d: { ips: string[]; port: string; protocol: string }) => {
          const ip = d.ips.find((i) => i.startsWith('192.168.')) ?? d.ips.find((i) => i.startsWith('10.')) ?? d.ips[0];
          setBase(ip ? `${d.protocol}://${ip}:${window.location.port || d.port}` : origin);
        })
        .catch(() => setBase(origin));
    } else setBase(origin);
  }, [publicUrl]);
  return base;
}
