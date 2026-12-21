'use client';
import { TeamAvatar } from '@/components/ui';
import { SourceBadge, teamById, TvTitle, type TvProps } from '../tv-common';

type V = {
  phase: string; tiebreak: boolean; round: number;
  question: { type: string; category: string; question: string; options: string[]; unit: string; source: string; correct: number | null; answer: string | null } | null;
  answered: string[]; answers: Record<string, string>; winners: string[];
};

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const OPT_COLORS = ['from-rose-500 to-rose-700', 'from-sky-500 to-sky-700', 'from-amber-400 to-amber-600', 'from-emerald-500 to-emerald-700', 'from-fuchsia-500 to-fuchsia-700', 'from-orange-500 to-orange-700'];

export default function DesafioTv({ live, view }: TvProps<V>) {
  const q = view.question;
  if (!q) return <div className="h-full grid place-items-center"><TvTitle sub="Preguntas rápidas, nervios lentos">⚡ El Gran Desafío</TvTitle></div>;
  const revealed = view.phase === 'revealed';
  return (
    <div className="h-full flex flex-col gap-[1.2em] justify-center">
      <div className="flex justify-center gap-2 flex-wrap">
        {view.tiebreak && <span className="chip !text-[1.1em] bg-rose-600 animate-pulse">⚔️ DESEMPATE</span>}
        <span className="chip !text-[1em]">{q.category}</span>
        <span className="chip !text-[1em]">{q.type === 'opciones' ? '4 opciones' : q.type === 'estimacion' ? '📏 Estimación: gana el más cercano' : '⚡ Respuesta rápida'}</span>
        <SourceBadge source={q.source} />
      </div>
      <h2 key={view.round} className="animate-pop text-center text-[3.2em] font-bold leading-tight max-w-[90%] mx-auto">{q.question}</h2>
      {q.type === 'opciones' && (
        <div className="grid grid-cols-2 gap-[1em] max-w-[85%] mx-auto w-full">
          {q.options.map((o, i) => {
            const isCorrect = revealed && q.correct === i;
            const teamsHere = revealed ? live.teams.filter((t) => view.answers[t.id] === String(i)) : [];
            return (
              <div key={i} className={`rounded-[1em] p-[0.8em] bg-gradient-to-br ${OPT_COLORS[i]} flex items-center gap-3 transition-all duration-500 ${revealed && !isCorrect ? 'opacity-30 scale-95' : ''} ${isCorrect ? 'ring-[0.25em] ring-white scale-105' : ''}`}>
                <span className="font-display text-[2.2em] w-[1.4em] h-[1.4em] grid place-items-center rounded-full bg-black/30">{LETTERS[i]}</span>
                <span className="text-[1.9em] font-bold">{o}</span>
                <span className="ml-auto flex gap-1">{teamsHere.map((t) => <TeamAvatar key={t.id} team={t} size={34} />)}</span>
              </div>
            );
          })}
        </div>
      )}
      {q.type !== 'opciones' && revealed && (
        <div className="text-center animate-pop">
          <div className="text-[1.3em] uppercase tracking-widest text-white/60">Respuesta</div>
          <div className="font-display text-[5em] text-shine glow leading-none">{q.answer} {q.unit}</div>
        </div>
      )}
      <div className="grid gap-[1em]" style={{ gridTemplateColumns: `repeat(${live.teams.length}, minmax(0,1fr))` }}>
        {live.teams.map((t) => {
          const ans = view.answers[t.id];
          const win = view.winners.includes(t.id);
          const has = view.answered.includes(t.id);
          return (
            <div key={t.id} className={`rounded-[1em] p-[0.7em] border-[0.15em] flex items-center gap-2 transition ${win ? 'bg-emerald-500/30 scale-105' : 'bg-white/5'}`} style={{ borderColor: t.color }}>
              <TeamAvatar team={t} size={34} />
              <span className="font-bold truncate">{t.name}</span>
              <span className="ml-auto font-display text-[1.6em]">
                {revealed ? (q.type === 'opciones' ? (ans !== undefined ? LETTERS[Number(ans)] : '—') : ans ?? '—') : has ? '🔒' : '…'}
              </span>
              {revealed && <span>{win ? '✅' : '❌'}</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
