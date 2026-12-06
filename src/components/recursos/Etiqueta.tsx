import React from 'react';

/** Etiqueta píldora pequeña (citas bíblicas, "Hoy", tipo de evento…). */
type Tono = 'triplay' | 'oro' | 'casco' | 'aviso';

export default function Etiqueta({
  tono = 'triplay',
  icono,
  className = '',
  children,
}: {
  tono?: Tono;
  icono?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span className={`rc-etiqueta rc-etiqueta--${tono} ${className}`.trim()}>
      {icono}
      {children}
    </span>
  );
}
