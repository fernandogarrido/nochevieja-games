'use client';
import { useHost, type GameHostProps } from '@/host/context';
import { Answer, PoolButton, Section, TeamPickers } from '../host-common';
import type { QEMode, QEState } from './logic';

const MODES: [QEMode, string][] = [['quien', '¿Quién es?'], ['edad', '¿Qué edad tenía?'], ['ano', '¿De qué año?'], ['parte', 'Trozo de imagen'], ['anecdota', 'Relacionar con anécdota']];

export default function QuienEsHost({ state: s, live }: GameHostProps<QEState>) {
  const { gameAct, ev } = useHost();
  const photos = ev.content.photos;
  const p = s.photo;
  return (
    <div className="grid gap-3">
      <Section
        title={`Foto #${s.round}`}
        right={
          <>
            <button className="btn btn-sm" disabled={!photos.length} onClick={() => gameAct({ type: 'random' })}>🎲 Foto de la biblioteca</button>
            <PoolButton count={live.contributionPools['quien-es']} label="Foto secreta" onClick={() => gameAct({ type: 'draw' })} />
          </>
        }
      >
        <div className="flex gap-1 flex-wrap mb-2">
          {MODES.map(([k, l]) => <button key={k} className={`chip py-1! ${s.mode === k ? 'bg-white! text-black!' : ''}`} onClick={() => gameAct({ type: 'mode', mode: k })}>{l}</button>)}
        </div>
        {p ? (
          <div className="grid md:grid-cols-[minmax(0,1fr)_260px] gap-3">
            <div
              className="relative rounded-xl overflow-hidden bg-black aspect-[4/3] cursor-crosshair"
              title="Pulsa para elegir el punto del zoom"
              onClick={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                void gameAct({ type: 'focus', x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
              }}
            >
              <img src={p.src} alt="" className="w-full h-full object-contain" />
              <span className="absolute w-4 h-4 -ml-2 -mt-2 rounded-full border-2 border-amber-300" style={{ left: `${s.focus.x}%`, top: `${s.focus.y}%` }} />
            </div>
            <div className="grid gap-2 content-start">
              <Answer>{p.who || '¿?'}{p.age ? ` · ${p.age} años` : ''}{p.year ? ` · ${p.year}` : ''}</Answer>
              {p.anecdote && <p className="text-sm text-white/70">📖 {p.anecdote}</p>}
              {s.mode === 'parte' && (
                <div className="flex gap-1 items-center">
                  <span className="text-sm">Zoom ×{s.zoom}</span>
                  <button className="btn btn-sm" onClick={() => gameAct({ type: 'zoom', delta: -1 })}>🔍− Mostrar más</button>
                  <button className="btn btn-sm" onClick={() => gameAct({ type: 'zoom', delta: 1 })}>🔍+</button>
                </div>
              )}
              <div className="flex gap-1 flex-wrap">
                <button className="btn btn-sm" onClick={() => gameAct({ type: 'blur' })}>{s.blur ? 'Quitar desenfoque' : '🌫 Desenfocar'}</button>
                {p.hint && <button className="btn btn-sm" onClick={() => gameAct({ type: 'hint' })}>{s.showHint ? 'Ocultar pista' : '💡 Dar pista'}</button>}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-white/60">Sube fotos en Contenido → Fotos o recógelas con las aportaciones anónimas (quedan selladas hasta que salen aquí).</p>
        )}
        {photos.length > 0 && (
          <div className="flex gap-1 overflow-x-auto mt-3 pb-1">
            {photos.map((ph) => (
              <button key={ph.id} onClick={() => gameAct({ type: 'show', photoId: ph.id })} className={`shrink-0 rounded-lg overflow-hidden border-2 ${s.used.includes(ph.id) ? 'opacity-40 border-transparent' : 'border-white/20'}`} title={ph.who}>
                <img src={`/api/media/${ev.id}/${ph.mediaId}`} alt="" className="w-16 h-16 object-cover" />
              </button>
            ))}
          </div>
        )}
      </Section>
      {p && (
        <Section title="Respuestas">
          {s.mode === 'anecdota' ? (
            <div className="flex gap-2 flex-wrap">
              {live.teams.map((t) => <button key={t.id} className="btn btn-ok" onClick={() => gameAct({ type: 'award-team', teamId: t.id })}>🏅 Puntos a {t.name}</button>)}
              <button className="btn" disabled={s.revealed} onClick={() => gameAct({ type: 'reveal' })}>👁 Revelar</button>
            </div>
          ) : (
            <>
              <TeamPickers
                live={live}
                picks={s.picks}
                options={s.mode === 'quien' || s.mode === 'parte' ? s.options : undefined}
                numeric={s.mode === 'edad' || s.mode === 'ano'}
                placeholder={s.mode === 'edad' ? 'Edad' : s.mode === 'ano' ? 'Año' : 'Nombre'}
                disabled={s.revealed}
                onPick={(teamId, value) => gameAct({ type: 'pick', teamId, value })}
              />
              <button className="btn btn-primary btn-lg w-full mt-3" disabled={s.revealed} onClick={() => gameAct({ type: 'reveal' })}>📸 Revelar</button>
              {s.revealed && (
                <div className="flex gap-2 flex-wrap mt-2">
                  <span className="text-sm text-white/60 self-center">¿Corregir a mano?</span>
                  {live.teams.filter((t) => !s.winners.includes(t.id)).map((t) => <button key={t.id} className="btn btn-sm" onClick={() => gameAct({ type: 'award-team', teamId: t.id })}>+ {t.name}</button>)}
                </div>
              )}
            </>
          )}
        </Section>
      )}
    </div>
  );
}
