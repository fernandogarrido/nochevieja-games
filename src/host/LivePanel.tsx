'use client';
import { useEffect, useState } from 'react';
import type { CardType, HostLive } from '@/lib/types';
import { GAMES } from '@/lib/games-meta';
import { CARD_DEFS, CARD_TYPES } from '@/lib/cards';
import { HOST } from '@/games/client-host';
import { AnimatedNumber } from '@/components/AnimatedNumber';
import { Modal, TeamAvatar, TimerDisplay } from '@/components/ui';
import { useHost } from './context';

const PANELS = [
  ['game', '🎮 Juego'],
  ['program', '🗂️ Escaleta'],
  ['scores', '🏆 Puntos y cartas'],
] as const;
export type PanelKey = (typeof PANELS)[number][0];

/** Mandos del presentador, en pestañas para que quepan en el móvil. */
export function LivePanel({ panel, setPanel }: { panel: PanelKey; setPanel: (p: PanelKey) => void }) {
  const { live } = useHost();
  if (!live) return null;
  return (
    <div className="@container grid gap-3">
      <nav className="flex gap-1 overflow-x-auto sticky top-0 z-10 bg-[#0b0820]/95 backdrop-blur py-1 -mt-1">
        {PANELS.map(([k, label]) => (
          <button key={k} className={`tab whitespace-nowrap ${panel === k ? 'tab-active' : ''}`} onClick={() => setPanel(k)}>{label}</button>
        ))}
      </nav>
      {panel === 'game' && <GameArea live={live} onPickGame={() => setPanel('program')} />}
      {panel === 'program' && (
        <div className="grid gap-3 @2xl:grid-cols-2 items-start">
          <ProgramList live={live} onPlay={() => setPanel('game')} />
          <div className="grid gap-3">
            <ScreenControls live={live} />
            <TimerControls live={live} />
            <AnnouncePanel />
          </div>
        </div>
      )}
      {panel === 'scores' && (
        <div className="grid gap-3 @2xl:grid-cols-2 items-start">
          <QuickScores live={live} />
          <div className="grid gap-3">
            <EffectsPanel live={live} />
            <CardsPanel live={live} />
          </div>
        </div>
      )}
    </div>
  );
}

function ScreenControls({ live }: { live: HostLive }) {
  const { act } = useHost();
  const screens = [
    ['lobby', '🏠 Portada'],
    ['scoreboard', '📊 Clasificación'],
    ['podium', '🏆 Podio final'],
    ['blank', '⬛ Pantalla en negro'],
  ] as const;
  return (
    <div className="card">
      <h3 className="label">¿Qué se ve en el escenario?</h3>
      <div className="grid grid-cols-2 gap-2">
        {screens.map(([s, label]) => (
          <button key={s} className={`btn btn-sm ${live.screen === s ? 'bg-white! text-black!' : ''}`} onClick={() => act({ type: 'goto', screen: s })}>
            {label}
          </button>
        ))}
        {live.game && (
          <button className={`btn btn-sm col-span-2 ${live.screen === 'game' ? 'bg-white! text-black!' : ''}`} onClick={() => act({ type: 'goto', screen: 'game' })}>
            🎮 Volver al juego
          </button>
        )}
      </div>
    </div>
  );
}

