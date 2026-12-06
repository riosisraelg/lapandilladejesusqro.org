import React from 'react';
import Etiqueta from './Etiqueta';
import { IconoLibro } from './Iconos';

/**
 * Un pasaje bíblico: el mismo componente para las Lecturas del día, el Rosario y la Biblia.
 * Recibe los versículos (con número, párrafo y saltos de poesía) o, si no los hay, el texto corrido.
 *   variante "lectura": texto para leer en voz alta (misa, Biblia)
 *   variante "cita":    pasaje breve con filete dorado (rosario)
 */
export interface VersoPasaje {
  cap: number;
  v: number;
  texto: string;
  parrafo?: boolean;
}

export default function Pasaje({
  versos,
  texto,
  cita,
  numeros = true,
  variante = 'lectura',
  vacio,
  className = '',
}: {
  versos?: VersoPasaje[];
  /** Texto corrido, cuando no hay versículos */
  texto?: string;
  /** Se muestra como etiqueta arriba del pasaje */
  cita?: string;
  /** Números de versículo (en "cita" se ocultan por defecto si no se piden) */
  numeros?: boolean;
  variante?: 'lectura' | 'cita';
  /** Mensaje cuando no hay texto */
  vacio?: React.ReactNode;
  className?: string;
}) {
  const hay = (versos && versos.length > 0) || (texto && texto.trim());
  const clase = `rc-pasaje rc-pasaje--${variante} ${className}`.trim();

  if (!hay) {
    return vacio ? <p className="rc-texto-suave">{vacio}</p> : null;
  }

  // Párrafos: uno nuevo donde el texto lo marca o donde empieza poesía
  const parrafos: VersoPasaje[][] = [];
  if (versos?.length) {
    let actual: VersoPasaje[] = [];
    versos.forEach((v, i) => {
      const poesia = v.texto.includes('\n');
      if (i > 0 && (v.parrafo || poesia || actual.some((x) => x.texto.includes('\n')))) {
        parrafos.push(actual);
        actual = [];
      }
      actual.push(v);
    });
    if (actual.length) parrafos.push(actual);
  }

  return (
    <div className={clase}>
      {cita && (
        <Etiqueta tono="oro" icono={<IconoLibro tam={15} />}>
          {cita}
        </Etiqueta>
      )}
      {parrafos.length ? (
        <div className="rc-pasaje-texto">
          {parrafos.map((p, i) => (
            <p key={i}>
              {p.map((v, j) => {
                const anterior = j > 0 ? p[j - 1] : i > 0 ? parrafos[i - 1][parrafos[i - 1].length - 1] : null;
                const capNuevo = numeros && anterior && anterior.cap !== v.cap;
                return (
                  <React.Fragment key={`${v.cap}:${v.v}`}>
                    {j > 0 && ' '}
                    {numeros && (
                      <sup className="rc-verso" aria-hidden="true">
                        {capNuevo ? `${v.cap},${v.v}` : v.v}
                      </sup>
                    )}
                    {v.texto}
                  </React.Fragment>
                );
              })}
            </p>
          ))}
        </div>
      ) : (
        <div className="rc-pasaje-texto">
          {texto!
            .split(/\n{2,}/)
            .map((p, i) => <p key={i}>{p}</p>)}
        </div>
      )}
    </div>
  );
}
