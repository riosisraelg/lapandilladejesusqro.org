/**
 * Biblia católica abierta (solo servidor): lee el texto de src/data/biblia, generado con
 * `node scripts/datos/biblia.mjs` desde eBible.org (dominio público).
 *   - es: Santa Biblia libre Latinoamericano (con "Yahvé" → "el Señor")
 *   - en: World English Bible, Catholic Edition
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import meta from '../data/biblia/meta.json';
import { type Cita, type Idioma, equivalencia, escribirCita, leerCita, libroPorCodigo } from './citas';

export interface Verso {
  cap: number;
  v: number;
  texto: string;
  /** Empieza párrafo nuevo */
  parrafo?: boolean;
}

export interface Pasaje {
  cita: string;
  citaCorta: string;
  versos: Verso[];
  /** El texto corrido: párrafos separados por línea en blanco, versos de poesía por salto de línea */
  texto: string;
}

interface DatosLibro {
  capitulos: Record<string, Record<string, string>>;
  parrafos: Record<string, number[]>;
}

const DIR = join(process.cwd(), 'src', 'data', 'biblia');
const cache = new Map<string, DatosLibro>();

function libro(idioma: Idioma, codigo: string): DatosLibro | null {
  const clave = `${idioma}/${codigo}`;
  if (!cache.has(clave)) {
    try {
      cache.set(clave, JSON.parse(readFileSync(join(DIR, idioma, `${codigo}.json`), 'utf8')));
    } catch {
      return null;
    }
  }
  return cache.get(clave)!;
}

export const versionBiblia = (idioma: Idioma) => meta.versiones[idioma];

/** Capítulos de un libro (para el lector) */
export function capitulosDe(codigo: string, idioma: Idioma = 'es'): number {
  const d = libro(idioma, codigo);
  return d ? Object.keys(d.capitulos).length : 0;
}

/** Un capítulo completo */
export function capitulo(codigo: string, cap: number, idioma: Idioma): Verso[] {
  const d = libro(idioma, codigo);
  const c = d?.capitulos[String(cap)];
  if (!c) return [];
  const parrafos = new Set(d!.parrafos[String(cap)] || []);
  return Object.entries(c)
    .map(([v, texto]) => ({ cap, v: Number(v), texto, parrafo: parrafos.has(Number(v)) }))
    .sort((a, b) => a.v - b.v);
}

function versosDeCita(cita: Cita, idioma: Idioma): Verso[] {
  const d = libro(idioma, cita.libro.codigo);
  if (!d) return [];
  const salida: Verso[] = [];
  const vistos = new Set<string>();
  for (const t of cita.tramos) {
    for (let c = t.cap; c <= t.capHasta; c++) {
      const ini = c === t.cap ? t.desde : 1;
      const fin = c === t.capHasta ? t.hasta : 999;
      let faltan = 0;
      for (let v = ini; v <= fin; v++) {
        // numeración del leccionario → numeración de la Biblia abierta
        const eq = equivalencia(cita.libro.codigo, c, v);
        if (!eq) continue;
        const texto = d.capitulos[String(eq.cap)]?.[String(eq.v)];
        if (!texto) {
          if (fin === 999 && ++faltan > 2) break; // fin del capítulo
          continue;
        }
        faltan = 0;
        const clave = `${eq.cap}:${eq.v}`;
        if (vistos.has(clave)) continue; // "3ab, 3cd" no repite el versículo
        vistos.add(clave);
        const parrafos = d.parrafos[String(eq.cap)] || [];
        salida.push({ cap: eq.cap, v: eq.v, texto, parrafo: parrafos.includes(eq.v) });
      }
    }
  }
  return salida;
}

/** Une los versos en texto corrido */
export function unirVersos(versos: Verso[]): string {
  let texto = '';
  versos.forEach((v, i) => {
    if (i === 0) texto = v.texto;
    else texto += (v.parrafo || v.texto.includes('\n') ? '\n\n' : ' ') + v.texto;
  });
  return texto.trim();
}

/** El pasaje de una cita, en el idioma pedido. null si la cita no se entiende o no hay texto. */
export function pasaje(textoCita: string | null | undefined, idioma: Idioma): Pasaje | null {
  const cita = leerCita(textoCita);
  if (!cita || !libroPorCodigo(cita.libro.codigo)) return null;
  const versos = versosDeCita(cita, idioma);
  if (!versos.length) return null;
  return {
    cita: escribirCita(cita, idioma),
    citaCorta: escribirCita(cita, idioma, true),
    versos,
    texto: unirVersos(versos),
  };
}
