'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CONFESION_DATA } from '../../data/confesionData';
import Segmentado from './Segmentado';
import NavegadorPasos from './NavegadorPasos';
import Encabezado from './Encabezado';
import Tarjeta from './Tarjeta';
import Etiqueta from './Etiqueta';
import Acordeon from './Acordeon';
import Marcable from './Marcable';
import Boton from './Boton';
import { IconoCruz } from './Iconos';

/**
 * Guía de confesión paso a paso (vista dentro de ModalPantalla).
 * Prepárate → Los 5 pasos → Mandamientos → Iglesia → Pecados capitales → Contrición.
 * Lo que la persona marca en el examen vive solo en memoria: se borra al cerrar el modal.
 */
export const PASOS_CONFESION = ['preparar', 'pasos', 'mandamientos', 'iglesia', 'capitales', 'contricion'] as const;
export type PasoConfesion = typeof PASOS_CONFESION[number] | 'todos';

type Idioma = 'es' | 'en';

const NOMBRES: Record<PasoConfesion, { es: string; en: string }> = {
  preparar: { es: 'Prepárate', en: 'Prepare' },
  pasos: { es: 'Los 5 pasos', en: 'The 5 steps' },
  mandamientos: { es: 'Mandamientos', en: 'Commandments' },
  iglesia: { es: 'Iglesia', en: 'Church' },
  capitales: { es: 'Pecados capitales', en: 'Capital sins' },
  contricion: { es: 'Contrición', en: 'Contrition' },
  todos: { es: 'Ver todo', en: 'View all' },
};

const T = {
  es: {
    pasosAria: 'Pasos de la guía de confesión',
    navAria: 'Avanzar en la guía de confesión',
    anterior: 'Anterior',
    siguiente: 'Siguiente',
    de: 'de',
    paso: 'Paso',
    sacramento: 'Sacramento de la Reconciliación',
    bienvenidaIntro: 'Busca un momento de silencio. Esta guía te acompaña paso a paso: pide luz al Espíritu Santo, examina tu conciencia y acércate al sacerdote con confianza.',
    oracionInicio: 'Antes de empezar',
    pasosTitulo: 'Cinco pasos para una buena confesión',
    pasosIntro: 'Así se vive el sacramento, de principio a fin.',
    nota: 'Nota',
    examen: 'Examen de conciencia',
    mandamientosTitulo: 'Los 10 Mandamientos',
    examenIntro: 'Lee cada pregunta con calma. Si quieres, toca las que deseas recordar al confesarte: solo se quedan en esta pantalla y se borran al cerrarla.',
    capitalesIntro: 'Reconoce las raíces del pecado y las tendencias desordenadas para confesarlas con sincero dolor.',
    marcadas: (n: number) => (n === 1 ? '1 marcada' : `${n} marcadas`),
    recordar: 'Para recordar',
    loQueMarcaste: (n: number) => `Lo que marcaste (${n})`,
    sinMarcas: 'Si marcas preguntas en el examen de conciencia, aparecerán aquí para tenerlas a la mano frente al sacerdote.',
    borrar: 'Borrar marcas',
    despues: 'Después de confesarte',
  },
  en: {
    pasosAria: 'Steps of the confession guide',
    navAria: 'Move through the confession guide',
    anterior: 'Previous',
    siguiente: 'Next',
    de: 'of',
    paso: 'Step',
    sacramento: 'Sacrament of Reconciliation',
    bienvenidaIntro: 'Find a moment of silence. This guide walks with you step by step: ask the Holy Spirit for light, examine your conscience and approach the priest with trust.',
    oracionInicio: 'Before you begin',
    pasosTitulo: 'Five steps for a good confession',
    pasosIntro: 'How the sacrament is lived, from beginning to end.',
    nota: 'Note',
    examen: 'Examination of conscience',
    mandamientosTitulo: 'The 10 Commandments',
    examenIntro: 'Read each question calmly. If you like, tap the ones you want to remember when you confess: they stay only on this screen and are cleared when you close it.',
    capitalesIntro: 'Recognize the roots of sin and disordered tendencies to confess them with sincere sorrow.',
    marcadas: (n: number) => `${n} marked`,
    recordar: 'To remember',
    loQueMarcaste: (n: number) => `What you marked (${n})`,
    sinMarcas: 'If you mark questions in the examination of conscience, they will appear here so you have them at hand with the priest.',
    borrar: 'Clear marks',
    despues: 'After your confession',
  },
};

