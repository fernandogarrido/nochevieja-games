'use client';
import type { ReactNode } from 'react';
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

export function Answer({ label = 'Respuesta (solo tú la ves)', children }: { label?: string; children: ReactNode }) {
  return (
    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 px-3 py-2">
      <div className="text-[10px] uppercase tracking-widest text-emerald-300 font-bold">🔒 {label}</div>
      <div className="text-lg font-bold">{children}</div>
    </div>
  );
}

export function PoolButton({ count, onClick, label }: { count: number | undefined; onClick: () => void; label: string }) {
  return (
    <button className="btn btn-sm bg-fuchsia-600/60! hover:bg-fuchsia-500!" disabled={!count} onClick={onClick} title="Saca una aportación anónima al azar">
      🤫 {label} ({count ?? 0})
    </button>
  );
}
