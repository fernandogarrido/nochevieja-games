'use client';
import { useEffect, useRef } from 'react';
import { useTicker } from '@/lib/useLive';
import { useMediaSrc } from '@/engine/media';
import { TeamAvatar } from '@/components/ui';
import { teamById, type TvProps } from '../tv-common';
import type { ClipRef, Participant } from './logic';

export type NTRView = {
  mode: string; water: boolean; phase: 'setup' | 'playing'; teamIds: string[]; participants: Participant[]; clipSeconds: number;
  current: ClipRef | null; playback: { status: 'idle' | 'countdown' | 'playing' | 'paused' | 'ended'; startAt: number | null; offsetMs: number; cmd: number };
  losers: { name: string; teamId: string; video: string }[]; awarded: boolean; round: number;
};

/** Estado efectivo de reproducción en un instante (la cuenta atrás termina sola). */
export function effectivePlayback(pb: NTRView['playback'], now: number) {
  if (pb.status === 'countdown' && pb.startAt && now >= pb.startAt) return { status: 'playing' as const, elapsedMs: pb.offsetMs + (now - pb.startAt) };
  if (pb.status === 'playing' && pb.startAt) return { status: 'playing' as const, elapsedMs: pb.offsetMs + (now - pb.startAt) };
  return { status: pb.status, elapsedMs: pb.offsetMs };
}

function postToIframe(frame: HTMLIFrameElement | null, kind: string, cmd: 'play' | 'pause' | 'seek', sec = 0) {
  const w = frame?.contentWindow;
  if (!w) return;
  if (kind === 'youtube') {
    const map = { play: 'playVideo', pause: 'pauseVideo', seek: 'seekTo' } as const;
    w.postMessage(JSON.stringify({ event: 'command', func: map[cmd], args: cmd === 'seek' ? [sec, true] : [] }), '*');
  } else if (kind === 'vimeo') {
    const map = { play: 'play', pause: 'pause', seek: 'setCurrentTime' } as const;
    w.postMessage(JSON.stringify({ method: map[cmd], value: cmd === 'seek' ? sec : undefined }), '*');
  }
}

