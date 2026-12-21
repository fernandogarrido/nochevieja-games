'use client';
import { useEffect, useState } from 'react';
import { unlockAudio } from '@/lib/sound';
import { useTicker } from '@/lib/useLive';
import { Stage } from '@/stage/Stage';
import { StageFrame } from '@/stage/StageFrame';
import { useHost } from './context';
import { LivePanel, type PanelKey } from './LivePanel';

function useLandscape() {
  const [land, setLand] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(orientation: landscape) and (max-height: 600px)');
    const up = () => setLand(mq.matches);
    up();
    mq.addEventListener('change', up);
    return () => mq.removeEventListener('change', up);
  }, []);
  return land;
}

/** Mantiene la pantalla encendida durante el concurso (si el navegador lo permite). */
function useWakeLock() {
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const nav = navigator as Navigator & { wakeLock?: { request(t: 'screen'): Promise<{ release(): Promise<void> }> } };
    const get = () => {
      if (document.visibilityState === 'visible') nav.wakeLock?.request('screen').then((l) => (lock = l)).catch(() => {});
    };
    get();
    document.addEventListener('visibilitychange', get);
    return () => {
      document.removeEventListener('visibilitychange', get);
      void lock?.release().catch(() => {});
    };
  }, []);
}

/**
 * Modo concurso: escenario + mandos en el mismo móvil.
 * - Vertical: escenario arriba (16:9) y mandos debajo.
 * - Horizontal (para duplicar en la tele): escenario a pantalla completa y mandos en un panel que se abre y se cierra.
 */
export function ShowMode({ onExit }: { onExit: () => void }) {
  const { live, now } = useHost();
  const landscape = useLandscape();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<PanelKey>('game');
  useTicker(250, true);
  useWakeLock();

  // El audio en móviles solo se activa tras tocar la pantalla
  useEffect(() => {
    const h = () => unlockAudio();
    window.addEventListener('pointerdown', h);
    return () => window.removeEventListener('pointerdown', h);
  }, []);

  if (!live) return null;
  const stage = <Stage live={live} now={now} />;

  if (!landscape) {
    return (
      <div className="fixed inset-0 flex flex-col bg-[#0b0820]" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
        <div className="flex items-center gap-2 px-2 py-1">
          <button className="btn btn-sm" onClick={onExit}>← Preparar</button>
          <span className="text-xs text-white/50 flex-1 text-center">Gira el móvil para verlo en grande 🔄</span>
        </div>
        <StageFrame className="relative w-full aspect-video shrink-0">{stage}</StageFrame>
        <div className="flex-1 min-h-0 overflow-y-auto p-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}>
          <LivePanel panel={panel} setPanel={setPanel} />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black">
      <StageFrame className="absolute inset-0">{stage}</StageFrame>
      {!open && (
        <button
          className="absolute top-2 right-2 z-30 rounded-full bg-black/50 border border-white/20 px-3 py-2 text-sm backdrop-blur"
          style={{ marginRight: 'env(safe-area-inset-right)' }}
          onClick={() => setOpen(true)}
          aria-label="Abrir mandos"
        >
          🎛️ Mandos
        </button>
      )}
      {open && (
        <aside
          className="absolute inset-y-0 right-0 z-30 w-[min(480px,62vw)] bg-[#0b0820]/97 border-l border-white/15 overflow-y-auto p-2"
          style={{ paddingRight: 'calc(env(safe-area-inset-right) + 0.5rem)' }}
        >
          <div className="flex items-center gap-2 mb-2">
            <button className="btn btn-sm" onClick={onExit}>← Preparar</button>
            <button className="btn btn-sm ml-auto" onClick={() => setOpen(false)} aria-label="Cerrar mandos">✕ Ver escenario</button>
          </div>
          <LivePanel panel={panel} setPanel={setPanel} />
        </aside>
      )}
    </div>
  );
}
