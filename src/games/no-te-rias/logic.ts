import type { Video } from '@/lib/types';
import { pickRandom, uid } from '@/lib/text';
import { GameError, num, str, teamExists, teamName, type GameCtx, type GameLogic } from '../types';

export type VideoKind = 'file' | 'youtube' | 'vimeo' | 'url';

export interface ClipRef {
  videoId: string;
  title: string;
  kind: VideoKind;
  src: string;
  seconds: number;
}

export interface Participant {
  key: string;
  name: string;
  teamId: string;
  out: boolean;
}

export interface NTRState {
  mode: 'equipo' | 'todos' | 'individual';
  water: boolean;
  phase: 'setup' | 'playing';
  teamIds: string[];
  participants: Participant[];
  clipSeconds: number;
  current: ClipRef | null;
  playback: { status: 'idle' | 'countdown' | 'playing' | 'paused' | 'ended'; startAt: number | null; offsetMs: number; cmd: number };
  played: string[];
  losers: { name: string; teamId: string; video: string; ts: number }[];
  awarded: boolean;
  round: number;
}

export function parseVideoUrl(url: string): { kind: VideoKind; src: string } {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
  if (yt) return { kind: 'youtube', src: yt[1] };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vm) return { kind: 'vimeo', src: vm[1] };
  return { kind: 'url', src: url };
}

export function clipFromVideo(v: Video, ctx: { mediaUrl(id: string): string }): ClipRef {
  if (v.mediaId) return { videoId: v.id, title: v.title, kind: 'file', src: ctx.mediaUrl(v.mediaId), seconds: v.seconds };
  const p = parseVideoUrl(v.url ?? '');
  return { videoId: v.id, title: v.title, ...p, seconds: v.seconds };
}

function setClip(s: NTRState, v: Video, ctx: GameCtx) {
  s.current = clipFromVideo(v, ctx);
  if (!s.played.includes(v.id)) s.played.push(v.id);
  s.playback = { status: 'idle', startAt: null, offsetMs: 0, cmd: s.playback.cmd + 1 };
}

function buildParticipants(ctx: GameCtx, teamIds: string[]): Participant[] {
  const out: Participant[] = [];
  for (const id of teamIds) {
    const t = ctx.event.teams.find((x) => x.id === id);
    if (!t) continue;
    const players = t.players.length ? t.players : Array.from({ length: 3 }, (_, i) => ({ id: uid(), name: `${t.name} ${i + 1}` }));
    for (const p of players) out.push({ key: uid(8), name: p.name, teamId: t.id, out: false });
  }
  return out;
}

