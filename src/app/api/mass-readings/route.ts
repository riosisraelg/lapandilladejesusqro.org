import { NextResponse } from 'next/server';
import * as fs from 'fs';
import * as path from 'path';
import { pasaje, versionBiblia, type Verso } from '../../../lib/biblia';
import { leerCita, escribirCita, type Idioma } from '../../../lib/citas';
import { USCCB, createNodeHttpClient, SectionType, type Mass } from 'catholic-mass-readings';
import {
  USCCBSpanish,
  createNodeHttpClient as createSpanishHttpClient,
  SectionType as SpanishSectionType,
  type SerializedMass,
  type SerializedSection,
  getFirstReading,
  getResponsorialPsalm,
  getAlleluia,
  getGospel,
  extractPsalmResponse,
} from 'spanish-mass-readings';

export interface LiturgicalReadingSection {
  citation: string;
  shortCitation?: string;
  text: string;
  /** Versículos con número (fuente: Biblia católica abierta) */
  verses?: Verso[];
}

export interface LiturgicalPsalmSection extends LiturgicalReadingSection {
  response: string;
  stanzas?: string[];
}

export interface LiturgicalAlleluiaSection {
  citation?: string;
  acclamation: string;
  verse: string;
}

export interface LiturgicalMeditationSection {
  author: string;
  title?: string;
  source?: string;
  text: string;
}

export interface MassReadingsResponse {
  date: string; // Normalised 'YYYYMMDD' or 'YYYY-MM-DD'
  liturgicalDay: string; // e.g. "Thursday of the Twenty-third Week in Ordinary Time"
  saint?: string; // Daily saint commemoration
  saints?: string[]; // List of daily saints and virgins (santoral)
  firstReading: LiturgicalReadingSection;
  psalm: LiturgicalPsalmSection;
  secondReading?: LiturgicalReadingSection; // Omitted on weekdays, present on Sundays/Solemnities
  alleluia: LiturgicalAlleluiaSection;
  gospel: LiturgicalReadingSection;
  meditation?: LiturgicalMeditationSection;
  liturgicalColor?: string; // morado, blanco, verde, rojo, rosa
  liturgicalSeason?: string; // Adviento, Navidad, Cuaresma…
  liturgicalRank?: number; // Grade from Roman Calendar (0–7)
  bible?: { name: string; license: string; url: string }; // Biblia de la que sale el texto
  isFallback?: boolean; // True if served from embedded fallback
  source?: string; // 'spanish-mass-readings' | 'catholic-mass-readings' | 'dual-scraper' | 'fallback'
  language?: 'es' | 'en' | 'bilingual';
  readings?: {
    es: MassReadingsResponse;
    en: MassReadingsResponse;
  };
}

// Fallback readings when network is unavailable or upstream feed fails
const FALLBACK_READINGS: MassReadingsResponse = {
  date: '20260827',
  liturgicalDay: 'Liturgia Cotidiana de la Palabra',
  saint: 'Santos del Día',
  language: 'es',
  firstReading: {
    citation: 'Lectura de la Carta del apóstol San Pablo a los Efesios (4, 1-6)',
    shortCitation: 'Ef 4, 1-6',
    text: 'Hermanos: Yo, el prisionero por el Señor, les ruego que caminen como es digno de la vocación a la que han sido llamados, con toda humildad y mansedumbre, con paciencia, sobrellevándose mutuamente con amor, esforzándose por conservar la unidad del Espíritu con el vínculo de la paz. Un solo Cuerpo y un solo Espíritu, como una sola es la esperanza de la vocación a la que han sido llamados. Un solo Señor, una sola fe, un solo bautismo, un solo Dios y Padre de todos, que está sobre todos, actúa por medio de todos y reside en todos.'
  },
  psalm: {
    citation: 'Salmo 23 (22), 1-3a. 3b-4. 5. 6',
    shortCitation: 'Sal 23',
    response: 'El Señor es mi pastor, nada me falta.',
    text: `El Señor es mi pastor, nada me falta:
en verdes praderas me hace reposar,
hacia aguas tranquilas me guía
y conforta mi alma.

Me conduce por senderos justos,
por el honor de su nombre.
Aunque camine por cañadas oscuras,
nada temo, porque tú vas conmigo:
tu vara y tu cayado me sosiegan.

Preparas una mesa ante mí,
frente a mis enemigos;
unges con óleo mi cabeza,
mi copa rebosa.

Tu bondad y tu misericordia me acompañan
todos los días de mi vida,
y habitaré en la casa del Señor
por años sin fin.`,
    stanzas: [
      `El Señor es mi pastor, nada me falta:
en verdes praderas me hace reposar,
hacia aguas tranquilas me guía
y conforta mi alma.`,
      `Me conduce por senderos justos,
por el honor de su nombre.
Aunque camine por cañadas oscuras,
nada temo, porque tú vas conmigo:
tu vara y tu cayado me sosiegan.`,
      `Preparas una mesa ante mí,
frente a mis enemigos;
unges con óleo mi cabeza,
mi copa rebosa.`,
      `Tu bondad y tu misericordia me acompañan
todos los días de mi vida,
y habitaré en la casa del Señor
por años sin fin.`
    ]
  },
  alleluia: {
    citation: 'Jn 6, 63c. 68c',
    acclamation: '¡Aleluya, aleluya!',
    verse: 'Tus palabras, Señor, son espíritu y vida; tú tienes palabras de vida eterna.'
  },
  gospel: {
    citation: 'Lectura del santo Evangelio según San Juan (14, 1-6)',
    shortCitation: 'Jn 14, 1-6',
    text: `En aquel tiempo, dijo Jesús a sus discípulos: «No se turbe su corazón. Crean en Dios y crean también en mí. En la casa de mi Padre hay muchas moradas; si no fuera así, se lo habría dicho, porque voy a prepararles un lugar. Y cuando haya ido y les haya preparado un lugar, volveré y los llevaré conmigo, para que donde estoy yo, estén también ustedes. Y a donde yo voy, ya saben el camino».

Tomás le dice: «Señor, no sabemos a dónde vas, ¿cómo podemos saber el camino?».

Jesús le responde: «Yo soy el Camino, la Verdad y la Vida. Nadie va al Padre sino por mí».`
  },
  meditation: {
    author: 'San Agustín de Hipona',
    text: 'Cristo es nuestro camino porque con su encarnación y vida nos mostró el sendero hacia la salvación. Es la verdad que ilumina nuestra inteligencia y la vida que sacia la sed inextinguible de nuestra alma.'
  },
  isFallback: true,
  source: 'fallback'
};

