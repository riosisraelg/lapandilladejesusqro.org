#!/usr/bin/env node
/**
 * Biblia católica abierta: descarga la última versión de eBible.org y la convierte a JSON.
 *
 *   node scripts/datos/biblia.mjs
 *
 * Fuentes (dominio público, mantenidas y actualizadas por eBible.org):
 *   - es: Santa Biblia libre Latinoamericano (spabll) — incluye los deuterocanónicos.
 *   - en: World English Bible, Catholic Edition (eng-web-c).
 *
 * Salida: src/data/biblia/{es,en}/{CODIGO}.json y src/data/biblia/meta.json
 * Solo se guardan los 73 libros del canon católico (ver src/data/biblia/libros.json).
 * En español, el nombre divino "Yahvé" se cambia por "el Señor", como pide la Iglesia para
 * el uso litúrgico (Congregación para el Culto Divino, 2008). El texto es de dominio público
 * y la adaptación queda anotada en meta.json.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DESTINO = join(RAIZ, 'src', 'data', 'biblia');
const { libros: LIBROS } = JSON.parse(readFileSync(join(DESTINO, 'libros.json'), 'utf8'));

const VERSIONES = {
  es: {
    id: 'spabll',
    nombre: 'Santa Biblia libre Latinoamericano',
    licencia: 'Dominio público',
    adaptacion: 'Nombre divino "Yahvé" → "el Señor" (uso litúrgico católico).',
  },
  en: {
    id: 'eng-web-c',
    nombre: 'World English Bible, Catholic Edition',
    licencia: 'Public Domain ("World English Bible" is a trademark of eBible.org)',
    adaptacion: null,
  },
};

// ── USFM → versículos ────────────────────────────────────────────────────────
function limpiarEnLinea(t) {
  return t
    .replace(/\\f\s.*?\\f\*/gs, '') // notas
    .replace(/\\x\s.*?\\x\*/gs, '') // referencias cruzadas
    .replace(/\\fig\s.*?\\fig\*/gs, '')
    .replace(/\|[^\\|]*?(?=\\\+?[a-z0-9]+\*)/g, '') // atributos: \w palabra|strong="H123"\w*
    .replace(/\\\+?[a-z0-9]+\*?/g, ' ') // cualquier otro marcador (\w, \wj, \nd, \add…)
    .replace(/[ \t]+/g, ' ');
}

function leerLibro(usfm) {
  const capitulos = {};
  const parrafos = {};
  let cap = null;
  let verso = null;
  let nuevoParrafo = false;

  // Una línea por marcador de bloque; \v puede venir en medio de una línea
  const fichas = usfm.replace(/\r/g, '').split(/(?=\\(?:c|v|p|m|pi\d?|q\d?|qr|qc|li\d?|nb|b|s\d?|d|ms\d?|mr|r|sp|cl|cp|id|h|toc\d|mt\d?|ide|rem|is\d?|ip|iot|io\d?|ie)\b)/);
  for (const ficha of fichas) {
    const m = ficha.match(/^\\([a-z]+\d?)\b\s*/);
    if (!m) continue;
    const marca = m[1];
    let resto = ficha.slice(m[0].length);

    if (marca === 'c') {
      cap = resto.trim().split(/\s+/)[0];
      capitulos[cap] = {};
      parrafos[cap] = [];
      verso = null;
      nuevoParrafo = true;
      continue;
    }
    if (!cap) continue;
    if (/^(s\d?|d|ms\d?|mr|r|sp|cl|cp|id|h|toc\d|mt\d?|ide|rem|is\d?|ip|iot|io\d?|ie)$/.test(marca)) continue; // títulos y encabezados
    if (/^(p|m|pi\d?|nb|b|li\d?)$/.test(marca)) nuevoParrafo = true;
    if (/^(q\d?|qr|qc)$/.test(marca) && verso && capitulos[cap][verso]) {
      // poesía: salto de línea dentro del versículo
      capitulos[cap][verso] += '\n';
    }
    if (marca === 'v') {
      const n = resto.match(/^(\S+)\s*/);
      if (!n) continue;
      verso = n[1].split('-')[0];
      resto = resto.slice(n[0].length);
      capitulos[cap][verso] = '';
      if (nuevoParrafo) parrafos[cap].push(Number(verso));
      nuevoParrafo = false;
    }
    if (verso && resto.trim()) capitulos[cap][verso] += limpiarEnLinea(resto);
  }

  for (const c of Object.keys(capitulos)) {
    for (const v of Object.keys(capitulos[c])) {
      capitulos[c][v] = capitulos[c][v]
        .normalize('NFC')
        .split('\n')
        .map((l) =>
          l
            .replace(/\s+/g, ' ')
            .replace(/\s+([,.;:!?»”’)\]])/g, '$1') // sin espacio antes de la puntuación
            .replace(/([“«‘¿¡(\[])\s+/g, '$1') // ni después de signos de apertura
            .trim()
        )
        .filter(Boolean)
        .join('\n');
    }
  }
  return { capitulos, parrafos };
}

