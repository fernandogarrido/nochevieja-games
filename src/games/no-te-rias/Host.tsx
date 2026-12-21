'use client';
import { useState } from 'react';
import { useHost, type GameHostProps } from '@/host/context';
import { useTicker } from '@/lib/useLive';
import { formatClock } from '@/lib/timer';
import { TeamAvatar } from '@/components/ui';
import { Section } from '../host-common';
import type { NTRState } from './logic';
import { ClipPlayer, effectivePlayback } from './Tv';

export default function NoTeRiasHost({ state: s, live }: GameHostProps<NTRState>) {
  const { gameAct, ev, now } = useHost();
  const [mode, setMode] = useState<NTRState['mode']>(s.mode);
  const [water, setWater] = useState(s.water);
  const [teamIds, setTeamIds] = useState<string[]>(s.teamIds);
  const [clip, setClip] = useState(s.clipSeconds);
  const [newName, setNewName] = useState('');
  const [newTeam, setNewTeam] = useState(live.teams[0]?.id ?? '');
  useTicker(500, s.playback.status === 'playing' || s.playback.status === 'countdown');
  const videos = ev.content.videos.filter((v) => v.enabled);

  if (s.phase === 'setup') {
    return (
      <Section title="Preparar la ronda">
        <div className="grid gap-3">
          <div className="flex gap-2 flex-wrap">
            {([['todos', '⚔️ Los 3 equipos a la vez'], ['equipo', '👥 Un equipo'], ['individual', '🙋 Participantes sueltos']] as const).map(([k, l]) => (
              <button key={k} className={`btn ${mode === k ? 'bg-white! text-black!' : ''}`} onClick={() => setMode(k)}>{l}</button>
            ))}
          </div>
          {mode !== 'todos' && (
            <div className="flex gap-2 flex-wrap">
              {live.teams.map((t) => (
                <button key={t.id} className={`btn btn-sm ${teamIds.includes(t.id) ? 'bg-white! text-black!' : ''}`} onClick={() => setTeamIds(mode === 'equipo' ? [t.id] : teamIds.includes(t.id) ? teamIds.filter((x) => x !== t.id) : [...teamIds, t.id])}>
                  {t.avatar} {t.name}
                </button>
              ))}
            </div>
          )}
          <div className="flex gap-3 flex-wrap items-end">
            <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={water} onChange={(e) => setWater(e.target.checked)} className="w-5 h-5" /> 💧 Con agua en la boca</label>
            <label><span className="label">Duración máx. por clip (s)</span><input className="input w-28" type="number" value={clip} onChange={(e) => setClip(Number(e.target.value))} /></label>
          </div>
          <p className="text-xs text-white/50">Variante sin agua: quien sonría, pierde. En «participantes sueltos» podrás quitar a quien no juegue en la siguiente pantalla.</p>
          {videos.length === 0 && <p className="text-amber-300">⚠️ La biblioteca de vídeos está vacía: añade clips en Contenido → Vídeos.</p>}
          <button className="btn btn-primary btn-lg" onClick={() => gameAct({ type: 'setup', mode, water, teamIds, clipSeconds: clip })}>😐 Empezar ronda</button>
        </div>
      </Section>
    );
  }

  const eff = effectivePlayback(s.playback, now());
  const alive = s.participants.filter((p) => !p.out);
  return (
    <div className="grid gap-3">
      <Section title={`Ronda ${s.round} · ${s.water ? 'con agua' : 'sin agua'}`} right={<button className="btn btn-sm" onClick={() => gameAct({ type: 'new-round' })}>Nueva ronda</button>}>
        <div className="grid md:grid-cols-[1fr_260px] gap-3">
          <div className="grid gap-2">
            <div className="aspect-video">
              {s.current ? <ClipPlayer clip={s.current} playback={s.playback} limitSec={Math.min(s.clipSeconds, s.current.seconds || s.clipSeconds)} now={now} muted /> : <div className="w-full h-full grid place-items-center rounded-xl bg-white/5 text-white/50">Sin vídeo</div>}
            </div>
            <div className="flex gap-2 flex-wrap items-center">
              <button className="btn" onClick={() => gameAct({ type: 'random-video' })}>🎲 Vídeo al azar</button>
              <button className="btn btn-primary" disabled={!s.current} onClick={() => gameAct({ type: 'play' })}>▶ 3·2·1 Reproducir</button>
              {s.playback.status === 'paused' ? (
                <button className="btn btn-ok" onClick={() => gameAct({ type: 'resume' })}>⏯ Continuar</button>
              ) : (
                <button className="btn btn-warn" disabled={eff.status !== 'playing' && s.playback.status !== 'countdown'} onClick={() => gameAct({ type: 'pause' })}>⏸ Pausa</button>
              )}
              <button className="btn" onClick={() => gameAct({ type: 'stop' })}>⏹ Parar</button>
              <button className="btn" onClick={() => gameAct({ type: 'random-video', autoplay: true })}>⏭ Siguiente</button>
              <span className="ml-auto font-display text-2xl">{formatClock(eff.elapsedMs)}</span>
            </div>
            <select className="input" value={s.current?.videoId ?? ''} onChange={(e) => e.target.value && gameAct({ type: 'select-video', videoId: e.target.value })}>
              <option value="">— Elegir vídeo de la biblioteca ({videos.length}) —</option>
              {videos.map((v) => <option key={v.id} value={v.id}>{s.played.includes(v.id) ? '✓ ' : ''}{v.title} ({v.seconds}s){v.tags ? ` · ${v.tags}` : ''}</option>)}
            </select>
          </div>
          <div className="grid gap-1 content-start">
            <div className="text-sm text-white/60">En pie: <b className="text-white">{alive.length}</b> / {s.participants.length}. Pulsa a quien se ría.</div>
            {s.participants.map((p) => {
              const t = live.teams.find((x) => x.id === p.teamId);
              return (
                <div key={p.key} className="flex gap-1">
                  <button className={`btn btn-sm flex-1 justify-start! ${p.out ? 'bg-rose-700! line-through' : ''}`} onClick={() => gameAct({ type: 'lose', key: p.key })}>
                    {t && <TeamAvatar team={t} size={18} />} {p.name} {p.out ? '😂' : '😐'}
                  </button>
                  <button className="btn btn-sm px-2!" title="Quitar" onClick={() => gameAct({ type: 'remove-participant', key: p.key })}>✕</button>
                </div>
              );
            })}
            <form className="flex gap-1 mt-1" onSubmit={(e) => { e.preventDefault(); if (newName) void gameAct({ type: 'add-participant', teamId: newTeam, name: newName }).then(() => setNewName('')); }}>
              <select className="input py-1! w-20" value={newTeam} onChange={(e) => setNewTeam(e.target.value)}>{live.teams.map((t) => <option key={t.id} value={t.id}>{t.avatar}</option>)}</select>
              <input className="input py-1!" placeholder="Añadir" value={newName} onChange={(e) => setNewName(e.target.value)} />
            </form>
            <button className="btn btn-primary mt-2" disabled={s.awarded} onClick={() => gameAct({ type: 'award' })}>🏅 Dar puntos a supervivientes</button>
          </div>
        </div>
      </Section>
      {s.losers.length > 0 && (
        <Section title="Registro de risas">
          <ul className="text-sm grid gap-1">
            {s.losers.map((l, i) => <li key={i}>😂 <b>{l.name}</b> ({live.teams.find((t) => t.id === l.teamId)?.name}) con «{l.video || '—'}»</li>)}
          </ul>
        </Section>
      )}
    </div>
  );
}