const FALLBACK_READINGS_EN: MassReadingsResponse = {
  date: '20260827',
  liturgicalDay: 'Daily Liturgy of the Word',
  saint: 'Saints of the Day',
  language: 'en',
  firstReading: {
    citation: 'Reading from the Letter of Saint Paul to the Ephesians (4:1-6)',
    shortCitation: 'Eph 4:1-6',
    text: 'Brothers and sisters: I, a prisoner for the Lord, urge you to live in a manner worthy of the call you have received, with all humility and gentleness, with patience, bearing with one another through love, striving to preserve the unity of the spirit through the bond of peace: one Body and one Spirit, as you were also called to the one hope of your call; one Lord, one faith, one baptism; one God and Father of all, who is over all and through all and in all.'
  },
  psalm: {
    citation: 'Psalm 24:1-2, 3-4ab, 5-6',
    shortCitation: 'Ps 24',
    response: 'The Lord is my shepherd; there is nothing I shall want.',
    text: `The LORD's are the earth and its fullness;
the world and those who dwell in it.
For he founded it upon the seas
and established it upon the rivers.

Who can ascend the mountain of the LORD?
or who may stand in his holy place?
One whose hands are sinless, whose heart is clean,
who desires not what is vain.

He shall receive a blessing from the LORD,
a reward from God his savior.
Such is the race that seeks for him,
that seeks the face of the God of Jacob.`,
    stanzas: [
      `The LORD's are the earth and its fullness;\nthe world and those who dwell in it.\nFor he founded it upon the seas\nand established it upon the rivers.`,
      `Who can ascend the mountain of the LORD?\nor who may stand in his holy place?\nOne whose hands are sinless, whose heart is clean,\nwho desires not what is vain.`,
      `He shall receive a blessing from the LORD,\na reward from God his savior.\nSuch is the race that seeks for him,\nthat seeks the face of the God of Jacob.`
    ]
  },
  alleluia: {
    citation: 'Jn 6:63c, 68c',
    acclamation: 'Alleluia, alleluia!',
    verse: 'Your words, Lord, are Spirit and life; you have the words of everlasting life.'
  },
  gospel: {
    citation: 'Reading from the holy Gospel according to John (14:1-6)',
    shortCitation: 'Jn 14:1-6',
    text: `Jesus said to his disciples: "Do not let your hearts be troubled. You have faith in God; have faith also in me. In my Father's house there are many dwelling places. If there were not, would I have told you that I am going to prepare a place for you? And if I go and prepare a place for you, I will come back again and take you to myself, so that where I am you also may be. Where I am going you know the way."

Thomas said to him, "Master, we do not know where you are going; how can we know the way?"

Jesus said to him, "I am the way and the truth and the life. No one comes to the Father except through me."`
  },
  meditation: {
    author: 'Saint Augustine of Hippo',
    text: 'Christ is our way because through His incarnation and life He showed us the path to salvation.'
  },
  isFallback: true,
  source: 'fallback'
};

/**
 * Parses Psalm text into antiphon response and verse stanzas
 */
