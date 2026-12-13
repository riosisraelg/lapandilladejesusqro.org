/**
 * Acordes del cancionero.
 *
 * Las letras llevan los acordes entre corchetes, justo antes de la sílaba donde caen
 * (formato ChordPro): "Cami[C]nando juntos, vamos a [G7]salir". Así hay una sola fuente:
 *   - sin acordes se quitan los corchetes (y se ocultan los renglones que solo traen acordes);
 *   - con acordes se dibujan encima de la sílaba.
 *
 * Notación: americana (C D E F G A B) o latina (Do Re Mi Fa Sol La Si).
 * Diagramas: posiciones de guitarra (6 cuerdas, de la 6.ª grave a la 1.ª aguda).
 */

export type Notacion = 'americana' | 'latina';

/** Un acorde válido: raíz, alteración, tipo y bajo opcional (C, G7, C#m, D/F#, Cmaj7, Asus4…) */
const ACORDE = /^[A-G](?:#|b)?(?:m(?!aj)|maj|min|dim|aug|sus|add)?\d*(?:sus\d|add\d)?(?:\/[A-G](?:#|b)?)?$/;
const MARCA = /\[([^\]\s]+)\]/g;

export interface Trozo {
  acorde: string | null;
  texto: string;
}

/** "Cami[C]nando juntos" → [{acorde:null,texto:'Cami'}, {acorde:'C',texto:'nando juntos'}] */
export function separarAcordes(linea: string): Trozo[] {
  const trozos: Trozo[] = [];
  let ultimo = 0;
  let acorde: string | null = null;
  for (const m of linea.matchAll(MARCA)) {
    if (!ACORDE.test(m[1])) continue; // corchetes que no son acordes se quedan como texto
    trozos.push({ acorde, texto: linea.slice(ultimo, m.index) });
    acorde = m[1];
    ultimo = (m.index ?? 0) + m[0].length;
  }
  trozos.push({ acorde, texto: linea.slice(ultimo) });
  return trozos.filter((t, i) => i > 0 || t.texto !== '' || t.acorde);
}

export function tieneAcordes(texto: string): boolean {
  return separarAcordes(texto).some((t) => t.acorde);
}

/** La letra sin acordes */
export function quitarAcordes(linea: string): string {
  return separarAcordes(linea)
    .map((t) => t.texto)
    .join('')
    .replace(/ {2,}/g, ' ')
    .trimEnd();
}

/** Renglón que solo trae acordes (p. ej. la introducción): sin acordes no se muestra */
export function soloAcordes(linea: string): boolean {
  return tieneAcordes(linea) && quitarAcordes(linea).trim() === '';
}

/** Los acordes de una canción, en el orden en que aparecen y sin repetir */
export function acordesDe(letra: string): string[] {
  const vistos = new Set<string>();
  for (const linea of letra.split('\n')) {
    for (const t of separarAcordes(linea)) if (t.acorde) vistos.add(t.acorde);
  }
  return [...vistos];
}

const LATINO: Record<string, string> = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };

/** Cómo se escribe el acorde: "C#m" → "C♯m" (americana) o "Do♯m" (latina); "D/F#" → "Re/Fa♯" */
export function nombreAcorde(acorde: string, notacion: Notacion): string {
  return acorde
    .split('/')
    .map((parte) => {
      const m = /^([A-G])(#|b)?(.*)$/.exec(parte);
      if (!m) return parte;
      const [, raiz, alt = '', resto] = m;
      const base = notacion === 'latina' ? LATINO[raiz] : raiz;
      return base + (alt === '#' ? '♯' : alt === 'b' ? '♭' : '') + resto;
    })
    .join('/');
}

// ── Guitarra ────────────────────────────────────────────────────────────────
/**
 * Posición de cada acorde: trastes de la 6.ª a la 1.ª cuerda ("x" = no se toca, "0" = al aire)
 * y, si lleva, la cejilla (traste donde el dedo índice pisa varias cuerdas).
 */
export interface PosicionGuitarra {
  trastes: string;
  cejilla?: number;
}

const GUITARRA: Record<string, PosicionGuitarra> = {
  C: { trastes: 'x32010' },
  C7: { trastes: 'x32310' },
  Cmaj7: { trastes: 'x32000' },
  Cm: { trastes: 'x35543', cejilla: 3 },
  'C#': { trastes: 'x46664', cejilla: 4 },
  'C#m': { trastes: 'x46654', cejilla: 4 },
  D: { trastes: 'xx0232' },
  D7: { trastes: 'xx0212' },
  Dm: { trastes: 'xx0231' },
  'D/F#': { trastes: '200232' },
  E: { trastes: '022100' },
  E7: { trastes: '020100' },
  Em: { trastes: '022000' },
  F: { trastes: '133211', cejilla: 1 },
  Fm: { trastes: '133111', cejilla: 1 },
  'F#m': { trastes: '244222', cejilla: 2 },
  G: { trastes: '320003' },
  G7: { trastes: '320001' },
  'G/B': { trastes: 'x20003' },
  'G#': { trastes: '466544', cejilla: 4 },
  'G#m': { trastes: '466444', cejilla: 4 },
  A: { trastes: 'x02220' },
  A7: { trastes: 'x02020' },
  Am: { trastes: 'x02210' },
  Am7: { trastes: 'x02010' },
  Bb: { trastes: 'x13331', cejilla: 1 },
  B: { trastes: 'x24442', cejilla: 2 },
  B7: { trastes: 'x21202' },
  Bm: { trastes: 'x24432', cejilla: 2 },
};

export function posicionGuitarra(acorde: string): PosicionGuitarra | null {
  return GUITARRA[acorde] ?? null;
}
