'use client';
import { useEffect, useState } from 'react';

/** Fuerza re-render periódico para relojes y cuentas atrás. */
export function useTicker(ms = 200, active = true) {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setN((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms, active]);
}
