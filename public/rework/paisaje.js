/* Paisaje de Querétaro pintado a pincel (Canvas 2D).
   Se genera una sola vez y se sube como texturas al shader del cielo.
   Coordenadas de escena: x ∈ [-400, 2000], y ∈ [430, 1000] (y crece hacia abajo).
   La franja 0–1600 es la zona segura; los lados solo se ven en pantallas anchas. */
(function () {
  "use strict";

  const X0 = -400, X1 = 2000, Y0 = 400, Y1 = 1000;
  const ANCHO = X1 - X0, ALTO = Y1 - Y0;

  // ── utilidades ───────────────────────────────────────
  function semilla(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lienzo(esc) {
    const c = document.createElement("canvas");
    c.width = Math.round(ANCHO * esc);
    c.height = Math.round(ALTO * esc);
    const ctx = c.getContext("2d");
    ctx.setTransform(esc, 0, 0, esc, -X0 * esc, -Y0 * esc);
    return { c, ctx };
  }
  function ruido1(r) {
    const n = 512, v = new Float32Array(n);
    for (let i = 0; i < n; i++) v[i] = r();
    return function (x) {
      const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
      const a = v[((i % n) + n) % n], b = v[(((i + 1) % n) + n) % n];
      return a + (b - a) * u;
    };
  }
  function ruido2(r) {
    const N = 64, v = new Float32Array(N * N);
    for (let i = 0; i < v.length; i++) v[i] = r();
    const g = (i, j) => v[(((j % N) + N) % N) * N + (((i % N) + N) % N)];
    return function (x, y) {
      const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
      const u = fx * fx * (3 - 2 * fx), w = fy * fy * (3 - 2 * fy);
      const a = g(i, j) + (g(i + 1, j) - g(i, j)) * u, b = g(i, j + 1) + (g(i + 1, j + 1) - g(i, j + 1)) * u;
      return a + (b - a) * w;
    };
  }
  function fbm1(n, x, oct) {
    let s = 0, a = 0.5, f = 1, norm = 0;
    for (let o = 0; o < (oct || 5); o++) { s += a * n(x * f); norm += a; a *= 0.5; f *= 2.03; }
    return s / norm;
  }
  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const campana = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
  const elegir = (r, arr) => arr[Math.floor(r() * arr.length)];

  function hex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  // Variación de tono como la de una pincelada: luz general + un poco por canal
  function tono(h, r, amt) {
    const [R, G, B] = hex(h);
    const a = amt === undefined ? 0.08 : amt;
    const d = (r() - 0.5) * 2 * a * 255;
    const c = (v) => Math.max(0, Math.min(255, Math.round(v + d + (r() - 0.5) * a * 80)));
    return `rgb(${c(R)},${c(G)},${c(B)})`;
  }
  function pincelada(ctx, x, y, largo, grosor, ang, color, alfa) {
    ctx.globalAlpha = alfa === undefined ? 1 : alfa;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.3, largo / 2), Math.max(0.3, grosor / 2), ang, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function silueta(ctx, f, paso) {
    ctx.beginPath();
    ctx.moveTo(X0, Y1);
    for (let x = X0; x <= X1; x += paso || 4) ctx.lineTo(x, f(x));
    ctx.lineTo(X1, Y1);
    ctx.closePath();
  }
  // Pinceladas que siguen la pendiente del terreno
  function texturaLadera(ctx, r, f, n, tonos, prof, tam, alfa) {
    for (let i = 0; i < n; i++) {
      const x = X0 + r() * ANCHO;
      const top = f(x);
      if (top >= Y1) continue;
      const y = top + 1 + Math.pow(r(), 1.5) * prof;
      const pend = Math.atan((f(x + 5) - f(x - 5)) / 10);
      const largo = tam * (0.6 + r() * 1.1);
      pincelada(ctx, x, y, largo, largo * (0.18 + r() * 0.15), pend + (r() - 0.5) * 0.5, tono(elegir(r, tonos), r, 0.05), alfa);
    }
  }

  // ── Sierra al fondo ──────────────────────────────────
  // Sierra lejana: tres capas con perspectiva atmosférica (la de atrás casi del color del cielo),
  // bruma en la base de cada una; loma redonda a la izquierda y picos más oscuros a la derecha
  function montanas(esc, r) {
    const { c, ctx } = lienzo(esc);
    const n = ruido1(r);
    const C = campana;
    const capas = [
      { // la más lejana: fantasma
        f: (x) => 522 - 34 * C(x, 300, 260) - 50 * C(x, 1300, 300) - 86 * C(x, 1640, 210) - 60 * C(x, 1900, 170) - 26 * C(x, 820, 240) - 7 * fbm1(n, x / 120),
        alto: "#bcc5d7", bajo: "#d6dbe4", trazos: ["#c3cbdb", "#b4bed2"], cuantas: 700,
      },
      { // media: la loma redonda y la cadena de la derecha
        f: (x) => 526 - 30 * C(x, 380, 130) - 16 * C(x, 130, 150) - 18 * C(x, 950, 150) - 30 * C(x, 1380, 90) - 48 * C(x, 1510, 130) - 64 * C(x, 1700, 115) - 40 * C(x, 1860, 95) - 9 * fbm1(n, x / 60 + 20),
        alto: "#9aa7c0", bajo: "#c3c9d6", trazos: ["#a2aec5", "#8f9cb7", "#aeb7cb"], cuantas: 1100,
      },
      { // la más cercana: picos oscuros a la derecha, lomeríos bajos al centro
        f: (x) => 531 - 34 * C(x, 1570, 100) - 44 * C(x, 1730, 85) - 26 * C(x, 1430, 75) - 22 * C(x, 1890, 85) - 9 * C(x, 640, 190) - 8 * C(x, 1080, 140) - 6 * fbm1(n, x / 40 + 60),
        alto: "#7a89a8", bajo: "#a9b2c6", trazos: ["#8391ae", "#71809f", "#93a0ba"], cuantas: 1100,
      },
    ];
    for (const { f, alto, bajo, trazos, cuantas } of capas) {
      ctx.save();
      silueta(ctx, f, 3);
      const g = ctx.createLinearGradient(0, 430, 0, 532);
      g.addColorStop(0, alto); g.addColorStop(0.55, alto); g.addColorStop(1, bajo);
      ctx.fillStyle = g; ctx.fill();
      ctx.clip();
      // laderas apenas marcadas: de lejos casi no hay detalle
      texturaLadera(ctx, r, f, cuantas, trazos, 40, 16, 0.35);
      // bruma que se asienta en la base
      const b = ctx.createLinearGradient(0, 500, 0, 532);
      b.addColorStop(0, "rgba(220,226,236,0)"); b.addColorStop(1, "rgba(220,226,236,.55)");
      ctx.fillStyle = b; ctx.fillRect(X0, 480, ANCHO, 60);
      ctx.restore();
    }
    return c;
  }

  // ── Ciudad: armada por cuadros, a partir de la foto desde el Cimatario ──
  // Filas: A (al fondo, 528–560), B (en medio, 560–640), C (junto al bosque, 640–702).
  // Columnas (x de escena): 1 [-400, 350], 2 [350, 800], 3 [800, 1250], 4 [1250, 2000].
  const LUCES = ["#ffcf7a", "#ffd99a", "#ffb860", "#fff0d0", "#ffe2b0", "#ffc46e"];
  const LEJANAS = ["#c9cdd3", "#d6d8db", "#bfc4cb", "#e1e2e2", "#b8bec6"];
  const CASAS = ["#ece9e3", "#dcd8d0", "#cfc9be", "#e3d8c6", "#c6c0b4", "#d8ccba", "#b9b2a6", "#f0ece4"];
  const TEJAS = ["#c08a6a", "#b5694f", "#cf9f80", "#a8644c"];
  const columna = (x) => (x < 350 ? 1 : x < 800 ? 2 : x < 1250 ? 3 : 4);
  const CAMPO = ["#55663c", "#4a5a34", "#667345", "#3f4f2c", "#6e6a48", "#5a6a3e"];

  // Qué tan poblado está cada punto (0 campo, 1 ciudad llena), según la foto:
  // el fondo izquierdo (A1) se deshace en parcelas, bajo los cerros (A4) hay llano,
  // el centro (B2–B3) es lo más denso y cerca del bosque (C) todo está construido.
  function crearDensidad(r) {
    const n2 = ruido2(r);
    const parques = [[-60, 604, 120, 15], [60, 560, 170, 12], [260, 640, 90, 11], [520, 586, 85, 10], [700, 622, 60, 8], [930, 594, 70, 8], [1160, 652, 110, 12], [1450, 560, 170, 11], [1640, 600, 150, 19], [1850, 570, 190, 15]];
    return function (x, y) {
      const t = Math.min(1, Math.max(0, (y - 528) / 174));
      // zonas que se funden entre sí (sin cortes verticales)
      const b1 = 0.02 + 0.8 * Math.pow(t, 2.5), b2 = 0.2 + 0.7 * t * t, b3 = 0.72 + 0.26 * t, b4 = 0.6 + 0.3 * t;
      const b5 = 0.04 + 0.8 * suave(0.3, 0.65, t);
      let base = b1;
      base += (b2 - base) * suave(-60, 260, x);
      base += (b3 - base) * suave(220, 520, x);
      base += (b4 - base) * suave(1150, 1350, x);
      base += (b5 - base) * suave(1380, 1640, x);
      let d = base * (0.35 + 1.3 * n2(x / 70, y / 14));
      for (const [cx, cy, rx, ry] of parques) {
        const q = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (q < 1) d *= 0.02 + 0.98 * q * q;
      }
      return Math.min(1, d);
    };
  }
  let densidad = () => 1;

  function ciudad(esc, escL, r) {
    const A = lienzo(esc), L = lienzo(escL);
    const ctx = A.ctx, lx = L.ctx;
    const n = ruido1(r);
    const suelo = (x) => 528 + 2 * fbm1(n, x / 90);

    // fondo de la mancha urbana: brumoso al fondo, más cálido cerca
    ctx.save();
    silueta(ctx, suelo, 6);
    const g = ctx.createLinearGradient(0, 528, 0, 710);
    g.addColorStop(0, "#b4bac3"); g.addColorStop(0.25, "#c5c6c4"); g.addColorStop(1, "#c8bfae");
    ctx.fillStyle = g; ctx.fill();
    ctx.restore();

    densidad = crearDensidad(r);
    // campo donde hay poca gente: parcelas, llano seco y manchas de árboles
    // parcelas irregulares: cuadriláteros de distintos tamaños y tonos, sin hileras parejas
    for (let i = 0; i < 16000; i++) {
      const xx = X0 + r() * ANCHO, yy = 529 + Math.pow(r(), 1.3) * 172;
      const d = densidad(xx, yy);
      if (d > 0.55) continue;
      const s = 0.35 + (yy - 528) / 170;
      const w = (6 + r() * 34) * s, h = (0.8 + r() * 3.2) * s, sesgo = (r() - 0.5) * w * 0.4;
      ctx.fillStyle = tono(elegir(r, CAMPO), r, 0.06);
      ctx.globalAlpha = Math.min(1, 1.6 * (1 - d / 0.55) + 0.4);
      ctx.beginPath();
      ctx.moveTo(xx, yy); ctx.lineTo(xx + w, yy); ctx.lineTo(xx + w + sesgo, yy - h); ctx.lineTo(xx + sesgo, yy - h);
      ctx.closePath(); ctx.fill();
      if (r() < 0.2) pincelada(ctx, xx + r() * w, yy - h / 2, 4 * s, 2.4 * s, r() * 3, tono("#5f6f4a", r, 0.06));
    }
    ctx.globalAlpha = 1;
    // parques: manchas verdes de árboles
    for (let i = 0; i < 9000; i++) {
      const x = X0 + r() * ANCHO, y = 532 + r() * 168;
      if (densidad(x, y) > 0.3) continue;
      const s = 0.4 + (y - 528) / 150;
      pincelada(ctx, x + s * 0.4, y + s * 0.4, 3.6 * s, 2.6 * s, r() * 3, "rgba(25,40,18,.45)");
      pincelada(ctx, x, y, 3.4 * s, 2.5 * s, r() * 3, tono(elegir(r, ["#3f5a2c", "#4d6a34", "#36502a", "#5a733c"]), r, 0.05), 0.95);
    }

    // A: el fondo. Parcelas oscuras y franjas blancas de naves industriales (A1, A2); llano oscuro al pie de los cerros (A3 derecha, A4)
    for (let i = 0; i < 260; i++) {
      const x = X0 + r() * ANCHO, y = 530 + r() * 26, col = columna(x);
      if (col <= 2 && r() < 0.6) {
        pincelada(ctx, x, y, 20 + r() * 50, 1.2 + r() * 1.6, (r() - 0.5) * 0.05, r() < 0.5 ? tono("#8f978f", r, 0.04) : tono("#e9ebec", r, 0.03), 0.8);
      }
    }
    ctx.fillStyle = "rgba(78,92,84,.85)";
    ctx.beginPath(); ctx.moveTo(1000, 529);
    for (let x = 1000; x <= X1; x += 10) ctx.lineTo(x, 529 + 9 * suave(1000, 1350, x) + 2 * fbm1(n, x / 40));
    ctx.lineTo(X1, 528); ctx.closePath(); ctx.fill();

    // B4: el cerro con casas que sube a la derecha
    const cerrito = (x) => 606 - 34 * suave(1440, 1760, x) + 6 * campana(x, 1880, 120);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(1400, 640);
    for (let x = 1400; x <= X1; x += 6) ctx.lineTo(x, Math.min(640, cerrito(x)));
    ctx.lineTo(X1, 640); ctx.closePath();
    ctx.fillStyle = "#9ea38c"; ctx.fill(); ctx.clip();
    for (let i = 0; i < 900; i++) {
      const x = 1400 + r() * 600, top = cerrito(x), y = top + r() * (640 - top), s = 0.6 + (y - 560) / 160;
      if (r() < 0.75) { const w = (2 + r() * 3) * s; casa(ctx, lx, x, y, w, w * 0.7, tono(elegir(r, CASAS), r, 0.05), r, s); }
      else pincelada(ctx, x, y, 3 * s, 2 * s, r() * 3, tono("#6f7d55", r, 0.06));
    }
    ctx.restore();

    const hitos = [
      { y: 566, dibujar: () => torre(ctx, lx, 58, 566, 8, 26, "#eef0f1", r) },           // B1: torre blanca alta
      { y: 572, dibujar: () => { for (const x of [380, 640, 905, 1130]) torre(ctx, lx, x, 556 + r() * 6, 3, 8 + r() * 6, "#e6e8ea", r); } }, // A2–A3: torres lejanas
      { y: 578, dibujar: () => { torre(ctx, lx, 1415, 576, 4, 22, "#f2f3f3", r); torre(ctx, lx, 1440, 574, 4, 26, "#f2f3f3", r); } }, // B4: dos torres en el cerro
      { y: 648, dibujar: () => acueducto(ctx, lx, r) },                                    // los arcos, al centro y cerca
      { y: 614, dibujar: () => { torre(ctx, lx, 1010, 614, 9, 12, "#9da3ab", r); torre(ctx, lx, 1024, 614, 9, 14, "#8e959e", r); bloque(ctx, 1080, 618, 30, 5, "#b3503e"); } }, // B3: medianos grises y el bloque rojo
      { y: 628, dibujar: () => estadio(ctx, lx, 1318, 628) },                              // B4: el estadio
      { y: 700, dibujar: () => distrito(ctx, lx, r) },                                     // C4: zona de torres junto al bosque
    ];

    let y = 531, k = 0;
    while (y < 706) {
      while (k < hitos.length && hitos[k].y <= y) hitos[k++].dibujar();
      fila(ctx, lx, y, r);
      y += y < 560 ? 0.9 : 0.8 + (0.45 + (y - 560) / 160) * 1.15;
    }
    while (k < hitos.length) hitos[k++].dibujar();

    // B2–B3: avenidas en diagonal que convergen hacia el centro; C2–C3: retícula de calles en hileras
    const avenidas = [[-150, 700, 820, 560], [300, 700, 760, 566], [620, 702, 900, 566], [880, 700, 1020, 570], [1240, 700, 980, 566], [1520, 690, 1180, 572]];
    for (const [xa, ya, xb, yb] of avenidas) {
      ctx.strokeStyle = "rgba(110,108,104,.55)"; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke();
      for (let t = 0; t <= 1; t += 0.006) {
        const xx = xa + (xb - xa) * t, yy = ya + (yb - ya) * t, s = 0.45 + (yy - 560) / 160;
        if (r() < 0.85) { lx.fillStyle = r() < 0.85 ? "#ffa645" : "#fff3d6"; lx.fillRect(xx, yy, 0.9 * s, 0.9 * s); }
      }
    }
    ctx.strokeStyle = "rgba(120,118,112,.35)"; ctx.lineWidth = 0.7;
    for (let yy = 646; yy < 700; yy += 5 + (yy - 640) / 12) {
      ctx.beginPath(); ctx.moveTo(350, yy + 2); ctx.lineTo(1260, yy - 1); ctx.stroke();
    }
    return { base: A.c, luces: L.c };
  }

  // Una hilera de casas; el color y el tamaño dependen del cuadro
  function fila(ctx, lx, y, r) {
    const lejos = y < 560;
    const s = lejos ? 0.28 + (y - 528) / 120 : 0.45 + (y - 560) / 160;
    let x = X0 + r() * 4;
    while (x < X1) {
      const col = columna(x);
      const w = (lejos ? 2 + r() * 4 : 3 + r() * 5) * s;
      if (!lejos && r() < (col === 2 || col === 3 ? 0.018 : 0.03)) { arbol(ctx, lx, x + w / 2, y, s * (0.8 + r() * 0.6), r); x += w * 0.9; continue; }
      if (r() > densidad(x, y)) { x += w * (1.2 + r() * 1.5); continue; } // zona poco poblada: se ve el campo
      const h = (lejos ? 1.2 + r() * 1.5 : 2 + r() * 2.6) * s * (r() < 0.015 ? 2.5 : 1);
      let color = tono(elegir(r, lejos ? LEJANAS : CASAS), r, 0.05);
      if (!lejos && col === 3 && r() < 0.1) color = tono(elegir(r, TEJAS), r, 0.06);          // B3: más teja y rojo
      else if (!lejos && col === 2 && r() < 0.04) color = tono(elegir(r, TEJAS), r, 0.06);
      casa(ctx, lx, x, y, w, h, color, r, s, lejos);
      x += w * (0.88 + r() * 0.25);
    }
  }

  function casa(ctx, lx, x, y, w, h, color, r, s, lejos) {
    lx.clearRect(x, y - h - s, w, h + s);
    ctx.fillStyle = color; ctx.fillRect(x, y - h, w, h);
    if (!lejos) { ctx.fillStyle = "rgba(70,60,50,.16)"; ctx.fillRect(x + w * 0.7, y - h, w * 0.3, h); }
    if (r() < (lejos ? 0.35 : 0.55)) {
      const m = 1 + Math.floor(r() * (lejos ? 1.5 : 3));
      for (let j = 0; j < m; j++) { lx.fillStyle = elegir(r, LUCES); lx.fillRect(x + r() * w * 0.8, y - h * (0.2 + r() * 0.6), 0.8 * s, 0.8 * s); }
    }
  }

  function torre(ctx, lx, x, base, w, h, color, r) {
    lx.clearRect(x, base - h, w, h);
    ctx.fillStyle = tono(color, r, 0.03); ctx.fillRect(x, base - h, w, h);
    ctx.fillStyle = "rgba(60,70,90,.25)"; ctx.fillRect(x + w * 0.62, base - h, w * 0.38, h);
    for (let yy = base - h + 1.5; yy < base - 1; yy += 2.2) for (let xx = x + 0.6; xx < x + w - 0.6; xx += 1.8) {
      if (r() < 0.3) { lx.fillStyle = r() < 0.7 ? "#ffe6b8" : "#eef2ff"; lx.fillRect(xx, yy, 0.9, 0.9); }
    }
  }
  function bloque(ctx, x, base, w, h, color) {
    ctx.fillStyle = color; ctx.fillRect(x, base - h, w, h);
    ctx.fillStyle = "rgba(255,255,255,.25)"; ctx.fillRect(x, base - h, w, 1);
  }
  // Estadio Corregidora: óvalo de gradas azules con techo rojo
  function estadio(ctx, lx, cx, cy) {
    ctx.fillStyle = "#c9cfd6"; ctx.beginPath(); ctx.ellipse(cx, cy - 3, 26, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3d62a8"; ctx.beginPath(); ctx.ellipse(cx, cy - 4, 23, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#c84a3c"; ctx.fillRect(cx - 22, cy - 9, 44, 2.6);
    ctx.fillStyle = "#5f8f4a"; ctx.beginPath(); ctx.ellipse(cx, cy - 4, 13, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    lx.fillStyle = "rgba(255,226,170,.28)"; lx.beginPath(); lx.ellipse(cx, cy - 4, 22, 4.4, 0, 0, Math.PI * 2); lx.fill();
  }
  // C4: rascacielos de vidrio y algunos blancos, pegados al bosque
  function distrito(ctx, lx, r) {
    const torres = [[1330, 30, 9], [1352, 44, 11], [1380, 22, 14], [1404, 58, 12], [1440, 36, 16], [1470, 66, 13], [1505, 40, 15], [1545, 52, 12], [1580, 28, 18], [1620, 72, 12], [1660, 46, 14], [1700, 34, 16], [1745, 60, 11], [1790, 40, 14], [1840, 54, 12], [1890, 30, 16]];
    for (const [x, h, w] of torres) {
      const blanca = r() < 0.3, base = 700 + r() * 4;
      torre(ctx, lx, x, base, w, h * (0.9 + r() * 0.2), blanca ? "#e8ebee" : elegir(r, ["#4f5c6d", "#6b7889", "#3f4a59", "#5a6678"]), r);
      if (!blanca) { ctx.fillStyle = "rgba(200,220,240,.35)"; ctx.fillRect(x + 1, base - h, 1.2, h); }
    }
    for (let i = 0; i < 26; i++) {
      const x = 1300 + r() * 650, w = 8 + r() * 14, h = 6 + r() * 12;
      torre(ctx, lx, x, 702 + r() * 2, w, h, elegir(r, ["#d9dcdf", "#b9bfc7", "#c9c3b8"]), r);
    }
  }

  function arbol(ctx, lx, x, y, s, r) {
    lx.clearRect(x - 4 * s, y - 6 * s, 8 * s, 6 * s);
    for (let i = 0; i < 5; i++) {
      pincelada(ctx, x + (r() - 0.5) * 4 * s, y - s * 2 - r() * s * 2.5, s * 3.4, s * 2.4, r() * 3, tono(i < 2 ? "#626b41" : "#7f8656", r, 0.06));
    }
  }

  // Acueducto de Querétaro: lo único grande y visible de la ciudad. La mitad de largo, al centro.
  function acueducto(ctx, lx, r) {
    const piedra = "#c7836a", sombra = "#8f5a47", claro = "#e6b99c";
    const paso = 15.5, esc = 1.15, x0 = 590, largo = 420;
    ctx.save(); lx.save();
    for (const c of [ctx, lx]) { c.translate(x0, 0); c.scale(esc, esc); c.translate(-x0, 0); }
    for (let x = x0; x < x0 + largo / esc; x += paso) {
      const ya = 648 / esc - (x - x0) * 0.004, H = 29, top = ya - H;
      lx.clearRect(x, top - 3, paso, H + 3);
      ctx.fillStyle = "rgba(70,45,40,.45)"; ctx.fillRect(x + 4, top + 8, paso - 3.6, H - 8);
      ctx.fillStyle = tono(piedra, r, 0.04); ctx.fillRect(x, top, 4.6, H);
      ctx.fillStyle = sombra; ctx.fillRect(x + 3.3, top + 8, 1.3, H - 8);
      ctx.fillStyle = tono(piedra, r, 0.04);
      ctx.beginPath();
      ctx.moveTo(x + 4, top); ctx.lineTo(x + paso + 0.4, top); ctx.lineTo(x + paso + 0.4, top + 14);
      ctx.quadraticCurveTo(x + 4 + (paso - 4) / 2, top + 2, x + 4, top + 14);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = claro; ctx.fillRect(x, top - 2.4, paso + 0.4, 2.8);
      lx.fillStyle = "rgba(255,176,98,.42)";
      lx.fillRect(x, top, 4.6, H);
      lx.beginPath();
      lx.moveTo(x + 4, top); lx.lineTo(x + paso + 0.4, top); lx.lineTo(x + paso + 0.4, top + 14);
      lx.quadraticCurveTo(x + 4 + (paso - 4) / 2, top + 2, x + 4, top + 14);
      lx.closePath(); lx.fill();
      lx.fillStyle = "rgba(255,214,150,.6)"; lx.fillRect(x, top - 2.4, paso + 0.4, 2.8);
    }
    ctx.restore(); lx.restore();
  }

  // ── Ladera de bosque del Cimatario: verde oscuro, casi plana, con sombra de nube ──
  function cerro(esc, r) {
    const { c, ctx } = lienzo(esc);
    const n = ruido1(r);
    const f = (x) => 702 + 0.012 * (x - 300) + 4 * (fbm1(n, x / 60) - 0.5);
    ctx.save();
    silueta(ctx, f, 4);
    const g = ctx.createLinearGradient(0, 700, 0, 1000);
    g.addColorStop(0, "#4a5f33"); g.addColorStop(1, "#2b3b1c");
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // copas de los árboles: muchos toques pequeños que crecen hacia el frente
    const tonos = ["#45592e", "#56693a", "#364a24", "#617442", "#3e5229", "#5a6a3e"];
    for (let i = 0; i < 16000; i++) {
      const x = X0 + r() * ANCHO;
      const top = f(x);
      const y = top + Math.pow(r(), 0.9) * (Y1 - top);
      const k = 0.8 + (y - 700) / 300 * 3;
      pincelada(ctx, x + k * 0.3, y + k * 0.4, k * 2.4, k * 1.6, r() * 3, "rgba(25,38,15,.35)");
      pincelada(ctx, x, y, k * 2.2, k * 1.7, r() * 3, tono(elegir(r, tonos), r, 0.05), 0.9);
      if (r() < 0.3) pincelada(ctx, x - k * 0.4, y - k * 0.5, k * 1, k * 0.6, r() * 3, "rgba(175,185,125,.25)");
    }
    // sombras de nubes sobre el bosque
    for (const [cx, cy, rx, ry, a] of [[1180, 726, 210, 14, 0.38], [1650, 880, 520, 60, 0.32], [420, 770, 160, 12, 0.22]]) {
      const gs = ctx.createRadialGradient(cx, cy, 0, cx, cy, rx);
      gs.addColorStop(0, `rgba(15,25,12,${a})`); gs.addColorStop(0.7, `rgba(15,25,12,${a * 0.8})`); gs.addColorStop(1, "rgba(15,25,12,0)");
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx); ctx.translate(-cx, -cy);
      ctx.fillStyle = gs; ctx.beginPath(); ctx.arc(cx, cy, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    // orilla nítida contra la ciudad
    ctx.strokeStyle = "rgba(30,45,20,.5)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); for (let x = X0; x <= X1; x += 4) ctx[x === X0 ? "moveTo" : "lineTo"](x, f(x) + 0.5); ctx.stroke();
    ctx.restore();
    return c;
  }

  function matorral(ctx, r, f, xmin, xmax, n, tonos, alfa) {
    for (let i = 0; i < n; i++) {
      const x = xmin + r() * (xmax - xmin);
      const top = f(x);
      if (top >= Y1 - 2) continue;
      const y = top + 2 + Math.pow(r(), 1.2) * (Y1 - top);
      const s = 1.6 + Math.max(0, (y - 760) / 55);
      pincelada(ctx, x + s * 0.3, y + s * 0.5, s * 2.4, s * 1.4, r(), "rgba(40,55,25,.45)");
      pincelada(ctx, x, y, s * 2.2, s * 1.5, r() * 3, tono(elegir(r, tonos), r, 0.06), alfa);
      if (r() < 0.5) pincelada(ctx, x - s * 0.4, y - s * 0.5, s * 1.1, s * 0.6, r() * 3, "rgba(230,230,160,.35)");
    }
  }

  // ── Primer plano: la ladera del cerro baja en diagonal, con palmas chinas y nopaleras ──
  function frente(esc, r) {
    const { c, ctx } = lienzo(esc);
    const n = ruido1(r);
    const diagonal = (x) => 676 + 0.235 * (x + 200) + 14 * (fbm1(n, x / 70) - 0.5);
    const esquina = (x) => 1010 - 85 * suave(1380, 1780, x) + 8 * (fbm1(n, x / 50 + 9) - 0.5);
    const suelo = (x) => Math.min(diagonal(x), esquina(x));

    ctx.save();
    silueta(ctx, suelo, 4);
    const g = ctx.createLinearGradient(0, 640, 0, 1000);
    g.addColorStop(0, "#7d8460"); g.addColorStop(1, "#8f8a6c");
    ctx.fillStyle = g; ctx.fill();
    ctx.clip();
    // matorral seco gris verdoso, como en la foto
    const hierba = ["#8a8e74", "#a19f86", "#6f7a58", "#b5ad92", "#5f6b48", "#97987a", "#7b8662"];
    for (let i = 0; i < 18000; i++) {
      const x = X0 + r() * ANCHO;
      const top = suelo(x);
      if (top >= Y1) continue;
      const y = top - 3 + Math.pow(r(), 1.05) * (Y1 - top + 6);
      const k = 0.7 + (y - 650) / 350 * 1.8;
      const oscuro = r() < 0.16;
      pincelada(ctx, x, y, (5 + r() * 9) * k, (1.2 + r() * 1.5) * k, Math.PI / 2 + (r() - 0.5) * 1.1,
        oscuro ? tono("#4a5536", r, 0.05) : tono(elegir(r, hierba), r, 0.07), 0.9);
    }
    // arbustos verdes entre las palmas
    for (let i = 0; i < 70; i++) {
      const x = -380 + r() * 1900;
      const top = suelo(x);
      if (top > 990) continue;
      arbusto(ctx, r, x, top + 8 + r() * Math.min(200, Y1 - top - 10), 0.6 + r() * 0.8);
    }
    // flores: salvia morada abajo y algún rojo
    for (let i = 0; i < 1800; i++) {
      const x = X0 + r() * ANCHO;
      const top = suelo(x);
      const y = top + (0.35 + Math.pow(r(), 0.6) * 0.65) * (Y1 - top);
      const k = 0.7 + (y - 650) / 350 * 1.4;
      pincelada(ctx, x, y, 2.4 * k, 1.8 * k, r() * 3, r() < 0.88 ? tono("#7d6fb0", r, 0.08) : tono("#c8553d", r, 0.06), 0.85);
    }
    ctx.restore();

    // palmas chinas y nopaleras sobre la ladera (de atrás hacia adelante)
    const plantas = [];
    for (let i = 0; i < 46; i++) {
      const x = -390 + Math.pow(r(), 0.85) * 1650;
      const top = suelo(x);
      if (top > 985) continue;
      const y = Math.min(998, top + 4 + Math.pow(r(), 1.4) * 170);
      plantas.push({ tipo: r() < 0.72 ? "yuca" : "nopal", x, y });
    }
    for (const [x, dy, tipo] of [[1520, 30, "yuca"], [1600, 18, "nopal"], [1660, 40, "yuca"], [1720, 12, "yuca"], [1790, 34, "nopal"], [1860, 22, "yuca"], [1930, 40, "yuca"]]) {
      plantas.push({ tipo, x, y: Math.min(998, suelo(x) + dy) });
    }
    plantas.sort((a, b) => a.y - b.y);
    for (const p of plantas) {
      const k = 0.35 + (p.y - 650) / 350 * 0.95;
      if (p.tipo === "yuca") yuca(ctx, r, p.x, p.y, k);
      else nopal(ctx, r, p.x, p.y, k * 1.25);
    }
    return c;
  }

  function hoja(ctx, x, y, ang, largo, ancho, color) {
    const ca = Math.cos(ang), sa = Math.sin(ang), px = -sa, py = ca;
    const tx = x + ca * largo, ty = y + sa * largo;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + px * ancho, y + py * ancho);
    ctx.quadraticCurveTo(x + ca * largo * 0.55 + px * ancho * 0.8, y + sa * largo * 0.55 + py * ancho * 0.8, tx, ty);
    ctx.quadraticCurveTo(x + ca * largo * 0.55 - px * ancho * 0.8, y + sa * largo * 0.55 - py * ancho * 0.8, x - px * ancho, y - py * ancho);
    ctx.closePath();
    ctx.fill();
  }

  function yuca(ctx, r, x, y, k) {
    const H = (70 + r() * 75) * k, lean = (r() - 0.5) * 14 * k;
    const tx = x + lean, ty = y - H;
    // tronco
    ctx.strokeStyle = tono("#8a7f66", r, 0.05);
    ctx.lineCap = "round";
    ctx.lineWidth = 11 * k;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 0.3, y - H * 0.5, tx, ty); ctx.stroke();
    // faldón de hojas secas, claro, cubriendo la parte alta del tronco
    for (let i = 0; i < 46; i++) {
      const t = 0.15 + Math.pow(r(), 0.7) * 0.85;
      const px = x + (tx - x) * t + (r() - 0.5) * 6 * k, py = y + (ty - y) * t;
      const a = Math.PI / 2 + (r() - 0.5) * 0.7;
      hoja(ctx, px, py - 4 * k, a, (10 + r() * 10) * k, 1.6 * k, tono(r() < 0.6 ? "#cfc3a2" : "#a99b78", r, 0.06));
    }
    // copa: bola de hojas tiesas, con las de abajo amarillentas
    const R = (20 + r() * 8) * k;
    // fondo de la bola para que la copa se lea densa
    pincelada(ctx, tx, ty, R * 1.5, R * 1.4, 0, tono("#2d4426", r, 0.04));
    for (let i = 0; i < 150; i++) {
      const a = r() * Math.PI * 2;
      const abajo = Math.sin(a) > 0.55 && r() < 0.6;
      const color = abajo ? tono(r() < 0.5 ? "#b9ad62" : "#8f9452", r, 0.06) : tono(elegir(r, ["#2f4a28", "#3f5d33", "#4d6c3b", "#5f7f48", "#263d22"]), r, 0.05);
      hoja(ctx, tx, ty, a, R * (0.8 + r() * 0.25), 1.3 * k, color);
    }
    // brillo de la copa
    for (let i = 0; i < 22; i++) {
      const a = -Math.PI * 0.75 + (r() - 0.5) * 1.4;
      hoja(ctx, tx, ty, a, R * (0.7 + r() * 0.25), 0.8 * k, "rgba(190,210,150,.4)");
    }
  }

  function agave(ctx, r, x, y, k) {
    const n = 15;
    const hojas = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = -Math.PI + 0.12 + t * (Math.PI - 0.24) + (r() - 0.5) * 0.2;
      const centro = 1 - Math.abs(t - 0.5) * 1.2;
      hojas.push({ a, largo: (22 + centro * 30 + r() * 8) * k, frente: r() });
    }
    hojas.sort((a, b) => a.frente - b.frente);
    for (const h of hojas) {
      hoja(ctx, x, y, h.a, h.largo, 5.5 * k, tono("#6f9787", r, 0.07));
      hoja(ctx, x + Math.cos(h.a) * 2 * k, y + Math.sin(h.a) * 2 * k - 0.8 * k, h.a, h.largo * 0.92, 2.2 * k, "rgba(200,225,190,.45)");
    }
  }

  function nopal(ctx, r, x, y, k) {
    function penca(px, py, ang, s, prof) {
      const cx = px + Math.cos(ang) * 12 * s, cy = py + Math.sin(ang) * 12 * s;
      pincelada(ctx, cx + 1.2 * s, cy + 1.2 * s, 26 * s, 18 * s, ang, "rgba(40,60,25,.55)");
      pincelada(ctx, cx, cy, 25 * s, 17 * s, ang, tono("#6f8c5e", r, 0.07));
      pincelada(ctx, cx - 2 * s, cy - 2 * s, 12 * s, 7 * s, ang, "rgba(210,220,150,.35)");
      for (let i = 0; i < 6; i++) pincelada(ctx, cx + (r() - 0.5) * 16 * s, cy + (r() - 0.5) * 10 * s, 1.2 * s, 1.2 * s, 0, "rgba(250,245,210,.8)");
      if (prof < 2) {
        const hijos = 1 + (r() < 0.6 ? 1 : 0);
        for (let i = 0; i < hijos; i++) {
          const a2 = ang + (i === 0 ? -0.55 : 0.6) + (r() - 0.5) * 0.3;
          penca(cx + Math.cos(ang) * 10 * s, cy + Math.sin(ang) * 10 * s, a2, s * 0.85, prof + 1);
        }
      } else if (r() < 0.08) {
        for (let i = 0; i < 3; i++) pincelada(ctx, cx + Math.cos(ang + (i - 1) * 0.5) * 12 * s, cy + Math.sin(ang + (i - 1) * 0.5) * 9 * s, 4 * s, 5 * s, ang, tono("#b0405a", r, 0.08));
      }
    }
    penca(x, y, -Math.PI / 2 - 0.25, k, 0);
    penca(x + 8 * k, y, -Math.PI / 2 + 0.35, k * 0.9, 1);
  }

  function arbusto(ctx, r, x, y, k) {
    const tonos = ["#5b6e33", "#7a8a3e", "#4a5c2a", "#8d9750"];
    for (let i = 0; i < 70; i++) {
      const a = r() * Math.PI, d = r() * 26 * k;
      const px = x + Math.cos(a) * d * 1.3, py = y - Math.sin(a) * d * 0.9;
      pincelada(ctx, px, py, (5 + r() * 6) * k, (3 + r() * 3) * k, r() * 3, tono(elegir(r, tonos), r, 0.07), 0.9);
    }
    for (let i = 0; i < 14; i++) pincelada(ctx, x + (r() - 0.5) * 50 * k, y - r() * 22 * k, 3 * k, 2 * k, 0, "rgba(220,215,140,.45)");
  }

  // ── API ─────────────────────────────────────────────
  // escala: píxeles de textura por unidad de escena
  function generar(escala) {
    const r = semilla(1531); // año de la fundación de Querétaro
    const ciu = ciudad(escala, escala * 0.6, r);
    return {
      montanas: montanas(escala * 0.6, r),
      ciudad: ciu.base,
      luces: ciu.luces,
      cerro: cerro(escala * 0.85, r),
      frente: frente(escala, r),
    };
  }

  window.Paisaje = { generar, X0, X1, Y0, Y1 };
})();
