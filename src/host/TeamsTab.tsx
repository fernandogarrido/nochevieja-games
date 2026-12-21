'use client';
import { useEffect, useState } from 'react';
import type { Team } from '@/lib/types';
import { TEAM_AVATARS, TEAM_COLORS } from '@/lib/games-meta';
import { shrinkImage, uploadFile } from '@/lib/api';
import { shuffle, uid } from '@/lib/text';
import { toast } from '@/components/Toaster';
import { TeamAvatar } from '@/components/ui';
import { useHost } from './context';

export function TeamsTab() {
  const { ev, patch, eventId } = useHost();
  const [teams, setTeams] = useState<Team[]>(ev.teams);
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!dirty) setTeams(ev.teams);
  }, [ev.teams, dirty]);

  const update = (i: number, p: Partial<Team>) => {
    setTeams(teams.map((t, j) => (j === i ? { ...t, ...p } : t)));
    setDirty(true);
  };

  const shufflePlayers = () => {
    if (!confirm('¿Repartir a todos los jugadores al azar entre los equipos?')) return;
    const all = shuffle(teams.flatMap((t) => t.players));
    setTeams(teams.map((t, i) => ({ ...t, players: all.filter((_, k) => k % teams.length === i) })));
    setDirty(true);
  };

  const uploadAvatar = async (i: number, f: File) => {
    try {
      const blob = await shrinkImage(f, 400);
      const res = await uploadFile(`/api/events/${eventId}/media`, blob, undefined, f.name);
      update(i, { avatar: res.url });
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  };

  return (
    <div className="grid gap-4 max-w-6xl mx-auto">
      <div className="flex flex-wrap gap-2 items-center">
        <h2 className="h-section">Equipos y jugadores</h2>
        <div className="ml-auto flex gap-2">
          <button className="btn btn-sm" onClick={shufflePlayers}>🔀 Sorteo de equipos</button>
          <button className="btn btn-sm" disabled={teams.length >= 8} onClick={() => { setTeams([...teams, { id: uid(8), name: `Equipo ${teams.length + 1}`, color: TEAM_COLORS[teams.length % TEAM_COLORS.length], avatar: TEAM_AVATARS[teams.length % TEAM_AVATARS.length], players: [] }]); setDirty(true); }}>＋ Equipo</button>
          <button className="btn btn-sm btn-primary" disabled={!dirty} onClick={async () => { await patch({ teams }); setDirty(false); }}>💾 Guardar cambios</button>
        </div>
      </div>
      <div className="grid md:grid-cols-3 gap-3">
        {teams.map((t, i) => (
          <div key={t.id} className="card border-2!" style={{ borderColor: t.color }}>
            <div className="flex items-center gap-2">
              <TeamAvatar team={t} size={48} />
              <input className="input font-display text-xl uppercase" value={t.name} onChange={(e) => update(i, { name: e.target.value })} aria-label="Nombre del equipo" />
            </div>
            <div className="mt-3">
              <span className="label">Color</span>
              <div className="flex gap-1 flex-wrap items-center">
                {TEAM_COLORS.map((c) => <button key={c} aria-label={c} className={`w-7 h-7 rounded-full border-2 ${t.color === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} onClick={() => update(i, { color: c })} />)}
                <input type="color" value={t.color} onChange={(e) => update(i, { color: e.target.value })} className="w-8 h-8 bg-transparent" aria-label="Color personalizado" />
              </div>
            </div>
            <div className="mt-3">
              <span className="label">Avatar</span>
              <div className="flex gap-1 flex-wrap items-center">
                {TEAM_AVATARS.map((a) => <button key={a} className={`text-2xl rounded-lg px-1 ${t.avatar === a ? 'bg-white/25' : ''}`} onClick={() => update(i, { avatar: a })}>{a}</button>)}
                <label className="btn btn-sm cursor-pointer">🖼 Imagen<input type="file" accept="image/*" hidden onChange={(e) => e.target.files?.[0] && uploadAvatar(i, e.target.files[0])} /></label>
              </div>
            </div>
            <div className="mt-3">
              <span className="label">Jugadores ({t.players.length}) · uno por línea</span>
              <textarea
                className="input min-h-40"
                value={t.players.map((p) => p.name).join('\n')}
                onChange={(e) => {
                  const names = e.target.value.split('\n');
                  update(i, { players: names.map((n, k) => ({ id: t.players[k]?.id ?? uid(8), name: n })) });
                }}
                onBlur={() => update(i, { players: t.players.filter((p) => p.name.trim()) })}
              />
            </div>
            {teams.length > 2 && (
              <button className="btn btn-sm btn-bad mt-2" onClick={() => { if (confirm(`¿Eliminar ${t.name}? Sus puntos dejarán de contar.`)) { setTeams(teams.filter((_, j) => j !== i)); setDirty(true); } }}>Eliminar equipo</button>
            )}
          </div>
        ))}
      </div>
      {dirty && <div className="sticky bottom-3 text-center"><button className="btn btn-primary btn-lg shadow-2xl" onClick={async () => { await patch({ teams }); setDirty(false); }}>💾 Guardar cambios</button></div>}
    </div>
  );
}