/** "1º. Amarás…" → "Amarás…"; "2nd GREED" → "GREED" (el número ya va en el círculo). */
const sinNumero = (s: string) => s.replace(/^\s*\d+\s*(?:º|°|st|nd|rd|th)?\.?\s*/i, '');
/** "SOBERBIA" → "Soberbia" (las mayúsculas sostenidas se leen como grito). */
const suave = (s: string) => (s === s.toUpperCase() ? s.charAt(0) + s.slice(1).toLowerCase() : s);

export default function GuiaConfesion({
  idioma,
  paso,
  onCambiarPaso,
}: {
  idioma: Idioma;
  paso: PasoConfesion;
  onCambiarPaso: (paso: PasoConfesion) => void;
}) {
  const t = T[idioma];
  const cuerpoRef = useRef<HTMLDivElement>(null);
  const [marcas, setMarcas] = useState<Record<string, boolean>>({});

  // Cada paso empieza arriba
  useEffect(() => {
    cuerpoRef.current?.scrollTo({ top: 0 });
  }, [paso]);

  const marcar = (clave: string, valor: boolean) => setMarcas((prev) => ({ ...prev, [clave]: valor }));

  const indice = paso === 'todos' ? -1 : PASOS_CONFESION.indexOf(paso);
  const D = CONFESION_DATA;

  // Lo marcado, en el orden del examen y en el idioma actual
  const listaMarcada = useMemo(() => {
    const lista: string[] = [];
    D.examenMandamientos.forEach((m) => m.faltas[idioma].forEach((f, i) => { if (marcas[`m-${m.number}-${i}`]) lista.push(f); }));
    D.mandamientosIglesia.items.forEach((it) => { if (marcas[`i-${it.number}`]) lista.push(sinNumero(it.title[idioma])); });
    D.pecadosCapitales.items.forEach((s) => s.manifestations[idioma].forEach((f, i) => { if (marcas[`c-${s.number}-${i}`]) lista.push(f); }));
    return lista;
  }, [marcas, idioma, D]);

  const opciones = [
    ...PASOS_CONFESION.map((id, i) => ({ id, etiqueta: NOMBRES[id][idioma], numero: i + 1 })),
    { id: 'todos' as const, etiqueta: NOMBRES.todos[idioma] },
  ];

  const antetituloPaso = (id: PasoConfesion, extra?: string) =>
    `${t.paso} ${PASOS_CONFESION.indexOf(id as typeof PASOS_CONFESION[number]) + 1}${extra ? ` · ${extra}` : ''}`;

  const seccionPreparar = (
    <section className="rc-seccion" key="preparar" aria-labelledby="conf-preparar">
      <Encabezado id="conf-preparar" antetitulo={antetituloPaso('preparar', t.sacramento)} titulo={D.header.subtitle[idioma]}>
        <p>{t.bienvenidaIntro}</p>
      </Encabezado>

      <Tarjeta tono="casco" as="div" className="rc-cita">
        <blockquote>
          <p>{D.header.biblicalQuote.text[idioma].replace(/^«|»$/g, '')}</p>
          <footer>{D.header.biblicalQuote.ref}</footer>
        </blockquote>
      </Tarjeta>

      <Tarjeta tono="destacada" antetitulo={t.oracionInicio} titulo={D.oracionPreparatoria.title[idioma]}>
        <p className="rc-oracion">{D.oracionPreparatoria.text[idioma]}</p>
      </Tarjeta>

      <p className="rc-nota">
        <strong>{D.header.sanctuaryContext.title[idioma]}.</strong> {D.header.sanctuaryContext.text[idioma]}
      </p>
    </section>
  );

  const seccionPasos = (
    <section className="rc-seccion" key="pasos" aria-labelledby="conf-pasos">
      <Encabezado id="conf-pasos" antetitulo={antetituloPaso('pasos')} titulo={t.pasosTitulo}>
        <p>{t.pasosIntro}</p>
      </Encabezado>
      <ol className="rc-linea-tiempo">
        {D.cincoPasos.map((p) => (
          <li key={p.number}>
            <span className="rc-linea-numero" aria-hidden="true">{p.number}</span>
            <div className="rc-linea-contenido">
              <h4>{sinNumero(p.title[idioma])}</h4>
              <p>{p.summary[idioma]}</p>
              {p.qualities && (
                <div className="rc-cualidades">
                  {p.inPersonaChristi && <p className="rc-antetitulo">{p.inPersonaChristi[idioma]}</p>}
                  <ul>
                    {p.qualities.map((q) => (
                      <li key={q.name.es}>
                        <strong>{suave(q.name[idioma])}</strong>
                        <span>{q.desc[idioma]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {p.pastoralNote && (
                <p className="rc-nota"><strong>{t.nota}:</strong> {p.pastoralNote[idioma]}</p>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );

  const cuenta = (prefijo: string) => Object.keys(marcas).filter((k) => k.startsWith(prefijo) && marcas[k]).length;

  const seccionMandamientos = (
    <section className="rc-seccion" key="mandamientos" aria-labelledby="conf-mandamientos">
      <Encabezado id="conf-mandamientos" antetitulo={antetituloPaso('mandamientos', t.examen)} titulo={t.mandamientosTitulo}>
        <p>{t.examenIntro}</p>
      </Encabezado>
      <div className="rc-acordeones">
        {D.examenMandamientos.map((m, i) => {
          const n = cuenta(`m-${m.number}-`);
          return (
            <Acordeon
              key={m.number}
              numero={m.number}
              titulo={sinNumero(m.title[idioma])}
              resumen={n > 0 ? t.marcadas(n) : undefined}
              inicialAbierto={i === 0}
            >
              <div className="rc-marcables">
                {m.faltas[idioma].map((falta, fIdx) => (
                  <Marcable key={fIdx} marcado={!!marcas[`m-${m.number}-${fIdx}`]} onCambiar={(v) => marcar(`m-${m.number}-${fIdx}`, v)}>
                    {falta}
                  </Marcable>
                ))}
              </div>
            </Acordeon>
          );
        })}
      </div>
    </section>
  );

  const seccionIglesia = (
    <section className="rc-seccion" key="iglesia" aria-labelledby="conf-iglesia">
      <Encabezado id="conf-iglesia" antetitulo={antetituloPaso('iglesia', t.examen)} titulo={D.mandamientosIglesia.title[idioma]}>
        <Etiqueta tono="aviso">{D.mandamientosIglesia.warning[idioma]}</Etiqueta>
      </Encabezado>
      <div className="rc-marcables rc-marcables--tarjeta">
        {D.mandamientosIglesia.items.map((it) => (
          <Marcable
            key={it.number}
            marcado={!!marcas[`i-${it.number}`]}
            onCambiar={(v) => marcar(`i-${it.number}`, v)}
            detalle={it.desc[idioma]}
          >
            <strong>{it.number}. </strong>{sinNumero(it.title[idioma])}
          </Marcable>
        ))}
      </div>
    </section>
  );

  const seccionCapitales = (
    <section className="rc-seccion" key="capitales" aria-labelledby="conf-capitales">
      <Encabezado id="conf-capitales" antetitulo={antetituloPaso('capitales', t.examen)} titulo={D.pecadosCapitales.title[idioma]}>
        <p>{t.capitalesIntro}</p>
      </Encabezado>
      <div className="rc-acordeones">
        {D.pecadosCapitales.items.map((s, i) => {
          const n = cuenta(`c-${s.number}-`);
          return (
            <Acordeon
              key={s.number}
              numero={s.number}
              titulo={suave(sinNumero(s.name[idioma]))}
              resumen={n > 0 ? t.marcadas(n) : undefined}
              inicialAbierto={i === 0}
            >
              <p className="rc-acordeon-intro">{s.definition[idioma]}</p>
              <div className="rc-marcables">
                {s.manifestations[idioma].map((man, mIdx) => (
                  <Marcable key={mIdx} marcado={!!marcas[`c-${s.number}-${mIdx}`]} onCambiar={(v) => marcar(`c-${s.number}-${mIdx}`, v)}>
                    {man}
                  </Marcable>
                ))}
              </div>
            </Acordeon>
          );
        })}
      </div>
    </section>
  );

  const ultimoPaso = D.cincoPasos[D.cincoPasos.length - 1];
  const seccionContricion = (
    <section className="rc-seccion" key="contricion" aria-labelledby="conf-contricion">
      <Encabezado id="conf-contricion" antetitulo={antetituloPaso('contricion')} titulo={D.oracionFinal.title[idioma]} />

      <Tarjeta
        tono="triplay"
        antetitulo={t.recordar}
        titulo={listaMarcada.length > 0 ? t.loQueMarcaste(listaMarcada.length) : undefined}
        extra={listaMarcada.length > 0 ? (
          <Boton variante="fantasma" chico onClick={() => setMarcas({})}>{t.borrar}</Boton>
        ) : undefined}
      >
        {listaMarcada.length > 0 ? (
          <ul className="rc-lista-marcada">
            {listaMarcada.map((txt, i) => <li key={i}>{txt}</li>)}
          </ul>
        ) : (
          <p className="rc-texto-suave">{t.sinMarcas}</p>
        )}
      </Tarjeta>

      <Tarjeta tono="destacada">
        <p className="rc-oracion">{D.oracionFinal.text[idioma]}</p>
      </Tarjeta>

      <Tarjeta tono="blanca" antetitulo={t.despues} titulo={sinNumero(ultimoPaso.title[idioma])}>
        <p>{ultimoPaso.summary[idioma]}</p>
      </Tarjeta>

      <p className="rc-sello">
        <IconoCruz tam={20} />
        <span>{D.sello[idioma]}</span>
      </p>
    </section>
  );

  const secciones: Record<typeof PASOS_CONFESION[number], React.ReactNode> = {
    preparar: seccionPreparar,
    pasos: seccionPasos,
    mandamientos: seccionMandamientos,
    iglesia: seccionIglesia,
    capitales: seccionCapitales,
    contricion: seccionContricion,
  };

  return (
    <div className="rc-flujo">
      <div className="rc-flujo-cabeza">
        <Segmentado
          opciones={opciones}
          valor={paso}
          onCambiar={onCambiarPaso}
          ariaLabel={t.pasosAria}
          desplazable
        />
      </div>

      <div ref={cuerpoRef} className="confesion-modal-body rc-flujo-cuerpo">
        <div className="rc-contenido">
          {paso === 'todos' ? PASOS_CONFESION.map((id) => secciones[id]) : secciones[paso]}
        </div>
      </div>

      {paso !== 'todos' && (
        <NavegadorPasos
          indice={indice}
          total={PASOS_CONFESION.length}
          onAnterior={() => indice > 0 && onCambiarPaso(PASOS_CONFESION[indice - 1])}
          onSiguiente={() => indice < PASOS_CONFESION.length - 1 && onCambiarPaso(PASOS_CONFESION[indice + 1])}
          textos={{ anterior: t.anterior, siguiente: t.siguiente, de: t.de }}
          actual={NOMBRES[paso][idioma]}
          ariaLabel={t.navAria}
        />
      )}
    </div>
  );
}
