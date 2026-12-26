/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    dirs: ['src'],
  },
  // Versión del deploy: el service worker se registra como /sw.js?v=<versión> para renovarse
  env: {
    NEXT_PUBLIC_VERSION: (process.env.VERCEL_GIT_COMMIT_SHA || String(Date.now())).slice(0, 12),
  },
  serverExternalPackages: ['catholic-mass-readings', 'spanish-mass-readings', 'impit'],
  // Biblia católica abierta y leccionario: se leen del disco en las funciones de las APIs
  outputFileTracingIncludes: {
    '/api/mass-readings': ['./src/data/biblia/**/*.json', './src/data/leccionario/*.json'],
    '/api/biblia': ['./src/data/biblia/**/*.json'],
    // Imagen para compartir eventos: fuentes del sitio y el ícono
    '/api/og': ['./src/app/api/og/fuentes/*.woff', './public/icons/icon-512.png'],
  },
  // App sin conexión: el service worker y su lista siempre se revisan contra el servidor
  async headers() {
    return [
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
      { source: '/offline.json', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      // Las letras del cancionero cambian cuando se agregan cantos
      { source: '/cancionero.json', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
      // La Biblia estática no cambia entre deploys (solo cuando se actualizan los datos)
      { source: '/biblia/:ruta*', headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }] },
    ];
  },
  // El rediseño "La barca" ya es la portada: los enlaces viejos a /rework llevan al inicio
  async redirects() {
    return [
      { source: '/rework', destination: '/', permanent: true },
      { source: '/rework/:ruta*', destination: '/', permanent: true },
    ];
  },
  webpack: (config) => {
    config.resolve.extensionAlias = {
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    };
    return config;
  },
};

export default nextConfig;
