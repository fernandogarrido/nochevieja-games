'use client';
import { useCallback } from 'react';
import type { ContentKind } from '@/lib/types';
import { api } from '@/lib/api';
import { toast } from '@/components/Toaster';
import { useHost } from './context';

export function useSaveContent() {
  const { eventId, ev, setEv } = useHost();
  return useCallback(
    async (kind: ContentKind, items: unknown[]): Promise<boolean> => {
      try {
        const res = await api<{ content: unknown[]; count: number }>(`/api/events/${eventId}/content/${kind}`, { method: 'PUT', body: { items } });
        setEv({ ...ev, content: { ...ev.content, [kind]: res.content } });
        if (res.count < items.length) toast(`Se descartaron ${items.length - res.count} elementos incompletos`, 'error');
        else toast('Guardado', 'ok');
        return true;
      } catch (e) {
        toast((e as Error).message, 'error');
        return false;
      }
    },
    [eventId, ev, setEv],
  );
}
