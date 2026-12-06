/**
 * Citas bíblicas: leerlas (inglés "Isaiah 40:1-5, 9-11" o español "Is 40, 1-5. 9-11")
 * y escribirlas en el idioma de quien lee. Sin dependencias de servidor: se usa en el
 * cliente y en las rutas de API.
 */
import datos from '../data/biblia/libros.json';

export type Idioma = 'es' | 'en';

export interface Libro {
  codigo: string;
  archivo: string;
  es: string;
  esAbr: string;
  en: string;
  enAbr: string;
  alias: string[];
}

/** Un tramo continuo: del capítulo/versículo inicial al final. "etiqueta" conserva letras como "9ab". */
export interface Tramo {
  cap: number;
  desde: number;
  capHasta: number;
  hasta: number;
  etiquetaDesde: string;
  etiquetaHasta: string;
}

export interface Cita {
  libro: Libro;
  tramos: Tramo[];
  /** Texto original tal como llegó */
  original: string;
}

export const LIBROS: Libro[] = datos.libros;
const POR_CODIGO = new Map(LIBROS.map((l) => [l.codigo, l]));
export const libroPorCodigo = (codigo: string) => POR_CODIGO.get(codigo.toUpperCase());

// Alias ordenados de más largo a más corto, para que "1 John" gane a "John"
const ALIAS: Array<[string, Libro]> = LIBROS.flatMap((l) =>
  [l.codigo, l.es, l.esAbr, l.en, l.enAbr, ...l.alias].map((a): [string, Libro] => [normalizar(a), l])
).sort((a, b) => b[0].length - a[0].length);

