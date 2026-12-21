'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useBaseUrl, useLive, useTicker } from '@/lib/useLive';
import { playFx, unlockAudio } from '@/lib/sound';
import { GAMES } from '@/lib/games-meta';
import { timerRemaining } from '@/lib/timer';
import type { PublicLive } from '@/lib/types';
import { TV } from '@/games/client-tv';
import { BigScoreboard, ranked, ScoreStrip } from '@/components/Scoreboard';
import { Logo, Qr, TeamAvatar, TimerDisplay } from '@/components/ui';
import { burst, celebration } from '@/components/confetti';

export default function TvApp({ eventId }: { eventId: string }) {
  const { live, connected, now } = useLive<PublicLive>(eventId, 'tv');
  const [started, setStarted] = useState(false);
  const lastFx = useRef<string | null>(null);
  const lastTick = useRef<number>(-1);
  useTicker(250, true);

  // Efectos de sonido y confeti
  useEffect(() => {
    if (!live?.fx) return;
    if (lastFx.current === null) {
      lastFx.current = live.fx.id; // no reproducir el último efecto al conectar
      return;
    }
    if (live.fx.id === lastFx.current) return;
    lastFx.current = live.fx.id;
    if (live.soundOnTv) playFx(live.fx.kind);
    if (live.fx.kind === 'fanfare') burst(live.teams.map((t) => t.color));
  }, [live?.fx, live?.soundOnTv, live?.teams]);

  // Tic-tac en los últimos 5 segundos del temporizador general
  const rem = live ? timerRemaining(live.timer, now()) : 0;
  useEffect(() => {
    if (!live?.timer.running || !live.soundOnTv) return;
    const s = Math.ceil(rem / 1000);
    if (s <= 5 && s !== lastTick.current) {
      lastTick.current = s;
      playFx(s === 0 ? 'buzzer' : 'tick');
    }
  }, [rem, live?.timer.running, live?.soundOnTv]);

  useEffect(() => {
    if (live?.screen === 'podium') celebration(live.teams.map((t) => t.color), 8);
  }, [live?.screen, live?.teams]);

  const start = () => {
    unlockAudio();
    setStarted(true);
    document.documentElement.requestFullscreen?.().catch(() => {});
  };

  if (!live) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <div className="text-center"><Logo className="text-6xl" /><p className="mt-4 text-white/60 animate-pulse">Conectando con el plató…</p></div>
      </div>
    );
  }

  const item = live.programIndex !== null ? live.program[live.programIndex] : null;
  const meta = item ? GAMES[item.game] : null;
  const Game = live.game ? TV[live.game.key] : null;
  const ann = live.announcement && now() - live.announcement.at < 7000 ? live.announcement : null;
  const showStrip = live.screen === 'game' || live.screen === 'intro' || live.screen === 'lobby';

  return (
    <div className="tv-root relative h-dvh w-full overflow-hidden stars flex flex-col p-[1.5em] gap-[1em] cursor-none" onClick={!started ? start : undefined}>
      {live.screen !== 'blank' && (
        <header className="flex items-center gap-[1em] z-10">
          <Logo className="text-[2em]" />
          <span className="text-white/40 text-[1.2em] truncate">· {live.name}</span>
          {live.screen === 'game' && item && (
            <span className="ml-[1em] chip !text-[1.1em] bg-white/15">{meta?.icon} {item.title}</span>
          )}
          <div className="ml-auto flex items-center gap-[1em]">
            {live.screen === 'game' && live.timer.durationMs > 0 && live.game?.key !== 'rosco' && live.game?.key !== 'mimica' && (
              <TimerDisplay timer={live.timer} now={now} big />
            )}
            <span className={`w-3 h-3 rounded-full ${connected ? 'bg-emerald-400' : 'bg-rose-500 animate-pulse'}`} title={connected ? 'Conectado' : 'Reconectando'} />
          </div>
        </header>
      )}

      <main className="flex-1 min-h-0 relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${live.screen}-${live.programIndex}`}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
            animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, scale: 1.04, filter: 'blur(8px)' }}
            transition={{ duration: 0.45 }}
          >
            {live.screen === 'lobby' && <Lobby live={live} />}
            {live.screen === 'intro' && item && meta && <Intro live={live} />}
            {live.screen === 'game' && Game && live.game && <Game live={live} view={live.game.view} now={now} />}
            {live.screen === 'scoreboard' && <BigScoreboard live={live} />}
            {live.screen === 'podium' && <Podium live={live} />}
            {live.screen === 'blank' && <div className="h-full grid place-items-center opacity-20"><Logo className="text-[5em]" /></div>}
          </motion.div>
        </AnimatePresence>
      </main>

      {showStrip && <footer className="z-10"><ScoreStrip live={live} /></footer>}

      <AnimatePresence>
        {ann && (
          <motion.div
            key={ann.id}
            className="absolute inset-0 z-40 grid place-items-center bg-black/60 backdrop-blur-sm"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          >
            <motion.div
              initial={{ scale: 0.3, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 200, damping: 12 }}
              className="text-center rounded-[2em] px-[3em] py-[2em] border-[0.25em] max-w-[85%]"
              style={{ borderColor: ann.color, background: `radial-gradient(circle, ${ann.color}55, #07051aee)` , boxShadow: `0 0 80px ${ann.color}` }}
            >
              <div className="text-[5em]">{ann.icon}</div>
              <div className="font-display uppercase text-[4.5em] leading-none glow">{ann.title}</div>
              {ann.subtitle && <div className="text-[2em] mt-[0.4em] font-semibold">{ann.subtitle}</div>}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {!started && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-black/80 cursor-pointer">
          <div className="text-center animate-pop">
            <div className="text-[6em]">📺</div>
            <div className="font-display uppercase text-[3em]">Pulsa para empezar</div>
            <p className="text-[1.3em] text-white/60">Activa el sonido y la pantalla completa (o pulsa F11)</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Lobby({ live }: { live: PublicLive }) {
  const base = useBaseUrl();
  return (
    <div className="h-full grid grid-cols-[1.4fr_1fr] gap-[2em] items-center">
      <div className="text-center">
        <div className="text-[1.6em] uppercase tracking-[0.4em] text-white/60">Bienvenidos a</div>
        <Logo className="text-[7em] animate-float" />
        <div className="font-display uppercase text-[2.6em] text-amber-300 mt-2">{live.name}</div>
        <div className="mt-[1.5em] grid gap-[1em]" style={{ gridTemplateColumns: `repeat(${live.teams.length}, minmax(0,1fr))` }}>
          {live.teams.map((t, i) => (
            <motion.div key={t.id} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 + i * 0.15 }}
              className="rounded-[1em] p-[0.8em] border-[0.15em] bg-white/5" style={{ borderColor: t.color }}>
              <TeamAvatar team={t} size={70} className="mx-auto" />
              <div className="font-display uppercase text-[1.6em] mt-1">{t.name}</div>
              <div className="text-[0.95em] text-white/60 leading-snug">{t.players.map((p) => p.name).join(' · ')}</div>
            </motion.div>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-center gap-[1em] text-center">
        {base && <Qr url={`${base}/c/${live.code}`} size={260} />}
        <div className="font-display uppercase text-[2em]">🤫 Envía tus secretos</div>
        <div className="text-[1.2em] text-white/70">Anécdotas, frases míticas, fotos… anónimo</div>
        <div className="text-[1.6em] font-mono bg-white/10 rounded-xl px-4 py-1">Código: <b className="text-amber-300">{live.code}</b></div>
      </div>
    </div>
  );
}

function Intro({ live }: { live: PublicLive }) {
  const item = live.program[live.programIndex!];
  const meta = GAMES[item.game];
  const n = live.program.filter((p) => p.enabled).findIndex((p) => p.id === item.id) + 1;
  return (
    <div className={`h-full rounded-[2em] bg-gradient-to-br ${meta.gradient} p-[3em] flex flex-col justify-center items-center text-center relative overflow-hidden`}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,#ffffff33,transparent_60%)]" />
      <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 10 }} className="text-[9em] leading-none">
        {meta.icon}
      </motion.div>
      <motion.div initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-[1.6em] uppercase tracking-[0.4em] text-white/80 mt-[0.5em]">
        Prueba {n > 0 ? n : ''}
      </motion.div>
      <motion.h1 initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.45, type: 'spring' }} className="font-display uppercase text-[6em] leading-none drop-shadow-[0_6px_0_rgba(0,0,0,.35)]">
        {item.title}
      </motion.h1>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} className="text-[2em] font-semibold mt-[0.3em]">{meta.tagline}</motion.p>
      <div className="mt-[1.5em] grid grid-cols-2 gap-[0.8em] max-w-[70%] text-left">
        {meta.rules.map((r, i) => (
          <motion.div key={r} initial={{ x: i % 2 ? 40 : -40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.9 + i * 0.15 }} className="rounded-xl bg-black/25 px-4 py-2 text-[1.3em]">
            ✦ {r}
          </motion.div>
        ))}
      </div>
      <div className="mt-[1.2em] chip !text-[1.3em] bg-black/30">🏅 {item.points} {item.points === 1 ? 'punto' : 'puntos'} por acierto</div>
    </div>
  );
}

