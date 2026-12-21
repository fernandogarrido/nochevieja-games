'use client';
import { useRef, useState } from 'react';
import type { Accusation, GymTest, Phrase, Photo, QuizQuestion, Video, Word } from '@/lib/types';
import { shrinkImage } from '@/lib/files';
import { mediaRef } from '@/lib/media-ref';
import { MediaImg } from '@/components/MediaImg';
import { useMediaSrc } from '@/engine/media';
import { uid } from '@/lib/text';
import { QUIZ_CATEGORIES, WORD_CATEGORIES } from '@/lib/seeds';
import { toast } from '@/components/Toaster';
import { Empty, Modal } from '@/components/ui';
import { useHost } from './context';
import { ListEditor } from './ListEditor';
import { RoscoEditor } from './RoscoEditor';
import { useSaveContent } from './useSaveContent';

const SUB = [
  ['roscos', '🔤 Roscos'], ['phrases', '💬 Frases'], ['accusations', '⚖️ Juicio'], ['videos', '🎬 Vídeos'],
  ['gymTests', '🕵️ Gymkana'], ['photos', '📸 Fotos'], ['words', '🎭 Mímica/Tabú'], ['quiz', '⚡ Preguntas'],
] as const;

export function ContentTab() {
  const [sub, setSub] = useState<(typeof SUB)[number][0]>('roscos');
  return (
    <div className="grid gap-4 max-w-5xl mx-auto">
      <nav className="flex gap-1 overflow-x-auto">
        {SUB.map(([k, l]) => <button key={k} className={`tab ${sub === k ? 'tab-active' : ''}`} onClick={() => setSub(k)}>{l}</button>)}
      </nav>
      {sub === 'roscos' && <RoscoEditor />}
      {sub === 'phrases' && <PhrasesEditor />}
      {sub === 'accusations' && <AccusationsEditor />}
      {sub === 'videos' && <VideosEditor />}
      {sub === 'gymTests' && <GymEditor />}
      {sub === 'photos' && <PhotosEditor />}
      {sub === 'words' && <WordsEditor />}
      {sub === 'quiz' && <QuizEditor />}
    </div>
  );
}

function usePlayers() {
  const { ev } = useHost();
  return ev.teams.flatMap((t) => t.players.map((p) => p.name));
}

function PhrasesEditor() {
  const { ev } = useHost();
  const players = usePlayers();
  return (
    <ListEditor<Phrase>
      kind="phrases" title="¿Quién dijo eso? · Frases" items={ev.content.phrases}
      hint="Frases míticas del grupo. Al jugar, el autor queda oculto en tu pantalla hasta que mantienes pulsado."
      blank={() => ({ text: '', author: players[0] ?? '', context: '' })}
      validate={(p) => (!p.text.trim() ? 'Escribe la frase' : !p.author.trim() ? 'Indica quién la dijo' : null)}
      fields={[
        { key: 'text', label: 'Frase', type: 'textarea' },
        { key: 'author', label: 'Autor', type: 'custom', render: (d, set) => (
          <>
            <input className="input" list="players-list" value={d.author} onChange={(e) => set({ author: e.target.value })} />
            <datalist id="players-list">{players.map((p) => <option key={p} value={p} />)}</datalist>
          </>
        ) },
        { key: 'context', label: 'Contexto (se muestra al revelar)', type: 'text' },
      ]}
      summary={(p) => <><div className="truncate">“{p.text}”</div><div className="text-xs text-white/50">— {p.author}</div></>}
    />
  );
}

function AccusationsEditor() {
  const { ev } = useHost();
  return (
    <ListEditor<Accusation>
      kind="accusations" title="El Juicio · Acusaciones" items={ev.content.accusations}
      blank={() => ({ text: '¿Quién ' })}
      validate={(a) => (a.text.trim().length < 5 ? 'Escribe la acusación' : null)}
      fields={[{ key: 'text', label: 'Acusación', type: 'textarea' }]}
      summary={(a) => <div className="truncate">{a.text}</div>}
    />
  );
}

