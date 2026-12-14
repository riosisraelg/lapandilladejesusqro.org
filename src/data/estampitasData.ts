/**
 * Estampitas de santos y vírgenes (?modal=estampitas&santo=<id>): frente (la imagen) y reverso
 * (oración), y lo que una estampita de papel no puede tener: historia, qué significa la imagen,
 * lectura de la Biblia, su fiesta en tu calendario, guardarla en tu colección.
 * Componentes en src/components/recursos/Estampitas.tsx; imágenes en public/estampitas/.
 *
 * Para sumar una estampita: agrega un objeto a ESTAMPITAS con una imagen de uso libre
 * (dominio público o licencia abierta, con su crédito) y textos de fuentes aprobadas.
 *
 * Fuentes:
 *  - Virgen del Carmen: Vatican News, «Santísima Virgen María del Carmelo» (historia, lectura
 *    Mt 12,46-50 y la oración Flos Carmeli en español).
 *  - Carlo Acutis: folleto OSV P3008 (oración aprobada por la diócesis de Asís, con Nihil Obstat
 *    e Imprimátur; fechas y frases), ACI Prensa / EWTN (fiesta 12 de octubre, canonización).
 *  - Imágenes: Wikimedia Commons (ver `imagen.credito`).
 */

export interface Bloque {
  titulo: string;
  parrafos?: string[];
  lista?: string[];
}

export interface Santo {
  id: string;
  tipo: 'Virgen' | 'Santo';
  nombre: string;
  /** Para la franja del frente (mayúsculas) */
  nombreCorto: string;
  sobrenombre: string;
  /** Mes (1-12) y día de su fiesta */
  fiesta: { mes: number; dia: number; tipo: string };
  imagen: { src: string; alt: string; credito: string; url: string };
  /** Reverso de la estampita: un texto breve, como en las de papel */
  reverso: { encabezado: string; texto: string; pie?: string };
  oracion: { titulo: string; texto: string; despues?: string; fuente: string };
  lectura: { cita: string; libro: string; cap: number; desde: number; hasta: number; porque: string };
  /** Por quién o qué se le pide (devoción popular) */
  seLePide: string[];
  bloques: Bloque[];
  fuentes: { texto: string; url: string }[];
}

