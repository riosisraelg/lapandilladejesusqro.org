'use client';

import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { quitarAcordes, soloAcordes } from '../../lib/acordes';
import type { Cancion } from '../../data/cancionero';

/**
 * Índice del cancionero: cientos de cantos agrupados por sección, con buscador.
 *   - BotonIndice: en la barra del modal, junto a "Acordes"; muestra u oculta el índice.
 *   - IndiceCanciones: buscador (título, primera línea, código como "K23", autor y, al final,
 *     el resto de la letra) y la lista por sección; tocar un canto lo abre.
 *
 * Bajo consumo: sin animaciones; el texto para buscar se prepara una sola vez y la búsqueda usa
 * useDeferredValue para no trabar el teclado del celular.
 */

export interface GrupoIndice {
  id: string;
  nombre: string;
  canciones: Cancion[];
}

const normalizar = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[¡!¿?,.;:«»"()]/g, ' ');

/** El primer renglón que se canta (sin acordes, sin "Coro:") */
export function primeraLinea(letra: string): string {
  for (const l of letra.split('\n')) {
    const t = quitarAcordes(l).trim();
    if (t && !soloAcordes(l) && !/^(coro|mujeres|hombres|todos|solista):?$/i.test(t) && !/^\(.*\)$/.test(t)) return t;
  }
  return '';
}

export function BotonIndice({
  activo,
  onCambiar,
  controla,
}: {
  activo: boolean;
  onCambiar: (activo: boolean) => void;
  controla: string;
}) {
  return (
    <button
      type="button"
      className={`rc-indice-boton${activo ? ' activo' : ''}`}
      aria-expanded={activo}
      aria-controls={controla}
      aria-label={activo ? 'Cerrar el índice' : 'Índice de cantos'}
      title={activo ? 'Volver al canto' : 'Buscar un canto por título, letra o código'}
      onClick={(e) => {
        e.stopPropagation();
        onCambiar(!activo);
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M8 6h13M8 12h13M8 18h13" />
        <circle cx="3.5" cy="6" r="1" fill="currentColor" stroke="none" />
        <circle cx="3.5" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="3.5" cy="18" r="1" fill="currentColor" stroke="none" />
      </svg>
      <span>Índice</span>
    </button>
  );
}

interface Entrada {
  c: Cancion;
  grupo: string;
  orden: number;
  primera: string;
  codigo: string;
  cabeza: string; // título + primera línea + código + autor
  titulo: string;
  letra: string;
}

export default function IndiceCanciones({
  id,
  grupos,
  actualId,
  onElegir,
  onCerrar,
  cargando = false,
  error = false,
  onReintentar,
}: {
  id: string;
  grupos: GrupoIndice[];
  actualId?: string;
  onElegir: (id: string) => void;
  /** Volver al canto (Escape) */
  onCerrar?: () => void;
  cargando?: boolean;
  error?: boolean;
  onReintentar?: () => void;
}) {
  const [busqueda, setBusqueda] = useState('');
  const consulta = useDeferredValue(busqueda);
  const raizRef = useRef<HTMLDivElement>(null);
  const buscarRef = useRef<HTMLInputElement>(null);
  const listaRef = useRef<HTMLDivElement>(null);

  // El texto para buscar se prepara una vez por lista de cantos
  const entradas = useMemo<Entrada[]>(() => {
    const todas: Entrada[] = [];
    for (const g of grupos) {
      g.canciones.forEach((c, i) => {
        const primera = primeraLinea(c.lyrics);
        const codigo = normalizar(c.codigo || '').trim();
        todas.push({
          c,
          grupo: g.id,
          orden: i,
          primera,
          codigo,
          titulo: normalizar(c.title),
          cabeza: normalizar(`${c.title} ${primera} ${c.codigo || ''} ${c.artist || ''}`),
          letra: normalizar(c.lyrics.split('\n').map(quitarAcordes).join(' ')),
        });
      });
    }
    return todas;
  }, [grupos]);

  // Resultado: por sección, y dentro de cada una lo más parecido primero
  const resultado = useMemo(() => {
    const palabras = normalizar(consulta).split(/\s+/).filter(Boolean);
    const porGrupo = new Map<string, { e: Entrada; puntos: number }[]>();
    for (const e of entradas) {
      let puntos = 0;
      if (palabras.length) {
        const unaPalabra = palabras.length === 1 ? palabras[0] : '';
        if (unaPalabra && e.codigo === unaPalabra) puntos = 0;
        else if (unaPalabra && /\d/.test(unaPalabra) && e.codigo.startsWith(unaPalabra)) puntos = 1;
        else if (palabras.every((p) => e.titulo.includes(p))) puntos = 2;
        else if (palabras.every((p) => e.cabeza.includes(p))) puntos = 3;
        else if (palabras.every((p) => e.letra.includes(p) || e.cabeza.includes(p))) puntos = 4;
        else continue;
      }
      const lista = porGrupo.get(e.grupo) || [];
      lista.push({ e, puntos });
      porGrupo.set(e.grupo, lista);
    }
    return grupos
      .filter((g) => porGrupo.has(g.id))
      .map((g) => ({
        ...g,
        items: porGrupo.get(g.id)!.sort((a, b) => a.puntos - b.puntos || a.e.orden - b.e.orden),
      }));
  }, [consulta, entradas, grupos]);

  const total = resultado.reduce((s, g) => s + g.items.length, 0);
  const buscando = consulta.trim() !== '';

  // Al abrir: el canto actual a la vista. Con teclado/ratón el foco va al buscador; en el
  // celular, al índice (sin abrir el teclado de golpe)
  useEffect(() => {
    const actual = listaRef.current?.querySelector<HTMLElement>('[aria-current="true"]');
    actual?.scrollIntoView({ block: 'center' });
    if (window.matchMedia('(pointer: fine)').matches) buscarRef.current?.focus({ preventScroll: true });
    else raizRef.current?.focus({ preventScroll: true });
  }, []);

  const irASeccion = (gid: string) => {
    const titulo = document.getElementById(`${id}-sec-${gid}`);
    if (!titulo) return;
    titulo.scrollIntoView({ block: 'start' });
    titulo.focus({ preventScroll: true });
  };

  const alTeclear = (e: React.KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    // Escape no cierra todo el cancionero: primero borra la búsqueda, luego vuelve al canto
    e.stopPropagation();
    e.nativeEvent.stopImmediatePropagation();
    if (busqueda) {
      setBusqueda('');
      buscarRef.current?.focus();
    } else onCerrar?.();
  };

  const primerResultado = () => listaRef.current?.querySelector<HTMLButtonElement>('.rc-indice-canto');

  return (
    <div className="rc-indice" id={id} ref={raizRef} tabIndex={-1} aria-label="Índice de cantos" onKeyDown={alTeclear}>
      <div className="rc-indice-cabeza">
        <label className="rc-indice-etiqueta" htmlFor={`${id}-buscar`}>
          Buscar un canto
        </label>
        <div className="rc-indice-campo">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            ref={buscarRef}
            id={`${id}-buscar`}
            type="search"
            className="rc-indice-buscar"
            placeholder="Título, letra o código (K23)"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                primerResultado()?.click();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                primerResultado()?.focus();
              }
            }}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-describedby={`${id}-cuenta`}
          />
        </div>
        {!buscando && grupos.length > 1 && (
          <nav className="rc-indice-secciones" aria-label="Ir a una sección">
            {grupos.map((g) => (
              <button key={g.id} type="button" onClick={() => irASeccion(g.id)}>
                {g.nombre}
              </button>
            ))}
          </nav>
        )}
        <p className="rc-indice-cuenta" id={`${id}-cuenta`} aria-live="polite">
          {buscando
            ? total === 0
              ? 'Ningún canto coincide'
              : `${total} ${total === 1 ? 'canto' : 'cantos'}`
            : `${total} cantos`}
          {cargando && ' · cargando los del libro…'}
        </p>
        {error && (
          <p className="rc-indice-aviso" role="status">
            No se pudieron cargar los cantos del libro. Revisa tu conexión.{' '}
            {onReintentar && (
              <button type="button" onClick={onReintentar}>
                Reintentar
              </button>
            )}
          </p>
        )}
      </div>

      <div className="rc-indice-lista" ref={listaRef}>
        {resultado.map((g) => {
          // Si la sección trae códigos del libro, los títulos quedan alineados aunque alguno no tenga
          const conCodigos = g.items.some((x) => x.e.c.codigo);
          return (
          <section key={g.id} aria-labelledby={`${id}-sec-${g.id}`}>
            <h3 id={`${id}-sec-${g.id}`} tabIndex={-1}>
              {g.nombre} <span>{g.items.length}</span>
            </h3>
            <ul>
              {g.items.map(({ e }) => (
                <li key={e.c.id}>
                  <button
                    type="button"
                    className="rc-indice-canto"
                    aria-current={e.c.id === actualId ? 'true' : undefined}
                    onClick={() => onElegir(e.c.id)}
                  >
                    {conCodigos && (
                      <span className="rc-indice-codigo" aria-hidden={e.c.codigo ? undefined : true}>
                        {e.c.codigo}
                      </span>
                    )}
                    <span className="rc-indice-textos">
                      <span className="rc-indice-titulo">{e.c.title}</span>
                      {e.primera && normalizar(e.primera) !== e.titulo && (
                        <span className="rc-indice-primera">{e.primera}</span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          );
        })}
      </div>
    </div>
  );
}