export function ClipPlayer({ clip, playback, limitSec, now, muted = false }: { clip: ClipRef; playback: NTRView['playback']; limitSec: number; now: () => number; muted?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const fileSrc = useMediaSrc(clip.kind === 'file' || clip.kind === 'url' ? clip.src : null);
  useTicker(250, playback.status === 'countdown' || playback.status === 'playing');
  const eff = effectivePlayback(playback, now());
  const overLimit = eff.status === 'playing' && eff.elapsedMs / 1000 >= limitSec;
  const shouldPlay = eff.status === 'playing' && !overLimit;

  // Sincroniza el reproductor con el estado del servidor
  useEffect(() => {
    const v = videoRef.current;
    const sec = eff.elapsedMs / 1000;
    if (v) {
      if (shouldPlay) {
        if (Math.abs(v.currentTime - sec) > 1.2) v.currentTime = sec;
        v.play().catch(() => {
          v.muted = true;
          v.play().catch(() => {});
        });
      } else {
        v.pause();
        if (playback.status === 'countdown' || playback.status === 'idle') v.currentTime = playback.offsetMs / 1000;
      }
    }
    if (frameRef.current) {
      if (shouldPlay) {
        postToIframe(frameRef.current, clip.kind, 'seek', sec);
        postToIframe(frameRef.current, clip.kind, 'play');
      } else postToIframe(frameRef.current, clip.kind, 'pause');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playback.cmd, shouldPlay, clip.src, fileSrc]);

  const countdown = playback.status === 'countdown' && playback.startAt ? Math.ceil((playback.startAt - now()) / 1000) : null;
  return (
    <div className="relative w-full h-full bg-black rounded-[1em] overflow-hidden">
      {clip.kind === 'file' || clip.kind === 'url' ? (
        <video ref={videoRef} src={fileSrc} className="w-full h-full object-contain" playsInline muted={muted} preload="auto" />
      ) : clip.kind === 'youtube' ? (
        <iframe
          ref={frameRef}
          className="w-full h-full"
          src={`https://www.youtube-nocookie.com/embed/${clip.src}?enablejsapi=1&controls=0&rel=0&modestbranding=1&playsinline=1${muted ? '&mute=1' : ''}`}
          allow="autoplay; encrypted-media; fullscreen"
          title={clip.title}
        />
      ) : (
        <iframe ref={frameRef} className="w-full h-full" src={`https://player.vimeo.com/video/${clip.src}?api=1&controls=0${muted ? '&muted=1' : ''}`} allow="autoplay; fullscreen" title={clip.title} />
      )}
      {countdown !== null && countdown > 0 && (
        <div className="absolute inset-0 grid place-items-center bg-black/80">
          <div key={countdown} className="font-display text-[14em] text-amber-300 animate-pop glow">{countdown}</div>
        </div>
      )}
      {(playback.status === 'idle' || playback.status === 'ended' || overLimit) && (
        <div className="absolute inset-0 grid place-items-center bg-black/70">
          <div className="text-center">
            <div className="text-[5em]">{overLimit || playback.status === 'ended' ? '⏱️' : '🎬'}</div>
            <div className="font-display text-[3em] uppercase">{overLimit || playback.status === 'ended' ? '¡Fin del clip!' : 'Preparados…'}</div>
            <div className="text-[1.3em] text-white/60">{clip.title}</div>
          </div>
        </div>
      )}
      {playback.status === 'paused' && <div className="absolute top-3 right-3 chip !text-[1.2em] bg-black/70">⏸ Pausa</div>}
    </div>
  );
}

export default function NoTeRiasTv({ live, view, now }: TvProps<NTRView>) {
  if (view.phase === 'setup') {
    return (
      <div className="h-full grid place-items-center text-center">
        <div>
          <div className="text-[9em] animate-float">😐</div>
          <h2 className="font-display text-[5em] uppercase glow">No te rías</h2>
          <p className="text-[1.6em] text-white/70">Sentaos juntos. {view.water ? 'Agua en la boca. ' : ''}Cara de póker.</p>
        </div>
      </div>
    );
  }
  const alive = view.participants.filter((p) => !p.out).length;
  return (
    <div className="h-full grid grid-cols-[1fr_18em] gap-[1.2em]">
      <div className="min-h-0">
        {view.current ? (
          <ClipPlayer clip={view.current} playback={view.playback} limitSec={Math.min(view.clipSeconds, view.current.seconds || view.clipSeconds)} now={now} />
        ) : (
          <div className="w-full h-full grid place-items-center rounded-[1em] bg-white/5 font-display text-[3em] uppercase">Eligiendo vídeo…</div>
        )}
      </div>
      <div className="flex flex-col gap-[0.6em] min-h-0">
        <div className="rounded-[1em] p-[0.8em] bg-teal-500/20 border border-teal-400/40 text-center">
          <div className="text-[2.2em]">{view.water ? '💧' : '😐'}</div>
          <div className="font-display uppercase text-[1.4em]">{view.water ? 'Con agua' : 'Sin agua'}</div>
          <div className="text-white/70">{alive} en pie de {view.participants.length}</div>
        </div>
        <div className="flex-1 overflow-hidden grid content-start gap-[0.35em]">
          {view.participants.map((p) => {
            const t = teamById(live, p.teamId);
            return (
              <div key={p.key} className={`flex items-center gap-2 rounded-lg px-2 py-1 transition-all ${p.out ? 'bg-rose-900/40 opacity-60 line-through' : 'bg-white/5'}`}>
                {t && <TeamAvatar team={t} size={22} />}
                <span className="truncate font-semibold">{p.name}</span>
                <span className="ml-auto">{p.out ? '😂' : '😐'}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
