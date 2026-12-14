'use client';

/**
 * Una estampita como las de papel: al frente la imagen con marco dorado y el nombre; al reverso,
 * un texto breve (oración o frase).
 *
 * Formas de moverla:
 *  - Tocarla (o Enter/Espacio): se voltea.
 *  - Deslizarla de lado con el dedo (o arrastrarla con el ratón): gira siguiendo el dedo. Si se
 *    suelta pasando un poco más de un tercio de vuelta, o con impulso, se voltea hacia ese lado;
 *    si no, regresa. Deslizar hacia arriba o abajo sigue moviendo la página (touch-action: pan-y).
 *  - Ratón encima: se inclina un poco hacia el cursor y el brillo de plastificado se mueve.
 *  - Giroscopio (`giroscopio`, lo enciende la persona): se inclina al mover el celular.
 *
 * Bajo consumo: no hay ciclo de animación. Solo se escriben variables CSS cuando llega un evento,
 * a lo más una vez por cuadro, y solo si el cambio se nota; todo se mueve con `transform` (lo hace
 * la tarjeta gráfica, sin volver a pintar). El sensor solo se escucha mientras la tarjeta está en
 * pantalla y la pestaña visible. Con "reducir movimiento" el volteo no se anima.
 */
import React, { useEffect, useLayoutEffect, useRef } from 'react';
import type { Santo } from '../../data/estampitasData';

export type Direccion = 1 | -1;

const limitar = (v: number, max: number) => Math.max(-max, Math.min(max, v));

interface Arrastre {
  id: number;
  x: number;
  y: number;
  ancho: number;
  alto: number;
  activo: boolean;
  dx: number;
  /** velocidad horizontal reciente (px/ms) */
  v: number;
  ux: number;
  ut: number;
}

