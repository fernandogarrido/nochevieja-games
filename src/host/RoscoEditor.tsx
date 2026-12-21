'use client';
import { useMemo, useRef, useState } from 'react';
import type { HostEventView, Rosco, RoscoQuestion, SealedQuestionView } from '@/lib/types';
import { ALPHABET, uid, validateQuestion, validateRosco } from '@/lib/text';
import { DEMO_ROSCO, ROSCO_CATEGORIES } from '@/lib/seeds';
import { api, download } from '@/lib/api';
import { toast } from '@/components/Toaster';
import { Empty, Modal } from '@/components/ui';
import { useHost } from './context';
import { useSaveContent } from './useSaveContent';

type HostRosco = HostEventView['content']['roscos'][number];
const isSealedQ = (q: RoscoQuestion | SealedQuestionView): q is SealedQuestionView => 'sealed' in q;

function blankRosco(): Rosco {
  return {
    id: uid(), name: 'Nuevo rosco', theme: 'Anécdotas del grupo', difficulty: 2, sealed: false, createdAt: Date.now(),
    questions: ALPHABET.map((letter) => ({ letter, mode: ['Ñ', 'W', 'X', 'Y'].includes(letter) ? 'contiene' : 'empieza', definition: '', answer: '', category: 'Anécdotas del grupo' })),
  };
}

export function RoscoEditor() {
  const { ev, eventId, reload } = useHost();
  const save = useSaveContent();
  const roscos = ev.content.roscos;
  const [edit, setEdit] = useState<Rosco | null>(null);
  const [gen, setGen] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const commit = (list: HostRosco[]) => save('roscos', list);

  const onImport = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const list: Rosco[] = (Array.isArray(data) ? data : [data]).filter((r) => r && Array.isArray(r.questions));
      if (!list.length) throw new Error('No se encontró ningún rosco');
      await commit([...roscos, ...list.map((r) => ({ ...r, id: uid(), sealed: false, createdAt: Date.now() }))]);
    } catch (e) {
      toast(`No se pudo importar: ${(e as Error).message}`, 'error');
    }
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <h2 className="h-section">Roscos <span className="text-white/40 text-lg">({roscos.length})</span></h2>
        <div className="ml-auto flex gap-2 flex-wrap">
          <button className="btn btn-sm btn-primary" onClick={() => setEdit(blankRosco())}>＋ Nuevo rosco</button>
          <button className="btn btn-sm bg-fuchsia-600/60!" onClick={() => setGen(true)}>🤫 Generar con aportaciones</button>
          <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>⬆ Importar</button>
          <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
        </div>
      </div>
      <p className="text-sm text-white/60">
        Crea un rosco por equipo para que nadie oiga las respuestas de otro. Los roscos 🔒 generados con aportaciones anónimas están sellados: ni tú puedes ver sus preguntas hasta que se jueguen.
      </p>
      {roscos.length === 0 ? <Empty>No hay roscos.</Empty> : (
        <div className="grid gap-2">
          {roscos.map((r) => {
            const open = r.questions.filter((q) => !isSealedQ(q)) as RoscoQuestion[];
            const errors = validateRosco(open).filter((i) => i.level === 'error').length;
            const secret = r.questions.filter((q) => isSealedQ(q)).length;
            return (
              <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                <div className="flex-1 min-w-48">
                  <div className="font-semibold">{r.sealed && '🔒 '}{r.name}</div>
                  <div className="text-xs text-white/50">
                    {r.theme} · {'★'.repeat(r.difficulty)} · {r.questions.length}/27 letras
                    {secret > 0 && ` · ${secret} secretas`}
                    {errors > 0 && <span className="text-rose-400"> · {errors} errores</span>}
                  </div>
                </div>
                <button className="btn btn-sm" onClick={() => setEdit(structuredClone(r) as Rosco)}>✏️ {r.sealed ? 'Renombrar' : 'Editar'}</button>
                {!r.sealed && <button className="btn btn-sm" onClick={() => commit([...roscos, { ...structuredClone(r), id: uid(), name: `${r.name} (copia)` }])}>⧉ Duplicar</button>}
                {!r.sealed && <button className="btn btn-sm" onClick={() => download(`rosco-${r.name}.json`, r)}>⬇ Exportar</button>}
                <button className="btn btn-sm" onClick={() => confirm(`¿Eliminar «${r.name}»?`) && commit(roscos.filter((x) => x.id !== r.id))}>🗑</button>
              </div>
            );
          })}
        </div>
      )}
      {edit && <RoscoModal rosco={edit} onClose={() => setEdit(null)} onSave={async (r) => {
        const exists = roscos.some((x) => x.id === r.id);
        if (await commit(exists ? roscos.map((x) => (x.id === r.id ? r : x)) : [...roscos, r])) setEdit(null);
      }} />}
      <Modal open={gen} onClose={() => setGen(false)} title="Generar roscos secretos">
        <GenerateForm onDone={async () => { setGen(false); await reload(); }} eventId={eventId} teams={ev.teams.length} />
      </Modal>
    </div>
  );
}

