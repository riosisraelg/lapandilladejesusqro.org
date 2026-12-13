'use client';

import React, { useState } from 'react';
import { MISTERIOS_DATA, type MysteryType, type RosaryVariant, type PrayerCard } from '../../data/oracionesData';
import Segmentado from './Segmentado';
import Encabezado from './Encabezado';
import Acordeon from './Acordeon';
import Boton from './Boton';
import Pasaje from './Pasaje';
import { traducirCita } from '../../lib/citas';
import { IconoSiguiente } from './Iconos';

/**
 * Piezas del Santo Rosario dentro del mazo de oraciones:
 * - RosarioInicio: elegir misterios y tradición, y empezar.
 * - RosarioMisterio: la tarjeta de cada misterio (imagen, cita, lectura, fruto, oraciones de la decena).
 * - ContadorDecena: las 10 cuentas, con un botón grande para contar cada Ave María.
 */
type Idioma = 'es' | 'en';

const MISTERIOS_ORDEN: MysteryType[] = ['gozosos', 'luminosos', 'dolorosos', 'gloriosos'];

// Cada tradición, con su origen (revisado contra sus fuentes):
//  mexicana  · Arquidiócesis de México (desdelafe.mx): «Señor, abre mis labios», jaculatorias, 3 Ave Marías a la Trinidad, Salve, letanías
//  misionera · Venerable Fulton J. Sheen, 1951 (Obras Misionales Pontificias): un continente y un color por decena
//  universal · USCCB / Rosarium Virginis Mariae: Credo, Padre Nuestro, 3 Ave Marías, Gloria; Salve y oración final
//  latin     · las mismas oraciones en latín (Pater Noster, Ave Maria, Gloria Patri, Salve Regina, «Deus, cuius Unigenitus»)
const TRADICIONES: Array<{ id: RosaryVariant; es: string; en: string; detEs: string; detEn: string }> = [
  { id: 'mexicana', es: 'Tradición mexicana', en: 'Mexican tradition', detEs: 'Como en la Arquidiócesis de México: jaculatorias, ofrecimiento y letanías', detEn: 'As in the Archdiocese of Mexico: aspirations, offering and litany' },
  { id: 'misionera', es: 'Rosario misionero', en: 'Missionary rosary', detEs: 'De Fulton Sheen (1951): un continente y un color en cada misterio', detEn: 'By Fulton Sheen (1951): one continent and color per decade' },
  { id: 'universal', es: 'Universal / romano', en: 'Universal / Roman', detEs: 'La forma común de la Iglesia: Credo, Salve y oración final', detEn: 'The Church’s common form: Creed, Hail Holy Queen and closing prayer' },
  { id: 'latin', es: 'Latín clásico', en: 'Traditional Latin', detEs: 'Las mismas oraciones en latín, la lengua de la Iglesia', detEn: 'The same prayers in Latin, the language of the Church' },
];

export const nombreTradicion = (v: RosaryVariant, idioma: Idioma) => {
  const t = TRADICIONES.find((x) => x.id === v);
  return t ? t[idioma] : v;
};

export function RosarioInicio({
  idioma,
  misterio,
  misterioDeHoy,
  variante,
  onMisterio,
  onVariante,
  onComenzar,
}: {
  idioma: Idioma;
  misterio: MysteryType;
  misterioDeHoy: MysteryType;
  variante: RosaryVariant;
  onMisterio: (m: MysteryType) => void;
  onVariante: (v: RosaryVariant) => void;
  onComenzar: () => void;
}) {
  const en = idioma === 'en';
  return (
    <div className="rc-rosario-inicio">
      <Encabezado
        antetitulo={en ? 'Holy Rosary' : 'Santo Rosario'}
        titulo={en ? 'Which mysteries will we pray?' : '¿Qué misterios rezamos?'}

      />

      <Segmentado
        variante="tarjetas"
        columnas={2}
        ariaLabel={en ? 'Mysteries' : 'Misterios'}
        valor={misterio}
        onCambiar={onMisterio}
        opciones={MISTERIOS_ORDEN.map((m) => ({
          id: m,
          etiqueta: en ? MISTERIOS_DATA[m].nameEn.replace(' Mysteries', '') : MISTERIOS_DATA[m].name.replace('Misterios ', ''),
          detalle: en ? MISTERIOS_DATA[m].daysEn : MISTERIOS_DATA[m].days,
          insignia: m === misterioDeHoy ? (en ? 'Today' : 'Hoy') : undefined,
        }))}
      />

      <h4 className="rc-subtitulo">{en ? 'Tradition' : 'Tradición'}</h4>
      <Segmentado
        ariaLabel={en ? 'Tradition' : 'Tradición'}
        valor={variante}
        onCambiar={onVariante}
        opciones={TRADICIONES.map((t) => ({ id: t.id, etiqueta: t[idioma] }))}
      />
      <p className="rc-texto-suave rc-rosario-detalle">
        {(() => { const t = TRADICIONES.find((x) => x.id === variante); return t ? (en ? t.detEn : t.detEs) : null; })()}
      </p>

      <Boton variante="oro" bloque className="rc-rosario-comenzar" onClick={onComenzar} icono={<IconoSiguiente />}>
        {en ? 'Start praying' : 'Comenzar a rezar'}
      </Boton>
      <p className="rc-texto-suave rc-centrado">
        {en ? 'Move ahead with the buttons below or by swiping the card.' : 'Avanza con los botones de abajo o deslizando la tarjeta.'}
      </p>
    </div>
  );
}

