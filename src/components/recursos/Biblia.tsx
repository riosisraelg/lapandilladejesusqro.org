'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { LIBROS, leerCita, type Idioma } from '../../lib/citas';
import Segmentado from './Segmentado';
import Encabezado from './Encabezado';
import NavegadorPasos from './NavegadorPasos';
import Boton from './Boton';
import Pasaje, { type VersoPasaje } from './Pasaje';

/**
 * Biblia católica abierta (73 libros). Vista del recurso "Biblia" dentro de ModalPantalla.
 * Texto: /api/biblia (dominio público, eBible.org). Libro y capítulo viven en la URL (?libro=&cap=).
 */
const NT_DESDE = LIBROS.findIndex((l) => l.codigo === 'MAT');

interface Capitulo {
  libro: { codigo: string; nombre: string; abreviatura: string };
  cap: number;
  capitulos: number;
  versos: VersoPasaje[];
  bible: { name: string; license: string; url: string; adaptation?: string | null };
}

export default function Biblia({
  idioma,
  libro,
  cap,
  onIr,
}: {
  idioma: Idioma;
  /** Código del libro (JHN) o null para elegir */
  libro: string | null;
  cap: number;
  onIr: (libro: string | null, cap?: number) => void;
}) {
  const en = idioma === 'en';
  const [testamento, setTestamento] = useState<'at' | 'nt'>(() =>
    libro && LIBROS.findIndex((l) => l.codigo === libro) < NT_DESDE ? 'at' : 'nt'
  );
  const [datos, setDatos] = useState<Capitulo | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(false);
  const [busqueda, setBusqueda] = useState('');
  const [aviso, setAviso] = useState('');

  // Sin conexión: al leer la Biblia en un idioma, el service worker guarda ese idioma completo
  // (el español ya se guarda al abrir la app; ver src/components/AppSinConexion.tsx)
  useEffect(() => {
    const c = (navigator as Navigator & { connection?: { type?: string; saveData?: boolean } }).connection;
    // Solo en WiFi (o computadora): con datos móviles no se descarga la Biblia completa
    const wifi = c?.type ? c.type === 'wifi' || c.type === 'ethernet' : !window.matchMedia('(pointer: coarse)').matches;
    if (navigator.serviceWorker?.controller && navigator.onLine && wifi && !c?.saveData) {
      navigator.serviceWorker.controller.postMessage({ tipo: 'biblia', idioma });
    }
  }, [idioma]);

  useEffect(() => {
    if (!libro) return;
    let vivo = true;
    setCargando(true);
    setError(false);
    fetch(`/api/biblia?libro=${libro}&cap=${cap}&lang=${idioma}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: Capitulo) => vivo && setDatos(d))
      .catch(() => vivo && setError(true))
      .finally(() => vivo && setCargando(false));
    return () => {
      vivo = false;
    };
  }, [libro, cap, idioma]);

  const libros = useMemo(
    () => (testamento === 'at' ? LIBROS.slice(0, NT_DESDE) : LIBROS.slice(NT_DESDE)),
    [testamento]
  );

  const irACita = (e: React.FormEvent) => {
    e.preventDefault();
    const c = leerCita(busqueda);
    if (!c) {
      setAviso(en ? 'I couldn’t read that reference. Try “John 3:16” or “Jn 3, 16”.' : 'No entendí esa cita. Prueba «Jn 3, 16» o «Juan 3, 16».');
      return;
    }
    setAviso('');
    onIr(c.libro.codigo, c.tramos[0].cap);
  };

  // ── Elegir libro ──────────────────────────────────────────────────────────
  if (!libro) {
    return (
      <div className="rc-contenido rc-biblia">
        <Encabezado
          antetitulo={en ? 'Catholic Bible · 73 books' : 'Biblia católica · 73 libros'}
          titulo={en ? 'Which book will you read?' : '¿Qué libro vas a leer?'}
        />
        <form className="rc-biblia-buscar" onSubmit={irACita} role="search">
          <label className="rc-oculto" htmlFor="biblia-cita">{en ? 'Go to a reference' : 'Ir a una cita'}</label>
          <input
            id="biblia-cita"
            className="rc-campo"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder={en ? 'Go to… e.g. John 3:16' : 'Ir a… p. ej. Jn 3, 16'}
            autoComplete="off"
            enterKeyHint="go"
          />
          <Boton type="submit" variante="casco" chico>{en ? 'Go' : 'Ir'}</Boton>
        </form>
        {aviso && <p className="rc-texto-suave" role="status">{aviso}</p>}
        <Segmentado
          ariaLabel={en ? 'Testament' : 'Testamento'}
          valor={testamento}
          onCambiar={setTestamento}
          opciones={[
            { id: 'at', etiqueta: en ? 'Old Testament' : 'Antiguo Testamento' },
            { id: 'nt', etiqueta: en ? 'New Testament' : 'Nuevo Testamento' },
          ]}
        />
        <Segmentado
          ariaLabel={en ? 'Books' : 'Libros'}
          variante="tarjetas"
          columnas={4}
          valor={''}
          onCambiar={(codigo) => onIr(codigo, 1)}
          opciones={libros.map((l) => ({
            id: l.codigo,
            etiqueta: en ? l.en : l.es,
            detalle: en ? l.enAbr : l.esAbr,
          }))}
        />
      </div>
    );
  }

  // ── Leer un capítulo ──────────────────────────────────────────────────────
  const total = datos?.capitulos || cap;
  return (
    <div className="rc-contenido rc-biblia">
      <Encabezado
        antetitulo={en ? 'Catholic Bible' : 'Biblia católica'}
        titulo={datos ? `${datos.libro.nombre} ${datos.cap}` : '…'}
        extra={
          <Boton variante="linea" chico onClick={() => onIr(null)}>
            {en ? 'Books' : 'Libros'}
          </Boton>
        }
      />
      {total > 1 && (
        <Segmentado
          ariaLabel={en ? 'Chapter' : 'Capítulo'}
          desplazable
          valor={String(cap)}
          onCambiar={(c) => onIr(libro, Number(c))}
          opciones={Array.from({ length: total }, (_, i) => ({
            id: String(i + 1),
            etiqueta: String(i + 1),
            ariaLabel: `${en ? 'Chapter' : 'Capítulo'} ${i + 1}`,
          }))}
        />
      )}

      {cargando && !datos ? (
        <p className="rc-cargando" role="status">{en ? 'Loading…' : 'Cargando…'}</p>
      ) : error ? (
        <p className="rc-texto-suave" role="alert">
          {en ? 'This chapter could not be loaded. Check your connection.' : 'No se pudo cargar este capítulo. Revisa tu conexión.'}
        </p>
      ) : (
        <Pasaje versos={datos?.versos} className={cargando ? 'rc-atenuado' : undefined} />
      )}

      {datos?.bible && (
        <p className="rc-texto-suave rc-fuente-biblia">
          <a href={datos.bible.url} target="_blank" rel="noopener noreferrer">{datos.bible.name}</a>
          {en ? ' · public domain' : ' · dominio público'}
          {!en && datos.bible.adaptation ? ' · el nombre divino se lee «el Señor».' : ''}
        </p>
      )}

      <NavegadorPasos
        indice={cap - 1}
        total={total}
        onAnterior={() => onIr(libro, Math.max(1, cap - 1))}
        onSiguiente={() => onIr(libro, Math.min(total, cap + 1))}
        actual={datos ? `${datos.libro.abreviatura} ${cap}` : undefined}
        textos={en ? { anterior: 'Previous', siguiente: 'Next', de: 'of' } : { anterior: 'Anterior', siguiente: 'Siguiente', de: 'de' }}
        ariaLabel={en ? 'Chapters' : 'Capítulos'}
      />
    </div>
  );
}
