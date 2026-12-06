'use client';

import React, { useEffect, useRef } from 'react';
import { IconoPalomita } from './Iconos';

/**
 * Selector de una opción entre varias (control segmentado).
 * - `pildoras`: fila de píldoras; con `desplazable` hace scroll horizontal en celular
 *   y mantiene a la vista la opción activa (mazos de oraciones, pasos de la confesión).
 * - `tarjetas`: rejilla de opciones con detalle (misterios del Rosario, tradición).
 * Cada opción es un <button aria-pressed>, así que funciona con teclado y lector de pantalla.
 */
export type OpcionSegmentado<T extends string> = {
  id: T;
  etiqueta: React.ReactNode;
  /** Texto secundario (solo en `tarjetas`). */
  detalle?: React.ReactNode;
  /** Etiqueta pequeña, p. ej. "Hoy". */
  insignia?: React.ReactNode;
  /** Número dentro de un círculo antes de la etiqueta (pasos). */
  numero?: number;
  /** Nombre accesible si la etiqueta visible es corta. */
  ariaLabel?: string;
};

export default function Segmentado<T extends string>({
  opciones,
  valor,
  onCambiar,
  ariaLabel,
  variante = 'pildoras',
  desplazable = false,
  columnas = 2,
  className = '',
}: {
  opciones: Array<OpcionSegmentado<T>>;
  valor: T;
  onCambiar: (id: T) => void;
  ariaLabel: string;
  variante?: 'pildoras' | 'tarjetas';
  desplazable?: boolean;
  /** Columnas de la rejilla en `tarjetas` (en pantallas anchas). */
  columnas?: 2 | 4;
  className?: string;
}) {
  const filaRef = useRef<HTMLDivElement>(null);

  // Mantener la opción activa a la vista dentro de la fila desplazable (solo en horizontal)
  useEffect(() => {
    if (!desplazable) return;
    const fila = filaRef.current;
    const activa = fila?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!fila || !activa) return;
    const izq = activa.offsetLeft - fila.offsetLeft;
    const destino = izq - (fila.clientWidth - activa.offsetWidth) / 2;
    const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    fila.scrollTo({ left: Math.max(0, destino), behavior: suave ? 'smooth' : 'auto' });
  }, [valor, desplazable]);

  const clases = [
    'rc-seg',
    `rc-seg--${variante}`,
    desplazable ? 'rc-seg--desplazable' : '',
    variante === 'tarjetas' ? `rc-seg--cols-${columnas}` : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div ref={filaRef} className={clases} role="group" aria-label={ariaLabel}>
      {opciones.map((op) => {
        const activa = op.id === valor;
        return (
          <button
            key={op.id}
            type="button"
            className={`rc-seg-opcion${activa ? ' activa' : ''}`}
            aria-pressed={activa}
            aria-label={op.ariaLabel}
            onClick={() => onCambiar(op.id)}
          >
            {op.numero !== undefined && <span className="rc-seg-numero" aria-hidden="true">{op.numero}</span>}
            {variante === 'tarjetas' ? (
              <span className="rc-seg-textos">
                <span className="rc-seg-etiqueta">
                  {op.etiqueta}
                  {op.insignia && <span className="rc-seg-insignia">{op.insignia}</span>}
                </span>
                {op.detalle && <span className="rc-seg-detalle">{op.detalle}</span>}
              </span>
            ) : (
              <span className="rc-seg-etiqueta">
                {op.etiqueta}
                {op.insignia && <span className="rc-seg-insignia">{op.insignia}</span>}
              </span>
            )}
            {variante === 'tarjetas' && (
              <span className="rc-seg-marca" aria-hidden="true">{activa && <IconoPalomita tam={16} />}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
