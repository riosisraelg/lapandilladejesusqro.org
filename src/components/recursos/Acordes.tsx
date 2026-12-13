'use client';

import React from 'react';
import { separarAcordes, nombreAcorde, posicionGuitarra, type Notacion } from '../../lib/acordes';

/**
 * Acordes del cancionero (src/lib/acordes.ts tiene el formato y los datos).
 *   - BotonAcordes: en la barra del modal, junto a la X; muestra u oculta los acordes.
 *   - LineaConAcordes: un renglón con cada acorde encima de su sílaba.
 *   - PanelAcordes: tono/cejilla, notación (C D E · Do Re Mi) y cómo se toca cada acorde en la guitarra.
 */

export function BotonAcordes({ activo, onCambiar }: { activo: boolean; onCambiar: (activo: boolean) => void }) {
  return (
    <button
      type="button"
      className={`rc-acordes-boton${activo ? ' activo' : ''}`}
      aria-pressed={activo}
      onClick={(e) => {
        e.stopPropagation();
        onCambiar(!activo);
      }}
      title={activo ? 'Ocultar los acordes' : 'Ver los acordes y cómo tocarlos en la guitarra'}
    >
      {/* Púa de guitarra con una nota */}
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21c-3.5-3-7-7.5-7-12 0-3 3-5 7-5s7 2 7 5c0 4.5-3.5 9-7 12z" />
        <path d="M13.5 7v6.2a1.8 1.8 0 1 1-1.5-1.8h1.5" />
      </svg>
      <span>Acordes</span>
    </button>
  );
}

/**
 * Renglón con acordes. Cada palabra que lleva un acorde se mantiene junta (no se parte entre
 * renglones) y el acorde queda encima de la sílaba exacta. Los acordes sin texto (al final o
 * seguidos) se dibujan uno tras otro.
 */
export function LineaConAcordes({ texto, notacion }: { texto: string; notacion: Notacion }) {
  const trozos = separarAcordes(texto);
  if (!trozos.some((t) => t.acorde)) return <>{texto}</>;

  // Reparte los trozos en palabras: [{acorde, texto}] por palabra, con los espacios aparte
  type Pieza = { acorde: string | null; texto: string };
  const palabras: (Pieza[] | ' ')[] = [];
  let actual: Pieza[] = [];
  const cerrar = () => {
    if (actual.length) palabras.push(actual);
    actual = [];
  };
  for (const t of trozos) {
    const partes = t.texto.split(/( +)/);
    partes.forEach((parte, i) => {
      const acorde = i === 0 ? t.acorde : null;
      if (/^ +$/.test(parte)) {
        cerrar();
        palabras.push(' ');
      } else if (parte || acorde) {
        actual.push({ acorde, texto: parte });
      }
    });
  }
  cerrar();

  return (
    <span className="ac-linea">
      {palabras.map((p, i) =>
        p === ' ' ? (
          ' '
        ) : p.some((x) => x.acorde) ? (
          <span className="ac-palabra" key={i}>
            {p.map((x, j) =>
              x.acorde ? (
                <span className={`ac-trozo${x.texto ? '' : ' ac-trozo--solo'}`} key={j}>
                  <span className="ac-acorde">{nombreAcorde(x.acorde, notacion)}</span>
                  {x.texto || '\u00a0'}
                </span>
              ) : (
                <React.Fragment key={j}>{x.texto}</React.Fragment>
              )
            )}
          </span>
        ) : (
          <React.Fragment key={i}>{p.map((x) => x.texto).join('')}</React.Fragment>
        )
      )}
    </span>
  );
}