function Podium({ live }: { live: PublicLive }) {
  const rows = ranked(live);
  const winner = rows[0];
  const tie = rows.length > 1 && rows[0].total === rows[1].total;
  const order = [rows[1], rows[0], rows[2]].filter(Boolean);
  const heights: Record<number, string> = { 0: '60%', 1: '42%', 2: '30%' };
  return (
    <div className="h-full flex flex-col items-center">
      <motion.div initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-center">
        <div className="text-[1.8em] uppercase tracking-[0.5em] text-white/70">{tie ? '¡Empate en cabeza!' : 'Campeones de Nochevieja'}</div>
        <div className="font-display uppercase text-[6em] leading-none text-shine glow">{tie ? 'Hay que desempatar' : winner?.team.name}</div>
      </motion.div>
      <div className="flex-1 w-[80%] flex items-end justify-center gap-[2em]">
        {order.map((r) => {
          const pos = rows.indexOf(r);
          return (
            <div key={r.team.id} className="flex-1 flex flex-col items-center justify-end h-full">
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 1.2 + (2 - pos) * 0.5, type: 'spring' }} className="text-center mb-2">
                {pos === 0 && <div className="text-[4em] animate-float">👑</div>}
                <TeamAvatar team={r.team} size={pos === 0 ? 120 : 90} className="mx-auto" />
                <div className="font-display uppercase text-[2em]">{r.team.name}</div>
                <div className="font-display text-[3em] text-amber-300 leading-none">{r.total}</div>
              </motion.div>
              <motion.div
                initial={{ height: 0 }} animate={{ height: heights[pos] }} transition={{ delay: 0.6 + (2 - pos) * 0.5, duration: 0.8, ease: 'easeOut' }}
                className="w-full rounded-t-[1em] grid place-items-start justify-center pt-[0.5em] font-display text-[5em]"
                style={{ background: `linear-gradient(180deg, ${r.team.color}, ${r.team.color}55)` }}
              >
                {pos + 1}
              </motion.div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
