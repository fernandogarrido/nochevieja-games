'use client';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { setConfettiCanvas } from '@/components/confetti';

const W = 1920;
const H = 1080;

/**
 * Dibuja el escenario en un lienzo fijo de 1920×1080 y lo escala para que quepa entero
 * (como una tele 16:9) en el espacio disponible: móvil en vertical, horizontal o tele.
 */
export function StageFrame({ children, className = '' }: { children: ReactNode; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setScale(Math.min(el.clientWidth / W, el.clientHeight / H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} data-stage className={`overflow-hidden bg-[#07051a] ${className || "relative"}`}>
      <div
        className="absolute left-1/2 top-1/2"
        style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})`, visibility: scale ? 'visible' : 'hidden' }}
      >
        {children}
      </div>
      <canvas ref={setConfettiCanvas} className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden />
    </div>
  );
}