export const ESTAMPITAS: Santo[] = [
  {
    id: 'virgen-del-carmen',
    tipo: 'Virgen',
    nombre: 'Nuestra Señora del Carmen',
    nombreCorto: 'Virgen del Carmen',
    sobrenombre: 'Flor del Carmelo · Estrella del mar',
    fiesta: { mes: 7, dia: 16, tipo: 'Memoria litúrgica' },
    imagen: {
      src: '/estampitas/virgen-del-carmen.jpg',
      alt: 'La Virgen con el Niño, entre nubes, entrega el escapulario a un fraile carmelita arrodillado; a la derecha, un fraile franciscano.',
      credito: 'Onorio Marinari, «Nuestra Señora del Carmen» (segunda mitad del s. XVII). Dominio público, vía Wikimedia Commons.',
      url: 'https://commons.wikimedia.org/wiki/File:Onorio_Marinari_-_Our_Lady_of_Mount_Carmel.jpg',
    },
    reverso: {
      encabezado: 'Flos Carmeli',
      texto: `Flor del Carmelo,
vida floreciente,
esplendor del cielo,
sólo tú eres la Virgen Madre.

Madre suave
y sin miedo,
a tus hijos sé propicia,
estrella del mar.

Raíz de Jesse,
que produce la flor,
concédenos
quedarnos contigo para siempre.`,
      pie: 'Himno atribuido a San Simón Stock',
    },
    oracion: {
      titulo: 'Flos Carmeli (Flor del Carmelo)',
      texto: `Flor del Carmelo,
vida floreciente,
esplendor del cielo,
sólo tú eres la Virgen Madre.

Madre suave
y sin miedo,
a tus hijos sé propicia,
estrella del mar.

Raíz de Jesse,
que produce la flor,
concédenos
quedarnos contigo para siempre.

Lirio cultivado
entre las altas espinas,
conserva puras
las mentes frágiles y da ayuda.

Armadura fuerte
de los combatientes,
la guerra está en marcha:
pon el escapulario como defensa.

En la incertidumbre
danos consejos,
en la desgracia,
desde el cielo imparte consuelo.

Madre y Señora
de tu Carmelo
de esa alegría
que te embriaga sacia los corazones.

Oh llave y puerta
del Paraíso,
haz que lleguemos
adonde estás coronada de gloria.
Amén.`,
      fuente: 'Traducción de Vatican News',
    },
    lectura: {
      cita: 'Mateo 12, 46-50',
      libro: 'MAT',
      cap: 12,
      desde: 46,
      hasta: 50,
      porque: 'Es el Evangelio de su fiesta: María es la primera que «hace la voluntad del Padre».',
    },
    seLePide: ['Gente de mar y pescadores', 'Protección en el camino', 'Una buena muerte', 'Las almas del purgatorio'],
    bloques: [
      {
        titulo: '¿Quién es?',
        parrafos: [
          'Es la Virgen María honrada como Señora del Monte Carmelo, el monte de Israel donde el profeta Elías defendió la fe en el Dios verdadero.',
          'Allí se reunieron unos ermitaños que construyeron una iglesia entre sus celdas y la dedicaron a la Virgen: se llamaron «Hermanos de Santa María del Monte Carmelo». Así nació la Orden del Carmen, con dos rasgos: la referencia a Elías y el vínculo con María.',
          'Según la tradición, el 16 de julio de 1251 la Virgen se apareció a San Simón Stock, superior de los carmelitas, y le entregó el escapulario. Por eso su fiesta es ese día.',
        ],
      },
      {
        titulo: 'El escapulario',
        parrafos: [
          'Son dos pedacitos de tela café unidos por cordones que se llevan sobre el pecho y la espalda: un «hábito» pequeño de los carmelitas. Quien lo lleva se pone bajo el cuidado de María y se compromete a vivir como cristiano.',
          'La tradición recoge la promesa hecha a San Simón Stock: quien muera con el escapulario puesto no sufrirá el fuego eterno. No es un amuleto: es un signo de que uno se ha consagrado a la Virgen.',
        ],
      },
      {
        titulo: 'Qué ves en la imagen',
        lista: [
          'La Virgen con el Niño, entre nubes: es Reina del cielo y Madre.',
          'El escapulario que cuelga de su mano: lo entrega a quien se lo pide.',
          'Un fraile carmelita (hábito café y capa clara) que lo recibe de rodillas: tradicionalmente, San Simón Stock.',
          'A la derecha, un fraile franciscano con lirios y un libro, atributos de San Antonio de Padua.',
        ],
      },
    ],
    fuentes: [
      { texto: 'Vatican News: Santísima Virgen María del Carmelo', url: 'https://www.vaticannews.va/es/fiestas-liturgicas/santisima-virgen-maria-del-carmelo.html' },
    ],
  },
  {
    id: 'carlo-acutis',
    tipo: 'Santo',
    nombre: 'San Carlo Acutis',
    nombreCorto: 'San Carlo Acutis',
    sobrenombre: 'El «influencer de Dios» · Ciberapóstol de la Eucaristía',
    fiesta: { mes: 10, dia: 12, tipo: 'Memoria' },
    imagen: {
      src: '/estampitas/carlo-acutis.jpg',
      alt: 'Relieve de madera policromada: Carlo Acutis con aureola, playera roja, la mano en alto y un cáliz sobre una computadora portátil.',
      credito: 'Relieve en la iglesia Corpus Christi de Covent Garden, Londres. Foto: AndyScott, CC BY-SA 4.0, vía Wikimedia Commons.',
      url: 'https://commons.wikimedia.org/wiki/File:Covent_Garden,_Corpus_Christi_Catholic_Church,_Carlo_Acutis_memorial.jpg',
    },
    reverso: {
      encabezado: '«La Eucaristía es mi autopista hacia el cielo»',
      texto: `Oh Dios, Padre nuestro,
gracias por habernos dado a Carlo,
modelo de vida para los jóvenes
y mensaje de amor para todos.
Tú hiciste que se enamorara de tu hijo Jesús,
haciendo de la Eucaristía su «autopista hacia el cielo».
Tú le diste a María como Madre amada,
e hiciste que con el Rosario se convirtiera
en un cantor de su ternura.
Recibe su oración por nosotros.`,
      pie: 'Sigue la oración completa abajo',
    },
    oracion: {
      titulo: 'Oración para pedir su intercesión',
      texto: `Oh Dios, Padre nuestro,
gracias por habernos dado a Carlo,
modelo de vida para los jóvenes
y mensaje de amor para todos.
Tú hiciste que se enamorara de tu hijo Jesús,
haciendo de la Eucaristía su «autopista hacia el cielo».
Tú le diste a María como Madre amada,
e hiciste que con el Rosario se convirtiera
en un cantor de su ternura.
Recibe su oración por nosotros.

Mira sobre todo a los pobres,
a quienes él amó y ayudó.
También a mí concédeme, por su intercesión,
la gracia que necesito (menciona tu intención).
Y haz que nuestra alegría sea plena,
conduciendo a Carlo entre los santos
de la Iglesia universal,
a fin de que su sonrisa siga resplandeciendo para nosotros
y para la gloria de tu nombre. Amén.`,
      despues: 'Al terminar se reza un Padre Nuestro, un Ave María y un Gloria.',
      fuente: 'Aprobada por la diócesis de Asís (folleto OSV, con Nihil Obstat e Imprimátur)',
    },
    lectura: {
      cita: 'Juan 6, 51-58',
      libro: 'JHN',
      cap: 6,
      desde: 51,
      hasta: 58,
      porque: '«Yo soy el pan vivo bajado del cielo»: el centro de su vida fue la Eucaristía.',
    },
    seLePide: ['Los jóvenes', 'Quienes usan internet y redes', 'Los enfermos de cáncer', 'Las familias alejadas de la fe'],
    bloques: [
      {
        titulo: '¿Quién es?',
        parrafos: [
          'Un adolescente de nuestro tiempo: nació en Londres en 1991, creció en Milán, jugaba videojuegos, programaba y hacía videos. Su familia era católica pero poco practicante; sus preguntas sobre la fe hicieron que su mamá volviera a la Iglesia.',
          'Iba a Misa todos los días, rezaba el Rosario y se confesaba cada semana. Aprendió a programar por su cuenta y creó un sitio web sobre los milagros eucarísticos, que se volvió una exposición que ha recorrido los cinco continentes.',
          'Para no volverse adicto, se limitó a jugar videojuegos dos horas a la semana y prefería jugar con amigos. Saludaba a los pobres y a las personas sin hogar por su nombre y les llevaba comida.',
          'Murió de leucemia fulminante a los 15 años, el 12 de octubre de 2006. Ofreció sus sufrimientos por el Papa y por la Iglesia. Su cuerpo descansa en Asís.',
        ],
      },
      {
        titulo: 'Fechas',
        lista: [
          'Nace: 3 de mayo de 1991, Londres',
          'Muere: 12 de octubre de 2006 (15 años)',
          'Beatificado: 10 de octubre de 2020, Asís',
          'Canonizado: 7 de septiembre de 2025, por León XIV, junto con Pier Giorgio Frassati',
          'Fiesta: 12 de octubre',
        ],
      },
      {
        titulo: 'Sus frases',
        lista: [
          '«La Eucaristía es mi autopista hacia el cielo.»',
          '«Todos nacemos originales, pero muchos morimos como fotocopias.»',
          '«Cuanta más Eucaristía recibamos, más nos pareceremos a Jesús, y en la tierra tendremos una probadita del cielo.»',
          '«No yo, sino Dios.»',
        ],
      },
      {
        titulo: 'Qué ves en la imagen',
        lista: [
          'La aureola: la Iglesia lo reconoce como santo.',
          'La playera roja, como en su foto más conocida: un santo con ropa de todos los días.',
          'El cáliz sobre la computadora: usó internet para dar a conocer la Eucaristía.',
          'Abajo, un relicario: en esa iglesia de Londres, la ciudad donde nació, se venera una reliquia suya.',
        ],
      },
    ],
    fuentes: [
      { texto: 'OSV: San Carlo Acutis, el primer santo «millennial» (folleto P3008)', url: 'https://resources.osv.com/catalog/PDFs/P3008.pdf' },
      { texto: 'ACI Prensa: cada 12 de octubre celebramos a San Carlo Acutis', url: 'https://www.aciprensa.com/noticias/84060/cada-12-de-octubre-celebramos-a-san-carlo-acutis-el-apostol-de-internet' },
      { texto: 'EWTN: fechas de las fiestas de San Carlo Acutis y San Pier Giorgio Frassati', url: 'https://ewtnnews.com/es/vaticano/san-carlo-acutis-y-san-pier-giorgio-frassati-estas-son-las-fechas-en-las-que-la-iglesia-los-celebrara-cada-ano' },
    ],
  },
];
