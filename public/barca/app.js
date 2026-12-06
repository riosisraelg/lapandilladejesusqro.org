/* La Pandilla de Jesús — rework "La barca"
   Un solo script para las tres páginas; cada bloque revisa si su contenedor existe. */

const SITIO = "https://lapandilladejesusqro.org";
const FUENTES_CALENDARIO = ["/api/calendar", `${SITIO}/api/calendar`];
const LUGAR = "Parroquia de La Sagrada Familia";

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

/* ── Fechas ─────────────────────────────── */
const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const sumarDias = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const mismoDia = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const claveDia = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hora = (d) => d.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?a\.\s?m\./, " a. m.").replace(/\s?p\.\s?m\./, " p. m.");

function enesimoDiaDelMes(anio, mes, diaSemana, n) {
  const primero = new Date(anio, mes, 1);
  const desfase = (diaSemana - primero.getDay() + 7) % 7;
  return new Date(anio, mes, 1 + desfase + (n - 1) * 7);
}

/* ── Encuentros fijos de la comunidad ──── */
function encuentrosFijos(desde, hasta) {
  const lista = [];
  for (let d = inicioDelDia(desde); d <= hasta; d = sumarDias(d, 1)) {
    if (d.getDay() === 0) {
      lista.push({
        titulo: "Misa comunitaria",
        tipo: "Misa",
        inicio: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 13, 0),
        conHora: true,
        lugar: LUGAR,
        nota: "Nos sentamos al fondo a la izquierda, junto al altar.",
      });
    }
  }
  const meses = new Set();
  for (let d = new Date(desde.getFullYear(), desde.getMonth(), 1); d <= hasta; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
    meses.add(`${d.getFullYear()}-${d.getMonth()}`);
  }
  meses.forEach((k) => {
    const [anio, mes] = k.split("-").map(Number);
    const martes = enesimoDiaDelMes(anio, mes, 2, 1);
    martes.setHours(20, 0);
    const viernes = enesimoDiaDelMes(anio, mes, 5, 3);
    lista.push({
      titulo: "Reunión de formación",
      tipo: "Formación",
      inicio: martes,
      conHora: true,
      lugar: LUGAR,
    });
    lista.push({
      titulo: "Plática de psicología con Silvia Ocadiz",
      tipo: "Plática",
      inicio: viernes,
      conHora: false,
      lugar: LUGAR,
    });
  });
  return lista.filter((e) => e.inicio >= inicioDelDia(desde) && e.inicio <= hasta);
}

/* ── Calendario de Google (iCal) ───────── */
function tipoPorTitulo(titulo) {
  const t = titulo.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (t.includes("retiro") || t.includes("kerigma")) return "Retiro";
  if (/colecta|viveres|despensa|donacion|acopio/.test(t)) return "Colecta";
  if (/misa|eucaristia/.test(t)) return "Misa";
  if (/oracion|hora santa|rosario|adoracion/.test(t)) return "Oración";
  if (/platica|tema|charla/.test(t)) return "Plática";
  if (/formacion|reunion|asamblea/.test(t)) return "Formación";
  return "Comunidad";
}

function leerFechaIcs(valor, params) {
  const m = valor.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?$/);
  if (!m) return null;
  const [, a, mo, d, h, mi, s, z] = m;
  if (!h) return { fecha: new Date(+a, +mo - 1, +d), conHora: false };
  if (z) return { fecha: new Date(Date.UTC(+a, +mo - 1, +d, +h, +mi, +s)), conHora: true };
  // TZID local (America/Mexico_City): se toma como hora local del visitante
  return { fecha: new Date(+a, +mo - 1, +d, +h, +mi, +s), conHora: true, params };
}

function desescapar(texto) {
  return texto.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
}

function parsearIcs(texto) {
  const lineas = texto.replace(/\r\n[ \t]/g, "").split(/\r?\n/);
  const eventos = [];
  let actual = null;
  for (const linea of lineas) {
    if (linea === "BEGIN:VEVENT") { actual = {}; continue; }
    if (linea === "END:VEVENT") {
      if (actual && actual.inicio && actual.titulo && !actual.recurrente) eventos.push(actual);
      actual = null;
      continue;
    }
    if (!actual) continue;
    const i = linea.indexOf(":");
    if (i < 0) continue;
    const [nombre, ...params] = linea.slice(0, i).split(";");
    const valor = linea.slice(i + 1);
    if (nombre === "SUMMARY") actual.titulo = desescapar(valor);
    else if (nombre === "LOCATION") actual.lugar = desescapar(valor);
    else if (nombre === "DESCRIPTION") actual.descripcion = desescapar(valor);
    else if (nombre === "RRULE") actual.recurrente = true;
    else if (nombre === "DTSTART") {
      const f = leerFechaIcs(valor, params);
      if (f) { actual.inicio = f.fecha; actual.conHora = f.conHora; }
    }
  }
  return eventos.map((e) => ({ ...e, tipo: tipoPorTitulo(e.titulo) }));
}

