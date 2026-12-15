/**
 * Cancionero: los cantos del libro de la parroquia (por momento de la misa y tiempo litúrgico).
 *
 * Las letras viven en public/cancionero.json (cientos de cantos): no entran en el JavaScript de la
 * portada, se piden solo al abrir el Cancionero (`cargarCancionero`) y el service worker las guarda
 * al instalarse (scripts/datos/preparar-offline.mjs), así que también se abren sin conexión.
 *
 * Formato de cada canto (el mismo de las canciones de la Pandilla en LandingClient.tsx):
 *   - `lyrics`: un renglón por línea; los acordes van entre corchetes antes de su sílaba
 *     ("Ve[A]nid y [E]ved", ver src/lib/acordes.ts); un renglón "Coro:" (o "Mujeres:", "Hombres:")
 *     marca esa parte y se ve como su título.
 *   - `codigo`: el del libro (A1, K23, B.1…); `seccion`: la letra de la sección (A = Entrada…).
 *   - `artist` solo si el libro lo trae; `nota`: tono o aclaraciones (se ven con los acordes).
 */

export interface Cancion {
  id: string;
  title: string;
  /** Autor o intérprete; vacío si el libro no lo dice */
  artist?: string;
  /** Tono, cejilla… (se ve con los acordes) */
  nota?: string;
  lyrics: string;
  /** Código del libro (A1, K23…) */
  codigo?: string;
  /** Sección del índice (ver SECCION_PANDILLA y las de cancionero.json) */
  seccion?: string;
}

export interface SeccionCancionero {
  id: string;
  nombre: string;
}

export interface LibroCanciones {
  secciones: SeccionCancionero[];
  canciones: Cancion[];
}

/** Los cantos propios del grupo (en LandingClient.tsx) van primero en el índice */
export const SECCION_PANDILLA: SeccionCancionero = { id: 'pandilla', nombre: 'De la Pandilla' };

let pedido: Promise<LibroCanciones> | null = null;

/** Pide el cancionero una sola vez; si falla (sin red y sin copia), se puede volver a intentar */
export function cargarCancionero(): Promise<LibroCanciones> {
  if (!pedido) {
    pedido = fetch('/cancionero.json')
      .then((r) => {
        if (!r.ok) throw new Error(`cancionero: ${r.status}`);
        return r.json() as Promise<LibroCanciones>;
      })
      .catch((e) => {
        pedido = null;
        throw e;
      });
  }
  return pedido;
}
