/* ─────────────────────────────────────────────────────────────────────────────
 * Service worker de La Pandilla de Jesús: el sitio funciona sin internet.
 *
 * Qué guarda:
 *   - "shell"  (al instalarse): las páginas, sus scripts/estilos/fuentes, los scripts de la
 *              portada y los íconos. Lista en /offline.json (scripts/datos/preparar-offline.mjs).
 *   - lecturas: las de hoy y las de la semana, en español e inglés (/api/mass-readings).
 *   - paquete  (en segundo plano): las imágenes del Rosario y la Biblia completa.
 *
 * Cómo responde (estrategias):
 *   - páginas (navegación):        red primero (4 s) → si no hay red, la copia guardada
 *   - /_next/static, íconos, etc.:  caché primero (no cambian: llevan hash en el nombre)
 *   - /cancionero.json:             caché primero (se guarda con el shell de cada deploy)
 *   - /api/mass-readings:           red primero → copia guardada del mismo día e idioma
 *   - /api/biblia?libro=&cap=:      se arma el capítulo con el libro guardado; si no está, red
 *   - /api/calendar y otras /api:   red primero → última copia guardada
 *   - /api/donaciones/*:            no se toca (siempre red, sin copia: son pagos)
 *
 * Se registra como /sw.js?v=<versión> (src/components/AppSinConexion.tsx): cada deploy trae
 * una versión nueva, así que el navegador instala este worker otra vez y renueva el shell.
 * ───────────────────────────────────────────────────────────────────────────── */

const VERSION = new URL(self.location.href).searchParams.get('v') || 'dev';
const CACHE_SHELL = `pandilla-shell-${VERSION}`; // se renueva en cada deploy
const CACHE_PAGINAS = 'pandilla-paginas'; // HTML de las páginas visitadas
const CACHE_LECTURAS = 'pandilla-lecturas'; // lecturas por día e idioma
const CACHE_BIBLIA = 'pandilla-biblia'; // libros de la Biblia (no cambian entre deploys)
const CACHE_IMAGENES = 'pandilla-imagenes'; // imágenes del Rosario y otras
const CACHE_API = 'pandilla-api'; // calendario y demás respuestas
const CACHES_VIGENTES = [CACHE_SHELL, CACHE_PAGINAS, CACHE_LECTURAS, CACHE_BIBLIA, CACHE_IMAGENES, CACHE_API];

const ZONA = 'America/Mexico_City';

// ── Utilidades ──────────────────────────────────────────────────────────────

/** Fecha de hoy en Querétaro, "YYYY-MM-DD" (la misma que usa el servidor cuando no se pide fecha) */
function hoyEnQueretaro(desplazarDias = 0) {
  const d = new Date(Date.now() + desplazarDias * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Clave estable para las lecturas: mismo día e idioma = misma copia, venga o no la fecha en la URL */
function claveLecturas(url) {
  const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'es';
  let fecha = (url.searchParams.get('date') || '').replace(/[^0-9]/g, '');
  fecha = fecha.length === 8 ? `${fecha.slice(0, 4)}-${fecha.slice(4, 6)}-${fecha.slice(6, 8)}` : hoyEnQueretaro();
  return new Request(`/__lecturas/${fecha}/${lang}`);
}

/** fetch con tiempo límite: en una red muy lenta conviene usar la copia guardada */
function conLimite(peticion, ms) {
  return new Promise((resolver, rechazar) => {
    const t = setTimeout(() => rechazar(new Error('tiempo')), ms);
    fetch(peticion).then((r) => { clearTimeout(t); resolver(r); }, (e) => { clearTimeout(t); rechazar(e); });
  });
}

/** Guarda varias URLs sin detenerse si alguna falla; avisa el avance a las pestañas abiertas */
async function guardarTodas(nombreCache, urls, etapa) {
  const cache = await caches.open(nombreCache);
  let hechas = 0;
  const lote = 6; // unas cuantas a la vez, para no saturar la conexión del teléfono
  for (let i = 0; i < urls.length; i += lote) {
    await Promise.all(
      urls.slice(i, i + lote).map(async (url) => {
        try {
          if (!(await cache.match(url))) {
            const r = await fetch(url, { cache: 'no-cache' });
            if (r.ok) await cache.put(url, r);
          }
        } catch { /* se reintenta la próxima vez */ }
        hechas++;
      })
    );
    if (etapa) avisar({ tipo: 'progreso', etapa, hechas, total: urls.length });
  }
}

async function avisar(mensaje) {
  const pestañas = await self.clients.matchAll({ includeUncontrolled: true });
  pestañas.forEach((c) => c.postMessage(mensaje));
}

async function oferta() {
  const r = await fetch('/offline.json', { cache: 'no-cache' });
  return r.json();
}

// ── Instalación: guardar el shell ───────────────────────────────────────────

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    (async () => {
      const datos = await oferta();
      const cache = await caches.open(CACHE_SHELL);
      const estaticos = new Set(datos.shell);

      // Cada página trae en su HTML la lista de scripts y hojas de estilo que usa
      for (const pagina of datos.paginas) {
        try {
          const r = await fetch(pagina, { cache: 'no-cache' });
          if (!r.ok) continue;
          const html = await r.clone().text();
          await (await caches.open(CACHE_PAGINAS)).put(pagina, r);
          for (const m of html.matchAll(/(?:src|href)="(\/_next\/static\/[^"]+)"/g)) estaticos.add(m[1]);
        } catch { /* sin red al instalar: se guardará al navegar */ }
      }

      // Las fuentes (next/font) vienen dentro de las hojas de estilo
      for (const url of [...estaticos].filter((u) => u.endsWith('.css'))) {
        try {
          const css = await (await fetch(url)).text();
          for (const m of css.matchAll(/url\((\/_next\/static\/media\/[^)]+)\)/g)) estaticos.add(m[1]);
        } catch { /* nada */ }
      }

      await Promise.all([...estaticos].map((u) => cache.add(u).catch(() => {})));
      await self.skipWaiting(); // la versión nueva toma el control sin esperar
    })()
  );
});

