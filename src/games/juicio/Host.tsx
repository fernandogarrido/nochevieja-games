'use client';
import { useState } from 'react';
import { useHost, type GameHostProps } from '@/host/context';
import { Section, TeamPickers } from '../host-common';
import type { JuicioState } from './logic';

export default function JuicioHost({ state: s, live }: GameHostProps<JuicioState>) {
  const { gameAct } = useHost();
  const [free, setFree] = useState('');
  const votes = Object.values(s.voting.hands ?? {}).reduce((a, b) => a + b, 0);
  return (
    <div className="grid gap-3">
      <Section
        title={`Caso #${s.round}`}
        right={
          <>
            <button className="btn btn-sm" onClick={() => gameAct({ type: 'draw', source: 'banco' })}>⚖️ Del banco</button>
          </>
        }
      >
        {s.accusation ? <p className="text-2xl font-bold">{s.accusation.text}</p> : <p className="text-white/60">Saca una acusación o escribe una al momento.</p>}
        <form className="flex gap-2 mt-2" onSubmit={(e) => { e.preventDefault(); if (free) void gameAct({ type: 'draw', source: 'libre', text: free }).then(() => setFree('')); }}>
          <input className="input" placeholder="Acusación improvisada: ¿Quién…?" value={free} onChange={(e) => setFree(e.target.value)} />
          <button className="btn btn-sm">Lanzar</button>
        </form>
      </Section>
      {s.accusation && (
        <>
          <Section title="Señalamientos de los equipos">
            <TeamPickers live={live} picks={s.picks} options={s.options} disabled={s.revealed} onPick={(teamId, name) => gameAct({ type: 'pick', teamId, name })} />
          </Section>
          <Section title="Veredicto">
            <div className="grid gap-2">
              <div className="flex gap-2 flex-wrap items-center">
                <span className="text-sm font-semibold">✋ Votación a mano alzada ({votes} votos)</span>
                {s.voting.open ? (
                  <button className="btn btn-sm btn-warn" onClick={() => gameAct({ type: 'vote-close' })}>Ocultar en pantalla</button>
                ) : (
                  <button className="btn btn-sm" disabled={s.revealed} onClick={() => gameAct({ type: 'vote-open' })}>Anunciar votación</button>
                )}
              </div>
              <p className="text-xs text-white/50">Di un nombre en voz alta, cuenta las manos y súmalas aquí.</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
                {s.options.map((o) => (
                  <div key={o} className="flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1">
                    <span className="flex-1 truncate text-sm">{o}</span>
                    <button className="btn btn-sm px-2!" disabled={s.revealed || !s.voting.hands[o]} onClick={() => gameAct({ type: 'hand', name: o, delta: -1 })} aria-label={`Quitar voto a ${o}`}>−</button>
                    <span className="w-6 text-center font-display">{s.voting.hands[o] ?? 0}</span>
                    <button className="btn btn-sm px-2!" disabled={s.revealed} onClick={() => gameAct({ type: 'hand', name: o, delta: 1 })} aria-label={`Sumar voto a ${o}`}>+</button>
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2">
                <span className="text-sm whitespace-nowrap">Veredicto del presentador:</span>
                <select className="input" value={s.answer} onChange={(e) => gameAct({ type: 'set-answer', name: e.target.value })} disabled={s.revealed}>
                  <option value="">— Usar votación popular —</option>
                  {s.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
              <p className="text-xs text-white/50">Si eliges un veredicto, manda sobre la votación.</p>
              <button className="btn btn-primary btn-lg" disabled={s.revealed} onClick={() => gameAct({ type: 'reveal' })}>🔨 Dictar sentencia</button>
              {s.revealed && <div className="text-lg">Culpable: <b>{s.verdict.join(', ') || 'nadie'}</b></div>}
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
