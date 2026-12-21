'use client';
import { TeamAvatar } from '@/components/ui';
import { SourceBadge, teamById, type TvProps } from '../tv-common';
import type { ChainTest } from './logic';

type V = {
  mode: string; phase: string; idx: number;
  chain: { key: string; name: string; category: string; status: string; teamId: string; winner: string | null; points: number; source: string }[];
  current: (Omit<ChainTest, 'solution'> & { solution: string | null }) | null;
  secretWord: string; wordSolvedBy: string | null;
};

const CAT_LABEL: Record<string, string> = { habilidad: '🎯 Habilidad', velocidad: '⚡ Velocidad', memoria: '🧠 Memoria', interpretacion: '🎭 Interpretación', ingenio: '💡 Ingenio', absurdas: '🤪 Absurda', personalizada: '🕵️ Personalizada', secreta: '🤫 Secreta' };
const STATUS_COLOR: Record<string, string> = { pending: '#ffffff22', active: '#facc15', passed: '#22c55e', failed: '#ef4444', skipped: '#64748b' };

export default function GymkanaTv({ live, view }: TvProps<V>) {
  const c = view.current;
  const team = c && c.teamId !== 'todos' ? teamById(live, c.teamId) : null;
  return (
    <div className="h-full flex flex-col gap-[1em]">
      <div className="flex items-center gap-[1em]">
        <div className="font-display uppercase text-[2em] text-lime-300 -rotate-2 border-[0.12em] border-lime-300 px-3 rounded-lg">Expediente secreto</div>
        <div className="flex gap-[0.3em] flex-wrap">
          {view.chain.map((t, i) => (
            <span key={t.key} className="w-[1.6em] h-[1.6em] rounded-full grid place-items-center text-[0.8em] font-bold text-black" style={{ background: STATUS_COLOR[t.status] }}>
              {i + 1}
            </span>
          ))}
        </div>
      </div>
      {c ? (
        <div key={c.key} className="flex-1 rounded-[1.4em] p-[1.5em] bg-gradient-to-br from-lime-500/20 to-emerald-900/40 border-[0.15em] border-lime-400/50 animate-pop flex flex-col gap-[0.8em] min-h-0">
          <div className="flex items-center gap-2 flex-wrap text-[1.1em]">
            <span className="chip !text-[1em]">{CAT_LABEL[c.category] ?? c.category}</span>
            <span className="chip !text-[1em]">{'★'.repeat(c.difficulty)}{'☆'.repeat(3 - c.difficulty)}</span>
            <span className="chip !text-[1em] bg-amber-400 text-black">{c.points} pts</span>
            <span className="chip !text-[1em]">⏱ {c.seconds}s</span>
            <SourceBadge source={c.source} />
            <span className="ml-auto flex items-center gap-2 font-bold text-[1.2em]">
              {team ? (<><TeamAvatar team={team} size={34} />{team.name}</>) : '👥 Todos los equipos'}
            </span>
          </div>
          <h2 className="font-display uppercase text-[4em] leading-none">{c.name}</h2>
          <p className="text-[2em] leading-snug font-medium flex-1 overflow-hidden">{c.instructions}</p>
          {c.materials && c.materials !== '-' && <div className="text-[1.3em] text-white/70">🧰 Material: {c.materials}</div>}
          {c.solution && <div className="text-[1.6em] rounded-xl bg-white text-black px-4 py-2 animate-pop">🔑 {c.solution}</div>}
          {c.status !== 'active' && (
            <div className={`self-start font-display uppercase text-[2.4em] px-4 rounded-xl ${c.status === 'passed' ? 'bg-emerald-500 text-black' : 'bg-rose-600'}`}>
              {c.status === 'passed' ? `✅ Superada ${c.winner ? '· ' + (teamById(live, c.winner)?.name ?? '') : ''}` : c.status === 'failed' ? '❌ No superada' : '⏭ Saltada'}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 grid place-items-center font-display text-[3em] uppercase">{view.phase === 'finished' ? '🏁 Gymkana completada' : 'Preparando el expediente…'}</div>
      )}
      {view.secretWord && (
        <div className="flex items-center justify-center gap-[0.4em]">
          <span className="text-[1.3em] mr-2">🔐</span>
          {view.secretWord.split('').map((ch, i) =>
            ch === ' ' ? <span key={i} className="w-[1em]" /> : (
              <span key={i} className={`w-[2.2em] h-[2.6em] grid place-items-center rounded-lg font-display text-[1.8em] ${ch === '_' ? 'bg-white/10' : 'bg-amber-400 text-black animate-pop'}`}>{ch === '_' ? '?' : ch}</span>
            ),
          )}
        </div>
      )}
    </div>
  );
}
