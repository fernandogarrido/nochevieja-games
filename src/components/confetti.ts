'use client';
import confetti from 'canvas-confetti';

export function burst(colors?: string[]) {
  const c = colors?.length ? colors : ['#facc15', '#f472b6', '#60a5fa', '#34d399', '#ffffff'];
  confetti({ particleCount: 160, spread: 100, origin: { y: 0.6 }, colors: c, scalar: 1.2 });
}

export function celebration(colors?: string[], seconds = 6) {
  const end = Date.now() + seconds * 1000;
  const c = colors?.length ? colors : ['#facc15', '#f472b6', '#60a5fa', '#34d399', '#ffffff'];
  const frame = () => {
    confetti({ particleCount: 6, angle: 60, spread: 70, origin: { x: 0, y: 0.7 }, colors: c });
    confetti({ particleCount: 6, angle: 120, spread: 70, origin: { x: 1, y: 0.7 }, colors: c });
    if (Date.now() < end) requestAnimationFrame(frame);
  };
  frame();
}
