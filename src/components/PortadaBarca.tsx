'use client';

import { memo, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { PORTADA_HTML } from './portadaHtml';
import '../app/barca.css';

/**
 * Páginas "La barca": el diseño del rework (rework/) montado en el sitio.
 *   - Portada (por defecto): hero del día en Querétaro, barcas, "Para hoy", recursos…
 *   - Calendario y Donar: <PortadaBarca html={CALENDARIO_HTML} /> (src/components/paginasHtml.ts)
 *
 * El HTML y los estilos se generan desde el prototipo con `python3 rework/d/publicar.py --next`
 * (portadaHtml.ts, paginasHtml.ts, barca.css y public/barca/*.js): el prototipo es la única fuente.
 * Este componente solo lo monta, arranca los scripts (cielo WebGL, barcas, agenda, calendario)
 * y los detiene al salir, y hace que los enlaces internos naveguen sin recargar.
 */

/** Eventos que la página agrega al calendario del prototipo (p. ej. Misas de precepto) */
export interface EventoExtra {
  titulo: string;
  tipo?: string;
  fecha: string; // YYYY-MM-DD
  hora?: string; // HH:MM
  lugar?: string;
  nota?: string;
}

declare global {
  interface Window {
    HERO_MANUAL?: boolean;
    HeroDia?: { iniciar: (raiz: Element | null) => (() => void) | undefined };
    Barcas?: { iniciar: (svg: Element) => (() => void) | undefined };
    PandillaApp?: { iniciar: () => void };
    WidgetsDia?: { iniciar: (raiz: Element | null) => (() => void) | undefined };
    EVENTOS_EXTRA?: EventoExtra[];
    __cargasBarca?: Record<string, Promise<void>>;
  }
}

const SCRIPTS = ['/barca/paisaje.js', '/barca/hero.js', '/barca/barcas.js', '/barca/widgets.js', '/barca/app.js'];

function cargar(src: string): Promise<void> {
  window.__cargasBarca ??= {};
  window.__cargasBarca[src] ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error(`No cargó ${src}`));
    document.body.appendChild(s);
  });
  return window.__cargasBarca[src];
}

function PortadaBarca({ html = PORTADA_HTML, eventosExtra = [] }: { html?: string; eventosExtra?: EventoExtra[] }) {
  const raiz = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    window.HERO_MANUAL = true; // los scripts no arrancan solos: los inicia la portada
    window.EVENTOS_EXTRA = eventosExtra; // app.js los suma a la agenda y al calendario
    let vivo = true;
    const detener: Array<() => void> = [];

    (async () => {
      for (const src of SCRIPTS) await cargar(src);
      if (!vivo || !raiz.current) return;
      const hero = raiz.current.querySelector('.hero-dia');
      const d = window.HeroDia?.iniciar(hero);
      if (d) detener.push(d);
      raiz.current.querySelectorAll('svg.horizonte-barcas').forEach((svg) => {
        const db = window.Barcas?.iniciar(svg);
        if (db) detener.push(db);
      });
      const dw = window.WidgetsDia?.iniciar(raiz.current.querySelector('[data-widgets]'));
      if (dw) detener.push(dw);
      window.PandillaApp?.iniciar();
    })().catch((e) => console.warn('Portada:', e));

    return () => {
      vivo = false;
      detener.forEach((d) => d());
    };
  }, []);

  // Enlaces internos: sin recargar (los modales se abren con ?modal=…)
  const alClic = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as HTMLElement).closest('a');
    if (!a || a.target || a.hasAttribute('download')) return;
    const href = a.getAttribute('href');
    if (!href || !href.startsWith('/')) return;
    const url = new URL(href, window.location.href);
    // misma página y solo ancla: que el navegador haga su desplazamiento normal
    if (url.pathname === window.location.pathname && url.hash && !url.search) return;
    e.preventDefault();
    router.push(url.pathname + url.search + url.hash, { scroll: !url.search.includes('modal=') });
  };

  return (
    <div
      ref={raiz}
      className="sitio-barca"
      onClick={alClic}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// No se vuelve a pintar: el HTML es fijo y los scripts manejan su parte del DOM
export default memo(PortadaBarca, () => true);
