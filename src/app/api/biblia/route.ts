import { NextResponse } from 'next/server';
import { capitulo, capitulosDe, pasaje, versionBiblia } from '../../../lib/biblia';
import { libroPorCodigo, type Idioma } from '../../../lib/citas';

/**
 * Biblia católica abierta.
 *   GET /api/biblia?libro=JHN&cap=1&lang=es   → un capítulo (para el lector)
 *   GET /api/biblia?cita=Lc 1, 26-38&lang=en  → el pasaje de una cita
 * El texto es de dominio público (eBible.org); cambia solo cuando se actualizan los datos.
 */
const CACHE = { 'Cache-Control': 'public, s-maxage=604800, stale-while-revalidate=86400' };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const idioma: Idioma = searchParams.get('lang') === 'en' ? 'en' : 'es';
  const version = versionBiblia(idioma);
  const fuente = { name: version.nombre, license: version.licencia, url: version.fuente, adaptation: version.adaptacion };

  const cita = searchParams.get('cita');
  if (cita) {
    const p = pasaje(cita, idioma);
    if (!p) return NextResponse.json({ error: 'No se encontró esa cita' }, { status: 404 });
    return NextResponse.json({ ...p, bible: fuente }, { headers: CACHE });
  }

  const libro = libroPorCodigo(searchParams.get('libro') || '');
  if (!libro) return NextResponse.json({ error: 'Falta el libro (código, p. ej. JHN)' }, { status: 400 });
  const total = capitulosDe(libro.codigo, idioma);
  const cap = Math.min(Math.max(parseInt(searchParams.get('cap') || '1', 10) || 1, 1), total || 1);
  const versos = capitulo(libro.codigo, cap, idioma);
  if (!versos.length) return NextResponse.json({ error: 'Capítulo no disponible' }, { status: 404 });
  return NextResponse.json(
    {
      libro: { codigo: libro.codigo, nombre: idioma === 'en' ? libro.en : libro.es, abreviatura: idioma === 'en' ? libro.enAbr : libro.esAbr },
      cap,
      capitulos: total,
      versos,
      bible: fuente,
    },
    { headers: CACHE }
  );
}
