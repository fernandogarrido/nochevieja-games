'use client';
import { useCallback, useEffect, useState } from 'react';
import type { ContributionSummary } from '@/lib/types';
import { CONTRIB_KEYS, CONTRIB_TYPES } from '@/lib/contrib-meta';
import { api } from '@/lib/api';
import { useBaseUrl } from '@/lib/useLive';
import { toast } from '@/components/Toaster';
import { Qr } from '@/components/ui';
import { useHost } from './context';

export function ContributionsTab() {
  const { ev, eventId, patch, reload } = useHost();
  const base = useBaseUrl(ev.settings.publicUrl);
  const [sum, setSum] = useState<ContributionSummary | null>(null);
  const [invite, setInvite] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await api<{ summary: ContributionSummary }>(`/api/events/${eventId}/contributions`);
      setSum(r.summary);
    } catch (e) {
      toast((e as Error).message, 'error');
    }
  }, [eventId]);
  useEffect(() => {
    void load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  const contribUrl = base ? `${base}/c/${ev.code}` : '';
  const playUrl = base ? `${base}/p/${ev.code}` : '';
  const inviteUrl = invite && base ? `${base}/mod/${eventId}?invite=${encodeURIComponent(invite)}` : '';
  const wa = (url: string, text: string) => `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
  const copy = async (s: string) => {
    try { await navigator.clipboard.writeText(s); toast('Copiado', 'ok'); } catch { prompt('Copia el enlace:', s); }
  };

  return (
    <div className="grid gap-4 max-w-5xl mx-auto">
      <h2 className="h-section">Buzón de aportaciones anónimas</h2>
      <div className="grid md:grid-cols-2 gap-3">
        <div className="card grid gap-2 justify-items-center text-center">
          <h3 className="font-display uppercase text-xl">🤫 Enviar secretos</h3>
          {contribUrl && <Qr url={contribUrl} size={200} />}
          <code className="text-xs break-all text-white/70">{contribUrl}</code>
          <div className="flex gap-2 flex-wrap justify-center">
            <button className="btn btn-sm" onClick={() => copy(contribUrl)}>📋 Copiar</button>
            <a className="btn btn-sm bg-emerald-600!" href={wa(contribUrl, '🎆 NOCHEVIEJA GAMES: manda anécdotas, frases míticas y fotos (anónimo) aquí 👉')} target="_blank" rel="noreferrer">WhatsApp</a>
          </div>
          <label className="flex items-center gap-2 mt-1 font-semibold">
            <input type="checkbox" checked={ev.settings.contributionsOpen} onChange={(e) => patch({ settings: { contributionsOpen: e.target.checked } })} /> Buzón abierto
          </label>
        </div>
        <div className="card grid gap-2 justify-items-center text-center">
          <h3 className="font-display uppercase text-xl">📱 Jugar desde el móvil</h3>
          {playUrl && <Qr url={playUrl} size={200} />}
          <code className="text-xs break-all text-white/70">{playUrl}</code>
          <div className="flex gap-2"><button className="btn btn-sm" onClick={() => copy(playUrl)}>📋 Copiar</button></div>
          <p className="text-xs text-white/50">Marcador en vivo y votaciones del Juicio. Opcional: todo se puede jugar sin móviles.</p>
        </div>
      </div>
      {base.includes('://192.168.') || base.includes('://10.') ? (
        <p className="text-xs text-amber-300">ℹ️ Estos enlaces usan la IP de la red local: solo funcionan para móviles conectados a la misma wifi. Para que funcionen desde cualquier sitio (p.ej. para recoger aportaciones días antes), despliega la app con HTTPS y pon su URL en Ajustes → URL pública.</p>
      ) : null}

      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <h3 className="label mb-0!">Recuento (sin ver el contenido)</h3>
          <button className="btn btn-sm ml-auto" onClick={load}>↻</button>
        </div>
        {sum ? (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 text-center">
              <Stat n={sum.total} label="recibidas" />
              <Stat n={sum.available} label="disponibles" />
              <Stat n={sum.used} label="ya jugadas" />
              {ev.settings.moderation === 'moderador'
                ? <Stat n={sum.pendingReview} label="pendientes de aprobar" warn />
                : <Stat n={sum.flaggedPending} label="marcadas sensibles" warn />}
            </div>
            <div className="grid sm:grid-cols-3 gap-2">
              {CONTRIB_KEYS.map((k) => (
                <div key={k} className="rounded-xl bg-white/5 px-3 py-2 flex items-center gap-2">
                  <span className="text-xl">{CONTRIB_TYPES[k].icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold truncate">{CONTRIB_TYPES[k].label}</div>
                    <div className="text-xs text-white/50 truncate">→ {CONTRIB_TYPES[k].usedIn}</div>
                  </div>
                  <span className="font-display text-xl">{sum.byType[k].available}<span className="text-white/40 text-sm">/{sum.byType[k].total}</span></span>
                </div>
              ))}
            </div>
          </>
        ) : <p className="text-white/50">Cargando…</p>}
      </div>

      <div className="card grid gap-3">
        <h3 className="label">Privacidad y moderación</h3>
        <ul className="text-sm text-white/70 list-disc pl-5 grid gap-1">
          <li>El servidor <b>nunca</b> envía al panel del presentador el texto de las aportaciones: solo recuentos. Cada una se revela al sacarla en el juego.</li>
          <li>Los roscos generados con aportaciones quedan sellados y las fotos enviadas solo se sirven cuando salen en pantalla.</li>
          <li>Un filtro automático marca contenido potencialmente ofensivo: queda fuera del juego salvo que un moderador lo apruebe.</li>
          <li>En modo <b>con moderador</b>, ninguna aportación sale en juego hasta que el moderador la aprueba.</li>
          <li>Quien envía algo puede retirarlo desde su móvil antes de que se juegue.</li>
        </ul>
        <label className="flex items-center gap-2 text-sm">
          <span className="font-semibold">Modo:</span>
          <select className="input w-auto" value={ev.settings.moderation} onChange={async (e) => { await patch({ settings: { moderation: e.target.value } }); load(); }}>
            <option value="auto">Automático: se juega todo salvo lo marcado por el filtro</option>
            <option value="moderador">Con moderador: solo se juega lo que él apruebe</option>
          </select>
        </label>
        <div className="rounded-xl bg-white/5 p-3 grid gap-2">
          <div className="text-sm">
            <b>Moderador:</b> {ev.hasModerator ? '✅ configurado' : 'sin asignar'}. Elige a alguien de confianza que <i>no</i> juegue o no le importe ver los secretos. Él elige su propio PIN: tú no podrás leer las aportaciones.
          </div>
          <button className="btn btn-sm w-fit" onClick={async () => {
            if (ev.hasModerator && !confirm('Generar una invitación nueva revoca al moderador actual. ¿Seguir?')) return;
            try {
              const r = await api<{ token: string }>(`/api/events/${eventId}/moderator`, { method: 'POST' });
              setInvite(r.token);
              await reload();
            } catch (e) { toast((e as Error).message, 'error'); }
          }}>🛡️ {ev.hasModerator ? 'Cambiar moderador' : 'Invitar moderador'}</button>
          {inviteUrl && (
            <div className="grid gap-2 justify-items-center text-center">
              <Qr url={inviteUrl} size={160} />
              <code className="text-xs break-all">{inviteUrl}</code>
              <div className="flex gap-2">
                <button className="btn btn-sm" onClick={() => copy(inviteUrl)}>📋 Copiar</button>
                <a className="btn btn-sm bg-emerald-600!" href={wa(inviteUrl, 'Eres moderador/a de NOCHEVIEJA GAMES. Entra y elige tu PIN:')} target="_blank" rel="noreferrer">WhatsApp</a>
              </div>
              <p className="text-xs text-amber-300">Enlace de un solo uso. Envíalo y no lo abras tú.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ n, label, warn }: { n: number; label: string; warn?: boolean }) {
  return (
    <div className={`rounded-xl p-2 ${warn && n ? 'bg-amber-500/20' : 'bg-white/5'}`}>
      <div className="font-display text-3xl">{n}</div>
      <div className="text-xs text-white/60">{label}</div>
    </div>
  );
}
