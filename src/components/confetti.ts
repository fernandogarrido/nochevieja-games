'use client';
import confetti from 'canvas-confetti';

type Fire = (opts: confetti.Options) => void;

/** El confeti cae dentro del escenario (su propio lienzo), no por encima de los mandos. */
let target: Fire | null = null;

export function setConfettiCanvas(canvas: HTMLCanvasElement | null) {
  if (!canvas) {
    target = null;
    return;
  }
  const inst = confetti.create(canvas, { resize: true, useWorker: false });
  target = (o) => void inst(o);
}

const fire: Fire = (o) => (target ? target(o) : void confetti(o));
const DEFAULT = ['#facc15', '#f472b6', '#60a5fa', '#34d399', '#ffffff'];

export function burst(colors?: string[]) {
  const c = colors?.length ? colors : DEFAULT;
  fire({ particleCount: 160, spread: 100, origin: { y: 0.6 }, colors: c, scalar: 1.2 });
}

export function celebration(colors?: string[], seconds = 6) {
  const end = Date.now() + seconds * 1000;
  const c = colors?.length ? colors : DEFAULT;
  const frame = () => {
    fire({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: c });
    fire({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: c });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}