function GenerateForm({ eventId, teams, onDone }: { eventId: string; teams: number; onDone: () => void }) {
  const [count, setCount] = useState(teams);
  const [fill, setFill] = useState(true);
  const [name, setName] = useState('Rosco secreto');
  const [busy, setBusy] = useState(false);
  return (
    <form className="grid gap-3" onSubmit={async (e) => {
      e.preventDefault();
      setBusy(true);
      try {
        const r = await api<{ created: number; fromContrib: number; missing: number }>(`/api/events/${eventId}/roscos/generate`, { body: { count, fill, name } });
        toast(`${r.created} roscos creados con ${r.fromContrib} preguntas secretas`, 'ok');
        onDone();
      } catch (e) {
        toast((e as Error).message, 'error');
      } finally {
        setBusy(false);
      }
    }}>
      <p className="text-sm text-white/70">Se reparten al azar las preguntas de rosco aportadas por los amigos. Las letras sin aportación se rellenan con cultura general (opcional). El contenido queda sellado.</p>
      <label><span className="label">Nombre</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <label><span className="label">Cuántos roscos (uno por equipo)</span><input className="input" type="number" min={1} max={8} value={count} onChange={(e) => setCount(Number(e.target.value))} /></label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={fill} onChange={(e) => setFill(e.target.checked)} /> Rellenar letras vacías con cultura general</label>
      <button className="btn btn-primary" disabled={busy}>Generar</button>
    </form>
  );
}