async function cargarEventosIcs() {
  for (const url of FUENTES_CALENDARIO) {
    try {
      const control = new AbortController();
      const limite = setTimeout(() => control.abort(), 5000);
      const r = await fetch(url, { signal: control.signal, cache: "no-store" });
      clearTimeout(limite);
      if (!r.ok) continue;
      const texto = await r.text();
      if (!texto.includes("BEGIN:VCALENDAR")) continue;
      return parsearIcs(texto);
    } catch {
      /* siguiente fuente */
    }
  }
  return null;
}

/* Eventos que la página agrega por su cuenta, en window.EVENTOS_EXTRA (el sitio Next calcula las
   Misas de precepto: src/data/preceptoData.ts). Formato: { titulo, tipo, fecha: "YYYY-MM-DD",
   hora?: "HH:MM", lugar?, nota? } */
function eventosExtra(desde, hasta) {
  return (window.EVENTOS_EXTRA || [])
    .map((x) => {
      const [a, m, d] = x.fecha.split("-").map(Number);
      const [h, min] = (x.hora || "").split(":").map(Number);
      const conHora = Number.isFinite(h);
      return { titulo: x.titulo, tipo: x.tipo || tipoPorTitulo(x.titulo), inicio: new Date(a, m - 1, d, conHora ? h : 0, conHora ? min || 0 : 0), conHora, lugar: x.lugar || LUGAR, nota: x.nota };
    })
    .filter((e) => e.inicio >= inicioDelDia(desde) && e.inicio <= hasta);
}

async function eventosEntre(desde, hasta) {
  const fijos = [...encuentrosFijos(desde, hasta), ...eventosExtra(desde, hasta)];
  const ics = await cargarEventosIcs();
  const externos = (ics || []).filter((e) => e.inicio >= inicioDelDia(desde) && e.inicio <= hasta);
  // Si el calendario ya trae la misa o la reunión de ese día, no la duplicamos
  const fijosSinDuplicar = fijos.filter((f) => !externos.some((e) => mismoDia(e.inicio, f.inicio) && e.tipo === f.tipo));
  const todos = [...externos, ...fijosSinDuplicar].sort((a, b) => a.inicio - b.inicio);
  return { eventos: todos, enVivo: ics !== null };
}

/* ── Plantillas ────────────────────────── */
const escapar = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function enlaceGoogle(e) {
  const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  let fechas;
  if (e.conHora) {
    const fin = new Date(e.inicio.getTime() + 90 * 60000);
    fechas = `${f(e.inicio)}/${f(fin)}`;
  } else {
    const k = claveDia(e.inicio).replace(/-/g, "");
    fechas = `${k}/${claveDia(sumarDias(e.inicio, 1)).replace(/-/g, "")}`;
  }
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.titulo, dates: fechas, location: e.lugar || LUGAR });
  return `https://calendar.google.com/calendar/render?${p}`;
}

function htmlEvento(e, { acciones = false } = {}) {
  const hoy = mismoDia(e.inicio, new Date());
  const cuando = e.conHora ? hora(e.inicio) : "Hora por confirmar";
  const lugar = (e.lugar || LUGAR).split(",")[0];
  return `
    <li class="evento${hoy ? " es-hoy" : ""}">
      <div class="evento-fecha" aria-hidden="true">
        <b>${e.inicio.getDate()}</b>
        <span>${hoy ? "hoy" : DIAS_CORTOS[e.inicio.getDay()]}</span>
      </div>
      <div>
        <h3>${escapar(e.titulo)}</h3>
        <p><span class="sr-only">${DIAS[e.inicio.getDay()]} ${e.inicio.getDate()} de ${MESES[e.inicio.getMonth()]}, </span>${cuando} en ${escapar(lugar)}</p>
        ${e.nota ? `<p>${escapar(e.nota)}</p>` : ""}
        <span class="etiqueta" data-tipo="${escapar(e.tipo)}">${escapar(e.tipo)}</span>
        ${acciones ? `<div class="evento-acciones"><a href="${enlaceGoogle(e)}" target="_blank" rel="noopener" data-evento="${escapar(JSON.stringify({ titulo: e.titulo, tipo: e.tipo, fecha: claveDia(e.inicio), hora: e.conHora ? `${String(e.inicio.getHours()).padStart(2, "0")}:${String(e.inicio.getMinutes()).padStart(2, "0")}` : null, lugar: e.lugar, nota: e.nota }))}">Ver y agregar a mi calendario</a>${e.conHora ? "" : `<a href="https://wa.me/5214422497485?text=${encodeURIComponent(`Hola, ¿a qué hora es "${e.titulo}" el ${e.inicio.getDate()} de ${MESES[e.inicio.getMonth()]}?`)}" target="_blank" rel="noopener">Preguntar la hora</a>`}</div>` : ""}
      </div>
    </li>`;
}