/** Diagrama de guitarra: 6 cuerdas (6.ª grave a la izquierda), 5 trastes, cejilla y "x"/"o" arriba */
export function DiagramaGuitarra({ acorde, notacion }: { acorde: string; notacion: Notacion }) {
  const pos = posicionGuitarra(acorde);
  const nombre = nombreAcorde(acorde, notacion);
  if (!pos) {
    return (
      <figure className="ac-diagrama ac-diagrama--sin">
        <figcaption>{nombre}</figcaption>
      </figure>
    );
  }
  const trastes = [...pos.trastes].map((c) => (c === 'x' ? -1 : Number(c)));
  const pisados = trastes.filter((t) => t > 0);
  const max = Math.max(...pisados, 0);
  // Si el acorde va arriba del mástil, se dibuja desde su primer traste (y se indica cuál es)
  const desde = max > 4 ? Math.min(...pisados) : 1;
  const X0 = 14, Y0 = 18, DX = 12, DY = 14; // cuerdas cada 12, trastes cada 14
  const x = (cuerda: number) => X0 + cuerda * DX;
  const y = (traste: number) => Y0 + (traste - desde + 0.5) * DY;
  const cejilla = pos.cejilla;
  const cuerdasCejilla = cejilla ? trastes.map((t, i) => (t === cejilla ? i : -1)).filter((i) => i >= 0) : [];

  return (
    <figure className="ac-diagrama">
      <figcaption>{nombre}</figcaption>
      <svg viewBox="0 0 88 94" width="88" height="94" role="img" aria-label={`${nombre} en guitarra: ${pos.trastes}`}>
        {/* Cejuela (o el número de traste) */}
        {desde === 1 ? (
          <rect x={X0 - 1} y={Y0 - 3} width={DX * 5 + 2} height="3" className="ac-cejuela" />
        ) : (
          <text x={X0 + DX * 5 + 6} y={Y0 + DY * 0.5 + 4} className="ac-traste-num">{desde}</text>
        )}
        {[0, 1, 2, 3, 4, 5].map((t) => (
          <line key={`t${t}`} x1={X0} x2={X0 + DX * 5} y1={Y0 + t * DY} y2={Y0 + t * DY} className="ac-linea-traste" />
        ))}
        {[0, 1, 2, 3, 4, 5].map((c) => (
          <line key={`c${c}`} x1={x(c)} x2={x(c)} y1={Y0} y2={Y0 + 5 * DY} className="ac-cuerda" />
        ))}
        {/* Arriba: x = no se toca, o = al aire */}
        {trastes.map((t, c) =>
          t === -1 ? (
            <text key={`a${c}`} x={x(c)} y={Y0 - 7} className="ac-marca">×</text>
          ) : t === 0 ? (
            <circle key={`a${c}`} cx={x(c)} cy={Y0 - 9} r="3" className="ac-aire" />
          ) : null
        )}
        {cuerdasCejilla.length > 1 && (
          <rect
            x={x(cuerdasCejilla[0]) - 4}
            y={y(cejilla!) - 4.5}
            width={x(cuerdasCejilla[cuerdasCejilla.length - 1]) - x(cuerdasCejilla[0]) + 8}
            height="9"
            rx="4.5"
            className="ac-dedo"
          />
        )}
        {trastes.map((t, c) =>
          t > 0 && !(cuerdasCejilla.length > 1 && t === cejilla) ? (
            <circle key={`d${c}`} cx={x(c)} cy={y(t)} r="4.5" className="ac-dedo" />
          ) : null
        )}
      </svg>
    </figure>
  );
}

export function PanelAcordes({
  acordes,
  nota,
  notacion,
  onNotacion,
}: {
  acordes: string[];
  nota?: string;
  notacion: Notacion;
  onNotacion: (n: Notacion) => void;
}) {
  if (!acordes.length) {
    return (
      <div className="ac-panel">
        <p className="ac-nota">Aún no tenemos los acordes de esta canción.</p>
      </div>
    );
  }
  return (
    <div className="ac-panel">
      <div className="ac-panel-cabeza">
        {nota && <p className="ac-nota">{nota}</p>}
        <div className="ac-notacion" role="group" aria-label="Notación de los acordes">
          <button type="button" aria-pressed={notacion === 'americana'} onClick={() => onNotacion('americana')}>C D E</button>
          <button type="button" aria-pressed={notacion === 'latina'} onClick={() => onNotacion('latina')}>Do Re Mi</button>
        </div>
      </div>
      <div className="ac-diagramas" aria-label="Cómo se tocan en la guitarra">
        {acordes.map((a) => (
          <DiagramaGuitarra key={a} acorde={a} notacion={notacion} />
        ))}
      </div>
    </div>
  );
}