// ── Activación: borrar shells de versiones viejas ───────────────────────────

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      for (const nombre of await caches.keys()) {
        if (!CACHES_VIGENTES.includes(nombre)) await caches.delete(nombre);
      }
      await self.clients.claim();
    })()
  );
});

// ── Mensajes desde la página (src/components/AppSinConexion.tsx) ────────────

self.addEventListener('message', (evento) => {
  const { tipo, idioma } = evento.data || {};
  // "preparar": lecturas de la semana + imágenes del Rosario + Biblia en el idioma pedido
  if (tipo === 'preparar') evento.waitUntil(prepararPaquete(idioma === 'en' ? 'en' : 'es', evento.data.completo));
  // "lecturas": solo refrescar las lecturas de la semana (cada vez que se abre la app con red)
  if (tipo === 'lecturas') evento.waitUntil(guardarLecturasDeLaSemana());
  // "biblia": guardar la Biblia en otro idioma (al leerla en inglés, por ejemplo)
  if (tipo === 'biblia') evento.waitUntil(guardarBiblia(idioma === 'en' ? 'en' : 'es'));
});

/** Lecturas desde el domingo de esta semana hasta 7 días adelante, en los dos idiomas */
async function guardarLecturasDeLaSemana() {
  const diaSemana = new Date(`${hoyEnQueretaro()}T12:00:00`).getDay(); // 0 = domingo
  const cache = await caches.open(CACHE_LECTURAS);
  const pedidos = [];
  for (let d = -diaSemana; d <= 7; d++) {
    for (const lang of ['es', 'en']) {
      const fecha = hoyEnQueretaro(d);
      const clave = new Request(`/__lecturas/${fecha}/${lang}`);
      pedidos.push(
        (async () => {
          const guardada = await cache.match(clave);
          // Ya está y es buena: no se vuelve a pedir (las lecturas de un día no cambian)
          if (guardada && !(await guardada.clone().json()).isFallback) return;
          try {
            const r = await fetch(`/api/mass-readings?date=${fecha}&lang=${lang}`);
            if (r.ok && !(await r.clone().json()).isFallback) await cache.put(clave, r);
          } catch { /* sin red */ }
        })()
      );
    }
  }
  await Promise.all(pedidos);
  avisar({ tipo: 'progreso', etapa: 'lecturas', hechas: 1, total: 1 });
}

async function guardarBiblia(idioma) {
  const datos = await oferta();
  await guardarTodas(CACHE_BIBLIA, ['/biblia/libros.json', '/biblia/meta.json', ...datos.biblia[idioma]], `biblia-${idioma}`);
}

/** Imágenes del Rosario que ya no están en la lista (p. ej. una que se reemplazó): se borran del teléfono */
async function quitarImagenesViejas(vigentes) {
  const cache = await caches.open(CACHE_IMAGENES);
  const lista = new Set(vigentes);
  for (const peticion of await cache.keys()) {
    const ruta = new URL(peticion.url).pathname;
    if (ruta.startsWith('/rosary-art/') && !lista.has(ruta)) await cache.delete(peticion);
  }
}

async function prepararPaquete(idioma, completo) {
  const datos = await oferta();
  await guardarLecturasDeLaSemana();
  await guardarTodas(CACHE_IMAGENES, datos.rosario, 'rosario');
  await quitarImagenesViejas(datos.rosario);
  await guardarBiblia(idioma);
  if (completo) await guardarBiblia(idioma === 'es' ? 'en' : 'es');
  avisar({ tipo: 'listo', version: VERSION });
}

