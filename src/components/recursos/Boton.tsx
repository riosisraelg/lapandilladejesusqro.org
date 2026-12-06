import React from 'react';

/**
 * Botón píldora del diseño "La barca" (radio 999px, Josefin Sans 700, alto mínimo 48px).
 * Con `href` se pinta como enlace; sin él, como <button type="button">.
 */
type Variante = 'casco' | 'oro' | 'linea' | 'claro' | 'whatsapp' | 'fantasma';

type ComunProps = {
  variante?: Variante;
  /** Ocupa todo el ancho disponible. */
  bloque?: boolean;
  /** Versión compacta (44px) para barras y encabezados. */
  chico?: boolean;
  icono?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

type ComoBoton = ComunProps & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'> & { href?: undefined };
type ComoEnlace = ComunProps & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'className' | 'children'> & { href: string };

export type BotonProps = ComoBoton | ComoEnlace;

export default function Boton(props: BotonProps) {
  const { variante = 'casco', bloque = false, chico = false, icono, className = '', children, ...resto } = props;
  const clases = [
    'rc-boton',
    `rc-boton--${variante}`,
    bloque ? 'rc-boton--bloque' : '',
    chico ? 'rc-boton--chico' : '',
    className,
  ].filter(Boolean).join(' ');

  const contenido = (
    <>
      {icono}
      {children !== undefined && children !== null && <span>{children}</span>}
    </>
  );

  if (typeof (resto as ComoEnlace).href === 'string') {
    return <a className={clases} {...(resto as Omit<ComoEnlace, keyof ComunProps>)}>{contenido}</a>;
  }
  const { type = 'button', ...botonResto } = resto as Omit<ComoBoton, keyof ComunProps>;
  return <button type={type} className={clases} {...botonResto}>{contenido}</button>;
}
