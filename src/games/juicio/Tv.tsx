'use client';
import { Qr } from '@/components/ui';
import { useBaseUrl } from '@/lib/useLive';
import { SourceBadge, TeamPicks, TvTitle, type TvProps } from '../tv-common';

type V = { round: number; accusation: { text: string; source: string } | null; picks: Record<string, string>; votingOpen: boolean; voteCount: number; revealed: boolean; verdict: string[]; tally: Record<string, number>; winners: string[] };

export default function JuicioTv({ live, view }: TvProps<V>) {
  const base = useBaseUrl();
  if (!view.accusation) return <div className="h-full grid place-items-center"><TvTitle sub="Nadie es inocente esta noche">⚖️ Se abre la sesión</TvTitle></div>;
  const tally = Object.entries(view.tally).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const max = Math.max(1, ...tally.map(([, v]) => v));
  return (
    <div className="h-full flex flex-col gap-[1.2em] justify-center">
      <div className="flex justify-center gap-2"><span className="chip !text-[1em]">⚖️ Caso #{view.round}</span><SourceBadge source={view.accusation.source} /></div>
      <h2 key={view.round} className="animate-pop text-center text-[3.4em] font-bold leading-tight max-w-[90%] mx-auto">{view.accusation.text}</h2>
      {view.votingOpen && (
        <div className="flex items-center justify-center gap-[2em] animate-pop">
          {base && <Qr url={`${base}/p/${live.code}`} size={150} />}
          <div>
            <div className="font-display uppercase text-[2.2em]">📱 ¡Votad desde el móvil!</div>
            <div className="text-[1.4em] text-white/70">{base.replace(/^https?:\/\//, '')}/p/{live.code}</div>
            <div className="font-display text-[3em] text-amber-300">{view.voteCount} votos</div>
          </div>
        </div>
      )}
      {view.revealed && (
        <div className="text-center animate-pop">
          {view.verdict.length ? (
            <>
              <div className="text-[1.4em] uppercase tracking-[0.3em] text-rose-300">Veredicto: culpable</div>
              <div className="font-display text-[5em] uppercase text-shine glow leading-none">{view.verdict.join(' · ')}</div>
            </>
          ) : (
            <div className="font-display text-[3em] uppercase">Caso sobreseído (sin veredicto)</div>
          )}
          {tally.length > 0 && (
            <div className="mt-[1em] max-w-[60%] mx-auto grid gap-1">
              {tally.map(([name, v]) => (
                <div key={name} className="flex items-center gap-2">
                  <span className="w-[8em] text-right truncate">{name}</span>
                  <div className="h-[1.2em] rounded bg-gradient-to-r from-amber-400 to-rose-500" style={{ width: `${(v / max) * 70}%`, transition: 'width 1s' }} />
                  <span className="font-bold">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <TeamPicks live={live} picks={view.picks} winners={view.winners} revealed={view.revealed} />
    </div>
  );
}
