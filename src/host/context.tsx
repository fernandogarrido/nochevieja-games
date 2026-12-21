'use client';
import { createContext, useContext } from 'react';
import type { ContentKind, HostEventView, HostLive } from '@/lib/types';
import type { EventPatch } from '@/engine/content';

export interface HostCtx {
  eventId: string;
  ev: HostEventView;
  live: HostLive | null;
  act: (a: Record<string, unknown> & { type: string }) => Promise<HostLive | null>;
  gameAct: (a: Record<string, unknown> & { type: string }) => Promise<HostLive | null>;
  now: () => number;
  patch: (body: EventPatch) => Promise<void>;
  saveContent: (kind: ContentKind, items: unknown[]) => { ok: boolean; count: number };
  addMedia: (blob: Blob, name: string) => Promise<{ id: string; ref: string } | null>;
  removeMedia: (id: string) => void;
  deleteEvent: () => Promise<void>;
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
