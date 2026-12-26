"use client";
import React, { useState, useEffect, useRef, Suspense, useMemo, useCallback } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import Link from "next/link";
import { fetchICalFeed } from "../utils/icalParser";
import { POSADA_EVENT } from "../data/featuredEvents";
import { ICAL_FEED_URL } from "../config";
import AppleMusicLyrics from "./AppleMusicLyrics";
import ModalPantalla from '../components/ModalPantalla';
import { massResponses, MEXICAN_SUNG_HYMNS, getCanonicalMassLines, getCanonicalMassSection, getCanonicalMassResponses } from "./massResponses";
import type { MassReadingsResponse } from "./api/mass-readings/route";
import { 
  oracionesComunidad, 
  oracionesBasicas, 
  oracionesAlimentos,
  getFoodPrayersDeck,
  getSantoRosarioDeck, 
  getMysteryTypeForDay, 
  MISTERIOS_DATA, 
  MysteryType, 
  RosaryVariant,
  PrayerCard,
  FoodPrayerDay 
} from '../data/oracionesData';
import MysteryArtworkIcon from '../components/RosarioArtworkIcons';
import { calculateDeckHSL } from '../utils/deckColors';
import GuiaConfesion, { PASOS_CONFESION, type PasoConfesion } from '../components/recursos/GuiaConfesion';
import { BotonIdioma, BotonPresentar, BotonAcordes, PanelAcordes, BotonIndice, IndiceCanciones, type GrupoIndice, Segmentado, NavegadorPasos, Encabezado, Tarjeta, Etiqueta, Boton, Pasaje, Biblia, Estampitas, BotonGiroscopio, buscarEstampita, useGiroscopio, IconoActualizar, IconoCruz } from '../components/recursos';
import { acordesDe, soloAcordes, quitarAcordes, type Notacion } from '../lib/acordes';
import { cargarCancionero, SECCION_PANDILLA, type Cancion, type SeccionCancionero } from '../data/cancionero';
import { RosarioInicio, RosarioMisterio, ContadorDecena, nombreTradicion } from '../components/recursos/Rosario';

// ── SVG Icon Components ──
const ClockIcon = () => (
  <svg className="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>
  </svg>
);

const MapPinIcon = () => (
  <svg className="contact-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
  </svg>
);

const WhatsAppIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor">
    <path d="M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232"/>
  </svg>
);

const InstagramIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>
  </svg>
);

const ThreadsIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 192 192" fill="currentColor">
    <path d="M141.537 88.9883C140.71 88.5919 139.87 88.2104 139.019 87.8451C137.537 60.5382 122.616 44.905 97.5619 44.745C97.4484 44.7443 97.3355 44.7443 97.222 44.7443C82.2364 44.7443 69.7731 51.1409 62.102 62.7807L75.481 72.7301C80.8935 64.5126 89.2604 60.9168 97.2039 60.9168C97.2798 60.9168 97.3556 60.9168 97.4322 60.9175C110.669 61.0023 120.914 69.6054 122.407 84.4443C114.776 83.4735 106.398 83.1772 97.3756 83.5604C67.4344 84.8329 49.3361 99.8872 50.3259 123.149C51.3503 147.218 72.7663 158.455 93.3089 158.455C109.914 158.455 122.259 150.941 128.531 137.078C133.722 147.469 143.084 153.256 156.444 153.256C168.016 153.256 177.387 147.669 181.71 137.95C186.297 127.639 187.355 113.111 187.355 96.0001C187.355 42.9806 146.903 0 96 0C42.9806 0 0 42.9806 0 96C0 149.019 42.9806 192 96 192C128.273 192 156.709 176.103 173.844 151.724L160.016 140.237C146.104 160.103 122.844 173.084 96 173.084C53.4277 173.084 18.9164 138.572 18.9164 96C18.9164 53.4277 53.4277 18.9164 96 18.9164C137.24 18.9164 168.438 52.6102 168.438 96.0001C168.438 111.458 167.579 123.639 164.298 131.01C161.761 136.711 156.241 139.771 149.52 139.771C139.816 139.771 133.914 133.821 133.914 121.218C133.914 117.818 134.254 114.181 134.925 110.375C138.257 91.4674 146.331 89.288 141.537 88.9883ZM93.9922 142.284C81.8286 142.284 68.6186 136.082 67.9944 121.39C67.4377 108.283 77.2917 99.8872 96.9064 99.0543C104.996 98.7107 112.441 99.0307 119.068 99.9883C116.581 132.846 103.882 142.284 93.9922 142.284Z" />
  </svg>
);

const FacebookIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const ChevronDown = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9"/>
  </svg>
);

// ── Kerigma Data ──
const KERIGMA_SECTIONS = [
  {
    title: "¿YA LO TIENES TÚ?",
    lines: [
      { text: "¡UN ENCUENTRO VIVO CON CRISTO PARA TENER VIDA NUEVA!" },
      { text: "TÚ LO PUEDES TENER AHORA JUNTO A MARÍA, TU MADRE, EN TU PROPIA IGLESIA CATÓLICA" },
      { text: "¡TE ESPERAMOS AHÍ!" },
    ]
  },
  {
    title: "1. DIOS TE AMA",
    lines: [
      { text: "COMO PADRE AMOROSO Y TE AMA DE MANERA PERSONAL E INCONDICIONAL" },
      { text: "" },
      { text: "\"No temas, te he llamado por tu nombre, eres mío, eres precioso a mis ojos, eres estimado y Yo te amo, no temas que Yo estoy contigo\"." },
      { text: "Isaías 43,1-5", isLeft: true, speaker: "Biblia" },
      { text: "" },
      { text: "Porque es eterno Su amor, y Su fidelidad dura por siempre." },
      { text: "En María descubres el rostro maternal de Dios." },
      { text: "\"Yo he venido para que tengan Vida y la tengan en abundancia\"" },
      { text: "Juan 10,10", isLeft: true, speaker: "Biblia" },
      { text: "" },
      { text: "¿LA QUIERES?" },
      { text: "¿Qué te impide experimentar el amor de Dios y la Vida abundante?" },
      { text: "- figura distorsionada de un Dios castigador", isLeft: true, speaker: "Impedimento" },
      { text: "- imagen paterna dañada", isLeft: true, speaker: "Impedimento" },
      { text: "- situación de pecado", isLeft: true, speaker: "Impedimento" },
    ]
  },
  {
    title: "2. EL PECADO NOS HA SEPARADO",
    lines: [
      { text: "\"Todos han pecado y están privados de la gloria de Dios\"." },
      { text: "Romanos 3,23", isLeft: true, speaker: "Biblia" },
      { text: "" },
      { text: "Por el pecado se ha levantado un muro de separación entre Dios y la Humanidad, y se ha abierto un abismo que Tú mismo constatas lamentablemente en tu vida:" },
      { text: "- Persona enferma en su cuerpo, mente y espíritu.", isLeft: true, speaker: "Abismo" },
      { text: "- Relaciones dañadas o destruidas.", isLeft: true, speaker: "Abismo" },
      { text: "- Sociedad corrompida, injusta y violenta.", isLeft: true, speaker: "Abismo" },
      { text: "- Mundo contaminado, en guerra y agonía.", isLeft: true, speaker: "Abismo" },
      { text: "" },
      { text: "El hombre pretendiendo ser Dios:" },
      { text: "falsas, superficiales, pasiones, dinero, poder y poseer: cosas materiales, drogas, alcohol, sexo, posición social, fama, etc." },
      { text: "" },
      { text: "¿DÓNDE ESTÁS TÚ?" },
    ]
  },
  {
    title: "3. UNA DECISIÓN PERSONAL",
    lines: [
      { text: "Haz ahora una decisión personal por Cristo, ábrele tu corazón y tu vida." },
      { text: "\"A los que lo recibieron les dio el poder de ser hijos de Dios\"" },
      { text: "Juan 1,12", isLeft: true, speaker: "Biblia" },
      { text: "" },
      { text: "Un encuentro personal, vivo, de ojos abiertos y corazón palpitante con el Señor resucitado." },
      { text: "\"Si me buscan de todo corazón, me dejaré encontrar de ustedes\"" },
      { text: "Jeremías 29,12", isLeft: true, speaker: "Biblia" },
      { text: "" },
      { text: "Dale una adhesión personal a Jesús por una sincera conversión del corazón." },
      { text: "¿QUÉ ESTÁS ESPERANDO?" },
    ]
  },
  {
    title: "5. ACEPTA A JESUS",
    lines: [
      { text: "COMO TU SALVADOR" },
      { text: "" },
      { text: "\"Mira que estoy a la puerta y llamo: si alguno oye mi voz y me abre la puerta, entraré\"" },
      { text: "Apocalipsis 3,20", isLeft: true, speaker: "Biblia" },
    ]
  },
  {
    title: "6. NECESITAS NACER",
    lines: [
      { text: "POR LA ACCIÓN VIVIFICADORA DEL ESPÍRITU" },
      { text: "" },
      { text: "No basta el estar bautizado, hay que desarrollar el germen de Vida sembrado por el Espíritu Santo en el Bautismo." },
      { text: "Necesitas tener la experiencia de un nuevo nacimiento para tener Vida Nueva y ser nueva criatura." },
      { text: "" },
      { text: "Él nos prepara en la comunidad a:" },
      { text: "- nos hace reconocer como pecadores", isLeft: true, speaker: "Comunidad" },
      { text: "- descubrir a Jesús como Salvador", isLeft: true, speaker: "Comunidad" },
      { text: "- junta el pecador con el Salvador para el perdón, la salvación y Vida Nueva.", isLeft: true, speaker: "Comunidad" },
      { text: "" },
      { text: "INVÓCALO: ÁBRETE A SU ACCIÓN EN TI" },
    ]
  }
];

