/**
 * Imagen para compartir (Open Graph) de los eventos: el "boleto" de la ventana de cada evento
 * (src/app/calendario/EventoCalendario.tsx) en 1200×630.
 *
 *   /api/og?title=&date=YYYY-MM-DD&time=&location=&category=Oración|Solemnidad
 *
 * - Misma tipografía que el sitio (Josefin Sans y Literata, licencia OFL; archivos en ./fuentes).
 * - El título se acomoda solo: se prueba de mayor a menor tamaño hasta que quepa,
 *   y si aun así no cabe se corta por palabras con "…".
 * - Sin fecha (p. ej. el calendario completo) se muestra el logo en lugar del día.
 */
import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Colores de src/components/recursos/recursos.css
const C = {
  papel: '#f1efea',
  casco: '#724629',
  cascoHondo: '#2d1d13',
  cascoClaro: '#8d613c',
  triplay: '#e8dfd1',
  oro: '#d2a86a',
  oroClaro: '#e2c08a',
  etiquetaFondo: '#f1e2c2',
  etiquetaTexto: '#6d4a10',
};

const ANCHO = 1200;
const ALTO = 630;
const MARGEN = 36; // papel alrededor del boleto
const RELLENO_X = 60;
const COLUMNA_FECHA = 230;
const SEPARACION = 52;
const ANCHO_TITULO = ANCHO - 2 * MARGEN - 2 * RELLENO_X - COLUMNA_FECHA - SEPARACION; // ≈ 726 px

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ── Fuentes e ícono (se leen una vez por instancia) ─────────────────────────
const RAIZ = process.cwd();
let recursos: Promise<{ fuentes: { name: string; data: Buffer; weight: 400 | 600 | 700 }[]; icono: string }> | null = null;
function cargarRecursos() {
  recursos ??= (async () => {
    const leer = (f: string) => readFile(join(RAIZ, 'src/app/api/og/fuentes', f));
    const [j600, j700, l400, png] = await Promise.all([
      leer('josefin-sans-latin-600-normal.woff'),
      leer('josefin-sans-latin-700-normal.woff'),
      leer('literata-latin-400-normal.woff'),
      readFile(join(RAIZ, 'public/icons/icon-192.png')),
    ]);
    return {
      fuentes: [
        { name: 'Josefin Sans', data: j600, weight: 600 },
        { name: 'Josefin Sans', data: j700, weight: 700 },
        { name: 'Literata', data: l400, weight: 400 },
      ],
      icono: `data:image/png;base64,${png.toString('base64')}`,
    };
  })();
  return recursos;
}