// ── "Yahvé" → "el Señor" ─────────────────────────────────────────────────────
function senor(texto) {
  // \b de JavaScript no reconoce letras acentuadas: se usan límites con \p{L} y la bandera u
  const Y = '(?:Yahvé|Yahveh|Jehová|Yah)(?![\\p{L}])';
  const antes = '(?<![\\p{L}])';
  const re = (p) => new RegExp(p, 'gu');
  let t = texto.normalize('NFC');
  t = t.replace(re(`${antes}de ${Y}`), 'del Señor');
  t = t.replace(re(`${antes}a ${Y}`), 'al Señor');
  t = t.replace(re(`${antes}([Oo])h ${Y}`), '$1h Señor');
  // vocativo: "Yahvé, …" al empezar o entre comas
  t = t.replace(re(`(^|[“«"¡¿(\\n]\\s*)${Y}(?=\\s*[,!?])`), '$1Señor');
  t = t.replace(re(`(,\\s*)${Y}(?=\\s*[,!?.])`), '$1Señor');
  // al inicio de oración
  t = t.replace(re(`(^|[.!?:;]\\s+|[“«"¡¿(\\n]\\s*)${Y}`), '$1El Señor');
  // el resto
  t = t.replace(re(`${antes}${Y}`), 'el Señor');
  return t;
}

// ── Principal ────────────────────────────────────────────────────────────────
async function descargar(id, carpeta) {
  const url = `https://ebible.org/Scriptures/${id}_usfm.zip`;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} respondió ${r.status}`);
  const zip = join(carpeta, `${id}.zip`);
  writeFileSync(zip, Buffer.from(await r.arrayBuffer()));
  const dir = join(carpeta, id);
  mkdirSync(dir, { recursive: true });
  execFileSync('unzip', ['-oq', zip, '-d', dir]);
  return dir;
}

async function fechaActualizacion(id) {
  try {
    const html = await (await fetch(`https://ebible.org/find/details.php?id=${id}`)).text();
    return html.match(/(\d{4}-\d{2}-\d{2})\s*(?:<[^>]+>\s*)*Last updated/i)?.[1]
      || html.match(/Last updated\s*(?:<[^>]+>\s*)*(\d{4}-\d{2}-\d{2})/i)?.[1]
      || null;
  } catch {
    return null;
  }
}

async function main() {
  const temp = mkdtempSync(join(tmpdir(), 'biblia-'));
  // Sin marca de tiempo propia: así el archivo solo cambia cuando cambia la fuente
  const meta = { versiones: {} };
  try {
    for (const [idioma, v] of Object.entries(VERSIONES)) {
      process.stdout.write(`${idioma}: descargando ${v.id}… `);
      const dir = await descargar(v.id, temp);
      const archivos = readdirSync(dir);
      const salida = join(DESTINO, idioma);
      rmSync(salida, { recursive: true, force: true });
      mkdirSync(salida, { recursive: true });

      let versos = 0;
      for (const libro of LIBROS) {
        const archivo = archivos.find((a) => new RegExp(`^\\d+-${libro.archivo}${v.id}\\.usfm$`, 'i').test(a));
        if (!archivo) throw new Error(`${v.id}: falta el libro ${libro.codigo} (${libro.archivo})`);
        const datos = leerLibro(readFileSync(join(dir, archivo), 'utf8'));
        if (idioma === 'es') {
          for (const c of Object.keys(datos.capitulos)) {
            for (const n of Object.keys(datos.capitulos[c])) datos.capitulos[c][n] = senor(datos.capitulos[c][n]);
          }
        }
        versos += Object.values(datos.capitulos).reduce((s, c) => s + Object.keys(c).length, 0);
        writeFileSync(join(salida, `${libro.codigo}.json`), JSON.stringify(datos));
      }

      meta.versiones[idioma] = {
        id: v.id,
        nombre: v.nombre,
        licencia: v.licencia,
        adaptacion: v.adaptacion,
        fuente: `https://ebible.org/find/details.php?id=${v.id}`,
        actualizadaEnFuente: await fechaActualizacion(v.id),
        libros: LIBROS.length,
        versiculos: versos,
      };
      console.log(`${LIBROS.length} libros, ${versos} versículos`);
    }
    writeFileSync(join(DESTINO, 'meta.json'), JSON.stringify(meta, null, 2) + '\n');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

main().catch((e) => {
  console.error('\nNo se pudo actualizar la Biblia:', e.message);
  process.exit(1);
});