function parsePsalmFromReading(readingText: string, citation: string, shortCitation?: string): LiturgicalPsalmSection {
  if (!readingText || !readingText.trim()) {
    return {
      citation: citation || 'Responsorial Psalm',
      shortCitation: shortCitation || citation,
      response: '',
      text: '',
      stanzas: []
    };
  }

  const responsePrefixRegex = /^R\.\s*(?:\([^\)]+\)\s*)?/i;
  const paragraphs = readingText.split(/\n\s*\n+/).map(p => p.trim()).filter(Boolean);

  let response = '';
  const stanzas: string[] = [];
  let currentStanzaLines: string[] = [];

  for (const p of paragraphs) {
    if (responsePrefixRegex.test(p)) {
      if (!response) {
        response = p.replace(responsePrefixRegex, '').trim();
      }
      if (currentStanzaLines.length > 0) {
        stanzas.push(currentStanzaLines.join('\n\n'));
        currentStanzaLines = [];
      }
    } else {
      currentStanzaLines.push(p);
    }
  }

  if (currentStanzaLines.length > 0) {
    stanzas.push(currentStanzaLines.join('\n\n'));
  }

  if (!response && paragraphs.length > 0) {
    response = paragraphs[0].replace(/^R\.\s*/i, '').trim();
    if (stanzas.length === 0 && paragraphs.length > 1) {
      stanzas.push(...paragraphs.slice(1));
    }
  }

  return {
    citation: citation || 'Responsorial Psalm',
    shortCitation: shortCitation || citation,
    response,
    text: stanzas.join('\n\n') || readingText,
    stanzas: stanzas.length > 0 ? stanzas : [readingText],
  };
}

/**
 * Parses Alleluia section into acclamation and lectionary verse
 */
function parseAlleluiaFromReading(readingText: string, citation?: string): LiturgicalAlleluiaSection {
  if (!readingText || !readingText.trim()) {
    return { citation, acclamation: 'Alleluia, alleluia!', verse: '' };
  }

  const paragraphs = readingText.split(/\n\s*\n+/).map(p => p.trim()).filter(Boolean);
  const rAlleluiaRegex = /^R\.\s*(?:alleluia|aleluya)/i;
  let acclamation = 'Alleluia, alleluia!';
  const verseParas: string[] = [];

  for (const para of paragraphs) {
    if (rAlleluiaRegex.test(para)) {
      acclamation = para.replace(/^R\.\s*/i, '').trim();
      if (!acclamation.endsWith('!') && !acclamation.endsWith('.')) {
        acclamation += '!';
      }
    } else {
      verseParas.push(para);
    }
  }

  return {
    citation,
    acclamation,
    verse: verseParas.join('\n\n') || readingText,
  };
}

/**
 * Maps USCCB Mass domain object from catholic-mass-readings to MassReadingsResponse
 */
function mapUsccbMassToResponse(mass: Mass, requestedDateStr: string): MassReadingsResponse {
  const sections = mass.sections || [];

  // First Reading
  const r1Sec = sections.find(s =>
    s.type === SectionType.READING &&
    (s.header.toLowerCase().includes('1') || !s.header.toLowerCase().includes('2'))
  ) || sections.find(s => s.type === SectionType.READING);
  const r1 = r1Sec?.readings[0];
  const r1Citation = r1?.verses?.map(v => v.text).join(', ') || r1Sec?.header || 'Reading 1';

  // Responsorial Psalm
  const psalmSec = sections.find(s => s.type === SectionType.PSALM);
  const psalmReading = psalmSec?.readings[0];
  const psalmCitation = psalmReading?.verses?.map(v => v.text).join(', ') || psalmSec?.header || 'Responsorial Psalm';
  const psalm = parsePsalmFromReading(psalmReading?.text || '', psalmCitation);

  // Second Reading (Sundays / Solemnities)
  const r2Sec = sections.find(s =>
    s.type === SectionType.READING &&
    (s.header.toLowerCase().includes('2') || s.header.toLowerCase().includes('second'))
  );
  let secondReading: LiturgicalReadingSection | undefined = undefined;
  if (r2Sec && r2Sec.readings && r2Sec.readings[0]?.text) {
    const r2 = r2Sec.readings[0];
    const r2Citation = r2.verses?.map(v => v.text).join(', ') || r2Sec.header || 'Reading 2';
    secondReading = { citation: r2Citation, shortCitation: r2Citation, text: r2.text };
  }

  // Alleluia
  const alleluiaSec = sections.find(s => s.type === SectionType.ALLELUIA);
  const alleluiaReading = alleluiaSec?.readings[0];
  const alleluiaCitation = alleluiaReading?.verses?.map(v => v.text).join(', ') || undefined;
  const alleluia = parseAlleluiaFromReading(alleluiaReading?.text || '', alleluiaCitation);

  // Gospel
  const gospelSec = sections.find(s => s.type === SectionType.GOSPEL);
  const gospelReading = gospelSec?.readings[0];
  const gospelCitation = gospelReading?.verses?.map(v => v.text).join(', ') || gospelSec?.header || 'Gospel';

  return {
    date: requestedDateStr,
    liturgicalDay: mass.title || 'Daily Mass',
    language: 'en',
    firstReading: {
      citation: r1Citation,
      shortCitation: r1Citation,
      text: r1?.text || '',
    },
    psalm,
    ...(secondReading ? { secondReading } : {}),
    alleluia,
    gospel: {
      citation: gospelCitation,
      shortCitation: gospelCitation,
      text: gospelReading?.text || '',
    },
    isFallback: false,
    source: 'catholic-mass-readings',
  };
}

/**
 * Maps USCCBSpanish SerializedMass from spanish-mass-readings to MassReadingsResponse
 */
