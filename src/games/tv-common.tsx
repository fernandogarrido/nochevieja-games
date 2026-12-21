'use client';
import type { ReactNode } from 'react';
import type { PublicLive, Team } from '@/lib/types';
import { TeamAvatar } from '@/components/ui';

export interface TvProps<V = any> {
  live: PublicLive;
  view: V;
  now: () => number;
}

export function teamById(live: PublicLive, id: string | null | undefined): Team | undefined {
  return live.teams.find((t) => t.id === id);
}

export function TvTitle({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div className="text-center">
      <h1 className="font-display uppercase text-[3.2em] leading-none tracking-wide glow">{children}</h1>
      {sub && <p className="text-[1.3em] text-white/70 mt-2">{sub}</p>}
    </div>
  );
}

/** Tarjetas de elección de cada equipo (¿Quién dijo?, Juicio, ¿Quién es?, Desafío) */
export function TeamPicks({ live, picks, winners, revealed, hidden }: { live: PublicLive; picks: Record<string, string>; winners: string[]; revealed: boolean; hidden?: boolean }) {
  return (
    <div className="grid gap-[1em]" style={{ gridTemplateColumns: `repeat(${live.teams.length}, minmax(0,1fr))` }}>
      {live.teams.map((t) => {
        const pick = picks[t.id];
        const win = revealed && winners.includes(t.id);
        const lose = revealed && pick && !win;
        return (
          <div
            key={t.id}
            className={`rounded-[1em] p-[0.8em] border-[0.15em] transition-all duration-500 ${win ? 'scale-105 bg-emerald-500/30' : lose ? 'opacity-50' : 'bg-white/5'}`}
            style={{ borderColor: t.color }}
          >
            <div className="flex items-center gap-[0.5em]">
              <TeamAvatar team={t} size={36} />
              <span className="font-bold text-[1.1em] truncate">{t.name}</span>
              {win && <span className="ml-auto text-[1.4em]">✅</span>}
              {lose && <span className="ml-auto text-[1.4em]">❌</span>}
            </div>
            <div className="mt-[0.4em] font-display uppercase text-[1.8em] min-h-[1.3em] truncate">
              {pick ? (hidden && !revealed ? '🔒 Respondido' : pick) : <span className="text-white/30 text-[0.7em] font-sans normal-case">pensando…</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function SourceBadge({ source }: { source?: string }) {
  if (source !== 'secreta') return null;
  return <span className="chip !text-[0.8em] bg-fuchsia-500/30 border border-fuchsia-400/50">🤫 Aportación secreta</span>;
}
