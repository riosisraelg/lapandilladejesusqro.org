import './global.css';
import '../components/recursos/recursos.css';
import '../components/recursos/estampitas.css';
import { Analytics } from "@vercel/analytics/next";
import AppSinConexion from '../components/AppSinConexion';
import { Josefin_Sans, Literata } from 'next/font/google';

// Tipografías del diseño "La barca" (portada y modales)
const display = Josefin_Sans({ subsets: ['latin'], weight: ['300', '400', '600', '700'], variable: '--fuente-display', display: 'swap' });
const lectura = Literata({ subsets: ['latin'], weight: ['400', '600'], variable: '--fuente-lectura', display: 'swap' });

export const metadata = {
  title: 'La Pandilla de Jesús - Grupo Juvenil Católico · Parroquia de La Sagrada Familia',
  description: 'Somos el grupo de jóvenes católicos de la Parroquia de La Sagrada Familia en Jardines de la Hacienda, pertenecientes a la Diócesis de Querétaro. Encuentros, retiros Kerigma, horas santas y misiones juveniles.',
  keywords: 'grupo juvenil catolico queretaro, grupo de jovenes catolicos, pastoral juvenil queretaro, la pandilla de jesus, parroquia de la sagrada familia queretaro, diocesis de queretaro, retiro espiritual jovenes queretaro, retiros catolicos queretaro, misiones catolicas queretaro',
  metadataBase: new URL('https://lapandilladejesusqro.org'),
  icons: {
    icon: [
      { url: '/icons/favicon-32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    shortcut: '/icons/favicon-32.png',
    apple: '/icons/apple-touch-icon.png',
  },
  // Safari (iPhone, iPad, Mac): abrir como app al agregarla a inicio o al Dock
  appleWebApp: {
    capable: true,
    title: 'La Pandilla',
    statusBarStyle: 'black-translucent',
  },
  // iOS anterior a 17 todavía lee esta meta para abrir en pantalla completa
  other: { 'apple-mobile-web-app-capable': 'yes' },
  openGraph: {
    title: 'La Pandilla de Jesús - Grupo Juvenil Católico',
    description: 'Comunidad juvenil católica de la Parroquia de La Sagrada Familia en Jardines de la Hacienda, Diócesis de Querétaro. Misiones, retiros y asambleas.',
    url: 'https://lapandilladejesusqro.org',
    siteName: 'La Pandilla de Jesús',
    locale: 'es_MX',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#2d1d13',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "YouthClub",
        "@id": "https://lapandilladejesusqro.org/#organization",
        "name": "La Pandilla de Jesús",
        "description": "Comunidad Juvenil Católica de la Parroquia de La Sagrada Familia, Diócesis de Querétaro. Organizamos retiros Kerigma, misiones, horas santas y asambleas semanales los martes a las 8:00 PM.",
        "url": "https://lapandilladejesusqro.org",
        "logo": "https://lapandilladejesusqro.org/logo.png",
        "image": "https://lapandilladejesusqro.org/community.png",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Blvrd Jardines de la Hacienda 710, Jardines de la Hacienda",
          "addressLocality": "Santiago de Querétaro",
          "addressRegion": "Qro.",
          "postalCode": "76180",
          "addressCountry": "MX"
        },
        "sameAs": [
          "https://lasagradafamiliaqro.org/"
        ]
      },
      {
        "@type": "PlaceOfWorship",
        "@id": "https://lapandilladejesusqro.org/#temple",
        "name": "Parroquia de La Sagrada Familia",
        "description": "Templo católico sede de la pastoral de jóvenes y comunidad de La Pandilla de Jesús en la Diócesis de Querétaro.",
        "url": "https://lasagradafamiliaqro.org/",
        "address": {
          "@type": "PostalAddress",
          "streetAddress": "Blvrd Jardines de la Hacienda 710, Jardines de la Hacienda",
          "addressLocality": "Santiago de Querétaro",
          "addressRegion": "Qro.",
          "postalCode": "76180",
          "addressCountry": "MX"
        }
      }
    ]
  };

  return (
    <html lang="es" className={`${display.variable} ${lectura.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="landing-body">
        {children}
        <Analytics />
        <AppSinConexion />
      </body>
    </html>
  );
}
