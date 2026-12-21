import type { Announcement, Contribution, ContributionType, EventDoc, FxKind, ProgramItem, ScoreKind } from '@/lib/types';

export type GameAction = { type: string } & Record<string, unknown>;

export interface GameCtx {
  event: EventDoc;
  item: ProgramItem;
  now: number;
  rnd: () => number;
  award(teamId: string, points: number, reason: string, kind?: ScoreKind): void;
  fx(kind: FxKind): void;
  announce(a: Omit<Announcement, 'id' | 'at'>): void;
  /** Saca una aportación secreta del bote (queda marcada como usada) */
  draw(types: ContributionType[]): Contribution | null;
  timerSet(seconds: number, label: string, autostart?: boolean): void;
  timerStart(): void;
  timerPause(): void;
  mediaUrl(mediaId: string): string;
}

export interface ViewCtx {
  event: EventDoc;
  now: number;
  mediaUrl(mediaId: string): string;
}

export interface GameLogic<S = unknown> {
  init(ctx: GameCtx): S;
  reduce(state: S, action: GameAction, ctx: GameCtx): void;
  publicView(state: S, ctx: ViewCtx): unknown;
  /** Acciones que pueden llegar desde móviles (p.ej. votaciones) */
  publicAction?(state: S, action: GameAction, ctx: GameCtx): { ok: boolean; error?: string };
}

export class GameError extends Error {}

export function str(v: unknown, max = 500): string {
  return typeof v === 'string' ? v.slice(0, max) : '';
}
export function num(v: unknown, def = 0): number {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : def;
}
export function teamExists(ctx: { event: EventDoc }, id: unknown): id is string {
  return typeof id === 'string' && ctx.event.teams.some((t) => t.id === id);
}
export function teamName(ctx: { event: EventDoc }, id: string) {
  return ctx.event.teams.find((t) => t.id === id)?.name ?? '¿?';
}
export function allPlayerNames(event: EventDoc): string[] {
  return event.teams.flatMap((t) => t.players.map((p) => p.name)).filter(Boolean);
}
