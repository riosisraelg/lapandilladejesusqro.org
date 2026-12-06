'use client';

/**
 * La app sin internet: registra el service worker (public/sw.js), le pide guardar lo necesario
 * y ofrece instalar el sitio como app.
 *
 *   - Chrome / Edge / Android: usa el aviso nativo de instalación (beforeinstallprompt).
 *   - Safari (iPhone, iPad, Mac): no tiene ese aviso; se explica cómo hacerlo
 *     (Compartir → "Agregar a inicio" o Archivo → "Agregar al Dock").
 *   - Sin internet se ve solo un puntito discreto en la esquina (con su texto para lectores de
 *     pantalla). No hay avisos de "guardando" ni "listo": todo pasa en silencio.
 *   - Lo pesado (lecturas de la semana, imágenes del Rosario, Biblia) se descarga solo:
 *     en Android únicamente con WiFi (Chrome dice el tipo de red); en iPhone, iPad y computadoras
 *     siempre (Safari no dice el tipo de red). Con "Ahorro de datos" no se descarga nada.
 */
import { useEffect, useState } from 'react';

type AvisoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> };

const VERSION = process.env.NEXT_PUBLIC_VERSION || 'dev';
const CLAVE_LISTO = 'sin_conexion_listo'; // versión que ya terminó de guardar todo

type Conexion = EventTarget & { type?: string; saveData?: boolean };
const conexion = () => (navigator as Navigator & { connection?: Conexion }).connection;

/**
 * ¿Se descarga el paquete ahora?
 *   - Chrome en Android dice el tipo de red: solo con "wifi" o "ethernet" (no con datos móviles).
 *   - Safari (iPhone, iPad, Mac) y Chrome de escritorio no lo dicen: se descarga siempre.
 *   - Con "Ahorro de datos" activado, nunca.
 */
function enWifi(): boolean {
  const c = conexion();
  if (c?.saveData) return false;
  if (c?.type) return c.type === 'wifi' || c.type === 'ethernet';
  return true;
}
const CLAVE_NO_INSTALAR = 'instalar_descartado'; // fecha en que se cerró el aviso de instalar
const DIAS_SIN_INSISTIR = 30;

