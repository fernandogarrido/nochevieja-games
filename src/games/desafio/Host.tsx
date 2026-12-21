'use client';
import { useHost, type GameHostProps } from '@/host/context';
import { QUIZ_CATEGORIES } from '@/lib/seeds';
import { TeamAvatar } from '@/components/ui';
import { Answer, PoolButton, Section, TeamPickers } from '../host-common';
import type { DesafioState } from './logic';

const L = ['A', 'B', 'C', 'D', 'E', 'F'];

export default function DesafioHost({ state: s, live }: GameHostProps<DesafioState>) {
  const { gameAct } = useHost();
  const q = s.question;
  const asking = s.phase === 'asking';
  return (
    <div className="grid gap-3">
      <Section
        title="Preguntas"
        right={<label className="flex items-center gap-1 text-sm font-semibold"><input type="checkbox" checked={s.tiebreak} onChange={(e) => gameAct({ type: 'config', tiebreak: e.target.checked })} /> ⚔️ Modo desempate</label>}
      >
        <div className="flex gap-1 flex-wrap mb-2">
          {QUIZ_CATEGORIES.map((c) => (
            <button key={c} className={`chip py-1! ${s.categories.includes(c) ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'config', categories: s.categories.includes(c) ? s.categories.filter((x) => x !== c) : [...s.categories, c] })}>{c}</button>
          ))}
        </div>
        <div className="flex gap-2 flex-wrap">
          <button className="btn btn-primary" onClick={() => gameAct({ type: 'next' })}>🎲 Pregunta al azar</button>
          <button className="btn btn-sm" onClick={() => gameAct({ type: 'next', qtype: 'opciones' })}>🔠 4 opciones</button>
          <button className="btn btn-sm" onClick={() => gameAct({ type: 'next', qtype: 'estimacion' })}>📏 Estimación</button>
          <button className="btn btn-sm" onClick={() => gameAct({ type: 'next', qtype: 'rapida' })}>⚡ Rápida</button>
          <PoolButton count={live.contributionPools.desafio} label="Pregunta sobre el grupo" onClick={() => gameAct({ type: 'draw' })} />
        </div>
        {s.tiebreak && <p className="text-xs text-amber-300 mt-2">En desempate sale una pregunta de estimación: gana el equipo más cercano (1 punto de desempate).</p>}
      </Section>
      {q && (
        <Section title={`${q.category} · ${q.type}`}>
          <p className="text-2xl font-bold mb-2">{q.question}</p>
          <Answer>{q.type === 'opciones' ? `${L[q.correct]}) ${q.options[q.correct]}` : `${q.answer} ${q.unit}`}</Answer>
          <div className="mt-3">
            {q.type === 'opciones' ? (
              <div className="grid gap-2">
                {live.teams.map((t) => (
                  <div key={t.id} className="flex items-center gap-2 flex-wrap">
                    <TeamAvatar team={t} size={24} /><span className="w-28 truncate text-sm font-semibold">{t.name}</span>
                    {q.options.map((o, i) => (
                      <button key={i} disabled={!asking} className={`btn btn-sm ${s.answers[t.id] === String(i) ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'answer', teamId: t.id, value: s.answers[t.id] === String(i) ? '' : String(i) })} title={o}>
                        {L[i]}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <TeamPickers live={live} picks={s.answers} numeric={q.type === 'estimacion'} placeholder={q.type === 'estimacion' ? `Número ${q.unit}` : 'Lo que han dicho'} disabled={!asking} onPick={(teamId, value) => gameAct({ type: 'answer', teamId, value })} />
                {q.type === 'rapida' && asking && (
                  <div className="flex gap-2 flex-wrap mt-2">
                    {live.teams.map((t) => (
                      <span key={t.id} className="flex gap-1 items-center text-sm">
                        {t.name}:
                        <button className={`btn btn-sm ${s.marks[t.id] === true ? 'btn-ok' : ''}`} onClick={() => gameAct({ type: 'mark', teamId: t.id, ok: true })}>✓</button>
                        <button className={`btn btn-sm ${s.marks[t.id] === false ? 'btn-bad' : ''}`} onClick={() => gameAct({ type: 'mark', teamId: t.id, ok: false })}>✗</button>
                      </span>
                    ))}
                    <span className="text-xs text-white/50 self-center">(si no marcas, se compara automáticamente)</span>
                  </div>
                )}
              </>
            )}
          </div>
          <button className="btn btn-primary btn-lg w-full mt-3" disabled={!asking} onClick={() => gameAct({ type: 'reveal' })}>⚡ Revelar respuesta</button>
        </Section>
      )}
    </div>
  );
}
