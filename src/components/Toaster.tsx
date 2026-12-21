'use client';
import { useEffect, useState } from 'react';

type T = { id: number; text: string; kind: 'ok' | 'error' | 'info' };

export function toast(text: string, kind: T['kind'] = 'info') {
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('ng-toast', { detail: { text, kind } }));
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([]);
  useEffect(() => {
    let n = 0;
    const on = (e: Event) => {
      const d = (e as CustomEvent).detail as Omit<T, 'id'>;
      const id = ++n;
      setItems((x) => [...x.slice(-3), { id, ...d }]);
      setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), d.kind === 'error' ? 5000 : 2500);
    };
    window.addEventListener('ng-toast', on);
    return () => window.removeEventListener('ng-toast', on);
  }, []);
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] flex flex-col gap-2 items-center pointer-events-none w-[min(92vw,520px)]">
      {items.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`animate-pop pointer-events-auto rounded-xl px-4 py-2 font-semibold shadow-2xl ${
            t.kind === 'error' ? 'bg-rose-600' : t.kind === 'ok' ? 'bg-emerald-500 text-black' : 'bg-white text-black'
          }`}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
