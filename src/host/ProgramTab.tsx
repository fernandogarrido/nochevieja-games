'use client';
import { useEffect, useState } from 'react';
import type { GameKey, ProgramItem } from '@/lib/types';
import { GAMES, GAME_KEYS } from '@/lib/games-meta';
import { uid } from '@/lib/text';
import { useHost } from './context';

export function ProgramTab() {
  const { ev, patch } = useHost();
  const [items, setItems] = useState<ProgramItem[]>(ev.program);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) setItems(ev.program);
  }, [ev.program, dirty]);
  const upd = (i: number, p: Partial<ProgramItem>) => { setItems(items.map((x, j) => (j === i ? { ...x, ...p } : x))); setDirty(true); };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = items.slice();
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setDirty(true);
  };
  const add = (game: GameKey) => { setItems([...items, { id: uid(8), game, title: GAMES[game].name, points: GAMES[game].defaultPoints, seconds: GAMES[game].defaultSeconds, enabled: true, done: false }]); setDirty(true); };

  return (
    <div className="grid gap-4 max-w-4xl mx-auto">
      <div className="flex items-center gap-2 flex-wrap">
        <h2 className="h-section">Escaleta del programa</h2>
        <button className="btn btn-sm btn-primary ml-auto" disabled={!dirty} onClick={async () => { await patch({ program: items }); setDirty(false); }}>💾 Guardar</button>
      </div>
      <p className="text-sm text-white/60">Elige qué juegos se incluyen, en qué orden, cuántos puntos vale cada acierto y la duración base. Puedes repetir un juego (p.ej. dos rondas de Gran Desafío).</p>
      <div className="grid gap-2">
        {items.map((p, i) => (
          <div key={p.id} className={`rounded-xl p-3 bg-white/5 grid gap-2 md:grid-cols-[auto_1fr_auto_auto_auto_auto] items-center ${p.enabled ? '' : 'opacity-50'}`}>
            <div className="flex items-center gap-2">
              <span className="font-display text-xl w-6 text-white/50">{i + 1}</span>
              <span className="text-2xl">{GAMES[p.game].icon}</span>
            </div>
            <input className="input" value={p.title} onChange={(e) => upd(i, { title: e.target.value })} aria-label="Título" />
            <label className="flex items-center gap-1 text-sm">🏅<input className="input py-1! w-20" type="number" value={p.points} onChange={(e) => upd(i, { points: Number(e.target.value) })} aria-label="Puntos" />pts</label>
            <label className="flex items-center gap-1 text-sm">⏱<input className="input py-1! w-20" type="number" value={p.seconds} onChange={(e) => upd(i, { seconds: Number(e.target.value) })} aria-label="Segundos" />s</label>
            <label className="flex items-center gap-1 text-sm"><input type="checkbox" checked={p.enabled} onChange={(e) => upd(i, { enabled: e.target.checked })} /> Incluir</label>
            <div className="flex gap-1">
              <button className="btn btn-sm" onClick={() => move(i, -1)} aria-label="Subir">↑</button>
              <button className="btn btn-sm" onClick={() => move(i, 1)} aria-label="Bajar">↓</button>
              {p.done && <button className="btn btn-sm" title="Marcar como no jugada" onClick={() => upd(i, { done: false })}>↺</button>}
              <button className="btn btn-sm" onClick={() => { setItems(items.filter((_, j) => j !== i)); setDirty(true); }} aria-label="Quitar">✕</button>
            </div>
          </div>
        ))}
      </div>
      <div className="card">
        <h3 className="label">Añadir juego</h3>
        <div className="flex gap-2 flex-wrap">
          {GAME_KEYS.map((k) => <button key={k} className="btn btn-sm" onClick={() => add(k)}>{GAMES[k].icon} {GAMES[k].name}</button>)}
        </div>
      </div>
    </div>
  );
}
