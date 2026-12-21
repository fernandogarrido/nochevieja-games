'use client';
import { useCallback } from 'react';
import type { ContentKind } from '@/lib/types';
import { toast } from '@/components/Toaster';
import { useHost } from './context';

export function useSaveContent() {
  const { saveContent } = useHost();
  return useCallback(
    async (kind: ContentKind, items: unknown[]): Promise<boolean> => {
      const res = saveContent(kind, items);
      if (!res.ok) return false;
      if (res.count < items.length) toast(`Se descartaron ${items.length - res.count} elementos incompletos`, 'error');
      else toast('Guardado', 'ok');
      return true;
    },
    [saveContent],
  );
}
