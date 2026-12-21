'use client';
import { useEffect, useState } from 'react';
import type { ContributionType } from '@/lib/types';
import { CONTRIB_KEYS, CONTRIB_TYPES, type FieldDef } from '@/lib/contrib-meta';
import { ALPHABET, validateQuestion } from '@/lib/text';
import { api, shrinkImage, uploadFile } from '@/lib/api';
import { toast } from '@/components/Toaster';
import { Logo } from '@/components/ui';

type Info = { name: string; open: boolean; teams: { name: string; color: string; avatar: string; players: string[] }[] };
type Sent = { id: string; token: string; type: ContributionType; label: string; at: number };

const STORE = (code: string) => `ng-sent-${code}`;

export default function ContributeApp({ code }: { code: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState('');
  const [type, setType] = useState<ContributionType | null>(null);
  const [sent, setSent] = useState<Sent[]>([]);

  useEffect(() => {
    api<Info>(`/api/c/${code}`).then(setInfo).catch((e) => setError(e.message));
    try { setSent(JSON.parse(localStorage.getItem(STORE(code)) || '[]')); } catch {}
  }, [code]);

  const remember = (s: Sent[]) => {
    setSent(s);
    localStorage.setItem(STORE(code), JSON.stringify(s));
  };

  if (error) return <Center><p className="text-xl">😕 {error}</p><a className="btn mt-4" href="/">Volver</a></Center>;
  if (!info) return <Center><p className="animate-pulse">Cargando…</p></Center>;
  if (!info.open) return <Center><div className="text-6xl">📪</div><p className="text-xl mt-2">El buzón de «{info.name}» está cerrado.</p></Center>;

  const players = info.teams.flatMap((t) => t.players).sort((a, b) => a.localeCompare(b, 'es'));

  return (
    <div className="min-h-dvh max-w-xl mx-auto px-4 py-6 pb-24">
      <header className="text-center mb-5">
        <Logo className="text-4xl" />
        <div className="font-display uppercase text-xl text-amber-300 mt-1">{info.name}</div>
        <p className="text-white/70 mt-2">Manda anécdotas, frases y fotos para el concurso. <b>Es anónimo</b>: ni el presentador puede verlas hasta que salen en la tele.</p>
      </header>
      {!type ? (
        <div className="grid grid-cols-2 gap-2">
          {CONTRIB_KEYS.map((k) => (
            <button key={k} className="card text-left hover:bg-white/10 active:scale-95 transition" onClick={() => setType(k)}>
              <div className="text-3xl">{CONTRIB_TYPES[k].icon}</div>
              <div className="font-bold leading-tight mt-1">{CONTRIB_TYPES[k].label}</div>
              <div className="text-xs text-white/50 mt-1">{CONTRIB_TYPES[k].description}</div>
            </button>
          ))}
        </div>
      ) : (
        <ContribForm
          code={code}
          type={type}
          players={players}
          onCancel={() => setType(null)}
          onSent={(s) => { remember([s, ...sent]); setType(null); window.scrollTo({ top: 0 }); }}
        />
      )}
      {sent.length > 0 && !type && (
        <section className="mt-6 card">
          <h2 className="label">Tus envíos desde este móvil ({sent.length})</h2>
          <p className="text-xs text-white/50 mb-2">Solo tú los ves aquí. Puedes retirarlos antes de que salgan en el concurso.</p>
          <div className="grid gap-1">
            {sent.map((s) => (
              <div key={s.id} className="flex items-center gap-2 text-sm rounded-lg bg-white/5 px-2 py-1">
                <span>{CONTRIB_TYPES[s.type].icon}</span>
                <span className="flex-1 truncate">{s.label}</span>
                <button className="btn btn-sm" onClick={async () => {
                  if (!confirm('¿Retirar esta aportación?')) return;
                  try {
                    await api(`/api/c/${code}/${s.id}`, { method: 'DELETE', headers: { 'x-delete-token': s.token } });
                    remember(sent.filter((x) => x.id !== s.id));
                    toast('Retirada', 'ok');
                  } catch (e) {
                    toast((e as Error).message, 'error');
                    if ((e as { status?: number }).status === 404) remember(sent.filter((x) => x.id !== s.id));
                  }
                }}>Retirar</button>
              </div>
            ))}
          </div>
        </section>
      )}
      <p className="text-center text-xs text-white/40 mt-8">Añade esta página a tu pantalla de inicio para volver rápido. <a className="underline" href={`/p/${code}`}>Ir al marcador en vivo →</a></p>
    </div>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh grid place-items-center text-center p-6"><div>{children}</div></div>;
}

function ContribForm({ code, type, players, onCancel, onSent }: { code: string; type: ContributionType; players: string[]; onCancel: () => void; onSent: (s: Sent) => void }) {
  const meta = CONTRIB_TYPES[type];
  const [data, setData] = useState<Record<string, string>>(() => Object.fromEntries(meta.fields.filter((f) => f.type === 'select' && f.options).map((f) => [f.key, f.options![0].value])));
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [anon, setAnon] = useState(true);
  const [author, setAuthor] = useState('');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const set = (k: string, v: string) => setData((d) => ({ ...d, [k]: v }));
  const roscoIssues = type === 'rosco' && data.letter && data.answer && data.definition
    ? validateQuestion({ letter: data.letter, mode: (data.mode as 'empieza' | 'contiene') ?? 'empieza', definition: data.definition, answer: data.answer })
    : [];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      let mediaId: string | undefined;
      if (type === 'foto') {
        if (!photo) throw new Error('Elige una foto');
        const blob = await shrinkImage(photo);
        const r = await uploadFile(`/api/c/${code}/media`, blob, setProgress, 'foto.jpg');
        mediaId = r.mediaId;
      }
      const res = await api<{ id: string; token: string; flagged: boolean }>(`/api/c/${code}`, { body: { type, data, mediaId, author: anon ? null : author } });
      const label = data.title || data.text || data.question || data.name || (data.letter ? `${data.letter}: ${data.answer}` : '') || meta.label;
      onSent({ id: res.id, token: res.token, type, label: label.slice(0, 60), at: Date.now() });
      toast(res.flagged ? 'Enviado. Lo revisará la moderación antes de usarlo.' : '¡Enviado! 🤫', 'ok');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const renderField = (f: FieldDef) => {
    const v = data[f.key] ?? '';
    switch (f.type) {
      case 'textarea':
        return <textarea className="input min-h-28" required={f.required} maxLength={f.max} placeholder={f.placeholder} value={v} onChange={(e) => set(f.key, e.target.value)} />;
      case 'select':
        return <select className="input" value={v} onChange={(e) => set(f.key, e.target.value)}>{f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
      case 'player':
        return (
          <>
            <input className="input" list={`pl-${f.key}`} required={f.required} placeholder="Nombre" value={v} onChange={(e) => set(f.key, e.target.value)} />
            <datalist id={`pl-${f.key}`}>{players.map((p) => <option key={p} value={p} />)}</datalist>
          </>
        );
      case 'letter':
        return (
          <div className="grid grid-cols-9 gap-1">
            {ALPHABET.map((l) => (
              <button type="button" key={l} className={`rounded-lg py-2 font-display text-lg ${v === l ? 'bg-amber-400 text-black' : 'bg-white/10'}`} onClick={() => set(f.key, l)}>{l}</button>
            ))}
          </div>
        );
      case 'photo':
        return (
          <div className="grid gap-2">
            <input className="input" type="file" accept="image/*" required onChange={(e) => {
              const file = e.target.files?.[0] ?? null;
              setPhoto(file);
              setPreview(file ? URL.createObjectURL(file) : '');
            }} />
            {preview && <img src={preview} alt="Vista previa" className="max-h-60 rounded-xl mx-auto" />}
          </div>
        );
      default:
        return <input className="input" required={f.required} maxLength={f.max} placeholder={f.placeholder} value={v} onChange={(e) => set(f.key, e.target.value)} />;
    }
  };

  return (
    <form className="card grid gap-3 animate-pop" onSubmit={submit}>
      <div className="flex items-center gap-2">
        <span className="text-3xl">{meta.icon}</span>
        <div><h2 className="font-display uppercase text-xl leading-none">{meta.label}</h2><div className="text-xs text-white/50">Se usará en: {meta.usedIn}</div></div>
      </div>
      {meta.fields.map((f) => (
        <div key={f.key}>
          <span className="label">{f.label}{f.required && ' *'}</span>
          {renderField(f)}
        </div>
      ))}
      {roscoIssues.length > 0 && <div className="text-sm text-amber-300">{roscoIssues.map((i) => <div key={i.message}>⚠️ {i.message}</div>)}</div>}
      <label className="flex items-center gap-2"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="w-5 h-5" /> Enviar de forma anónima</label>
      {!anon && <input className="input" placeholder="Tu nombre" value={author} onChange={(e) => setAuthor(e.target.value)} />}
      {busy && type === 'foto' && <div className="h-2 rounded bg-white/10"><div className="h-2 rounded bg-amber-400" style={{ width: `${progress * 100}%` }} /></div>}
      <div className="flex gap-2">
        <button type="button" className="btn flex-1" onClick={onCancel}>Cancelar</button>
        <button className="btn btn-primary flex-[2]" disabled={busy || roscoIssues.some((i) => i.level === 'error')}>{busy ? 'Enviando…' : '🤫 Enviar'}</button>
      </div>
      <p className="text-xs text-white/40">No envíes nada que alguien del grupo no quiera ver en la tele. El contenido ofensivo se filtra automáticamente.</p>
    </form>
  );
}