function ProgramList({ live, onPlay }: { live: HostLive; onPlay: () => void }) {
  const { act } = useHost();
  const items = live.program.map((p, i) => ({ ...p, i })).filter((p) => p.enabled);
  return (
    <div className="card">
      <h3 className="label">Escaleta</h3>
      <div className="grid gap-2">
        {items.map((p) => {
          const active = live.programIndex === p.i;
          return (
            <div key={p.id} className={`rounded-xl p-2 border ${active ? 'border-amber-400 bg-amber-400/10' : 'border-white/10 bg-white/5'}`}>
              <div className="flex items-center gap-2">
                <span className="text-xl">{GAMES[p.game].icon}</span>
                <span className={`font-semibold text-sm flex-1 ${p.done ? 'line-through text-white/50' : ''}`}>{p.title}</span>
                {p.done && <span title="Jugada">✅</span>}
              </div>
              <div className="flex gap-1 mt-1">
                <button className="btn btn-sm flex-1" onClick={() => { act({ type: 'intro', index: p.i }); onPlay(); }}>🎞️ Presentar</button>
                <button className="btn btn-sm btn-primary flex-1" onClick={() => { act({ type: 'start-game', index: p.i }); onPlay(); }}>▶ Jugar</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GameArea({ live, onPickGame }: { live: HostLive; onPickGame: () => void }) {
  const { act } = useHost();
  const item = live.programIndex !== null ? live.program[live.programIndex] : null;
  if (!item) {
    return (
      <div className="card text-center py-12">
        <div className="text-6xl mb-3">🎬</div>
        <h2 className="h-section">¡Todo listo!</h2>
        <p className="text-white/60 max-w-md mx-auto mt-2">
          Elige una prueba de la escaleta: «Presentar» muestra la cabecera del juego y «Jugar» lo arranca.
        </p>
        <button className="btn btn-primary mt-4" onClick={onPickGame}>🗂️ Ver la escaleta</button>
      </div>
    );
  }
  const meta = GAMES[item.game];
  const Host = live.game && live.game.itemId === item.id ? HOST[live.game.key] : null;
  return (
    <div className="grid gap-3">
      <div className={`rounded-2xl p-3 bg-gradient-to-r ${meta.gradient} flex flex-wrap items-center gap-2`}>
        <span className="text-3xl">{meta.icon}</span>
        <div className="min-w-0">
          <div className="font-display uppercase text-xl leading-none">{item.title}</div>
          <div className="text-sm text-white/80">{item.points} pts · {item.seconds}s</div>
        </div>
        <div className="ml-auto flex gap-2 flex-wrap">
          {!Host && <button className="btn btn-sm bg-black/30" onClick={() => act({ type: 'start-game' })}>▶ Empezar juego</button>}
          {Host && (
            <button
              className="btn btn-sm bg-black/30"
              onClick={() => confirm('¿Reiniciar el juego? Se pierde el estado de esta prueba (los puntos ya dados se mantienen).') && act({ type: 'start-game', restart: true })}
            >
              ↺ Reiniciar
            </button>
          )}
          <button className="btn btn-sm bg-black/40" onClick={() => act({ type: 'end-game' })}>🏁 Terminar y ver marcador</button>
        </div>
      </div>
      {Host && live.gameState ? <Host state={live.gameState} live={live} /> : <div className="card text-center text-white/60 py-10">El escenario muestra la presentación. Pulsa «Empezar juego» cuando estéis listos.</div>}
    </div>
  );
}

function TimerControls({ live }: { live: HostLive }) {
  const { act, now } = useHost();
  const [secs, setSecs] = useState(60);
  return (
    <div className="card">
      <h3 className="label">Temporizador general</h3>
      <div className="flex items-center justify-between">
        <TimerDisplay timer={live.timer} now={now} />
        <div className="flex gap-1">
          {live.timer.running ? (
            <button className="btn btn-sm btn-warn" onClick={() => act({ type: 'timer', op: 'pause' })}>⏸</button>
          ) : (
            <button className="btn btn-sm btn-ok" onClick={() => act({ type: 'timer', op: 'start' })}>▶</button>
          )}
          <button className="btn btn-sm" onClick={() => act({ type: 'timer', op: 'reset' })} title="Reiniciar">↺</button>
          <button className="btn btn-sm" onClick={() => act({ type: 'timer', op: 'add', seconds: 10 })}>+10</button>
        </div>
      </div>
      <div className="flex gap-1 mt-2">
        <input className="input py-1!" type="number" min={5} value={secs} onChange={(e) => setSecs(Number(e.target.value))} aria-label="Segundos" />
        <button className="btn btn-sm" onClick={() => act({ type: 'timer', op: 'set', seconds: secs, label: live.timer.label })}>Fijar</button>
      </div>
    </div>
  );
}

function QuickScores({ live }: { live: HostLive }) {
  const { act } = useHost();
  const [custom, setCustom] = useState<{ teamId: string } | null>(null);
  return (
    <div className="card">
      <h3 className="label">Puntos rápidos</h3>
      <div className="grid gap-2">
        {live.teams.map((t) => (
          <div key={t.id} className="flex items-center gap-2">
            <TeamAvatar team={t} size={28} />
            <span className="text-sm font-semibold truncate flex-1">{t.name}</span>
            <span className="font-display text-xl w-10 text-right"><AnimatedNumber value={live.totals.find((x) => x.teamId === t.id)?.total ?? 0} /></span>
            <button className="btn btn-sm px-2!" onClick={() => act({ type: 'score', teamId: t.id, points: -1, reason: 'Penalización', kind: 'penalty' })}>−1</button>
            <button className="btn btn-sm px-2!" onClick={() => act({ type: 'score', teamId: t.id, points: 1, reason: 'Bonificación', kind: 'bonus' })}>+1</button>
            <button className="btn btn-sm px-2!" onClick={() => setCustom({ teamId: t.id })}>±</button>
          </div>
        ))}
      </div>
      <CustomScore open={!!custom} teamId={custom?.teamId ?? ''} onClose={() => setCustom(null)} />
    </div>
  );
}

function CustomScore({ open, teamId, onClose }: { open: boolean; teamId: string; onClose: () => void }) {
  const { act, live } = useHost();
  const [points, setPoints] = useState(5);
  const [reason, setReason] = useState('');
  const team = live?.teams.find((t) => t.id === teamId);
  return (
    <Modal open={open} onClose={onClose} title={`Puntos · ${team?.name ?? ''}`}>
      <div className="grid gap-3">
        <div className="flex gap-2 flex-wrap">
          {[-10, -5, -3, 3, 5, 10, 20].map((p) => (
            <button key={p} className={`btn btn-sm ${points === p ? 'bg-white! text-black!' : ''}`} onClick={() => setPoints(p)}>{p > 0 ? '+' : ''}{p}</button>
          ))}
        </div>
        <input className="input" type="number" value={points} onChange={(e) => setPoints(Number(e.target.value))} aria-label="Puntos" />
        <input className="input" placeholder="Motivo (opcional): «por cantar fatal»" value={reason} onChange={(e) => setReason(e.target.value)} />
        <button
          className="btn btn-primary"
          disabled={!points}
          onClick={async () => {
            await act({ type: 'score', teamId, points, reason, kind: points > 0 ? 'bonus' : 'penalty' });
            setReason('');
            onClose();
          }}
        >
          {points > 0 ? 'Dar bonificación' : 'Aplicar penalización'}
        </button>
      </div>
    </Modal>
  );
}

function EffectsPanel({ live }: { live: HostLive }) {
  const { act } = useHost();
  if (!live.effects.length) return null;
  return (
    <div className="card border-amber-400/40!">
      <h3 className="label">Efectos activos</h3>
      <div className="grid gap-2">
        {live.effects.map((e) => {
          const t = live.teams.find((x) => x.id === e.teamId);
          return (
            <div key={e.id} className="rounded-xl bg-white/5 p-2 text-sm">
              <div className="font-semibold">{e.type === 'doble' ? '✖️2 Doble puntos' : `🎲 Apuesta de ${e.amount}`} · {t?.name}</div>
              <div className="flex gap-1 mt-1">
                {e.type === 'apuesta' ? (
                  <>
                    <button className="btn btn-sm btn-ok flex-1" onClick={() => act({ type: 'bet-resolve', effectId: e.id, won: true })}>Ganada (+{(e.amount ?? 0) * 2})</button>
                    <button className="btn btn-sm btn-bad flex-1" onClick={() => act({ type: 'bet-resolve', effectId: e.id, won: false })}>Perdida (−{e.amount})</button>
                  </>
                ) : (
                  <button className="btn btn-sm flex-1" onClick={() => act({ type: 'effect-remove', id: e.id })}>Quitar efecto</button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CardsPanel({ live }: { live: HostLive }) {
  const { act } = useHost();
  const [use, setUse] = useState<{ teamId: string; cardId: string; type: CardType } | null>(null);
  const [give, setGive] = useState<string | null>(null);
  return (
    <div className="card">
      <h3 className="label">Cartas especiales</h3>
      <div className="grid gap-2">
        {live.teams.map((t) => {
          const cards = (live.cardsFull[t.id] ?? []).filter((c) => !c.used);
          return (
            <div key={t.id} className="rounded-xl bg-white/5 p-2">
              <div className="flex items-center gap-2 text-sm">
                <TeamAvatar team={t} size={22} />
                <span className="font-semibold flex-1 truncate">{t.name}</span>
                <button className="btn btn-sm" onClick={() => act({ type: 'card-give', teamId: t.id })} title="Carta aleatoria">🎴 Azar</button>
                <button className="btn btn-sm" onClick={() => setGive(t.id)} title="Elegir carta">+</button>
              </div>
              {cards.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1">
                  {cards.map((c) => (
                    <button key={c.id} className="chip hover:bg-white/30" style={{ background: `${CARD_DEFS[c.type].color}44` }} onClick={() => setUse({ teamId: t.id, cardId: c.id, type: c.type })} title="Usar carta">
                      {CARD_DEFS[c.type].icon} {CARD_DEFS[c.type].name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Modal open={!!give} onClose={() => setGive(null)} title="Dar carta">
        <div className="grid gap-2">
          {CARD_TYPES.map((type) => (
            <button key={type} className="btn justify-start! text-left" onClick={async () => { await act({ type: 'card-give', teamId: give, cardType: type }); setGive(null); }}>
              <span className="text-2xl">{CARD_DEFS[type].icon}</span>
              <span><b>{CARD_DEFS[type].name}</b><br /><span className="text-xs text-white/60 font-normal">{CARD_DEFS[type].description}</span></span>
            </button>
          ))}
        </div>
      </Modal>
      {use && <UseCard use={use} onClose={() => setUse(null)} live={live} />}
    </div>
  );
}

function UseCard({ use, onClose, live }: { use: { teamId: string; cardId: string; type: CardType }; onClose: () => void; live: HostLive }) {
  const { act } = useHost();
  const others = live.teams.filter((t) => t.id !== use.teamId);
  const [target, setTarget] = useState(others[0]?.id ?? '');
  const [amount, setAmount] = useState(5);
  const [note, setNote] = useState('');
  const def = CARD_DEFS[use.type];
  const needsTarget = use.type === 'robo' || use.type === 'sabotaje';
  const needsAmount = use.type === 'robo' || use.type === 'apuesta';
  useEffect(() => setNote(''), [use]);
  return (
    <Modal open onClose={onClose} title={`${def.icon} ${def.name}`}>
      <p className="text-white/70 mb-3">{def.description}</p>
      <div className="grid gap-3">
        {needsTarget && (
          <div className="flex gap-2 flex-wrap">
            {others.map((t) => (
              <button key={t.id} className={`btn btn-sm ${target === t.id ? 'bg-white! text-black!' : ''}`} onClick={() => setTarget(t.id)}>
                {t.avatar} {t.name}
              </button>
            ))}
          </div>
        )}
        {needsAmount && <input className="input" type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} aria-label="Puntos" />}
        {(use.type === 'sabotaje' || use.type === 'comodin' || use.type === 'revancha' || use.type === 'rebote') && (
          <input className="input" placeholder={use.type === 'sabotaje' ? 'Sabotaje (vacío = uno al azar)' : 'Nota para la pantalla (opcional)'} value={note} onChange={(e) => setNote(e.target.value)} />
        )}
        <button
          className="btn btn-primary"
          onClick={async () => {
            const r = await act({ type: 'card-use', teamId: use.teamId, cardId: use.cardId, targetTeamId: target, amount, note });
            if (r) onClose();
          }}
        >
          Usar carta
        </button>
      </div>
    </Modal>
  );
}

function AnnouncePanel() {
  const { act } = useHost();
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const presets = [
    ['¡SILENCIO EN LA SALA!', '🤫'],
    ['¡QUE BEBA EL EQUIPO PERDEDOR!', '🍻'],
    ['¡PAUSA PUBLICITARIA!', '📺'],
    ['¡QUEDAN 10 MINUTOS PARA LAS CAMPANADAS!', '🔔'],
  ];
  return (
    <div className="card">
      <h3 className="label">Rótulo en pantalla</h3>
      <div className="grid gap-2">
        <input className="input" placeholder="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
        <input className="input" placeholder="Subtítulo (opcional)" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} />
        <div className="flex gap-1">
          <button className="btn btn-sm btn-primary flex-1" disabled={!title} onClick={() => act({ type: 'announce', title, subtitle, fx: 'drum' })}>📢 Mostrar</button>
          <button className="btn btn-sm" onClick={() => act({ type: 'announce-clear' })}>Ocultar</button>
        </div>
        <div className="flex flex-wrap gap-1">
          {presets.map(([t, icon]) => (
            <button key={t} className="chip hover:bg-white/25" onClick={() => act({ type: 'announce', title: t, icon, fx: 'whoosh' })}>{icon} {t}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {(['correct', 'wrong', 'drum', 'fanfare', 'buzzer'] as const).map((k) => (
            <button key={k} className="btn btn-sm" onClick={() => act({ type: 'fx', kind: k })}>
              {{ correct: '✅', wrong: '❌', drum: '🥁', fanfare: '🎺', buzzer: '📢' }[k]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
