'use client';
import { createContext, useContext } from 'react';
import type { HostEventView, HostLive } from '@/lib/types';

export interface HostCtx {
  eventId: string;
  ev: HostEventView;
  setEv: (e: HostEventView) => void;
  reload: () => Promise<void>;
  live: HostLive | null;
  act: (a: Record<string, unknown> & { type: string }) => Promise<HostLive | null>;
  gameAct: (a: Record<string, unknown> & { type: string }) => Promise<HostLive | null>;
  now: () => number;
  patch: (body: Record<string, unknown>) => Promise<void>;
}

export const HostContext = createContext<HostCtx | null>(null);

export function useHost(): HostCtx {
  const c = useContext(HostContext);
  if (!c) throw new Error('HostContext no disponible');
  return c;
}

export interface GameHostProps<S = any> {
  state: S;
  live: HostLive;
}
