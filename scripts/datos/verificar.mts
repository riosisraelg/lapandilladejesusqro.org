/**
 * Verifica que los datos abiertos funcionen juntos antes de publicarlos:
 *   1. Cada cita del leccionario (todos los años generados) se resuelve en la Biblia, en español e inglés.
 *   2. Los 20 misterios del rosario tienen su pasaje en los dos idiomas.
 *
 *   npx --yes tsx scripts/datos/verificar.mts
 *
 * Sale con error (código 1) si se resuelven menos del 99 % de las citas o falta algún misterio,
 * para que la Action de GitHub no proponga datos rotos.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pasaje } from '../../src/lib/biblia';
import { leerCita } from '../../src/lib/citas';
import PASAJES_ROSARIO from '../../src/data/biblia/rosario.json';

const DIR = join(process.cwd(), 'src', 'data', 'leccionario');
const MINIMO = 0.99;

let total = 0;
let resueltas = 0;
const fallas = new Map<string, string[]>();

// 1. Leccionario: cada año generado (2026.json, 2027.json, …)
const años = readdirSync(DIR).filter((f) => /^\d{4}\.json$/.test(f)).sort();
for (const archivo of años) {
  const dias: Record<string, { citas: Record<string, string | null> }> = JSON.parse(readFileSync(join(DIR, archivo), 'utf8')).dias;
  for (const [mmdd, dia] of Object.entries(dias)) {
    for (const [parte, cita] of Object.entries(dia.citas)) {
      if (!cita) continue;
      total++;
      const es = pasaje(cita, 'es');
      const en = pasaje(cita, 'en');
      // Si la cita pide un tramo y llega mucho menos texto, la numeración no cuadró (ver EQUIVALENCIAS en src/lib/citas.ts)
      const c = leerCita(cita);
      const esperados = c ? c.tramos.reduce((s, t) => s + (t.capHasta === t.cap && t.hasta !== 999 ? t.hasta - t.desde + 1 : 0), 0) : 0;
      const corta = !!es && esperados > 0 && es.versos.length < esperados * 0.5;
      if (es && en && !corta) {
        resueltas++;
      } else {
        const lista = fallas.get(cita) || [];
        lista.push(`${archivo.slice(0, 4)}-${mmdd} ${parte}`);
        fallas.set(cita, lista);
      }
    }
  }
}

// 2. Rosario: los 20 pasajes, en los dos idiomas y con texto
const pasajes = Object.entries(PASAJES_ROSARIO as Record<string, { es: { texto: string }; en: { texto: string } }>);
const rosarioIncompleto = pasajes.filter(([, p]) => !p.es?.texto || !p.en?.texto).map(([c]) => c);

const porcentaje = total ? resueltas / total : 0;
console.log(`Leccionario (${años.map((a) => a.slice(0, 4)).join(', ')}): ${resueltas} de ${total} citas resueltas (${(porcentaje * 100).toFixed(1)} %)`);
for (const [cita, dias] of fallas) console.log(`  ✗ ${cita}  ← ${dias.slice(0, 3).join(', ')}${dias.length > 3 ? '…' : ''}`);
console.log(`Rosario: ${pasajes.length - rosarioIncompleto.length} de 20 pasajes completos`);
for (const c of rosarioIncompleto) console.log(`  ✗ ${c}`);

if (porcentaje < MINIMO || pasajes.length < 20 || rosarioIncompleto.length) {
  console.error('\nLos datos no pasan la verificación.');
  process.exit(1);
}
console.log('\nDatos verificados.');