/* ── Menú ──────────────────────────────── */
function iniciarMenu() {
  const encabezado = document.querySelector(".encabezado");
  const boton = document.querySelector(".menu-boton");
  if (!encabezado || !boton) return;
  const cerrar = () => {
    encabezado.classList.remove("abierto");
    boton.setAttribute("aria-expanded", "false");
    boton.setAttribute("aria-label", "Abrir menú");
  };
  boton.addEventListener("click", () => {
    const abierto = encabezado.classList.toggle("abierto");
    boton.setAttribute("aria-expanded", String(abierto));
    boton.setAttribute("aria-label", abierto ? "Cerrar menú" : "Abrir menú");
  });
  encabezado.querySelectorAll(".menu-movil a").forEach((a) => a.addEventListener("click", cerrar));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrar(); });
}

/* ── Inicio: próximo encuentro ─────────── */
function iniciarProximo() {
  const caja = document.querySelector("[data-proximo]");
  if (!caja) return;
  const ahora = new Date();
  const proximos = encuentrosFijos(ahora, sumarDias(ahora, 45))
    .filter((e) => !e.conHora || e.inicio.getTime() + 90 * 60000 > ahora.getTime())
    .sort((a, b) => a.inicio - b.inicio);
  const [primero, ...resto] = proximos;
  if (!primero) return;

  const dias = Math.round((inicioDelDia(primero.inicio) - inicioDelDia(ahora)) / 86400000);
  const relativo = dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : `En ${dias} días`;
  const cuando = primero.conHora ? hora(primero.inicio) : "Hora por confirmar";
  // Cada variante del diseño usa solo algunos de estos huecos
  const poner = (sel, valor, html = false) => {
    const nodo = caja.querySelector(sel);
    if (nodo) nodo[html ? "innerHTML" : "textContent"] = valor;
  };

  poner("[data-dia]", primero.inicio.getDate());
  poner("[data-dia-semana]", DIAS_CORTOS[primero.inicio.getDay()]);
  poner("[data-mes]", `${DIAS[primero.inicio.getDay()]}<span>${relativo}</span>`, true);
  poner("[data-titulo]", primero.titulo);
  poner("[data-detalle]", `${cuando} · ${MESES[primero.inicio.getMonth()]}`);
  poner("[data-cuando]", `${relativo} · ${cuando}`);
  poner("[data-despues]", resto.slice(0, 2).map((e) =>
    `<li><b>${escapar(e.titulo)}</b><span>${DIAS_CORTOS[e.inicio.getDay()]} ${e.inicio.getDate()} ${MESES[e.inicio.getMonth()].slice(0, 3)}</span></li>`
  ).join(""), true);
}

/* ── Inicio: esta semana ───────────────── */
async function iniciarSemana() {
  const lista = document.querySelector("[data-semana]");
  if (!lista) return;
  const hoy = inicioDelDia(new Date());
  const fin = sumarDias(hoy, 7);
  const { eventos, enVivo } = await eventosEntre(hoy, fin);
  lista.setAttribute("aria-busy", "false");
  lista.innerHTML = eventos.length
    ? eventos.map((e) => htmlEvento(e)).join("")
    : `<li class="vacio">No hay nada agendado estos 7 días. Escríbenos por <a href="https://wa.me/5214422497485" target="_blank" rel="noopener">WhatsApp</a> y te contamos qué sigue.</li>`;
  const nota = document.querySelector("[data-fuente]");
  if (nota) {
    nota.textContent = enVivo
      ? "Actualizado desde el calendario de la comunidad."
      : "Mostramos los encuentros fijos. Los eventos especiales aparecen en el calendario completo.";
  }
}