function mapSpanishMassToResponse(mass: SerializedMass, requestedDateStr: string): MassReadingsResponse {
  const sections = mass.sections || [];

  // First Reading
  const r1Sec = getFirstReading(mass) || sections.find(s =>
    (s.header || '').toLowerCase().includes('primera') ||
    !(s.header || '').toLowerCase().includes('segunda')
  );
  const r1Reading = r1Sec?.readings?.[0];
  const r1Citation = r1Reading?.verses?.map(v => v.text).join(', ') || r1Sec?.header || 'Primera lectura';
  const r1Text = r1Reading?.text || '';

  // Responsorial Psalm
  const psalmSec = getResponsorialPsalm(mass) || sections.find(s => (s.header || '').toLowerCase().includes('salmo'));
  const psalmReading = psalmSec?.readings?.[0];
  const psalmCitation = psalmReading?.verses?.map(v => v.text).join(', ') || psalmSec?.header || 'Salmo Responsorial';
  const rawPsalmText = psalmReading?.text || '';
  const psalm = parsePsalmFromReading(rawPsalmText, psalmCitation);
  if (!psalm.response) {
    const extracted = extractPsalmResponse(rawPsalmText);
    if (extracted) {
      psalm.response = extracted;
    }
  }

  // Second Reading (Sundays / Solemnities)
  const r2Sec = sections.find(s => {
    const hdr = (s.header || '').toLowerCase();
    return hdr.includes('segunda') || hdr.includes('second');
  });
  let secondReading: LiturgicalReadingSection | undefined = undefined;
  if (r2Sec && r2Sec.readings && r2Sec.readings[0]?.text) {
    const r2 = r2Sec.readings[0];
    const r2Citation = r2.verses?.map(v => v.text).join(', ') || r2Sec.header || 'Segunda lectura';
    secondReading = { citation: r2Citation, shortCitation: r2Citation, text: r2.text || '' };
  }

  // Alleluia
  const alleluiaSec = getAlleluia(mass) || sections.find(s =>
    (s.header || '').toLowerCase().includes('aclamación') ||
    (s.header || '').toLowerCase().includes('aleluya')
  );
  const alleluiaReading = alleluiaSec?.readings?.[0];
  const alleluiaCitation = alleluiaReading?.verses?.map(v => v.text).join(', ') || undefined;
  const alleluia = parseAlleluiaFromReading(alleluiaReading?.text || '', alleluiaCitation);

  // Gospel
  const gospelSec = getGospel(mass) || sections.find(s => (s.header || '').toLowerCase().includes('evangelio'));
  const gospelReading = gospelSec?.readings?.[0];
  const gospelCitation = gospelReading?.verses?.map(v => v.text).join(', ') || gospelSec?.header || 'Evangelio';
  const gospelText = gospelReading?.text || '';

  return {
    date: requestedDateStr,
    liturgicalDay: mass.title || 'Misa Diaria',
    language: 'es',
    firstReading: {
      citation: r1Citation,
      shortCitation: r1Citation,
      text: r1Text,
    },
    psalm,
    ...(secondReading ? { secondReading } : {}),
    alleluia,
    gospel: {
      citation: gospelCitation,
      shortCitation: gospelCitation,
      text: gospelText,
    },
    isFallback: false,
    source: 'spanish-mass-readings',
  };
}

/**
 * Normalizes input date parameter to Date object and YYYYMMDD string
 */
function parseDateQuery(dateParam: string | null): { dateObj: Date; dateStr: string } {
  if (!dateParam) {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Mexico_City',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    const parts = formatter.formatToParts(now);
    const y = parseInt(parts.find(p => p.type === 'year')?.value || '2026', 10);
    const m = parseInt(parts.find(p => p.type === 'month')?.value || '9', 10);
    const d = parseInt(parts.find(p => p.type === 'day')?.value || '10', 10);
    const dateStr = `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}`;
    return { dateObj: new Date(y, m - 1, d), dateStr };
  }

  const isoMatch = dateParam.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const y = parseInt(isoMatch[1], 10);
    const m = parseInt(isoMatch[2], 10);
    const d = parseInt(isoMatch[3], 10);
    return { dateObj: new Date(y, m - 1, d), dateStr: `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}` };
  }

  const compactMatch = dateParam.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compactMatch) {
    const y = parseInt(compactMatch[1], 10);
    const m = parseInt(compactMatch[2], 10);
    const d = parseInt(compactMatch[3], 10);
    return { dateObj: new Date(y, m - 1, d), dateStr: dateParam };
  }

  const cleaned = dateParam.replace(/[^0-9]/g, '');
  if (cleaned.length === 8) {
    const y = parseInt(cleaned.slice(0, 4), 10);
    const m = parseInt(cleaned.slice(4, 6), 10);
    const d = parseInt(cleaned.slice(6, 8), 10);
    return { dateObj: new Date(y, m - 1, d), dateStr: cleaned };
  }

  const parsed = new Date(dateParam);
  if (!isNaN(parsed.getTime())) {
    const y = parsed.getFullYear();
    const m = parsed.getMonth() + 1;
    const d = parsed.getDate();
    return { dateObj: parsed, dateStr: `${y}${String(m).padStart(2, '0')}${String(d).padStart(2, '0')}` };
  }

  const now = new Date();
  return { dateObj: now, dateStr: '20260910' };
}