function GymEditor() {
  const { ev } = useHost();
  const cats = ['habilidad', 'velocidad', 'memoria', 'interpretacion', 'ingenio', 'absurdas', 'personalizada'];
  return (
    <ListEditor<GymTest>
      kind="gymTests" title="Gymkana · Banco de pruebas" items={ev.content.gymTests}
      hint="Categoría «personalizada» = pruebas basadas en vuestras historias (edítalas con datos reales del grupo)."
      blank={() => ({ name: '', category: 'absurdas', instructions: '', materials: '', seconds: 60, difficulty: 1, points: 5, solution: '', enabled: true })}
      validate={(t) => (!t.name.trim() ? 'Pon un nombre' : !t.instructions.trim() ? 'Escribe las instrucciones' : null)}
      fields={[
        { key: 'name', label: 'Nombre', type: 'text' },
        { key: 'category', label: 'Categoría', type: 'select', options: cats.map((c) => ({ value: c, label: c })) },
        { key: 'instructions', label: 'Instrucciones', type: 'textarea' },
        { key: 'materials', label: 'Material necesario', type: 'text' },
        { key: 'solution', label: 'Solución (si corresponde)', type: 'text' },
        { key: 'seconds', label: 'Tiempo (s)', type: 'number' },
        { key: 'points', label: 'Puntos', type: 'number' },
        { key: 'difficulty', label: 'Dificultad', type: 'select', options: [{ value: 1, label: '★ Fácil' }, { value: 2, label: '★★ Media' }, { value: 3, label: '★★★ Difícil' }] },
        { key: 'enabled', label: 'Activa', type: 'checkbox' },
      ]}
      summary={(t) => (
        <div className={t.enabled ? '' : 'opacity-40'}>
          <div className="font-semibold truncate">{t.name}</div>
          <div className="text-xs text-white/50">{t.category} · {'★'.repeat(t.difficulty)} · {t.points} pts · {t.seconds}s</div>
        </div>
      )}
    />
  );
}

function WordsEditor() {
  const { ev } = useHost();
  return (
    <ListEditor<Word>
      kind="words" title="Mímica y Tabú · Palabras" items={ev.content.words}
      hint="Añade personas del grupo, bromas internas y frases míticas. Las palabras prohibidas se usan en Tabú y Explicar."
      blank={() => ({ word: '', category: 'Bromas internas', taboo: [], difficulty: 2 })}
      validate={(w) => (!w.word.trim() ? 'Escribe la palabra' : null)}
      fields={[
        { key: 'word', label: 'Palabra / situación', type: 'text' },
        { key: 'category', label: 'Categoría', type: 'select', options: WORD_CATEGORIES.map((c) => ({ value: c, label: c })) },
        { key: 'taboo', label: 'Palabras prohibidas (Tabú)', type: 'tags' },
        { key: 'difficulty', label: 'Dificultad', type: 'select', options: [{ value: 1, label: 'Fácil' }, { value: 2, label: 'Media' }, { value: 3, label: 'Difícil' }] },
      ]}
      summary={(w) => <div className="truncate"><b>{w.word}</b> <span className="text-xs text-white/50">· {w.category} · 🚫 {w.taboo.join(', ')}</span></div>}
    />
  );
}