/* ── Inicio: misterios del Rosario de hoy ─ */
function iniciarRosario() {
  const nodo = document.querySelector("[data-misterios]");
  if (!nodo) return;
  const porDia = ["Gloriosos", "Gozosos", "Dolorosos", "Gloriosos", "Luminosos", "Dolorosos", "Gozosos"];
  nodo.textContent = `Hoy ${DIAS[new Date().getDay()]}: misterios ${porDia[new Date().getDay()]}`;
}

/* ── Página de calendario ──────────────── */
function iniciarCalendario() {
  const raiz = document.querySelector("[data-calendario]");
  if (!raiz) return;

  const estado = {
    mes: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    elegido: inicioDelDia(new Date()),
    filtro: "Todos",
    eventos: [],
    enVivo: false,
  };

  const titulo = raiz.querySelector("[data-mes-titulo]");
  const dias = raiz.querySelector("[data-dias]");
  const agendaTitulo = document.querySelector("[data-agenda-titulo]");
  const agenda = document.querySelector("[data-agenda]");
  const filtros = document.querySelector("[data-filtros]");
  const fuente = document.querySelector("[data-fuente]");

  const visibles = () => estado.eventos.filter((e) => estado.filtro === "Todos" || e.tipo === estado.filtro);

  function pintarFiltros() {
    const tipos = ["Todos", ...new Set(estado.eventos.map((e) => e.tipo))];
    filtros.innerHTML = tipos.map((t) =>
      `<button type="button" class="filtro" aria-pressed="${t === estado.filtro}" data-tipo="${escapar(t)}">${escapar(t)}</button>`
    ).join("");
  }

  function pintarMes() {
    titulo.textContent = `${MESES[estado.mes.getMonth()]} ${estado.mes.getFullYear()}`;
    const inicio = sumarDias(estado.mes, -((estado.mes.getDay() + 6) % 7)); // semanas de lunes a domingo
    const hoy = new Date();
    const porDia = {};
    visibles().forEach((e) => { (porDia[claveDia(e.inicio)] ||= []).push(e); });
    let html = "";
    for (let i = 0; i < 42; i++) {
      const d = sumarDias(inicio, i);
      const lista = porDia[claveDia(d)] || [];
      const fuera = d.getMonth() !== estado.mes.getMonth();
      const etiqueta = `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}${lista.length ? `, ${lista.length} ${lista.length === 1 ? "evento" : "eventos"}` : ""}`;
      html += `<button type="button" class="cal-dia${fuera ? " fuera" : ""}${mismoDia(d, hoy) ? " hoy" : ""}" aria-pressed="${mismoDia(d, estado.elegido)}" aria-label="${etiqueta}" data-fecha="${claveDia(d)}">
        <span>${d.getDate()}</span>
        <span class="cal-puntos" aria-hidden="true">${lista.slice(0, 3).map(() => "<i></i>").join("")}</span>
      </button>`;
    }
    dias.innerHTML = html;
  }

  function pintarAgenda() {
    const delDia = visibles().filter((e) => mismoDia(e.inicio, estado.elegido));
    const finMes = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + 1, 7, 23, 59);
    if (delDia.length) {
      agendaTitulo.textContent = `${DIAS[estado.elegido.getDay()]} ${estado.elegido.getDate()} de ${MESES[estado.elegido.getMonth()]}`;
      agenda.innerHTML = delDia.map((e) => htmlEvento(e, { acciones: true })).join("");
      return;
    }
    // Sin eventos ese día: mostramos lo que sigue en el mes
    const siguientes = visibles().filter((e) => e.inicio >= estado.elegido && e.inicio <= finMes).slice(0, 6);
    agendaTitulo.textContent = `Después del ${estado.elegido.getDate()} de ${MESES[estado.elegido.getMonth()]}`;
    agenda.innerHTML = siguientes.length
      ? siguientes.map((e) => htmlEvento(e, { acciones: true })).join("")
      : `<li class="vacio">No hay más eventos en las próximas semanas con este filtro. Revisa el mes siguiente o escríbenos por <a href="https://wa.me/5214422497485" target="_blank" rel="noopener">WhatsApp</a>.</li>`;
  }

  async function cargar() {
    const desde = sumarDias(estado.mes, -7);
    const hasta = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + 1, 7, 23, 59);
    agenda.setAttribute("aria-busy", "true");
    const r = await eventosEntre(desde, hasta);
    estado.eventos = r.eventos;
    estado.enVivo = r.enVivo;
    agenda.setAttribute("aria-busy", "false");
    if (!estado.eventos.some((e) => e.tipo === estado.filtro)) estado.filtro = "Todos";
    fuente.textContent = r.enVivo
      ? "Actualizado desde el calendario de la comunidad."
      : "No pudimos conectar con el calendario de Google; mostramos los encuentros fijos de cada mes.";
    pintarFiltros();
    pintarMes();
    pintarAgenda();
  }

  function moverMes(n) {
    estado.mes = new Date(estado.mes.getFullYear(), estado.mes.getMonth() + n, 1);
    estado.elegido = estado.mes;
    cargar();
  }

  raiz.querySelector("[data-anterior]").addEventListener("click", () => moverMes(-1));
  raiz.querySelector("[data-siguiente]").addEventListener("click", () => moverMes(1));
  raiz.querySelector("[data-hoy]").addEventListener("click", () => {
    estado.mes = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    estado.elegido = inicioDelDia(new Date());
    cargar();
  });
  dias.addEventListener("click", (ev) => {
    const b = ev.target.closest(".cal-dia");
    if (!b) return;
    const [a, m, d] = b.dataset.fecha.split("-").map(Number);
    estado.elegido = new Date(a, m - 1, d);
    if (estado.elegido.getMonth() !== estado.mes.getMonth()) {
      estado.mes = new Date(a, m - 1, 1);
      cargar();
      return;
    }
    pintarMes();
    pintarAgenda();
    dias.querySelector(`[data-fecha="${b.dataset.fecha}"]`)?.focus();
  });
  // "Ver y agregar": el sitio abre la ventana del evento (Google, Apple, Outlook, Yahoo, copiar
  // enlace) escuchando "pandilla:evento"; si nadie la atiende (prototipo solo), sigue el enlace a Google
  agenda.addEventListener("click", (ev) => {
    const a = ev.target.closest("a[data-evento]");
    if (!a) return;
    const aviso = new CustomEvent("pandilla:evento", { detail: JSON.parse(a.dataset.evento), cancelable: true });
    if (!window.dispatchEvent(aviso)) ev.preventDefault();
  });

  filtros.addEventListener("click", (ev) => {
    const b = ev.target.closest(".filtro");
    if (!b) return;
    estado.filtro = b.dataset.tipo;
    pintarFiltros();
    pintarMes();
    pintarAgenda();
  });

  cargar();
}