/** "4º Misterio: La Presentación…" → "La Presentación…" */
const tituloMisterio = (t: string) => t.replace(/^\s*\d+\s*(?:º|°|th|st|nd|rd)?\.?\s*(?:Misterio|Mystery|Mysterium)\s*:\s*/i, '');

export function RosarioMisterio({
  oracion,
  idioma,
  nombreMisterios,
  abiertos,
  onAlternar,
}: {
  oracion: PrayerCard;
  idioma: Idioma;
  nombreMisterios: string;
  abiertos: Record<string, boolean>;
  onAlternar: (clave: string, abierto: boolean) => void;
}) {
  const en = idioma === 'en';
  const titulo = tituloMisterio(en && oracion.titleEn ? oracion.titleEn : oracion.title);
  const lectura = en && oracion.scriptureTextEn ? oracion.scriptureTextEn : oracion.scriptureText;
  const cita = traducirCita(en ? oracion.biblicalRefEn || oracion.biblicalRef : oracion.biblicalRef, idioma);
  // Fruto del misterio (USCCB); los datos viejos lo traían dentro de reflectionQuestion
  const fruto = (en ? oracion.frutoEn : oracion.fruto) ||
    (en ? oracion.reflectionQuestionEn : oracion.reflectionQuestion)?.replace(/^\s*(Fruto del misterio|Fruit of the mystery)\s*:\s*/i, '');

  const [proporcion, setProporcion] = useState<number | null>(null);

  return (
    <article
      className={`rc-misterio${proporcion && proporcion > 1.05 ? ' rc-misterio--horizontal' : ''}`}
      style={proporcion ? ({ '--proporcion-imagen': proporcion.toFixed(3) } as React.CSSProperties) : undefined}
    >
      <header className="rc-misterio-cabeza">
        <p className="rc-antetitulo">
          {nombreMisterios} · {en ? `Mystery ${oracion.mysteryNumber} of 5` : `${oracion.mysteryNumber}.º de 5`}
        </p>
        <h3 className="rc-carta-titulo">{titulo}</h3>
        {/* Rosario misionero: el continente y el color de esta decena */}
        {oracion.category === 'Santo Rosario Misionero' && oracion.subtitle && (
          <p className="rc-misterio-continente">
            {(en && oracion.subtitleEn ? oracion.subtitleEn : oracion.subtitle).split(' • ')[0]}
          </p>
        )}
      </header>

      {oracion.image && (
        // El marco toma la forma de cada imagen (vertical u horizontal): se ve completa, sin recortes.
        // La proporción se lee al cargar; en modo presentación decide el ancho de la columna de la imagen.
        <img
          className="rc-misterio-imagen"
          src={`/rosary-art/${/\.(png|jpe?g|webp)$/i.test(oracion.image) ? oracion.image : `${oracion.image}.png`}`}
          alt=""
          loading="lazy"
          draggable={false}
          onLoad={(e) => {
            const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
            if (w && h) setProporcion(w / h);
          }}
        />
      )}

      {(cita || lectura) && (
        <section className="rc-misterio-bloque">
          <Pasaje variante="cita" cita={cita} texto={lectura} />
        </section>
      )}

      {fruto && (
        <section className="rc-misterio-fruto">
          <p className="rc-antetitulo">{en ? 'Fruit of the mystery' : 'Fruto del misterio'}</p>
          <p>{fruto}</p>
        </section>
      )}

      {oracion.repeatedPrayers && oracion.repeatedPrayers.length > 0 && (
        <section className="rc-misterio-oraciones">
          <p className="rc-antetitulo">{en ? 'Prayers of this decade' : 'Oraciones de esta decena'}</p>
          <div className="rc-acordeones">
            {oracion.repeatedPrayers.map((rp, i) => {
              const clave = `${oracion.id}-rp-${i}`;
              return (
                <Acordeon
                  key={clave}
                  titulo={en && rp.titleEn ? rp.titleEn : rp.title}
                  abierto={abiertos[clave] || false}
                  onAlternar={(v) => onAlternar(clave, v)}
                >
                  <p className="rc-oracion rc-oracion--chica">{en && rp.textEn ? rp.textEn : rp.text}</p>
                </Acordeon>
              );
            })}
          </div>
        </section>
      )}
    </article>
  );
}

export function ContadorDecena({
  cuenta,
  onContar,
  idioma,
}: {
  cuenta: number;
  onContar: () => void;
  idioma: Idioma;
}) {
  const en = idioma === 'en';
  const completa = cuenta >= 10;
  return (
    <div className={`rc-decena${completa ? ' completa' : ''}`}>
      <div className="rc-decena-cuentas" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} className={i < cuenta ? 'rezada' : ''} />
        ))}
      </div>
      <button
        type="button"
        className="rc-decena-boton"
        onClick={(e) => { e.stopPropagation(); onContar(); }}
        aria-label={en ? `Count a Hail Mary. ${cuenta} of 10` : `Contar un Ave María. Llevas ${cuenta} de 10`}
        data-tooltip={en ? 'Tap to count the Hail Marys. At 10 the decade is complete.' : 'Toca para contar las Ave Marías. Al llegar a 10 completa el misterio.'}
      >
        <span className="rc-decena-texto">
          {completa ? (en ? 'Decade complete · Glory Be' : 'Decena completa · Gloria') : (en ? 'Hail Mary' : 'Ave María')}
        </span>
        <span className="rc-decena-numero" aria-live="polite">{cuenta}/10</span>
      </button>
    </div>
  );
}
