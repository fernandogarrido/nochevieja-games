'use client';
import { SourceBadge, TeamPicks, TvTitle, type TvProps } from '../tv-common';

type V = { round: number; phrase: { text: string; source: string; author: string | null; context: string | null } | null; picks: Record<string, string>; revealed: boolean; winners: string[] };

export default function QuienDijoTv({ live, view }: TvProps<V>) {
  if (!view.phrase) return <div className="h-full grid place-items-center"><TvTitle sub="Preparad vuestras sospechas…">¿Quién dijo eso?</TvTitle></div>;
  return (
    <div className="h-full flex flex-col gap-[1.5em] justify-center">
      <div className="flex justify-center gap-2"><span className="chip !text-[1em]">Frase #{view.round}</span><SourceBadge source={view.phrase.source} /></div>
      <blockquote key={view.round} className="animate-pop relative mx-auto max-w-[85%] text-center">
        <span className="absolute -left-[0.5em] -top-[0.4em] text-[6em] text-fuchsia-400/60 font-display leading-none">“</span>
        <p className="text-[3.2em] font-bold leading-tight">{view.phrase.text}</p>
        <span className="absolute -right-[0.4em] -bottom-[0.9em] text-[6em] text-fuchsia-400/60 font-display leading-none">”</span>
      </blockquote>
      {view.revealed && (
        <div className="text-center animate-pop">
          <div className="text-[1.3em] text-white/60 uppercase tracking-widest">La dijo…</div>
          <div className="font-display text-[5em] uppercase text-shine glow leading-none">{view.phrase.author}</div>
          {view.phrase.context && <div className="text-[1.3em] text-white/70 mt-1">{view.phrase.context}</div>}
        </div>
      )}
      <TeamPicks live={live} picks={view.picks} winners={view.winners} revealed={view.revealed} />
    </div>
  );
}
