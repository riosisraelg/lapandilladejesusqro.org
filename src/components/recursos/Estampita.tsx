'use client';

/**
 * Una estampita como las de papel: al frente la imagen con marco dorado y el
 * nombre; al reverso, un texto breve (oración o frase). Se voltea al tocarla (o con Enter/Espacio).
 *
 * - El giro es 3D (rotateY) y respeta "reducir movimiento" (entonces solo cambia de cara).
 * - En computadora se inclina un poco con el ratón y el brillo se mueve, como una estampita
 *   plastificada. No hay animaciones continuas: solo reacciona al ratón (nada que caliente el teléfono).
 */
import React, { useRef } from 'react';
import type { Santo } from '../../data/estampitasData';

export default function Estampita({
  santo,
  volteada,
  onVoltear,
  chica = false,
}: {
  santo: Santo;
  volteada: boolean;
  onVoltear?: () => void;
  /** En la colección: solo el frente, más pequeña y sin voltear */
  chica?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  const inclinar = (e: React.PointerEvent) => {
    if (chica || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty('--es-rx', `${(-y * 8).toFixed(2)}deg`);
    ref.current.style.setProperty('--es-ry', `${(x * 10).toFixed(2)}deg`);
    ref.current.style.setProperty('--es-brillo', `${((x + 0.5) * 100).toFixed(0)}%`);
  };
  const enderezar = () => {
    ref.current?.style.setProperty('--es-rx', '0deg');
    ref.current?.style.setProperty('--es-ry', '0deg');
  };

  const frente = (
    <div className="es-cara es-frente" aria-hidden={volteada}>
      <div className="es-marco">
        <img src={santo.imagen.src} alt={santo.imagen.alt} draggable={false} />
        <span className="es-brillo" aria-hidden="true" />
      </div>
      <p className="es-franja">{santo.nombreCorto}</p>
    </div>
  );

  if (chica) return <div className="es-estampita es-estampita--chica">{frente}</div>;

  return (
    <div
      ref={ref}
      className={`es-estampita${volteada ? ' volteada' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={volteada}
      aria-label={volteada ? `Ver el frente de la estampita de ${santo.nombre}` : `Voltear la estampita de ${santo.nombre}`}
      onClick={onVoltear}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onVoltear?.();
        }
      }}
      onPointerMove={inclinar}
      onPointerLeave={enderezar}
    >
      <div className="es-giro">
        {frente}
        <div className="es-cara es-reverso" aria-hidden={!volteada}>
          <svg className="es-ornamento" viewBox="0 0 120 24" aria-hidden="true">
            <path d="M4 12h40M76 12h40" stroke="currentColor" strokeWidth="1" />
            <path d="M60 3v18M53 9h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="47" cy="12" r="1.6" fill="currentColor" />
            <circle cx="73" cy="12" r="1.6" fill="currentColor" />
          </svg>
          <p className="es-reverso-nombre">{santo.nombre}</p>
          <p className="es-reverso-encabezado">{santo.reverso.encabezado}</p>
          <p className="es-reverso-texto">{santo.reverso.texto}</p>
          {santo.reverso.pie && <p className="es-reverso-pie">{santo.reverso.pie}</p>}
          <p className="es-reverso-marca">La Pandilla de Jesús · Querétaro</p>
        </div>
      </div>
    </div>
  );
}
