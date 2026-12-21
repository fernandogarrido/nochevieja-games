'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { toast } from '@/components/Toaster';
import { useHost } from './context';

export function SettingsTab() {
  const { ev, patch, eventId } = useHost();
  const router = useRouter();
  const [name, setName] = useState(ev.name);
  const [style, setStyle] = useState(ev.settings.style);
  const [publicUrl, setPublicUrl] = useState(ev.settings.publicUrl);
  const [pin, setPin] = useState('');

  return (
    <div className="grid gap-4 max-w-3xl mx-auto">
      <h2 className="h-section">Ajustes del evento</h2>
      <form className="card grid gap-3" onSubmit={(e) => { e.preventDefault(); void patch({ name, settings: { style, publicUrl } }); }}>
        <label><span className="label">Nombre del evento</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} /></label>
        <label><span className="label">Estilo</span><input className="input" value={style} onChange={(e) => setStyle(e.target.value)} /></label>
        <label><span className="label">URL pública (opcional, para QR fuera de casa)</span><input className="input" placeholder="https://nochevieja.midominio.com" value={publicUrl} onChange={(e) => setPublicUrl(e.target.value)} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={ev.settings.soundOnTv} onChange={(e) => patch({ settings: { soundOnTv: e.target.checked } })} /> Sonidos en la TV</label>
        <button className="btn btn-primary w-fit">Guardar</button>
      </form>

      <div className="card grid gap-2 text-sm text-white/80">
        <h3 className="label">📺 Cómo conectar a la televisión</h3>
        <ol className="list-decimal pl-5 grid gap-1">
          <li><b>Cable HDMI (recomendado):</b> conecta el portátil a la tele, pon la pantalla en modo «Extender» (Windows: tecla Win+P; Mac: Ajustes → Pantallas). Pulsa «Abrir pantalla TV», arrastra esa ventana a la tele y pulsa F11 (Mac: Ctrl+Cmd+F). Este panel queda en el portátil.</li>
          <li><b>Smart TV / Chromecast / AirPlay:</b> abre <code>/tv/{eventId}</code> en el navegador de la tele, o envía esa pestaña con «Enviar…» (Chrome) o Duplicación de pantalla (Mac/iPhone).</li>
          <li><b>Otro ordenador o tablet conectado a la tele:</b> abre la misma dirección <code>/tv/{eventId}</code> desde él (misma wifi).</li>
          <li>Pulsa una vez sobre la pantalla de TV para activar el sonido y la pantalla completa.</li>
        </ol>
        <p>Atajos del rosco en este panel: <kbd>Espacio</kbd> reloj · <kbd>A</kbd> acierto · <kbd>F</kbd> fallo · <kbd>P</kbd> pasapalabra.</p>
      </div>

      <form className="card grid gap-2" onSubmit={async (e) => {
        e.preventDefault();
        try { await api(`/api/events/${eventId}/pin`, { body: { newPin: pin } }); toast('PIN cambiado', 'ok'); setPin(''); } catch (err) { toast((err as Error).message, 'error'); }
      }}>
        <h3 className="label">Cambiar PIN del presentador</h3>
        <div className="flex gap-2"><input className="input" type="password" minLength={4} value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Nuevo PIN" /><button className="btn" disabled={pin.length < 4}>Cambiar</button></div>
      </form>

      <div className="card grid gap-2">
        <h3 className="label">Guardar y reutilizar</h3>
        <div className="flex gap-2 flex-wrap">
          <a className="btn" href={`/api/events/${eventId}/export`}>⬇ Exportar evento (JSON)</a>
          <button className="btn" onClick={async () => {
            const n = prompt('Nombre del nuevo evento', `${ev.name} (copia)`);
            if (!n) return;
            try { const r = await api<{ id: string }>(`/api/events/${eventId}/duplicate`, { body: { name: n } }); router.push(`/host/${r.id}`); } catch (e) { toast((e as Error).message, 'error'); }
          }}>⧉ Duplicar evento</button>
        </div>
        <p className="text-xs text-white/50">La exportación incluye equipos, escaleta y contenido editable. No incluye PIN, aportaciones secretas, roscos sellados ni archivos de vídeo/foto.</p>
      </div>

      <div className="card border-rose-500/40! grid gap-2">
        <h3 className="label text-rose-300!">Zona peligrosa</h3>
        <button className="btn btn-bad w-fit" onClick={async () => {
          if (prompt(`Escribe BORRAR para eliminar «${ev.name}» y todos sus datos`) !== 'BORRAR') return;
          try { await api(`/api/events/${eventId}`, { method: 'DELETE' }); router.push('/'); } catch (e) { toast((e as Error).message, 'error'); }
        }}>Eliminar evento</button>
      </div>
    </div>
  );
}
