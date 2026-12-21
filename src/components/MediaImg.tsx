'use client';
import type { ImgHTMLAttributes } from 'react';
import { useMediaSrc } from '@/engine/media';

/** <img> que entiende las fotos guardadas en el móvil ("media:<id>") */
export function MediaImg({ src, alt = '', ...rest }: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src: string | undefined }) {
  const url = useMediaSrc(src);
  if (!url) return <span className={`inline-block bg-white/10 animate-pulse ${rest.className ?? ''}`} aria-label={alt} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} {...rest} />;
}
