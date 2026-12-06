import type { Metadata } from 'next';
import PortadaBarca from '../../components/PortadaBarca';
import { DONACIONES_HTML } from '../../components/paginasHtml';

export const metadata: Metadata = {
  title: 'Donar · La Pandilla de Jesús',
  description: 'Apoya las misiones, los retiros Kerigma y el apostolado del hospital de La Pandilla de Jesús, Querétaro.',
  alternates: { canonical: '/donaciones' },
};

// Donar con el diseño "La barca" (rework/d/donaciones.html → src/components/paginasHtml.ts)
export default function DonacionesPage() {
  return <PortadaBarca html={DONACIONES_HTML} />;
}
