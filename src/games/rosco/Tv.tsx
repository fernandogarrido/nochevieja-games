'use client';
import { useTicker } from '@/lib/useLive';
import { formatClock } from '@/lib/timer';
import { TeamAvatar } from '@/components/ui';
import { teamById, type TvProps } from '../tv-common';

type QV = { letter: string; mode: string; status: string; answer: string | null };
type TV = { roscoName: string; idx: number; remainingMs: number; endsAt: number | null; running: boolean; done: boolean; correct: number; wrong: number; rebotesWon: number; questions: QV[] };
export type RoscoView = {
  phase: 'setup' | 'playing' | 'finished';
  seconds: number;
  order: string[];
  active: string | null;
  teams: Record<string, TV>;
  current: { letter: string; mode: string; definition: string } | null;
  rebote: { teamId: string; open: boolean; letter: string; mode: string; definition: string | null } | null;
};

const COLORS: Record<string, string> = { pending: '#2563eb', correct: '#16a34a', wrong: '#dc2626', passed: '#2563eb' };

export function remainingOf(t: TV, now: number) {
  return t.running && t.endsAt ? Math.max(0, t.endsAt - now) : t.remainingMs;
}

export function RoscoWheel({ team, size, activeIdx, showCurrent }: { team: TV; size: number; activeIdx: number | null; showCurrent: boolean }) {
  const n = team.questions.length;
  const R = size / 2 - size * 0.07;
  const r = Math.max(10, (Math.PI * R) / Math.max(n, 1) * 0.85);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" height="100%">
      {team.questions.map((q, i) => {
        const ang = (i / n) * Math.PI * 2 - Math.PI / 2;
        const x = size / 2 + R * Math.cos(ang);
        const y = size / 2 + R * Math.sin(ang);
        const cur = showCurrent && i === activeIdx;
        return (
          <g key={q.letter} style={{ transition: 'all .3s' }}>
            {cur && <circle cx={x} cy={y} r={r * 1.35} fill="none" stroke="#fff" strokeWidth={r * 0.18} className="animate-pulse" />}
            <circle cx={x} cy={y} r={cur ? r * 1.15 : r} fill={COLORS[q.status]} stroke={q.status === 'passed' ? '#facc15' : '#ffffff55'} strokeWidth={q.status === 'passed' ? r * 0.16 : r * 0.06} />
            <text x={x} y={y + r * 0.38} textAnchor="middle" fontSize={r * 1.05} fontFamily="var(--font-display)" fill="#fff">
              {q.letter}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function RoscoTv({ live, view, now }: TvProps<RoscoView>) {
  useTicker(200, view.phase === 'playing');
  const t = view.active ? view.teams[view.active] : null;
  const team = teamById(live, view.active);
  if (view.phase === 'setup') {
    return (
      <div className="h-full grid place-items-center text-center">
        <div>
          <div className="text-[8em] animate-float">🔤</div>
          <h2 className="font-display text-[4em] uppercase glow">Preparando los roscos…</h2>
          <p className="text-[1.5em] text-white/60">{view.seconds} segundos por equipo</p>
        </div>
      </div>
    );
  }
  if (view.phase === 'finished' || !t || !team) {
    return (
      <div className="h-full flex flex-col">
        <h2 className="font-display text-[3em] uppercase text-center glow mb-[0.5em]">Resultado del Rosco</h2>
        <div className="flex-1 grid gap-[1.5em]" style={{ gridTemplateColumns: `repeat(${view.order.length}, minmax(0,1fr))` }}>
          {view.order.map((id) => {
            const tt = view.teams[id];
            const tm = teamById(live, id);
            if (!tt || !tm) return null;
            return (
              <div key={id} className="rounded-[1.2em] p-[1em] bg-white/5 border-[0.15em] flex flex-col items-center" style={{ borderColor: tm.color }}>
                <div className="flex items-center gap-2"><TeamAvatar team={tm} size={40} /><span className="font-display text-[1.8em] uppercase">{tm.name}</span></div>
                <div className="w-[70%] aspect-square"><RoscoWheel team={tt} size={400} activeIdx={null} showCurrent={false} /></div>
                <div className="font-display text-[3.2em] text-emerald-400 leading-none">{tt.correct}</div>
                <div className="text-white/60">aciertos · {tt.wrong} fallos · {tt.rebotesWon} rebotes</div>
                <div className="mt-2 flex flex-wrap gap-1 justify-center text-[0.8em]">
                  {tt.questions.filter((q) => q.status !== 'correct' && q.answer).map((q) => (
                    <span key={q.letter} className="chip">{q.letter}: {q.answer}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  const rem = remainingOf(t, now());
  const lastRevealed = t.questions.filter((q) => q.answer && q.status === 'wrong').slice(-3);
  return (
    <div className="h-full grid grid-cols-[1.25fr_1fr] grid-rows-[100%] gap-[2em] items-center">
      <div className="relative aspect-square h-full max-w-full justify-self-center">
        <RoscoWheel team={t} size={600} activeIdx={t.idx} showCurrent={!t.done} />
        <div className="absolute inset-[22%] rounded-full grid place-items-center text-center" style={{ background: `radial-gradient(circle, ${team.color}55, transparent 70%)` }}>
          <div>
            <TeamAvatar team={team} size={64} className="mx-auto" />
            <div className="font-display uppercase text-[1.6em] mt-1">{team.name}</div>
            <div className={`font-display text-[5em] leading-none ${rem < 15000 ? 'text-rose-400' : 'text-amber-300'}`}>{formatClock(rem)}</div>
            <div className="text-[1.3em]"><span className="text-emerald-400 font-bold">{t.correct}</span> ✓ · <span className="text-rose-400 font-bold">{t.wrong}</span> ✗</div>
            {!t.running && !t.done && <div className="chip mt-1 !text-[0.9em]">⏸ En pausa</div>}
          </div>
        </div>
      </div>
      <div className="flex flex-col gap-[1em]">
        {view.rebote && (
          <div className="rounded-[1em] p-[1em] bg-amber-400 text-black animate-pop">
            <div className="font-display text-[2.4em] uppercase">¡Rebote! · {view.rebote.letter}</div>
            {view.rebote.open && view.rebote.definition ? (
              <p className="text-[1.5em] font-semibold">{view.rebote.mode === 'empieza' ? 'Empieza por' : 'Contiene la'} {view.rebote.letter}: {view.rebote.definition}</p>
            ) : (
              <p className="text-[1.2em]">Los demás equipos pueden robar la letra…</p>
            )}
          </div>
        )}
        {view.current && !t.done ? (
          <div key={view.current.letter} className="rounded-[1.2em] p-[1.2em] bg-blue-600/30 border-[0.15em] border-blue-400 animate-pop">
            <div className="font-display uppercase text-[2em] text-blue-200">
              {view.current.mode === 'empieza' ? 'Empieza por' : 'Contiene la'} <span className="text-white text-[1.6em]">{view.current.letter}</span>
            </div>
            <p className="text-[2em] font-semibold leading-snug mt-2">{view.current.definition}</p>
          </div>
        ) : (
          <div className="rounded-[1.2em] p-[1.2em] bg-white/5 text-[2em] font-display uppercase text-center">{t.done ? 'Rosco terminado' : 'Esperando…'}</div>
        )}
        {lastRevealed.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {lastRevealed.map((q) => (
              <span key={q.letter} className="chip !text-[1em] bg-rose-600/40">{q.letter}: {q.answer}</span>
            ))}
          </div>
        )}
        <div className="grid gap-[0.6em]">
          {view.order.filter((id) => id !== view.active).map((id) => {
            const o = view.teams[id];
            const tm = teamById(live, id);
            if (!o || !tm) return null;
            return (
              <div key={id} className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2">
                <TeamAvatar team={tm} size={30} />
                <span className="font-semibold">{tm.name}</span>
                <span className="ml-auto text-emerald-400 font-bold">{o.correct} ✓</span>
                <span className="font-display text-[1.3em] w-[3em] text-right">{o.done ? 'FIN' : formatClock(remainingOf(o, now()))}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
