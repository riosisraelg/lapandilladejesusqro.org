import React from 'react';

/**
 * "Compartir pantalla": activa el modo presentación del recurso (letra grande, solo el texto y la
 * imagen, una parte a la vez). Pensado para quien comparte la pantalla de su computadora en una
 * llamada y la ven desde un teléfono. Solo aparece en pantallas de escritorio (ver recursos.css).
 */
export default function BotonPresentar({
  activo,
  onCambiar,
  idioma,
}: {
  activo: boolean;
  onCambiar: (activo: boolean) => void;
  idioma: 'es' | 'en';
}) {
  const en = idioma === 'en';
  return (
    <button
      type="button"
      className={`rc-presentar-boton${activo ? ' activo' : ''}`}
      aria-pressed={activo}
      onClick={(e) => {
        e.stopPropagation();
        onCambiar(!activo);
      }}
      title={
        activo
          ? en ? 'Back to the normal view' : 'Volver a la vista normal'
          : en ? 'Large text for sharing your screen on a call' : 'Letra grande para compartir tu pantalla en una llamada'
      }
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {activo ? (
          <path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3" />
        ) : (
          <>
            <rect x="2" y="3" width="20" height="14" rx="2" />
            <path d="M8 21h8M12 17v4M9 10l3-3 3 3M12 7v6" />
          </>
        )}
      </svg>
      <span>{activo ? (en ? 'Exit sharing' : 'Salir') : (en ? 'Share screen' : 'Compartir pantalla')}</span>
    </button>
  );
}
