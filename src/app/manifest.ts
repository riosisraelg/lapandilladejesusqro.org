import type { MetadataRoute } from 'next';

/**
 * Manifiesto de la app (se sirve en /manifest.webmanifest y Next lo enlaza solo).
 * Con esto y el service worker (public/sw.js), Chrome, Edge y Android ofrecen "Instalar app";
 * Safari usa además los metadatos appleWebApp de app/layout.tsx.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'La Pandilla de Jesús',
    short_name: 'La Pandilla',
    description: 'Lecturas del día, Santo Rosario, Biblia católica y oraciones del grupo juvenil de la Parroquia de La Sagrada Familia, Querétaro. Funciona sin internet.',
    lang: 'es-MX',
    start_url: '/?origen=app',
    scope: '/',
    display: 'standalone',
    orientation: 'any',
    background_color: '#f1efea',
    theme_color: '#2d1d13',
    categories: ['lifestyle', 'education', 'books'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    // Atajos al mantener presionado el ícono (Android, Chrome de escritorio)
    shortcuts: [
      { name: 'Lecturas del día', short_name: 'Lecturas', url: '/?modal=guia', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Santo Rosario', short_name: 'Rosario', url: '/?modal=oraciones&deck=rosario', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Biblia católica', short_name: 'Biblia', url: '/?modal=biblia', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
      { name: 'Oraciones', short_name: 'Oraciones', url: '/?modal=oraciones&deck=comunidad', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
}