// ─────────────────────────────────────────────────────────────────────────────
// Fuente principal: leccionario (src/data/leccionario) + Biblia católica abierta (src/data/biblia).
// Sin depender de la página de USCCB, que hoy bloquea a los servidores con un "Checking connection".
// Los datos se regeneran con `npm run datos:actualizar`.
// ─────────────────────────────────────────────────────────────────────────────
interface DiaLeccionario {
  nombre: { es: string | null; en: string | null };
  tiempo: { es: string | null; en: string } | null;
  color: { es: string; en: string } | null;
  rango: number | null;
  citas: { primera: string | null; salmo: string | null; segunda: string | null; aclamacion: string | null; evangelio: string | null };
}

const leccionarios = new Map<number, Record<string, DiaLeccionario> | null>();
function diaDelLeccionario(dateObj: Date): DiaLeccionario | null {
  const año = dateObj.getFullYear();
  if (!leccionarios.has(año)) {
    try {
      const ruta = path.join(process.cwd(), 'src', 'data', 'leccionario', `${año}.json`);
      leccionarios.set(año, JSON.parse(fs.readFileSync(ruta, 'utf8')).dias);
    } catch {
      leccionarios.set(año, null);
    }
  }
  const mmdd = `${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
  return leccionarios.get(año)?.[mmdd] ?? null;
}

function seccionDeCita(cita: string | null, idioma: Idioma, respaldo: string): LiturgicalReadingSection | null {
  if (!cita) return null;
  const p = pasaje(cita, idioma);
  if (p) return { citation: p.cita, shortCitation: p.citaCorta, text: p.texto, verses: p.versos };
  // Cita que no se pudo leer (p. ej. adiciones de Ester con letra): se muestra la cita sin texto
  return { citation: cita.split('|')[0].trim() || respaldo, shortCitation: cita.split('|')[0].trim() || respaldo, text: '' };
}

// Antífonas responsoriales oficiales del Leccionario Romano para solemnidades, fiestas y salmos clave
const ANTIFONAS_POR_FECHA: Record<string, { es: string; en: string }> = {
  '01-01': { es: 'El Señor tenga piedad y nos bendiga.', en: 'May God bless us in his mercy.' },
  '01-06': { es: 'Se postrarán ante ti, Señor, todos los pueblos de la tierra.', en: 'Lord, every nation on earth will adore you.' },
  '02-02': { es: '¿Quién es ese Rey de la gloria? Es el Señor.', en: 'Who is this king of glory? It is the Lord!' },
  '03-19': { es: 'Su linaje será perpetuo.', en: 'The son of David will live for ever.' },
  '03-25': { es: 'Aquí estoy, Señor, para hacer tu voluntad.', en: 'Here am I, Lord; I come to do your will.' },
  '06-29': { es: 'El Señor me libró de todos mis temores.', en: 'The angel of the Lord will rescue those who fear him.' },
  '08-06': { es: 'Reina el Señor, altísimo sobre toda la tierra.', en: 'The Lord is king, the Most High over all the earth.' },
  '08-15': { es: 'De pie a tu derecha está la reina, enjoyada con oro de Ofir.', en: 'The queen stands at your right hand, arrayed in gold.' },
  '11-01': { es: 'Esta es la generación de los que buscan tu rostro, Señor.', en: 'Lord, this is the people that longs to see your face.' },
  '11-02': { es: 'El Señor es mi pastor, nada me falta.', en: 'The Lord is my shepherd; there is nothing I shall want.' },
  '12-08': { es: 'Canten al Señor un cántico nuevo, porque ha hecho maravillas.', en: 'Sing to the Lord a new song, for he has done marvelous deeds.' },
  '12-12': { es: 'Tú eres el orgullo de nuestra raza.', en: 'You are the highest honor of our race.' },
  '12-25': { es: 'Los confines de la tierra han contemplado la victoria de nuestro Dios.', en: 'All the ends of the earth have seen the saving power of God.' },
  '12-26': { es: 'A tus manos, Señor, encomiendo mi espíritu.', en: 'Into your hands, O Lord, I commend my spirit.' },
  '12-27': { es: 'Dichoso el que teme al Señor y sigue sus caminos.', en: 'Blessed are those who fear the Lord and walk in his ways.' },
};

const ANTIFONAS_POR_SALMO: Record<number, { es: string; en: string }> = {
  23: { es: 'El Señor es mi pastor, nada me falta.', en: 'The Lord is my shepherd; there is nothing I shall want.' },
  27: { es: 'El Señor es mi luz y mi salvación.', en: 'The Lord is my light and my salvation.' },
  31: { es: 'A tus manos, Señor, encomiendo mi espíritu.', en: 'Into your hands, O Lord, I commend my spirit.' },
  34: { es: 'Gusten y vean qué bueno es el Señor.', en: 'Taste and see the goodness of the Lord.' },
  51: { es: 'Misericordia, Señor, hemos pecado.', en: 'Be merciful, O Lord, for we have sinned.' },
  95: { es: 'Ojalá escuchen hoy la voz del Señor: no endurezcan su corazón.', en: 'If today you hear his voice, harden not your hearts.' },
  98: { es: 'Los confines de la tierra han contemplado la victoria de nuestro Dios.', en: 'All the ends of the earth have seen the saving power of God.' },
  100: { es: 'Nosotros somos su pueblo y ovejas de su rebaño.', en: 'We are his people, the sheep of his flock.' },
  103: { es: 'El Señor es compasivo y misericordioso.', en: 'The Lord is kind and merciful.' },
  118: { es: 'Este es el día que hizo el Señor: alegrémonos y gocemos en él.', en: 'This is the day the Lord has made; let us rejoice and be glad.' },
  128: { es: 'Dichoso el que teme al Señor y sigue sus caminos.', en: 'Blessed are those who fear the Lord and walk in his ways.' },
  145: { es: 'Bendeciré tu nombre por siempre, Dios mío, mi rey.', en: 'I will praise your name for ever, my king and my God.' },
};

function antifonaDeSalmo(cita: string | null, base: LiturgicalReadingSection | null, idioma: Idioma, mmdd: string): string {
  const porFecha = ANTIFONAS_POR_FECHA[mmdd];
  if (porFecha) return porFecha[idioma];

  const c = leerCita(cita);
  if (c && c.libro.codigo === 'PSA' && c.tramos[0]?.cap && ANTIFONAS_POR_SALMO[c.tramos[0].cap]) {
    return ANTIFONAS_POR_SALMO[c.tramos[0].cap][idioma];
  }

  // Derivación fiel a partir del primer versículo real del salmo del día (nunca inventa otro salmo)
  const primerVerso = base?.verses?.[0]?.texto || base?.text?.split('\n')[0] || '';
  const limpio = primerVerso.replace(/\s+/g, ' ').trim();
  if (!limpio) return '';
  const clausula = limpio.split(/(?<=[.!?;:])\s+/)[0] || limpio;
  const recortado = clausula.length > 115 ? `${clausula.slice(0, 112).replace(/[,;:\s]+$/, '')}…` : clausula;
  return /[.!?…]$/.test(recortado) ? recortado : `${recortado}.`;
}

/** Salmo: cada parte de la cita ("9-10, 11-12, 13-14") es una estrofa */
function salmoDeCita(cita: string | null, idioma: Idioma, mmdd: string): LiturgicalPsalmSection {
  const base = seccionDeCita(cita, idioma, idioma === 'en' ? 'Responsorial Psalm' : 'Salmo responsorial');
  const c = leerCita(cita);
  const stanzas: string[] = [];
  if (c && base?.verses?.length) {
    for (const t of c.tramos) {
      const parte = pasaje(escribirCita({ ...c, tramos: [t] }, 'en'), idioma);
      if (parte?.texto) stanzas.push(parte.texto);
    }
  }
  return {
    citation: base?.citation || (idioma === 'en' ? 'Responsorial Psalm' : 'Salmo responsorial'),
    shortCitation: base?.shortCitation,
    response: antifonaDeSalmo(cita, base, idioma, mmdd),
    text: base?.text || '',
    verses: base?.verses,
    stanzas: stanzas.length ? stanzas : base?.text ? [base.text] : [],
  };
}

function limpiarHtmlPlano(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&laquo;/gi, '«')
    .replace(/&raquo;/gi, '»')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function fetchEvangelizoParam(yyyymmdd: string, type: string, lang: 'SP' | 'AM'): Promise<string> {
  const url = `https://feed.evangelizo.org/v2/reader.php?date=${yyyymmdd}&type=${type}&lang=${lang}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(3500) });
  if (!r.ok) return '';
  return await r.text();
}