export default function Estampita({
  santo,
  volteada,
  onVoltear,
  chica = false,
  giroscopio = false,
  onSinSensor,
}: {
  santo: Santo;
  volteada: boolean;
  /** Pide voltearla; `dir` es hacia dónde gira (1 = a la derecha) */
  onVoltear?: (dir: Direccion) => void;
  /** En la colección: solo el frente, más pequeña y sin voltear */
  chica?: boolean;
  /** Inclinarla con el giroscopio del celular */
  giroscopio?: boolean;
  /** El dispositivo no manda datos del giroscopio */
  onSinSensor?: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  /** Grados acumulados del giro (múltiplos de 180): así siempre gira hacia el lado pedido */
  const giro = useRef(volteada ? 180 : 0);
  const dirSiguiente = useRef<Direccion>(1);
  const arrastre = useRef<Arrastre | null>(null);
  const ignorarClic = useRef(false);
  const sinSensor = useRef(onSinSensor);
  sinSensor.current = onSinSensor;

  // Variables CSS: a lo más una escritura por cuadro
  const cuadro = useRef(0);
  const pendientes = useRef<Record<string, string>>({});
  const poner = (vars: Record<string, string>) => {
    Object.assign(pendientes.current, vars);
    if (cuadro.current) return;
    cuadro.current = requestAnimationFrame(() => {
      cuadro.current = 0;
      const el = ref.current;
      if (el) for (const [k, v] of Object.entries(pendientes.current)) el.style.setProperty(k, v);
      pendientes.current = {};
    });
  };
  /** Escribe ya (y descarta lo pendiente de esas variables) */
  const ponerYa = (vars: Record<string, string>) => {
    for (const k of Object.keys(vars)) delete pendientes.current[k];
    const el = ref.current;
    if (el) for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  };
  useEffect(() => () => cancelAnimationFrame(cuadro.current), []);

  // Volteo: media vuelta más (o menos) hacia el lado pedido
  useLayoutEffect(() => {
    const estaVolteada = Math.abs(Math.round(giro.current / 180)) % 2 === 1;
    if (estaVolteada !== volteada) giro.current += 180 * dirSiguiente.current;
    dirSiguiente.current = 1;
    ref.current?.style.setProperty('--es-giro', `${giro.current}deg`);
  }, [volteada]);

  const voltear = (dir: Direccion) => {
    dirSiguiente.current = dir;
    onVoltear?.(dir);
  };

  const enderezar = () => ponerYa({ '--es-rx': '0deg', '--es-ry': '0deg', '--es-brillo': '0%' });

  // ── Dedo y ratón ──────────────────────────────────────────────────────────
  const alBajar = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const r = e.currentTarget.getBoundingClientRect();
    arrastre.current = {
      id: e.pointerId, x: e.clientX, y: e.clientY, ancho: r.width, alto: r.height,
      activo: false, dx: 0, v: 0, ux: e.clientX, ut: e.timeStamp,
    };
  };

  const alMover = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    const a = arrastre.current;
    if (a && a.id === e.pointerId) {
      const dx = e.clientX - a.x;
      const dy = e.clientY - a.y;
      if (!a.activo) {
        // Empieza a girar solo si el movimiento es de lado (hacia arriba o abajo, la página se mueve)
        if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return;
        a.activo = true;
        el.setPointerCapture(e.pointerId);
        el.classList.add('arrastrando');
      }
      const dt = e.timeStamp - a.ut;
      if (dt > 0) a.v = a.v * 0.4 + ((e.clientX - a.ux) / dt) * 0.6;
      a.ux = e.clientX;
      a.ut = e.timeStamp;
      a.dx = dx;
      poner({
        '--es-arrastre': `${limitar((dx / a.ancho) * 180, 180).toFixed(1)}deg`,
        '--es-rx': `${limitar((-dy / a.alto) * 16, 8).toFixed(1)}deg`,
        '--es-ry': '0deg',
        '--es-brillo': `${limitar((dx / a.ancho) * 40, 25).toFixed(0)}%`,
      });
      return;
    }
    // Ratón encima (sin botón): se inclina hacia el cursor
    if (chica || e.pointerType !== 'mouse') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    poner({
      '--es-rx': `${(-y * 8).toFixed(1)}deg`,
      '--es-ry': `${(x * 10).toFixed(1)}deg`,
      '--es-brillo': `${(x * 50).toFixed(0)}%`,
    });
  };

  const terminar = (e: React.PointerEvent<HTMLDivElement>, cancelado: boolean) => {
    const a = arrastre.current;
    if (!a || a.id !== e.pointerId) return;
    arrastre.current = null;
    if (!a.activo) return;
    // Después de girarla no cuenta como toque
    ignorarClic.current = true;
    setTimeout(() => (ignorarClic.current = false), 350);
    e.currentTarget.classList.remove('arrastrando');
    ponerYa({ '--es-arrastre': '0deg', '--es-rx': '0deg', '--es-brillo': '0%' });
    if (cancelado) return;
    const grados = (a.dx / a.ancho) * 180;
    const conImpulso = Math.abs(a.v) > 0.35 && Math.abs(grados) > 15 && Math.sign(a.v) === Math.sign(grados);
    if (Math.abs(grados) > 70 || conImpulso) voltear(grados > 0 ? 1 : -1);
  };

  // ── Giroscopio ───────────────────────────────────────────────────────────
  useEffect(() => {
    const el = ref.current;
    if (!giroscopio || chica || !el) return;
    let base: { x: number; y: number } | null = null;
    let ultimo = { rx: 0, ry: 0 };
    let escuchando = false;
    let enPantalla = false;
    let recibio = false;
    let espera: ReturnType<typeof setTimeout> | undefined;

    const alGirar = (ev: DeviceOrientationEvent) => {
      if (ev.beta == null || ev.gamma == null) return;
      recibio = true;
      if (arrastre.current?.activo) return;
      // gamma: inclinación a los lados; beta: hacia adelante y atrás (según cómo esté la pantalla)
      let x = ev.gamma;
      let y = ev.beta;
      const angulo = typeof screen !== 'undefined' && screen.orientation ? screen.orientation.angle : 0;
      if (angulo === 90) [x, y] = [y, -x];
      else if (angulo === 180) [x, y] = [-x, -y];
      else if (angulo === 270) [x, y] = [-y, x];
      if (!base) base = { x, y };
      // El "centro" sigue poco a poco a cómo sostienes el celular
      base.x += (x - base.x) * 0.01;
      base.y += (y - base.y) * 0.01;
      const ry = limitar((x - base.x) * 0.6, 12);
      const rx = limitar(-(y - base.y) * 0.5, 10);
      if (Math.abs(rx - ultimo.rx) < 0.2 && Math.abs(ry - ultimo.ry) < 0.2) return; // no se nota
      ultimo = { rx, ry };
      poner({ '--es-rx': `${rx.toFixed(1)}deg`, '--es-ry': `${ry.toFixed(1)}deg`, '--es-brillo': `${(ry * 2).toFixed(0)}%` });
    };

    const actualizar = () => {
      const quiero = enPantalla && document.visibilityState === 'visible';
      if (quiero && !escuchando) {
        window.addEventListener('deviceorientation', alGirar);
        escuchando = true;
        base = null;
        if (!recibio && !espera) espera = setTimeout(() => !recibio && sinSensor.current?.(), 2000);
      } else if (!quiero && escuchando) {
        window.removeEventListener('deviceorientation', alGirar);
        escuchando = false;
        enderezar();
      }
    };
    const observador = new IntersectionObserver(([entrada]) => {
      enPantalla = entrada.isIntersecting;
      actualizar();
    });
    observador.observe(el);
    document.addEventListener('visibilitychange', actualizar);

    return () => {
      observador.disconnect();
      document.removeEventListener('visibilitychange', actualizar);
      window.removeEventListener('deviceorientation', alGirar);
      clearTimeout(espera);
      enderezar();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [giroscopio, chica]);

  const frente = (
    <div className="es-cara es-frente" aria-hidden={volteada}>
      <div className="es-marco">
        <img src={santo.imagen.src} alt={santo.imagen.alt} draggable={false} />
        <span className="es-brillo" aria-hidden="true" />
      </div>
      <p className="es-franja">{santo.nombreCorto}</p>
    </div>
  );

  if (chica) return <div className="es-estampita es-estampita--chica">{frente}</div>;

  return (
    <div
      ref={ref}
      className={`es-estampita${volteada ? ' volteada' : ''}`}
      role="button"
      tabIndex={0}
      aria-pressed={volteada}
      aria-label={volteada ? `Ver el frente de la estampita de ${santo.nombre}` : `Voltear la estampita de ${santo.nombre}`}
      onClick={() => {
        if (ignorarClic.current) {
          ignorarClic.current = false;
          return;
        }
        voltear(1);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          voltear(1);
        }
      }}
      onPointerDown={alBajar}
      onPointerMove={alMover}
      onPointerUp={(e) => terminar(e, false)}
      onPointerCancel={(e) => terminar(e, true)}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse' && !arrastre.current?.activo && !giroscopio) enderezar();
      }}
    >
      <div className="es-giro">
        {frente}
        <div className="es-cara es-reverso" aria-hidden={!volteada}>
          <svg className="es-ornamento" viewBox="0 0 120 24" aria-hidden="true">
            <path d="M4 12h40M76 12h40" stroke="currentColor" strokeWidth="1" />
            <path d="M60 3v18M53 9h14" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="47" cy="12" r="1.6" fill="currentColor" />
            <circle cx="73" cy="12" r="1.6" fill="currentColor" />
          </svg>
          <p className="es-reverso-nombre">{santo.nombre}</p>
          <p className="es-reverso-encabezado">{santo.reverso.encabezado}</p>
          <p className="es-reverso-texto">{santo.reverso.texto}</p>
          {santo.reverso.pie && <p className="es-reverso-pie">{santo.reverso.pie}</p>}
          <p className="es-reverso-marca">La Pandilla de Jesús · Querétaro</p>
        </div>
      </div>
    </div>
  );
}
