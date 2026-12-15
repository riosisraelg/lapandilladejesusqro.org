/**
 * Piezas compartidas de los recursos (todo lo que se abre en ModalPantalla).
 * Estilos en ./recursos.css (importado en app/layout.tsx), todos con prefijo `rc-`;
 * las estampitas, en ./estampitas.css (prefijo `es-`).
 */
export { default as Boton } from './Boton';
export { default as BotonIdioma } from './BotonIdioma';
export { default as BotonPresentar } from './BotonPresentar';
export { default as Etiqueta } from './Etiqueta';
export { default as Encabezado } from './Encabezado';
export { default as Tarjeta } from './Tarjeta';
export { default as Segmentado } from './Segmentado';
export type { OpcionSegmentado } from './Segmentado';
export { default as NavegadorPasos } from './NavegadorPasos';
export { default as Acordeon } from './Acordeon';
export { default as Marcable } from './Marcable';
export { default as Pasaje } from './Pasaje';
export { default as Biblia } from './Biblia';
export { BotonAcordes, LineaConAcordes, PanelAcordes, DiagramaGuitarra } from './Acordes';
export { default as IndiceCanciones, BotonIndice, primeraLinea } from './IndiceCanciones';
export type { GrupoIndice } from './IndiceCanciones';
export { default as Estampitas, buscarEstampita, useGiroscopio, BotonGiroscopio } from './Estampitas';
export type { Giroscopio } from './Estampitas';
export { default as Estampita } from './Estampita';
export type { VersoPasaje } from './Pasaje';
export * from './Iconos';

