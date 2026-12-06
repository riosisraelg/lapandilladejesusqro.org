/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['catholic-mass-readings', 'spanish-mass-readings', 'impit'],
  // Biblia católica abierta y leccionario: se leen del disco en las funciones de las APIs
  outputFileTracingIncludes: {
    '/api/mass-readings': ['./src/data/biblia/**/*.json', './src/data/leccionario/*.json'],
    '/api/biblia': ['./src/data/biblia/**/*.json'],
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
