'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { toast } from '@/components/Toaster';
import { Logo, Modal } from '@/components/ui';

type EventRow = { id: string; name: string; createdAt: number; updatedAt: number; teams: number; players: number; isHost: boolean };

export default function Home() {
  const router = useRouter();
  const [events, setEvents] = useState<EventRow[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [code, setCode] = useState('');

  useEffect(() => {
    api<{ events: EventRow[] }>('/api/events').then((r) => setEvents(r.events)).catch(() => setEvents([]));
  }, []);

  return (
    <div className="min-h-dvh stars relative">
      <div className="max-w-5xl mx-auto px-4 py-10 relative">
        <header className="text-center">
          <div className="text-6xl animate-float">🎆</div>
          <Logo className="text-6xl sm:text-8xl" />
          <p className="text-xl text-white/70 mt-3">El gran concurso de Nochevieja de nuestro grupo</p>
          <div className="flex gap-3 justify-center mt-6 flex-wrap">
            <button className="btn btn-primary btn-lg" onClick={() => setCreateOpen(true)}>✨ Crear nuevo evento</button>
            <button className="btn btn-lg" onClick={() => setImportOpen(true)}>⬆ Importar evento</button>
          </div>
        </header>

        <section className="mt-10 grid md:grid-cols-[2fr_1fr] gap-4">
          <div className="card">
            <h2 className="h-section mb-3">Eventos guardados</h2>
            {events === null ? (
              <p className="text-white/50">Cargando…</p>
            ) : events.length === 0 ? (
              <p className="text-white/50">Aún no hay eventos. ¡Crea el primero!</p>
            ) : (
              <div className="grid gap-2">
                {events.map((e) => (
                  <Link key={e.id} href={`/host/${e.id}`} className="flex items-center gap-3 rounded-xl bg-white/5 hover:bg-white/10 px-3 py-3 transition">
                    <span className="text-2xl">🎉</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold truncate">{e.name}</div>
                      <div className="text-xs text-white/50">{e.teams} equipos · {e.players} jugadores · editado {new Date(e.updatedAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}</div>
                    </div>
                    <span className="chip">{e.isHost ? '🎤 Entrar' : '🔒 PIN'}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="card">
            <h2 className="h-section mb-3">¿Eres concursante?</h2>
            <p className="text-sm text-white/60 mb-3">Introduce el código que aparece en la tele o en el enlace de WhatsApp.</p>
            <form className="grid gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) router.push(`/c/${code.trim().toUpperCase()}`); }}>
              <input className="input text-center text-2xl tracking-[0.3em] uppercase" maxLength={6} placeholder="CÓDIGO" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Código del evento" />
              <button className="btn btn-primary">🤫 Enviar secretos</button>
              <button type="button" className="btn" onClick={() => code.trim() && router.push(`/p/${code.trim().toUpperCase()}`)}>📱 Jugar / votar</button>
            </form>
          </div>
        </section>

        <section className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          {[
            ['🔤', 'Rosco personalizado', 'Pasapalabra con vuestras propias definiciones.'],
            ['🤫', 'Aportaciones anónimas', 'Secretas de verdad: ni el presentador las ve.'],
            ['📺', 'TV + presentador', 'Dos pantallas sincronizadas en tiempo real.'],
            ['🏆', 'Marcador y cartas', 'Doble puntos, robos, apuestas y podio final.'],
          ].map(([i, t, d]) => (
            <div key={t} className="card"><div className="text-3xl">{i}</div><div className="font-bold mt-1">{t}</div><div className="text-white/60">{d}</div></div>
          ))}
        </section>
      </div>
      <CreateModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
    </div>
  );
}

function CreateModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [name, setName] = useState('NOCHEVIEJA GAMES 2026');
  const [pin, setPin] = useState('');
  const [teamCount, setTeamCount] = useState(3);
  const [perTeam, setPerTeam] = useState(6);
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Nuevo evento">
      <form className="grid gap-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const r = await api<{ id: string }>('/api/events', { body: { name, hostPin: pin, teamCount, perTeam } });
          router.push(`/host/${r.id}#teams`);
        } catch (err) {
          toast((err as Error).message, 'error');
          setBusy(false);
        }
      }}>
        <label><span className="label">Nombre del evento</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <label><span className="label">PIN del presentador (mín. 4)</span><input className="input" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} required minLength={4} /></label>
        <div className="grid grid-cols-2 gap-2">
          <label><span className="label">Equipos</span><input className="input" type="number" min={2} max={6} value={teamCount} onChange={(e) => setTeamCount(Number(e.target.value))} /></label>
          <label><span className="label">Jugadores por equipo</span><input className="input" type="number" min={0} max={15} value={perTeam} onChange={(e) => setPerTeam(Number(e.target.value))} /></label>
        </div>
        <p className="text-xs text-white/50">Se crea con 3 equipos de 6, los 8 juegos en la escaleta y contenido de ejemplo (rosco de cultura general, 40+ pruebas de gymkana, preguntas, palabras de mímica y acusaciones). Luego lo personalizas todo.</p>
        <button className="btn btn-primary" disabled={busy || pin.length < 4}>{busy ? 'Creando…' : 'Crear y configurar'}</button>
      </form>
    </Modal>
  );
}

function ImportModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Importar evento">
      <form className="grid gap-3" onSubmit={async (e) => {
        e.preventDefault();
        const f = fileRef.current?.files?.[0];
        if (!f) return toast('Elige un archivo .json', 'error');
        setBusy(true);
        try {
          const data = JSON.parse(await f.text());
          const r = await api<{ id: string }>('/api/events/import', { body: { hostPin: pin, data } });
          router.push(`/host/${r.id}`);
        } catch (err) {
          toast((err as Error).message, 'error');
          setBusy(false);
        }
      }}>
        <input ref={fileRef} type="file" accept=".json,application/json" className="input" />
        <label><span className="label">PIN del presentador para el evento importado</span><input className="input" type="password" value={pin} onChange={(e) => setPin(e.target.value)} minLength={4} required /></label>
        <button className="btn btn-primary" disabled={busy || pin.length < 4}>Importar</button>
      </form>
    </Modal>
  );
}