// ── Respuestas ──────────────────────────────────────────────────────────────

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;
  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return; // solo lo de nuestro sitio

  // Datos internos de Next para navegar sin recargar: si falla, Next recarga la página
  // completa y entonces sí respondemos con la copia guardada
  if (peticion.headers.get('RSC') || url.searchParams.has('_rsc')) return;

  // Donativos (Stripe): siempre a la red y sin copia guardada
  if (url.pathname.startsWith('/api/donaciones/')) return;

  if (peticion.mode === 'navigate') return evento.respondWith(pagina(peticion, url));
  if (url.pathname === '/api/mass-readings') return evento.respondWith(lecturas(peticion, url));
  if (url.pathname === '/api/biblia') return evento.respondWith(biblia(peticion, url));
  if (url.pathname.startsWith('/api/')) return evento.respondWith(redPrimero(peticion, CACHE_API));
  if (url.pathname.startsWith('/biblia/')) return evento.respondWith(cachePrimero(peticion, CACHE_BIBLIA));
  if (url.pathname.startsWith('/rosary-art/')) return evento.respondWith(cachePrimero(peticion, CACHE_IMAGENES));
  if (url.pathname === '/cancionero.json') return evento.respondWith(cachePrimero(peticion, CACHE_SHELL));
  if (url.pathname.startsWith('/_next/static/') || /\.(png|jpe?g|webp|svg|ico|woff2?|js|css)$/.test(url.pathname)) {
    return evento.respondWith(cachePrimero(peticion, CACHE_SHELL));
  }
});

/** Páginas: red primero; sin red, la copia de esa ruta (sin importar ?modal=…) o la portada */
async function pagina(peticion, url) {
  const cache = await caches.open(CACHE_PAGINAS);
  const clave = url.pathname;
  try {
    const r = await conLimite(peticion, 4000);
    if (r.ok) cache.put(clave, r.clone());
    return r;
  } catch {
    return (await cache.match(clave)) || (await cache.match('/')) || new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Sin conexión</title>' +
        '<body style="font-family:system-ui;padding:2rem;background:#f1efea;color:#2d1d13"><h1>Sin conexión</h1>' +
        '<p>Abre la app una vez con internet para guardarla y poder usarla sin conexión.</p>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}

/** Lecturas: red primero (si trae lecturas reales); si no, la copia del mismo día e idioma */
async function lecturas(peticion, url) {
  const cache = await caches.open(CACHE_LECTURAS);
  const clave = claveLecturas(url);
  const guardada = await cache.match(clave);
  try {
    const r = await conLimite(peticion, guardada ? 5000 : 15000);
    const datos = await r.clone().json();
    if (r.ok && !datos.isFallback) {
      cache.put(clave, r.clone());
      return r;
    }
    // El servidor solo tuvo lecturas genéricas: mejor las reales guardadas
    return guardada || r;
  } catch {
    return guardada || new Response(JSON.stringify({ error: 'sin conexión' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
}

/** Biblia: el capítulo se arma con el libro guardado (igual que /api/biblia); si no está, red */
async function biblia(peticion, url) {
  const codigo = (url.searchParams.get('libro') || '').toUpperCase();
  const lang = url.searchParams.get('lang') === 'en' ? 'en' : 'es';
  if (codigo && !url.searchParams.get('cita')) {
    const cache = await caches.open(CACHE_BIBLIA);
    const [libroR, librosR, metaR] = await Promise.all([
      cache.match(`/biblia/${lang}/${codigo}.json`),
      cache.match('/biblia/libros.json').then((r) => r || caches.match('/biblia/libros.json')),
      cache.match('/biblia/meta.json').then((r) => r || caches.match('/biblia/meta.json')),
    ]);
    if (libroR && librosR && metaR) {
      const libro = await libroR.json();
      const info = (await librosR.json()).libros.find((l) => l.codigo === codigo);
      const version = (await metaR.json()).versiones[lang];
      const total = Object.keys(libro.capitulos).length;
      const cap = Math.min(Math.max(parseInt(url.searchParams.get('cap') || '1', 10) || 1, 1), total);
      const parrafos = new Set(libro.parrafos[String(cap)] || []);
      const versos = Object.entries(libro.capitulos[String(cap)] || {})
        .map(([v, texto]) => ({ cap, v: Number(v), texto, parrafo: parrafos.has(Number(v)) }))
        .sort((a, b) => a.v - b.v);
      // new Response en lugar de Response.json(): funciona también en Safari 15–16
      return new Response(JSON.stringify({
        libro: { codigo, nombre: lang === 'en' ? info.en : info.es, abreviatura: lang === 'en' ? info.enAbr : info.esAbr },
        cap,
        capitulos: total,
        versos,
        bible: { name: version.nombre, license: version.licencia, url: version.fuente, adaptation: version.adaptacion },
      }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
    }
  }
  return redPrimero(peticion, CACHE_API);
}

/** Red primero; si falla, la última copia guardada */
async function redPrimero(peticion, nombreCache) {
  const cache = await caches.open(nombreCache);
  try {
    const r = await conLimite(peticion, 8000);
    if (r.ok) cache.put(peticion, r.clone());
    return r;
  } catch {
    return (await cache.match(peticion)) || new Response(JSON.stringify({ error: 'sin conexión' }), { status: 503, headers: { 'Content-Type': 'application/json' } });
  }
}

/** Caché primero (archivos que no cambian); si no está, de la red y se guarda */
async function cachePrimero(peticion, nombreCache) {
  const guardada = await caches.match(peticion);
  if (guardada) return guardada;
  try {
    const r = await fetch(peticion);
    if (r.ok) (await caches.open(nombreCache)).put(peticion, r.clone());
    return r;
  } catch {
    return new Response('', { status: 504 });
  }
}
