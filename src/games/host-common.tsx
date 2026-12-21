'use client';
import { useEffect, useState, type ReactNode } from 'react';
import type { HostLive, Team } from '@/lib/types';
import { TeamAvatar } from '@/components/ui';

export function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-2">
        <h3 className="label mb-0!">{title}</h3>
        <div className="ml-auto flex gap-1 flex-wrap">{right}</div>
      </div>
      {children}
    </div>
  );
}

/** Selector de respuesta por equipo (lista de nombres o texto libre) */
export function TeamPickers({
  live, picks, options, onPick, disabled, placeholder = 'Respuesta', numeric,
}: {
  live: HostLive; picks: Record<string, string>; options?: string[]; onPick: (teamId: string, value: string) => void; disabled?: boolean; placeholder?: string; numeric?: boolean;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {live.teams.map((t: Team) => (
        <div key={t.id} className="rounded-xl p-2 border-2" style={{ borderColor: t.color }}>
          <div className="flex items-center gap-2 mb-1 text-sm font-semibold"><TeamAvatar team={t} size={22} />{t.name}</div>
          {options && options.length ? (
            <select className="input" disabled={disabled} value={picks[t.id] ?? ''} onChange={(e) => onPick(t.id, e.target.value)} aria-label={`Elección de ${t.name}`}>
              <option value="">— Elegir —</option>
              {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          ) : (
            <input
              className="input"
              disabled={disabled}
              inputMode={numeric ? 'decimal' : undefined}
              defaultValue={picks[t.id] ?? ''}
              key={picks[t.id] ?? ''}
              placeholder={placeholder}
              onBlur={(e) => e.target.value !== (picks[t.id] ?? '') && onPick(t.id, e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              aria-label={`Respuesta de ${t.name}`}
            />
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * Contenido secreto en la pantalla del móvil: oculto hasta que se mantiene pulsado.
 * Así no se ve por accidente (ni en la tele si la pantalla del móvil está duplicada).
 */
export function Hold({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!show) return;
    const off = () => setShow(false);
    window.addEventListener('pointerup', off);
    window.addEventListener('pointercancel', off);
    window.addEventListener('blur', off);
    return () => {
      window.removeEventListener('pointerup', off);
      window.removeEventListener('pointercancel', off);
      window.removeEventListener('blur', off);
    };
  }, [show]);
  return (
    <button
      type="button"
      className={`hold w-full text-left rounded-xl px-3 py-2 border transition-colors ${show ? 'bg-emerald-500/20 border-emerald-400/60' : 'bg-white/5 border-white/15'} ${className}`}
      onPointerDown={(e) => { e.preventDefault(); setShow(true); }}
      onKeyDown={(e) => (e.key === ' ' || e.key === 'Enter') && setShow(true)}
      onKeyUp={() => setShow(false)}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`${label}: mantén pulsado para ver`}
    >
      <div className="text-[10px] uppercase tracking-widest text-emerald-300 font-bold">🔒 {label}</div>
      {show ? <div className="text-lg font-bold">{children}</div> : <div className="text-sm text-white/50">👆 Mantén pulsado para ver</div>}
    </button>
  );
}

export function Answer({ label = 'Respuesta', children }: { label?: string; children: ReactNode }) {
  return <Hold label={label}>{children}</Hold>;
}

