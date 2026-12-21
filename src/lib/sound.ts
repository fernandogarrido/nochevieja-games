'use client';
import type { FxKind } from './types';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

export function unlockAudio() {
  if (typeof window === 'undefined') return;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.6;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

export function audioReady() {
  return !!ctx && ctx.state === 'running';
}

function tone(freq: number, at: number, dur: number, type: OscillatorType = 'sine', vol = 0.25, slideTo?: number) {
  if (!ctx || !master) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime + at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + at + dur);
  g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
  g.gain.exponentialRampToValueAtTime(vol, ctx.currentTime + at + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  o.connect(g).connect(master);
  o.start(ctx.currentTime + at);
  o.stop(ctx.currentTime + at + dur + 0.05);
}

function noise(at: number, dur: number, vol = 0.3, from = 4000, to = 300) {
  if (!ctx || !master) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(from, ctx.currentTime + at);
  f.frequency.exponentialRampToValueAtTime(to, ctx.currentTime + at + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, ctx.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
  src.connect(f).connect(g).connect(master);
  src.start(ctx.currentTime + at);
}

export function playFx(kind: FxKind) {
  if (!ctx) return;
  switch (kind) {
    case 'correct':
      tone(880, 0, 0.15, 'triangle', 0.3);
      tone(1320, 0.12, 0.35, 'triangle', 0.3);
      break;
    case 'wrong':
      tone(196, 0, 0.5, 'sawtooth', 0.22, 110);
      tone(185, 0.02, 0.5, 'square', 0.1, 100);
      break;
    case 'pass':
      tone(700, 0, 0.12, 'sine', 0.25);
      tone(520, 0.1, 0.2, 'sine', 0.25);
      break;
    case 'buzzer':
      tone(130, 0, 0.7, 'square', 0.25);
      tone(138, 0, 0.7, 'sawtooth', 0.15);
      break;
    case 'fanfare': {
      const notes = [523, 659, 784, 1047, 784, 1047, 1319];
      notes.forEach((n, i) => tone(n, i * 0.11, i === notes.length - 1 ? 0.9 : 0.18, 'triangle', 0.28));
      notes.forEach((n, i) => tone(n / 2, i * 0.11, 0.2, 'square', 0.06));
      break;
    }
    case 'whoosh':
      noise(0, 0.5, 0.35, 300, 5000);
      break;
    case 'drum':
      for (let i = 0; i < 18; i++) noise(i * 0.06, 0.08, 0.15 + i * 0.01, 1200, 400);
      tone(80, 1.1, 0.5, 'sine', 0.5, 40);
      noise(1.1, 0.4, 0.4, 3000, 800);
      break;
    case 'card':
      [1568, 2093, 2637, 3136].forEach((n, i) => tone(n, i * 0.07, 0.25, 'sine', 0.15));
      break;
    case 'tick':
      tone(1000, 0, 0.05, 'square', 0.12);
      break;
  }
}
