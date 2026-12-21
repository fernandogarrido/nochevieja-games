'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { EventDoc } from '@/lib/types';
import { createEventDoc } from '@/engine/factory';
import { listEventDocs, putEventDoc, requestPersistence, storageAvailable } from '@/engine/db';
import { importBackup } from '@/engine/backup';
import { toast } from '@/components/Toaster';
import { Logo, Modal } from '@/components/ui';

const evUrl = (id: string, tab = '') => `/evento/?id=${id}${tab ? `#${tab}` : ''}`;

export default function Home() {
  const [events, setEvents] = useState<EventDoc[] | null>(null);
  const [persistent, setPersistent] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [installOpen, setInstallOpen] = useState(false);
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void storageAvailable().then(setPersistent);
    void listEventDocs().then((l) => setEvents(l.sort((a, b) => b.updatedAt - a.updatedAt)));
  }, []);

  const onImport = async (f: File) => {
    try {
      const doc = await importBackup(await f.text());
      toast('Evento importado', 'ok');
      router.push(evUrl(doc.id));
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <div className="min-h-dvh stars relative" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <div className="max-w-3xl mx-auto px-4 py-8 relative">
        <header className="text-center">
          <div className="text-5xl animate-float">🎆</div>
          <Logo className="text-5xl sm:text-7xl" />
          <p className="text-lg text-white/70 mt-2">El gran concurso de Nochevieja de nuestro grupo</p>
          <div className="flex gap-2 justify-center mt-5 flex-wrap">
            <button className="btn btn-primary btn-lg" onClick={() => setCreateOpen(true)}>✨ Crear concurso</button>
            <button className="btn btn-lg" onClick={() => fileRef.current?.click()}>⬆ Abrir copia</button>
            <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={(e) => e.target.files?.[0] && onImport(e.target.files[0])} />
          </div>
        </header>

        {!persistent && (
          <p className="mt-6 rounded-xl bg-rose-600/30 border border-rose-400/50 p-3 text-sm">
            ⚠️ Este navegador no deja guardar datos (¿modo privado?). Puedes jugar, pero todo se perderá al cerrar. Abre la app en una pestaña normal.
          </p>
        )}

        <section className="mt-8 card">
          <h2 className="h-section mb-3">Mis concursos</h2>
          {events === null ? (
            <p className="text-white/50">Cargando…</p>
          ) : events.length === 0 ? (
            <p className="text-white/50">Aún no hay ninguno en este móvil. ¡Crea el primero!</p>
          ) : (
            <div className="grid gap-2">
              {events.map((e) => (
                <div key={e.id} className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2">
                  <Link href={evUrl(e.id)} className="flex-1 min-w-0 py-1">
                    <div className="font-semibold truncate">🎉 {e.name}</div>
                    <div className="text-xs text-white/50">
                      {e.teams.length} equipos · {e.teams.reduce((a, t) => a + t.players.length, 0)} jugadores · {new Date(e.updatedAt).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })}
                    </div>
                  </Link>
                  <Link href={evUrl(e.id, 'concurso')} className="btn btn-sm btn-primary shrink-0">▶ Jugar</Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-4 grid sm:grid-cols-2 gap-3 text-sm">
          {[
            ['📱', 'Todo en tu móvil', 'Sin cuentas, sin servidores y sin internet. Los datos no salen del móvil.'],
            ['📺', 'En la tele', 'Duplica la pantalla (AirPlay o Chromecast) y gira el móvil.'],
            ['🔒', 'Respuestas ocultas', 'Solo las ves si mantienes pulsado.'],
            ['🏆', '8 juegos y cartas', 'Rosco, mímica, juicio, gymkana… con marcador y podio.'],
          ].map(([i, t, d]) => (
            <div key={t} className="card"><div className="text-2xl">{i}</div><div className="font-bold mt-1">{t}</div><div className="text-white/60">{d}</div></div>
          ))}
        </section>

        <div className="mt-4 text-center">
          <button className="btn btn-sm" onClick={() => setInstallOpen(true)}>📲 Instalar en la pantalla de inicio</button>
        </div>
      </div>
      <CreateModal open={createOpen} onClose={() => setCreateOpen(false)} onCreated={(id) => router.push(evUrl(id, 'equipos'))} />
      <Modal open={installOpen} onClose={() => setInstallOpen(false)} title="Instalar la app">
        <div className="grid gap-3 text-sm text-white/80">
          <p><b>iPhone (Safari):</b> botón Compartir <span aria-hidden>⬆️</span> → <i>Añadir a pantalla de inicio</i>.</p>
          <p><b>Android (Chrome):</b> menú ⋮ → <i>Instalar aplicación</i> o <i>Añadir a pantalla de inicio</i>.</p>
          <p>Una vez instalada funciona sin internet, a pantalla completa, y el navegador no borra los datos tan fácilmente. Aun así, haz una copia en <i>Ajustes</i> antes de la fiesta.</p>
        </div>
      </Modal>
    </div>
  );
}

function CreateModal({ open, onClose, onCreated }: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState('NOCHEVIEJA GAMES 2026');
  const [teamCount, setTeamCount] = useState(3);
  const [perTeam, setPerTeam] = useState(6);
  const [busy, setBusy] = useState(false);
  return (
    <Modal open={open} onClose={onClose} title="Nuevo concurso">
      <form className="grid gap-3" onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          const doc = createEventDoc({ name, teamCount: Math.max(2, Math.min(6, teamCount)), perTeam: Math.max(0, Math.min(15, perTeam)) });
          await putEventDoc(doc);
          void requestPersistence();
          onCreated(doc.id);
        } catch (err) {
          toast((err as Error).message, 'error');
          setBusy(false);
        }
      }}>
        <label><span className="label">Nombre</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} required /></label>
        <div className="grid grid-cols-2 gap-2">
          <label><span className="label">Equipos</span><input className="input" type="number" min={2} max={6} value={teamCount} onChange={(e) => setTeamCount(Number(e.target.value))} /></label>
          <label><span className="label">Jugadores por equipo</span><input className="input" type="number" min={0} max={15} value={perTeam} onChange={(e) => setPerTeam(Number(e.target.value))} /></label>
        </div>
        <p className="text-xs text-white/50">Se crea con los 8 juegos y contenido de ejemplo: rosco de cultura general, más de 40 pruebas de gymkana, preguntas, palabras de mímica y acusaciones. Luego lo personalizas todo.</p>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Creando…' : 'Crear y configurar'}</button>
      </form>
    </Modal>
  );
}