/**
 * Enriquece las lecturas locales con la homilía/meditación patrística diaria y el santoral (vírgenes y santos)
 * desde el feed católico abierto feed.evangelizo.org. Nunca bloquea las lecturas si falla la red.
 */
async function enriquecerConEvangelizo(
  dateStr: string,
  idioma: Idioma
): Promise<{ meditation?: LiturgicalMeditationSection; saints?: string[] }> {
  const langCode = idioma === 'en' ? 'AM' : 'SP';
  try {
    const [commentRes, authorRes, titleRes, sourceRes, saintRes] = await Promise.allSettled([
      fetchEvangelizoParam(dateStr, 'comment', langCode),
      fetchEvangelizoParam(dateStr, 'comment_a', langCode),
      fetchEvangelizoParam(dateStr, 'comment_t', langCode),
      fetchEvangelizoParam(dateStr, 'comment_s', langCode),
      fetchEvangelizoParam(dateStr, 'saint', langCode),
    ]);

    const rawText = commentRes.status === 'fulfilled' ? limpiarHtmlPlano(commentRes.value) : '';
    const cleanedText = rawText
      .replace(/\n*Para recibir cada mañana.*$/is, '')
      .replace(/\n*To receive the Gospel every morning.*$/is, '')
      .trim();
    const author = authorRes.status === 'fulfilled' ? limpiarHtmlPlano(authorRes.value) : '';
    const title = titleRes.status === 'fulfilled' ? limpiarHtmlPlano(titleRes.value) : '';
    const source = sourceRes.status === 'fulfilled' ? limpiarHtmlPlano(sourceRes.value) : '';

    const meditation: LiturgicalMeditationSection | undefined =
      cleanedText && cleanedText.length > 40 && !/<!doctype html/i.test(cleanedText)
        ? {
            author: author || (idioma === 'en' ? 'Patristic Commentary' : 'Homilía patrística del día'),
            ...(title ? { title } : {}),
            ...(source ? { source } : {}),
            text: cleanedText,
          }
        : undefined;

    const rawSaints = saintRes.status === 'fulfilled' ? saintRes.value : '';
    const saints: string[] = [];
    const anchorRe = /<a[^>]*>([^<]+)<\/a>/gi;
    let m: RegExpExecArray | null;
    while ((m = anchorRe.exec(rawSaints)) !== null) {
      const name = limpiarHtmlPlano(m[1]);
      if (name && !saints.includes(name)) saints.push(name);
    }

    return { meditation, saints: saints.length > 0 ? saints : undefined };
  } catch {
    return {};
  }
}

