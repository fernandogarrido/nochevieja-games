'use client';
import { useState } from 'react';
import { useHost, type GameHostProps } from '@/host/context';
import { Answer, PoolButton, Section, TeamPickers } from '../host-common';
import type { JuicioState } from './logic';

export default function JuicioHost({ state: s, live }: GameHostProps<JuicioState>) {
  const { gameAct } = useHost();
  const [free, setFree] = useState('');
  const votes = Object.keys(s.voting.votes).length;
  return (
    <div className="grid gap-3">
      <Section
        title={`Caso #${s.round}`}
        right={
          <>
            <button className="btn btn-sm" onClick={() => gameAct({ type: 'draw', source: 'banco' })}>⚖️ Del banco</button>
            <PoolButton count={live.contributionPools.juicio} label="Acusación secreta" onClick={() => gameAct({ type: 'draw', source: 'secreta' })} />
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
                {s.voting.open ? (
                  <button className="btn btn-warn" onClick={() => gameAct({ type: 'vote-close' })}>🔒 Cerrar votación ({votes})</button>
                ) : (
                  <button className="btn" disabled={s.revealed} onClick={() => gameAct({ type: 'vote-open' })}>📱 Abrir votación por móvil {votes ? `(${votes})` : ''}</button>
                )}
                <span className="text-xs text-white/50">Los móviles votan en /p/{live.code}</span>
              </div>
              <label className="flex items-center gap-2">
                <span className="text-sm whitespace-nowrap">Veredicto del presentador:</span>
                <select className="input" value={s.answer} onChange={(e) => gameAct({ type: 'set-answer', name: e.target.value })} disabled={s.revealed}>
                  <option value="">— Usar votación popular —</option>
                  {s.options.map((o) => <option key={o}>{o}</option>)}
                </select>
              </label>
              {s.accusation.suggested && <Answer label="Veredicto sugerido por quien lo envió">{s.accusation.suggested}</Answer>}
              <p className="text-xs text-white/50">Prioridad: veredicto del presentador → votación de los móviles → sugerencia anónima.</p>
              <button className="btn btn-primary btn-lg" disabled={s.revealed} onClick={() => gameAct({ type: 'reveal' })}>🔨 Dictar sentencia</button>
              {s.revealed && <div className="text-lg">Culpable: <b>{s.verdict.join(', ') || 'nadie'}</b></div>}
            </div>
          </Section>
        </>
      )}
    </div>
  );
}
