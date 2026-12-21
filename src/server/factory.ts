import 'server-only';
import type { Content, EventDoc, LiveState, ProgramItem, Team } from '@/lib/types';
import { GAMES, GAME_KEYS, TEAM_AVATARS, TEAM_COLORS } from '@/lib/games-meta';
import { DEMO_ROSCO, EXAMPLE_PHRASES, seedAccusations, seedGymTests, seedQuiz, seedWords } from '@/lib/seeds';
import { uid } from '@/lib/text';
import { makeTimer } from '@/lib/timer';
import { hashSecret, newSalt } from './auth';
import { listEvents } from './store';

export function newCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const taken = new Set(listEvents().map((e) => e.code));
  for (;;) {
    let c = '';
    const bytes = new Uint8Array(6);
    globalThis.crypto.getRandomValues(bytes);
    for (const b of bytes) c += chars[b % chars.length];
    if (!taken.has(c)) return c;
  }
}

export function defaultTeams(n = 3, perTeam = 6): Team[] {
  const names = ['Los Turrones', 'Las Uvas Locas', 'El Cava Club', 'Los Petardos', 'Las Campanadas'];
  return Array.from({ length: n }, (_, i) => ({
    id: uid(8),
    name: names[i] ?? `Equipo ${i + 1}`,
    color: TEAM_COLORS[i % TEAM_COLORS.length],
    avatar: TEAM_AVATARS[i % TEAM_AVATARS.length],
    players: Array.from({ length: perTeam }, (_, j) => ({ id: uid(8), name: `Jugador ${i * perTeam + j + 1}` })),
  }));
}

export function defaultProgram(): ProgramItem[] {
  return GAME_KEYS.map((key) => ({
    id: uid(8), game: key, title: GAMES[key].name, points: GAMES[key].defaultPoints, seconds: GAMES[key].defaultSeconds, enabled: true, done: false,
  }));
}

export function defaultContent(): Content {
  return {
    roscos: [{ id: uid(), name: 'Rosco de cultura general', theme: 'Cultura general', difficulty: 1, sealed: false, questions: DEMO_ROSCO.map((q) => ({ ...q })), createdAt: Date.now() }],
    phrases: EXAMPLE_PHRASES.map((p) => ({ ...p, id: uid() })),
    accusations: seedAccusations(() => uid()),
    videos: [],
    gymTests: seedGymTests(() => uid()),
    photos: [],
    words: seedWords(() => uid()),
    quiz: seedQuiz(() => uid()),
  };
}

export function defaultLive(): LiveState {
  return { screen: 'lobby', programIndex: null, game: null, timer: makeTimer(60), announcement: null, fx: null, effects: [], rev: 1 };
}

export function createEventDoc(opts: { name: string; hostPin: string; teams?: Team[]; teamCount?: number; perTeam?: number }): EventDoc {
  const salt = newSalt();
  const teams = opts.teams ?? defaultTeams(opts.teamCount ?? 3, opts.perTeam ?? 6);
  const now = Date.now();
  return {
    id: uid(14),
    code: newCode(),
    name: opts.name.trim() || 'NOCHEVIEJA GAMES',
    createdAt: now,
    updatedAt: now,
    auth: { hostSalt: salt, hostHash: hashSecret(opts.hostPin, salt), modSalt: null, modHash: null, modInviteHash: null, version: 1 },
    settings: { style: 'Competición y cachondeo', publicUrl: '', soundOnTv: true, contributionsOpen: true, moderation: 'auto' },
    teams,
    program: defaultProgram(),
    content: defaultContent(),
    scores: [],
    cards: Object.fromEntries(teams.map((t) => [t.id, []])),
    live: defaultLive(),
    media: {},
  };
}
