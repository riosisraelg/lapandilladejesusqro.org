import React from 'react';

/**
 * Encabezado de sección: antetítulo (oro), título (Josefin Sans) e intro opcional.
 * `nivel` solo cambia la etiqueta HTML (la barra del modal ya es el h2).
 */
export default function Encabezado({
  antetitulo,
  titulo,
  children,
  nivel = 3,
  centrado = false,
  extra,
  id,
  className = '',
}: {
  antetitulo?: React.ReactNode;
  titulo: React.ReactNode;
  /** Texto de introducción debajo del título. */
  children?: React.ReactNode;
  nivel?: 3 | 4;
  centrado?: boolean;
  /** Acción o etiqueta alineada a la derecha del título (p. ej. "Actualizar"). */
  extra?: React.ReactNode;
  id?: string;
  className?: string;
}) {
  const H = nivel === 3 ? 'h3' : 'h4';
  return (
    <header className={`rc-encabezado${centrado ? ' rc-encabezado--centrado' : ''} ${className}`.trim()}>
      <div className="rc-encabezado-fila">
        <div className="rc-encabezado-textos">
          {antetitulo && <p className="rc-antetitulo">{antetitulo}</p>}
          <H id={id} className="rc-encabezado-titulo">{titulo}</H>
        </div>
        {extra && <div className="rc-encabezado-extra">{extra}</div>}
      </div>
      {children && <div className="rc-encabezado-intro">{children}</div>}
    </header>
  );
}
