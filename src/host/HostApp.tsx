'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useEventSession } from '@/engine/session';
import { Logo } from '@/components/ui';
import { toast } from '@/components/Toaster';
import { HostContext, type HostCtx } from './context';
import { TeamsTab } from './TeamsTab';
import { ProgramTab } from './ProgramTab';
import { ContentTab } from './ContentTab';
import { ScoresTab } from './ScoresTab';
import { SettingsTab } from './SettingsTab';
import { ShowMode } from './ShowMode';

const TABS = [
  ['equipos', '👥 Equipos'],
  ['programa', '🗂️ Programa'],
  ['contenido', '📚 Contenido'],
  ['marcador', '🏆 Marcador'],
  ['ajustes', '⚙️ Ajustes'],
] as const;

type Tab = (typeof TABS)[number][0] | 'concurso';

const tabFromHash = (): Tab => {
  const h = window.location.hash.replace('#', '');
  return h === 'concurso' || TABS.some(([k]) => k === h) ? (h as Tab) : 'equipos';
};

export default function HostApp({ eventId }: { eventId: string }) {
  const session = useEventSession(eventId);
  const [tab, setTabState] = useState<Tab>('equipos');

  useEffect(() => {
    setTabState(tabFromHash());
    const h = () => setTabState(tabFromHash());
    window.addEventListener('hashchange', h);
    return () => window.removeEventListener('hashchange', h);
  }, []);

  const setTab = useCallback((t: Tab) => {
    setTabState(t);
    history.replaceState(null, '', `#${t}`);
    window.scrollTo(0, 0);
  }, []);

  const { act: rawAct, patch: rawPatch, saveContent, addMedia, removeMedia, destroy, ev, live } = session;
  const act = useCallback<HostCtx['act']>(async (a) => rawAct(a), [rawAct]);
  const gameAct = useCallback<HostCtx['gameAct']>(async (a) => rawAct({ type: 'game', action: a }), [rawAct]);
  const patch = useCallback<HostCtx['patch']>(async (body) => {
    if (!rawPatch(body)) throw new Error('No se pudo guardar');
    toast('Guardado', 'ok');
  }, [rawPatch]);
  const now = useCallback(() => Date.now(), []);

  const ctx = useMemo<HostCtx | null>(
    () => (ev ? { eventId, ev, live, act, gameAct, now, patch, saveContent, addMedia, removeMedia, deleteEvent: destroy } : null),
    [eventId, ev, live, act, gameAct, now, patch, saveContent, addMedia, removeMedia, destroy],
  );

  if (session.status === 'loading') return <div className="min-h-dvh grid place-items-center text-white/60">Cargando…</div>;
  if (session.status !== 'ready' || !ctx) {
    return (
      <div className="min-h-dvh grid place-items-center text-center p-6">
        <div>
          <p className="text-2xl mb-2">{session.status === 'error' ? 'No se pudo abrir el evento' : 'Este evento no está en este móvil.'}</p>
          {session.error && <p className="text-white/60 mb-4">{session.error}</p>}
          <Link className="btn" href="/">Volver al inicio</Link>
        </div>
      </div>
    );
  }

  return (
    <HostContext.Provider value={ctx}>
      {tab === 'concurso' ? (
        <ShowMode onExit={() => setTab('equipos')} />
      ) : (
        <div className="min-h-dvh flex flex-col" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
          <header className="sticky top-0 z-30 bg-[#07051a]/90 backdrop-blur border-b border-white/10">
            <div className="flex items-center gap-3 px-3 py-2">
              <Link href="/" className="shrink-0" aria-label="Inicio"><Logo className="text-xl" /></Link>
              <span className="text-white/50 truncate min-w-0 flex-1 text-sm">{ctx.ev.name}</span>
              <button className="btn btn-sm btn-primary shrink-0" onClick={() => setTab('concurso')}>▶ Concurso</button>
            </div>
            <nav className="flex gap-1 px-2 pb-2 overflow-x-auto">
              {TABS.map(([k, label]) => (
                <button key={k} className={`tab whitespace-nowrap ${tab === k ? 'tab-active' : ''}`} onClick={() => setTab(k)}>
                  {label}
                </button>
              ))}
            </nav>
          </header>
          <main className="flex-1 p-3 md:p-4" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}>
            {tab === 'equipos' && <TeamsTab />}
            {tab === 'programa' && <ProgramTab />}
            {tab === 'contenido' && <ContentTab />}
            {tab === 'marcador' && <ScoresTab onShow={() => setTab('concurso')} />}
            {tab === 'ajustes' && <SettingsTab />}
          </main>
        </div>
      )}
    </HostContext.Provider>
  );
}
