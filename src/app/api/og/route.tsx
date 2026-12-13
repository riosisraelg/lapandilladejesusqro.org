/**
 * Imagen para compartir (Open Graph) de los eventos: el "boleto" de la ventana de cada evento
 * (src/app/calendario/EventoCalendario.tsx), cuadrada y grande: 1200×1200.
 * Cuadrada porque WhatsApp, iMessage, Instagram y Telegram la muestran completa y más grande;
 * el orden es el mismo de la ventana en el teléfono: día, título, fecha y hora, lugar, etiquetas.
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

const OG_LADO = 1200; // cuadrada (src/app/calendario/page.tsx declara 1200×1200)
const ANCHO = OG_LADO;
const ALTO = OG_LADO;
const MARGEN = 44; // papel alrededor del boleto
const RELLENO_X = 80;
const ANCHO_TITULO = ANCHO - 2 * MARGEN - 2 * RELLENO_X; // ≈ 952 px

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
      readFile(join(RAIZ, 'public/icons/icon-512.png')),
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
    else if (/[A-ZÁÉÍÓÚÑÜ]/.test(ch)) w += 0.71;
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
/** El tamaño más grande con el que el título cabe en `alto` px (máx. 6 renglones); si no cabe ni con el más chico, se corta. */
function acomodarTitulo(titulo: string, alto: number): { texto: string; tam: number } {
  const palabras = titulo.trim().split(/\s+/);
  for (const tam of [120, 108, 98, 90, 82, 74, 66, 60, 54, 50]) {
    const n = renglones(palabras, tam, ANCHO_TITULO).length;
    if (n <= 6 && n * tam * INTERLINEA <= alto) return { texto: titulo, tam };
  }
  const tam = 46;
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
  if (partes[1] && (texto + ', ' + partes[1]).length <= 46) texto += ', ' + partes[1];
  return texto.length > 50 ? texto.slice(0, 48).trimEnd() + '…' : texto;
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
      : 'Sagrada Familia · Querétaro';

    // Alto libre para el título: el boleto menos franja, día, detalle, lugar, etiquetas y pie
    // (978 px útiles − día 200 − márgenes 52 − detalle 60 − lugar 64 − etiquetas 95 − pie 164 ≈ 343; se deja holgura)
    const altoTitulo = 300 + (etiquetas.length ? 0 : 95) + (dia ? 0 : 64);
    const { texto, tam } = acomodarTitulo(titulo, altoTitulo);

    const { fuentes, icono } = await cargarRecursos();

    // Franja de tablones (como "Próximo encuentro"): claro 56 · hondo 36
    const tablones = Array.from({ length: Math.ceil((ANCHO - 2 * MARGEN) / 92) });

    return new ImageResponse(
      (
        <div style={{ width: '100%', height: '100%', display: 'flex', background: C.papel, padding: MARGEN }}>
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              background: C.casco,
              borderRadius: 56,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', height: 18, flexShrink: 0 }}>
              {tablones.map((_, i) => (
                <div key={i} style={{ display: 'flex' }}>
                  <div style={{ width: 56, height: 18, background: C.cascoClaro }} />
                  <div style={{ width: 36, height: 18, background: C.cascoHondo }} />
                </div>
              ))}
            </div>

            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: `60px ${RELLENO_X}px 56px` }}>
              {/* El día (o, sin fecha, el logo) */}
              {dia ? (
                <div style={{ display: 'flex', alignItems: 'flex-end', fontFamily: 'Josefin Sans' }}>
                  <span style={{ fontSize: 250, fontWeight: 700, lineHeight: 0.8, color: C.oro, marginLeft: -8 }}>
                    {dia.getUTCDate()}
                  </span>
                  <div style={{ display: 'flex', flexDirection: 'column', marginLeft: 36, marginBottom: 6 }}>
                    <span style={{ fontSize: 64, fontWeight: 600, color: C.papel, lineHeight: 1.1 }}>
                      {mayuscula(MESES[dia.getUTCMonth()])}
                    </span>
                    <span style={{ fontSize: 54, fontWeight: 600, color: C.oroClaro, lineHeight: 1.1 }}>
                      {mayuscula(DIAS[dia.getUTCDay()])}
                    </span>
                  </div>
                </div>
              ) : (
                <img src={icono} width={200} height={200} style={{ borderRadius: 44 }} />
              )}

              {/* Título: ocupa el espacio que quede */}
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', minHeight: 0, margin: '28px 0 24px' }}>
                <span
                  style={{
                    // La estimación elige el tamaño; Satori mide de verdad y corta con "…" si hiciera falta
                    display: 'block',
                    lineClamp: Math.max(1, Math.floor(altoTitulo / (tam * INTERLINEA))),
                    fontFamily: 'Josefin Sans',
                    fontWeight: 700,
                    fontSize: tam,
                    lineHeight: INTERLINEA,
                    color: C.papel,
                    // Aire arriba para los acentos de las mayúsculas (Ó, É…): si no, el recorte se los come
                    paddingTop: Math.round(tam * 0.14),
                    maxHeight: altoTitulo + Math.round(tam * 0.14),
                    overflow: 'hidden',
                  }}
                >
                  {texto}
                </span>
              </div>

              <span style={{ fontFamily: 'Literata', fontSize: 46, color: C.triplay }}>{detalle}</span>
              {dia && (
                <div style={{ display: 'flex', alignItems: 'center', marginTop: 14, fontFamily: 'Literata', fontSize: 38, color: C.triplay, opacity: 0.85 }}>
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke={C.oro} strokeWidth="2.2" style={{ marginRight: 16, flexShrink: 0 }}>
                    <path d="M12 21s-7-6.1-7-11.5A7 7 0 0 1 19 9.5C19 14.9 12 21 12 21z" />
                    <circle cx="12" cy="9.5" r="2.6" />
                  </svg>
                  {lugar}
                </div>
              )}
              {etiquetas.length > 0 && (
                <div style={{ display: 'flex', marginTop: 30 }}>
                  {etiquetas.map((e) => (
                    <span
                      key={e}
                      style={{
                        fontFamily: 'Josefin Sans',
                        fontWeight: 600,
                        fontSize: 38,
                        padding: '14px 34px 8px',
                        marginRight: 18,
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

              {/* Pie: quién invita */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  marginTop: 40,
                  paddingTop: 30,
                  borderTop: `2px solid rgba(226, 192, 138, 0.35)`,
                }}
              >
                {dia && <img src={icono} width={92} height={92} style={{ borderRadius: 22, marginRight: 26 }} />}
                <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'Josefin Sans' }}>
                  <span style={{ fontSize: 40, fontWeight: 700, color: C.papel }}>La Pandilla de Jesús</span>
                  <span style={{ fontSize: 28, fontWeight: 600, color: C.oroClaro, letterSpacing: 2 }}>
                    Querétaro · lapandilladejesusqro.org
                  </span>
                </div>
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
