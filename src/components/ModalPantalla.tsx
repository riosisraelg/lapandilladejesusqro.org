'use client';

import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAjustePresentacion } from './recursos/ajustePresentacion';

/**
 * Modal a pantalla completa: el mismo para todos los recursos del sitio
 * (Misa, Rosario y oraciones, Cancionero, Confesión, Kerigma, eventos del calendario…).
 *
 * - Ocupa toda la pantalla, sin huecos arriba ni esquinas redondeadas.
 * - Barra superior café (como el encabezado del sitio) con el título, las acciones
 *   propias de cada recurso (idioma, flechas…) y el botón de cerrar.
 * - Respeta las zonas seguras del celular (notch, barra de gestos).
 * - Se cierra con Escape; al abrir pone el foco en "Cerrar" y al cerrar lo regresa.
 *
 * - En modo presentación (`presentar`), la letra y las columnas se ajustan solas al tamaño
 *   de la pantalla, de laptop a ultrawide (ver recursos/ajustePresentacion.ts).
 *
 * El contenido va dentro de `.recursos-modal-card` para que los estilos propios de cada
 * recurso (deck-modal-layout, confesion-modal-layout, apple-music-mode…) sigan aplicando.
 */
interface ModalPantallaProps {
  abierto: boolean;
  cerrando?: boolean;
  onCerrar: () => void;
  titulo: string;
  subtitulo?: string;
  /** Controles propios del recurso que van en la barra, junto a "Cerrar". */
  acciones?: React.ReactNode;
  /** Para vistas de fondo oscuro (letras tipo Apple Music). */
  oscuro?: boolean;
  /** Modo presentación (compartir pantalla): letra grande y solo lo esencial. */
  presentar?: boolean;
  /** Clase del contenido (layout propio de cada recurso). */
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

export default function ModalPantalla({
  abierto,
  cerrando = false,
  onCerrar,
  titulo,
  subtitulo,
  acciones,
  oscuro = false,
  presentar = false,
  className = '',
  style,
  children,
}: ModalPantallaProps) {
  const [montado, setMontado] = useState(false);
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const raizRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMontado(true), []);

  // Al abrir: arriba del todo, foco en "Cerrar"; al cerrar: el foco vuelve a donde estaba
  useEffect(() => {
    if (!abierto) return;
    const previo = document.activeElement as HTMLElement | null;
    cuerpoRef.current?.scrollTo(0, 0);
    cuerpoRef.current
      ?.querySelectorAll<HTMLElement>('.recursos-modal-body, .confesion-modal-body, .lyric-scroll-container, .gcal-scrollable-body')
      .forEach((el) => { el.scrollTop = 0; });
    cerrarRef.current?.focus({ preventScroll: true });
    return () => previo?.focus?.({ preventScroll: true });
  }, [abierto]);

  // Escape cierra
  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar(); };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [abierto, onCerrar]);

  useAjustePresentacion(raizRef, presentar && abierto && montado);

  // Avisa a la portada (cielo y barcas, public/barca/) que se abrió o cerró una ventana: con una
  // encima, sus animaciones se detienen del todo y con este aviso se reanudan
  useEffect(() => {
    if (montado) window.dispatchEvent(new Event('modal-pantalla'));
  }, [abierto, montado]);

  if (!abierto || !montado) return null;

  return createPortal(
    <div
      ref={raizRef}
      className={`modal-pantalla${oscuro ? ' oscuro' : ''}${presentar ? ' presentar' : ''}${cerrando ? ' cerrando' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <header className="modal-pantalla-barra">
        <div className="modal-pantalla-titulos">
          <h2 className="modal-pantalla-titulo">{titulo}</h2>
          {subtitulo && <p className="modal-pantalla-subtitulo">{subtitulo}</p>}
        </div>
        {acciones && <div className="modal-pantalla-acciones">{acciones}</div>}
        <button ref={cerrarRef} type="button" className="modal-pantalla-cerrar" onClick={onCerrar} aria-label="Cerrar">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </header>
      <div ref={cuerpoRef} className="modal-pantalla-cuerpo">
        <div className={`recursos-modal-card ${className}`} style={style}>
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
