'use client';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { ContentKind } from '@/lib/types';
import { uid } from '@/lib/text';
import { saveJson } from '@/lib/files';
import { Empty, Modal } from '@/components/ui';
import { toast } from '@/components/Toaster';
import { useSaveContent } from './useSaveContent';

export type FieldSpec<T> =
  | { key: keyof T & string; label: string; type: 'text' | 'textarea' | 'number' | 'checkbox' | 'tags'; placeholder?: string; full?: boolean }
  | { key: keyof T & string; label: string; type: 'select'; options: { value: string | number; label: string }[]; full?: boolean }
  | { key: string; label: string; type: 'custom'; render: (draft: T, set: (patch: Partial<T>) => void) => ReactNode; full?: boolean };

export function ListEditor<T extends { id: string }>({
  kind, items, fields, blank, title, summary, hint, toolbar, validate,
}: {
  kind: ContentKind;
  items: T[];
  fields: FieldSpec<T>[];
  blank: () => Omit<T, 'id'>;
  title: string;
  summary: (item: T) => ReactNode;
  hint?: ReactNode;
  toolbar?: ReactNode;
  validate?: (item: T) => string | null;
}) {
  const save = useSaveContent();
  const [q, setQ] = useState('');
  const [draft, setDraft] = useState<T | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return n ? items.filter((i) => JSON.stringify(i).toLowerCase().includes(n)) : items;
  }, [items, q]);

  const commit = async (next: T[]) => save(kind, next);

  const onSaveDraft = async () => {
    if (!draft) return;
    const err = validate?.(draft);
    if (err) return toast(err, 'error');
    const exists = items.some((i) => i.id === draft.id);
    const ok = await commit(exists ? items.map((i) => (i.id === draft.id ? draft : i)) : [...items, draft]);
    if (ok) setDraft(null);
  };

  const onImport = async (file: File) => {
    try {
      const data = JSON.parse(await file.text());
      const arr = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : null;
      if (!arr) throw new Error('El archivo debe contener una lista');
      const merged = [...items, ...arr.map((x: T) => ({ ...x, id: uid() }))];
      if (await commit(merged)) toast(`${arr.length} elementos importados`, 'ok');
    } catch (e) {
      toast(`No se pudo importar: ${(e as Error).message}`, 'error');
    }
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <h2 className="h-section">{title} <span className="text-white/40 text-lg">({items.length})</span></h2>
        <div className="ml-auto flex gap-2 flex-wrap">
          {toolbar}
          <button className="btn btn-sm btn-primary" onClick={() => setDraft({ ...(blank() as T), id: uid() })}>＋ Añadir</button>
          <button className="btn btn-sm" onClick={() => saveJson(`${kind}.json`, items)}>⬇ Exportar</button>
          <button className="btn btn-sm" onClick={() => fileRef.current?.click()}>⬆ Importar</button>
          <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
        </div>
      </div>
      {hint && <p className="text-sm text-white/60">{hint}</p>}
      {items.length > 8 && <input className="input" placeholder="🔍 Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />}
      {filtered.length === 0 ? (
        <Empty>No hay elementos todavía.</Empty>
      ) : (
        <div className="grid gap-2">
          {filtered.map((item) => (
            <div key={item.id} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
              <div className="flex-1 min-w-0">{summary(item)}</div>
              <button className="btn btn-sm" onClick={() => setDraft(structuredClone(item))}>✏️</button>
              <button className="btn btn-sm" onClick={() => commit([...items, { ...structuredClone(item), id: uid() }])} title="Duplicar">⧉</button>
              <button className="btn btn-sm" onClick={() => confirm('¿Eliminar?') && commit(items.filter((i) => i.id !== item.id))}>🗑</button>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!draft} onClose={() => setDraft(null)} title={items.some((i) => i.id === draft?.id) ? 'Editar' : 'Añadir'} wide>
        {draft && (
          <form className="grid sm:grid-cols-2 gap-3" onSubmit={(e) => { e.preventDefault(); void onSaveDraft(); }}>
            {fields.map((f) => (
              <div key={f.key} className={f.full || f.type === 'textarea' || f.type === 'custom' ? 'sm:col-span-2' : ''}>
                {f.type !== 'checkbox' && <span className="label">{f.label}</span>}
                {renderField(f, draft, (patch) => setDraft({ ...draft, ...patch }))}
              </div>
            ))}
            <div className="sm:col-span-2 flex justify-end gap-2">
              <button type="button" className="btn" onClick={() => setDraft(null)}>Cancelar</button>
              <button className="btn btn-primary">Guardar</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

function renderField<T>(f: FieldSpec<T>, draft: T, set: (p: Partial<T>) => void) {
  const v = (draft as Record<string, unknown>)[f.key];
  switch (f.type) {
    case 'text':
      return <input className="input" value={String(v ?? '')} placeholder={f.placeholder} onChange={(e) => set({ [f.key]: e.target.value } as Partial<T>)} />;
    case 'textarea':
      return <textarea className="input min-h-24" value={String(v ?? '')} placeholder={f.placeholder} onChange={(e) => set({ [f.key]: e.target.value } as Partial<T>)} />;
    case 'number':
      return <input className="input" type="number" value={Number(v ?? 0)} onChange={(e) => set({ [f.key]: Number(e.target.value) } as Partial<T>)} />;
    case 'checkbox':
      return (
        <label className="flex items-center gap-2 font-semibold mt-5">
          <input type="checkbox" className="w-5 h-5" checked={v !== false} onChange={(e) => set({ [f.key]: e.target.checked } as Partial<T>)} /> {f.label}
        </label>
      );
    case 'tags':
      return (
        <input
          className="input"
          value={Array.isArray(v) ? (v as string[]).join(', ') : ''}
          placeholder={f.placeholder ?? 'separadas por comas'}
          onChange={(e) => set({ [f.key]: e.target.value.split(',').map((x) => x.trimStart()) } as Partial<T>)}
          onBlur={(e) => set({ [f.key]: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) } as Partial<T>)}
        />
      );
    case 'select':
      return (
        <select className="input" value={String(v ?? '')} onChange={(e) => set({ [f.key]: typeof f.options[0]?.value === 'number' ? Number(e.target.value) : e.target.value } as Partial<T>)}>
          {f.options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
        </select>
      );
    case 'custom':
      return f.render(draft, set);
  }
}
