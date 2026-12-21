'use client';
import { useRef, useState } from 'react';
import { useHost, type GameHostProps } from '@/host/context';
import { WORD_CATEGORIES } from '@/lib/seeds';
import { TimerDisplay } from '@/components/ui';
import { PoolButton, Section } from '../host-common';
import type { MimicaMode, MimicaState } from './logic';
import { StrokesCanvas } from './Tv';

const MODES: [MimicaMode, string][] = [['mimica', '🤐 Mímica'], ['tabu', '🚫 Tabú'], ['dibujar', '✏️ Dibujar'], ['explicar', '🗣️ Explicar']];
const PEN_COLORS = ['#111111', '#ef4444', '#2563eb', '#16a34a', '#f59e0b'];

function DrawPad({ onStroke, onClear }: { onStroke: (s: { c: string; w: number; p: number[] }) => void; onClear: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pts = useRef<number[]>([]);
  const drawing = useRef(false);
  const [color, setColor] = useState(PEN_COLORS[0]);
  const [width, setWidth] = useState(6);
  const pos = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const ctx = () => {
    const c = ref.current!;
    if (c.width !== c.clientWidth) { c.width = c.clientWidth; c.height = c.clientHeight; }
    const g = c.getContext('2d')!;
    g.lineCap = g.lineJoin = 'round';
    return g;
  };
  return (
    <div className="grid gap-2">
      <div className="relative aspect-video rounded-xl overflow-hidden bg-white touch-none">
        <canvas
          ref={ref}
          className="absolute inset-0 w-full h-full"
          onPointerDown={(e) => {
            drawing.current = true;
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            pts.current = pos(e);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const [x, y] = pos(e);
            const g = ctx();
            const c = ref.current!;
            const n = pts.current.length;
            g.strokeStyle = color;
            g.lineWidth = width * (c.width / 800);
            g.beginPath();
            g.moveTo(pts.current[n - 2] * c.width, pts.current[n - 1] * c.height);
            g.lineTo(x * c.width, y * c.height);
            g.stroke();
            pts.current.push(x, y);
          }}
          onPointerUp={() => {
            drawing.current = false;
            if (pts.current.length) onStroke({ c: color, w: width, p: pts.current.map((v) => Math.round(v * 1000) / 1000) });
            pts.current = [];
          }}
        />
      </div>
      <div className="flex gap-1 items-center">
        {PEN_COLORS.map((c) => <button key={c} aria-label={`Color ${c}`} className={`w-7 h-7 rounded-full border-2 ${color === c ? 'border-white' : 'border-transparent'}`} style={{ background: c }} onClick={() => setColor(c)} />)}
        <input type="range" min={2} max={24} value={width} onChange={(e) => setWidth(Number(e.target.value))} aria-label="Grosor" />
        <button className="btn btn-sm ml-auto" onClick={() => { const c = ref.current!; ctx().clearRect(0, 0, c.width, c.height); onClear(); }}>🧽 Borrar</button>
      </div>
    </div>
  );
}

export default function MimicaHost({ state: s, live }: GameHostProps<MimicaState>) {
  const { gameAct, now } = useHost();
  const team = live.teams.find((t) => t.id === s.turnTeam);
  const turnLog = s.turnLog.filter((l) => l.teamId === s.turnTeam);
  return (
    <div className="grid gap-3">
      <Section title="Configuración">
        <div className="flex gap-1 flex-wrap mb-2">
          {MODES.map(([k, l]) => <button key={k} className={`btn btn-sm ${s.mode === k ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'config', mode: k })}>{l}</button>)}
        </div>
        <div className="flex gap-1 flex-wrap mb-2">
          {WORD_CATEGORIES.map((c) => (
            <button key={c} className={`chip py-1! ${s.categories.includes(c) ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'config', categories: s.categories.includes(c) ? s.categories.filter((x) => x !== c) : [...s.categories, c] })}>{c}</button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <label><span className="label">Dificultad</span>
            <select className="input" value={s.difficulty} onChange={(e) => gameAct({ type: 'config', difficulty: Number(e.target.value) })}>
              <option value={0}>Todas</option><option value={1}>Fácil</option><option value={2}>Media</option><option value={3}>Difícil</option>
            </select>
          </label>
          <label><span className="label">Segundos/turno</span><input className="input" type="number" defaultValue={s.roundSeconds} onBlur={(e) => gameAct({ type: 'config', roundSeconds: Number(e.target.value) })} /></label>
          <label><span className="label">Penalización tabú</span><input className="input" type="number" defaultValue={s.foulPenalty} onBlur={(e) => gameAct({ type: 'config', foulPenalty: Number(e.target.value) })} /></label>
        </div>
      </Section>
      <Section title="Turno" right={<TimerDisplay timer={live.timer} now={now} />}>
        <div className="flex gap-2 flex-wrap mb-3">
          {live.teams.map((t) => <button key={t.id} className={`btn btn-sm ${s.turnTeam === t.id ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'config', teamId: t.id })}>{t.avatar} {t.name}</button>)}
        </div>
        {s.phase !== 'running' ? (
          <button className="btn btn-primary btn-lg w-full" onClick={() => gameAct({ type: 'start-turn', teamId: s.turnTeam })}>🎭 Empezar turno de {team?.name}</button>
        ) : (
          <div className="grid gap-3">
            {s.card && (
              <div className="rounded-2xl bg-white text-black p-4 text-center">
                <div className="text-xs uppercase tracking-widest text-black/60">{s.card.category} {s.card.source === 'secreta' && '· 🤫 secreta'}</div>
                <div className="font-display uppercase text-4xl">{s.card.word}</div>
                {(s.mode === 'tabu' || s.mode === 'explicar') && s.card.taboo.length > 0 && (
                  <div className="flex gap-1 justify-center flex-wrap mt-2">{s.card.taboo.map((w) => <span key={w} className="chip bg-rose-600! text-white">🚫 {w}</span>)}</div>
                )}
                <div className="text-xs text-black/50 mt-1">Enseña esta tarjeta solo a quien explica (y a un vigilante rival en Tabú)</div>
              </div>
            )}
            <div className="grid grid-cols-3 gap-2">
              <button className="btn btn-ok btn-lg" onClick={() => gameAct({ type: 'hit' })}>✅ Acierto</button>
              <button className="btn btn-lg" onClick={() => gameAct({ type: 'skip' })}>⏭ Pasar</button>
              <button className="btn btn-bad btn-lg" onClick={() => gameAct({ type: 'foul' })}>🚫 Falta</button>
            </div>
            <div className="flex gap-2 flex-wrap">
              <PoolButton count={live.contributionPools.mimica} label="Anécdota secreta" onClick={() => gameAct({ type: 'secret-card' })} />
              <button className="btn btn-sm ml-auto" onClick={() => gameAct({ type: 'end-turn' })}>⏹ Fin del turno</button>
            </div>
            {s.mode === 'dibujar' && (
              <div>
                <p className="text-sm text-white/60 mb-1">Dibuja aquí (o en una tablet con este panel abierto): se ve en la TV al instante.</p>
                <DrawPad onStroke={(st) => gameAct({ type: 'stroke', stroke: st })} onClear={() => gameAct({ type: 'clear' })} />
                <div className="mt-2 h-24 opacity-60"><StrokesCanvas strokes={s.strokes} /></div>
              </div>
            )}
          </div>
        )}
        {turnLog.length > 0 && (
          <div className="flex gap-1 flex-wrap mt-3 text-sm">
            {turnLog.slice(-15).map((l, i) => <span key={i} className={`chip ${l.result === 'ok' ? 'bg-emerald-600/50' : l.result === 'foul' ? 'bg-rose-600/50' : ''}`}>{l.word}</span>)}
          </div>
        )}
      </Section>
    </div>
  );
}
