'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { Logo } from './ui';

export function PinLogin({ eventId, role, title, onOk }: { eventId: string; role: 'host' | 'mod'; title: string; onOk: () => void }) {
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api(`/api/events/${eventId}/auth`, { body: { role, pin } });
      onOk();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="min-h-dvh grid place-items-center p-4">
      <form onSubmit={submit} className="card w-full max-w-sm text-center animate-pop">
        <Logo className="text-3xl mb-2" />
        <h1 className="font-display uppercase text-xl mb-4">{title}</h1>
        <input className="input text-center text-2xl tracking-[0.4em]" type="password" inputMode="numeric" autoFocus value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" aria-label="PIN" />
        {err && <p className="text-rose-400 mt-2 text-sm">{err}</p>}
        <button className="btn btn-primary w-full mt-4" disabled={busy || pin.length < 4}>Entrar</button>
        <a href="/" className="block mt-3 text-sm text-white/50 hover:text-white">← Volver al inicio</a>
      </form>
    </div>
  );
}
