'use client';
import { MediaImg } from '@/components/MediaImg';
import { SourceBadge, TeamPicks, TvTitle, type TvProps } from '../tv-common';

type V = {
  round: number; mode: string; zoom: number; focus: { x: number; y: number }; blur: boolean; revealed: boolean; picks: Record<string, string>; winners: string[];
  photo: { src: string; kind: string; source: string; hint: string | null; anecdote: string | null; who: string | null; year: string | null; age: string | null } | null;
};

const MODE_Q: Record<string, string> = { quien: '¿Quién es?', edad: '¿Qué edad tenía?', ano: '¿De qué año es la foto?', parte: '¿De quién es este trozo?', anecdota: '¿Qué pasó aquí?' };

export default function QuienEsTv({ live, view }: TvProps<V>) {
  const p = view.photo;
  if (!p) return <div className="h-full grid place-items-center"><TvTitle sub="Antes de ser lo que somos…">📸 ¿Quién es ese?</TvTitle></div>;
  const zoom = view.mode === 'parte' && !view.revealed ? view.zoom : 1;
  return (
    <div className="h-full grid grid-cols-[1.4fr_1fr] gap-[1.5em]">
      <div className="relative rounded-[1.2em] overflow-hidden bg-black min-h-0">
        <MediaImg
          key={p.src}
          src={p.src}
          alt="Foto del concurso"
          className="w-full h-full object-contain transition-all duration-700"
          style={{ transform: `scale(${zoom})`, transformOrigin: `${view.focus.x}% ${view.focus.y}%`, filter: view.blur && !view.revealed ? 'blur(18px)' : 'none' }}
        />
        {view.revealed && p.who && (
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent p-[1em] text-center animate-pop">
            <div className="font-display text-[4em] uppercase text-shine leading-none">{p.who}</div>
            <div className="text-[1.4em]">{[p.age && `${p.age} años`, p.year].filter(Boolean).join(' · ')}</div>
          </div>
        )}
      </div>
      <div className="flex flex-col gap-[1em] justify-center">
        <div className="flex gap-2 flex-wrap"><span className="chip !text-[1em]">Foto #{view.round}</span><SourceBadge source={p.source} /></div>
        <h2 className="font-display uppercase text-[3.4em] leading-none glow">{MODE_Q[view.mode]}</h2>
        {p.hint && <div className="text-[1.5em] rounded-xl bg-amber-400 text-black px-3 py-2">💡 {p.hint}</div>}
        {p.anecdote && <div className="text-[1.5em] rounded-xl bg-white/10 px-3 py-2">📖 {p.anecdote}</div>}
        <TeamPicks live={live} picks={view.picks} winners={view.winners} revealed={view.revealed} />
      </div>
    </div>
  );
}
