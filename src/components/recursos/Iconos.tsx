/**
 * Íconos de trazo para los recursos (mismo trazo que la portada "La barca").
 * Todos son decorativos: el texto o el aria-label del botón dice qué hacen.
 */
import React from 'react';

type IconoProps = { tam?: number; className?: string };

const base = (tam: number, className?: string) => ({
  width: tam,
  height: tam,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false,
  className,
});

export const IconoAnterior = ({ tam = 20, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M15 5l-7 7 7 7" /></svg>
);

export const IconoSiguiente = ({ tam = 20, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M9 5l7 7-7 7" /></svg>
);

export const IconoAbajo = ({ tam = 20, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M6 9l6 6 6-6" /></svg>
);

export const IconoPalomita = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);

export const IconoActualizar = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M20 11a8 8 0 10-2.3 5.7" /><path d="M20 4v7h-7" /></svg>
);

export const IconoLibro = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M4 5.5A2.5 2.5 0 016.5 3H20v15H6.5A2.5 2.5 0 004 20.5z" /><path d="M4 20.5A2.5 2.5 0 016.5 18H20v3H6.5" /></svg>
);

export const IconoCruz = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M12 3v18M7 8h10" /></svg>
);

export const IconoMapa = ({ tam = 20, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0116 0z" /><circle cx="12" cy="10" r="3" /></svg>
);

export const IconoNotas = ({ tam = 20, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M5 6h14M5 11h14M5 16h9" /></svg>
);

export const IconoCalendario = ({ tam = 20, className }: IconoProps) => (
  <svg {...base(tam, className)}><rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>
);

export const IconoExterno = ({ tam = 14, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5" /></svg>
);

export const IconoEnlace = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" /></svg>
);

/** Marcador (guardar en la colección) */
export const IconoGuardar = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></svg>
);

/** Celular que se mueve (giroscopio) */
export const IconoCelular = ({ tam = 18, className }: IconoProps) => (
  <svg {...base(tam, className)}><rect x="7.5" y="3" width="9" height="18" rx="2" /><path d="M11 18h2" /><path d="M4 9.5c-.8 1.6-.8 3.4 0 5M20 9.5c.8 1.6.8 3.4 0 5" /></svg>
);
