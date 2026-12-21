'use client';
import { useState } from 'react';
import { useHost, type GameHostProps } from '@/host/context';
import type { GymCategory } from '@/lib/types';
import { Answer, PoolButton, Section } from '../host-common';
import type { GymState } from './logic';

const CATS: [GymCategory, string][] = [['habilidad', '🎯 Habilidad'], ['velocidad', '⚡ Velocidad'], ['memoria', '🧠 Memoria'], ['interpretacion', '🎭 Interpretación'], ['ingenio', '💡 Ingenio'], ['absurdas', '🤪 Absurdas']];
const STATUS: Record<string, string> = { pending: '⏳', active: '▶️', passed: '✅', failed: '❌', skipped: '⏭' };

export default function GymkanaHost({ state: s, live }: GameHostProps<GymState>) {
  const { gameAct, act, ev } = useHost();
  const [mode, setMode] = useState<'retos' | 'personalizada'>(s.mode);
  const [cats, setCats] = useState<string[]>([]);
  const [count, setCount] = useState(6);
  const [rotation, setRotation] = useState('rotar');
  const [word, setWord] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [addId, setAddId] = useState('');
  const bank = ev.content.gymTests.filter((t) => t.enabled);
  const modeBank = bank.filter((t) => (mode === 'personalizada' ? t.category === 'personalizada' : t.category !== 'personalizada'));

  if (s.phase === 'setup') {
    return (
      <Section title="Montar el expediente">
        <div className="grid gap-3">
          <div className="flex gap-2">
            <button className={`btn ${mode === 'retos' ? 'bg-white! text-black!' : ''}`} onClick={() => { setMode('retos'); setPicked([]); }}>🏃 Gymkana de retos</button>
            <button className={`btn ${mode === 'personalizada' ? 'bg-white! text-black!' : ''}`} onClick={() => { setMode('personalizada'); setPicked([]); }}>🕵️ Personalizada</button>
          </div>
          {mode === 'retos' && (
            <div className="flex gap-1 flex-wrap">
              {CATS.map(([k, l]) => (
                <button key={k} className={`chip py-1! ${cats.includes(k) ? 'bg-white! text-black!' : ''}`} onClick={() => setCats(cats.includes(k) ? cats.filter((c) => c !== k) : [...cats, k])}>{l}</button>
              ))}
              <span className="text-xs text-white/50 self-center ml-1">(sin selección = todas)</span>
            </div>
          )}
          <div className="grid sm:grid-cols-3 gap-2">
            <label><span className="label">Nº de pruebas al azar</span><input className="input" type="number" min={1} max={40} value={count} onChange={(e) => setCount(Number(e.target.value))} /></label>
            <label><span className="label">Equipo de cada prueba</span>
              <select className="input" value={rotation} onChange={(e) => setRotation(e.target.value)}>
                <option value="rotar">Rotar entre equipos</option>
                <option value="todos">Todos compiten a la vez</option>
                {live.teams.map((t) => <option key={t.id} value={t.id}>Solo {t.name}</option>)}
              </select>
            </label>
            <label><span className="label">Palabra secreta (opcional)</span><input className="input uppercase" placeholder="CAMPANADAS" value={word} onChange={(e) => setWord(e.target.value)} /></label>
          </div>
          <details className="rounded-xl bg-white/5 p-2">
            <summary className="cursor-pointer font-semibold">O elige las pruebas a mano ({picked.length} elegidas)</summary>
            <div className="grid sm:grid-cols-2 gap-1 mt-2 max-h-72 overflow-auto">
              {modeBank.map((t) => (
                <label key={t.id} className="flex items-start gap-2 text-sm rounded-lg p-1 hover:bg-white/5">
                  <input type="checkbox" checked={picked.includes(t.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, t.id] : picked.filter((x) => x !== t.id))} />
                  <span><b>{t.name}</b> <span className="text-white/50">· {t.category} · {t.points} pts</span></span>
                </label>
              ))}
            </div>
          </details>
          <button className="btn btn-primary btn-lg" onClick={() => gameAct({ type: 'build', mode, categories: cats, count, rotation, secretWord: word, testIds: picked })}>🕵️ Abrir expediente</button>
          {mode === 'personalizada' && <p className="text-xs text-white/50">Después podrás añadir pruebas creadas a partir de las aportaciones secretas (ideas, retos y anécdotas).</p>}
        </div>
      </Section>
    );
  }

  const cur = s.chain[s.idx];
  return (
    <div className="grid gap-3">
      {cur && (
        <Section title={`Prueba ${s.idx + 1} de ${s.chain.length}`} right={<span className="chip">{cur.points} pts · {cur.seconds}s</span>}>
          <h3 className="font-display text-2xl uppercase">{cur.name}</h3>
          <p className="my-2">{cur.instructions}</p>
          {cur.materials && <p className="text-sm text-white/60">🧰 {cur.materials}</p>}
          {cur.solution && <div className="mt-2"><Answer label="Solución">{cur.solution}</Answer></div>}
          <div className="flex gap-2 flex-wrap mt-3">
            <button className="btn btn-sm bg-sky-500! text-black!" onClick={() => act({ type: 'timer', op: 'start' })}>⏱ Iniciar tiempo</button>
            <button className="btn btn-sm" onClick={() => act({ type: 'timer', op: 'pause' })}>⏸</button>
            {cur.solution && <button className="btn btn-sm" onClick={() => gameAct({ type: 'solution' })}>{s.showSolution ? '🙈 Ocultar solución' : '👁 Mostrar solución en TV'}</button>}
          </div>
          {cur.status === 'active' ? (
            <div className="grid gap-2 mt-3">
              <div className="flex gap-2 flex-wrap">
                {cur.teamId === 'todos' ? (
                  live.teams.map((t) => <button key={t.id} className="btn btn-ok" onClick={() => gameAct({ type: 'approve', teamId: t.id })}>✅ Gana {t.name}</button>)
                ) : (
                  <button className="btn btn-ok btn-lg" onClick={() => gameAct({ type: 'approve' })}>✅ Aprobar ({live.teams.find((t) => t.id === cur.teamId)?.name})</button>
                )}
                <button className="btn btn-bad btn-lg" onClick={() => gameAct({ type: 'reject' })}>❌ Rechazar</button>
                <button className="btn" onClick={() => gameAct({ type: 'skip' })}>⏭ Saltar</button>
              </div>
            </div>
          ) : (
            <button className="btn btn-primary btn-lg w-full mt-3" onClick={() => gameAct({ type: 'next' })}>➡️ Siguiente prueba</button>
          )}
        </Section>
      )}
      {s.secretWord && (
        <Section title={`Palabra secreta: ${s.secretWord}`}>
          <div className="flex gap-2 flex-wrap">
            <button className="btn btn-sm" onClick={() => gameAct({ type: 'reveal-letter' })}>Revelar letra ({s.revealed})</button>
            {!s.wordSolvedBy && live.teams.map((t) => (
              <span key={t.id} className="flex gap-1">
                <button className="btn btn-sm btn-ok" onClick={() => gameAct({ type: 'guess-word', teamId: t.id, correct: true })}>🔐 {t.name} acierta</button>
                <button className="btn btn-sm btn-bad" onClick={() => gameAct({ type: 'guess-word', teamId: t.id, correct: false })}>✗</button>
              </span>
            ))}
          </div>
        </Section>
      )}
      <Section
        title="Cadena de pruebas"
        right={
          <>
            <PoolButton count={live.contributionPools.gymkana} label="Añadir prueba secreta" onClick={() => gameAct({ type: 'add-secret' })} />
            <button className="btn btn-sm" onClick={() => confirm('¿Montar un expediente nuevo?') && gameAct({ type: 'reset' })}>↺ Nuevo</button>
          </>
        }
      >
        <div className="grid gap-1">
          {s.chain.map((c, i) => (
            <div key={c.key} className={`flex items-center gap-2 rounded-lg px-2 py-1 ${i === s.idx ? 'bg-amber-400/15' : 'bg-white/5'}`}>
              <span>{STATUS[c.status]}</span>
              <span className="flex-1 truncate text-sm"><b>{i + 1}.</b> {c.name} {c.source === 'secreta' && '🤫'}</span>
              <select className="input py-0.5! w-36 text-xs" value={c.teamId} onChange={(e) => gameAct({ type: 'set-team', key: c.key, teamId: e.target.value })}>
                <option value="todos">Todos</option>
                {live.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              {c.status === 'pending' && <button className="btn btn-sm" onClick={() => gameAct({ type: 'activate', idx: i })}>▶</button>}
              {c.status !== 'active' && <button className="btn btn-sm" onClick={() => gameAct({ type: 'remove', key: c.key })}>✕</button>}
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-2">
          <select className="input" value={addId} onChange={(e) => setAddId(e.target.value)}>
            <option value="">— Añadir prueba del banco —</option>
            {bank.map((t) => <option key={t.id} value={t.id}>{t.category} · {t.name}</option>)}
          </select>
          <button className="btn" disabled={!addId} onClick={() => gameAct({ type: 'add-test', testId: addId }).then(() => setAddId(''))}>Añadir</button>
        </div>
      </Section>
    </div>
  );
}