function lecturasLocales(dateObj: Date, dateStr: string, idioma: Idioma): MassReadingsResponse | null {
  const dia = diaDelLeccionario(dateObj);
  if (!dia?.citas.primera || !dia.citas.evangelio) return null;
  const mmdd = `${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
  const primera = seccionDeCita(dia.citas.primera, idioma, idioma === 'en' ? 'First Reading' : 'Primera lectura')!;
  const evangelio = seccionDeCita(dia.citas.evangelio, idioma, idioma === 'en' ? 'Gospel' : 'Evangelio')!;
  const segunda = seccionDeCita(dia.citas.segunda, idioma, idioma === 'en' ? 'Second Reading' : 'Segunda lectura');
  const aclamacion = dia.citas.aclamacion ? pasaje(dia.citas.aclamacion, idioma) : null;
  const cuaresma = dia.tiempo?.en === 'LENT';
  const version = versionBiblia(idioma);
  return {
    date: dateStr,
    liturgicalDay: (idioma === 'en' ? dia.nombre.en : dia.nombre.es) || (idioma === 'en' ? 'Daily Mass' : 'Misa diaria'),
    language: idioma,
    liturgicalColor: (idioma === 'en' ? dia.color?.en : dia.color?.es) || undefined,
    liturgicalSeason: (idioma === 'en' ? dia.tiempo?.en : dia.tiempo?.es) || undefined,
    liturgicalRank: dia.rango ?? undefined,
    firstReading: primera,
    psalm: salmoDeCita(dia.citas.salmo, idioma, mmdd),
    ...(segunda ? { secondReading: segunda } : {}),
    alleluia: {
      citation: aclamacion?.cita,
      acclamation: cuaresma
        ? idioma === 'en' ? 'Praise to you, Lord Jesus Christ, King of endless glory!' : 'Honor y gloria a ti, Señor Jesús.'
        : idioma === 'en' ? 'Alleluia, alleluia!' : '¡Aleluya, aleluya!',
      verse: aclamacion?.texto || '',
    },
    gospel: evangelio,
    bible: { name: version.nombre, license: version.licencia, url: version.fuente },
    isFallback: false,
    source: 'open-catholic-bible',
  };
}

/**
 * Fetch and map Spanish lectionary using local open Bible + Evangelizo homily/saints enrichment
 */
async function fetchSpanishMass(dateObj: Date, dateStr: string): Promise<MassReadingsResponse> {
  const local = lecturasLocales(dateObj, dateStr, 'es');
  if (local && local.firstReading.text && local.gospel.text) {
    const extra = await enriquecerConEvangelizo(dateStr, 'es');
    return {
      ...local,
      ...(extra.meditation ? { meditation: extra.meditation } : {}),
      ...(extra.saints ? { saints: extra.saints, saint: extra.saints[0] } : {}),
    };
  }
  try {
    const usccbSpanish = new USCCBSpanish();

    const massPromise = usccbSpanish.getMassFromDate(dateObj);
    const timeoutPromise = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('USCCB Spanish query timeout')), 12000)
    );

    const serializedMass = await Promise.race([massPromise, timeoutPromise]);
    if (!serializedMass || !serializedMass.sections || serializedMass.sections.length === 0) {
      throw new Error(`Empty Spanish liturgy returned for date ${dateStr}`);
    }
    const mapped = mapSpanishMassToResponse(serializedMass, dateStr);
    if (!mapped.firstReading.text || !mapped.gospel.text) {
      throw new Error(`Spanish liturgy without text for date ${dateStr}`);
    }
    return mapped;
  } catch (liveErr) {
    // Offline fixture fallback if live network is unreachable
    const isoDate = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
    const fixturePath = path.resolve(process.cwd(), 'subprojects/spanish-mass-readings/fixtures', `${isoDate}.json`);
    if (fs.existsSync(fixturePath)) {
      try {
        const fixtureData: SerializedMass = JSON.parse(fs.readFileSync(fixturePath, 'utf8'));
        return mapSpanishMassToResponse(fixtureData, dateStr);
      } catch {
        // fall through
      }
    }
    // Mejor las citas correctas del día (aunque falte algún texto) que las lecturas de otro día
    if (local) return local;
    throw liveErr;
  }
}

/**
 * Fetch and map English lectionary using USCCB from catholic-mass-readings
 */
async function fetchEnglishMass(dateObj: Date, dateStr: string): Promise<MassReadingsResponse> {
  const local = lecturasLocales(dateObj, dateStr, 'en');
  if (local && local.firstReading.text && local.gospel.text) {
    const extra = await enriquecerConEvangelizo(dateStr, 'en');
    return {
      ...local,
      ...(extra.meditation ? { meditation: extra.meditation } : {}),
      ...(extra.saints ? { saints: extra.saints, saint: extra.saints[0] } : {}),
    };
  }
  try {
    return await fetchEnglishFromUsccb(dateObj, dateStr);
  } catch (e) {
    if (local) return local;
    throw e;
  }
}

async function fetchEnglishFromUsccb(dateObj: Date, dateStr: string): Promise<MassReadingsResponse> {
  const httpClient = await createNodeHttpClient();
  const usccb = new USCCB(httpClient);

  const massPromise = usccb.getMassFromDate(dateObj);
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('USCCB English query timeout')), 8000)
  );

  const mass = await Promise.race([massPromise, timeoutPromise]);
  if (!mass || !mass.sections || mass.sections.length === 0) {
    throw new Error(`Empty English liturgy returned for date ${dateStr}`);
  }
  const mapped = mapUsccbMassToResponse(mass, dateStr);
  if (!mapped.firstReading.text || !mapped.gospel.text) {
    throw new Error(`English liturgy without text for date ${dateStr}`);
  }
  return mapped;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const { dateObj, dateStr } = parseDateQuery(searchParams.get('date'));
  const langParam = searchParams.get('lang')?.toLowerCase() || 'es';

  // Branch 1: Concurrent Dual / Bilingual Lectionary (lang=both or lang=bilingual)
  if (langParam === 'both' || langParam === 'bilingual') {
    try {
      const [spanishRes, englishRes] = await Promise.allSettled([
        fetchSpanishMass(dateObj, dateStr),
        fetchEnglishMass(dateObj, dateStr),
      ]);

      const spanish = spanishRes.status === 'fulfilled'
        ? spanishRes.value
        : { ...FALLBACK_READINGS, date: dateStr, isFallback: true, source: 'fallback', language: 'es' as const };

      const english = englishRes.status === 'fulfilled'
        ? englishRes.value
        : { ...FALLBACK_READINGS_EN, date: dateStr, isFallback: true, source: 'fallback', language: 'en' as const };

      const isBothFallback = (spanish.isFallback ?? false) && (english.isFallback ?? false);

      const combined: MassReadingsResponse = {
        ...spanish,
        date: dateStr,
        language: 'bilingual',
        source: isBothFallback ? 'fallback' : 'dual-scraper',
        isFallback: isBothFallback,
        readings: {
          es: spanish,
          en: english,
        },
      };

      return NextResponse.json(combined, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': isBothFallback
            ? 'public, s-maxage=300, stale-while-revalidate=3600'
            : 'public, s-maxage=86400, stale-while-revalidate=43200',
        },
      });
    } catch (error: any) {
      console.error('[MassReadings] Dual-scraper error:', error?.message || error);
      const fallbackCombined: MassReadingsResponse = {
        ...FALLBACK_READINGS,
        date: dateStr,
        language: 'bilingual',
        isFallback: true,
        source: 'fallback',
        readings: {
          es: { ...FALLBACK_READINGS, date: dateStr, language: 'es' },
          en: { ...FALLBACK_READINGS_EN, date: dateStr, language: 'en' },
        },
      };
      return NextResponse.json(fallbackCombined, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
        },
      });
    }
  }

  // Branch 2: English Lectionary (lang=en)
  if (langParam === 'en') {
    try {
      const payload = await fetchEnglishMass(dateObj, dateStr);
      return NextResponse.json(payload, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=43200',
        },
      });
    } catch (error: any) {
      console.error('[MassReadings] English scraper error:', error?.message || error);
      return NextResponse.json(
        { ...FALLBACK_READINGS_EN, date: dateStr, isFallback: true, source: 'fallback', language: 'en' },
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
          },
        }
      );
    }
  }

  // Branch 3: Spanish Lectionary (lang=es or default)
  try {
    const payload = await fetchSpanishMass(dateObj, dateStr);
    return NextResponse.json(payload, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=43200',
      },
    });
  } catch (error: any) {
    console.error('[MassReadings] Spanish scraper error:', error?.message || error);
    return NextResponse.json(
      { ...FALLBACK_READINGS, date: dateStr, isFallback: true, source: 'fallback', language: 'es' },
      {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=3600',
        },
      }
    );
  }
}
