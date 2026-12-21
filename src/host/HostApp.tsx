'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useLive } from '@/lib/useLive';
import type { HostEventView, HostLive } from '@/lib/types';
import { PinLogin } from '@/components/PinLogin';
import { toast } from '@/components/Toaster';
import { Logo } from '@/components/ui';
import { HostContext, type HostCtx } from './context';
import { LivePanel } from './LivePanel';
import { TeamsTab } from './TeamsTab';
import { ProgramTab } from './ProgramTab';
import { ContentTab } from './ContentTab';
import { ContributionsTab } from './ContributionsTab';
import { ScoresTab } from './ScoresTab';
import { SettingsTab } from './SettingsTab';

const TABS = [
  ['live', '🎬 En directo'],
  ['teams', '👥 Equipos'],
  ['program', '🗂️ Programa'],
  ['content', '📚 Contenido'],
  ['contrib', '🤫 Aportaciones'],
  ['scores', '🏆 Marcador'],
  ['settings', '⚙️ Ajustes'],
] as const;

type Tab = (typeof TABS)[number][0];

export default function HostApp({ eventId }: { eventId: string }) {
  const [auth, setAuth] = useState<'loading' | 'no' | 'yes' | 'missing'>('loading');
  const [ev, setEv] = useState<HostEventView | null>(null);
  const [tab, setTab] = useState<Tab>('live');

  const reload = useCallback(async () => {
    try {
      setEv(await api<HostEventView>(`/api/events/${eventId}`));
      setAuth('yes');
    } catch (e) {
      const status = (e as { status?: number }).status;
      setAuth(status === 404 ? 'missing' : 'no');
    }
  }, [eventId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    const h = window.location.hash.replace('#', '') as Tab;
    if (TABS.some(([k]) => k === h)) setTab(h);
  }, []);

  const { live, setLive, connected, now } = useLive<HostLive>(auth === 'yes' ? eventId : null, 'host');

  const act = useCallback<HostCtx['act']>(
    async (a) => {
      try {
        const res = await api<HostLive>(`/api/events/${eventId}/live`, { body: a });
        setLive(res);
        return res;
      } catch (e) {
        toast((e as Error).message, 'error');
        if ((e as { status?: number }).status === 401) setAuth('no');
        return null;
      }
    },
    [eventId, setLive],
  );
  const gameAct = useCallback<HostCtx['gameAct']>((a) => act({ type: 'game', action: a }), [act]);
  const patch = useCallback(
    async (body: Record<string, unknown>) => {
      try {
        setEv(await api<HostEventView>(`/api/events/${eventId}`, { method: 'PATCH', body }));
        toast('Guardado', 'ok');
      } catch (e) {
        toast((e as Error).message, 'error');
        throw e;
      }
    },
    [eventId],
  );

  if (auth === 'loading') return <div className="min-h-dvh grid place-items-center text-white/60">Cargando…</div>;
  if (auth === 'missing')
    return (
      <div className="min-h-dvh grid place-items-center text-center">
        <div><p className="text-2xl mb-4">Este evento no existe.</p><Link className="btn" href="/">Volver</Link></div>
      </div>
    );
  if (auth === 'no' || !ev) return <PinLogin eventId={eventId} role="host" title="Panel del presentador" onOk={reload} />;

  const ctx: HostCtx = { eventId, ev, setEv, reload, live, act, gameAct, now, patch };
  return (
    <HostContext.Provider value={ctx}>
      <div className="min-h-dvh flex flex-col">
        <header className="sticky top-0 z-30 bg-[#07051a]/90 backdrop-blur border-b border-white/10">
          <div className="flex items-center gap-3 px-3 py-2">
            <Link href="/" className="shrink-0"><Logo className="text-xl" /></Link>
            <span className="text-white/50 truncate hidden sm:inline">· {ev.name}</span>
            <span className={`ml-auto w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`} title={connected ? 'Tiempo real conectado' : 'Reconectando…'} />
            <a className="btn btn-sm btn-primary" href={`/tv/${eventId}`} target="_blank" rel="noreferrer">📺 Abrir pantalla TV</a>
          </div>
          <nav className="flex gap-1 px-2 pb-2 overflow-x-auto">
            {TABS.map(([k, label]) => (
              <button
                key={k}
                className={`tab ${tab === k ? 'tab-active' : ''}`}
                onClick={() => {
                  setTab(k);
                  history.replaceState(null, '', `#${k}`);
                }}
              >
                {label}
              </button>
            ))}
          </nav>
        </header>
        <main className="flex-1 p-3 md:p-4">
          {tab === 'live' && <LivePanel />}
          {tab === 'teams' && <TeamsTab />}
          {tab === 'program' && <ProgramTab />}
          {tab === 'content' && <ContentTab />}
          {tab === 'contrib' && <ContributionsTab />}
          {tab === 'scores' && <ScoresTab />}
          {tab === 'settings' && <SettingsTab />}
        </main>
      </div>
    </HostContext.Provider>
  );
}
