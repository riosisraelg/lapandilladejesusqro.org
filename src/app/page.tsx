import { Suspense } from 'react';
import LandingClient from './LandingClient';
import PortadaBarca from '../components/PortadaBarca';

export const metadata = {
  title: 'La Pandilla de Jesús - Grupo Juvenil Católico · Querétaro',
  description: 'Somos el grupo de jóvenes católicos de la Parroquia de La Sagrada Familia en Jardines de la Hacienda, Querétaro. Encuentros, retiros Kerigma, horas santas y misiones.',
  alternates: {
    canonical: '/',
  },
};

export default function Page() {
  return (
    <>
      {/* La portada se renderiza en el servidor (buscadores); los recursos en modal dependen de ?modal= */}
      <PortadaBarca />
      <Suspense fallback={null}>
        <LandingClient />
      </Suspense>
    </>
  );
}
