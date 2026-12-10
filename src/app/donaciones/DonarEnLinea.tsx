'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  aCentavos,
  estimarDesglose,
  formatoDinero,
  montoValido,
  MONTO_MAXIMO,
  MONTO_MINIMO,
  MONTOS_SUGERIDOS,
  type Desglose,
  type ResumenDonativo,
  type TarifasDonativo,
} from '../../lib/donativos';
import './donar.css';

/**
 * Donar en línea con Stripe, dentro de la tarjeta de la página "La barca".
 * El HTML del prototipo (rework/d/donaciones.html) deja el hueco [data-donar-en-linea];
 * aquí se monta el formulario con su desglose: comisión de Stripe, IVA y lo que llega a La Pandilla.
 * Sin STRIPE_SECRET_KEY no se monta y queda el aviso "llegan pronto" con WhatsApp.
 */
export default function DonarEnLinea({ activo, tarifas }: { activo: boolean; tarifas: TarifasDonativo }) {
  const [hueco, setHueco] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!activo) return;
    const caja = document.querySelector<HTMLElement>('[data-donar-en-linea]');
    const tarjeta = caja?.closest('aside');
    if (!caja || !tarjeta) return;
    const pronto = tarjeta.querySelector<HTMLElement>('[data-donar-pronto]');
    const alterno = tarjeta.querySelector<HTMLElement>('[data-donar-alterno]');
    const etiqueta = tarjeta.getAttribute('aria-labelledby');
    if (pronto) pronto.hidden = true;
    if (alterno) alterno.hidden = false;
    tarjeta.setAttribute('aria-labelledby', 'donar-titulo');
    setHueco(caja);
    return () => {
      if (pronto) pronto.hidden = false;
      if (alterno) alterno.hidden = true;
      if (etiqueta) tarjeta.setAttribute('aria-labelledby', etiqueta);
    };
  }, [activo]);

  return hueco ? createPortal(<Formulario tarifas={tarifas} />, hueco) : null;
}

type Vuelta =
  | { tipo: 'nada' }
  | { tipo: 'cancelado' }
  | { tipo: 'cargando' }
  | { tipo: 'error' }
  | { tipo: 'resumen'; resumen: ResumenDonativo };