/* ── Escena del hero: encuadre más cerrado en pantallas chicas ── */
function iniciarEscena() {
  const svg = document.querySelector("svg[data-viewbox-movil]");
  if (!svg) return;
  const completo = svg.getAttribute("viewBox");
  const movil = svg.dataset.viewboxMovil;
  const consulta = window.matchMedia("(max-width: 640px)");
  const aplicar = () => svg.setAttribute("viewBox", consulta.matches ? movil : completo);
  consulta.addEventListener("change", aplicar);
  aplicar();
}

/* ── Propuesta C: las barcas navegan mientras se hace scroll ── */
function iniciarTravesia() {
  const raiz = document.querySelector("[data-travesia]");
  if (!raiz || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const barcas = [...raiz.querySelectorAll(".viaje[data-vel]")].filter((b) => b.dataset.vel !== "0");
  let pendiente = false;
  const mover = () => {
    pendiente = false;
    const recorrido = document.documentElement.scrollHeight - window.innerHeight;
    const avance = recorrido > 0 ? window.scrollY / recorrido : 0;
    barcas.forEach((b) => { b.style.translate = `${(avance * Number(b.dataset.vel)).toFixed(1)}px 0`; });
  };
  window.addEventListener("scroll", () => {
    if (!pendiente) { pendiente = true; requestAnimationFrame(mover); }
  }, { passive: true });
  mover();
}

window.PandillaApp = {
  iniciar() {
    document.querySelectorAll("[data-anio]").forEach((n) => { n.textContent = new Date().getFullYear(); });
    iniciarMenu();
    iniciarProximo();
    iniciarSemana();
    iniciarRosario();
    iniciarCalendario();
    iniciarEscena();
    iniciarTravesia();
  },
};
if (!window.HERO_MANUAL) window.PandillaApp.iniciar();