// ── FAQ Data ──
const FAQ_DATA: Array<{ q: string; a: React.ReactNode }> = [
  {
    q: "¿Qué es La Pandilla de Jesús?",
    a: "Somos una comunidad católica juvenil con sede en Querétaro. Nos reunimos semanalmente para orar, convivir y crecer en la fe. Organizamos retiros Kerigma, colectas solidarias, misiones y encuentros de oración."
  },
  {
    q: "¿Necesito ser católico para asistir?",
    a: "¡No! Todas las personas son bienvenidas sin importar su tradición religiosa. Lo importante es tener apertura y ganas de compartir un espacio de comunidad y crecimiento personal."
  },
  {
    q: "¿Cuándo y dónde se reúnen?",
    a: (
      <span>
        Nos reunimos los martes a las 20:00 para nuestros encuentros semanales, donde compartimos temas de fe, vida y crecimiento personal impartidos por miembros de la comunidad o profesionales invitados. También asistimos los domingos a las 13:00 a la misa comunitaria (nos sentamos al fondo a la izquierda pegados al altar, ¡y siempre se busca ayuda para la colecta!). Nuestro punto de encuentro es la{" "}
        <a 
          href="https://lasagradafamiliaqro.org/" 
          target="_blank" 
          rel="noopener noreferrer" 
          style={{ color: "var(--gold)", textDecoration: "underline", fontWeight: "600" }}
        >
          Parroquia de La Sagrada Familia
        </a>
        , Blvd. Jardines de la Hacienda 710, Jardines de la Hacienda, Querétaro.
      </span>
    )
  },
  {
    q: "¿Qué es un retiro Kerigma?",
    a: "Es una experiencia de inmersión espiritual de fin de semana donde cada joven tiene un encuentro personal con Cristo. Llevamos más de 3 generaciones y cada retiro es único e irrepetible. Además, después de vivir el retiro, a partir de esas generaciones se forman pequeñas comunidades que se siguen reuniendo semanalmente para continuar compartiendo y creciendo juntas en la fe."
  },
  {
    q: "¿Cómo me puedo unir?",
    a: (
      <span>
        ¡Solo llega a cualquiera de nuestras reuniones! También puedes escribirnos directamente a nuestro{" "}
        <a 
          href="https://wa.me/5214422497485" 
          target="_blank" 
          rel="noopener noreferrer" 
          style={{ color: "var(--gold)", textDecoration: "underline", fontWeight: "600" }}
        >
          canal de WhatsApp
        </a>{" "}
        para enterarte de próximos eventos y resolver cualquier duda de inmediato.
      </span>
    )
  },
  {
    q: "¿Las actividades tienen costo?",
    a: "Las reuniones semanales y la mayoría de las actividades son completamente gratuitas. En caso de que un retiro o actividad tenga algún costo, siempre nos organizamos como comunidad para apoyarnos entre todos y asegurar que nadie se quede fuera, aunque por lo general los gastos (como hospedaje, alimentación o la participación en una misión) corren por cuenta de cada integrante."
  },
  {
    q: "¿Qué rango de edad tienen los miembros?",
    a: "La mayoría de nuestros miembros tienen entre 16 y 40 años. Lo que nos une es la fe, no la edad. Dentro del templo tambien hay comunidades de otras edades acerca con nosotros y te orientamos o en la administracion del templo."
  },
  {
    q: "¿Cómo puedo ver el calendario de eventos?",
    a: (
      <span>
        Puedes consultar nuestro calendario completo con todos los eventos, retiros y actividades en la sección de{" "}
        <Link href="/calendario" 
          style={{ color: "var(--gold)", textDecoration: "underline", fontWeight: "600" }}
        >
          Calendario
        </Link>{" "}
        de esta página.
      </span>
    )
  }
];

// Cancionero: los cantos del grupo (van primero, sección "De la Pandilla"); los cientos del libro
// de la parroquia están en public/cancionero.json y se cargan al abrirlo (src/data/cancionero.ts).
// Los acordes van entre corchetes antes de la sílaba donde caen ("Cami[C]nando");
// sin el botón "Acordes" se quitan (ver src/lib/acordes.ts). `nota`: tono, cejilla…
// Fuentes de los acordes: LaCuerda (Caminando Juntos, La Guadalupana, Gloria de M. Valverde),
// cancionero oficial de Hakuna 2026 (Noche), GuitarTabsExplorer (Tú el único Rey).
const defaultSongs: Cancion[] = [
  {
    id: "lema",
    title: "Coro RUAH (Lema)",
    artist: "Coro RUAH",
    lyrics: `Al cielo llegamos en equipo
Siempre que me mires quiero que me encuentres con fuego en el corazón.
¡VEN ESPÍRITU SANTO!`
  },
  {
    id: "gloria_martin_valverde",
    title: "Gloria",
    artist: "Martín Valverde",
    nota: "Tono: Mi menor",
    lyrics: `[Em]Gloria, [B7]Gloria,
[Em]Gloria, [B7]Gloria.
A Je[C]sús El Se[D]ñor,
al [G]Cordero de [Em]Dios.
Al [Am]Nombre sobre [Bm]todo [Em]nombre. (x2)
[Em]Gloria, [B7]Glo- ria,
[Em]Gloria, [B7]Glo- ria,
A Je[C]sús El Se[D]ñor,
al [G]Cordero de [Em]Dios.
Al [Am]Nombre sobre [Bm]todo [Em]nombre. (x2)
Al [Am]Nombre sobre
[Bm]todo [Em]nombre.`
  },
  {
    id: "surge_valentia_berit",
    title: "Surge Valentía",
    artist: "Berit",
    lyrics: `Hoy acepto seguirte
dejar viejas certezas atrás.
Arriesgar mis verdades,
abrazar la inquietud
ir más allá.
Tus brazos extendidos
marcan el horizonte al final.
Encuentro tu mirada,
escapo del temor
que me ancla en mi barca.
Pero dudo y espero
que el viento sople menos,
que el sol alumbre más.
Surge valentía, disipa las dudas
de este corazón que teme al cruzar
las fronteras que limitan lo conocido
allá mar adentro
y sobre el agua caminar.
En tus huellas mis pasos
en tus manos la fuerza del mar
como tú quiero amar
las miserias del mundo
como tú, a mi debilidad.
Pero dudo y espero
que el viento sople menos,
que el sol alumbre más.
Surge valentía, disipa las dudas
de este corazón que teme al cruzar
las fronteras que limitan lo conocido
allá mar adentro
y sobre el agua caminar.
Surge valentía
y despunta en mí tu modo,
tus huellas, tus llagas,
tu forma de amar.
Y cuando cansado,
peligre tropezaaar…
Surge valentiiiiiiiiaaaaa
Surge valentiiiiiiiiaaaaa.`
  },
  {
    id: "noche_hakuna",
    title: "Noche",
    artist: "Hakuna",
    nota: "Cejilla en el 1.er traste · Los versos se recitan sobre C♯m A E G♯m",
    lyrics: `[C#m] [A] [E] [G#m]
Por tu igle[C#m]sia, que te espera a oscuras [A]
Por tu pueblo, [E]que te reza guardando la
[G#m]aurora.
Te rogamos, te rogamos.
Por las naciones paganas
que tienen sed de ti sin saberlo,
Ten piedad, ten piedad.
Por los pueblos oprimidos,
por el totalitarismo y la opresión de la
mentira.
Por aquellos perseguidos por tu nombre
que se ocultan para orar
y aquellos extraídos de su hogar.
Por sus perseguidores,
cegados por el odio.
Perdónales, Padre,
no saben lo que hacen.
Por los que no nos aman,
por los que no sabemos amar.
Por los que sufren y agonizan,
y hoy duermen en el hospital.
Por los que hoy es su última noche
cuyos ojos no verán el nuevo día.
Ten piedad, ten piedad.
Por todos los que sufren la tentación del
suicidio.
Por los dispuestos a dejar ganar al mal.
Por aquellos cuyas noches son interminables
Y a los que en la angustia les ha qui[G#m]tado la
paz. [G#] [C#m]
[A]Kyrie Eleison, Kyrie [E]Eleison, [G#m]
[C#m]Kyrie Eleison, Kyrie [A]Eleison, Kyrie [E]Eleison. [G#m] [G#]
Por aquellos que trabajan
en la prostitución
y se ven obligados a vender su amor.
Por los que caen en la trampa,
del vicio y las drogas.
Por los que hoy duermen en prisión,
por los que hoy esperan su ejecución.
Por aquellos a los que torturan.
Por criminales, por los ladrones,
por los que erran en soledad.
Por los que sufren
[G#m]a indiferencia de los [G#]demás. [C#m]
[A]Kyrie Eleison, Kyrie [E]Eleison. [G#m]
Por la ciudad, por todos sus habitantes,
que en sus sueños, solo existas Tú.
Por nuestros difuntos,
que aún no han visto Tu rostro.
Por los alejados entre la multitud
Por los niños que descansan
en el seno de su madre.
Por las mujeres que van a dar a luz.
Para que reine tu paz en cada hogar.
Por los que quieren sa[G#m]ciar tu sed de a[G#]mar [C#m]
[A]Kyrie Eleison, Kyrie [E]Eleison [G#m]Kyrie Eleison,
[C#m]Kyrie Eleison, Kyrie [A]Eleison, Kyrie [E]Eleison, [G#m] [G#]
[C#m]Ten piedad, ten piedad, ten piedad.
Ten piedad, ten piedad, ten piedad.
Ten piedad, ten piedad, ten piedad
Ten piedad, Señor, ten piedad.`
  },
  {
    id: "anima_christi",
    title: "Anima Christi",
    artist: "Tradicional",
    lyrics: `Anima Christi, sanctifica me.
Corpus Christi, salva me.
Sanguis Christi, inebria me.
Aqua lateris Christi, lava me.`
  },
  {
    id: "tu_el_unico_rey_tuyo",
    title: "TÚ el único REY",
    artist: "Tuyo",
    nota: "Posiciones de Sol · Tono original: Si♭ (cejilla en el 3.er traste)",
    lyrics: `[G]Tú, el [D/F#]Único [Em]Rey que tiene que rei[C]nar,
El Único Se[D]ñor al que voy a ala[G]bar.
[G]Hoy [D/F#]levanto [Em]el corazón al que lo conquis[C]tó,
simple[D]mente porque Tú eres [G]Dios.
[G]Tú, el [D/F#]Único [Em]Rey que tiene que rei[C]nar,
El Único Se[D]ñor al que voy a ala[G]bar.
[G]Hoy [D/F#]levanto [Em]el corazón al que lo conquis[C]tó,
simple[D]mente porque Tú eres [G]Dios.`
  },
  {
    id: "la_guadalupana",
    title: "La Guadalupana",
    artist: "M. Esperón, E. Cortázar",
    nota: "Tono: Sol",
    lyrics: `[G]Desde el cielo, una hermosa mañana
[G]desde el cielo, una hermosa mañana,
la Guadalu[C]pana, la Guadalu[G]pana,
la Guadalu[D7]pana bajó al Tepe[G]yac.
La Guadalu[C]pana, la Guadalu[G]pana,
la Guadalu[D7]pana bajó al Tepe[G]yac.
[G]Suplicante, juntaba sus manos
[G]Suplicante, juntaba sus manos.
Y eran mexi[C]canos, y eran mexi[G]canos
Y eran mexi[D7]canos, su porte y su [G]faz.
Y eran mexi[C]canos, y eran mexi[G]canos
Y eran mexi[D7]canos, su porte y su [G]faz.
[G]Su llegada llenó de alegría,
[G]su llegada llenó de alegría.
De luz y armo[C]nía, de luz y armo[G]nía,
de luz y armo[D7]nía todo el A[G]náhuac
de luz y armo[C]nía, de luz y armo[G]nía
de luz y armo[D7]nía todo el A[G]náhuac.
[G]Desde entonces, para el mexicano,
[G]desde entonces, para el mexicano.
Ser Guadalu[C]pano, ser Guadalu[G]pano,
ser Guadalu[D7]pano es algo esen[G]cial.
Ser Guadalu[C]pano, ser Guadalu[G]pano,
ser Guadalu[D7]pano es algo esen[G]cial.`
  },
  {
    // Eduardo de Zayas (1964). Acordes: LaCuerda (Música Católica), tono de Do como en Flor y Canto
    id: "caminando_juntos",
    title: "Caminando Juntos",
    artist: "Eduardo de Zayas",
    nota: "Tono: Do",
    lyrics: `Cami[C]nando juntos, vamos a [G7]salir,
y nos despedimos con un breve adi[C]ós. [C7]
A[Am]diós quiere decir, [F]vaya usted con [C]Dios,
mi corazón se a[G7]legra, contigo voy Se[C]ñor.
Vamos [C]siempre a obscuras, si nos [G7]falta el sol,
vamos siempre solos, si nos falta [C]Dios. [C7]
Dios es [C]buen amigo, para ca[G7]minar,
si Él viene conmigo, qué seguro an[C]dar. [C7]
A[Am]diós quiere decir, [F]vaya usted con [C]Dios,
mi corazón se a[G7]legra, contigo voy Se[C]ñor.
No ca[C]mino solo, porque voy [G7]con Dios,
y saludo a todos, con un gran adi[C]ós. [C7]
A[Am]diós quiere decir, [F]vaya usted con [C]Dios,
mi corazón se a[G7]legra, contigo voy Se[C]ñor.`
  }
];

