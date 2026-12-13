'use client';

/**
 * Modo "Compartir pantalla": que lo que se está rezando o leyendo llene la pantalla.
 *
 * Quien presenta puede tener una laptop (1366×768), un monitor Full HD o 2K, o un ultrawide
 * (21:9 = 3440×1440, 32:9 = 5120×1440). Los que siguen la llamada ven esa pantalla reducida
 * en su teléfono, así que conviene la letra MÁS GRANDE posible sin tener que desplazarse.
 *
 * Para cada parte (oración, misterio o lectura) se prueba con 1, 2, 3 y 4 columnas y en cada
 * caso se busca, por bisección, la letra más grande que cabe en el alto disponible:
 *   - letra entre ~2.6 % y ~7.5 % del alto de la ventana;
 *   - cada columna entre 14 y 40 "em" de ancho (renglones que se leen cómodos);
 *   - gana la combinación con la letra más grande; si empatan, la de menos columnas.
 * Si nada cabe, una sola columna (renglones de máx. 40 em) con letra generosa, y se desplaza:
 * así se lee de corrido, sin subir y bajar entre columnas.
 *
 * El resultado son dos variables CSS en la parte visible (src/components/recursos/recursos.css):
 *   --p-letra     tamaño del texto (los títulos y etiquetas se calculan a partir de él)
 *   --p-columnas  número de columnas del texto
 */
import { useEffect, type RefObject } from 'react';

const SEPARACION_EM = 1.6; // espacio entre columnas (igual que column-gap en el CSS)
const EM_MIN = 14; // columna más angosta: ~30 caracteres por renglón
const EM_MAX = 40; // columna más ancha: ~80 caracteres por renglón
const MAX_COLUMNAS = 4;

/** La parte visible ahora: la tarjeta activa del Rosario o la lectura que se está presentando. */
function partes(raiz: HTMLElement): { objetivo: HTMLElement; desplazable: HTMLElement } | null {
  const carta = raiz.querySelector<HTMLElement>('.stacked-card.rc-carta.active');
  if (carta) return { objetivo: carta, desplazable: carta };
  const pila = raiz.querySelector<HTMLElement>('.rc-pila--presentar');
  const cuerpo = raiz.querySelector<HTMLElement>('.modal-pantalla-cuerpo');
  if (pila && cuerpo) return { objetivo: pila, desplazable: cuerpo };
  return null;
}