export default function AppSinConexion() {
  const [avisoNativo, setAvisoNativo] = useState<AvisoInstalar | null>(null);
  const [mostrarInstalar, setMostrarInstalar] = useState(false);
  const [instruccionesSafari, setInstruccionesSafari] = useState<null | 'ios' | 'mac'>(null);
  const [verPasosSafari, setVerPasosSafari] = useState(false);
  const [enLinea, setEnLinea] = useState(true);

  // 1. Registrar el service worker y pedirle que guarde lo necesario
  useEffect(() => {
    if (!('serviceWorker' in navigator) || process.env.NODE_ENV !== 'production') return;

    // En silencio: solo se recuerda que esta versión ya quedó guardada
    const alMensaje = (e: MessageEvent) => {
      if (e.data?.tipo === 'listo') localStorage.setItem(CLAVE_LISTO, VERSION);
    };
    navigator.serviceWorker.addEventListener('message', alMensaje);

    // Pide al service worker el paquete solo en WiFi; si ahorita hay datos móviles,
    // espera a que el teléfono cambie a WiFi (Chrome en Android avisa el cambio)
    let sw: ServiceWorker | null = null;
    const pedirPaquete = () => {
      if (!sw || !navigator.onLine || !enWifi()) return;
      const idioma = document.documentElement.lang?.startsWith('en') ? 'en' : 'es';
      sw.postMessage({ tipo: 'preparar', idioma });
    };
    conexion()?.addEventListener?.('change', pedirPaquete);

    navigator.serviceWorker
      .register(`/sw.js?v=${VERSION}`, { scope: '/' })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        sw = reg.active;
        pedirPaquete();
      })
      .catch((e) => console.warn('Service worker:', e));

    return () => {
      navigator.serviceWorker.removeEventListener('message', alMensaje);
      conexion()?.removeEventListener?.('change', pedirPaquete);
    };
  }, []);

  // 2. Conectado o no
  useEffect(() => {
    const actualizar = () => setEnLinea(navigator.onLine);
    actualizar();
    window.addEventListener('online', actualizar);
    window.addEventListener('offline', actualizar);
    return () => {
      window.removeEventListener('online', actualizar);
      window.removeEventListener('offline', actualizar);
    };
  }, []);

  // 3. Ofrecer instalar la app (si no está instalada ya y no se descartó hace poco)
  useEffect(() => {
    const instalada =
      window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const descartado = Number(localStorage.getItem(CLAVE_NO_INSTALAR) || 0);
    if (instalada || Date.now() - descartado < DIAS_SIN_INSISTIR * 86400000) return;

    const alAviso = (e: Event) => {
      e.preventDefault(); // lo mostramos con nuestro botón, en el momento adecuado
      setAvisoNativo(e as AvisoInstalar);
      setMostrarInstalar(true);
    };
    window.addEventListener('beforeinstallprompt', alAviso);
    window.addEventListener('appinstalled', () => setMostrarInstalar(false));

    // Safari no avisa: lo detectamos para explicar cómo instalar
    const ua = navigator.userAgent;
    const esSafari = /Safari\//.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|Android/.test(ua);
    const esIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (esSafari) {
      setInstruccionesSafari(esIOS ? 'ios' : 'mac');
      const t = setTimeout(() => setMostrarInstalar(true), 4000); // sin estorbar la primera vista
      return () => {
        clearTimeout(t);
        window.removeEventListener('beforeinstallprompt', alAviso);
      };
    }
    return () => window.removeEventListener('beforeinstallprompt', alAviso);
  }, []);

  const instalar = async () => {
    if (avisoNativo) {
      await avisoNativo.prompt();
      const { outcome } = await avisoNativo.userChoice;
      if (outcome === 'accepted') setMostrarInstalar(false);
      setAvisoNativo(null);
    } else {
      setVerPasosSafari(true);
    }
  };
  const descartar = () => {
    localStorage.setItem(CLAVE_NO_INSTALAR, String(Date.now()));
    setMostrarInstalar(false);
    setVerPasosSafari(false);
  };

  return (
    <div className="app-sin-conexion" aria-live="polite">
      {/* Sin internet: un puntito en la esquina; el texto completo, para lectores de pantalla y al pasar el ratón */}
      {!enLinea && (
        <span className="asc-sin-red" role="status" title="Sin conexión: usando lo guardado">
          <span className="asc-oculto">Sin conexión: usando lo guardado</span>
        </span>
      )}

      {mostrarInstalar && (avisoNativo || instruccionesSafari) && (
        <div className="asc-instalar" role="dialog" aria-label="Instalar la app">
          {!verPasosSafari ? (
            <>
              <img src="/icons/icon-192.png" alt="" width={44} height={44} />
              <div className="asc-textos">
                <strong>Instala la app</strong>
                <span>Lecturas, Rosario y Biblia, también sin internet.</span>
              </div>
              <button type="button" className="asc-boton" onClick={instalar}>Instalar</button>
              <button type="button" className="asc-cerrar" onClick={descartar} aria-label="Ahora no">×</button>
            </>
          ) : (
            <>
              <div className="asc-textos">
                <strong>Cómo instalarla en Safari</strong>
                {instruccionesSafari === 'ios' ? (
                  <span>Toca <b>Compartir</b> (el cuadro con la flecha ↑) y luego <b>«Agregar a inicio»</b>.</span>
                ) : (
                  <span>En la barra de menús elige <b>Archivo → «Agregar al Dock»</b>.</span>
                )}
              </div>
              <button type="button" className="asc-cerrar" onClick={descartar} aria-label="Cerrar">×</button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
