/**
 * Textos bíblicos del Santo Rosario, tomados de la Biblia católica abierta (src/data/biblia).
 *
 *   npx --yes tsx scripts/datos/rosario.mts
 *
 * Lee las citas de cada misterio en src/data/oracionesData.ts (MISTERIOS_DATA) y guarda el pasaje
 * en español e inglés en src/data/biblia/rosario.json. Correr después de actualizar la Biblia.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MISTERIOS_DATA } from '../../src/data/oracionesData';
import { pasaje } from '../../src/lib/biblia';

const salida: Record<string, { es: { cita: string; citaCorta: string; texto: string }; en: { cita: string; citaCorta: string; texto: string } }> = {};
let faltan = 0;
for (const info of Object.values(MISTERIOS_DATA)) {
  for (const m of info.mysteries) {
    const es = pasaje(m.biblicalRef, 'es');
    const en = pasaje(m.biblicalRef, 'en');
    if (!es || !en) {
      console.error(`Sin texto para ${m.biblicalRef} (${m.title})`);
      faltan++;
      continue;
    }
    salida[m.biblicalRef] = {
      es: { cita: es.cita, citaCorta: es.citaCorta, texto: es.texto },
      en: { cita: en.cita, citaCorta: en.citaCorta, texto: en.texto },
    };
  }
}
writeFileSync(join(process.cwd(), 'src', 'data', 'biblia', 'rosario.json'), JSON.stringify(salida, null, 2) + '\n');
console.log(`Rosario: ${Object.keys(salida).length} pasajes${faltan ? `, ${faltan} sin texto` : ''}`);
if (faltan) process.exitCode = 1;
