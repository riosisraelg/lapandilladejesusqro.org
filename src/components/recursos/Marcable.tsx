import React from 'react';
import { IconoPalomita } from './Iconos';

/**
 * Renglón que se puede marcar (casilla real, toda la fila es tocable, ≥ 48px).
 * En la confesión sirve para apuntar lo que uno quiere recordar; no se guarda en ningún lado.
 */
export default function Marcable({
  marcado,
  onCambiar,
  children,
  detalle,
}: {
  marcado: boolean;
  onCambiar: (marcado: boolean) => void;
  children: React.ReactNode;
  detalle?: React.ReactNode;
}) {
  return (
    <label className={`rc-marcable${marcado ? ' marcado' : ''}`}>
      <input type="checkbox" checked={marcado} onChange={(e) => onCambiar(e.target.checked)} />
      <span className="rc-marcable-caja" aria-hidden="true"><IconoPalomita tam={16} /></span>
      <span className="rc-marcable-texto">
        {children}
        {detalle && <span className="rc-marcable-detalle">{detalle}</span>}
      </span>
    </label>
  );
}