function RoscoModal({ rosco, onClose, onSave }: { rosco: Rosco; onClose: () => void; onSave: (r: Rosco) => void }) {
  const [r, setR] = useState<Rosco>(() => {
    if (rosco.sealed) return rosco;
    // asegurar las 27 letras en el editor
    const qs = ALPHABET.map((letter) => rosco.questions.find((q) => q.letter === letter) ?? { letter, mode: 'empieza' as const, definition: '', answer: '', category: '' });
    return { ...rosco, questions: qs };
  });
  const setQ = (i: number, patch: Partial<RoscoQuestion>) => setR({ ...r, questions: r.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)) });
  const filled = useMemo(() => r.questions.filter((q) => !isSealedQ(q) && (q.definition.trim() || q.answer.trim())), [r]);
  const errors = useMemo(() => validateRosco(filled).filter((i) => i.level === 'error'), [filled]);

  return (
    <Modal open onClose={onClose} title={rosco.sealed ? '🔒 Rosco sellado' : 'Editor de rosco'} wide>
      <div className="grid gap-3">
        <div className="grid sm:grid-cols-3 gap-2">
          <label><span className="label">Nombre</span><input className="input" value={r.name} onChange={(e) => setR({ ...r, name: e.target.value })} /></label>
          <label><span className="label">Temática</span><input className="input" list="rosco-themes" value={r.theme} onChange={(e) => setR({ ...r, theme: e.target.value })} /></label>
          <datalist id="rosco-themes">{ROSCO_CATEGORIES.map((c) => <option key={c} value={c} />)}</datalist>
          <label><span className="label">Dificultad</span>
            <select className="input" value={r.difficulty} onChange={(e) => setR({ ...r, difficulty: Number(e.target.value) as 1 | 2 | 3 })}>
              <option value={1}>★ Fácil</option><option value={2}>★★ Media</option><option value={3}>★★★ Difícil</option>
            </select>
          </label>
        </div>
        {rosco.sealed ? (
          <p className="text-white/70">Este rosco contiene preguntas secretas aportadas por el grupo. Solo puedes cambiar el nombre, la temática y la dificultad. Las preguntas aparecerán al jugarlo.</p>
        ) : (
          <>
            <div className="flex gap-2 flex-wrap">
              <button type="button" className="btn btn-sm" onClick={() => setR({ ...r, questions: r.questions.map((q) => ((q as RoscoQuestion).definition ? q : { ...(DEMO_ROSCO.find((d) => d.letter === q.letter) ?? q) })) })}>
                Rellenar vacías con cultura general
              </button>
              <span className={`chip py-1! ${errors.length ? 'bg-rose-600' : 'bg-emerald-600'}`}>{errors.length ? `${errors.length} errores` : `✓ ${filled.length} letras válidas`}</span>
            </div>
            <div className="grid gap-1">
              {(r.questions as RoscoQuestion[]).map((q, i) => {
                const issues = q.definition || q.answer ? validateQuestion(q) : [];
                const err = issues.find((x) => x.level === 'error');
                const warn = issues.find((x) => x.level === 'warning');
                return (
                  <div key={q.letter} className={`grid grid-cols-[2.2rem_6.5rem_1fr_9rem] md:grid-cols-[2.2rem_7rem_1fr_10rem_9rem] gap-1 items-start rounded-lg p-1 ${err ? 'bg-rose-900/30' : ''}`}>
                    <span className="font-display text-2xl text-center">{q.letter}</span>
                    <select className="input py-1! text-sm" value={q.mode} onChange={(e) => setQ(i, { mode: e.target.value as RoscoQuestion['mode'] })} aria-label={`Tipo ${q.letter}`}>
                      <option value="empieza">Empieza</option><option value="contiene">Contiene</option>
                    </select>
                    <div>
                      <input className="input py-1! text-sm" placeholder="Definición" value={q.definition} onChange={(e) => setQ(i, { definition: e.target.value })} aria-label={`Definición ${q.letter}`} />
                      {(err || warn) && <div className={`text-xs ${err ? 'text-rose-300' : 'text-amber-300'}`}>{(err ?? warn)!.message}</div>}
                    </div>
                    <input className="input py-1! text-sm" placeholder="Respuesta" value={q.answer} onChange={(e) => setQ(i, { answer: e.target.value })} aria-label={`Respuesta ${q.letter}`} />
                    <select className="input py-1! text-sm hidden md:block" value={q.category ?? ''} onChange={(e) => setQ(i, { category: e.target.value })} aria-label={`Categoría ${q.letter}`}>
                      <option value="">Categoría</option>
                      {ROSCO_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                );
              })}
            </div>
          </>
        )}
        <div className="flex justify-end gap-2 sticky bottom-0 bg-[#140f2e] py-2">
          <button className="btn" onClick={onClose}>Cancelar</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!rosco.sealed && errors.length) return toast('Corrige los errores marcados (o vacía esas letras)', 'error');
              onSave(rosco.sealed ? r : { ...r, questions: filled as RoscoQuestion[] });
            }}
          >
            Guardar rosco
          </button>
        </div>
      </div>
    </Modal>
  );
}
