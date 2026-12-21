import 'server-only';
import crypto from 'node:crypto';
import fss from 'node:fs';
import path from 'node:path';
import { cookies } from 'next/headers';
import type { EventDoc } from '@/lib/types';
import { DATA_DIR } from './store';

export type Role = 'host' | 'mod';

let secretCache: Buffer | null = null;
function secret(): Buffer {
  if (secretCache) return secretCache;
  if (process.env.APP_SECRET) return (secretCache = Buffer.from(process.env.APP_SECRET));
  const file = path.join(DATA_DIR, 'secret.key');
  fss.mkdirSync(DATA_DIR, { recursive: true });
  if (!fss.existsSync(file)) fss.writeFileSync(file, crypto.randomBytes(48).toString('hex'), { mode: 0o600 });
  secretCache = Buffer.from(fss.readFileSync(file, 'utf8').trim());
  return secretCache;
}

export function newSalt() {
  return crypto.randomBytes(16).toString('hex');
}

export function hashSecret(value: string, salt: string): string {
  return crypto.scryptSync(value, salt, 32).toString('hex');
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
}

export function randomToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function checkPin(event: EventDoc, role: Role, pin: string): boolean {
  if (role === 'host') return safeEqual(hashSecret(pin, event.auth.hostSalt), event.auth.hostHash);
  if (!event.auth.modHash || !event.auth.modSalt) return false;
  return safeEqual(hashSecret(pin, event.auth.modSalt), event.auth.modHash);
}

function sign(eventId: string, role: Role, version: number) {
  return crypto.createHmac('sha256', secret()).update(`${eventId}:${role}:${version}`).digest('base64url');
}

export function cookieName(eventId: string, role: Role) {
  return `ng${role === 'host' ? 'h' : 'm'}_${eventId}`;
}

export async function setSession(event: EventDoc, role: Role) {
  const jar = await cookies();
  jar.set(cookieName(event.id, role), sign(event.id, role, event.auth.version), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.COOKIE_SECURE === '1',
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSession(eventId: string, role: Role) {
  const jar = await cookies();
  jar.delete(cookieName(eventId, role));
}

export async function hasRole(event: EventDoc, role: Role): Promise<boolean> {
  const jar = await cookies();
  const v = jar.get(cookieName(event.id, role))?.value;
  if (!v) return false;
  return safeEqual(v, sign(event.id, role, event.auth.version));
}

// --- Limitador sencillo de intentos de PIN (en memoria) ---
const g = globalThis as unknown as { __ngAttempts?: Map<string, { n: number; until: number }> };
const attempts = (g.__ngAttempts ??= new Map());

export function rateLimit(key: string, max = 8, windowMs = 5 * 60_000): boolean {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || rec.until < now) {
    attempts.set(key, { n: 1, until: now + windowMs });
    return true;
  }
  rec.n += 1;
  return rec.n <= max;
}
