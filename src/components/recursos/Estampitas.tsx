'use client';

/**
 * Estampitas de santos y vírgenes (se abre en ModalPantalla con ?modal=estampitas).
 *   - Sin `santoId`: la colección, ordenada por la fiesta más próxima.
 *   - Con `santoId` (?santo=<id>): la estampita que se voltea y lo que el papel no puede tener:
 *     su fiesta para el calendario, la oración completa, por qué se le pide, su historia,
 *     qué significa la imagen y una lectura de la Biblia del sitio.
 * Datos en src/data/estampitasData.ts; estilos en ./estampitas.css (prefijo `es-`).
 *
 * El giroscopio (inclinar la estampita al mover el celular) lo maneja `useGiroscopio` en la
 * página, porque su botón va en la barra de la ventana (<BotonGiroscopio />, solo el ícono).
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Boton from './Boton';
import Encabezado from './Encabezado';
import Tarjeta from './Tarjeta';
import Etiqueta from './Etiqueta';
import Acordeon from './Acordeon';
import Pasaje, { type VersoPasaje } from './Pasaje';
import Estampita from './Estampita';
import { IconoAnterior, IconoCalendario, IconoLibro, IconoEnlace, IconoExterno, IconoCelular, IconoGuardar, IconoPalomita } from './Iconos';
import { generateGoogleCalendarUrl, downloadICSFile } from '../../utils/calendarExport';
import { ESTAMPITAS, type Santo } from '../../data/estampitasData';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const CLAVE_GUARDADAS = 'estampitas_guardadas';
const CLAVE_GIROSCOPIO = 'estampitas_giroscopio';

type ConPermiso = { requestPermission?: () => Promise<'granted' | 'denied'> };

// ── Giroscopio ───────────────────────────────────────────────────────────────
/**
 * Solo en celular o tableta y sin "reducir movimiento"; lo enciende la persona y se recuerda.
 * Se revisa la primera vez que `activar` es true (al abrir una estampita), no al cargar la página.
 */
