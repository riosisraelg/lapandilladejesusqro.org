'use client';

import React, { useId, useState } from 'react';
import { IconoAbajo } from './Iconos';

/**
 * Sección plegable: botón con aria-expanded + región.
 * Controlado (`abierto` + `onAlternar`) o libre (`inicialAbierto`).
 * Se usa en el examen de conciencia y en las oraciones de cada decena del Rosario.
 */
export default function Acordeon({
  titulo,
  numero,
  resumen,
  abierto,
  inicialAbierto = false,
  onAlternar,
  className = '',
  children,
}: {
  titulo: React.ReactNode;
  /** Número en círculo antes del título. */
  numero?: React.ReactNode;
  /** Dato a la derecha (p. ej. "2 marcadas"). */
  resumen?: React.ReactNode;
  abierto?: boolean;
  inicialAbierto?: boolean;
  onAlternar?: (abierto: boolean) => void;
  className?: string;
  children: React.ReactNode;
}) {
  const [libre, setLibre] = useState(inicialAbierto);
  const estaAbierto = abierto ?? libre;
  const id = useId();

  return (
    <div className={`rc-acordeon${estaAbierto ? ' abierto' : ''} ${className}`.trim()}>
      <button
        type="button"
        className="rc-acordeon-boton"
        aria-expanded={estaAbierto}
        aria-controls={id}
        onClick={(e) => {
          e.stopPropagation();
          if (abierto === undefined) setLibre(!estaAbierto);
          onAlternar?.(!estaAbierto);
        }}
      >
        {numero !== undefined && <span className="rc-acordeon-numero" aria-hidden="true">{numero}</span>}
        <span className="rc-acordeon-titulo">{titulo}</span>
        {resumen && <span className="rc-acordeon-resumen">{resumen}</span>}
        <IconoAbajo className="rc-acordeon-flecha" />
      </button>
      <div id={id} className="rc-acordeon-cuerpo" hidden={!estaAbierto}>
        {children}
      </div>
    </div>
  );
}
