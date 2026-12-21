'use client';
import { useEffect, useRef } from 'react';
import { TeamAvatar, TimerDisplay } from '@/components/ui';
import { teamById, type TvProps } from '../tv-common';
import type { Stroke } from './logic';

type V = { mode: string; phase: string; turnTeam: string | null; category: string | null; cardSource: string | null; turnLog: { word: string; result: string; teamId: string }[]; strokes: Stroke[]; turnCount: number };

const MODE_TITLE: Record<string, [string, string]> = {
  mimica: ['Mímica', '🤐 Sin hablar, sin sonidos'], tabu: ['Tabú', '🚫 Sin decir las palabras prohibidas'],
  dibujar: ['Dibuja', '✏️ Sin letras ni números'], explicar: ['Explica', '🗣️ Sin decir la palabra ni derivadas'],
};

export function StrokesCanvas({ strokes, className = '' }: { strokes: Stroke[]; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    c.width = rect.width * devicePixelRatio;
    c.height = rect.height * devicePixelRatio;
    const g = c.getContext('2d')!;
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, c.width, c.height);
    g.lineCap = g.lineJoin = 'round';
    for (const s of strokes) {
      g.strokeStyle = s.c;
      g.lineWidth = s.w * (c.width / 800);
      g.beginPath();
      for (let i = 0; i < s.p.length; i += 2) {
        const x = s.p[i] * c.width;
        const y = s.p[i + 1] * c.height;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      if (s.p.length === 2) g.lineTo(s.p[0] * c.width + 0.1, s.p[1] * c.height);
      g.stroke();
    }
  }, [strokes]);
  return <canvas ref={ref} className={`w-full h-full rounded-[1em] ${className}`} />;
}

export default function MimicaTv({ live, view, now }: TvProps<V>) {
  const team = teamById(live, view.turnTeam);
  const [title, sub] = MODE_TITLE[view.mode] ?? MODE_TITLE.mimica;
  const thisTurn = view.turnLog.filter((l) => l.teamId === view.turnTeam).slice(-12);
  const hits = thisTurn.filter((l) => l.result === 'ok').length;
  return (
    <div className="h-full grid grid-cols-[1fr_20em] gap-[1.5em]">
      <div className="flex flex-col gap-[1em] min-h-0">
        <div className="text-center">
          <h2 className="font-display uppercase text-[5em] leading-none glow">{title}</h2>
          <p className="text-[1.5em] text-white/70">{sub}</p>
        </div>
        {view.mode === 'dibujar' ? (
          <div className="flex-1 min-h-0"><StrokesCanvas strokes={view.strokes} /></div>
        ) : (
          <div className="flex-1 grid place-items-center">
            {view.phase === 'running' ? (
              <div className="text-center">
                <div className="text-[1.5em] text-white/60 uppercase tracking-widest">Categoría</div>
                <div className="font-display uppercase text-[4.5em] text-amber-300">{view.category}</div>
                {view.cardSource === 'secreta' && <div className="chip !text-[1em] bg-fuchsia-500/30">🤫 Anécdota secreta</div>}
              </div>
            ) : (
              <div className="font-display text-[3em] uppercase text-white/60">{view.phase === 'ended' ? '¡Tiempo!' : 'Preparados…'}</div>
            )}
          </div>
        )}
      </div>
      <div className="flex flex-col gap-[1em]">
        {team && (
          <div className="rounded-[1em] p-[1em] text-center border-[0.15em]" style={{ borderColor: team.color, background: `${team.color}22` }}>
            <TeamAvatar team={team} size={60} className="mx-auto" />
            <div className="font-display uppercase text-[2em]">{team.name}</div>
            <div className="font-display text-[4em] text-emerald-400 leading-none">{hits}</div>
            <div className="text-white/60">aciertos este turno</div>
          </div>
        )}
        <div className="grid place-items-center"><TimerDisplay timer={live.timer} now={now} big /></div>
        <div className="grid gap-1 content-start">
          {thisTurn.map((l, i) => (
            <div key={i} className={`rounded-lg px-3 py-1 font-semibold ${l.result === 'ok' ? 'bg-emerald-500/30' : l.result === 'foul' ? 'bg-rose-600/40' : 'bg-white/5 text-white/60'}`}>
              {l.result === 'ok' ? '✅' : l.result === 'foul' ? '🚫' : '⏭'} {l.word}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
