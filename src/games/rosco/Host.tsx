'use client';
import { useEffect, useRef, useState } from 'react';
import { useHost, type GameHostProps } from '@/host/context';
import { useTicker } from '@/lib/useLive';
import { formatClock } from '@/lib/timer';
import { TeamAvatar } from '@/components/ui';
import { Answer, Section } from '../host-common';
import { teamRemaining, type RoscoState } from './logic';
import { RoscoWheel } from './Tv';

export default function RoscoHost({ state: s, live }: GameHostProps<RoscoState>) {
  const { gameAct, ev, now } = useHost();
  const [given, setGiven] = useState('');
  const sentTimeout = useRef<string | null>(null);
  useTicker(200, s.phase === 'playing');
  const active = s.active ? s.teams[s.active] : null;
  const rem = active ? teamRemaining(active, now()) : 0;

  // Fin de tiempo automático
  useEffect(() => {
    if (active && active.runningSince && rem <= 0 && sentTimeout.current !== `${s.active}:${active.runningSince}`) {
      sentTimeout.current = `${s.active}:${active.runningSince}`;
      void gameAct({ type: 'timeout' });
    }
  });

  // Atajos de teclado
  useEffect(() => {
    if (s.phase !== 'playing') return;
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'SELECT') return;
      const k = e.key.toLowerCase();
      if (k === ' ') { e.preventDefault(); void gameAct({ type: active?.runningSince ? 'pause' : 'start' }); }
      else if (k === 'a' || k === 'enter') void gameAct({ type: 'correct' });
      else if (k === 'f') void gameAct({ type: 'wrong' });
      else if (k === 'p') void gameAct({ type: 'pass' });
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [s.phase, active?.runningSince, gameAct]);

  if (s.phase === 'setup') {
    const roscos = ev.content.roscos;
    return (
      <Section title="Configurar el rosco">
        {roscos.length === 0 && <p className="text-amber-300 mb-2">No hay roscos. Créalos en Contenido → Roscos.</p>}
        <div className="grid gap-2">
          {live.teams.map((t) => (
            <label key={t.id} className="flex items-center gap-2">
              <TeamAvatar team={t} size={28} />
              <span className="w-32 truncate font-semibold">{t.name}</span>
              <select className="input" value={s.assign[t.id] ?? ''} onChange={(e) => gameAct({ type: 'configure', assign: { [t.id]: e.target.value } })}>
                <option value="">— Rosco —</option>
                {roscos.map((r) => <option key={r.id} value={r.id}>{r.sealed ? '🔒 ' : ''}{r.name} ({r.questions.length} letras)</option>)}
              </select>
            </label>
          ))}
        </div>
        {new Set(Object.values(s.assign)).size < live.teams.length && roscos.length > 1 && (
          <p className="text-xs text-amber-300 mt-2">⚠️ Varios equipos comparten rosco: los demás oirán las respuestas.</p>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
          <label><span className="label">Segundos/equipo</span><input className="input" type="number" defaultValue={s.seconds} onBlur={(e) => gameAct({ type: 'configure', seconds: Number(e.target.value) })} /></label>
          <label><span className="label">Pts acierto</span><input className="input" type="number" defaultValue={s.pointsCorrect} onBlur={(e) => gameAct({ type: 'configure', pointsCorrect: Number(e.target.value) })} /></label>
          <label><span className="label">Pts fallo (resta)</span><input className="input" type="number" defaultValue={s.pointsWrong} onBlur={(e) => gameAct({ type: 'configure', pointsWrong: Number(e.target.value) })} /></label>
          <label><span className="label">Pts rebote</span><input className="input" type="number" defaultValue={s.pointsRebote} onBlur={(e) => gameAct({ type: 'configure', pointsRebote: Number(e.target.value) })} /></label>
        </div>
        <button className="btn btn-primary btn-lg w-full mt-4" onClick={() => gameAct({ type: 'begin' })}>🔤 Empezar el rosco</button>
      </Section>
    );
  }

  if (s.phase === 'finished' || !active) {
    return (
      <Section title="Rosco terminado">
        <div className="grid sm:grid-cols-3 gap-3">
          {s.order.map((id) => {
            const t = s.teams[id];
            const team = live.teams.find((x) => x.id === id);
            return (
              <div key={id} className="rounded-xl bg-white/5 p-3 text-center">
                <div className="font-semibold">{team?.avatar} {team?.name}</div>
                <div className="font-display text-4xl text-emerald-400">{t.questions.filter((q) => q.status === 'correct').length}</div>
                <div className="text-sm text-white/60">aciertos · {t.rebotesWon} rebotes</div>
              </div>
            );
          })}
        </div>
        <p className="text-sm text-white/60 mt-3">Los puntos ya se han sumado al marcador. Pulsa «Terminar prueba» arriba para ir a la clasificación.</p>
      </Section>
    );
  }

  const q = active.questions[active.idx];
  const team = live.teams.find((t) => t.id === s.active)!;
  const reb = s.rebote;
  const rebQ = reb ? s.teams[reb.teamId].questions[reb.idx] : null;
  const viewTeam = {
    ...active,
    correct: 0, wrong: 0, endsAt: null, running: false,
    questions: active.questions.map((x) => ({ letter: x.letter, mode: x.mode, status: x.status, answer: null })),
  };
  return (
    <div className="grid gap-3">
      <Section
        title="Turno"
        right={live.teams.filter((t) => s.teams[t.id]).map((t) => (
          <button key={t.id} disabled={s.teams[t.id].done} className={`btn btn-sm ${s.active === t.id ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'select-team', teamId: t.id })}>
            {t.avatar} {t.name} · {formatClock(teamRemaining(s.teams[t.id], now()))}
          </button>
        ))}
      >
        <div className="grid md:grid-cols-[200px_1fr] gap-4 items-center">
          <div className="relative aspect-square">
            <RoscoWheel team={viewTeam} size={300} activeIdx={active.idx} showCurrent />
            <div className="absolute inset-0 grid place-items-center text-center pointer-events-none">
              <div>
                <TeamAvatar team={team} size={34} className="mx-auto" />
                <div className={`font-display text-3xl ${rem < 15000 ? 'text-rose-400' : 'text-amber-300'}`}>{formatClock(rem)}</div>
              </div>
            </div>
          </div>
          <div className="grid gap-2">
            <div className="text-sm text-white/60">{q.mode === 'empieza' ? 'Empieza por' : 'Contiene la'} <b className="text-white text-2xl font-display">{q.letter}</b> {q.fromContribution && <span className="chip bg-fuchsia-500/40">🤫 secreta</span>}</div>
            <p className="text-xl font-semibold">{q.definition}</p>
            <Answer>{q.answer}</Answer>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void gameAct({ type: 'check', given }); }}>
              <input className="input" placeholder="Comprobar respuesta dicha (opcional)" value={given} onChange={(e) => setGiven(e.target.value)} />
              <button className="btn btn-sm">Comprobar</button>
            </form>
            {s.lastCheck && <div className={`text-sm font-bold ${s.lastCheck.ok ? 'text-emerald-400' : 'text-rose-400'}`}>«{s.lastCheck.given}» {s.lastCheck.ok ? '✓ coincide' : '✗ no coincide'}</div>}
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3">
          {active.runningSince ? (
            <button className="btn btn-warn btn-lg" onClick={() => gameAct({ type: 'pause' })}>⏸ Pausa <kbd className="text-xs opacity-60">espacio</kbd></button>
          ) : (
            <button className="btn btn-lg bg-sky-500! text-black!" disabled={active.done} onClick={() => gameAct({ type: 'start' })}>▶ Reloj <kbd className="text-xs opacity-60">espacio</kbd></button>
          )}
          <button className="btn btn-ok btn-lg" onClick={() => gameAct({ type: 'correct' })}>✅ Acierto <kbd className="text-xs opacity-60">A</kbd></button>
          <button className="btn btn-bad btn-lg" onClick={() => gameAct({ type: 'wrong' })}>❌ Fallo <kbd className="text-xs opacity-60">F</kbd></button>
          <button className="btn btn-lg bg-blue-600! text-white!" onClick={() => gameAct({ type: 'pass' })}>🔁 Pasapalabra <kbd className="text-xs opacity-60">P</kbd></button>
        </div>
        <div className="flex gap-2 mt-2 flex-wrap">
          <button className="btn btn-sm" onClick={() => gameAct({ type: 'add-time', seconds: 10 })}>+10 s al equipo</button>
          <button className="btn btn-sm" onClick={() => gameAct({ type: 'reveal', teamId: s.active, idx: active.idx })}>👁 Revelar esta respuesta en la TV</button>
          <button className="btn btn-sm ml-auto" onClick={() => confirm('¿Terminar el rosco para todos los equipos?') && gameAct({ type: 'finish' })}>🏁 Terminar rosco</button>
        </div>
      </Section>
      {reb && rebQ && (
        <Section title={`Rebote · letra ${rebQ.letter} de ${live.teams.find((t) => t.id === reb.teamId)?.name}`}>
          <p className="mb-2">{rebQ.definition}</p>
          <Answer>{rebQ.answer}</Answer>
          <div className="flex gap-2 flex-wrap mt-2">
            {!reb.open ? (
              <>
                <button className="btn btn-warn" onClick={() => gameAct({ type: 'rebote-open' })}>🔁 Abrir rebote</button>
                <button className="btn" onClick={() => gameAct({ type: 'reveal' })}>👁 Revelar sin rebote</button>
              </>
            ) : (
              <>
                {live.teams.filter((t) => t.id !== reb.teamId).map((t) => (
                  <button key={t.id} className="btn btn-ok" onClick={() => gameAct({ type: 'rebote-result', teamId: t.id })}>✅ Acierta {t.name}</button>
                ))}
                <button className="btn btn-bad" onClick={() => gameAct({ type: 'rebote-result', teamId: null })}>❌ Nadie</button>
              </>
            )}
          </div>
        </Section>
      )}
    </div>
  );
}
