/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['catholic-mass-readings', 'spanish-mass-readings', 'impit'],
  // Rediseño "La barca" (sitio estático en public/rework/): /rework lleva a su portada,
  // con la URL completa para que sus rutas relativas (styles.css, calendario.html…) resuelvan bien
  async redirects() {
    return [{ source: '/rework', destination: '/rework/index.html', permanent: false }];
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