export function useGiroscopio(activar: boolean) {
  const [disponible, setDisponible] = useState(false);
  const [activo, setActivo] = useState(false);
  const [aviso, setAviso] = useState('');
  const revisado = useRef(false);

  useEffect(() => {
    if (!activar || revisado.current) return;
    revisado.current = true;
    if (typeof DeviceOrientationEvent === 'undefined') return;
    if (!matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    setDisponible(true);
    // Si ya lo había encendido, se vuelve a encender cuando el permiso ya está dado (en iPhone hay
    // que volver a tocar el botón: ahí el permiso solo se puede pedir al tocar)
    try { if (localStorage.getItem(CLAVE_GIROSCOPIO) !== '1') return; } catch { return; }
    const pedir = (DeviceOrientationEvent as unknown as ConPermiso).requestPermission;
    if (!pedir) return setActivo(true);
    pedir.call(DeviceOrientationEvent).then((r) => r === 'granted' && setActivo(true)).catch(() => {});
  }, [activar]);

  const recordar = (v: boolean) => {
    setActivo(v);
    try { localStorage.setItem(CLAVE_GIROSCOPIO, v ? '1' : '0'); } catch {}
  };
  const alternar = async () => {
    if (activo) return recordar(false);
    // iPhone, iPad y Chrome piden permiso, y solo se puede pedir al tocar un botón
    const pedir = (DeviceOrientationEvent as unknown as ConPermiso).requestPermission;
    if (pedir) {
      try {
        if ((await pedir.call(DeviceOrientationEvent)) !== 'granted') return setAviso('Sin permiso para usar el movimiento del celular.');
      } catch {
        return setAviso('No se pudo usar el movimiento del celular.');
      }
    }
    setAviso('');
    recordar(true);
  };
  const sinSensor = useCallback(() => {
    setActivo(false);
    setDisponible(false);
    setAviso('Este dispositivo no tiene giroscopio.');
  }, []);

  return { disponible, activo, aviso, alternar, sinSensor };
}
export type Giroscopio = ReturnType<typeof useGiroscopio>;

/** Botón de la barra de la ventana (solo el ícono): mover la estampita con el celular */
export function BotonGiroscopio({ giroscopio }: { giroscopio: Giroscopio }) {
  if (!giroscopio.disponible) return null;
  const texto = giroscopio.activo ? 'Dejar quieta la estampita' : 'Mover la estampita con el celular';
  return (
    <button
      type="button"
      className={`rc-giroscopio-boton${giroscopio.activo ? ' activo' : ''}`}
      aria-pressed={giroscopio.activo}
      aria-label="Mover la estampita con el celular"
      title={texto}
      onClick={(e) => {
        e.stopPropagation();
        giroscopio.alternar();
      }}
    >
      <IconoCelular tam={20} />
    </button>
  );
}

/** La estampita con ese id (o null si no existe) */
export const buscarEstampita = (id: string | null | undefined) => ESTAMPITAS.find((s) => s.id === id) ?? null;

/** Próxima fecha de la fiesta y cuántos días faltan */
function proximaFiesta(s: Santo) {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  let fecha = new Date(hoy.getFullYear(), s.fiesta.mes - 1, s.fiesta.dia);
  if (fecha < hoy) fecha = new Date(hoy.getFullYear() + 1, s.fiesta.mes - 1, s.fiesta.dia);
  const faltan = Math.round((fecha.getTime() - hoy.getTime()) / 86400000);
  const iso = `${fecha.getFullYear()}-${String(s.fiesta.mes).padStart(2, '0')}-${String(s.fiesta.dia).padStart(2, '0')}`;
  return { iso, faltan, texto: `${s.fiesta.dia} de ${MESES[s.fiesta.mes - 1]}` };
}
const cuandoEs = (faltan: number) => (faltan === 0 ? '¡Es hoy!' : faltan === 1 ? 'Es mañana' : `Faltan ${faltan} días`);

export default function Estampitas({
  santoId,
  onAbrir,
  onAbrirBiblia,
  giroscopio,
}: {
  santoId: string | null;
  /** De useGiroscopio (su botón va en la barra de la ventana) */
  giroscopio: Giroscopio;
  /** Abre una estampita (id) o vuelve a la colección (null) */
  onAbrir: (id: string | null) => void;
  onAbrirBiblia: (libro: string, cap: number) => void;
}) {
  const santo = buscarEstampita(santoId);
  const raiz = useRef<HTMLDivElement>(null);
  const [guardadas, setGuardadas] = useState<string[]>([]);

  useEffect(() => {
    try { setGuardadas(JSON.parse(localStorage.getItem(CLAVE_GUARDADAS) || '[]')); } catch {}
  }, []);
  const alternarGuardada = (id: string) => {
    setGuardadas((g) => {
      const nuevas = g.includes(id) ? g.filter((x) => x !== id) : [...g, id];
      try { localStorage.setItem(CLAVE_GUARDADAS, JSON.stringify(nuevas)); } catch {}
      return nuevas;
    });
  };

  // Al cambiar de estampita (o volver a la colección), arriba
  useEffect(() => {
    raiz.current?.closest('.modal-pantalla-cuerpo')?.scrollTo({ top: 0 });
  }, [santo?.id]);

  return (
    <div ref={raiz} className="rc-contenido es-pagina">
      {!santo ? (
        <Coleccion guardadas={guardadas} onAbrir={onAbrir} />
      ) : (
        <Detalle
          key={santo.id}
          santo={santo}
          guardada={guardadas.includes(santo.id)}
          onGuardar={() => alternarGuardada(santo.id)}
          onVolver={() => onAbrir(null)}
          onAbrirBiblia={onAbrirBiblia}
          giroscopio={giroscopio}
        />
      )}
    </div>
  );
}

// ── Colección ──────────────────────────────────────────────────────────────
function Coleccion({ guardadas, onAbrir }: { guardadas: string[]; onAbrir: (id: string) => void }) {
  // La que tiene la fiesta más próxima va primero
  const orden = useMemo(() => [...ESTAMPITAS].sort((a, b) => proximaFiesta(a).faltan - proximaFiesta(b).faltan), []);
  return (
    <>
      <Encabezado antetitulo="Para orar" titulo="Tus estampitas">
        Como las que guardas en la cartera o entre las hojas de tu Biblia, pero con su historia, su oración y su fiesta.
      </Encabezado>
      <ul className="es-coleccion">
        {orden.map((s) => {
          const f = proximaFiesta(s);
          return (
            <li key={s.id}>
              <button type="button" className="es-ficha" onClick={() => onAbrir(s.id)}>
                <Estampita santo={s} volteada={false} chica />
                <span className="es-ficha-nombre">{s.nombre}</span>
                <span className="es-ficha-dato">
                  {f.texto} · {cuandoEs(f.faltan)}
                </span>
                {guardadas.includes(s.id) && <Etiqueta tono="oro">En tu colección</Etiqueta>}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="rc-texto-suave">Iremos sumando más estampitas.</p>
    </>
  );
}

// ── Una estampita: frente, reverso y lo que el papel no puede ─────────────
function Detalle({
  santo,
  guardada,
  onGuardar,
  onVolver,
  onAbrirBiblia,
  giroscopio,
}: {
  santo: Santo;
  guardada: boolean;
  onGuardar: () => void;
  onVolver: () => void;
  onAbrirBiblia: (libro: string, cap: number) => void;
  giroscopio: Giroscopio;
}) {
  const fiesta = proximaFiesta(santo);
  const [volteada, setVolteada] = useState(false);
  const [aviso, setAviso] = useState('');
  const [versos, setVersos] = useState<VersoPasaje[] | null>(null);
  const [abiertos, setAbiertos] = useState<Record<number, boolean>>({ 0: true });

  // La lectura sale de la Biblia católica abierta del sitio (/api/biblia; sin red, del service worker)
  useEffect(() => {
    let vivo = true;
    const { libro, cap, desde, hasta } = santo.lectura;
    fetch(`/api/biblia?libro=${libro}&cap=${cap}&lang=es`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { versos: VersoPasaje[] }) => vivo && setVersos(d.versos.filter((v) => v.v >= desde && v.v <= hasta)))
      .catch(() => vivo && setVersos([]));
    return () => { vivo = false; };
  }, [santo]);

  const enlace = () => `${typeof window === 'undefined' ? '' : window.location.origin}/?modal=estampitas&santo=${santo.id}`;
  const evento = () => ({
    id: `fiesta-${santo.id}`,
    title: `Fiesta: ${santo.nombre}`,
    date: fiesta.iso,
    description: `${santo.sobrenombre}. ${santo.oracion.titulo}: ${enlace()}`,
    location: ' ',
  });

  const compartir = async () => {
    const datos = { title: santo.nombre, text: `${santo.nombre} · ${santo.sobrenombre}`, url: enlace() };
    try {
      if (navigator.share) await navigator.share(datos);
      else {
        await navigator.clipboard.writeText(`${datos.text}\n${datos.url}`);
        setAviso('Enlace copiado');
      }
    } catch { /* cancelado */ }
  };

  return (
    <>
      <div className="es-barra-detalle">
        <Boton variante="fantasma" chico icono={<IconoAnterior tam={18} />} onClick={onVolver}>
          Estampitas
        </Boton>
        <Etiqueta tono={santo.tipo === 'Virgen' ? 'oro' : 'triplay'}>{santo.tipo === 'Virgen' ? 'Advocación de María' : 'Santo'}</Etiqueta>
      </div>

      <div className="es-escena">
        <Estampita
          santo={santo}
          volteada={volteada}
          onVoltear={() => setVolteada((v) => !v)}
          giroscopio={giroscopio.activo}
          onSinSensor={giroscopio.sinSensor}
        />
      </div>
      {/* Pista: cómo voltearla y qué hace el botón del celular de la barra de arriba */}
      <p className="es-pista">
        <span aria-live="polite">{volteada ? 'Tócala o deslízala para ver la imagen.' : 'Tócala o deslízala de lado para voltearla.'}</span>
        {giroscopio.disponible && (
          <span className="es-pista-giro">
            {giroscopio.activo ? 'Inclina tu celular y se mueve; ' : 'Con '}
            <span className="es-pista-icono"><IconoCelular tam={14} /></span>
            <span className="rc-oculto">{giroscopio.activo ? '(el botón del celular, arriba)' : '(el botón del celular)'}</span>
            {giroscopio.activo ? ' la deja quieta.' : ' arriba, muévela con tu celular.'}
          </span>
        )}
      </p>

      {/* Guardar y Compartir: dos botones lado a lado */}
      <div className="es-acciones">
        <Boton
          variante={guardada ? 'oro' : 'casco'}
          bloque
          icono={guardada ? <IconoPalomita /> : <IconoGuardar />}
          onClick={onGuardar}
          aria-pressed={guardada}
          aria-label="Guardar en mi colección"
          title={guardada ? 'Está en tu colección (toca para quitarla)' : 'Guardar en mi colección'}
        >
          {guardada ? 'Guardada' : 'Guardar'}
        </Boton>
        <Boton variante="linea" bloque icono={<IconoEnlace />} onClick={compartir}>Compartir</Boton>
      </div>
      {(aviso || giroscopio.aviso) && <p className="rc-texto-suave es-centro" role="status">{aviso || giroscopio.aviso}</p>}

      <Encabezado antetitulo={santo.sobrenombre} titulo={santo.nombre} />

      <Tarjeta tono="casco" as="div" antetitulo={`Su fiesta · ${santo.fiesta.tipo}`} titulo={fiesta.texto} extra={<span className="es-faltan">{cuandoEs(fiesta.faltan)}</span>}>
        <p className="es-casco-texto">Que no se te pase: agrégala a tu calendario.</p>
        <div className="es-botones-calendario">
          <Boton variante="claro" chico href={generateGoogleCalendarUrl(evento())} target="_blank" rel="noopener noreferrer" icono={<IconoCalendario tam={18} />}>
            Google
          </Boton>
          <Boton variante="claro" chico onClick={() => downloadICSFile(evento())} icono={<IconoCalendario tam={18} />}>
            Apple / Outlook
          </Boton>
        </div>
      </Tarjeta>

      <Tarjeta antetitulo="Oración" titulo={santo.oracion.titulo} pie={santo.oracion.fuente}>
        <p className="rc-oracion">{santo.oracion.texto}</p>
        {santo.oracion.despues && <p className="rc-texto-suave">{santo.oracion.despues}</p>}
      </Tarjeta>

      <div>
        <p className="rc-antetitulo es-subtitulo">Se le pide por</p>
        <p className="rc-fila-etiquetas">
          {santo.seLePide.map((t) => <Etiqueta key={t}>{t}</Etiqueta>)}
        </p>
      </div>

      <div className="rc-acordeones">
        {santo.bloques.map((b, i) => (
          <Acordeon key={b.titulo} titulo={b.titulo} abierto={!!abiertos[i]} onAlternar={(v) => setAbiertos((a) => ({ ...a, [i]: v }))}>
            {b.parrafos?.map((p) => <p key={p} className="es-parrafo">{p}</p>)}
            {b.lista && (
              <ul className="es-lista">
                {b.lista.map((l) => <li key={l}>{l}</li>)}
              </ul>
            )}
          </Acordeon>
        ))}
      </div>

      <Tarjeta tono="triplay" antetitulo="Para leer con calma" titulo={santo.lectura.cita}>
        <p className="es-parrafo">{santo.lectura.porque}</p>
        {versos === null ? (
          <p className="rc-cargando" role="status">Cargando la lectura…</p>
        ) : (
          <Pasaje versos={versos} variante="cita" vacio="No se pudo cargar la lectura." />
        )}
        <Boton variante="linea" chico onClick={() => onAbrirBiblia(santo.lectura.libro, santo.lectura.cap)} icono={<IconoLibro />}>
          Abrir en la Biblia
        </Boton>
      </Tarjeta>

      <div className="es-creditos rc-texto-suave">
        <p>
          <strong>Imagen:</strong> {santo.imagen.credito}{' '}
          <a href={santo.imagen.url} target="_blank" rel="noopener noreferrer">Ver original <IconoExterno /></a>
        </p>
        <p><strong>Fuentes:</strong></p>
        <ul>
          {santo.fuentes.map((f) => (
            <li key={f.url}><a href={f.url} target="_blank" rel="noopener noreferrer">{f.texto}</a></li>
          ))}
        </ul>
      </div>
    </>
  );
}