function Formulario({ tarifas }: { tarifas: TarifasDonativo }) {
  const [texto, setTexto] = useState('200');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');
  const [vuelta, setVuelta] = useState<Vuelta>({ tipo: 'nada' });
  const raiz = useRef<HTMLDivElement>(null);

  // De regreso de Stripe: /donaciones?donativo=<sesión> o ?donativo=cancelado
  const sesion = useRef<string | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [revisando, setRevisando] = useState(false);

  // Pide el resumen. Si ya se pagó pero Stripe aún no reporta la comisión real,
  // vuelve a preguntar unas veces (a los 2, 4 y 8 segundos) antes de dejar el estimado.
  function revisar(intento = 0) {
    const id = sesion.current;
    if (!id) return;
    setRevisando(true);
    fetch(`/api/donaciones/resumen?sesion=${encodeURIComponent(id)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((resumen: ResumenDonativo) => {
        setVuelta({ tipo: 'resumen', resumen });
        if (resumen.estado === 'pagado' && !resumen.real && intento < 3) {
          espera.current = setTimeout(() => revisar(intento + 1), 2000 * 2 ** intento);
        } else {
          setRevisando(false);
        }
      })
      .catch(() => {
        setRevisando(false);
        setVuelta((v) => (v.tipo === 'resumen' ? v : { tipo: 'error' }));
      });
  }

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('donativo');
    if (!id) return;
    raiz.current?.scrollIntoView({ block: 'start' });
    if (id === 'cancelado') {
      setVuelta({ tipo: 'cancelado' });
      return;
    }
    sesion.current = id;
    setVuelta({ tipo: 'cargando' });
    revisar();
    return () => {
      if (espera.current) clearTimeout(espera.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si la persona regresa con "atrás" desde Stripe, el botón vuelve a funcionar
  useEffect(() => {
    const alVolver = (e: PageTransitionEvent) => e.persisted && setEnviando(false);
    window.addEventListener('pageshow', alVolver);
    return () => window.removeEventListener('pageshow', alVolver);
  }, []);

  const pesos = montoValido(texto);
  const estimado = pesos ? estimarDesglose(aCentavos(pesos), tarifas) : null;

  async function donar(e: FormEvent) {
    e.preventDefault();
    if (!pesos) {
      setError(`Escribe un monto entre $${MONTO_MINIMO} y $${MONTO_MAXIMO.toLocaleString('es-MX')}.`);
      return;
    }
    setEnviando(true);
    setError('');
    try {
      const r = await fetch('/api/donaciones/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monto: pesos }),
      });
      const datos: { url?: string; error?: string } = await r.json().catch(() => ({}));
      if (!r.ok || !datos.url) throw new Error(datos.error || 'No pudimos abrir el pago. Intenta de nuevo.');
      window.location.assign(datos.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos abrir el pago. Intenta de nuevo.');
      setEnviando(false);
    }
  }

  function otraVez() {
    if (espera.current) clearTimeout(espera.current);
    sesion.current = null;
    setRevisando(false);
    window.history.replaceState(null, '', '/donaciones');
    setVuelta({ tipo: 'nada' });
  }

  return (
    <div className="donar-stripe" ref={raiz}>
      {vuelta.tipo === 'cargando' && (
        <p className="donar-aviso" role="status">Revisando tu donativo con Stripe…</p>
      )}
      {vuelta.tipo === 'error' && (
        <p className="donar-aviso donar-aviso-error" role="alert">
          No pudimos leer el resultado de tu pago. Si se hizo el cargo, escríbenos y lo revisamos.
        </p>
      )}
      {vuelta.tipo === 'cancelado' && (
        <p className="donar-aviso" role="status">Cancelaste el pago. No se hizo ningún cargo.</p>
      )}

      {vuelta.tipo === 'resumen' ? (
        <section className="donar-gracias" aria-labelledby="donar-titulo">
          <h2 id="donar-titulo">
            {vuelta.resumen.estado === 'pagado' ? '¡Gracias por tu donativo!' : 'Tu donativo está en camino'}
          </h2>
          <p>
            {vuelta.resumen.estado === 'pagado'
              ? 'Ya lo recibimos. Así se repartió:'
              : vuelta.resumen.estado === 'pendiente'
                ? 'Cuando se complete el pago (por ejemplo, en OXXO) llegará así:'
                : 'El pago no se completó. Este sería el reparto:'}
          </p>
          <TablaDesglose desglose={vuelta.resumen.desglose} real={vuelta.resumen.real} tarifas={tarifas} />
          <p className="donar-nota" role="status">
            {vuelta.resumen.real
              ? 'Cifras reales que reporta Stripe para este pago.'
              : revisando
                ? 'Estimado. Pidiendo a Stripe las cifras reales…'
                : 'Estimado: Stripe aún no reporta las cifras finales de este pago.'}
          </p>
          {!vuelta.resumen.real && !revisando && vuelta.resumen.estado !== 'sin-pagar' && (
            <button type="button" className="boton boton-casco" onClick={() => revisar(3)}>
              Ver cifras reales
            </button>
          )}
          <button type="button" className="boton boton-linea boton-linea-casco" onClick={otraVez}>
            Hacer otro donativo
          </button>
        </section>
      ) : (
        <form onSubmit={donar} aria-labelledby="donar-titulo" noValidate>
          <h2 id="donar-titulo">Dona en línea</h2>
          <p>Pago seguro con Stripe. Antes de pagar ves cuánto llega a La Pandilla.</p>

          <fieldset className="donar-montos">
            <legend className="sr-only">Monto sugerido</legend>
            {MONTOS_SUGERIDOS.map((n) => (
              <button
                key={n}
                type="button"
                className="donar-monto"
                aria-pressed={pesos === n}
                onClick={() => setTexto(String(n))}
              >
                ${n.toLocaleString('es-MX')}
              </button>
            ))}
          </fieldset>

          <label className="donar-otro">
            <span className="sr-only">Otro monto, en pesos</span>
            <span aria-hidden="true">$</span>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-invalid={!pesos}
              aria-describedby="donar-rango"
            />
            <span aria-hidden="true">MXN</span>
          </label>
          <p id="donar-rango" className="donar-nota">
            De ${MONTO_MINIMO} a ${MONTO_MAXIMO.toLocaleString('es-MX')} pesos.
          </p>

          {estimado && (
            <>
              <h3 className="donar-subtitulo">Así se reparte (estimado)</h3>
              <TablaDesglose desglose={estimado} real={false} tarifas={tarifas} />
              <p className="donar-nota">
                Estimado con tarjeta mexicana. Con tarjeta extranjera u OXXO la comisión cambia un poco: al
                terminar te mostramos las cifras reales de Stripe.
              </p>
            </>
          )}

          {error && (
            <p className="donar-aviso donar-aviso-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="boton boton-casco" disabled={enviando || !pesos}>
            {enviando ? 'Abriendo Stripe…' : pesos ? `Donar ${formatoDinero(aCentavos(pesos))} con Stripe` : 'Donar con Stripe'}
          </button>
        </form>
      )}
    </div>
  );
}

function TablaDesglose({ desglose: d, real, tarifas }: { desglose: Desglose; real: boolean; tarifas: TarifasDonativo }) {
  const ancho = (n: number) => `${d.monto > 0 ? Math.max(0, (n / d.monto) * 100) : 0}%`;
  const f = (n: number) => formatoDinero(n, d.moneda);
  const porcentajeNeto = d.monto > 0 ? ((d.neto / d.monto) * 100).toFixed(1) : '0';

  return (
    <div className="donar-desglose">
      <div className="donar-barra" aria-hidden="true">
        <span className="donar-color-neto" style={{ width: ancho(d.neto) }} />
        <span className="donar-color-comision" style={{ width: ancho(d.comision) }} />
        <span className="donar-color-iva" style={{ width: ancho(d.iva) }} />
      </div>
      <dl>
        <div>
          <dt>Tu donativo</dt>
          <dd>{f(d.monto)}</dd>
        </div>
        <div>
          <dt>
            <i className="donar-muestra donar-color-comision" aria-hidden="true" />
            Comisión de Stripe
            <small>{real ? 'Plataforma de pago' : `Plataforma de pago: ${tarifas.porcentaje}% + $${tarifas.fija}`}</small>
          </dt>
          <dd>−{f(d.comision)}</dd>
        </div>
        <div>
          <dt>
            <i className="donar-muestra donar-color-iva" aria-hidden="true" />
            IVA de la comisión
            <small>{real ? 'Impuesto que cobró Stripe' : `Impuesto: ${tarifas.iva}% de la comisión`}</small>
          </dt>
          <dd>−{f(d.iva)}</dd>
        </div>
        <div className="donar-neto">
          <dt>
            <i className="donar-muestra donar-color-neto" aria-hidden="true" />
            Llega a La Pandilla
            <small>{porcentajeNeto}% de tu donativo</small>
          </dt>
          <dd>{f(d.neto)}</dd>
        </div>
      </dl>
    </div>
  );
}
