'use client';
import { useState } from 'react';
import { GAMES } from '@/lib/games-meta';
import { TeamAvatar } from '@/components/ui';
import { useHost } from './context';

const KIND: Record<string, string> = { game: '🎮', bonus: '⭐', penalty: '⛔', card: '🎴', tiebreak: '⚔️' };

export function ScoresTab({ onShow }: { onShow: () => void }) {
  const { live, act } = useHost();
  const [teamId, setTeamId] = useState('');
  const [points, setPoints] = useState(5);
  const [reason, setReason] = useState('');
  if (!live) return null;
  const totals = live.teams.map((t) => ({ t, total: live.totals.find((x) => x.teamId === t.id)?.total ?? 0 })).sort((a, b) => b.total - a.total);
  const tie = totals.length > 1 && totals[0].total === totals[1].total;
  const byItem = (id: string | null) => live.program.find((p) => p.id === id);
  const desafioIdx = live.program.findIndex((p) => p.game === 'desafio');

  return (
    <div className="grid gap-4 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="h-section">Clasificación general</h2>
        <div className="ml-auto flex gap-2 flex-wrap">
          <button className="btn btn-sm" onClick={() => { act({ type: 'goto', screen: 'scoreboard' }); onShow(); }}>📊 Mostrar en pantalla</button>
          <button className="btn btn-sm btn-primary" onClick={() => { act({ type: 'goto', screen: 'podium' }); onShow(); }}>🏆 Gran final: podio</button>
        </div>
      </div>
      <div className="grid sm:grid-cols-3 gap-3">
        {totals.map(({ t, total }, i) => (
          <div key={t.id} className="card text-center border-2!" style={{ borderColor: t.color }}>
            <div className="text-white/50 font-display text-xl">{i + 1}º</div>
            <TeamAvatar team={t} size={56} className="mx-auto" />
            <div className="font-display uppercase text-xl">{t.name}</div>
            <div className="font-display text-5xl">{total}</div>
            <div className="text-xs text-white/50 mt-1">
              {live.program.map((p) => {
                const pts = live.scores.filter((s) => s.teamId === t.id && s.programItemId === p.id).reduce((a, s) => a + s.points, 0);
                return pts ? <span key={p.id} className="mr-2">{GAMES[p.game].icon} {pts}</span> : null;
              })}
            </div>
          </div>
        ))}
      </div>
      {tie && (
        <div className="card border-amber-400! flex items-center gap-3 flex-wrap">
          <span className="text-2xl">⚔️</span>
          <span className="flex-1">Hay empate en cabeza. Lanza una pregunta de desempate (estimación: gana el más cercano).</span>
          <button className="btn btn-warn" disabled={desafioIdx < 0} onClick={async () => {
            const r = await act({ type: 'start-game', index: desafioIdx });
            if (r) {
              await act({ type: 'game', action: { type: 'config', tiebreak: true } });
              await act({ type: 'game', action: { type: 'next' } });
              onShow();
            }
          }}>Ir al desempate</button>
        </div>
      )}
      <form className="card grid sm:grid-cols-[1fr_8rem_2fr_auto] gap-2 items-end" onSubmit={(e) => { e.preventDefault(); if (teamId && points) void act({ type: 'score', teamId, points, reason }).then(() => setReason('')); }}>
        <label><span className="label">Equipo</span>
          <select className="input" value={teamId} onChange={(e) => setTeamId(e.target.value)} required>
            <option value="">—</option>
            {live.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
        <label><span className="label">Puntos (±)</span><input className="input" type="number" value={points} onChange={(e) => setPoints(Number(e.target.value))} /></label>
        <label><span className="label">Motivo</span><input className="input" placeholder="Bonificación por disfraz / penalización por trampas" value={reason} onChange={(e) => setReason(e.target.value)} /></label>
        <button className="btn btn-primary">Aplicar</button>
      </form>
      <div className="card">
        <div className="flex items-center mb-2">
          <h3 className="label mb-0!">Historial ({live.scores.length})</h3>
          <button className="btn btn-sm btn-bad ml-auto" onClick={() => confirm('¿Poner TODO el marcador a cero? No se puede deshacer.') && act({ type: 'scores-reset' })}>Reiniciar marcador</button>
        </div>
        <div className="grid gap-1 max-h-[50vh] overflow-auto">
          {live.scores.slice().reverse().map((s) => {
            const t = live.teams.find((x) => x.id === s.teamId);
            const item = byItem(s.programItemId);
            return (
              <div key={s.id} className="flex items-center gap-2 text-sm rounded-lg bg-white/5 px-2 py-1">
                <span>{KIND[s.kind]}</span>
                {t && <TeamAvatar team={t} size={20} />}
                <span className="w-28 truncate">{t?.name ?? '¿equipo borrado?'}</span>
                <b className={`w-12 text-right ${s.points >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{s.points > 0 ? '+' : ''}{s.points}</b>
                <span className="flex-1 truncate text-white/70">{s.reason}{item ? ` · ${item.title}` : ''}</span>
                <span className="text-white/40 text-xs">{new Date(s.ts).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</span>
                <button className="btn btn-sm px-2! py-0!" title="Anular" onClick={() => act({ type: 'score-delete', id: s.id })}>✕</button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
