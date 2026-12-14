/* Barcas de La Pandilla navegando sobre las olas del prototipo "La barca".
   Uso: <div class="horizonte"><svg class="horizonte-barcas" aria-hidden="true" focusable="false"></svg></div>
   La ola de enfrente se rellena con el color de la sección siguiente (triplay) y lo de arriba de la ola
   del fondo queda transparente: así sirve de transición entre el encabezado (o el hero) y la página.
   Cada visita arma una flota al azar: cuántas barcas, en qué ola y cuáles llevan rosario (al menos una). */
(function () {
  "use strict";

  const NS = "http://www.w3.org/2000/svg";

  // La barca real de la Pandilla (MDF cortado con láser), calcada de la foto. Origen en la flotación, al centro.
  const DEFS = `
        <linearGradient id="mdf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--m-casco-alto)"/>
          <stop offset="1" stop-color="var(--m-casco)"/>
        </linearGradient>
        <g id="barca">
          <g transform="scale(0.238) translate(-830 -832)">
            <!-- la otra tabla del casco: la misma silueta que la de enfrente, un poco más atrás y en sombra
                 (así la popa y la proa de atrás muestran su oreja y su perilla, no un bloque suelto) -->
            <path transform="translate(46 -40)" d="M118 470 L116 392 Q116 360 146 358 L254 381 Q286 390 287 422 L282 495
                     C330 507 360 514 392 520 S520 541 599 551 S850 572 1000 580 S1250 594 1380 598
                     L1382 562 Q1386 542 1410 542 L1516 552 Q1543 557 1542 586 L1540 618 Q1538 630 1526 632 L1506 634 Q1498 636 1498 650
                     C1496 705 1482 778 1444 826 Q1424 850 1394 851 L340 857
                     C300 856 272 842 250 818 C200 760 160 680 138 600 C128 560 120 515 118 470 Z" fill="var(--m-hondo)" stroke="var(--m-canto)" stroke-width="4" stroke-linejoin="round"/>
            <!-- cruz -->
            <path d="M538 4 h58 v608 h-58 z" fill="var(--m-cruz)"/>
            <rect x="420" y="112" width="314" height="62" rx="14" fill="var(--m-cruz)"/>
            <path d="M542 8 v104 M542 174 v438 M424 116 h310" stroke="var(--m-canto)" stroke-width="4" opacity=".6"/>

            <!-- costado: oreja de popa, cubierta, perilla y muesca de proa -->
            <path d="M118 470 L116 392 Q116 360 146 358 L254 381 Q286 390 287 422 L282 495
                     C330 507 360 514 392 520 S520 541 599 551 S850 572 1000 580 S1250 594 1380 598
                     L1382 562 Q1386 542 1410 542 L1516 552 Q1543 557 1542 586 L1540 618 Q1538 630 1526 632 L1506 634 Q1498 636 1498 650
                     C1496 705 1482 778 1444 826 Q1424 850 1394 851 L340 857
                     C300 856 272 842 250 818 C200 760 160 680 138 600 C128 560 120 515 118 470 Z" fill="url(#mdf)" stroke="var(--m-canto)" stroke-width="5" stroke-linejoin="round"/>
            <!-- tablas grabadas -->
            <g fill="none" stroke="var(--m-tabla)" stroke-width="3" stroke-linecap="round">
              <path d="M125 488 C190 470 250 482 283 478"/>
              <path d="M142 545 C300 585 600 605 900 620 S1300 640 1444 637"/>
              <path d="M161 604 C350 640 650 670 900 690 S1300 712 1492 700"/>
              <path d="M185 690 C400 725 700 760 900 772 S1300 795 1450 795"/>
              <path d="M215 775 C420 800 700 828 900 836 S1250 846 1412 840"/>
              <path d="M1382 600 C1420 640 1440 700 1430 760"/>
            </g>
            <!-- ranuras del ensamble -->
            <g fill="var(--m-ranura)">
              <rect x="350" y="650" width="90" height="20" rx="2"/><rect x="620" y="652" width="100" height="19" rx="2"/><rect x="900" y="652" width="105" height="20" rx="2"/><rect x="1195" y="652" width="105" height="20" rx="2"/>
              <rect x="362" y="812" width="93" height="17" rx="2"/><rect x="625" y="816" width="100" height="18" rx="2"/><rect x="900" y="820" width="100" height="20" rx="2"/><rect x="1185" y="827" width="110" height="18" rx="2"/>
              <rect x="185" y="605" width="16" height="90" rx="2" transform="rotate(-14 193 650)"/><rect x="1448" y="660" width="20" height="105" rx="2"/>
            </g>
            <!-- grabado láser: el ícono de los peces y el nombre -->
            <g transform="translate(230 540) scale(0.3333)" fill="none" stroke="var(--m-grabado)" stroke-width="17" stroke-linecap="round" stroke-linejoin="round">
  <g id="pez-mitad">
    
    <path d="M182 128 C140 172 112 240 106 320 C96 400 94 470 104 530 C116 600 156 652 212 692 C252 720 300 738 360 746"/>
    
    <path d="M576 236 C545 288 455 310 335 313 C240 315 160 306 112 312"/>
    
    <path d="M576 232 C566 198 536 163 490 149 C440 135 380 127 320 122 C300 94 270 58 230 62 C194 66 172 95 178 122 C184 134 230 132 270 128 L320 122"/>
    
    <path d="M336 128 C362 160 392 186 440 188 C470 189 485 175 492 158"/>
    
    <path d="M552 228 C450 222 300 230 205 238 C180 240 178 262 200 264 C300 266 450 258 560 244"/>
    
    <path d="M349 574 L264 634 L364 744 Z"/>
    <path d="M140 553 C200 551 262 557 349 574"/>
  </g>
  <use href="#pez-mitad" transform="rotate(180 482 437)"/>
  
  <g>
    <g transform="translate(223 447) rotate(28)"><path d="M0 -58 C34 -40 40 30 0 58 C-40 30 -34 -40 0 -58 Z"/><path d="M0 -34 C6 -10 6 12 0 34"/></g>
    <g transform="translate(349 452) rotate(28)"><path d="M0 -58 C34 -40 40 30 0 58 C-40 30 -34 -40 0 -58 Z"/><path d="M0 -34 C6 -10 6 12 0 34"/></g>
    <g transform="translate(475 454) rotate(28)"><path d="M0 -58 C34 -40 40 30 0 58 C-40 30 -34 -40 0 -58 Z"/><path d="M0 -34 C6 -10 6 12 0 34"/></g>
    <g transform="translate(603 450) rotate(28)"><path d="M0 -58 C34 -40 40 30 0 58 C-40 30 -34 -40 0 -58 Z"/><path d="M0 -34 C6 -10 6 12 0 34"/></g>
    <g transform="translate(731 448) rotate(28)"><path d="M0 -58 C34 -40 40 30 0 58 C-40 30 -34 -40 0 -58 Z"/><path d="M0 -34 C6 -10 6 12 0 34"/></g>
  </g>
</g>

            <text x="640" y="770" textLength="628" lengthAdjust="spacingAndGlyphs" fill="var(--m-grabado)" font-family="Arial, Helvetica, sans-serif" font-size="70">Pandilla de Jesús</text>
          </g>
        </g>
        <g id="rosario">
          <g transform="scale(0.238) translate(-830 -832)">
            <!-- rosario colgado de la cruz -->
            <g fill="var(--m-rosario)" stroke="var(--m-rosario-sombra)" stroke-width="2"><ellipse cx="565" cy="84" rx="17" ry="20"/><ellipse cx="595" cy="76" rx="17" ry="20"/><ellipse cx="625" cy="86" rx="17" ry="20"/><ellipse cx="560" cy="119" rx="17" ry="20"/><ellipse cx="563" cy="154" rx="17" ry="20"/><ellipse cx="567" cy="189" rx="17" ry="20"/><ellipse cx="572" cy="224" rx="17" ry="20"/><ellipse cx="577" cy="259" rx="17" ry="20"/><ellipse cx="582" cy="294" rx="17" ry="20"/><ellipse cx="588" cy="326" rx="17" ry="20"/><ellipse cx="645" cy="119" rx="17" ry="20"/><ellipse cx="652" cy="154" rx="17" ry="20"/><ellipse cx="657" cy="189" rx="17" ry="20"/><ellipse cx="660" cy="224" rx="17" ry="20"/><ellipse cx="660" cy="259" rx="17" ry="20"/><ellipse cx="655" cy="294" rx="17" ry="20"/><ellipse cx="645" cy="326" rx="17" ry="20"/></g>
            <g transform="translate(602 404) rotate(14)" fill="var(--m-rosario)" stroke="var(--m-rosario-sombra)" stroke-width="2.5" stroke-linejoin="round">
              <path d="M-15 -62 h30 v34 h52 v28 h-52 v72 h-30 v-72 h-52 v-28 h52 z"/>
            </g>
          </g>
        </g>
`;

  const ESTILO = `
    :root {
      --m-casco: #3f1a17; --m-casco-alto: #56231f; --m-hondo: #26100c; --m-canto: #6a3229;
      --m-tabla: #2f1510; --m-ranura: #121010; --m-cruz: #3a1913; --m-grabado: #b88b55;
      --m-rosario: #efe3b4; --m-rosario-sombra: #b8a878;
    }
    .horizonte-barcas { overflow: visible; }
    .ola-orilla { fill: var(--papel); }
    .horizonte-barcas .nave { filter: drop-shadow(0 4px 3px rgba(20, 12, 6, 0.2)); }
    /* En teléfonos la sombra se recalcula en cada cuadro y calienta el equipo: sin sombra */
    @media (pointer: coarse) { .horizonte-barcas .nave { filter: none; } }
  `;

  function ponerDefs() {
    if (document.getElementById("barca")) return;
    const estilo = document.createElement("style");
    estilo.textContent = ESTILO;
    document.head.appendChild(estilo);
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("width", "0");
    svg.setAttribute("height", "0");
    svg.setAttribute("aria-hidden", "true");
    svg.style.position = "absolute";
    svg.innerHTML = `<defs>${DEFS}</defs>`;
    document.body.prepend(svg);
  }

  // seg: medio ciclo de la onda; amp: altura; arriba: distancia sobre la ola de enfrente;
  // deriva: px/s de la ola (negativo = izquierda); rumbo: px/s de la barca; tam: escala
  const OLAS = {
    1: { seg: 50, amp: 6, arriba: 0, deriva: -200 / 14, rumbo: 14, tam: 1 },
    2: { seg: 100, amp: 5, arriba: 36, deriva: 200 / 22, rumbo: 10, tam: 0.7 },
    3: { seg: 100, amp: 4, arriba: 72, deriva: -200 / 30, rumbo: 7, tam: 0.52 },
  };
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // ~30 cuadros por segundo bastan para un vaivén lento (la mitad de trabajo que a 60)
  const CADA_MS = 33;
  // Nada que mover si hay una ventana abierta encima o la pestaña no se ve
  const tapado = () => document.hidden || document.querySelector(".modal-pantalla") !== null;

  function onda(y, seg, amp, corrimiento, W) {
    const ciclo = 2 * seg;
    let x = (((corrimiento % ciclo) + ciclo) % ciclo) - 2 * ciclo;
    let d = `M${x.toFixed(1)} ${y.toFixed(1)} q${seg / 2} ${-amp} ${seg} 0`;
    for (x += seg; x < W + ciclo; x += seg) d += ` t${seg} 0`;
    return d;
  }
  function alturaOla(o, x, t, e) {
    const seg = o.seg * e;
    const u = ((((x - o.deriva * e * t) % (2 * seg)) + 2 * seg) % (2 * seg)) / seg;
    const fase = u < 1 ? u : u - 1, signo = u < 1 ? -1 : 1;
    return signo * o.amp * e * 4 * fase * (1 - fase) * 0.5;
  }

  function horizonte(svg) {
    if (svg.__detenerBarcas) return svg.__detenerBarcas;
    const caja = svg.parentElement;
    const el = (tag, attrs) => {
      const n = document.createElementNS(NS, tag);
      for (const k in attrs) n.setAttribute(k, attrs[k]);
      return n;
    };
    // de atrás hacia adelante: orilla, ola 3, ola 2, relleno de enfrente, ola 1
    const orilla = el("path", { class: "ola-orilla" });
    const lineas = {};
    for (const k of [3, 2]) lineas[k] = el("path", { class: `ola ola-${k}` });
    const relleno = el("path", { class: "agua-relleno" });
    lineas[1] = el("path", { class: "ola ola-1" });
    svg.append(orilla, lineas[3], lineas[2], relleno, lineas[1]);

    let W = 0, H = 0, e = 1, yOla = 0, barcas = [];

    function medir() {
      const r = caja.getBoundingClientRect();
      W = r.width; H = r.height;
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      yOla = H - Math.max(26, Math.min(44, H * 0.24));
      // la barca más grande (cruz incluida, ~190 de alto a escala 1) debe caber dentro del horizonte
      e = Math.min(Math.min(1, Math.max(0.5, W / 1440)) * 0.86, (yOla - 6) / 190);
    }

    function crearFlota() {
      const chica = W < 700, tope = chica ? 2 : 3;
      const total = chica ? 2 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 4); // 2–4 o 3–6
      const porOla = { 1: 1, 2: 0, 3: 0 };
      for (let i = 1; i < total; i++) {
        const libres = [1, 2, 3].filter((k) => porOla[k] < tope);
        if (!libres.length) break;
        porOla[libres[Math.floor(Math.random() * libres.length)]]++;
      }
      const flota = [];
      for (const k of [3, 2, 1]) for (let j = 0; j < porOla[k]; j++) flota.push({ k, j, n: porOla[k], rosario: Math.random() < 0.4 });
      if (!flota.some((b) => b.rosario)) flota[Math.floor(Math.random() * flota.length)].rosario = true;
      // al cargar, cada barca ocupa su propio lugar a lo ancho (en orden al azar), sin importar su ola
      const lugares = flota.map((_, i) => i).sort(() => Math.random() - 0.5);
      barcas = flota.map((b, i) => {
        const g = el("g", { class: "nave" });
        for (const id of b.rosario ? ["barca", "rosario"] : ["barca"]) g.appendChild(el("use", { href: "#" + id }));
        // la línea de su ola (o el agua de enfrente) pasa por delante del casco
        svg.insertBefore(g, b.k === 1 ? relleno : lineas[b.k]);
        return { el: g, o: OLAS[b.k], fase: (lugares[i] + 0.3 + Math.random() * 0.4) / flota.length, mece: Math.random() * Math.PI * 2 };
      });
    }

    function dibujar(t) {
      const cierre = ` L${W + 600} ${H + 2} L-600 ${H + 2} Z`;
      for (const k of [1, 2, 3]) {
        const o = OLAS[k];
        const d = onda(yOla - o.arriba * e, o.seg * e, o.amp * e, o.deriva * e * t, W);
        lineas[k].setAttribute("d", d);
        if (k === 1) relleno.setAttribute("d", d + cierre);
        if (k === 3) orilla.setAttribute("d", d + cierre);
      }
      for (const b of barcas) {
        const o = b.o, s = e * o.tam;
        const margen = 190 * s, tramo = W + 2 * margen;
        const x = (((b.fase * tramo + o.rumbo * e * t) % tramo) + tramo) % tramo - margen;
        const m = Math.sin((t / 6) * 2 * Math.PI + b.mece); // mecer como el prototipo: 6 s, ±1.5°
        const y = yOla - o.arriba * e + alturaOla(o, x, t, e) + (2 + 2 * m) * s;
        b.el.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(1.5 * m).toFixed(2)}) scale(${s.toFixed(3)})`);
      }
    }

    medir();
    crearFlota();
    dibujar(0);
    const obsTam = new ResizeObserver(() => { medir(); dibujar(0); });
    obsTam.observe(caja);

    let idCuadro = 0, vivo = true, obsVisible = null, despertar = null;
    if (!reducido) {
      let visible = true;
      const t0 = performance.now();
      let ultimo = -1e9;
      // Sin nada que mostrar (fuera de pantalla, pestaña oculta o una ventana encima) el bucle se
      // detiene del todo; lo reanudan el observador, el cambio de pestaña o el aviso "modal-pantalla"
      const cuadro = (ahora) => {
        idCuadro = 0;
        if (!vivo || !visible || tapado()) return;
        idCuadro = requestAnimationFrame(cuadro);
        if (ahora - ultimo < CADA_MS) return;
        ultimo = ahora;
        dibujar((ahora - t0) / 1000);
      };
      despertar = () => {
        if (vivo && !idCuadro && visible && !tapado()) idCuadro = requestAnimationFrame(cuadro);
      };
      obsVisible = new IntersectionObserver((en) => { visible = en[0].isIntersecting; despertar(); });
      obsVisible.observe(caja);
      document.addEventListener("visibilitychange", despertar);
      window.addEventListener("modal-pantalla", despertar);
      despertar();
    }

    function detener() {
      vivo = false;
      cancelAnimationFrame(idCuadro);
      obsTam.disconnect();
      if (obsVisible) obsVisible.disconnect();
      if (despertar) {
        document.removeEventListener("visibilitychange", despertar);
        window.removeEventListener("modal-pantalla", despertar);
      }
      svg.replaceChildren();
      delete svg.__detenerBarcas;
    }
    svg.__detenerBarcas = detener;
    return detener;
  }

  // Se puede iniciar y detener (la portada en Next lo monta y desmonta al navegar)
  window.Barcas = {
    iniciar(svg) { ponerDefs(); return horizonte(svg); },
  };
  // En las páginas estáticas arranca solo; en Next lo inicia la portada (window.HERO_MANUAL)
  if (!window.HERO_MANUAL) {
    ponerDefs();
    document.querySelectorAll("svg.horizonte-barcas").forEach(horizonte);
  }
})();
