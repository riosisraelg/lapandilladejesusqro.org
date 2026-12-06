/* Widgets rápidos junto a "Próximo encuentro": lecturas del día, tiempo litúrgico y misterios del rosario.
   Se pueden iniciar y detener (la portada en Next los monta al cargar). */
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

  // Tiempo litúrgico a partir del nombre del día (lo da la API de lecturas)
  function tiempoLiturgico(nombre) {
    const n = (nombre || "").toLowerCase();
    if (n.includes("adviento")) return { tiempo: "Adviento", color: "Morado", tono: "morado", idea: "Preparamos el camino al Señor que viene." };
    if (n.includes("navidad") || n.includes("epifan") || n.includes("sagrada familia")) return { tiempo: "Navidad", color: "Blanco", tono: "blanco", idea: "Dios se hace uno de nosotros." };
    if (n.includes("cuaresma") || n.includes("ceniza")) return { tiempo: "Cuaresma", color: "Morado", tono: "morado", idea: "Tiempo de conversión, oración y caridad." };
    if (n.includes("ramos") || n.includes("santo") && n.includes("semana") || n.includes("viernes santo")) return { tiempo: "Semana Santa", color: "Rojo", tono: "rojo", idea: "Acompañamos a Jesús en su pasión." };
    if (n.includes("pascua") || n.includes("ascensi")) return { tiempo: "Pascua", color: "Blanco", tono: "blanco", idea: "¡Cristo ha resucitado!" };
    if (n.includes("pentecost")) return { tiempo: "Pentecostés", color: "Rojo", tono: "rojo", idea: "Ven, Espíritu Santo." };
    if (n.includes("mártir") || n.includes("martir")) return { tiempo: "Fiesta de mártires", color: "Rojo", tono: "rojo", idea: "Testigos del amor hasta el final." };
    if (n.includes("virgen") || n.includes("maría") || n.includes("guadalupe") || n.includes("inmaculada")) return { tiempo: "Fiesta de la Virgen", color: "Blanco", tono: "blanco", idea: "Con María, a Jesús." };
    return { tiempo: "Tiempo Ordinario", color: "Verde", tono: "verde", idea: "Caminamos con Jesús en lo de todos los días." };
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

    // Lecturas y tiempo litúrgico (de la API)
    lecturasDeHoy().then((d) => {
      if (!vivo) return;
      const lec = raiz.querySelector("[data-widget-lecturas]");
      const tem = raiz.querySelector("[data-widget-tema]");
      if (!d) {
        lec && lec.classList.add("sin-datos");
        tem && tem.classList.add("sin-datos");
        return;
      }
      if (lec) {
        // Siempre las tres partes; la cita solo cuando la API trae libro y capítulo
        const cita = (sec, generico) => (sec && esCita(sec.citation) ? limpiar(sec.citation) : generico);
        const respuesta = d.psalm && limpiar(d.psalm.response);
        const filas = [
          ["Primera lectura", cita(d.firstReading, "Del Antiguo Testamento")],
          ["Salmo responsorial", respuesta ? `R. ${respuesta}` : cita(d.psalm, "Respondemos cantando")],
          d.secondReading ? ["Segunda lectura", cita(d.secondReading, "De las cartas apostólicas")] : null,
          ["Evangelio", cita(d.gospel, "Palabra de Jesús para hoy")],
        ].filter(Boolean);
        lec.querySelector("[data-lecturas-lista]").innerHTML =
          filas.map(([k, v]) => `<li><span>${k}</span><b>${escapar(v)}</b></li>`).join("");
        lec.classList.add("listo");
      }
      if (tem) {
        const dia = limpiar(d.liturgicalDay);
        const t = tiempoLiturgico(dia);
        tem.querySelector("[data-tema-dia]").textContent = dia || t.tiempo;
        tem.querySelector("[data-tema-tiempo]").textContent = t.tiempo;
        tem.querySelector("[data-tema-color]").textContent = `Color ${t.color.toLowerCase()}`;
        tem.querySelector("[data-tema-idea]").textContent = t.idea;
        tem.dataset.tono = t.tono;
        tem.classList.add("listo");
      }
    });

    function detener() { vivo = false; delete raiz.__detenerWidgets; }
    raiz.__detenerWidgets = detener;
    return detener;
  }

  window.WidgetsDia = { iniciar };
  if (!window.HERO_MANUAL) iniciar(document.querySelector("[data-widgets]"));
})();
