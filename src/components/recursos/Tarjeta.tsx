import React from 'react';

/**
 * Tarjeta del diseño "La barca".
 * - `blanca`: papel claro con filete (lecturas, oraciones).
 * - `triplay`: fondo madera clara (notas, reflexiones).
 * - `casco`: madera oscura con la franja de tablones, como "Próximo encuentro".
 * - `destacada`: blanca con filete de oro (Evangelio, oración principal).
 */
type Tono = 'blanca' | 'triplay' | 'casco' | 'destacada';

export default function Tarjeta({
  tono = 'blanca',
  antetitulo,
  titulo,
  extra,
  pie,
  as: Etiqueta = 'section',
  nivel = 4,
  className = '',
  children,
  ...resto
}: {
  tono?: Tono;
  antetitulo?: React.ReactNode;
  titulo?: React.ReactNode;
  /** Dato a la derecha del encabezado (cita, autor…). */
  extra?: React.ReactNode;
  /** Línea final separada por un filete (aclamaciones, notas). */
  pie?: React.ReactNode;
  as?: 'section' | 'article' | 'div';
  nivel?: 3 | 4 | 5;
  className?: string;
  children?: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLElement>, 'title'>) {
  const H = (`h${nivel}`) as 'h3' | 'h4' | 'h5';
  const tieneCabeza = antetitulo || titulo || extra;
  return (
    <Etiqueta className={`rc-tarjeta rc-tarjeta--${tono} ${className}`.trim()} {...resto}>
      {tieneCabeza && (
        <div className="rc-tarjeta-cabeza">
          <div className="rc-tarjeta-titulos">
            {antetitulo && <p className="rc-antetitulo">{antetitulo}</p>}
            {titulo && <H className="rc-tarjeta-titulo">{titulo}</H>}
          </div>
          {extra && <div className="rc-tarjeta-extra">{extra}</div>}
        </div>
      )}
      {children}
      {pie && <div className="rc-tarjeta-pie">{pie}</div>}
    </Etiqueta>
  );
}
