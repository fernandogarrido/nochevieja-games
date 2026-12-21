import type { TimerState } from './types';

export function makeTimer(seconds: number, label = ''): TimerState {
  const ms = Math.max(0, Math.round(seconds * 1000));
  return { durationMs: ms, remainingMs: ms, endsAt: null, running: false, label };
}

export function timerRemaining(t: TimerState, now = Date.now()): number {
  if (t.running && t.endsAt) return Math.max(0, t.endsAt - now);
  return Math.max(0, t.remainingMs);
}

export function timerStart(t: TimerState, now = Date.now()): TimerState {
  if (t.running) return t;
  const rem = t.remainingMs > 0 ? t.remainingMs : t.durationMs;
  return { ...t, remainingMs: rem, endsAt: now + rem, running: true };
}

export function timerPause(t: TimerState, now = Date.now()): TimerState {
  if (!t.running) return t;
  return { ...t, remainingMs: timerRemaining(t, now), endsAt: null, running: false };
}

export function timerReset(t: TimerState, seconds?: number): TimerState {
  const ms = seconds !== undefined ? Math.round(seconds * 1000) : t.durationMs;
  return { ...t, durationMs: ms, remainingMs: ms, endsAt: null, running: false };
}

export function timerAdd(t: TimerState, seconds: number, now = Date.now()): TimerState {
  const delta = seconds * 1000;
  if (t.running && t.endsAt) return { ...t, endsAt: Math.max(now, t.endsAt + delta) };
  return { ...t, remainingMs: Math.max(0, t.remainingMs + delta) };
}

export function formatClock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : String(r);
}
