'use client';

/**
 * Ventana de cada evento del calendario ("boleto" de madera + agregar a tu calendario).
 *
 * El calendario lo pinta el prototipo (rework/app.js). Al tocar "Ver y agregar" en la agenda,
 * app.js lanza el evento de ventana `pandilla:evento` con los datos del evento; aquí se abre
 * la ventana y la URL pasa a /calendario?evento=<id>, para poder compartirla.
 *
 * Los enlaces con ?evento= (también los viejos) abren directo esa ventana: los eventos se
 * buscan en el calendario de Google (mismos id "ical-<fecha>-<título>"), en las Misas de
 * precepto y en los eventos destacados. Los encuentros fijos (misa, formación, plática) llevan
 * en el enlace su fecha, título y hora (&t=…&h=…).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import ModalPantalla from '../../components/ModalPantalla';
import { Boton, Etiqueta, Tarjeta, IconoMapa, IconoNotas, IconoCalendario, IconoExterno } from '../../components/recursos';
import { fetchICalFeed, cleanDescription } from '../../utils/icalParser';
import { ICAL_FEED_URL } from '../../config';
import { getMisasDePrecepto } from '../../data/preceptoData';
import { POSADA_EVENT } from '../../data/featuredEvents';
import { generateGoogleCalendarUrl, generateOutlookWebUrl, generateYahooCalendarUrl, downloadICSFile } from '../../utils/calendarExport';

interface Evento {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  dtstart?: string;
  dtend?: string;
  location?: string;
  mapsUrl?: string;
  description?: string;
  rrule?: string;
  isPrecepto?: boolean;
  type?: string;
  types?: string[];
}

/** Lo que manda app.js al tocar un evento */
interface DatosPrototipo {
  titulo: string;
  tipo?: string;
  fecha: string; // YYYY-MM-DD
  hora?: string | null; // HH:MM
  lugar?: string;
  nota?: string;
}