function QuizEditor() {
  const { ev } = useHost();
  return (
    <ListEditor<QuizQuestion>
      kind="quiz" title="El Gran Desafío · Preguntas" items={ev.content.quiz}
      blank={() => ({ type: 'opciones', category: 'Nuestro grupo', question: '', options: ['', '', '', ''], correct: 0, answer: '', unit: '' })}
      validate={(q) => {
        if (!q.question.trim()) return 'Escribe la pregunta';
        if (q.type === 'opciones' && q.options.filter((o) => o.trim()).length < 2) return 'Pon al menos 2 opciones';
        if (q.type === 'estimacion' && !Number.isFinite(Number(q.answer.replace(',', '.')))) return 'La respuesta de estimación debe ser un número';
        if (q.type !== 'opciones' && !q.answer.trim()) return 'Escribe la respuesta';
        return null;
      }}
      fields={[
        { key: 'type', label: 'Tipo', type: 'select', options: [{ value: 'opciones', label: '4 opciones' }, { value: 'estimacion', label: 'Estimación (número)' }, { value: 'rapida', label: 'Respuesta rápida' }] },
        { key: 'category', label: 'Categoría', type: 'select', options: QUIZ_CATEGORIES.map((c) => ({ value: c, label: c })) },
        { key: 'question', label: 'Pregunta', type: 'textarea' },
        {
          key: 'answerBlock', label: 'Respuesta', type: 'custom', render: (d, set) =>
            d.type === 'opciones' ? (
              <div className="grid gap-2">
                {[0, 1, 2, 3].map((i) => (
                  <label key={i} className="flex items-center gap-2">
                    <input type="radio" name="correct" checked={d.correct === i} onChange={() => set({ correct: i })} aria-label={`Correcta ${i + 1}`} />
                    <input className="input" placeholder={`Opción ${'ABCD'[i]}`} value={d.options[i] ?? ''} onChange={(e) => { const o = [...d.options]; o[i] = e.target.value; set({ options: o }); }} />
                  </label>
                ))}
                <p className="text-xs text-white/50">Marca la opción correcta.</p>
              </div>
            ) : (
              <div className="flex gap-2">
                <input className="input" placeholder={d.type === 'estimacion' ? 'Número exacto' : 'Respuesta'} value={d.answer} onChange={(e) => set({ answer: e.target.value })} />
                {d.type === 'estimacion' && <input className="input w-32" placeholder="Unidad" value={d.unit} onChange={(e) => set({ unit: e.target.value })} />}
              </div>
            ),
        },
      ]}
      summary={(q) => (
        <>
          <div className="truncate">{q.question}</div>
          <div className="text-xs text-white/50">{q.category} · {q.type} · ✔ {q.type === 'opciones' ? q.options[q.correct] : `${q.answer} ${q.unit}`}</div>
        </>
      )}
    />
  );
}

function readDuration(file: File): Promise<number> {
  return new Promise((resolve) => {
    const v = document.createElement('video');
    v.preload = 'metadata';
    v.onloadedmetadata = () => {
      resolve(Number.isFinite(v.duration) ? Math.round(v.duration) : 60);
      URL.revokeObjectURL(v.src);
    };
    v.onerror = () => resolve(60);
    v.src = URL.createObjectURL(file);
  });
}