function normalizar(t: string) {
  return t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const numero = (t: string) => parseInt(t.replace(/[^\d]/g, ''), 10);
const UN_CAPITULO = new Set(['OBA', 'PHM', '2JN', '3JN', 'JUD']);
/** Capítulo para mostrar: 1003 → "C" (adiciones de Ester) */
const capTexto = (c: number) => (c > 1000 ? String.fromCharCode(64 + c - 1000) : String(c));

/**
 * Lee una cita. Acepta alternativas separadas con "|" (toma la primera), el prefijo "Cf.",
 * letras de medio versículo ("3ab"), listas raras del leccionario ("9-10-11-12"), "and"/"y",
 * guiones largos y tramos que cruzan capítulos ("5:20—6:2", "5, 20 – 6, 2").
 */
export function leerCita(texto: string | null | undefined): Cita | null {
  if (!texto) return null;
  const original = texto.split('|')[0].trim();
  let t = original.replace(/^\s*(cf|cfr)\.?\s*/i, '').replace(/[—–]/g, '-').replace(/\s+/g, ' ').trim();
  t = t.replace(/\.$/, '');

  const n = normalizar(t);
  const encontrado = ALIAS.find(([a]) => n.startsWith(a + ' ') || n.startsWith(a + ',') || n === a);
  if (!encontrado) return null;
  const libro = encontrado[1];
  // Quitar el nombre del libro del texto original (mismo largo de palabras que el alias)
  const palabras = encontrado[0].split(' ').length;
  let resto = t.split(' ').slice(palabras).join(' ').trim();
  if (!resto) return null;
  // Libros de un solo capítulo: "Jude 17, 20b-25", "Flm 7-20" son versículos del capítulo 1
  if (UN_CAPITULO.has(libro.codigo) && !/^1\s*[:,]\s*\d/.test(resto)) resto = `1:${resto}`;

  const ingles = resto.includes(':');
  const tramos: Tramo[] = [];

  // Capítulos separados por ";"
  for (const bloque of resto.split(';').map((b) => b.trim()).filter(Boolean)) {
    let cap: number;
    let versos: string;
    if (ingles) {
      const i = bloque.indexOf(':');
      if (i < 0) continue;
      const capTexto = bloque.slice(0, i).trim();
      // Adiciones griegas de Ester con letra ("Esther C:12"): capítulo 1000 + letra
      cap = /^[A-F]$/i.test(capTexto) ? 1000 + capTexto.toUpperCase().charCodeAt(0) - 64 : numero(capTexto);
      versos = bloque.slice(i + 1);
    } else {
      const m = bloque.match(/^(\d+)\s*,\s*(.+)$/);
      if (!m) {
        // Capítulo completo: "Sal 23"
        const c = numero(bloque);
        if (!Number.isNaN(c)) tramos.push({ cap: c, desde: 1, capHasta: c, hasta: 999, etiquetaDesde: '', etiquetaHasta: '' });
        continue;
      }
      cap = Number(m[1]);
      versos = m[2];
    }
    if (Number.isNaN(cap)) continue;

    // Partes separadas por "," (inglés), "." (español), "and" o "y"
    const partes = versos
      .split(ingles ? /,|\band\b|\.(?=\s)/ : /\.|,|\by\b/)
      .map((p) => p.trim())
      .filter(Boolean);
    let capActual = cap;
    for (const parte of partes) {
      const piezas = parte.split('-').map((p) => p.trim()).filter(Boolean);
      if (!piezas.length) continue;
      const inicio = piezas[0];
      const fin = piezas[piezas.length - 1];
      // ¿El final cruza a otro capítulo? ("6:2" o "6, 2" ya separado arriba en español)
      let capFin = capActual;
      let finVerso = fin;
      if (ingles && fin.includes(':')) {
        const [c, v] = fin.split(':');
        capFin = numero(c);
        finVerso = v;
      }
      const desde = numero(inicio.includes(':') ? inicio.split(':')[1] : inicio);
      const hasta = numero(finVerso);
      if (Number.isNaN(desde)) continue;
      tramos.push({
        cap: capActual,
        desde,
        capHasta: capFin,
        hasta: Number.isNaN(hasta) ? desde : hasta,
        etiquetaDesde: inicio.replace(/^\d+:/, ''),
        etiquetaHasta: piezas.length > 1 ? finVerso : '',
      });
      capActual = capFin;
    }
  }
  return tramos.length ? { libro, tramos, original } : null;
}

/** Escribe la cita en el idioma pedido. corta: "Is 40, 1-5. 9-11"; larga: "Isaías 40, 1-5. 9-11". */
export function escribirCita(cita: Cita, idioma: Idioma, corta = false): string {
  // Un salmo se cita en singular: "Salmo 85", "Psalm 85"
  const largo = cita.libro.codigo === 'PSA' ? (idioma === 'es' ? 'Salmo' : 'Psalm') : idioma === 'es' ? cita.libro.es : cita.libro.en;
  const nombre = corta ? (idioma === 'es' ? cita.libro.esAbr : cita.libro.enAbr) : largo;
  const sepCapVerso = idioma === 'es' ? ', ' : ':';
  const sepPartes = idioma === 'es' ? '. ' : ', ';
  const grupos: string[] = [];
  let capAnterior: number | null = null;
  let actual: string[] = [];
  const cerrar = () => {
    if (actual.length) grupos.push(actual.join(sepPartes));
    actual = [];
  };
  for (const t of cita.tramos) {
    const d = t.etiquetaDesde || String(t.desde);
    const h = t.etiquetaHasta || (t.hasta !== t.desde ? String(t.hasta) : '');
    if (t.hasta === 999) {
      cerrar();
      grupos.push(capTexto(t.cap));
      capAnterior = t.cap;
      continue;
    }
    let texto: string;
    if (t.capHasta !== t.cap) {
      texto = idioma === 'es' ? `${d} – ${capTexto(t.capHasta)}, ${h}` : `${d}–${capTexto(t.capHasta)}:${h}`;
    } else {
      texto = h ? `${d}-${h}` : d;
    }
    if (capAnterior !== t.cap) {
      cerrar();
      actual.push(`${capTexto(t.cap)}${sepCapVerso}${texto}`);
    } else {
      actual.push(texto);
    }
    capAnterior = t.capHasta;
  }
  cerrar();
  return `${nombre} ${grupos.join('; ')}`;
}

/** Atajo: de un texto en cualquier formato a la cita escrita en el idioma pedido. */
export function traducirCita(texto: string | null | undefined, idioma: Idioma, corta = false): string {
  const c = leerCita(texto);
  return c ? escribirCita(c, idioma, corta) : (texto || '').split('|')[0].trim();
}

/**
 * Numeración: el leccionario (y las Biblias católicas en español) siguen la numeración hebrea del
 * Antiguo Testamento; las Biblias abiertas que usamos (WEB y su traducción) siguen la inglesa.
 * Cada regla: [libro, capítulo hebreo, desde, hasta, capítulo inglés, cuánto sumar al versículo].
 */
const EQUIVALENCIAS: Array<[string, number, number, number, number, number]> = [
  ['GEN', 32, 1, 1, 31, 54], ['GEN', 32, 2, 33, 32, -1],
  ['EXO', 7, 26, 29, 8, -25], ['EXO', 8, 1, 28, 8, 4], ['EXO', 21, 37, 37, 22, -36], ['EXO', 22, 1, 30, 22, 1],
  ['LEV', 5, 20, 26, 6, -19], ['LEV', 6, 1, 23, 6, 7],
  ['NUM', 17, 1, 15, 16, 35], ['NUM', 17, 16, 28, 17, -15], ['NUM', 30, 1, 1, 29, 39], ['NUM', 30, 2, 17, 30, -1],
  ['DEU', 13, 1, 1, 12, 31], ['DEU', 13, 2, 19, 13, -1], ['DEU', 23, 1, 1, 22, 29], ['DEU', 23, 2, 26, 23, -1],
  ['1SA', 21, 1, 1, 20, 41], ['1SA', 21, 2, 16, 21, -1], ['1SA', 24, 1, 1, 23, 28], ['1SA', 24, 2, 23, 24, -1],
  ['2SA', 19, 1, 1, 18, 32], ['2SA', 19, 2, 44, 19, -1],
  ['1KI', 5, 1, 14, 4, 20], ['1KI', 5, 15, 32, 5, -14],
  ['1CH', 5, 27, 41, 6, -26], ['1CH', 6, 1, 66, 6, 15],
  ['2CH', 1, 18, 18, 2, -17], ['2CH', 2, 1, 17, 2, 1],
  ['NEH', 3, 33, 38, 4, -32], ['NEH', 4, 1, 17, 4, 6], ['NEH', 10, 1, 1, 9, 37], ['NEH', 10, 2, 40, 10, -1],
  ['JOB', 40, 25, 32, 41, -24], ['JOB', 41, 1, 26, 41, 8],
  ['ECC', 4, 17, 17, 5, -16], ['ECC', 5, 1, 19, 5, 1],
  ['SNG', 7, 1, 1, 6, 12], ['SNG', 7, 2, 14, 7, -1],
  ['ISA', 8, 23, 23, 9, -22], ['ISA', 9, 1, 20, 9, 1], ['ISA', 63, 19, 19, 64, -18], ['ISA', 64, 1, 11, 64, 1],
  ['JER', 8, 23, 23, 9, -22], ['JER', 9, 1, 25, 9, 1],
  ['EZK', 21, 1, 5, 20, 44], ['EZK', 21, 6, 37, 21, -5],
  ['HOS', 2, 1, 2, 1, 9], ['HOS', 2, 3, 25, 2, -2], ['HOS', 12, 1, 1, 11, 11], ['HOS', 12, 2, 15, 12, -1],
  ['HOS', 14, 1, 1, 13, 15], ['HOS', 14, 2, 10, 14, -1],
  ['JOL', 3, 1, 5, 2, 27], ['JOL', 4, 1, 21, 3, 0],
  ['JON', 2, 1, 1, 1, 16], ['JON', 2, 2, 11, 2, -1],
  ['MIC', 4, 14, 14, 5, -13], ['MIC', 5, 1, 14, 5, 1],
  ['NAM', 2, 1, 1, 1, 14], ['NAM', 2, 2, 14, 2, -1],
  ['ZEC', 2, 1, 4, 1, 17], ['ZEC', 2, 5, 17, 2, -4],
  ['MAL', 3, 19, 24, 4, -18],
  // Ester griega: la adición C (oraciones de Mardoqueo y Ester) va en 4, 18-47
  ['EST', 1003, 1, 30, 4, 17],
  // Romanos: la doxología final (16, 25-27) está en 14, 24-26 en la WEB
  ['ROM', 16, 25, 27, 14, -1],
];

/** Lleva un versículo de la numeración del leccionario a la de la Biblia abierta. null = no existe ahí. */
export function equivalencia(codigo: string, cap: number, v: number): { cap: number; v: number } | null {
  if (codigo === 'PSA') {
    const real = v - desfaseSalmo(cap);
    return real < 1 ? null : { cap, v: real }; // v < 1: era el título del salmo
  }
  for (const [libro, c, desde, hasta, capEn, suma] of EQUIVALENCIAS) {
    if (libro === codigo && c === cap && v >= desde && v <= hasta) return { cap: capEn, v: v + suma };
  }
  return { cap, v };
}

/**
 * Salmos: el leccionario numera los versículos como el texto hebreo, que cuenta el título del
 * salmo; las Biblias abiertas (WEB y su traducción al español) no. Esta tabla da cuánto restar.
 */
const SALMOS_MAS_UNO = new Set([
  3, 4, 5, 6, 7, 8, 9, 12, 13, 18, 19, 20, 21, 22, 30, 31, 34, 36, 38, 39, 40, 41, 42, 44, 45, 46, 47, 48, 49,
  53, 55, 56, 57, 58, 59, 61, 62, 63, 64, 65, 67, 68, 69, 70, 75, 76, 77, 80, 81, 83, 84, 85, 88, 89, 92, 102, 108,
  140, 142,
]);
const SALMOS_MAS_DOS = new Set([51, 52, 54, 60]);
export function desfaseSalmo(salmo: number) {
  return SALMOS_MAS_DOS.has(salmo) ? 2 : SALMOS_MAS_UNO.has(salmo) ? 1 : 0;
}
