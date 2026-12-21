'use client';
import { useCallback, useEffect, useState } from 'react';
import type { Contribution } from '@/lib/types';
import { CONTRIB_TYPES } from '@/lib/contrib-meta';
import { api } from '@/lib/api';
import { PinLogin } from '@/components/PinLogin';
import { toast } from '@/components/Toaster';
import { Logo } from '@/components/ui';

type Row = Omit<Contribution, 'deleteTokenHash'> & { mediaUrl: string | null };

export default function ModApp({ eventId, invite }: { eventId: string; invite: string | null }) {
  const [state, setState] = useState<'loading' | 'invite' | 'login' | 'ok'>('loading');
  const [rows, setRows] = useState<Row[]>([]);
  const [name, setName] = useState('');
  const [filter, setFilter] = useState<'todas' | 'marcadas' | 'rechazadas'>('marcadas');

  const load = useCallback(async () => {
    try {
      const r = await api<{ name: string; contributions: Row[] }>(`/api/events/${eventId}/mod`);
      setRows(r.contributions);
      setName(r.name);
      setState('ok');
    } catch {
      setState(invite ? 'invite' : 'login');
    }
  }, [eventId, invite]);

  useEffect(() => { void load(); }, [load]);

  if (state === 'loading') return <div className="min-h-dvh grid place-items-center">Cargando…</div>;
  if (state === 'invite') return <AcceptInvite eventId={eventId} token={invite!} onOk={() => { history.replaceState(null, '', `/mod/${eventId}`); void load(); }} />;
  if (state === 'login') return <PinLogin eventId={eventId} role="mod" title="Moderación" onOk={load} />;

  const shown = rows.filter((r) => (filter === 'marcadas' ? r.flagged && r.status === 'ok' : filter === 'rechazadas' ? r.status === 'rejected' : true));
  const setStatus = async (id: string, status: string) => {
    try { await api(`/api/events/${eventId}/mod`, { method: 'PATCH', body: { id, status } }); await load(); } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <div className="max-w-3xl mx-auto p-4 grid gap-4">
      <header className="flex items-center gap-2 flex-wrap">
        <Logo className="text-2xl" />
        <span className="text-white/60">· Moderación · {name}</span>
        <button className="btn btn-sm ml-auto" onClick={load}>↻</button>
      </header>
      <p className="text-sm text-white/60">Eres la única persona que puede leer las aportaciones antes del concurso. Rechaza lo ofensivo o lo que alguien no quiera ver; aprueba lo marcado por el filtro si está bien. ¡No hagas spoilers!</p>
      <nav className="flex gap-1">
        {(['marcadas', 'todas', 'rechazadas'] as const).map((f) => <button key={f} className={`tab ${filter === f ? 'tab-active' : ''}`} onClick={() => setFilter(f)}>{f} ({rows.filter((r) => (f === 'marcadas' ? r.flagged && r.status === 'ok' : f === 'rechazadas' ? r.status === 'rejected' : true)).length})</button>)}
      </nav>
      {shown.length === 0 && <p className="text-white/50 text-center py-8">Nada por aquí.</p>}
      {shown.map((r) => (
        <div key={r.id} className={`card grid gap-2 ${r.status === 'rejected' ? 'opacity-50' : ''}`}>
          <div className="flex items-center gap-2 flex-wrap text-sm">
            <span className="text-xl">{CONTRIB_TYPES[r.type].icon}</span>
            <b>{CONTRIB_TYPES[r.type].label}</b>
            <span className="text-white/50">{new Date(r.createdAt).toLocaleString('es-ES')}</span>
            <span className="text-white/50">· {r.author ? `de ${r.author}` : 'anónima'}</span>
            {r.flagged && <span className="chip bg-amber-500 text-black">⚠️ {r.flagReasons.join(', ')}</span>}
            {r.status === 'approved' && <span className="chip bg-emerald-600">aprobada</span>}
            {r.usedAt && <span className="chip">ya jugada</span>}
          </div>
          {r.mediaUrl && <img src={r.mediaUrl} alt="" className="max-h-64 rounded-xl" />}
          <dl className="grid gap-1 text-sm">
            {Object.entries(r.data).map(([k, v]) => (
              <div key={k}><dt className="inline text-white/50">{CONTRIB_TYPES[r.type].fields.find((f) => f.key === k)?.label ?? k}: </dt><dd className="inline">{v}</dd></div>
            ))}
          </dl>
          <div className="flex gap-2 flex-wrap">
            {r.status !== 'approved' && <button className="btn btn-sm btn-ok" onClick={() => setStatus(r.id, 'approved')}>✅ Aprobar</button>}
            {r.status !== 'rejected' && <button className="btn btn-sm btn-bad" onClick={() => setStatus(r.id, 'rejected')}>🚫 Rechazar</button>}
            {r.status !== 'ok' && <button className="btn btn-sm" onClick={() => setStatus(r.id, 'ok')}>↺ Restaurar</button>}
            <button className="btn btn-sm ml-auto" onClick={async () => {
              if (!confirm('¿Borrar definitivamente?')) return;
              try { await api(`/api/events/${eventId}/mod?cid=${r.id}`, { method: 'DELETE' }); await load(); } catch (e) { toast((e as Error).message, 'error'); }
            }}>🗑 Borrar</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function AcceptInvite({ eventId, token, onOk }: { eventId: string; token: string; onOk: () => void }) {
  const [pin, setPin] = useState('');
  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <form className="card max-w-sm w-full grid gap-3 text-center" onSubmit={async (e) => {
        e.preventDefault();
        try { await api(`/api/events/${eventId}/moderator`, { method: 'PUT', body: { token, pin } }); onOk(); } catch (err) { toast((err as Error).message, 'error'); }
      }}>
        <Logo className="text-3xl" />
        <h1 className="font-display uppercase text-xl">Eres moderador/a 🛡️</h1>
        <p className="text-sm text-white/70">Elige tu PIN personal. Nadie más lo sabrá (tampoco el presentador). Lo necesitarás para volver a entrar.</p>
        <input className="input text-center text-2xl" type="password" minLength={4} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Nuevo PIN" />
        <button className="btn btn-primary" disabled={pin.length < 4}>Empezar a moderar</button>
      </form>
    </div>
  );
}
