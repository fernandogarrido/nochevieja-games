'use client';
import { motion } from 'motion/react';
import type { PublicLive } from '@/lib/types';
import { CARD_DEFS } from '@/lib/cards';
import { AnimatedNumber } from './AnimatedNumber';
import { TeamAvatar } from './ui';

export function ranked(live: PublicLive) {
  return live.teams
    .map((t) => ({ team: t, total: live.totals.find((x) => x.teamId === t.id)?.total ?? 0 }))
    .sort((a, b) => b.total - a.total);
}

/** Tira de marcador inferior para la tele */
export function ScoreStrip({ live }: { live: PublicLive }) {
  const rows = ranked(live);
  return (
    <div className="grid gap-[1em]" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0,1fr))` }}>
      {live.teams.map((t) => {
        const total = live.totals.find((x) => x.teamId === t.id)?.total ?? 0;
        const pos = rows.findIndex((r) => r.team.id === t.id);
        const cards = (live.cards[t.id] ?? []).filter((c) => !c.used);
        const doble = live.effects.some((e) => e.type === 'doble' && e.teamId === t.id);
        return (
          <div key={t.id} className="flex items-center gap-[0.6em] rounded-[1em] px-[0.8em] py-[0.4em] glass" style={{ borderColor: t.color, boxShadow: `inset 0 -0.25em 0 ${t.color}` }}>
            <span className="font-display text-[1.4em] text-white/50 w-[1em]">{pos + 1}º</span>
            <TeamAvatar team={t} size={40} />
            <div className="min-w-0">
              <div className="font-bold truncate text-[1.1em]">{t.name}</div>
              <div className="flex gap-[0.2em] text-[0.8em]">
                {cards.map((c, i) => <span key={i} title={CARD_DEFS[c.type].name}>{CARD_DEFS[c.type].icon}</span>)}
                {doble && <span className="chip !py-0 bg-amber-400 text-black">×2</span>}
              </div>
            </div>
            <span className="ml-auto font-display text-[2.4em] leading-none tabular-nums"><AnimatedNumber value={total} /></span>
          </div>
        );
      })}
    </div>
  );
}

/** Clasificación grande */
export function BigScoreboard({ live }: { live: PublicLive }) {
  const rows = ranked(live);
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.total)));
  return (
    <div className="h-full flex flex-col gap-[1.5em] justify-center">
      <h2 className="font-display uppercase text-[4em] text-center glow leading-none">Clasificación</h2>
      <div className="grid gap-[1em] max-w-[85%] w-full mx-auto">
        {rows.map((r, i) => (
          <motion.div key={r.team.id} layout transition={{ type: 'spring', stiffness: 120, damping: 18 }} className="flex items-center gap-[1em]">
            <span className="font-display text-[3em] w-[1.6em] text-right">{i + 1}º</span>
            <TeamAvatar team={r.team} size={70} />
            <div className="flex-1">
              <div className="font-display uppercase text-[1.8em] leading-none mb-1">{r.team.name}</div>
              <div className="h-[1.6em] rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${r.team.color}, #fff8)` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(3, (Math.max(0, r.total) / max) * 100)}%` }}
                  transition={{ duration: 1.2, ease: 'easeOut' }}
                />
              </div>
            </div>
            <span className="font-display text-[4em] w-[2.5em] text-right tabular-nums"><AnimatedNumber value={r.total} /></span>
          </motion.div>
        ))}
      </div>
      {live.recentScores.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 max-w-[85%] mx-auto">
          {live.recentScores.slice().reverse().map((s) => {
            const t = live.teams.find((x) => x.id === s.teamId);
            return (
              <span key={s.id} className="chip !text-[0.95em]" style={{ background: `${t?.color ?? '#fff'}33` }}>
                {t?.name}: <b className={s.points >= 0 ? 'text-emerald-300' : 'text-rose-300'}>{s.points > 0 ? '+' : ''}{s.points}</b> · {s.reason}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
