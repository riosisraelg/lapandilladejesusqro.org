import React from 'react';

/**
 * Cambio de idioma ES / EN para la barra del modal (o sobre fondo oscuro).
 * Un solo botón que alterna; muestra ambos idiomas y resalta el activo.
 */
export default function BotonIdioma({
  idioma,
  onCambiar,
  className = '',
}: {
  idioma: 'es' | 'en';
  onCambiar: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`rc-idioma ${className}`.trim()}
      onClick={onCambiar}
      aria-label={idioma === 'es' ? 'Idioma: español. Switch to English' : 'Language: English. Cambiar a español'}
      title={idioma === 'es' ? 'Switch to English' : 'Cambiar a español'}
    >
      <span className={idioma === 'es' ? 'activo' : ''} aria-hidden="true">ES</span>
      <span className={idioma === 'en' ? 'activo' : ''} aria-hidden="true">EN</span>
    </button>
  );
}
