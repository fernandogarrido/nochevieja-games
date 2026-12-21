'use client';
import { useEffect, useState } from 'react';
import type { PublicLive } from '@/lib/types';
import { GAMES } from '@/lib/games-meta';
import { api } from '@/lib/api';
import { useLive } from '@/lib/useLive';
import { ranked } from '@/components/Scoreboard';
import { toast } from '@/components/Toaster';
import { Logo, TeamAvatar, TimerDisplay } from '@/components/ui';
import { AnimatedNumber } from '@/components/AnimatedNumber';

type Info = { eventId: string; name: string; players: { id: string; name: string; teamId: string }[] };

export default function PlayApp({ code }: { code: string }) {
  const [info, setInfo] = useState<Info | null>(null);
  const [err, setErr] = useState('');
  const [me, setMe] = useState<string | null>(null);
  const [voted, setVoted] = useState<Record<number, string>>({});
  const { live, connected, now } = useLive<PublicLive>(info?.eventId ?? null, 'tv');

  useEffect(() => {
    api<Info>(`/api/p/${code}`).then(setInfo).catch((e) => setErr(e.message));
    setMe(localStorage.getItem(`ng-me-${code}`));
  }, [code]);

  if (err) return <div className="min-h-dvh grid place-items-center text-xl p-6 text-center">😕 {err}</div>;
  if (!info) return <div className="min-h-dvh grid place-items-center animate-pulse">Cargando…</div>;

  const myPlayer = info.players.find((p) => p.id === me);
  if (!myPlayer) {
    return (
      <div className="min-h-dvh max-w-md mx-auto p-4">
        <Logo className="text-4xl text-center" />
        <h1 className="font-display uppercase text-2xl text-center mt-4">¿Quién eres?</h1>
        <div className="grid grid-cols-2 gap-2 mt-4">
          {info.players.map((p) => (
            <button key={p.id} className="btn py-3" onClick={() => { localStorage.setItem(`ng-me-${code}`, p.id); setMe(p.id); }}>{p.name}</button>
          ))}
        </div>
        {info.players.length === 0 && <p className="text-center text-white/60 mt-4">El presentador aún no ha añadido jugadores.</p>}
      </div>
    );
  }

  const juicio = live?.screen === 'game' && live.game?.key === 'juicio' ? (live.game.view as { round: number; votingOpen: boolean; options: string[]; accusation: { text: string } | null; voteCount: number }) : null;
  const item = live && live.programIndex !== null ? live.program[live.programIndex] : null;
  const myTeam = live?.teams.find((t) => t.id === myPlayer.teamId);

  return (
    <div className="min-h-dvh max-w-md mx-auto p-4 pb-16 grid gap-4 content-start">
      <header className="flex items-center gap-2">
        <Logo className="text-2xl" />
        <span className={`ml-auto w-2.5 h-2.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`} />
      </header>
      <div className="card flex items-center gap-3">
        {myTeam && <TeamAvatar team={myTeam} size={44} />}
        <div className="flex-1">
          <div className="font-bold">{myPlayer.name}</div>
          <div className="text-sm text-white/60">{myTeam?.name}</div>
        </div>
        <button className="btn btn-sm" onClick={() => { localStorage.removeItem(`ng-me-${code}`); setMe(null); }}>Cambiar</button>
      </div>

      {juicio?.votingOpen && juicio.accusation && (
        <div className="card border-amber-400! animate-pop">
          <div className="label">⚖️ Votación del Juicio</div>
          <p className="text-lg font-bold mb-3">{juicio.accusation.text}</p>
          <div className="grid grid-cols-2 gap-2">
            {juicio.options.map((o) => (
              <button
                key={o}
                className={`btn py-3 ${voted[juicio.round] === o ? 'bg-amber-400! text-black!' : ''}`}
                onClick={async () => {
                  try {
                    await api(`/api/p/${code}/vote`, { body: { voterId: myPlayer.id, name: o } });
                    setVoted({ ...voted, [juicio.round]: o });
                    toast(`Has votado a ${o}`, 'ok');
                  } catch (e) { toast((e as Error).message, 'error'); }
                }}
              >
                {o}
              </button>
            ))}
          </div>
          <p className="text-xs text-white/50 mt-2">Puedes cambiar tu voto hasta que se cierre. Votos: {juicio.voteCount}</p>
        </div>
      )}

      {live && (
        <>
          {item && (
            <div className="card flex items-center gap-3">
              <span className="text-3xl">{GAMES[item.game].icon}</span>
              <div className="flex-1"><div className="label mb-0!">Ahora</div><div className="font-bold">{item.title}</div></div>
              {live.timer.running && <TimerDisplay timer={live.timer} now={now} />}
            </div>
          )}
          <div className="card">
            <div className="label">Clasificación</div>
            <div className="grid gap-2">
              {ranked(live).map((r, i) => (
                <div key={r.team.id} className="flex items-center gap-2">
                  <span className="font-display text-xl w-6">{i + 1}º</span>
                  <TeamAvatar team={r.team} size={32} />
                  <span className="flex-1 font-semibold truncate">{r.team.name}</span>
                  <span className="font-display text-3xl"><AnimatedNumber value={r.total} /></span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      <a className="btn" href={`/c/${code}`}>🤫 Enviar más secretos</a>
    </div>
  );
}