const LUGAR = 'Parroquia de La Sagrada Familia, Blvd Jardines de la Hacienda 710, Querétaro, Qro.';
const SUSCRIBIRSE = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(ICAL_FEED_URL)}`;

// Evento destacado viejo que se compartió por enlace; se conserva para que el enlace siga sirviendo
const PLATICA_PAREJA: Evento = {
  id: 'platica-pilares-pareja',
  title: 'Plática: Los 4 pilares de la pareja',
  date: '2026-11-03',
  time: '8:00 PM - 9:30 PM',
  location: 'Parroquia de la Sagrada Familia, Blvd Jardines de la Hacienda 710, Querétaro, Qro.',
  description:
    'Plática impartida por el Dr. Mauricio Terrasas, psicoterapeuta.\nTemas: afectividad, sexualidad, economía y proyectos en común.\nDirigida a parejas, novios y matrimonios.\nCosto: $100 MXN.\n\nPara pagar tu entrada o pedir más informes contáctanos por WhatsApp al +52 1 442 249 7485:\nhttps://wa.me/5214422497485',
  types: ['Plática'],
};

// ── Formato ─────────────────────────────────────────────────────────────────
const simplificar = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function fechaLarga(fecha: string, hora?: string) {
  const d = new Date(`${fecha}T12:00:00`);
  const dia = d.toLocaleDateString('es-MX', { weekday: 'long' });
  const texto = `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, ${d.getDate()} de ${d.toLocaleDateString('es-MX', { month: 'long' })}`;
  return hora && hora !== 'Todo el día' ? `${texto} · ${hora}` : texto;
}

function recurrencia(e: Evento) {
  if (!e.rrule) return e.isPrecepto ? '✝ Misa de precepto' : null;
  const r = e.rrule.toUpperCase();
  if (r.includes('FREQ=MONTHLY')) return 'Mensual';
  if (r.includes('FREQ=WEEKLY')) return 'Semanal';
  if (r.includes('FREQ=YEARLY')) return 'Anual';
  if (r.includes('FREQ=DAILY')) return 'Diario';
  return 'Evento recurrente';
}

/** "13:00" → "1:00 p. m." */
function horaLegible(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(2000, 0, 1, h, m || 0).toLocaleTimeString('es-MX', { hour: 'numeric', minute: '2-digit', hour12: true });
}

/** Un evento del prototipo (encuentro fijo, precepto o del calendario) como evento de la ventana */
function desdePrototipo(x: DatosPrototipo): Evento {
  const compacta = x.fecha.replace(/-/g, '');
  let dtstart: string | undefined;
  let dtend: string | undefined;
  if (x.hora) {
    const [h, m] = x.hora.split(':').map(Number);
    const fin = new Date(2000, 0, 1, h, (m || 0) + 90); // 1 h 30 min
    dtstart = `${compacta}T${String(h).padStart(2, '0')}${String(m || 0).padStart(2, '0')}00`;
    dtend = `${compacta}T${String(fin.getHours()).padStart(2, '0')}${String(fin.getMinutes()).padStart(2, '0')}00`;
  }
  return {
    id: `fijo-${x.fecha}-${simplificar(x.titulo)}`,
    title: x.titulo,
    date: x.fecha,
    time: x.hora ? horaLegible(x.hora) : 'Hora por confirmar',
    dtstart,
    dtend,
    // Una dirección completa (con comas) se respeta; el nombre corto de la parroquia se completa para Maps
    location: x.lugar && x.lugar.includes(',') ? x.lugar : LUGAR,
    description: x.nota,
    type: x.tipo,
    types: x.tipo ? [x.tipo] : [],
  };
}

// ── Íconos de los botones ───────────────────────────────────────────────────
const svg = (hijos: React.ReactNode, relleno = false) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={relleno ? 'currentColor' : 'none'} stroke={relleno ? 'none' : 'currentColor'} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{hijos}</svg>
);
const IconoGoogle = () => svg(<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" /></>);
const IconoApple = () => svg(<path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 4.17c.66-.81 1.11-1.93.99-3.06-1 .04-2.21.67-2.93 1.49-.62.69-1.16 1.84-1.01 2.96 1.1.09 2.23-.58 2.95-1.39z" />, true);
const IconoOutlook = () => svg(<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18M12 14v4M10 16h4" /></>);
const IconoYahoo = () => svg(<path d="M4 4l6 8v8h4v-8l6-8h-4l-4 6-4-6z" />);
const IconoCompartir = () => svg(<><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" /></>);
const IconoCopiado = () => svg(<path d="M20 6L9 17l-5-5" />);

export default function EventoCalendario() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [evento, setEvento] = useState<Evento | null>(null);
  const [copiado, setCopiado] = useState(false);
  const todos = useRef<Evento[] | null>(null);
  // Último ?evento= ya atendido: al cerrar, la URL tarda un instante en limpiarse y no debe reabrir
  const atendido = useRef<string | null>(null);

  // Todos los eventos con su id: calendario de Google + Misas de precepto + destacados
  const cargarTodos = useCallback(async (): Promise<Evento[]> => {
    if (todos.current) return todos.current;
    const año = new Date().getFullYear();
    let ics: Evento[] = [];
    try {
      ics = (await fetchICalFeed(ICAL_FEED_URL)) as unknown as Evento[];
    } catch { /* sin red: los preceptos y destacados siguen sirviendo */ }
    const preceptos = [...getMisasDePrecepto(año - 1), ...getMisasDePrecepto(año), ...getMisasDePrecepto(año + 1)] as Evento[];
    todos.current = [...ics, ...preceptos, POSADA_EVENT as Evento, PLATICA_PAREJA];
    return todos.current;
  }, []);

  const abrir = useCallback(
    (e: Evento) => {
      atendido.current = e.id;
      setEvento(e);
      setCopiado(false);
      const p = new URLSearchParams({ evento: e.id });
      if (e.id.startsWith('fijo-')) {
        p.set('t', e.title);
        const hhmm = e.dtstart?.match(/T(\d{2})(\d{2})/);
        if (hhmm) p.set('h', `${hhmm[1]}:${hhmm[2]}`);
      }
      router.replace(`${pathname}?${p}`, { scroll: false });
    },
    [pathname, router]
  );

  const cerrar = useCallback(() => {
    setEvento(null);
    router.replace(pathname, { scroll: false });
  }, [pathname, router]);

  // 1. Clics desde la agenda del prototipo
  useEffect(() => {
    const alEvento = async (ev: Event) => {
      ev.preventDefault(); // le avisa a app.js que la ventana se encarga
      const datos = (ev as CustomEvent<DatosPrototipo>).detail;
      const lista = await cargarTodos();
      const titulo = simplificar(datos.titulo);
      const igual = lista.find((x) => x.date === datos.fecha && simplificar(x.title) === titulo);
      abrir(igual || desdePrototipo(datos));
    };
    window.addEventListener('pandilla:evento', alEvento);
    return () => window.removeEventListener('pandilla:evento', alEvento);
  }, [abrir, cargarTodos]);

  // 2. Enlaces directos: /calendario?evento=<id>
  useEffect(() => {
    const id = params.get('evento');
    if (!id) {
      atendido.current = null;
      return;
    }
    if (atendido.current === id) return;
    atendido.current = id;
    let vivo = true;
    (async () => {
      const m = id.match(/^fijo-(\d{4}-\d{2}-\d{2})-/);
      if (m) {
        if (vivo) setEvento(desdePrototipo({ titulo: params.get('t') || 'Encuentro de La Pandilla', fecha: m[1], hora: params.get('h') }));
        return;
      }
      const encontrado = (await cargarTodos()).find((x) => x.id === id);
      if (vivo && encontrado) setEvento(encontrado);
    })();
    return () => {
      vivo = false;
    };
  }, [params, cargarTodos]);

  const copiarEnlace = () => {
    if (!evento) return;
    const p = new URLSearchParams({ evento: evento.id });
    if (evento.id.startsWith('fijo-')) {
      p.set('t', evento.title);
      const hhmm = evento.dtstart?.match(/T(\d{2})(\d{2})/);
      if (hhmm) p.set('h', `${hhmm[1]}:${hhmm[2]}`);
    }
    navigator.clipboard?.writeText(`${window.location.origin}/calendario?${p}`);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const fecha = evento ? new Date(`${evento.date}T12:00:00`) : null;
  const tipos = evento ? evento.types || (evento.type ? [evento.type] : []) : [];
  const rec = evento ? recurrencia(evento) : null;

  return (
    <ModalPantalla abierto={!!evento} onCerrar={cerrar} titulo="Evento">
      {evento && fecha && (
        <div className="gcal-modal-wrapper rc-evento">
          <div className="gcal-scrollable-body rc-evento-cuerpo">
            <div className="rc-contenido">
              <Tarjeta tono="casco" as="div" className="rc-boleto">
                <div className="rc-boleto-fecha">
                  <span className="rc-boleto-dia">{fecha.getDate()}</span>
                  <span className="rc-boleto-mes">
                    {fecha.toLocaleDateString('es-MX', { month: 'long' })}
                    <span>{fecha.toLocaleDateString('es-MX', { weekday: 'long' })}</span>
                  </span>
                </div>
                <h3 className="rc-boleto-titulo">{evento.title}</h3>
                <p className="rc-boleto-detalle">{fechaLarga(evento.date, evento.time)}</p>
                {rec && <p className="rc-boleto-detalle">{rec}</p>}
                {tipos.length > 0 && (
                  <p className="rc-fila-etiquetas">
                    {tipos.map((t) => <Etiqueta key={t} tono="oro">{t}</Etiqueta>)}
                  </p>
                )}
              </Tarjeta>

              <ul className="rc-datos">
                {evento.location && (
                  <li>
                    <IconoMapa />
                    <a
                      href={evento.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(evento.location)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rc-enlace"
                    >
                      {evento.location} <IconoExterno />
                      <span className="rc-oculto"> (abre Google Maps)</span>
                    </a>
                  </li>
                )}
                {evento.description && (
                  <li>
                    <IconoNotas />
                    <div className="rc-descripcion">{cleanDescription(evento.description)}</div>
                  </li>
                )}
                <li>
                  <IconoCalendario />
                  <a href={SUSCRIBIRSE} target="_blank" rel="noopener noreferrer" className="rc-enlace">
                    <span>
                      Calendario de La Pandilla de Jesús <IconoExterno />
                      <span className="rc-texto-suave rc-bloque">lapandilladejesusqro.org · Querétaro</span>
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Acciones fijas abajo */}
          <div className="rc-evento-acciones">
            <p className="rc-antetitulo">Agregar a tu calendario</p>
            <div className="rc-rejilla-botones">
              <Boton variante="linea" href={generateGoogleCalendarUrl(evento)} target="_blank" rel="noopener noreferrer" icono={<IconoGoogle />}>Google</Boton>
              <Boton variante="linea" onClick={() => downloadICSFile(evento)} icono={<IconoApple />}>Apple</Boton>
              <Boton variante="linea" href={generateOutlookWebUrl(evento)} target="_blank" rel="noopener noreferrer" icono={<IconoOutlook />}>Outlook</Boton>
              <Boton variante="linea" href={generateYahooCalendarUrl(evento)} target="_blank" rel="noopener noreferrer" icono={<IconoYahoo />}>Yahoo</Boton>
            </div>
            <Boton variante={copiado ? 'whatsapp' : 'casco'} bloque onClick={copiarEnlace} icono={copiado ? <IconoCopiado /> : <IconoCompartir />} aria-live="polite">
              {copiado ? '¡Enlace copiado!' : 'Copiar enlace del evento'}
            </Boton>
          </div>
        </div>
      )}
    </ModalPantalla>
  );
}