/** Calcula y aplica la mejor letra y número de columnas. Devuelve lo elegido (útil en pruebas). */
export function ajustarPresentacion(raiz: HTMLElement): { letra: number; columnas: number; cabe: boolean } | null {
  const p = partes(raiz);
  if (!p) return null;
  const { objetivo, desplazable } = p;
  const texto = objetivo.querySelector<HTMLElement>('.rc-pasaje-texto, .rc-oracion:not(.rc-oracion--chica), .rc-lectura');
  if (!texto) return null;

  const alto = window.innerHeight;
  const fMin = Math.max(22, Math.round(alto * 0.026));
  const fMax = Math.max(fMin, Math.round(alto * 0.075));

  const aplicar = (letra: number, columnas: number) => {
    objetivo.style.setProperty('--p-letra', `${letra}px`);
    objetivo.style.setProperty('--p-columnas', String(columnas));
    objetivo.dataset.presentarAjuste = `${letra}px·${columnas}`;
  };
  const desborde = () => desplazable.scrollHeight - desplazable.clientHeight;

  // Ancho del texto en una sola columna (no depende de la letra)
  delete objetivo.dataset.presentarDesborda;
  aplicar(fMin, 1);
  const ancho = texto.clientWidth;
  if (!ancho) return null;
  /** "em" de ancho de cada columna con esta letra */
  const emColumna = (f: number, c: number) => (ancho / f - SEPARACION_EM * (c - 1)) / c;

  let mejor: { letra: number; columnas: number } | null = null;
  for (let c = 1; c <= MAX_COLUMNAS; c++) {
    // Límites de letra para que la columna mida entre EM_MIN y EM_MAX
    const loAncho = Math.ceil(ancho / (EM_MAX * c + SEPARACION_EM * (c - 1)));
    const hiAncho = Math.floor(ancho / (EM_MIN * c + SEPARACION_EM * (c - 1)));
    let lo = Math.max(fMin, loAncho);
    let hi = Math.min(fMax, hiAncho);
    // Ultrawide con texto corto: si ni con la letra máxima los renglones quedan cómodos, igual se prueba
    if (lo > hi) {
      if (c === 1 && hiAncho >= fMin) lo = hi = Math.min(fMax, hiAncho);
      else continue;
    }
    if (emColumna(lo, c) < EM_MIN) continue;

    aplicar(lo, c);
    if (desborde() > 1) continue; // ni con la letra más chica cabe en tantas columnas
    // Bisección: la letra más grande que cabe
    while (hi - lo > 1) {
      const medio = Math.floor((lo + hi) / 2);
      aplicar(medio, c);
      if (desborde() <= 1) lo = medio;
      else hi = medio;
    }
    if (hi !== lo) {
      aplicar(hi, c);
      if (desborde() <= 1) lo = hi;
    }
    // Más columnas solo si la letra crece de verdad (≥ 4 %)
    if (!mejor || lo > mejor.letra * 1.04) mejor = { letra: lo, columnas: c };
  }

  // Si nada cabe, de todos modos hay que desplazarse: mejor una sola columna (se lee de corrido,
  // sin subir y bajar entre columnas) con letra generosa y renglones de máx. 40 em
  if (!mejor) {
    const letra = Math.min(fMax, Math.max(fMin, Math.round(window.innerWidth * 0.009 + alto * 0.028)));
    aplicar(letra, 1);
    objetivo.dataset.presentarDesborda = '';
    return { letra, columnas: 1, cabe: false };
  }
  aplicar(mejor.letra, mejor.columnas);
  return { ...mejor, cabe: true };
}

/**
 * Mantiene el ajuste al día: al cambiar de oración o lectura, al cambiar el tamaño de la
 * ventana, al cargar una imagen o las fuentes. Solo corre con `activo` (modo presentación).
 */
export function useAjustePresentacion(raizRef: RefObject<HTMLElement | null>, activo: boolean) {
  useEffect(() => {
    const raiz = raizRef.current;
    if (!activo || !raiz) return;

    let cuadro = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const ajustar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => {
        if (raiz.querySelector('.arrastrando')) return; // no mientras se arrastra una tarjeta
        ajustarPresentacion(raiz);
      });
    };
    // Tras animaciones (cambio de tarjeta) se vuelve a medir con calma
    const ajustarLuego = () => {
      ajustar();
      clearTimeout(espera);
      espera = setTimeout(ajustar, 420);
    };

    ajustarLuego();
    document.fonts?.ready.then(ajustar).catch(() => {});

    // Otra oración o lectura (cambia la clase "active" o el contenido)
    const cambios = new MutationObserver(ajustarLuego);
    cambios.observe(raiz, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'src'] });
    window.addEventListener('resize', ajustarLuego);
    raiz.addEventListener('load', ajustar, true); // imágenes de los misterios

    return () => {
      cancelAnimationFrame(cuadro);
      clearTimeout(espera);
      cambios.disconnect();
      window.removeEventListener('resize', ajustarLuego);
      raiz.removeEventListener('load', ajustar, true);
      // Fuera del modo presentación: sin letra ni columnas forzadas
      raiz.querySelectorAll<HTMLElement>('[data-presentar-ajuste]').forEach((el) => {
        el.style.removeProperty('--p-letra');
        el.style.removeProperty('--p-columnas');
        delete el.dataset.presentarAjuste;
        delete el.dataset.presentarDesborda;
      });
    };
  }, [raizRef, activo]);
}