// ── Diagrama Vectorial del Santo Rosario ──
const RosaryVisualDiagram = () => (
  <div className="rosario-diagram-container">
    <svg className="rosario-diagram-svg" viewBox="0 0 340 440" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id="goldBead" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FAF7F2" />
          <stop offset="60%" stopColor="#C5944E" />
          <stop offset="100%" stopColor="#8A6028" />
        </radialGradient>
        <radialGradient id="largeBead" cx="30%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FAF7F2" />
          <stop offset="60%" stopColor="#5C3D2E" />
          <stop offset="100%" stopColor="#2D1B0E" />
        </radialGradient>
      </defs>

      {/* Decade Loop */}
      <ellipse cx="170" cy="150" rx="125" ry="105" stroke="#C5944E" strokeWidth="2" strokeDasharray="3 3" opacity="0.6" />

      {/* 5 Decade Mystery Beads */}
      {/* 3er Misterio (Top) */}
      <circle cx="170" cy="45" r="9" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1.5" />
      <text x="170" y="30" textAnchor="middle" fill="#5C3D2E" fontSize="9.5" fontWeight="bold">3er Misterio</text>

      {/* 2do Misterio (Top Right) */}
      <circle cx="285" cy="100" r="9" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1.5" />
      <text x="292" y="92" textAnchor="start" fill="#5C3D2E" fontSize="9.5" fontWeight="bold">2do Misterio</text>

      {/* 1er Misterio (Bottom Right) */}
      <circle cx="275" cy="210" r="9" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1.5" />
      <text x="282" y="224" textAnchor="start" fill="#5C3D2E" fontSize="9.5" fontWeight="bold">1er Misterio</text>

      {/* 5to Misterio (Bottom Left) */}
      <circle cx="65" cy="210" r="9" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1.5" />
      <text x="58" y="224" textAnchor="end" fill="#5C3D2E" fontSize="9.5" fontWeight="bold">5to Misterio</text>

      {/* 4to Misterio (Top Left) */}
      <circle cx="55" cy="100" r="9" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1.5" />
      <text x="48" y="92" textAnchor="end" fill="#5C3D2E" fontSize="9.5" fontWeight="bold">4to Misterio</text>

      {/* Decade Bead Sample */}
      <circle cx="293" cy="155" r="4.5" fill="url(#goldBead)" />
      <text x="302" y="158" fill="#8C7B6B" fontSize="8" fontStyle="italic">10 Ave Marías</text>

      {/* Centerpiece (Medal) */}
      <polygon points="170,255 182,274 158,274" fill="#C5944E" stroke="#5C3D2E" strokeWidth="1" />
      <circle cx="170" cy="268" r="3.5" fill="#FAF7F2" />
      <text x="170" y="290" textAnchor="middle" fill="#5C3D2E" fontSize="9.5" fontWeight="bold">La Salve</text>

      {/* Lower Chain */}
      <line x1="170" y1="274" x2="170" y2="370" stroke="#C5944E" strokeWidth="2" />

      {/* Gloria / Fatima Bead */}
      <circle cx="170" cy="302" r="6.5" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1" />
      <text x="183" y="305" fill="#5C3D2E" fontSize="8.5" fontWeight="600">Gloria / Fátima</text>

      {/* 3 Ave Marías (Faith, Hope, Charity) */}
      <circle cx="170" cy="322" r="5" fill="url(#goldBead)" />
      <circle cx="170" cy="336" r="5" fill="url(#goldBead)" />
      <circle cx="170" cy="350" r="5" fill="url(#goldBead)" />
      <text x="183" y="339" fill="#8C7B6B" fontSize="8">3 Ave Marías (Fe, Esperanza, Caridad)</text>

      {/* Our Father Bead */}
      <circle cx="170" cy="368" r="6.5" fill="url(#largeBead)" stroke="#C5944E" strokeWidth="1" />
      <text x="183" y="371" fill="#5C3D2E" fontSize="8.5" fontWeight="600">Padre Nuestro</text>

      {/* Crucifix */}
      <g transform="translate(170, 400)">
        <rect x="-3.5" y="-16" width="7" height="30" rx="1.5" fill="#5C3D2E" stroke="#C5944E" strokeWidth="1" />
        <rect x="-12" y="-9" width="24" height="7" rx="1.5" fill="#5C3D2E" stroke="#C5944E" strokeWidth="1" />
        <circle cx="0" cy="-5.5" r="2" fill="#FAF7F2" />
        <text x="0" y="24" textAnchor="middle" fill="#5C3D2E" fontSize="9" fontWeight="bold">Cruz: Señal de la Cruz y Credo</text>
      </g>
    </svg>
  </div>
);

// Apple-style premium haptic vibration helper
const triggerHaptic = (type: 'light' | 'medium' | 'success' = 'light') => {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    try {
      if (type === 'light') {
        navigator.vibrate(15); // Crisp, light taptic click
      } else if (type === 'medium') {
        navigator.vibrate(25); // Clear pulse for interactions
      } else if (type === 'success') {
        navigator.vibrate([15, 30, 15]); // Double tap sensation
      }
    } catch (e) {
      console.warn("Vibration API failed", e);
    }
  }
};

