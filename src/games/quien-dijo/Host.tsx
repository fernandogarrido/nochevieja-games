'use client';
import { useHost, type GameHostProps } from '@/host/context';
import { Answer, PoolButton, Section, TeamPickers } from '../host-common';
import type { QDState } from './logic';

export default function QuienDijoHost({ state: s, live }: GameHostProps<QDState>) {
  const { gameAct } = useHost();
  return (
    <div className="grid gap-3">
      <Section
        title={`Frase #${s.round}`}
        right={
          <>
            <button className="btn btn-sm" disabled={!s.remainingManual} onClick={() => gameAct({ type: 'draw', source: 'manual' })}>📜 Del banco ({s.remainingManual})</button>
            <PoolButton count={live.contributionPools['quien-dijo']} label="Frase secreta" onClick={() => gameAct({ type: 'draw', source: 'secreta' })} />
          </>
        }
      >
        {s.phrase ? (
          <div className="grid gap-2">
            <p className="text-2xl font-bold">“{s.phrase.text}”</p>
            <Answer>{s.phrase.author}{s.phrase.context ? ` — ${s.phrase.context}` : ''}</Answer>
          </div>
        ) : (
          <p className="text-white/60">Saca una frase para empezar. Añade frases en Contenido → Frases o recógelas con las aportaciones anónimas.</p>
        )}
      </Section>
      {s.phrase && (
        <Section title="¿Quién dice cada equipo?">
          <TeamPickers live={live} picks={s.picks} options={s.options} disabled={s.revealed} onPick={(teamId, name) => gameAct({ type: 'pick', teamId, name })} />
          <button className="btn btn-primary btn-lg w-full mt-3" disabled={s.revealed} onClick={() => gameAct({ type: 'reveal' })}>🎤 Revelar autor</button>
        </Section>
      )}
    </div>
  );
}
