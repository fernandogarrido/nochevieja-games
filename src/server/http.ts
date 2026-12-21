import 'server-only';
import type { EventDoc } from '@/lib/types';
import { GameError } from '@/games/types';
import { hasRole, type Role } from './auth';
import { getEvent, getEventByCode } from './store';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      if (err instanceof HttpError) return json({ error: err.message }, err.status);
      if (err instanceof GameError) return json({ error: err.message }, 400);
      console.error(err);
      return json({ error: 'Error interno del servidor' }, 500);
    }
  };
}

export function loadEvent(id: string): EventDoc {
  const e = getEvent(id);
  if (!e) throw new HttpError(404, 'Evento no encontrado');
  return e;
}

export function loadEventByCode(code: string): EventDoc {
  const e = getEventByCode(code);
  if (!e) throw new HttpError(404, 'Código no válido');
  return e;
}

export async function requireRole(event: EventDoc, role: Role) {
  if (!(await hasRole(event, role))) throw new HttpError(401, role === 'host' ? 'Necesitas el PIN del presentador' : 'Necesitas el PIN de moderación');
}

export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 2_000_000): Promise<T> {
  const text = await req.text();
  if (text.length > maxBytes) throw new HttpError(413, 'Petición demasiado grande');
  try {
    return JSON.parse(text || '{}') as T;
  } catch {
    throw new HttpError(400, 'JSON no válido');
  }
}
