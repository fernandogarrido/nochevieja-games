/** Ruta base cuando la app se publica en una subcarpeta (p. ej. GitHub Pages: /nombre-del-repo). */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');
export const asset = (p: string) => `${BASE_PATH}${p}`;