export const noTeRiasLogic: GameLogic<NTRState> = {
  init(ctx) {
    return {
      mode: 'todos', water: true, phase: 'setup', teamIds: ctx.event.teams.map((t) => t.id), participants: [],
      clipSeconds: ctx.item.seconds || 60, current: null,
      playback: { status: 'idle', startAt: null, offsetMs: 0, cmd: 0 }, played: [], losers: [], awarded: false, round: 0,
    };
  },
  reduce(s, a, ctx) {
    const now = ctx.now;
    switch (a.type) {
      case 'setup': {
        const mode = a.mode === 'equipo' || a.mode === 'individual' ? a.mode : 'todos';
        s.mode = mode;
        s.water = a.water !== false;
        const ids = Array.isArray(a.teamIds) ? (a.teamIds as unknown[]).filter((x): x is string => teamExists(ctx, x)) : [];
        s.teamIds = mode === 'todos' ? ctx.event.teams.map((t) => t.id) : ids.length ? ids : [ctx.event.teams[0]?.id].filter(Boolean) as string[];
        s.clipSeconds = Math.max(5, Math.min(600, num(a.clipSeconds, s.clipSeconds)));
        s.participants = buildParticipants(ctx, s.teamIds);
        if (mode === 'individual' && Array.isArray(a.names)) {
          const keep = new Set((a.names as unknown[]).map((x) => String(x)));
          s.participants = s.participants.filter((p) => keep.has(p.name));
        }
        s.phase = 'playing';
        s.losers = [];
        s.awarded = false;
        s.round++;
        ctx.announce({
          title: s.water ? '💧 AGUA EN LA BOCA 💧' : '😐 CARA DE PÓKER 😐',
          subtitle: s.teamIds.map((t) => teamName(ctx, t)).join(' · '),
          color: '#14b8a6', icon: '😐',
        });
        return;
      }
      case 'add-participant': {
        if (!teamExists(ctx, a.teamId)) throw new GameError('Equipo no válido');
        const name = str(a.name, 60).trim();
        if (!name) throw new GameError('Nombre vacío');
        s.participants.push({ key: uid(8), name, teamId: a.teamId, out: false });
        return;
      }
      case 'remove-participant':
        s.participants = s.participants.filter((p) => p.key !== a.key);
        return;
      case 'select-video': {
        const v = ctx.event.content.videos.find((x) => x.id === a.videoId);
        if (!v) throw new GameError('Vídeo no encontrado');
        setClip(s, v, ctx);
        return;
      }
      case 'random-video': {
        const all = ctx.event.content.videos.filter((v) => v.enabled && (v.mediaId || v.url));
        if (!all.length) throw new GameError('La biblioteca de vídeos está vacía');
        let pool = all.filter((v) => !s.played.includes(v.id) && v.id !== s.current?.videoId);
        if (!pool.length) {
          s.played = [];
          pool = all.filter((v) => v.id !== s.current?.videoId);
          if (!pool.length) pool = all;
        }
        setClip(s, pickRandom(pool, ctx.rnd)!, ctx);
        if (a.autoplay) {
          s.playback = { status: 'countdown', startAt: now + 3500, offsetMs: 0, cmd: s.playback.cmd + 1 };
          ctx.fx('drum');
        }
        return;
      }
      case 'play': {
        if (!s.current) throw new GameError('Elige un vídeo');
        s.playback = { status: 'countdown', startAt: now + 3500, offsetMs: 0, cmd: s.playback.cmd + 1 };
        ctx.fx('drum');
        return;
      }
      case 'pause': {
        const pb = s.playback;
        if (pb.status === 'playing' || pb.status === 'countdown') {
          const elapsed = pb.startAt && now > pb.startAt ? now - pb.startAt : 0;
          s.playback = { status: 'paused', startAt: null, offsetMs: pb.offsetMs + elapsed, cmd: pb.cmd + 1 };
        }
        return;
      }
      case 'resume': {
        if (s.playback.status === 'paused') s.playback = { ...s.playback, status: 'playing', startAt: now, cmd: s.playback.cmd + 1 };
        return;
      }
      case 'stop':
        s.playback = { status: 'ended', startAt: null, offsetMs: 0, cmd: s.playback.cmd + 1 };
        return;
      case 'lose': {
        const p = s.participants.find((x) => x.key === a.key);
        if (!p) throw new GameError('Participante no encontrado');
        p.out = !p.out;
        if (p.out) {
          s.losers.push({ name: p.name, teamId: p.teamId, video: s.current?.title ?? '', ts: now });
          ctx.fx('buzzer');
          ctx.announce({ title: `¡${p.name.toUpperCase()} SE HA REÍDO!`, subtitle: s.water ? '💦 Agua por todas partes' : 'Eliminado/a', color: '#ef4444', icon: '😂' });
        } else {
          s.losers = s.losers.filter((l) => !(l.name === p.name && l.teamId === p.teamId));
        }
        return;
      }
      case 'award': {
        if (s.awarded) throw new GameError('Los puntos de esta ronda ya se han dado');
        const byTeam: Record<string, number> = {};
        for (const p of s.participants) if (!p.out) byTeam[p.teamId] = (byTeam[p.teamId] ?? 0) + 1;
        for (const [teamId, n] of Object.entries(byTeam)) ctx.award(teamId, n * ctx.item.points, `No te rías: ${n} superviviente(s)`);
        s.awarded = true;
        ctx.fx('fanfare');
        return;
      }
      case 'new-round':
        s.phase = 'setup';
        s.participants = [];
        s.current = null;
        s.playback = { status: 'idle', startAt: null, offsetMs: 0, cmd: s.playback.cmd + 1 };
        return;
      default:
        throw new GameError(`Acción desconocida: ${a.type}`);
    }
  },
  publicView(s) {
    return {
      mode: s.mode, water: s.water, phase: s.phase, teamIds: s.teamIds, participants: s.participants, clipSeconds: s.clipSeconds,
      current: s.current, playback: s.playback, losers: s.losers, awarded: s.awarded, round: s.round,
    };
  },
};
