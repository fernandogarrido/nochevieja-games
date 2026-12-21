'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from '@/components/Toaster';
import { buildBackup, importBackup } from '@/engine/backup';
import { requestPersistence, storageEstimate } from '@/engine/db';
import { saveFile } from '@/lib/files';
import { useHost } from './context';

const mb = (n: number) => `${(n / 1024 / 1024).toFixed(n > 100 * 1024 * 1024 ? 0 : 1)} MB`;

export function SettingsTab() {
  const { ev, patch, deleteEvent } = useHost();
  const router = useRouter();
  const [name, setName] = useState(ev.name);
  const [style, setStyle] = useState(ev.settings.style);
  const [busy, setBusy] = useState<string | null>(null);
  const [usage, setUsage] = useState<{ usage: number; quota: number } | null>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);

  const media = Object.values(ev.media);
  const videoBytes = media.filter((m) => m.kind === 'video').reduce((a, m) => a + m.size, 0);
  const imageBytes = media.filter((m) => m.kind === 'image').reduce((a, m) => a + m.size, 0);

  useEffect(() => {
    void storageEstimate().then(setUsage);
    void navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  const backup = async (videos: boolean) => {
    setBusy(videos ? 'full' : 'light');
    try {
      const { blob, skippedVideos } = await buildBackup(ev, { videos });
      const safe = ev.name.replace(/[^\wáéíóúñÁÉÍÓÚÑ-]+/g, '_').slice(0, 40) || 'evento';
      const r = await saveFile(blob, `${safe}.nochevieja.json`);
      if (r !== 'cancelled') toast(skippedVideos ? `Copia creada (sin ${skippedVideos} vídeos)` : 'Copia creada', 'ok');
    } catch (e) {
      toast(`No se pudo crear la copia: ${(e as Error).message}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="grid gap-4 max-w-3xl mx-auto">
      <h2 className="h-section">Ajustes del evento</h2>
      <form className="card grid gap-3" onSubmit={(e) => { e.preventDefault(); void patch({ name, settings: { style } }); }}>
        <label><span className="label">Nombre del evento</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label><span className="label">Estilo</span><input className="input" value={style} onChange={(e) => setStyle(e.target.value)} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={ev.settings.soundOnTv} onChange={(e) => patch({ settings: { soundOnTv: e.target.checked } })} /> Efectos de sonido</label>
        <button className="btn btn-primary w-fit">Guardar</button>
      </form>

      <div className="card grid gap-2 text-sm text-white/80">
        <h3 className="label">📺 Cómo verlo en la tele</h3>
        <ol className="list-decimal pl-5 grid gap-1">
          <li><b>iPhone:</b> Centro de control → <i>Duplicar pantalla</i> → elige la Apple TV o la tele compatible con AirPlay.</li>
          <li><b>Android:</b> ajustes rápidos → <i>Enviar pantalla</i> / <i>Smart View</i> → elige el Chromecast o la tele.</li>
          <li>Gira el móvil en <b>horizontal</b>: el escenario ocupa toda la tele.</li>
          <li>Las respuestas no se ven hasta que <b>mantienes pulsado</b> el recuadro 🔒. Al duplicar pantalla, lo que ves tú se ve también en la tele: míralas solo cuando haga falta, o abre los mandos cuando nadie mire la tele.</li>
          <li>Sin tele también funciona: dejad el móvil en el centro de la mesa.</li>
        </ol>
      </div>

      <div className="card grid gap-2">
        <h3 className="label">💾 Copia de seguridad</h3>
        <p className="text-sm text-white/70">
          Todo se guarda solo en este móvil. Haz una copia para no perderlo (si borras los datos del navegador, se borra el concurso) o para pasarlo a otro móvil:
          en iPhone se abre <i>Compartir → Guardar en Archivos</i>.
        </p>
        <div className="flex gap-2 flex-wrap">
          <button className="btn" disabled={!!busy} onClick={() => backup(false)}>{busy === 'light' ? 'Preparando…' : `⬇ Copia con fotos (${mb(imageBytes)})`}</button>
          {videoBytes > 0 && (
            <button className="btn" disabled={!!busy} onClick={() => backup(true)}>{busy === 'full' ? 'Preparando…' : `⬇ Copia con fotos y vídeos (${mb(imageBytes + videoBytes)})`}</button>
          )}
          <button className="btn" disabled={!!busy} onClick={async () => {
            setBusy('dup');
            try {
              const { blob } = await buildBackup({ ...ev, name: `${ev.name} (copia)` }, { videos: true });
              const doc = await importBackup(await blob.text());
              toast('Evento duplicado', 'ok');
              router.push(`/evento/?id=${doc.id}`);
            } catch (e) {
              toast((e as Error).message, 'error');
            } finally {
              setBusy(null);
            }
          }}>{busy === 'dup' ? 'Duplicando…' : '⧉ Duplicar evento'}</button>
        </div>
        <p className="text-xs text-white/50">Los vídeos pueden pesar mucho: la copia ligera guarda todo menos los archivos de vídeo (los enlaces de YouTube sí se guardan).</p>
      </div>

      <div className="card grid gap-2 text-sm">
        <h3 className="label">📱 Espacio en el móvil</h3>
        <p className="text-white/70">
          Este evento: {media.length} archivos ({mb(imageBytes + videoBytes)}).
          {usage && usage.quota > 0 && <> La app usa {mb(usage.usage)} de {mb(usage.quota)} disponibles.</>}
        </p>
        {persisted === false && (
          <button className="btn btn-sm w-fit" onClick={async () => {
            const ok = await requestPersistence();
            setPersisted(ok);
            toast(ok ? 'Los datos quedan protegidos' : 'El navegador no lo ha permitido: instala la app en la pantalla de inicio y haz copias', ok ? 'ok' : 'error');
          }}>🛡️ Evitar que el navegador borre los datos</button>
        )}
        {persisted && <p className="text-emerald-300 text-xs">🛡️ Datos protegidos frente al borrado automático del navegador.</p>}
      </div>

      <div className="card border-rose-500/40! grid gap-2">
        <h3 className="label text-rose-300!">Zona peligrosa</h3>
        <button className="btn btn-bad w-fit" onClick={async () => {
          if (prompt(`Escribe BORRAR para eliminar «${ev.name}» y todos sus datos de este móvil`) !== 'BORRAR') return;
          try {
            await deleteEvent();
            router.push('/');
          } catch (e) {
            toast((e as Error).message, 'error');
          }
        }}>Eliminar evento</button>
      </div>
    </div>
  );
}