// En modo presentación, las tarjetas se muestran de una en una con "Anterior / Siguiente"
function PorPartes({ presentar, indice, onIndice, idioma, children }: {
  presentar: boolean;
  indice: number;
  onIndice: (i: number) => void;
  idioma: 'es' | 'en';
  children: React.ReactNode;
}) {
  const partes = React.Children.toArray(children).filter((c) => React.isValidElement(c) && c.type === Tarjeta);
  const resto = React.Children.toArray(children).filter((c) => !(React.isValidElement(c) && c.type === Tarjeta));
  const total = partes.length;
  const i = Math.min(indice, Math.max(0, total - 1));
  useEffect(() => {
    if (!presentar) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight' && i < total - 1) onIndice(i + 1);
      else if (e.key === 'ArrowLeft' && i > 0) onIndice(i - 1);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [presentar, i, total, onIndice]);
  if (!presentar) return <div className="rc-pila">{children}</div>;
  return (
    <>
      <div className="rc-pila rc-pila--presentar" key={i}>{partes[i]}</div>
      <NavegadorPasos
        indice={i}
        total={total}
        onAnterior={() => onIndice(Math.max(0, i - 1))}
        onSiguiente={() => onIndice(Math.min(total - 1, i + 1))}
        textos={idioma === 'en' ? { anterior: 'Previous', siguiente: 'Next', de: 'of' } : { anterior: 'Anterior', siguiente: 'Siguiente', de: 'de' }}
        ariaLabel={idioma === 'en' ? 'Readings' : 'Lecturas'}
      />
      {resto.length > 0 && <div className="rc-oculto">{resto}</div>}
    </>
  );
}

// Aviso cuando una lectura no trae texto (p. ej. una cita que la Biblia abierta no puede resolver)
const sinTexto = (idioma: 'es' | 'en') =>
  idioma === 'en'
    ? 'The text of this reading is not available right now. Tap “Refresh” or check your missal.'
    : 'El texto de esta lectura no está disponible por ahora. Toca «Actualizar» o consúltala en tu misal.';

export default function Landing() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [events, setEvents] = useState<Array<any>>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  // Deep linking initial section
  const [initialSection, setInitialSection] = useState<string | null>(null);

  // App & Prayer Language state with auto-detection from system/browser
  const [activeLang, setActiveLang] = useState<'es' | 'en'>('es');
  const [guiaLang, setGuiaLang] = useState<'es' | 'en'>('es');

  useEffect(() => {
    if (typeof window !== 'undefined' && navigator.language) {
      if (navigator.language.toLowerCase().startsWith('en')) {
        setActiveLang('en');
        setGuiaLang('en');
      }
    }
  }, []);

  // Global 450ms Long-Press Tooltip & Tactile Vibration Handler
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let longPressTimer: NodeJS.Timeout | null = null;
    let startX = 0;
    let startY = 0;
    let activeElement: HTMLElement | null = null;

    const handleTouchStart = (e: TouchEvent) => {
      const target = (e.target as HTMLElement)?.closest('[data-tooltip]') as HTMLElement;
      if (!target) return;

      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }

      activeElement = target;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;

      longPressTimer = setTimeout(() => {
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate([20]);
          } catch {}
        }
        target.classList.add('tooltip-active');
      }, 450);
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!longPressTimer) return;
      const currentX = e.touches[0].clientX;
      const currentY = e.touches[0].clientY;
      const distance = Math.hypot(currentX - startX, currentY - startY);

      if (distance > 10) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
        if (activeElement) {
          activeElement.classList.remove('tooltip-active');
          activeElement = null;
        }
      }
    };

    const handleTouchEnd = () => {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
      if (activeElement) {
        const el = activeElement;
        setTimeout(() => {
          el?.classList.remove('tooltip-active');
        }, 1500);
        activeElement = null;
      }
    };

    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: true });
    document.addEventListener('touchend', handleTouchEnd, { passive: true });
    document.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
      document.removeEventListener('touchend', handleTouchEnd);
      document.removeEventListener('touchcancel', handleTouchEnd);
      if (longPressTimer) clearTimeout(longPressTimer);
    };
  }, []);

  // Helper to update URL with clean query parameters without page refresh
  const setModalUrl = useCallback((
    modal: string | null, 
    extraParams?: { 
      seccion?: string | null; 
      deck?: string | null; 
      cancion?: string | null;
      misterio?: string | null;
      variante?: string | null;
      etapa?: string | number | null;
      lang?: string | null;
      libro?: string | null;
      cap?: number | null;
      santo?: string | null;
    }
  ) => {
    const params = new URLSearchParams();
    if (modal) {
      params.set('modal', modal);
      if (extraParams?.deck) params.set('deck', extraParams.deck);
      if (extraParams?.seccion) params.set('seccion', extraParams.seccion);
      if (extraParams?.cancion) params.set('cancion', extraParams.cancion);
      if (extraParams?.misterio) params.set('misterio', extraParams.misterio);
      if (extraParams?.variante) params.set('variante', extraParams.variante);
      if (extraParams?.etapa !== undefined && extraParams?.etapa !== null) {
        params.set('etapa', String(extraParams.etapa));
      }
      if (extraParams?.lang) params.set('lang', extraParams.lang);
      if (extraParams?.libro) params.set('libro', extraParams.libro);
      if (extraParams?.cap) params.set('cap', String(extraParams.cap));
      if (extraParams?.santo) params.set('santo', extraParams.santo);
    }
    const query = params.toString();
    const url = query ? `${pathname}?${query}` : pathname;
    router.replace(url, { scroll: false });
  }, [pathname, router]);

  // Recursos Modals States
  const [showCancionero, setShowCancionero] = useState(false);
  const [showKerigma, setShowKerigma] = useState(false);
  const [activeKerigmaIdx, setActiveKerigmaIdx] = useState(0);

  const handleKerigmaNav = (newIdx: number) => {
    if (newIdx >= 0 && newIdx < KERIGMA_SECTIONS.length) {
      setActiveKerigmaIdx(newIdx);
      triggerHaptic('medium');
    }
  };
  const [showOraciones, setShowOraciones] = useState(false);
  const [showGuiaMisa, setShowGuiaMisa] = useState(false);
  // Modo "compartir pantalla" (Rosario y Lecturas): letra grande, una parte a la vez
  const [modoPresentar, setModoPresentar] = useState(false);
  const [lecturaIdx, setLecturaIdx] = useState(0);
  useEffect(() => {
    try { setModoPresentar(localStorage.getItem('modo_presentar') === '1'); } catch {}
  }, []);
  const cambiarPresentar = useCallback((v: boolean) => {
    setModoPresentar(v);
    setLecturaIdx(0);
    try { localStorage.setItem('modo_presentar', v ? '1' : '0'); } catch {}
  }, []);
  // Cancionero: acordes encima de la letra (botón "Acordes" de la barra) y su notación; se recuerdan
  const [verAcordes, setVerAcordes] = useState(false);
  const [notacion, setNotacion] = useState<Notacion>('americana');
  useEffect(() => {
    try {
      setVerAcordes(localStorage.getItem('cancionero_acordes') === '1');
      if (localStorage.getItem('cancionero_notacion') === 'latina') setNotacion('latina');
    } catch {}
  }, []);
  const cambiarAcordes = useCallback((v: boolean) => {
    setVerAcordes(v);
    try { localStorage.setItem('cancionero_acordes', v ? '1' : '0'); } catch {}
  }, []);
  const cambiarNotacion = useCallback((n: Notacion) => {
    setNotacion(n);
    try { localStorage.setItem('cancionero_notacion', n); } catch {}
  }, []);
  // Biblia católica abierta (?modal=biblia&libro=JHN&cap=1)
  const [showBiblia, setShowBiblia] = useState(false);
  const [bibliaLibro, setBibliaLibro] = useState<string | null>(null);
  const [bibliaCap, setBibliaCap] = useState(1);
  const [showConfesion, setShowConfesion] = useState(false);
  // Estampitas de santos y vírgenes (?modal=estampitas&santo=virgen-del-carmen)
  const [showEstampitas, setShowEstampitas] = useState(false);
  const [estampitaId, setEstampitaId] = useState<string | null>(null);
  const estampitaAbierta = showEstampitas && !!buscarEstampita(estampitaId);
  // Inclinar la estampita con el celular: su botón va en la barra de la ventana
  const giroscopio = useGiroscopio(estampitaAbierta);
  const [activeConfesionTab, setActiveConfesionTab] = useState<PasoConfesion>('preparar');

  // Cambiar de paso en la guía de confesión (queda en la URL: ?modal=confesion&seccion=…)
  const handleCambiarPasoConfesion = (paso: PasoConfesion) => {
    if (paso === activeConfesionTab) return;
    setActiveConfesionTab(paso);
    triggerHaptic('light');
    setModalUrl('confesion', { seccion: paso, lang: activeLang });
  };

  // Cancionero: los del grupo + los del libro (se piden al abrir el cancionero)
  const [cantosLibro, setCantosLibro] = useState<Cancion[]>([]);
  const [seccionesLibro, setSeccionesLibro] = useState<SeccionCancionero[]>([]);
  const [estadoLibro, setEstadoLibro] = useState<'nada' | 'cargando' | 'listo' | 'error'>('nada');
  const songs = useMemo<Cancion[]>(() => [...defaultSongs, ...cantosLibro], [cantosLibro]);
  // Índice con buscador (botón "Índice" de la barra); sin ?cancion= el cancionero abre en el índice
  const [verIndice, setVerIndice] = useState(false);
  // Enlace a un canto del libro que todavía se está cargando
  const [cantoPendiente, setCantoPendiente] = useState<string | null>(null);
  const pedirLibro = useCallback(() => {
    setEstadoLibro('cargando');
    cargarCancionero()
      .then((libro) => {
        setSeccionesLibro(libro.secciones);
        setCantosLibro(libro.canciones);
        setEstadoLibro('listo');
      })
      .catch(() => setEstadoLibro('error'));
  }, []);
  useEffect(() => {
    if (showCancionero && estadoLibro === 'nada') pedirLibro();
  }, [showCancionero, estadoLibro, pedirLibro]);
  // Sin conexión y sin copia: el índice avisa y deja reintentar
  useEffect(() => {
    if (estadoLibro === 'error' && cantoPendiente) {
      setCantoPendiente(null);
      setVerIndice(true);
    }
  }, [estadoLibro, cantoPendiente]);
  // Índice: secciones con sus cantos (los del grupo primero)
  const gruposIndice = useMemo<GrupoIndice[]>(() => {
    const grupos: GrupoIndice[] = [{ ...SECCION_PANDILLA, canciones: defaultSongs }];
    for (const sec of seccionesLibro) {
      const canciones = cantosLibro.filter((c) => c.seccion === sec.id);
      if (canciones.length) grupos.push({ ...sec, canciones });
    }
    return grupos;
  }, [cantosLibro, seccionesLibro]);
  const nombreSeccion = useCallback(
    (id?: string) => (id ? gruposIndice.find((g) => g.id === id)?.nombre : SECCION_PANDILLA.nombre),
    [gruposIndice]
  );

  // Oraciones state & Deck Architecture
  const [activeOracionDeck, setActiveOracionDeck] = useState<'comunidad' | 'basicas' | 'alimentos' | 'rosario'>('comunidad');
  const [activeOracionIdx, setActiveOracionIdx] = useState(0);
  const [selectedMysteryType, setSelectedMysteryType] = useState<MysteryType>(() => getMysteryTypeForDay());
  const [selectedRosaryVariant, setSelectedRosaryVariant] = useState<RosaryVariant>('mexicana');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const prefs = JSON.parse(localStorage.getItem('rosaryVariantPrefs') || '{"mexicana":0,"misionera":0,"universal":0,"latin":0}');
        let highestVariant = 'mexicana' as RosaryVariant;
        let highestScore = -1;
        (Object.keys(prefs) as RosaryVariant[]).forEach(k => {
          if (prefs[k as RosaryVariant] > highestScore) {
            highestScore = prefs[k as RosaryVariant];
            highestVariant = k as RosaryVariant;
          }
        });
        setSelectedRosaryVariant(highestVariant);
      } catch (e) { }
    }
  }, []);
  const [activeRosarioSubDeck, setActiveRosarioSubDeck] = useState<'all' | 'opening' | 'mysteries' | 'concluding'>('all');
  const [decadeBeadsCount, setDecadeBeadsCount] = useState<number>(0);
  const [openRepeatsState, setOpenRepeatsState] = useState<Record<string, boolean>>({});
  const [oracionTransition, setOracionTransition] = useState<{
    prevIdx: number | null;
    action: 'next' | 'prev' | null;
    isTransitioning: boolean;
  }>({ prevIdx: null, action: null, isTransitioning: false });

  // Increment decade counter with native vibration feedback (25ms bead, 15-30-15ms completion)
  const handleIncrementDecadeCounter = useCallback(() => {
    setDecadeBeadsCount(prev => {
      const next = (prev + 1) % 11; // 0 -> 1 -> ... -> 10 -> 0
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          if (next === 10) {
            navigator.vibrate([15, 30, 15]);
          } else if (next > 0) {
            navigator.vibrate([25]);
          }
        } catch {
          // Ignore
        }
      }
      return next;
    });
  }, []);

  const toggleRepeatItem = useCallback((key: string) => {
    setOpenRepeatsState(prev => ({
      ...prev,
      [key]: prev[key] === false ? true : false
    }));
  }, []);

  const toggleAllRepeats = useCallback((cardId: string) => {
    setOpenRepeatsState(prev => {
      const keys = Object.keys(prev).filter(k => k.startsWith(cardId));
      const anyClosed = keys.some(k => prev[k] === false);
      const nextVal = anyClosed;
      const updated = { ...prev };
      for (let i = 0; i < 4; i++) {
        updated[`${cardId}-rp-${i}`] = nextVal;
      }
      return updated;
    });
  }, []);

  // Get current active deck cards list
  const currentOracionesList = useMemo<PrayerCard[]>(() => {
    switch (activeOracionDeck) {
      case 'basicas':
        return oracionesBasicas;
      case 'alimentos':
        return getFoodPrayersDeck();
      case 'rosario':
        return getSantoRosarioDeck(selectedMysteryType, selectedRosaryVariant, activeRosarioSubDeck);
      case 'comunidad':
      default:
        return oracionesComunidad;
    }
  }, [activeOracionDeck, selectedMysteryType, selectedRosaryVariant, activeRosarioSubDeck]);

  // Parte del Rosario en la que va la tarjeta actual (Inicio · Misterios · Final)
  const faseRosario = activeOracionDeck === 'rosario' ? currentOracionesList[activeOracionIdx]?.subDeck : undefined;

  const DECKS_ORDER: Array<'comunidad' | 'basicas' | 'alimentos' | 'rosario'> = ['comunidad', 'basicas', 'alimentos', 'rosario'];
  const activeDeckIndex = useMemo(() => DECKS_ORDER.indexOf(activeOracionDeck), [activeOracionDeck]);
  const activeDeckColorTone = useMemo(() => calculateDeckHSL(activeDeckIndex), [activeDeckIndex]);

  const handleSwitchOracionDeck = (deck: 'comunidad' | 'basicas' | 'alimentos' | 'rosario') => {
    if (deck === activeOracionDeck) return;
    triggerHaptic('light');
    setActiveOracionDeck(deck);
    setDecadeBeadsCount(0);

    let targetIdx = 0;
    if (deck === 'alimentos') {
      targetIdx = new Date().getDay(); // 0: Domingo, 1: Lunes, ..., 6: Sábado
    }
    setActiveOracionIdx(targetIdx);

    const mysteryForToday = getMysteryTypeForDay();
    if (deck === 'rosario') {
      setSelectedMysteryType(mysteryForToday);
    }
    setModalUrl('oraciones', { 
      deck,
      misterio: deck === 'rosario' ? mysteryForToday : undefined,
      variante: deck === 'rosario' ? selectedRosaryVariant : undefined,
      etapa: targetIdx + 1,
      lang: activeLang
    });
  };

  const handleSwitchMystery = (mystery: MysteryType) => {
    if (mystery === selectedMysteryType) return;
    triggerHaptic('light');
    setSelectedMysteryType(mystery);
    setActiveOracionIdx(0);
    setDecadeBeadsCount(0);
    setModalUrl('oraciones', {
      deck: 'rosario',
      misterio: mystery,
      variante: selectedRosaryVariant,
      etapa: 1,
      lang: activeLang
    });
  };

  const handleSwitchRosaryVariant = (variant: RosaryVariant) => {
    if (variant === selectedRosaryVariant) return;
    triggerHaptic('light');
    setSelectedRosaryVariant(variant);
    
    if (typeof window !== 'undefined') {
      try {
        const prefs = JSON.parse(localStorage.getItem('rosaryVariantPrefs') || '{"mexicana":0,"misionera":0,"universal":0,"latin":0}');
        prefs[variant] = (prefs[variant] || 0) + 1;
        localStorage.setItem('rosaryVariantPrefs', JSON.stringify(prefs));
      } catch (e) {}
    }

    setActiveOracionIdx(0);
    setDecadeBeadsCount(0);
    setModalUrl('oraciones', {
      deck: 'rosario',
      misterio: selectedMysteryType,
      variante: variant,
      etapa: 1,
      lang: activeLang
    });
  };

  const handlePrevDeck = () => {
    const currentIdx = DECKS_ORDER.indexOf(activeOracionDeck);
    const newIdx = (currentIdx - 1 + DECKS_ORDER.length) % DECKS_ORDER.length;
    handleSwitchOracionDeck(DECKS_ORDER[newIdx]);
  };

  const handleNextDeck = () => {
    const currentIdx = DECKS_ORDER.indexOf(activeOracionDeck);
    const newIdx = (currentIdx + 1) % DECKS_ORDER.length;
    handleSwitchOracionDeck(DECKS_ORDER[newIdx]);
  };

  // Guía de Misa state
  type GuiaSectionId = 'lecturas' | 'respuestas' | 'cantos' | 'misterio' | 'liturgia' | 'biblia' | 'precepto';

  // "Lecturas del día" (antes "Misa para principiantes"): solo queda la pestaña de lecturas
  const GUIA_SECTIONS: Array<{ id: GuiaSectionId; title: string }> = [
    { id: 'lecturas', title: 'Lecturas del Día' },
  ];

  const [activeGuiaTab, setActiveGuiaTab] = useState<GuiaSectionId>('lecturas');
  const [dailyReadings, setDailyReadings] = useState<MassReadingsResponse | null>(null);
  const [isLoadingReadings, setIsLoadingReadings] = useState(false);
  const [selectedMexicanHymn, setSelectedMexicanHymn] = useState<string>('gloriaMejia');

  const fetchDailyReadings = useCallback(async (force = false) => {
    if (dailyReadings && !force && dailyReadings.language === guiaLang) return;
    setIsLoadingReadings(true);
    try {
      const res = await fetch('/api/mass-readings?lang=' + guiaLang);
      if (res.ok) {
        const data: MassReadingsResponse = await res.json();
        setDailyReadings(data);
      }
    } catch (err) {
      console.error('Error fetching daily mass readings:', err);
    } finally {
      setIsLoadingReadings(false);
    }
  }, [dailyReadings, guiaLang]);

  useEffect(() => {
    fetchDailyReadings();
  }, [fetchDailyReadings]);
  
  const handlePrevGuia = () => {
    const currentIdx = GUIA_SECTIONS.findIndex(s => s.id === activeGuiaTab);
    const newIdx = (currentIdx - 1 + GUIA_SECTIONS.length) % GUIA_SECTIONS.length;
    const newTab = GUIA_SECTIONS[newIdx].id;
    setActiveGuiaTab(newTab);
    setModalUrl('guia', { seccion: newTab });
    triggerHaptic('light');
  };

  const handleNextGuia = () => {
    const currentIdx = GUIA_SECTIONS.findIndex(s => s.id === activeGuiaTab);
    const newIdx = (currentIdx + 1) % GUIA_SECTIONS.length;
    const newTab = GUIA_SECTIONS[newIdx].id;
    setActiveGuiaTab(newTab);
    setModalUrl('guia', { seccion: newTab });
    triggerHaptic('light');
  };

  const [showAppleMusicGuia, setShowAppleMusicGuia] = useState(false);
  const [activeMisaSectionIdx, setActiveMisaSectionIdx] = useState(0);

  // Sync state with clean URL parameters
  useEffect(() => {
    const modal = searchParams.get('modal');
    const seccion = searchParams.get('seccion');
    const deck = searchParams.get('deck');
    const cancion = searchParams.get('cancion');
    const misterio = searchParams.get('misterio');
    const variante = searchParams.get('variante');
    const etapa = searchParams.get('etapa');
    const lang = searchParams.get('lang');
    
    // Default to closed
    setShowCancionero(false);
    setShowKerigma(false);
    setShowOraciones(false);
    setShowGuiaMisa(false);
    setShowConfesion(false);
    setShowAppleMusicGuia(false);
    setShowBiblia(false);
    setShowEstampitas(false);

    if (lang && (lang === 'es' || lang === 'en')) {
      setActiveLang(lang);
      setGuiaLang(lang);
    }

    if (modal === 'cancionero') {
      setShowCancionero(true);
      const sIdx = cancion ? songs.findIndex(s => s.id.toString() === cancion) : -1;
      if (sIdx !== -1) setActiveSongIdx(sIdx);
      // Sin canto (o uno que no existe, ya cargado el libro): el índice; si aún carga, se espera
      if (sIdx !== -1) setVerIndice(false);
      else if (!cancion || cantosLibro.length) setVerIndice(true);
      setCantoPendiente(sIdx === -1 && cancion && !cantosLibro.length ? cancion : null);
    } else if (modal === 'kerigma') {
      setShowKerigma(true);
    } else if (modal === 'oraciones') {
      setShowOraciones(true);
      const isAlimentos = deck === 'alimentos';
      if (deck && (deck === 'comunidad' || deck === 'basicas' || deck === 'alimentos' || deck === 'rosario')) {
        setActiveOracionDeck(deck);
      }
      if (misterio && ['gozosos', 'dolorosos', 'gloriosos', 'luminosos'].includes(misterio)) {
        setSelectedMysteryType(misterio as any);
      } else if (deck === 'rosario') {
        // Sin misterio elegido: recalcular con la fecha actual (la pestaña pudo quedar abierta desde otro día)
        setSelectedMysteryType(getMysteryTypeForDay());
      }
      if (variante && ['mexicana', 'misionera', 'universal', 'latin'].includes(variante)) {
        setSelectedRosaryVariant(variante as any);
      }
      if (etapa) {
        const parsedEtapa = parseInt(etapa, 10);
        if (!isNaN(parsedEtapa) && parsedEtapa >= 1) {
          setActiveOracionIdx(parsedEtapa - 1);
        }
      } else if (isAlimentos || (!deck && activeOracionDeck === 'alimentos')) {
        setActiveOracionIdx(new Date().getDay());
      }
    } else if (modal === 'guia') {
      setShowGuiaMisa(true);
      if (seccion && GUIA_SECTIONS.some(s => s.id === seccion)) {
        setActiveGuiaTab(seccion as any);
      } else {
        setActiveGuiaTab('lecturas');
      }
    } else if (modal === 'guia_misa_interactiva') {
      setShowAppleMusicGuia(true);
      if (seccion) {
        const normalizada = seccion === 'rito-de-entrada' ? 'ritos-iniciales' : seccion;
        setInitialSection(normalizada);
        const idx = massResponses.findIndex(r => 
          r.title.es.toLowerCase().replace(/\s+/g, '-') === normalizada ||
          r.title.en.toLowerCase().replace(/\s+/g, '-') === normalizada
        );
        if (idx !== -1) setActiveMisaSectionIdx(idx);
      } else {
        setActiveMisaSectionIdx(1);
      }
    } else if (modal === 'biblia') {
      setShowBiblia(true);
      const libro = searchParams.get('libro');
      const cap = parseInt(searchParams.get('cap') || '1', 10);
      setBibliaLibro(libro && /^[0-9A-Z]{3}$/i.test(libro) ? libro.toUpperCase() : null);
      setBibliaCap(Number.isFinite(cap) && cap > 0 ? cap : 1);
    } else if (modal === 'estampitas') {
      setShowEstampitas(true);
      setEstampitaId(buscarEstampita(searchParams.get('santo'))?.id ?? null);
    } else if (modal === 'confesion') {
      setShowConfesion(true);
      // Enlaces viejos con ?seccion=oraciones caen en "Prepárate"
      const pasoUrl = seccion === 'oraciones' ? 'preparar' : seccion;
      setActiveConfesionTab(
        pasoUrl && (PASOS_CONFESION as readonly string[]).concat('todos').includes(pasoUrl)
          ? (pasoUrl as PasoConfesion)
          : 'preparar'
      );
    }
  }, [searchParams, songs, cantosLibro]);
  // Cancionero view states
  const [activeSongIdx, setActiveSongIdx] = useState(0);
  const [songTransition, setSongTransition] = useState<{
    prevIdx: number | null;
    action: 'next' | 'prev' | null;
    isTransitioning: boolean;
  }>({ prevIdx: null, action: null, isTransitioning: false });

  // Load active oracion index from localStorage
  useEffect(() => {
    try {
      const savedIdx = localStorage.getItem("active_oracion_index");
      if (savedIdx) {
        const idx = parseInt(savedIdx, 10);
        if (idx >= 0 && idx < oracionesComunidad.length) {
          setActiveOracionIdx(idx);
        }
      }
    } catch (e) {
      console.error("Error loading active oracion index", e);
    }
  }, []);

  // Robust mobile body scroll lock when any modal is open
  useEffect(() => {
    const isAnyModalOpen = Boolean(showCancionero || showKerigma || showOraciones || showGuiaMisa || showConfesion || showAppleMusicGuia || showBiblia);
    if (isAnyModalOpen) {
      const existingTop = document.body.style.top;
      const scrollY = existingTop ? Math.abs(parseInt(existingTop, 10)) : window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
      return () => {
        const currentTop = document.body.style.top;
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        document.body.classList.remove('modal-open');
        const restoredY = currentTop ? Math.abs(parseInt(currentTop, 10)) : scrollY;
        window.scrollTo(0, restoredY);
      };
    }
  }, [showCancionero, showKerigma, showOraciones, showGuiaMisa, showConfesion, showAppleMusicGuia, showBiblia]);

  const [isClosingModal, setIsClosingModal] = useState<string | null>(null);
  const [bounceBtn, setBounceBtn] = useState<string | null>(null);

  // Fidget-style touch and mouse tracking for active cards
  const cardTouchStartX = useRef<number | null>(null);
  const cardTouchStartY = useRef<number | null>(null);
  const cardDragIntent = useRef<'horizontal' | 'vertical' | null>(null);
  const isCardMouseDown = useRef<boolean>(false);
  const [cardDragX, setCardDragX] = useState(0);

  const handleCardTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation(); // Stop bubble to prevent sliding the bottom sheet down
    cardTouchStartX.current = e.touches[0].clientX;
    cardTouchStartY.current = e.touches[0].clientY;
    cardDragIntent.current = null;
    setCardDragX(0);
  };

  const handleCardTouchMove = (e: React.TouchEvent) => {
    if (cardTouchStartX.current === null || cardTouchStartY.current === null) return;
    
    const clientX = e.touches[0].clientX;
    const clientY = e.touches[0].clientY;
    const deltaX = clientX - cardTouchStartX.current;
    const deltaY = clientY - cardTouchStartY.current;

    if (!cardDragIntent.current) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        cardDragIntent.current = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical';
      }
    }

    if (cardDragIntent.current === 'horizontal') {
      e.stopPropagation();
      setCardDragX(deltaX);
    }
  };

  const handleCardTouchEnd = (modalType: string) => {
    if (cardTouchStartX.current === null) return;
    
    if (cardDragIntent.current !== 'vertical') {
      const thresholdX = 80; // 80px horizontal swipe threshold
      
      if (cardDragX > thresholdX) {
        // Swipe right -> previous card (infinite modulo)
        if (modalType === 'cancionero') {
          handleSongNav(activeSongIdx - 1);
        } else {
          handleOracionNav(activeOracionIdx - 1);
        }
      } else if (cardDragX < -thresholdX) {
        // Swipe left -> next card (infinite modulo)
        if (modalType === 'cancionero') {
          handleSongNav(activeSongIdx + 1);
        } else {
          handleOracionNav(activeOracionIdx + 1);
        }
      }
    }
    
    // Reset drag offsets
    setCardDragX(0);

    cardTouchStartX.current = null;
    cardTouchStartY.current = null;
    cardDragIntent.current = null;
    isCardMouseDown.current = false;
  };

  const handleCardMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left-click
    cardTouchStartX.current = e.clientX;
    cardTouchStartY.current = e.clientY;
    cardDragIntent.current = null;
    isCardMouseDown.current = true;
    setCardDragX(0);
  };

  const handleCardMouseMove = (e: React.MouseEvent) => {
    if (!isCardMouseDown.current || cardTouchStartX.current === null || cardTouchStartY.current === null) return;
    const deltaX = e.clientX - cardTouchStartX.current;
    const deltaY = e.clientY - cardTouchStartY.current;
    if (!cardDragIntent.current) {
      if (Math.abs(deltaX) > 8 || Math.abs(deltaY) > 8) {
        cardDragIntent.current = Math.abs(deltaX) > Math.abs(deltaY) ? 'horizontal' : 'vertical';
      }
    }
    if (cardDragIntent.current === 'horizontal') {
      setCardDragX(deltaX);
    }
  };

  const handleCardMouseUp = (modalType: string) => {
    if (!isCardMouseDown.current) return;
    isCardMouseDown.current = false;
    handleCardTouchEnd(modalType);
  };

  // Deck Switcher Bar Swipe Navigation
  const switcherTouchStartX = useRef<number | null>(null);
  const isSwitcherDragging = useRef<boolean>(false);

  const handleSwitcherTouchStart = (e: React.TouchEvent | React.MouseEvent) => {
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    switcherTouchStartX.current = clientX;
    isSwitcherDragging.current = true;
  };

  const handleSwitcherTouchEnd = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isSwitcherDragging.current || switcherTouchStartX.current === null) return;
    const clientX = 'changedTouches' in e ? e.changedTouches[0].clientX : ('clientX' in e ? e.clientX : null);
    if (clientX !== null) {
      const deltaX = clientX - switcherTouchStartX.current;
      if (deltaX < -35) {
        handleNextDeck();
      } else if (deltaX > 35) {
        handlePrevDeck();
      }
    }
    switcherTouchStartX.current = null;
    isSwitcherDragging.current = false;
  };

  const closeModalWithAnimation = (modalType: string) => {
    triggerHaptic('light');
    setModalUrl(null);
    setIsClosingModal(null);
    
    // Trigger the physical bounce feedback on the button that launched it
    setBounceBtn(modalType);
    setTimeout(() => {
      setBounceBtn(null);
    }, 400);
  };

  const handleOracionNav = (newIdx: number) => {
    const N = currentOracionesList.length;
    if (N <= 0) return;
    const wrappedIdx = (newIdx + N) % N;
    if (wrappedIdx === activeOracionIdx) return;

    triggerHaptic('light');
    setDecadeBeadsCount(0); // Reset beads tracker for new card

    let action: 'next' | 'prev' = 'next';
    if (newIdx < activeOracionIdx) {
      action = 'prev';
    }
    if (activeOracionIdx === 0 && wrappedIdx === N - 1) {
      action = 'prev';
    } else if (activeOracionIdx === N - 1 && wrappedIdx === 0) {
      action = 'next';
    }

    setOracionTransition({
      prevIdx: activeOracionIdx,
      action,
      isTransitioning: true
    });
    setActiveOracionIdx(wrappedIdx);
    if (activeOracionDeck === 'comunidad') {
      localStorage.setItem("active_oracion_index", String(wrappedIdx));
    }
    setModalUrl('oraciones', {
      deck: activeOracionDeck,
      misterio: activeOracionDeck === 'rosario' ? selectedMysteryType : undefined,
      variante: activeOracionDeck === 'rosario' ? selectedRosaryVariant : undefined,
      etapa: wrappedIdx + 1,
      lang: activeLang
    });

    setTimeout(() => {
      setOracionTransition({
        prevIdx: null,
        action: null,
        isTransitioning: false
      });
    }, 400);
  };



  // Flechas del teclado para avanzar entre tarjetas de oración (escritorio)
  const oracionNavRef = useRef(handleOracionNav);
  oracionNavRef.current = handleOracionNav;
  useEffect(() => {
    if (!showOraciones) return;
    const alTeclear = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.altKey || e.ctrlKey || e.metaKey || el?.closest('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') oracionNavRef.current(activeOracionIdx + 1);
      else if (e.key === 'ArrowLeft') oracionNavRef.current(activeOracionIdx - 1);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, [showOraciones, activeOracionIdx]);

  const handleSongNav = (newIdx: number) => {
    const N = songs.length;
    if (N <= 1) return;
    const wrappedIdx = (newIdx + N) % N;
    if (wrappedIdx === activeSongIdx) return;

    triggerHaptic('light');

    let action: 'next' | 'prev' = 'next';
    if (newIdx < activeSongIdx) {
      action = 'prev';
    }
    if (activeSongIdx === 0 && wrappedIdx === N - 1) {
      action = 'prev';
    } else if (activeSongIdx === N - 1 && wrappedIdx === 0) {
      action = 'next';
    }

    setSongTransition({
      prevIdx: activeSongIdx,
      action,
      isTransitioning: true
    });
    setActiveSongIdx(wrappedIdx);
    setModalUrl('cancionero', { cancion: songs[wrappedIdx].id.toString() });

    setTimeout(() => {
      setSongTransition({
        prevIdx: null,
        action: null,
        isTransitioning: false
      });
    }, 400);
  };
  const handleMisaNav = (newIdx: number) => {
    const N = massResponses.length;
    if (N <= 1) return;
    const wrappedIdx = (newIdx + N) % N;
    if (wrappedIdx === activeMisaSectionIdx) return;

    triggerHaptic('light');
    setActiveMisaSectionIdx(wrappedIdx);
    const slug = massResponses[wrappedIdx].title.es.toLowerCase().replace(/\s+/g, '-');
    setModalUrl('guia_misa_interactiva', { seccion: slug });
  };




  // Track active section during scroll
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + 200; // Offset for better intersection tracking
      const acercaEl = document.getElementById('acerca');
      const faqEl = document.getElementById('faq');

      if (faqEl && scrollPos >= faqEl.offsetTop) {
        setActiveSection('faq');
      } else if (acercaEl && scrollPos >= acercaEl.offsetTop) {
        setActiveSection('acerca');
      } else {
        setActiveSection('hero');
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToSection = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      const yOffset = -80; // height of fixed navbar
      const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
      setActiveSection(id);
    }
  };

  // Apply landing body class
  useEffect(() => {
    document.body.classList.add("landing-body");
    return () => document.body.classList.remove("landing-body");
  }, []);

  // Intersection Observer for fade-in
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) entry.target.classList.add("visible");
        });
      },
      { threshold: 0.1 }
    );
    document.querySelectorAll(".fade-in").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [events]);

  // Fetch events from public iCal feed exclusively
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        // Fetch and parse external iCal events
        let icsEvents: any[] = [];
        if (ICAL_FEED_URL) {
          icsEvents = await fetchICalFeed(ICAL_FEED_URL);
        }

        // Sort by date
        const sorted = icsEvents.sort(
          (a, b) => new Date(a.date + "T00:00:00").getTime() - new Date(b.date + "T00:00:00").getTime()
        );
        setEvents(sorted);
      } catch (err) {
        console.error("Error loading events", err);
      }
    };
    fetchEvents();
  }, []);

  // Format YYYY-MM-DD safely in local browser timezone
  const getLocalDateString = (dateObj: Date) => {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  // Group events within the current transcurring calendar week (Monday to Sunday)
  const weekEvents = useMemo(() => {
    const today = new Date();
    const todayStr = getLocalDateString(today);

    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    const tomorrowStr = getLocalDateString(tomorrow);

    // Get current calendar week end date (Sunday)
    const dayOfWeek = today.getDay();
    const daysUntilSunday = dayOfWeek === 0 ? 0 : 7 - dayOfWeek;
    const sunday = new Date();
    sunday.setDate(today.getDate() + daysUntilSunday);
    const sundayStr = getLocalDateString(sunday);

    // Events in this week interval [todayStr, sundayStr]
    const thisWeek = events.filter((e) => e.date >= todayStr && e.date <= sundayStr);

    const todayList = thisWeek.filter((e) => e.date === todayStr);
    const tomorrowList = thisWeek.filter((e) => e.date === tomorrowStr);
    const remainingList = thisWeek.filter((e) => e.date > tomorrowStr);

    const todayDay = today.getDate();
    const todayMonth = today.toLocaleDateString("es-ES", { month: "long" });
    const sundayDay = sunday.getDate();
    const sundayMonth = sunday.toLocaleDateString("es-ES", { month: "long" });
    
    const rangeStr = todayMonth === sundayMonth 
      ? `del ${todayDay} al ${sundayDay} de ${todayMonth}`
      : `del ${todayDay} de ${todayMonth} al ${sundayDay} de ${sundayMonth}`;

    return {
      today: todayList,
      tomorrow: tomorrowList,
      remaining: remainingList,
      hasAny: thisWeek.length > 0,
      rangeStr
    };
  }, [events]);

  // Derived helpers for dates
  const getDay = (d: string) => new Date(d + "T12:00:00").getDate();
  const getMonth = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString("es-ES", { month: "short" });

  const getDayOfWeek = (d: string) =>
    new Date(d + "T12:00:00").toLocaleDateString("es-ES", { weekday: "short" });

  const toggleFaq = (idx: number) => {
    setOpenFaq(openFaq === idx ? null : idx);
  };

  return (
    <>
      {/* La portada visible es PortadaBarca (src/components). Aquí solo viven los recursos en modal. */}

      {/* Cancionero Modal: índice con buscador (por sección) o un canto con anterior/siguiente */}
      <ModalPantalla
        abierto={showCancionero}
        onCerrar={() => setModalUrl(null)}
        titulo="Cancionero"
        oscuro
        className={`apple-music-mode${verIndice ? ' rc-con-indice' : ''}`}
        acciones={
          <>
            <BotonIndice
              activo={verIndice}
              controla="cancionero-indice"
              onCambiar={(v) => {
                setVerIndice(v);
                // Al cerrar el índice sin haber elegido, se queda el canto que estaba
                if (!v) setModalUrl('cancionero', { cancion: songs[activeSongIdx]?.id });
              }}
            />
            <BotonAcordes activo={verAcordes} onCambiar={cambiarAcordes} />
          </>
        }
      >
        {verIndice ? (
          <IndiceCanciones
            id="cancionero-indice"
            grupos={gruposIndice}
            actualId={searchParams.get('cancion') ? songs[activeSongIdx]?.id : undefined}
            cargando={estadoLibro === 'cargando' || estadoLibro === 'nada'}
            error={estadoLibro === 'error'}
            onReintentar={pedirLibro}
            onElegir={(id) => {
              const i = songs.findIndex((c) => c.id === id);
              if (i !== -1) setActiveSongIdx(i);
              setVerIndice(false);
              setModalUrl('cancionero', { cancion: id });
            }}
            onCerrar={() => {
              setVerIndice(false);
              setModalUrl('cancionero', { cancion: songs[activeSongIdx]?.id });
            }}
          />
        ) : cantoPendiente ? (
          <p className="rc-indice-esperando" role="status">Cargando el canto…</p>
        ) : (
        <AppleMusicLyrics
          sinCerrar
          title={songs[activeSongIdx]?.title || "Cancionero"}
          subtitle={[
            songs[activeSongIdx]?.artist ? `de ${songs[activeSongIdx].artist}` : nombreSeccion(songs[activeSongIdx]?.seccion),
            songs[activeSongIdx]?.codigo,
            `${activeSongIdx + 1} de ${songs.length}`,
          ].filter(Boolean).join(' · ')}
          onClose={() => setModalUrl(null)}
          onPrev={() => handleSongNav(activeSongIdx - 1)}
          onNext={() => handleSongNav(activeSongIdx + 1)}
          notacionAcordes={verAcordes ? notacion : null}
          antes={verAcordes && songs[activeSongIdx] ? (
            <PanelAcordes
              acordes={acordesDe(songs[activeSongIdx].lyrics)}
              nota={songs[activeSongIdx].nota}
              notacion={notacion}
              onNotacion={cambiarNotacion}
            />
          ) : undefined}
          lines={(songs[activeSongIdx]?.lyrics.split('\n') || [])
            .filter((l) => verAcordes || !soloAcordes(l)) // la introducción (solo acordes) no se ve sin acordes
            // "Coro:", "Mujeres:", "Hombres:"… en su propio renglón se ven como el título de esa parte
            .map(l => {
              const parte = /^(coro|mujeres|hombres|todos|solista):?$/i.exec(quitarAcordes(l).trim());
              return parte
                ? { text: `---SECTION---${parte[1][0].toUpperCase()}${parte[1].slice(1).toLowerCase()}` }
                : { text: l, isLeft: true };
            })}
        />
        )}
      </ModalPantalla>

      {/* Kerigma Modal */}
      <ModalPantalla
        abierto={showKerigma}
        onCerrar={() => setModalUrl(null)}
        titulo="Kerigma"
        oscuro
        className="apple-music-mode"
      >
        <AppleMusicLyrics
          sinCerrar
          title="Kerigma"
          subtitle={`${KERIGMA_SECTIONS[activeKerigmaIdx]?.title || ""} (${activeKerigmaIdx + 1} de ${KERIGMA_SECTIONS.length})`}
          onClose={() => setModalUrl(null)}
          onPrev={() => handleKerigmaNav(activeKerigmaIdx - 1)}
          onNext={() => handleKerigmaNav(activeKerigmaIdx + 1)}
          lines={
            KERIGMA_SECTIONS[activeKerigmaIdx]
              ? [
                  { text: `---SECTION---${KERIGMA_SECTIONS[activeKerigmaIdx].title}` },
                  ...KERIGMA_SECTIONS[activeKerigmaIdx].lines
                ]
              : []
          }
        />
      </ModalPantalla>

      {/* Oraciones Modal (mazos de oraciones y Santo Rosario) */}
      <ModalPantalla
        abierto={showOraciones}
        cerrando={isClosingModal === 'oraciones'}
        onCerrar={() => closeModalWithAnimation('oraciones')}
        titulo={activeOracionDeck === 'rosario' ? (activeLang === 'en' ? 'Holy Rosary' : 'Santo Rosario') : (activeLang === 'en' ? 'Prayers' : 'Oraciones')}
        subtitulo={activeOracionDeck === 'rosario'
          ? `${activeLang === 'en' ? MISTERIOS_DATA[selectedMysteryType].nameEn : MISTERIOS_DATA[selectedMysteryType].name} · ${nombreTradicion(selectedRosaryVariant, activeLang)}`
          : undefined}
        className="deck-modal-layout"
        presentar={modoPresentar && activeOracionDeck === 'rosario'}
        acciones={
          <>
          {activeOracionDeck === 'rosario' && (
            <BotonPresentar activo={modoPresentar} onCambiar={cambiarPresentar} idioma={activeLang} />
          )}
          <BotonIdioma
            idioma={activeLang}
            onCambiar={() => {
              const nextLang = activeLang === 'es' ? 'en' : 'es';
              setActiveLang(nextLang);
              setGuiaLang(nextLang);
              triggerHaptic('light');
              setModalUrl('oraciones', {
                deck: activeOracionDeck,
                misterio: activeOracionDeck === 'rosario' ? selectedMysteryType : undefined,
                variante: activeOracionDeck === 'rosario' ? selectedRosaryVariant : undefined,
                etapa: activeOracionIdx + 1,
                lang: nextLang
              });
            }}
          />
          </>
        }
      >
        <div className="rc-flujo rc-oraciones">
          <div className="rc-flujo-cabeza">
            <Segmentado
              ariaLabel={activeLang === 'en' ? 'Prayer decks' : 'Mazos de oraciones'}
              desplazable
              valor={activeOracionDeck}
              onCambiar={handleSwitchOracionDeck}
              opciones={[
                { id: 'comunidad', etiqueta: activeLang === 'en' ? 'Community' : 'Comunidad', ariaLabel: activeLang === 'en' ? 'Community prayers' : 'Oraciones de la comunidad' },
                { id: 'basicas', etiqueta: activeLang === 'en' ? 'Basics' : 'Básicas', ariaLabel: activeLang === 'en' ? 'Basic prayers' : 'Oraciones básicas' },
                { id: 'alimentos', etiqueta: activeLang === 'en' ? 'Meals' : 'Alimentos', ariaLabel: activeLang === 'en' ? 'Meal prayers' : 'Bendición de los alimentos' },
                { id: 'rosario', etiqueta: activeLang === 'en' ? 'Rosary' : 'Rosario', ariaLabel: activeLang === 'en' ? 'Holy Rosary' : 'Santo Rosario' },
              ]}
            />
            {activeOracionDeck === 'rosario' && faseRosario && !currentOracionesList[activeOracionIdx]?.isConfigCard && (
              <Segmentado
                className="rc-seg--fases"
                ariaLabel={activeLang === 'en' ? 'Part of the Rosary' : 'Parte del Rosario'}
                valor={faseRosario}
                onCambiar={(fase) => {
                  const destino = fase === 'opening' ? 0 : currentOracionesList.findIndex(c => c.subDeck === fase);
                  if (destino >= 0) handleOracionNav(destino);
                }}
                opciones={[
                  { id: 'opening', etiqueta: activeLang === 'en' ? 'Opening' : 'Inicio' },
                  { id: 'mysteries', etiqueta: activeLang === 'en' ? 'Mysteries' : 'Misterios' },
                  { id: 'concluding', etiqueta: activeLang === 'en' ? 'Closing' : 'Final' },
                ]}
              />
            )}
          </div>

          <div className="recursos-modal-body rc-oraciones-cuerpo">
            <div className="stacked-deck-container">
              {currentOracionesList.map((oracion, idx) => {
                let cardClass = "stacked-card rc-carta";
                const { prevIdx, action, isTransitioning } = oracionTransition;
                const N = currentOracionesList.length;
                const diff = (idx - activeOracionIdx + N) % N;

                if (isTransitioning && idx === prevIdx) {
                  cardClass += action === 'next' ? ' swiped-left' : ' swiped-right';
                } else if (diff === 0) {
                  cardClass += " active";
                } else if (diff === 1) {
                  cardClass += " next";
                } else if (diff === 2) {
                  cardClass += " next-behind";
                } else {
                  cardClass += " far-behind";
                }

                const isActive = diff === 0 && !isTransitioning;
                const dragStyle: React.CSSProperties | undefined = isActive && cardDragX !== 0
                  ? { transform: `translate3d(${cardDragX}px, 0, 0) rotate(${cardDragX * 0.04}deg) scale(1)`, transition: 'none' }
                  : undefined;
                const enIngles = activeLang === 'en';

                return (
                  <div
                    key={oracion.id || idx}
                    className={cardClass + (isActive && cardDragX !== 0 ? ' arrastrando' : '')}
                    style={dragStyle}
                    aria-hidden={diff !== 0}
                    inert={diff !== 0}
                    onTouchStart={isActive ? handleCardTouchStart : undefined}
                    onTouchMove={isActive ? handleCardTouchMove : undefined}
                    onTouchEnd={isActive ? () => handleCardTouchEnd('oraciones') : undefined}
                    onTouchCancel={isActive ? () => handleCardTouchEnd('oraciones') : undefined}
                    onMouseDown={isActive ? handleCardMouseDown : undefined}
                    onMouseMove={isActive ? handleCardMouseMove : undefined}
                    onMouseUp={isActive ? () => handleCardMouseUp('oraciones') : undefined}
                    onMouseLeave={isActive ? () => handleCardMouseUp('oraciones') : undefined}
                  >
                    {oracion.isConfigCard ? (
                      <RosarioInicio
                        idioma={activeLang}
                        misterio={selectedMysteryType}
                        misterioDeHoy={getMysteryTypeForDay()}
                        variante={selectedRosaryVariant}
                        onMisterio={handleSwitchMystery}
                        onVariante={handleSwitchRosaryVariant}
                        onComenzar={() => {
                          triggerHaptic('medium');
                          handleOracionNav(1);
                        }}
                      />
                    ) : oracion.isMysteryCard ? (
                      <RosarioMisterio
                        oracion={oracion}
                        idioma={activeLang}
                        nombreMisterios={enIngles ? MISTERIOS_DATA[selectedMysteryType].nameEn : MISTERIOS_DATA[selectedMysteryType].name}
                        abiertos={openRepeatsState}
                        onAlternar={(clave, abierto) => setOpenRepeatsState(prev => ({ ...prev, [clave]: abierto }))}
                      />
                    ) : (
                      <article className="rc-carta-oracion">
                        <header>
                          {oracion.subtitle && (
                            <p className="rc-antetitulo">{enIngles && oracion.subtitleEn ? oracion.subtitleEn : oracion.subtitle}</p>
                          )}
                          <h3 className="rc-carta-titulo">{oracion.titleEn && enIngles ? oracion.titleEn : oracion.title}</h3>
                        </header>
                        {oracion.isRosaryGuide && <RosaryVisualDiagram />}
                        <div className="rc-oracion oracion-card-body-text">
                          {/* Un párrafo por bloque: en columnas (modo presentación) no quedan renglones en blanco arriba */}
                          {(oracion.textEn && enIngles ? oracion.textEn : oracion.text)
                            .split(/\n\s*\n/)
                            .map((parrafo, i) => <p key={i}>{parrafo.trim()}</p>)}
                        </div>
                      </article>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {activeOracionDeck === 'rosario' && currentOracionesList[activeOracionIdx]?.isMysteryCard && (
            <ContadorDecena cuenta={decadeBeadsCount} onContar={handleIncrementDecadeCounter} idioma={activeLang} />
          )}

          <NavegadorPasos
            ciclico
            indice={activeOracionIdx}
            total={currentOracionesList.length}
            onAnterior={() => handleOracionNav(activeOracionIdx - 1)}
            onSiguiente={() => handleOracionNav(activeOracionIdx + 1)}
            textos={activeLang === 'en' ? { anterior: 'Previous', siguiente: 'Next', de: 'of' } : { anterior: 'Anterior', siguiente: 'Siguiente', de: 'de' }}
            ariaLabel={activeLang === 'en' ? 'Move through the prayers' : 'Avanzar entre las oraciones'}
          />
        </div>
      </ModalPantalla>

      {/* Guia de Misa Modal */}
      <ModalPantalla
        abierto={showGuiaMisa}
        cerrando={isClosingModal === 'guia'}
        onCerrar={() => closeModalWithAnimation('guia')}
        titulo={guiaLang === 'en' ? 'Daily readings' : 'Lecturas del día'}
        subtitulo={dailyReadings?.liturgicalDay}
        presentar={modoPresentar}
        acciones={
          <>
          <BotonPresentar activo={modoPresentar} onCambiar={cambiarPresentar} idioma={guiaLang} />
          <BotonIdioma
            idioma={guiaLang}
            onCambiar={() => {
              const nextLang = guiaLang === 'es' ? 'en' : 'es';
              setGuiaLang(nextLang);
              triggerHaptic('light');
              setModalUrl('guia', { lang: nextLang });
            }}
          />
          </>
        }
      >
        <div className="recursos-modal-body rc-lecturas">
          {/* Lecturas del Día (en vivo) */}
          {activeGuiaTab === 'lecturas' && (
            <div className="rc-contenido">
              <Encabezado
                antetitulo={guiaLang === 'en' ? 'Liturgy of the Word' : 'Liturgia de la Palabra'}
                titulo={dailyReadings?.liturgicalDay || (guiaLang === 'en' ? 'Today’s readings' : 'Lecturas de hoy')}
                extra={
                  <Boton
                    variante="linea"
                    chico
                    onClick={() => fetchDailyReadings(true)}
                    disabled={isLoadingReadings}
                    icono={<IconoActualizar className={isLoadingReadings ? 'rc-girando' : undefined} />}
                    title={guiaLang === 'en' ? 'Reload today’s readings' : 'Actualizar lecturas de hoy'}
                  >
                    {isLoadingReadings ? (guiaLang === 'en' ? 'Loading…' : 'Cargando…') : (guiaLang === 'en' ? 'Refresh' : 'Actualizar')}
                  </Boton>
                }
              >
                {(dailyReadings?.saint || dailyReadings?.isFallback || dailyReadings?.liturgicalSeason) && (
                  <p className="rc-fila-etiquetas">
                    {dailyReadings?.liturgicalSeason && (
                      <Etiqueta tono="oro">
                        {dailyReadings.liturgicalSeason}
                        {dailyReadings.liturgicalColor ? ` · ${guiaLang === 'en' ? 'color' : 'color'} ${dailyReadings.liturgicalColor}` : ''}
                      </Etiqueta>
                    )}
                    {dailyReadings?.saint && <Etiqueta tono="oro" icono={<IconoCruz tam={14} />}>{dailyReadings.saint}</Etiqueta>}
                    {dailyReadings?.isFallback && <Etiqueta>{guiaLang === 'en' ? 'Common liturgy · offline' : 'Liturgia común · sin conexión'}</Etiqueta>}
                  </p>
                )}
              </Encabezado>

              {isLoadingReadings && !dailyReadings ? (
                <p className="rc-cargando" role="status">
                  {guiaLang === 'en' ? 'Loading today’s Liturgy of the Word…' : 'Cargando la Liturgia de la Palabra de hoy…'}
                </p>
              ) : (
                <PorPartes presentar={modoPresentar} indice={lecturaIdx} onIndice={setLecturaIdx} idioma={guiaLang}>
                  <Tarjeta
                    antetitulo={guiaLang === 'en' ? 'First reading' : 'Primera lectura'}
                    titulo={dailyReadings?.firstReading?.citation || (guiaLang === 'en' ? 'First reading' : 'Primera lectura')}
                    pie={<>{guiaLang === 'en' ? 'The word of the Lord.' : 'Palabra de Dios.'} <strong>{guiaLang === 'en' ? 'Thanks be to God.' : 'Te alabamos, Señor.'}</strong></>}
                  >
                    <Pasaje versos={dailyReadings?.firstReading?.verses} texto={dailyReadings?.firstReading?.text} vacio={sinTexto(guiaLang)} />
                  </Tarjeta>

                  <Tarjeta
                    antetitulo={guiaLang === 'en' ? 'Responsorial psalm' : 'Salmo responsorial'}
                    titulo={dailyReadings?.psalm?.citation || (guiaLang === 'en' ? 'Psalm' : 'Salmo')}
                  >
                    {dailyReadings?.psalm?.response && (
                      <p className="rc-respuesta"><strong>R.</strong> {dailyReadings.psalm.response}</p>
                    )}
                    <Pasaje versos={dailyReadings?.psalm?.verses} texto={dailyReadings?.psalm?.text} vacio={sinTexto(guiaLang)} />
                  </Tarjeta>

                  {dailyReadings?.secondReading && (
                    <Tarjeta
                      antetitulo={guiaLang === 'en' ? 'Second reading' : 'Segunda lectura'}
                      titulo={dailyReadings.secondReading.citation}
                      pie={<>{guiaLang === 'en' ? 'The word of the Lord.' : 'Palabra de Dios.'} <strong>{guiaLang === 'en' ? 'Thanks be to God.' : 'Te alabamos, Señor.'}</strong></>}
                    >
                      <Pasaje versos={dailyReadings.secondReading.verses} texto={dailyReadings.secondReading.text} vacio={sinTexto(guiaLang)} />
                    </Tarjeta>
                  )}

                  {dailyReadings?.alleluia && (
                    <Tarjeta
                      tono="triplay"
                      antetitulo={guiaLang === 'en' ? 'Gospel acclamation' : 'Aclamación del Evangelio'}
                      titulo={dailyReadings.alleluia.citation || (guiaLang === 'en' ? 'Alleluia' : 'Aleluya')}
                    >
                      <p className="rc-respuesta">{dailyReadings.alleluia.acclamation}</p>
                      {dailyReadings.alleluia.verse && <p className="rc-lectura rc-cursiva">«{dailyReadings.alleluia.verse}»</p>}
                    </Tarjeta>
                  )}

                  <Tarjeta
                    tono="destacada"
                    antetitulo={<><IconoCruz tam={13} /> {guiaLang === 'en' ? 'Holy Gospel' : 'Santo Evangelio'}</>}
                    titulo={dailyReadings?.gospel?.citation || (guiaLang === 'en' ? 'Gospel' : 'Evangelio')}
                    pie={<>{guiaLang === 'en' ? 'The Gospel of the Lord.' : 'Palabra del Señor.'} <strong>{guiaLang === 'en' ? 'Praise to you, Lord Jesus Christ.' : 'Gloria a ti, Señor Jesús.'}</strong></>}
                  >
                    <Pasaje versos={dailyReadings?.gospel?.verses} texto={dailyReadings?.gospel?.text} vacio={sinTexto(guiaLang)} />
                  </Tarjeta>

                  {dailyReadings?.bible && (
                    <p className="rc-texto-suave rc-fuente-biblia">
                      {guiaLang === 'en' ? 'Bible text: ' : 'Texto bíblico: '}
                      <a href={dailyReadings.bible.url} target="_blank" rel="noopener noreferrer">{dailyReadings.bible.name}</a>
                      {guiaLang === 'en' ? ' (public domain).' : ' (dominio público).'}
                    </p>
                  )}

                  {dailyReadings?.meditation && (
                    <Tarjeta
                      tono="triplay"
                      antetitulo={guiaLang === 'en' ? 'Homily & reflection' : 'Homilía y reflexión'}
                      titulo={dailyReadings.meditation.title || dailyReadings.meditation.author}
                      pie={<><strong>{dailyReadings.meditation.author}</strong>{dailyReadings.meditation.source ? ` · ${dailyReadings.meditation.source}` : ''}</>}
                    >
                      {dailyReadings.meditation.text.split(/\n\s*\n+/).map((p, idx) => (
                        <p key={idx} className="rc-lectura">{p.trim()}</p>
                      ))}
                    </Tarjeta>
                  )}
                </PorPartes>
              )}
            </div>
          )}
        </div>
      </ModalPantalla>

      {/* Biblia católica abierta */}
      <ModalPantalla
        abierto={showBiblia}
        cerrando={isClosingModal === 'biblia'}
        onCerrar={() => closeModalWithAnimation('biblia')}
        titulo={guiaLang === 'en' ? 'Bible' : 'Biblia'}
        acciones={
          <BotonIdioma
            idioma={guiaLang}
            onCambiar={() => {
              const nextLang = guiaLang === 'es' ? 'en' : 'es';
              setGuiaLang(nextLang);
              triggerHaptic('light');
              setModalUrl('biblia', { lang: nextLang, libro: bibliaLibro, cap: bibliaLibro ? bibliaCap : null });
            }}
          />
        }
      >
        <div className="recursos-modal-body">
          <Biblia
            idioma={guiaLang}
            libro={bibliaLibro}
            cap={bibliaCap}
            onIr={(libro, cap) => {
              triggerHaptic('light');
              setModalUrl('biblia', { libro, cap: libro ? cap || 1 : null, lang: guiaLang === 'en' ? 'en' : null });
              document.querySelector('.modal-pantalla-cuerpo')?.scrollTo({ top: 0 });
            }}
          />
        </div>
      </ModalPantalla>

      {/* Estampitas de santos y vírgenes */}
      <ModalPantalla
        abierto={showEstampitas}
        cerrando={isClosingModal === 'estampitas'}
        onCerrar={() => closeModalWithAnimation('estampitas')}
        titulo="Estampitas"
        subtitulo={buscarEstampita(estampitaId)?.nombre ?? 'Santos y vírgenes'}
        acciones={estampitaAbierta && giroscopio.disponible ? <BotonGiroscopio giroscopio={giroscopio} /> : undefined}
      >
        <Estampitas
          santoId={estampitaId}
          onAbrir={(id) => {
            triggerHaptic('light');
            setModalUrl('estampitas', { santo: id });
          }}
          onAbrirBiblia={(libro, cap) => {
            triggerHaptic('light');
            setModalUrl('biblia', { libro, cap });
          }}
          giroscopio={giroscopio}
        />
      </ModalPantalla>

      {/* Guía de Confesión Modal */}
      <ModalPantalla
        abierto={showConfesion}
        cerrando={isClosingModal === 'confesion'}
        onCerrar={() => closeModalWithAnimation('confesion')}
        titulo={activeLang === 'en' ? 'Confession guide' : 'Guía de confesión'}
        className="confesion-modal-layout"
        acciones={
          <BotonIdioma
            idioma={activeLang}
            onCambiar={() => {
              const nextLang = activeLang === 'es' ? 'en' : 'es';
              setActiveLang(nextLang);
              setGuiaLang(nextLang);
              triggerHaptic('light');
              setModalUrl('confesion', { seccion: activeConfesionTab, lang: nextLang });
            }}
          />
        }
      >
        <GuiaConfesion
          idioma={activeLang}
          paso={activeConfesionTab}
          onCambiarPaso={handleCambiarPasoConfesion}
        />
      </ModalPantalla>

      {/* Guia de Misa Apple Music Style */}
      <ModalPantalla
        abierto={showAppleMusicGuia}
        onCerrar={() => setModalUrl(null)}
        titulo="Seguir la misa"
        oscuro
        className="apple-music-mode"
      >
        <AppleMusicLyrics
          sinCerrar
          title="Seguir Misa"
          subtitle={`${massResponses[activeMisaSectionIdx].title[guiaLang]} (${activeMisaSectionIdx + 1} de ${massResponses.length})${dailyReadings?.isFallback && activeMisaSectionIdx === 1 ? (guiaLang === 'en' ? ' • Offline Mode' : ' • Modo sin conexión') : ''}`}
          langToggle={
            <BotonIdioma
              className="rc-idioma--oscuro"
              idioma={guiaLang}
              onCambiar={(e) => { e.stopPropagation(); setGuiaLang(l => l === 'es' ? 'en' : 'es'); }}
            />
          }
          onClose={() => setModalUrl(null)}
          onPrev={() => handleMisaNav(activeMisaSectionIdx - 1)}
          onNext={() => handleMisaNav(activeMisaSectionIdx + 1)}
          onSectionChange={(sectionName) => setModalUrl('guia_misa_interactiva', { seccion: sectionName.toLowerCase().replace(/\s+/g, '-') })}
          initialSection={initialSection}
          lines={getCanonicalMassLines(activeMisaSectionIdx, dailyReadings, guiaLang)}
        />
      </ModalPantalla>

    </>
  );
}
