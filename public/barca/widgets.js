/* Widgets rápidos junto a "Próximo encuentro": tiempo y color litúrgico real, lecturas del día,
   misterios del rosario y día de vírgenes y santos. */
(function () {
  "use strict";

  const SITIO = "https://lapandilladejesusqro.org";
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

  // Misma regla que el Rosario del sitio (src/data/oracionesData.ts → getMysteryTypeForDay)
  function misteriosDelDia(fecha) {
    const mes = fecha.getMonth() + 1, dia = fecha.getDate();
    if ((mes === 12 && dia === 25) || (mes === 3 && dia === 25)) return "gozosos";
    if ((mes === 8 && dia === 15) || (mes === 11 && dia === 1)) return "gloriosos";
    if (mes === 9 && dia === 15) return "dolorosos";
    return ["gloriosos", "gozosos", "dolorosos", "gloriosos", "luminosos", "dolorosos", "gozosos"][fecha.getDay()];
  }
  const MISTERIOS = {
    gozosos: ["La Anunciación", "La Visitación de María a Isabel", "El Nacimiento de Jesús", "La Presentación en el Templo", "El Niño perdido y hallado en el Templo"],
    dolorosos: ["La Oración en el Huerto", "La Flagelación", "La Coronación de espinas", "Jesús con la cruz a cuestas", "La Crucifixión y muerte de Jesús"],
    gloriosos: ["La Resurrección", "La Ascensión", "La venida del Espíritu Santo", "La Asunción de María", "La Coronación de María"],
    luminosos: ["El Bautismo en el Jordán", "Las bodas de Caná", "El anuncio del Reino", "La Transfiguración", "La institución de la Eucaristía"],
  };

  // Significado de cada color litúrgico (Misal Romano, IGMR §346)
  const SIGNIFICADO_COLOR = {
    blanco: "Ornamentos blancos: gozo y pureza (Navidad, Pascua, fiestas de Cristo, la Virgen y santos no mártires).",
    rojo: "Ornamentos rojos: sangre de los mártires, Pasión del Señor y fuego del Espíritu Santo.",
    verde: "Ornamentos verdes: esperanza y crecimiento en el caminar diario del Tiempo Ordinario.",
    morado: "Ornamentos morados: preparación, oración y conversión en Adviento y Cuaresma.",
    rosa: "Ornamentos rosas: alegría en el ecuador de Adviento (Gaudete) o Cuaresma (Laetare).",
  };

  const IDEA_TIEMPO = {
    Adviento: "Preparamos el camino al Señor que viene.",
    Navidad: "Dios se hace uno de nosotros.",
    Cuaresma: "Tiempo de conversión, oración y caridad.",
    "Triduo Pascual": "Acompañamos a Jesús en su pasión, muerte y resurrección.",
    Pascua: "¡Cristo ha resucitado!",
    "Tiempo Ordinario": "Caminamos con Jesús en lo de todos los días.",
  };

  function normalizarColor(raw) {
    const c = (raw || "").toLowerCase().trim();
    if (c === "red" || c === "rojo") return "rojo";
    if (c === "white" || c === "blanco") return "blanco";
    if (c === "purple" || c === "violet" || c === "morado") return "morado";
    if (c === "rose" || c === "pink" || c === "rosa") return "rosa";
    if (c === "green" || c === "verde") return "verde";
    return null;
  }

  // Usa los datos reales de la API litúrgica (color y tiempo) y solo cae a heurística si faltan
  function tiempoLiturgico(d) {
    const dia = (d && d.liturgicalDay) || "";
    const n = dia.toLowerCase();
    const temporadaApi = (d && d.liturgicalSeason) || "";
    const colorApi = normalizarColor(d && d.liturgicalColor);

    const esMartir = n.includes("mártir") || n.includes("martir");
    const esVirgen = n.includes("virgen") || n.includes("maría") || n.includes("guadalupe") || n.includes("inmaculada") || n.includes("nuestra señora");
    const esSanto = /\b(san|santa|santos|santas|beato|beata|apóstol|apostol)\b/.test(n);

    let tono = colorApi;
    if (!tono) {
      if (n.includes("adviento") || n.includes("cuaresma") || n.includes("ceniza")) tono = "morado";
      else if (esMartir || n.includes("ramos") || n.includes("viernes santo") || n.includes("pentecost")) tono = "rojo";
      else if (esVirgen || n.includes("navidad") || n.includes("epifan") || n.includes("pascua") || n.includes("sagrada familia")) tono = "blanco";
      else tono = "verde";
    }

    let etiquetaTiempo = temporadaApi || "Tiempo Ordinario";
    if (esMartir) etiquetaTiempo = temporadaApi ? `${temporadaApi} · Fiesta de mártires` : "Fiesta de mártires";
    else if (esVirgen) etiquetaTiempo = temporadaApi ? `${temporadaApi} · Fiesta de la Virgen` : "Fiesta de la Virgen";
    else if (esSanto) etiquetaTiempo = temporadaApi ? `${temporadaApi} · Vírgenes y santos` : "Vírgenes y santos";

    let idea = IDEA_TIEMPO[temporadaApi] || "Caminamos con Jesús en lo de todos los días.";
    if (esMartir) idea = "Testigos del amor de Cristo hasta el final.";
    else if (esVirgen) idea = "Con María, nuestra Madre, caminamos hacia Jesús.";
    else if (esSanto) idea = "Amigos de Dios que nos muestran el camino de la santidad.";

    return {
      tiempo: etiquetaTiempo,
      color: tono.charAt(0).toUpperCase() + tono.slice(1),
      tono,
      idea,
      significado: SIGNIFICADO_COLOR[tono] || SIGNIFICADO_COLOR.verde,
      esCelebracionSanto: esMartir || esVirgen || esSanto,
    };
  }

  async function lecturasDeHoy() {
    for (const base of ["", SITIO]) {
      try {
        const control = new AbortController();
        const limite = setTimeout(() => control.abort(), 6000);
        const r = await fetch(`${base}/api/mass-readings?lang=es`, { signal: control.signal });
        clearTimeout(limite);
        if (r.ok) return await r.json();
      } catch { /* siguiente fuente */ }
    }
    return null;
  }

  const limpiar = (t) => (t || "").replace(/\s+/g, " ").trim();
  const escapar = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  // Algunas citas vienen como texto genérico ("Evangelio"): solo se muestran si traen libro y capítulo
  const esCita = (t) => /\d/.test(t || "");

  function iniciar(raiz) {
    if (!raiz || raiz.__detenerWidgets) return raiz && raiz.__detenerWidgets;
    let vivo = true;
    const hoy = new Date();

    // Rosario (no depende de la red)
    const tipo = misteriosDelDia(hoy);
    const ros = raiz.querySelector("[data-widget-rosario]");
    if (ros) {
      ros.querySelector("[data-misterios-tipo]").textContent = `Misterios ${tipo}`;
      ros.querySelector("[data-misterios-dia]").textContent = `Hoy ${DIAS[hoy.getDay()]}`;
      ros.querySelector("[data-misterios-lista]").innerHTML = MISTERIOS[tipo].map((m) => `<li>${escapar(m)}</li>`).join("");
      ros.querySelector("a").setAttribute("href", `${location.protocol === "file:" ? SITIO : ""}/?modal=oraciones&deck=rosario&misterio=${tipo}`);
    }

    // Lecturas, tiempo litúrgico y santoral (de la API)
    lecturasDeHoy().then((d) => {
      if (!vivo) return;
      const lec = raiz.querySelector("[data-widget-lecturas]");
      const tem = raiz.querySelector("[data-widget-tema]");
      const san = raiz.querySelector("[data-widget-santos]");
      if (!d) {
        lec && lec.classList.add("sin-datos");
        tem && tem.classList.add("sin-datos");
        if (san) {
          san.querySelector("[data-santos-titulo]").textContent = "Vírgenes y santos de nuestra comunidad";
          san.querySelector("[data-santos-lista]").innerHTML = "<li>Virgen del Carmen</li><li>San Carlo Acutis</li>";
        }
        return;
      }
      if (lec) {
        const cita = (sec, generico) => (sec && esCita(sec.citation) ? limpiar(sec.citation) : generico);
        const respuesta = d.psalm && limpiar(d.psalm.response);
        const citaSalmo = cita(d.psalm, "Salmo del día");
        const textoSalmo = respuesta ? `R. ${respuesta} (${citaSalmo})` : citaSalmo;
        const filas = [
          ["Primera lectura", cita(d.firstReading, "Del Antiguo Testamento")],
          ["Salmo responsorial", textoSalmo],
          d.secondReading ? ["Segunda lectura", cita(d.secondReading, "De las cartas apostólicas")] : null,
          ["Evangelio", cita(d.gospel, "Palabra de Jesús para hoy")],
        ].filter(Boolean);
        lec.querySelector("[data-lecturas-lista]").innerHTML =
          filas.map(([k, v]) => `<li><span>${k}</span><b>${escapar(v)}</b></li>`).join("");
        lec.classList.add("listo");
      }
      const dia = limpiar(d.liturgicalDay);
      const t = tiempoLiturgico(d);
      if (tem) {
        tem.querySelector("[data-tema-dia]").textContent = dia || t.tiempo;
        tem.querySelector("[data-tema-tiempo]").textContent = t.tiempo;
        tem.querySelector("[data-tema-color]").textContent = `Color ${t.color.toLowerCase()}`;
        tem.querySelector("[data-tema-idea]").textContent = t.idea;
        const sig = tem.querySelector("[data-tema-significado]");
        if (sig) sig.textContent = t.significado;
        tem.dataset.tono = t.tono;
        tem.classList.add("listo");
      }
      if (san) {
        const lista = [];
        if (t.esCelebracionSanto && dia) lista.push(dia);
        if (Array.isArray(d.saints)) {
          for (const nombre of d.saints) {
            const limpio = limpiar(nombre);
            if (limpio && !lista.some((x) => x.toLowerCase() === limpio.toLowerCase())) {
              lista.push(limpio);
            }
          }
        } else if (d.saint && limpiar(d.saint) && limpiar(d.saint) !== "Santos del Día") {
          lista.push(limpiar(d.saint));
        }
        const tituloEl = san.querySelector("[data-santos-titulo]");
        const listaEl = san.querySelector("[data-santos-lista]");
        if (lista.length > 0) {
          tituloEl.textContent = lista[0];
          listaEl.innerHTML = lista.slice(0, 6).map((s) => `<li>${escapar(s)}</li>`).join("");
        } else {
          tituloEl.textContent = "Estampitas de vírgenes y santos";
          listaEl.innerHTML = "<li>Virgen del Carmen</li><li>San Carlo Acutis</li>";
        }
        san.classList.add("listo");
      }
    });

    function detener() { vivo = false; delete raiz.__detenerWidgets; }
    raiz.__detenerWidgets = detener;
    return detener;
  }

  window.WidgetsDia = { iniciar };
  if (!window.HERO_MANUAL) iniciar(document.querySelector("[data-widgets]"));
})();
