import type { Metadata } from 'next';
import { Suspense } from 'react';
import PortadaBarca, { type EventoExtra } from '../../components/PortadaBarca';
import EventoCalendario from './EventoCalendario';
import { CALENDARIO_HTML } from '../../components/paginasHtml';
import { getMisasDePrecepto } from '../../data/preceptoData';
import { POSADA_EVENT } from '../../data/featuredEvents';

interface PageProps {
  searchParams: Promise<{ evento?: string }>;
}

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const eventId = params.evento;

  const baseTitle = 'Calendario de Eventos - La Pandilla de Jesús · Querétaro';
  const baseDescription =
    'Consulta los próximos retiros, misas de precepto, colectas, misiones y reuniones de La Pandilla de Jesús en la Parroquia de La Sagrada Familia, Querétaro.';

  if (!eventId) {
    return {
      title: baseTitle,
      description: baseDescription,
      alternates: {
        canonical: '/calendario',
      },
      openGraph: {
        title: baseTitle,
        description: baseDescription,
        url: 'https://lapandilladejesusqro.org/calendario',
        images: [
          {
            url: '/api/og?title=Calendario+de+eventos&v=3',
            width: 1200,
            height: 1200,
            alt: 'Calendario de La Pandilla de Jesús',
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: baseTitle,
        description: baseDescription,
        images: ['/api/og?title=Calendario+de+eventos&v=3'],
      },
    };
  }

  // Look for the specific event in Precepto data
  const currentYear = new Date().getFullYear();
  const allPreceptos = [
    ...getMisasDePrecepto(currentYear - 1),
    ...getMisasDePrecepto(currentYear),
    ...getMisasDePrecepto(currentYear + 1),
  ];
  let found: any = allPreceptos.find((e) => e.id === eventId);
  
  // Try fetching iCal feed to find the event if not found in preceptos
  if (!found) {
    try {
      const { fetchICalFeed } = await import('../../utils/icalParser');
      const { ICAL_FEED_URL } = await import('../../config');
      if (ICAL_FEED_URL) {
        const iCalEvents = await fetchICalFeed(ICAL_FEED_URL);
        found = iCalEvents.find((e: any) => e.id === eventId);
      }
    } catch (e) {
      console.error("Error fetching iCal for OG generation:", e);
    }
  }

  // Hardcoded featured event fallback
  if (!found && eventId === "platica-pilares-pareja") {
    found = {
      id: "platica-pilares-pareja",
      title: "Plática: Los 4 pilares de la pareja",
      date: "2026-11-03",
      time: "8:00 PM - 9:30 PM",
      location: "Parroquia de la Sagrada Familia, Blvd Jardines de la Hacienda 710, Querétaro, Qro.",
      description: "Plática impartida por el Dr. Mauricio Terrasas, psicoterapeuta.\nTemas: afectividad, sexualidad, economía y proyectos en común.\nDirigida a parejas, novios y matrimonios.\nCosto: $100 MXN.",
      isPrecepto: false,
      type: "Plática"
    };
  }

  if (!found && eventId === POSADA_EVENT.id) {
    found = POSADA_EVENT;
  }

  const eventTitle = found ? found.title : 'Evento de la Comunidad';
  let eventDesc = baseDescription;
  if (found) {
    eventDesc = found.description ? `${found.description}` : '';
    eventDesc += ` (${found.date} en ${found.location || 'Parroquia de la Sagrada Familia'})`;
  }
  // Etiquetas del boleto (las mismas que la ventana del evento), separadas por "|"
  const eventTypes: string[] = found ? found.types || (found.type ? [found.type] : []) : [];
  const eventDate = found ? found.date : '';
  const eventTime = found && found.time ? found.time : '';
  const eventLocation = found && found.location ? found.location : 'Parroquia de la Sagrada Familia, Querétaro';

  // v=3: boleto cuadrado 1200×1200 (cambia la URL para que WhatsApp y compañía no usen la imagen vieja)
  const ogImageUrl = `/api/og?title=${encodeURIComponent(eventTitle)}&category=${encodeURIComponent(
    eventTypes.join('|')
  )}&date=${encodeURIComponent(eventDate)}&time=${encodeURIComponent(eventTime)}&location=${encodeURIComponent(
    eventLocation
  )}&v=3`;

  const pageTitle = `${eventTitle} • La Pandilla de Jesús`;

  return {
    title: pageTitle,
    description: eventDesc,
    alternates: {
      canonical: `/calendario?evento=${encodeURIComponent(eventId)}`,
    },
    openGraph: {
      title: pageTitle,
      description: eventDesc,
      url: `https://lapandilladejesusqro.org/calendario?evento=${encodeURIComponent(eventId)}`,
      images: [
        {
          url: ogImageUrl,
          width: 1200,
          height: 1200,
          alt: eventTitle,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: pageTitle,
      description: eventDesc,
      images: [ogImageUrl],
    },
  };
}

// Calendario con el diseño "La barca" (rework/d/calendario.html → src/components/paginasHtml.ts).
// Las Misas de precepto se calculan aquí y el calendario del prototipo las suma a sus eventos.
export default function Page() {
  const año = new Date().getFullYear();
  const preceptos: EventoExtra[] = [...getMisasDePrecepto(año), ...getMisasDePrecepto(año + 1)].map((p) => ({
    titulo: p.title,
    tipo: 'Precepto',
    fecha: p.date,
    hora: p.time,
    lugar: p.location,
    nota: p.isPrecepto ? 'Misa de precepto: los católicos participamos en la Misa este día.' : undefined,
  }));
  return (
    <>
      <PortadaBarca html={CALENDARIO_HTML} eventosExtra={preceptos} />
      {/* Ventana de cada evento (Google, Apple, Outlook, Yahoo, copiar enlace) y enlaces ?evento= */}
      <Suspense fallback={null}>
        <EventoCalendario />
      </Suspense>
    </>
  );
}
