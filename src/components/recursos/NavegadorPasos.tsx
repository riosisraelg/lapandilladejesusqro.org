import React from 'react';
import { IconoAnterior, IconoSiguiente } from './Iconos';

/**
 * Barra inferior para avanzar paso a paso (Confesión, mazos de oraciones, Rosario).
 * Anterior · progreso · Siguiente, con botones grandes al alcance del pulgar.
 * - Hasta 8 pasos muestra puntos; con más, una barra de progreso.
 * - `ciclico`: los botones nunca se desactivan (los mazos dan la vuelta).
 * - El estado se anuncia a lectores de pantalla (aria-live).
 */
export default function NavegadorPasos({
  indice,
  total,
  onAnterior,
  onSiguiente,
  ciclico = false,
  textos = {},
  actual,
  ariaLabel = 'Navegación entre pasos',
  className = '',
}: {
  indice: number;
  total: number;
  onAnterior: () => void;
  onSiguiente: () => void;
  ciclico?: boolean;
  textos?: { anterior?: string; siguiente?: string; de?: string; final?: string };
  /** Nombre del paso actual (se muestra bajo el progreso y se anuncia). */
  actual?: string;
  ariaLabel?: string;
  className?: string;
}) {
  const { anterior = 'Anterior', siguiente = 'Siguiente', de = 'de', final } = textos;
  const esPrimero = indice <= 0;
  const esUltimo = indice >= total - 1;
  const conPuntos = total <= 8;
  const avance = total > 0 ? ((indice + 1) / total) * 100 : 0;
  const estado = `${indice + 1} ${de} ${total}`;

  return (
    <nav className={`rc-pasos ${className}`.trim()} aria-label={ariaLabel}>
      <button
        type="button"
        className="rc-boton rc-boton--linea rc-pasos-boton"
        onClick={onAnterior}
        disabled={!ciclico && esPrimero}
        aria-label={anterior}
      >
        <IconoAnterior />
        <span className="rc-pasos-texto">{anterior}</span>
      </button>

      <div className="rc-pasos-centro">
        {conPuntos ? (
          <div className="rc-pasos-puntos" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span key={i} className={`rc-pasos-punto${i === indice ? ' actual' : ''}${i < indice ? ' hecho' : ''}`} />
            ))}
          </div>
        ) : (
          <div className="rc-pasos-barra" aria-hidden="true">
            <span style={{ width: `${avance}%` }} />
          </div>
        )}
        <p className="rc-pasos-estado" aria-live="polite">
          <span className="rc-pasos-cuenta">{estado}</span>
          {actual && <span className="rc-pasos-actual">{actual}</span>}
        </p>
      </div>

      <button
        type="button"
        className="rc-boton rc-boton--casco rc-pasos-boton"
        onClick={onSiguiente}
        disabled={!ciclico && esUltimo && !final}
        aria-label={esUltimo && final ? final : siguiente}
      >
        <span className="rc-pasos-texto">{esUltimo && final ? final : siguiente}</span>
        <IconoSiguiente />
      </button>
    </nav>
  );
}