// ── Que el título quepa ─────────────────────────────────────────────────────
/** Ancho aproximado de una palabra en Josefin Sans Bold, en "em". */
function anchoPalabra(p: string): number {
  let w = 0;
  for (const ch of p) {
    if (/[iljíïI.,:;'!|]/.test(ch)) w += 0.27;
    else if (/[mwMW]/.test(ch)) w += 0.82;
    else if (/[A-ZÁÉÍÓÚÑÜ]/.test(ch)) w += 0.66;
    else if (/[0-9]/.test(ch)) w += 0.56;
    else w += 0.53;
  }
  return w;
}

/** Reparte las palabras en renglones de `ancho` px a `tam` px; devuelve los renglones. */
function renglones(palabras: string[], tam: number, ancho: number): string[][] {
  const espacio = 0.26 * tam;
  const lineas: string[][] = [];
  let actual: string[] = [];
  let usado = 0;
  for (const p of palabras) {
    const w = anchoPalabra(p) * tam;
    if (actual.length && usado + espacio + w > ancho) {
      lineas.push(actual);
      actual = [p];
      usado = w;
    } else {
      usado += (actual.length ? espacio : 0) + w;
      actual.push(p);
    }
  }
  if (actual.length) lineas.push(actual);
  return lineas;
}

const INTERLINEA = 1.08;
/** El tamaño más grande con el que el título cabe en `alto` px (máx. 4 renglones); si no cabe ni con el más chico, se corta. */
function acomodarTitulo(titulo: string, alto: number): { texto: string; tam: number } {
  const palabras = titulo.trim().split(/\s+/);
  for (const tam of [92, 84, 76, 68, 62, 56, 50, 46, 42]) {
    const n = renglones(palabras, tam, ANCHO_TITULO).length;
    if (n <= 4 && n * tam * INTERLINEA <= alto) return { texto: titulo, tam };
  }
  const tam = 40;
  const max = Math.max(1, Math.floor(alto / (tam * INTERLINEA)));
  const lineas = renglones(palabras, tam, ANCHO_TITULO);
  if (lineas.length <= max) return { texto: titulo, tam };
  const visibles = lineas.slice(0, max).flat();
  // deja lugar para "…" quitando la última palabra si hace falta
  while (visibles.length > 1 && renglones([...visibles.slice(0, -1), visibles[visibles.length - 1] + '…'], tam, ANCHO_TITULO).length > max) {
    visibles.pop();
  }
  return { texto: visibles.join(' ').replace(/[\s,.;:–-]+$/, '') + '…', tam };
}

/** "Parroquia de la Sagrada Familia, Blvd …, Querétaro, Qro." → los dos primeros tramos, sin pasarse. */
function lugarCorto(lugar: string): string {
  const partes = lugar.split(',').map((s) => s.trim()).filter(Boolean);
  let texto = partes[0] || '';
  if (partes[1] && (texto + ', ' + partes[1]).length <= 52) texto += ', ' + partes[1];
  return texto.length > 60 ? texto.slice(0, 58).trimEnd() + '…' : texto;
}

export async function GET(req: NextRequest) {
  try {
    const q = new URL(req.url).searchParams;
    const titulo = (q.get('title') || 'La Pandilla de Jesús').slice(0, 220);
    const fecha = q.get('date') || '';
    const hora = q.get('time') || '';
    const lugar = lugarCorto(q.get('location') || 'Parroquia de la Sagrada Familia, Querétaro');
    const etiquetas = (q.get('category') || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);

    // Fecha en UTC para que el día de la semana no se recorra por la zona horaria del servidor
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha);
    const dia = m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null;
    const detalle = dia
      ? `${mayuscula(DIAS[dia.getUTCDay()])}, ${dia.getUTCDate()} de ${MESES[dia.getUTCMonth()]}` +
        (hora && !/todo el d[ií]a/i.test(hora) ? ` · ${hora}` : '')
      : 'Parroquia de la Sagrada Familia · Querétaro';

    // Alto libre para el título: el boleto menos franja, antetítulo, detalle, lugar y etiquetas
    const altoTitulo = 258 + (etiquetas.length ? 0 : 56) + (dia ? 0 : 40);
    const { texto, tam } = acomodarTitulo(titulo, altoTitulo);

    const { fuentes, icono } = await cargarRecursos();

    // Franja de tablones (como "Próximo encuentro"): claro 44 · hondo 28
    const tablones = Array.from({ length: Math.ceil((ANCHO - 2 * MARGEN) / 72) });

    return new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', background: C.papel, padding: MARGEN }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              background: C.casco,
              borderRadius: 40,
              overflow: 'hidden',
              boxShadow: '0 30px 50px -30px rgba(45,29,19,0.8)',
            }}
          >
            <div style={{ display: 'flex', height: 14, flexShrink: 0 }}>
              {tablones.map((_, i) => (
                <div key={i} style={{ display: 'flex' }}>
                  <div style={{ width: 44, height: 14, background: C.cascoClaro }} />
                  <div style={{ width: 28, height: 14, background: C.cascoHondo }} />
                </div>
              ))}
            </div>

            <div style={{ flex: 1, display: 'flex', padding: `40px ${RELLENO_X}px 44px` }}>
              {/* Columna izquierda: el día (o el logo) */}
              <div
                style={{
                  width: COLUMNA_FECHA,
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  marginRight: SEPARACION,
                }}
              >
                {dia ? (
                  <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'Josefin Sans' }}>
                    <span style={{ fontSize: 190, fontWeight: 700, lineHeight: 0.85, color: C.oro, marginLeft: -6 }}>
                      {dia.getUTCDate()}
                    </span>
                    <span style={{ fontSize: 40, fontWeight: 600, color: C.papel, marginTop: 18 }}>
                      {mayuscula(MESES[dia.getUTCMonth()])}
                    </span>
                    <span style={{ fontSize: 34, fontWeight: 600, color: C.oroClaro, marginTop: 4 }}>
                      {mayuscula(DIAS[dia.getUTCDay()])}
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex' }} />
                )}
                <img
                  src={icono}
                  width={dia ? 92 : 200}
                  height={dia ? 92 : 200}
                  style={{ borderRadius: dia ? 20 : 40, alignSelf: dia ? 'flex-start' : 'center', marginBottom: dia ? 0 : 60 }}
                />
              </div>

              {/* Columna derecha: título, detalle, lugar, etiquetas */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <span
                  style={{
                    fontFamily: 'Josefin Sans',
                    fontWeight: 700,
                    fontSize: 22,
                    letterSpacing: 4,
                    textTransform: 'uppercase',
                    color: C.oroClaro,
                  }}
                >
                  La Pandilla de Jesús · Querétaro
                </span>
                <div style={{ flex: 1, display: 'flex', alignItems: 'center', minHeight: 0 }}>
                  <span
                    style={{
                      fontFamily: 'Josefin Sans',
                      fontWeight: 700,
                      fontSize: tam,
                      lineHeight: INTERLINEA,
                      color: C.papel,
                      maxHeight: altoTitulo,
                      overflow: 'hidden',
                    }}
                  >
                    {texto}
                  </span>
                </div>
                <span style={{ fontFamily: 'Literata', fontSize: 32, color: C.triplay }}>{detalle}</span>
                {dia && (
                  <div style={{ display: 'flex', alignItems: 'center', marginTop: 10, fontFamily: 'Literata', fontSize: 26, color: C.triplay, opacity: 0.85 }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={C.oro} strokeWidth="2.2" style={{ marginRight: 12, flexShrink: 0 }}>
                      <path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z" />
                      <circle cx="12" cy="9.5" r="2.6" />
                    </svg>
                    {lugar}
                  </div>
                )}
                {etiquetas.length > 0 && (
                  <div style={{ display: 'flex', marginTop: 22 }}>
                    {etiquetas.map((e) => (
                      <span
                        key={e}
                        style={{
                          fontFamily: 'Josefin Sans',
                          fontWeight: 600,
                          fontSize: 26,
                          padding: '10px 24px 6px',
                          marginRight: 14,
                          borderRadius: 999,
                          background: C.etiquetaFondo,
                          color: C.etiquetaTexto,
                        }}
                      >
                        {e}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ),
      { width: ANCHO, height: ALTO, fonts: fuentes }
    );
  } catch (e) {
    return new Response(`No se pudo generar la imagen: ${(e as Error).message}`, { status: 500 });
  }
}
