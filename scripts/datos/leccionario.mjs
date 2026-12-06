#!/usr/bin/env node
/**
 * Leccionario: las citas de las lecturas de cada día, más el nombre, color y tiempo litúrgico.
 *
 *   node scripts/datos/leccionario.mjs            (este año y el siguiente)
 *   node scripts/datos/leccionario.mjs 2026 2027
 *
 * Fuentes (abiertas y mantenidas):
 *   - Citas de cada día: cpbjr/catholic-readings-api (MIT) — https://github.com/cpbjr/catholic-readings-api
 *   - Nombre, color, tiempo y aclamación: Liturgical Calendar API (Apache-2.0)
 *     https://github.com/Liturgical-Calendar/LiturgicalCalendarAPI
 *
 * Salida: src/data/leccionario/{año}.json con una entrada por día ("MM-DD").
 * Las citas se guardan como vienen (en inglés); el sitio las convierte al idioma de quien lee.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DESTINO = join(RAIZ, 'src', 'data', 'leccionario');
const LECTURAS = 'https://cpbjr.github.io/catholic-readings-api/readings';
const LITCAL = 'https://litcal.johnromanodorazio.com/api/dev';

const DIAS = { Sunday: 'Domingo', Monday: 'Lunes', Tuesday: 'Martes', Wednesday: 'Miércoles', Thursday: 'Jueves', Friday: 'Viernes', Saturday: 'Sábado' };
const DIAS_ES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const TIEMPOS = { ADVENT: 'Adviento', CHRISTMAS: 'Navidad', LENT: 'Cuaresma', EASTER_TRIDUUM: 'Triduo Pascual', EASTER: 'Pascua', ORDINARY_TIME: 'Tiempo Ordinario' };
const COLORES = { purple: 'morado', white: 'blanco', red: 'rojo', green: 'verde', rose: 'rosa', pink: 'rosa', black: 'negro' };

async function json(url, opciones = {}, intentos = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { ...opciones, signal: AbortSignal.timeout(150000) });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`${r.status}`);
      return await r.json();
    } catch (e) {
      if (i >= intentos) throw new Error(`${url}: ${e.message}`);
      await new Promise((res) => setTimeout(res, 1500 * i));
    }
  }
}

// Nombre en español de las ferias (LitCal solo traduce domingos, solemnidades, fiestas y memorias)
function nombreFeria(clave, fecha) {
  const dia = DIAS_ES[fecha.getUTCDay()];
  let m;
  if ((m = clave.match(/^(Ord|Advent|Lent|Easter)Weekday(\d+)(\w+day)$/))) {
    const tiempo = { Ord: 'del Tiempo Ordinario', Advent: 'de Adviento', Lent: 'de Cuaresma', Easter: 'de Pascua' }[m[1]];
    return `${DIAS[m[3]]} de la ${m[2]}.ª semana ${tiempo}`;
  }
  if ((m = clave.match(/^AdventWeekdayDec(\d+)$/))) return `${dia} ${m[1]} de diciembre (Adviento)`;
  if ((m = clave.match(/^ChristmasWeekdayDec(\d+)$/))) return `Octava de Navidad: ${dia} ${m[1]} de diciembre`;
  if ((m = clave.match(/^(?:ChristmasWeekdayJan|DayAfterEpiphanyJan)(\d+)$/))) return `${dia} ${m[1]} de enero (Tiempo de Navidad)`;
  if ((m = clave.match(/^(Thursday|Friday|Saturday)AfterAshWednesday$/))) return `${DIAS[m[1]]} después de Ceniza`;
  if (/^SatMemBVM/.test(clave)) return 'Memoria de Santa María en sábado';
  return null;
}

// Limpia detalles de las traducciones de LitCal ("En la Inmaculada…", punto final)
const limpiarNombre = (n) => (n ? n.replace(/^En (la|el) /, '').replace(/\.\s*$/, '').trim() : n);
// Para comparar citas: sin espacios, guiones largos ni letras de medio versículo
const clave = (c) => (c || '').toLowerCase().replace(/[—–]/g, '-').replace(/[\sa-e](?=[,;\s]|$)/g, '').replace(/\s+/g, '');

const vacia = (r) => !r || typeof r === 'string' || !(r.first_reading || r.gospel);

async function anio(año) {
  process.stdout.write(`${año}: calendario… `);
  const [cal, nombres] = await Promise.all([
    json(`${LITCAL}/calendar/${año}?year_type=CIVIL`, { headers: { Accept: 'application/json', 'Accept-Language': 'en' } }),
    json(`${LITCAL}/events?locale=es`, { headers: { Accept: 'application/json' } }),
  ]);
  const nombreEs = Object.fromEntries((nombres?.litcal_events || []).map((e) => [e.event_key, e.name]));

  // Evento principal de cada día: el de mayor rango, sin las misas vespertinas de vigilia
  const porDia = {};
  for (const e of cal?.litcal || []) {
    if (/_vigil$/.test(e.event_key)) continue;
    const d = String(e.date).slice(5, 10);
    if (!porDia[d] || (e.grade ?? 0) > (porDia[d].grade ?? 0)) porDia[d] = e;
  }

  const salida = { _fuentes: { citas: 'cpbjr/catholic-readings-api (MIT)', calendario: 'Liturgical Calendar API (Apache-2.0)' }, generado: new Date().toISOString(), dias: {} };
  let conCitas = 0;
  process.stdout.write('lecturas… ');
  for (let f = new Date(Date.UTC(año, 0, 1)); f.getUTCFullYear() === año; f.setUTCDate(f.getUTCDate() + 1)) {
    const mmdd = f.toISOString().slice(5, 10);
    const [lect, ev] = [await json(`${LECTURAS}/${año}/${mmdd}.json`), porDia[mmdd]];
    const r = lect?.readings || {};
    const simple = ev && !vacia(ev.readings) ? ev.readings : null;
    const dia = {
      nombre: {
        es: limpiarNombre((ev && (nombreEs[ev.event_key] || nombreFeria(ev.event_key, f))) || null),
        en: ev?.name || null,
      },
      tiempo: ev?.liturgical_season ? { es: TIEMPOS[ev.liturgical_season] || null, en: ev.liturgical_season } : null,
      color: ev?.color?.[0] ? { es: COLORES[ev.color[0]] || ev.color[0], en: ev.color[0] } : null,
      rango: ev?.grade ?? null,
      ciclo: ev?.liturgical_year || null,
      citas: {
        primera: r.firstReading || simple?.first_reading || null,
        salmo: r.psalm || simple?.responsorial_psalm || null,
        segunda: r.secondReading || simple?.second_reading || null,
        // la aclamación de LitCal solo vale si su evangelio es el mismo del día
        aclamacion: simple?.gospel_acclamation && (!r.gospel || clave(simple.gospel) === clave(r.gospel)) ? simple.gospel_acclamation : null,
        evangelio: r.gospel || simple?.gospel || null,
      },
    };
    if (dia.citas.primera && dia.citas.evangelio) conCitas++;
    salida.dias[mmdd] = dia;
  }
  mkdirSync(DESTINO, { recursive: true });
  writeFileSync(join(DESTINO, `${año}.json`), JSON.stringify(salida));
  console.log(`${Object.keys(salida.dias).length} días, ${conCitas} con citas completas`);
}

const años = process.argv.slice(2).map(Number).filter(Boolean);
const este = new Date().getFullYear();
for (const a of años.length ? años : [este, este + 1]) {
  await anio(a).catch((e) => {
    console.error(`\nNo se pudo generar ${a}:`, e.message);
    process.exitCode = 1;
  });
}
