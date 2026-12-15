#!/usr/bin/env node
/**
 * Prepara lo que la app guarda para usarse sin internet (corre antes de cada build: "prebuild").
 *
 *   node scripts/datos/preparar-offline.mjs
 *
 * 1. Copia la Biblia (src/data/biblia/{es,en}/*.json, libros.json y meta.json) a public/biblia/
 *    como archivos estáticos: el service worker los guarda y arma cada capítulo sin conexión.
 *    public/biblia/ no se sube a git (se genera aquí).
 * 2. Escribe public/offline.json: la lista de archivos que el service worker (public/sw.js)
 *    guarda al instalarse (shell) y en segundo plano (paquete: imágenes del Rosario y Biblia).
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PUBLICO = join(RAIZ, 'public');
const ORIGEN = join(RAIZ, 'src', 'data', 'biblia');
const DESTINO = join(PUBLICO, 'biblia');

// 1. Biblia estática
rmSync(DESTINO, { recursive: true, force: true });
const biblia = { es: [], en: [] };
for (const idioma of ['es', 'en']) {
  mkdirSync(join(DESTINO, idioma), { recursive: true });
  for (const archivo of readdirSync(join(ORIGEN, idioma)).filter((f) => f.endsWith('.json'))) {
    copyFileSync(join(ORIGEN, idioma, archivo), join(DESTINO, idioma, archivo));
    biblia[idioma].push(`/biblia/${idioma}/${archivo}`);
  }
}
for (const archivo of ['libros.json', 'meta.json']) copyFileSync(join(ORIGEN, archivo), join(DESTINO, archivo));

// 2. Lista para el service worker
const archivosDe = (carpeta, filtro = () => true) =>
  readdirSync(join(PUBLICO, carpeta))
    .filter((f) => !f.startsWith('.') && filtro(f))
    .map((f) => `/${carpeta}/${f}`);

const oferta = {
  // Versión de los datos: cambia cuando cambia el commit (Vercel) o en cada build local
  version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) || String(Date.now()),
  // Páginas del sitio (el HTML de cada una trae la lista de sus scripts y estilos)
  paginas: ['/', '/calendario', '/donaciones'],
  // Archivos pequeños que se guardan al instalar
  shell: [
    ...archivosDe('barca', (f) => f.endsWith('.js')),
    ...archivosDe('icons'),
    '/logo-pandilla.png',
    '/biblia/libros.json',
    '/biblia/meta.json',
    // Las letras del cancionero (src/data/cancionero.ts): cada deploy trae las vigentes
    '/cancionero.json',
  ],
  // Paquete grande, en segundo plano (respeta "Ahorro de datos")
  rosario: archivosDe('rosary-art', (f) => /\.(png|jpe?g|webp)$/i.test(f)),
  biblia,
};
writeFileSync(join(PUBLICO, 'offline.json'), JSON.stringify(oferta, null, 2) + '\n');

const peso = (lista) => lista.reduce((s, f) => s + statSync(join(PUBLICO, f)).size, 0) / 1e6;
console.log(
  `Sin conexión: shell ${oferta.shell.length} archivos · rosario ${oferta.rosario.length} imágenes (${peso(oferta.rosario).toFixed(1)} MB)` +
    ` · Biblia es ${biblia.es.length} libros (${peso(biblia.es).toFixed(1)} MB), en ${biblia.en.length} libros (${peso(biblia.en).toFixed(1)} MB)`
);
