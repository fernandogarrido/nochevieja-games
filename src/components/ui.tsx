'use client';
import { useEffect, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import type { Team, TimerState } from '@/lib/types';
import { formatClock, timerRemaining } from '@/lib/timer';
import { useTicker } from '@/lib/useLive';
import { isMediaRef } from '@/lib/media-ref';
import { MediaImg } from './MediaImg';

export function TeamAvatar({ team, size = 40, className = '' }: { team: Pick<Team, 'avatar' | 'color' | 'name'>; size?: number; className?: string }) {
  const isImg = isMediaRef(team.avatar);
  return (
    <span
      className={`inline-grid place-items-center rounded-full shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size, background: team.color, boxShadow: `0 0 ${size / 3}px ${team.color}88`, fontSize: size * 0.55 }}
      title={team.name}
    >
      {isImg ? <MediaImg src={team.avatar} alt={team.name} className="w-full h-full object-cover" /> : team.avatar}
    </span>
  );
}

export function TeamChip({ team, active, onClick, children }: { team: Team; active?: boolean; onClick?: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2 rounded-xl px-3 py-2 font-semibold border-2 transition active:scale-95 ${active ? 'text-black' : 'text-white bg-white/5'}`}
      style={{ borderColor: team.color, background: active ? team.color : undefined }}
    >
      <TeamAvatar team={team} size={24} />
      <span className="truncate">{team.name}</span>
      {children}
    </button>
  );
}

export function TimerDisplay({ timer, now, className = '', big = false }: { timer: TimerState; now: () => number; className?: string; big?: boolean }) {
  useTicker(200, timer.running);
  const rem = timerRemaining(timer, now());
  const low = rem <= 10_000 && rem > 0;
  const pct = timer.durationMs ? rem / timer.durationMs : 0;
  return (
    <div className={`relative inline-flex items-center gap-3 ${className}`}>
      <svg viewBox="0 0 36 36" className={big ? 'w-[5em] h-[5em]' : 'w-10 h-10'}>
        <circle cx="18" cy="18" r="16" fill="none" stroke="#ffffff22" strokeWidth="3" />
        <circle
          cx="18" cy="18" r="16" fill="none" stroke={low ? '#f43f5e' : rem === 0 ? '#64748b' : '#facc15'} strokeWidth="3"
          strokeDasharray={`${pct * 100.5} 100.5`} strokeLinecap="round" transform="rotate(-90 18 18)"
          style={{ transition: 'stroke-dasharray .2s linear' }}
        />
        <text x="18" y="22" textAnchor="middle" fontSize="11" fill="white" fontWeight="800" fontFamily="var(--font-display)">
          {formatClock(rem)}
        </text>
      </svg>
      {timer.label && <span className={`${big ? 'text-[1.4em]' : 'text-sm'} font-semibold text-white/70`}>{timer.label}</span>}
    </div>
  );
}

export function Qr({ url, size = 220, className = '' }: { url: string; size?: number; className?: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!url) return;
    QRCode.toDataURL(url, { margin: 1, width: size * 2, color: { dark: '#000000', light: '#ffffff' } }).then(setSrc).catch(() => setSrc(''));
  }, [url, size]);
  if (!src) return <div style={{ width: size, height: size }} className={`bg-white/10 rounded-xl animate-pulse ${className}`} />;
  return <img src={src} width={size} height={size} alt={`QR: ${url}`} className={`rounded-xl bg-white p-1 ${className}`} />;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-3" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className={`animate-pop w-full ${wide ? 'max-w-4xl' : 'max-w-lg'} max-h-[90dvh] overflow-auto rounded-2xl bg-[#140f2e] border border-white/15 p-5 shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl uppercase tracking-wide">{title}</h2>
          <button className="btn btn-sm" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children, className = '' }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="text-center text-white/50 py-8 border border-dashed border-white/15 rounded-2xl">{children}</div>;
}

export function Logo({ className = '' }: { className?: string }) {
  return (
    <div className={`font-display uppercase leading-none tracking-wide ${className}`}>
      <span className="text-shine glow">Nochevieja</span> <span className="text-white">Games</span>
    </div>
  );
}