function VideosEditor() {
  const { ev, addMedia, removeMedia } = useHost();
  const save = useSaveContent();
  const [progress, setProgress] = useState<string | null>(null);
  const [preview, setPreview] = useState<Video | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState({ title: '', url: '', seconds: 30 });
  const fileRef = useRef<HTMLInputElement>(null);
  const videos = ev.content.videos;

  const upload = async (files: FileList) => {
    const added: Video[] = [];
    for (const f of Array.from(files)) {
      try {
        const seconds = await readDuration(f);
        setProgress(`Guardando ${f.name} en el móvil…`);
        const res = await addMedia(f, f.name);
        if (!res) continue;
        added.push({ id: uid(), title: f.name.replace(/\.[^.]+$/, ''), mediaId: res.id, seconds: Math.max(5, seconds), tags: '', enabled: true });
      } catch (e) {
        toast(`${f.name}: ${(e as Error).message}`, 'error');
      }
    }
    setProgress(null);
    if (added.length) await save('videos', [...videos, ...added]);
  };

  const remove = async (v: Video) => {
    if (!confirm(`¿Eliminar «${v.title}»?`)) return;
    if (await save('videos', videos.filter((x) => x.id !== v.id))) {
      if (v.mediaId) removeMedia(v.mediaId);
    }
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <h2 className="h-section">NO TE RÍAS · Biblioteca de vídeos <span className="text-white/40 text-lg">({videos.length})</span></h2>
        <div className="ml-auto flex gap-2">
          <button className="btn btn-sm btn-primary" onClick={() => fileRef.current?.click()}>⬆ Añadir vídeos del móvil</button>
          <button className="btn btn-sm" onClick={() => setLinkOpen(true)}>🔗 Añadir enlace</button>
          <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime,video/*" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
        </div>
      </div>
      <p className="text-sm text-white/60">
        Añade clips de tu carrete (se guardan en este móvil, hasta 1 GB cada uno) o enlaces de YouTube o Vimeo (se reproducen incrustados y necesitan internet; no se descargan). La app no descarga vídeos de terceros.
      </p>
      {progress && <div className="chip bg-sky-600 py-1!">{progress}</div>}
      {videos.length === 0 ? (
        <Empty>Biblioteca vacía. Sube vuestros vídeos graciosos o pega enlaces.</Empty>
      ) : (
        <div className="grid sm:grid-cols-2 gap-2">
          {videos.map((v) => (
            <div key={v.id} className={`rounded-xl bg-white/5 p-2 grid gap-1 ${v.enabled ? '' : 'opacity-50'}`}>
              <div className="flex items-center gap-2">
                <span className="text-xl">{v.mediaId ? '📁' : '🔗'}</span>
                <input className="input py-1!" defaultValue={v.title} onBlur={(e) => e.target.value !== v.title && save('videos', videos.map((x) => (x.id === v.id ? { ...x, title: e.target.value } : x)))} aria-label="Título" />
              </div>
              <div className="flex items-center gap-2 text-sm">
                <label className="flex items-center gap-1">⏱<input className="input py-0.5! w-20" type="number" defaultValue={v.seconds} onBlur={(e) => Number(e.target.value) !== v.seconds && save('videos', videos.map((x) => (x.id === v.id ? { ...x, seconds: Number(e.target.value) } : x)))} />s</label>
                <input className="input py-0.5!" placeholder="etiquetas" defaultValue={v.tags} onBlur={(e) => e.target.value !== v.tags && save('videos', videos.map((x) => (x.id === v.id ? { ...x, tags: e.target.value } : x)))} />
                <label className="flex items-center gap-1 whitespace-nowrap"><input type="checkbox" checked={v.enabled} onChange={(e) => save('videos', videos.map((x) => (x.id === v.id ? { ...x, enabled: e.target.checked } : x)))} /> activo</label>
                <button className="btn btn-sm" onClick={() => setPreview(v)} aria-label="Ver vídeo">▶</button>
                <button className="btn btn-sm" onClick={() => remove(v)}>🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.title ?? 'Vídeo'}>
        {preview && <VideoPreview video={preview} />}
      </Modal>
      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} title="Añadir enlace de vídeo">
        <form className="grid gap-3" onSubmit={async (e) => {
          e.preventDefault();
          if (!/^https?:\/\//.test(link.url)) return toast('El enlace debe empezar por https://', 'error');
          if (await save('videos', [...videos, { id: uid(), title: link.title || 'Vídeo', url: link.url, seconds: link.seconds, tags: '', enabled: true }])) {
            setLinkOpen(false);
            setLink({ title: '', url: '', seconds: 30 });
          }
        }}>
          <input className="input" placeholder="Título" value={link.title} onChange={(e) => setLink({ ...link, title: e.target.value })} />
          <input className="input" placeholder="https://www.youtube.com/watch?v=… o https://…/clip.mp4" value={link.url} onChange={(e) => setLink({ ...link, url: e.target.value })} />
          <label><span className="label">Duración (s)</span><input className="input" type="number" value={link.seconds} onChange={(e) => setLink({ ...link, seconds: Number(e.target.value) })} /></label>
          <button className="btn btn-primary">Añadir</button>
        </form>
      </Modal>
    </div>
  );
}

function VideoPreview({ video }: { video: Video }) {
  const src = useMediaSrc(video.mediaId ? mediaRef(video.mediaId) : null);
  if (!video.mediaId) {
    return (
      <p className="text-sm text-white/70">
        Es un enlace: <a className="underline break-all" href={video.url} target="_blank" rel="noreferrer">{video.url}</a>
      </p>
    );
  }
  return src ? <video src={src} controls playsInline className="w-full max-h-[60vh] rounded-xl bg-black" /> : <p className="text-white/60">Cargando…</p>;
}

function PhotosEditor() {
  const { ev, addMedia, removeMedia } = useHost();
  const save = useSaveContent();
  const players = usePlayers();
  const [progress, setProgress] = useState<string | null>(null);
  const [edit, setEdit] = useState<Photo | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photos = ev.content.photos;

  const upload = async (files: FileList) => {
    const added: Photo[] = [];
    let i = 0;
    for (const f of Array.from(files)) {
      i++;
      try {
        setProgress(`Guardando ${i}/${files.length}…`);
        const blob = await shrinkImage(f);
        const res = await addMedia(blob, f.name);
        if (!res) continue;
        added.push({ id: uid(), mediaId: res.id, kind: 'antigua', who: '', year: '', age: '', anecdote: '', hint: '' });
      } catch (e) {
        toast(`${f.name}: ${(e as Error).message}`, 'error');
      }
    }
    setProgress(null);
    if (added.length && (await save('photos', [...photos, ...added]))) setEdit(added[0]);
  };

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2 items-center">
        <h2 className="h-section">¿Quién es ese? · Fotos <span className="text-white/40 text-lg">({photos.length})</span></h2>
        <button className="btn btn-sm btn-primary ml-auto" onClick={() => fileRef.current?.click()}>⬆ Añadir fotos</button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      <p className="text-sm text-white/60">Elige fotos de tu carrete: se reducen y se guardan solo en este móvil. Pídeselas a tus amigos por WhatsApp y guárdalas antes.</p>
      {progress && <div className="chip bg-sky-600 py-1!">{progress}</div>}
      {photos.length === 0 ? <Empty>Sin fotos todavía.</Empty> : (
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
          {photos.map((p) => (
            <button key={p.id} className="relative rounded-xl overflow-hidden aspect-square bg-black group" onClick={() => setEdit(structuredClone(p))}>
              <MediaImg src={mediaRef(p.mediaId)} alt={p.who} className="w-full h-full object-cover" />
              <span className="absolute bottom-0 inset-x-0 bg-black/70 text-xs p-1 truncate">{p.who || '⚠️ sin respuesta'}</span>
            </button>
          ))}
        </div>
      )}
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Datos de la foto">
        {edit && (
          <form className="grid gap-3" onSubmit={async (e) => {
            e.preventDefault();
            if (await save('photos', photos.map((p) => (p.id === edit.id ? edit : p)))) setEdit(null);
          }}>
            <MediaImg src={mediaRef(edit.mediaId)} alt="" className="max-h-56 mx-auto rounded-xl" />
            <label><span className="label">¿Quién sale?</span>
              <input className="input" list="players-photos" value={edit.who} onChange={(e) => setEdit({ ...edit, who: e.target.value })} />
              <datalist id="players-photos">{players.map((p) => <option key={p} value={p} />)}</datalist>
            </label>
            <div className="grid grid-cols-3 gap-2">
              <label><span className="label">Tipo</span>
                <select className="input" value={edit.kind} onChange={(e) => setEdit({ ...edit, kind: e.target.value as Photo['kind'] })}>
                  <option value="peque">De pequeño/a</option><option value="antigua">Antigua</option><option value="recortada">Recortada</option><option value="grupo">Del grupo</option>
                </select>
              </label>
              <label><span className="label">Edad</span><input className="input" value={edit.age} onChange={(e) => setEdit({ ...edit, age: e.target.value })} /></label>
              <label><span className="label">Año</span><input className="input" value={edit.year} onChange={(e) => setEdit({ ...edit, year: e.target.value })} /></label>
            </div>
            <label><span className="label">Anécdota relacionada</span><textarea className="input" value={edit.anecdote} onChange={(e) => setEdit({ ...edit, anecdote: e.target.value })} /></label>
            <label><span className="label">Pista</span><input className="input" value={edit.hint} onChange={(e) => setEdit({ ...edit, hint: e.target.value })} /></label>
            <div className="flex gap-2 justify-between">
              <button type="button" className="btn btn-bad" onClick={async () => {
                if (!confirm('¿Eliminar la foto?')) return;
                if (await save('photos', photos.filter((p) => p.id !== edit.id))) {
                  removeMedia(edit.mediaId);
                  setEdit(null);
                }
              }}>🗑 Eliminar</button>
              <button className="btn btn-primary">Guardar</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
