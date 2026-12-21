// Las fotos y vídeos se referencian como "media:<id>" y se guardan en el móvil (IndexedDB).
const PREFIX = 'media:';
export const mediaRef = (id: string) => `${PREFIX}${id}`;
export const isMediaRef = (src: string | undefined | null): src is string => !!src && src.startsWith(PREFIX);
export const mediaIdOf = (ref: string) => ref.slice(PREFIX.length);
