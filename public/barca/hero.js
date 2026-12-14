/* Hero D: el cielo de Querétaro a lo largo del día.
   - Cielo de malla pintado en WebGL2 (gradiente con manchas, sol, luna, nubes, estrellas, empaste)
   - Paisaje de paisaje.js como texturas, teñido por la luz de la hora
   - Las barcas y las olas van en la transición a la página (barcas.js) */
(function () {
  "use strict";

// Se puede iniciar y detener (la portada en Next lo monta y desmonta al navegar).
// Devuelve una función que detiene la animación, los observadores y libera WebGL.
function iniciar(hero) {
  if (!hero || hero.__detenerHero) return hero && hero.__detenerHero;
  const lienzo = hero.querySelector(".hero-lienzo");
  const contenido = hero.querySelector(".hero-contenido");
  const reloj = document.querySelector(".reloj");
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Teléfonos y tabletas: el cielo es un shader pesado; se pinta a menos resolución y menos
  // cuadros por segundo para que el teléfono no se caliente (en la vista casi no se nota)
  const ligero = matchMedia("(pointer: coarse)").matches;
  // Nada que pintar si hay una ventana abierta encima (Rosario, Lecturas…) o la pestaña no se ve
  const tapado = () => document.hidden || document.querySelector(".modal-pantalla") !== null;

  const ESCENA_ALTO = 1120; // unidades de escena que caben en la altura del hero
  const DEMO_SEG = 75;      // un día completo en modo "ver el día"

  // ── Sol de Querétaro (20.59 N, 100.39 O, UTC-6 todo el año) ─────
  function solDelDia(fecha) {
    const inicio = Date.UTC(fecha.getUTCFullYear(), 0, 0);
    const N = Math.floor((fecha - inicio) / 864e5);
    const rad = Math.PI / 180, lat = 20.59;
    const decl = -23.44 * Math.cos((2 * Math.PI * (N + 10)) / 365);
    const w0 = Math.acos(-Math.tan(lat * rad) * Math.tan(decl * rad)) / rad;
    const B = (2 * Math.PI * (N - 81)) / 364;
    const eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
    const mediodia = 12 + (100.39 - 90) / 15 - eot / 60;
    return { salida: mediodia - w0 / 15, puesta: mediodia + w0 / 15, mediodia };
  }
  const fmtQro = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", hourCycle: "h23", hour: "numeric", minute: "numeric", second: "numeric" });
  function horaQro(d) {
    const p = Object.fromEntries(fmtQro.formatToParts(d).map((x) => [x.type, x.value]));
    return +p.hour + p.minute / 60 + p.second / 3600 + (d.getMilliseconds() / 3600000);
  }
  const SOL = solDelDia(new Date());

  // Hora "canónica": salida a las 7, mediodía 12.5, puesta a las 18, para leer la paleta
  function canonica(h) {
    const { salida, mediodia, puesta } = SOL;
    if (h < salida) return (h / salida) * 7;
    if (h < mediodia) return 7 + ((h - salida) / (mediodia - salida)) * 5.5;
    if (h < puesta) return 12.5 + ((h - mediodia) / (puesta - mediodia)) * 5.5;
    return 18 + ((h - puesta) / (24 - puesta)) * 6;
  }

  // ── Paleta por hora ───────────────────────────────
  const NOCHE = { alto: "#0a1030", medio: "#19224d", horiz: "#2a3263", sol: "#ffd9a0", nube: "#252c50", acento: "#2a2658", tinte: "#4a5488", noche: 1, estrellas: 1 };
  const CLAVES = [
    [0, NOCHE],
    [5.6, { alto: "#0f1840", medio: "#2b3368", horiz: "#5a4f7c", sol: "#ffc890", nube: "#3a3d66", acento: "#4b3d72", tinte: "#535a8c", noche: 1, estrellas: 0.8 }],
    [6.5, { alto: "#3b4a86", medio: "#a87d9e", horiz: "#f0a878", sol: "#ffbf7a", nube: "#e6a59a", acento: "#f08a62", tinte: "#c49a96", noche: 0.5, estrellas: 0.15 }],
    [7.4, { alto: "#e9d6bb", medio: "#a9c3df", horiz: "#f4dcc0", sol: "#ffe6b0", nube: "#fff2e2", acento: "#f3b98a", tinte: "#f2e2d2", noche: 0, estrellas: 0 }],
    [10, { alto: "#efe3c9", medio: "#8fb7e2", horiz: "#e4ecee", sol: "#fff6dc", nube: "#ffffff", acento: "#f2c992", tinte: "#ffffff", noche: 0, estrellas: 0 }],
    [14, { alto: "#f0e0c2", medio: "#8db4df", horiz: "#e9ebe4", sol: "#fff3d2", nube: "#fffdf8", acento: "#f0bf84", tinte: "#fff9f0", noche: 0, estrellas: 0 }],
    [16.6, { alto: "#f2d6a8", medio: "#9fbbdc", horiz: "#f7dcae", sol: "#ffd98c", nube: "#fff0d6", acento: "#f0a868", tinte: "#fff0d8", noche: 0, estrellas: 0 }],
    [17.5, { alto: "#e7a77a", medio: "#e8a37c", horiz: "#ffc982", sol: "#ffb054", nube: "#f7b896", acento: "#e0645a", tinte: "#f4b994", noche: 0.15, estrellas: 0 }],
    [18, { alto: "#a0607e", medio: "#d9787a", horiz: "#ffae6a", sol: "#ff8c4a", nube: "#c9788c", acento: "#b8466a", tinte: "#b88a96", noche: 0.5, estrellas: 0.05 }],
    [18.7, { alto: "#2c2c62", medio: "#5e4378", horiz: "#c46c6e", sol: "#ff8c4a", nube: "#6e4d74", acento: "#7a3a6a", tinte: "#6a6290", noche: 0.9, estrellas: 0.4 }],
    [19.6, { alto: "#0d1435", medio: "#1e2655", horiz: "#343868", sol: "#ffd9a0", nube: "#2a2f55", acento: "#2c2860", tinte: "#4a5488", noche: 1, estrellas: 0.95 }],
    [24, NOCHE],
  ];
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const CLAVES_RGB = CLAVES.map(([h, p]) => [h, Object.fromEntries(Object.entries(p).map(([k, v]) => [k, typeof v === "string" ? rgb(v) : v]))]);
  const mezcla = (a, b, t) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * t) : a + (b - a) * t);
  function paleta(h) {
    const c = canonica(((h % 24) + 24) % 24);
    let i = 0;
    while (i < CLAVES_RGB.length - 2 && CLAVES_RGB[i + 1][0] <= c) i++;
    const [h0, a] = CLAVES_RGB[i], [h1, b] = CLAVES_RGB[i + 1];
    let t = (c - h0) / (h1 - h0);
    t = t * t * (3 - 2 * t);
    const p = {};
    for (const k in a) p[k] = mezcla(a[k], b[k], t);
    return p;
  }

  // ── Medidas ───────────────────────────────────────
  // desp: cuánto se baja la escena (en unidades de escena). En pantallas angostas el texto ocupa
  // casi todo el ancho, así que la sierra y la ciudad bajan para quedar debajo de los botones.
  let W = 0, H = 0, dpr = 1, esc = 1, xa = 0, xb = 1600, vTop = 0, desp = 0, fondoTexto = 0;
  const pantallaY = (y) => H - (1000 - desp - y) * esc;
  const escenaY = (sy) => 1000 - desp - (H - sy) / esc;
  function medir() {
    const r = hero.getBoundingClientRect();
    W = r.width; H = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, ligero ? 1 : 1.5);
    esc = Math.max(H / ESCENA_ALTO, W / 2400);
    xa = 800 - W / 2 / esc; xb = 800 + W / 2 / esc;
    fondoTexto = contenido ? contenido.getBoundingClientRect().bottom - r.top : 0;
    desp = 0;
    if (W < 900 && contenido) {
      const horizonte = pantallaY(520);
      const objetivo = Math.min(H - 250, Math.max(horizonte, fondoTexto + 28));
      desp = Math.max(0, Math.min(260, (objetivo - horizonte) / esc));
    }
    vTop = 1000 - desp - H / esc;
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
  }

  // Arco del sol (o la luna) sobre lo que se ve de la escena
  function arco(p) {
    // En escritorio el texto va a la izquierda: el sol y la luna cruzan la parte derecha del cielo
    const ancho = xb - xa, ini = W > 900 ? 0.6 : 0.08, fin = 0.94;
    const x = xa + ancho * (ini + (fin - ini) * p);
    let yTop = Math.max(vTop, 0) + (520 - Math.max(vTop, 0)) * 0.08;
    // En pantallas angostas el sol y la luna no suben más allá de los botones (no pasan detrás del texto)
    if (W <= 900 && fondoTexto) yTop = Math.max(yTop, Math.min(470, escenaY(fondoTexto + 40)));
    const yH = 560;
    const s = Math.sin(Math.PI * p);
    const y = yH - Math.sign(s) * Math.pow(Math.abs(s), 0.8) * (yH - yTop);
    return [x, y];
  }

  // ── WebGL ─────────────────────────────────────────
  const VERT = `#version 300 es
  void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

  const FRAG = `#version 300 es
  precision highp float;
  uniform vec2 uRes; uniform float uEsc; uniform float uT; uniform float uDesp;
  uniform vec3 uSol, uLuna;
  uniform vec3 uAlto, uMedio, uHoriz, uSolCol, uNube, uAcento, uTinte;
  uniform float uNoche, uEstrellas;
  uniform sampler2D uMont, uCiudad, uLuces, uCerro, uFrente;
  out vec4 frag;

  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){
    vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
  }
  float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= .5; } return s; }

  // pinceladas: ruido estirado en una dirección que gira despacio por el cuadro
  float pincel(vec2 p){
    float ang = (noise(p * .0015) - .5) * .9;
    float c = cos(ang), s = sin(ang);
    vec2 q = mat2(c, -s, s, c) * p;
    return noise(q * vec2(.02, .11)) * .65 + noise(q * vec2(.05, .3) + 3.7) * .35;
  }

  vec2 uvCapa(vec2 q){ return vec2((q.x + 400.) / 2400., (q.y - 400.) / 600.); }
  vec4 capa(sampler2D t, vec2 p, float amp){
    vec2 w = vec2(noise(p * vec2(.05, .12)), noise(p * vec2(.05, .12) + 7.3)) - .5;
    vec2 uv = uvCapa(p + w * amp);
    // nivel de mipmap explícito: sin derivadas dentro de ramas, sin rayas en los bordes
    float lod = max(0., log2(float(textureSize(t, 0).x) / 2400. / uEsc));
    return textureLod(t, clamp(uv, 0., 1.), lod) * step(0., uv.y) * step(uv.y, 1.);
  }

  vec3 cielo(vec2 p, float b){
    float v = clamp(p.y / 520., -.4, 1.2);
    vec2 w = vec2(fbm(p * .0018 + vec2(uT * .01, 0.)), fbm(p * .0018 + vec2(5.2, 1.3) - uT * .008));
    float vv = v + (w.x - .5) * .22;
    vec3 c = mix(uAlto, uMedio, smoothstep(0., .62, vv));
    c = mix(c, uHoriz, smoothstep(.55, 1., vv));
    // manchas de la malla (los toques naranjas del cuadro)
    float m = smoothstep(.5, .8, fbm(p * .0025 + w * 1.5 + uT * .004));
    c = mix(c, uAcento, m * .5 * (1. - smoothstep(.35, .9, v)));
    // pinceladas del cielo
    c *= .96 + b * .08;

    // estrellas
    vec2 g = p / 9.; vec2 gi = floor(g); float h = hash(gi);
    if (h > .962) {
      vec2 ce = gi + .5 + (vec2(hash(gi + 3.1), hash(gi + 7.7)) - .5) * .7;
      float tw = .55 + .45 * sin(uT * (1. + h * 3.) + h * 40.);
      float br = h > .993 ? 1.6 : 1.;
      c += vec3(1., .96, .88) * smoothstep(.2 * br, 0., length(g - ce)) * tw * br * uEstrellas * (1. - smoothstep(.6, 1., v));
    }

    // sol
    float d = length(p - uSol.xy);
    float bajo = smoothstep(240., 540., uSol.y);
    c += uSolCol * (exp(-d / 260.) * .45 + exp(-d / 70.) * .45) * uSol.z * (.7 + bajo * .6);
    c = mix(c, uSolCol, uSol.z * bajo * exp(-abs(p.x - uSol.x) / 650.) * smoothstep(200., 540., p.y) * .45);
    c = mix(c, mix(uSolCol, vec3(1., .97, .86), .45), smoothstep(36., 33., d) * uSol.z);

    // luna
    float dl = length(p - uLuna.xy);
    c += vec3(.55, .62, .9) * exp(-dl / 170.) * .22 * uLuna.z;
    vec3 lunaCol = vec3(.94, .93, .87) * (.8 + .28 * fbm((p - uLuna.xy) * .09));
    c = mix(c, lunaCol, smoothstep(25., 22., dl) * uLuna.z);

    // nubes: cúmulos sobre la sierra y velos altos
    vec2 cp = p * vec2(.0042, .011) + vec2(uT * .0035, 0.);
    vec2 cw = vec2(noise(cp * 1.3), noise(cp * 1.3 + 4.1)) * .6;
    float cn = fbm(cp + cw);
    float cu = fbm(cp + cw + vec2(0., -.07));
    float banda = smoothstep(380., 470., p.y) * (1. - smoothstep(505., 540., p.y));
    float dens = cn + banda * .38 - .64;
    float nube = smoothstep(0., .12, dens);
    vec3 sombra = mix(uNube, uMedio, .5) * .86;
    vec3 nc = mix(sombra, uNube, clamp(.5 + (cn - cu) * 5., 0., 1.));
    nc += uSolCol * exp(-d / 520.) * .35 * uSol.z;
    c = mix(c, nc * (.95 + b * .1), nube);

    float velo = smoothstep(.55, .8, fbm(p * vec2(.0016, .018) + vec2(uT * .002, 3.))) * (1. - smoothstep(150., 420., p.y)) * .35;
    c = mix(c, uNube, velo);
    return c;
  }

  void main(){
    vec2 fc = gl_FragCoord.xy;
    vec2 p = vec2((fc.x - uRes.x * .5) / uEsc + 800., 1000. - uDesp - fc.y / uEsc);
    float b = pincel(p);

    // de adelante hacia atrás: si una capa ya tapa todo, no se pinta el cielo
    vec3 acc = vec3(0.); float tr = 1.;
    vec4 t;

    // primer plano, con un vaivén leve de viento en lo alto de las plantas
    vec2 pf = p;
    pf.x += sin(uT * 1.1 + p.x * .013 + noise(p * .02) * 3.) * 1.3 * smoothstep(990., 760., p.y);
    t = capa(uFrente, pf, 1.6);
    acc += tr * t.rgb * uTinte; tr *= 1. - t.a;

    if (tr > .002) {
      t = capa(uCerro, p, 1.6);
      acc += tr * mix(t.rgb * uTinte, uHoriz * t.a, .06); tr *= 1. - t.a;
    }
    if (tr > .002) {
      vec2 uv = uvCapa(p);
      float dentro = step(0., uv.y);
      uv = clamp(uv, 0., 1.);
      float lodL = max(0., log2(float(textureSize(uLuces, 0).x) / 2400. / uEsc));
      vec4 L = textureLod(uLuces, uv, lodL);
      vec4 Lb = textureLod(uLuces, uv, lodL + 3.);
      float tit = .8 + .2 * noise(p * .35 + uT * 1.7);
      float bruma = mix(.48, .12, smoothstep(530., 720., p.y));
      acc += tr * (L.rgb * tit * (1. - bruma * .5) + Lb.rgb * 1.3) * uNoche * dentro;
      t = capa(uCiudad, p, 1.);
      acc += tr * mix(t.rgb * uTinte, uHoriz * t.a, bruma); tr *= 1. - t.a;
    }
    if (tr > .002) {
      t = capa(uMont, p, 2.4);
      vec3 mt = mix(uTinte, vec3(1.), .2);
      acc += tr * mix(t.rgb * mt, uHoriz * t.a, .3); tr *= 1. - t.a;
    }
    if (tr > .002) acc += tr * cielo(p, b);

    // empaste: relieve de las pinceladas con luz rasante
    float hx = pincel(p + vec2(1.3, 0.)), hy = pincel(p + vec2(0., 1.3));
    vec3 n = normalize(vec3((b - hx) * 1.8, (b - hy) * 1.8, 1.));
    float luz = dot(n, normalize(vec3(-.45, .55, .7)));
    acc *= .935 + luz * .1;
    acc += (hash(fc + fract(uT)) - .5) * .025;
    frag = vec4(acc, 1.);
  }`;

  let gl = null, prog = null, U = {}, texturas = {};

  function compilar(tipo, src) {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  function iniciarGL() {
    gl = lienzo.getContext("webgl2", { alpha: false, antialias: false, premultipliedAlpha: false, powerPreference: "high-performance" });
    if (!gl) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    gl.bindVertexArray(gl.createVertexArray());
    for (const n of ["uRes", "uEsc", "uT", "uDesp", "uSol", "uLuna", "uAlto", "uMedio", "uHoriz", "uSolCol", "uNube", "uAcento", "uTinte", "uNoche", "uEstrellas", "uMont", "uCiudad", "uLuces", "uCerro", "uFrente"]) {
      U[n] = gl.getUniformLocation(prog, n);
    }
    return true;
  }
  function subirTextura(unidad, nombre, canvas) {
    gl.activeTexture(gl.TEXTURE0 + unidad);
    const t = texturas[nombre] || gl.createTexture();
    texturas[nombre] = t;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(U[nombre], unidad);
  }
  let escalaTex = 0, capas = null;
  function prepararPaisaje() {
    const objetivo = Math.min(1.6, Math.max(0.6, esc * dpr));
    if (capas && objetivo <= escalaTex * 1.3) return;
    escalaTex = objetivo;
    capas = window.Paisaje.generar(escalaTex);
    if (gl) {
      subirTextura(0, "uMont", capas.montanas);
      subirTextura(1, "uCiudad", capas.ciudad);
      subirTextura(2, "uLuces", capas.luces);
      subirTextura(3, "uCerro", capas.cerro);
      subirTextura(4, "uFrente", capas.frente);
    }
  }

  // Respaldo sin WebGL2: gradiente y paisaje tal cual
  function pintar2D(pal) {
    const c = lienzo.getContext("2d");
    const css = (a) => `rgb(${a.map((v) => Math.round(v * 255)).join(",")})`;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, pantallaY(620));
    g.addColorStop(0, css(pal.alto)); g.addColorStop(0.6, css(pal.medio)); g.addColorStop(1, css(pal.horiz));
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const { X0, Y0 } = window.Paisaje;
    for (const k of ["montanas", "ciudad", "cerro", "frente"]) {
      c.drawImage(capas[k], (X0 - xa) * esc, pantallaY(Y0), 2400 * esc, (1000 - Y0) * esc);
    }
  }

  // ── Colores del DOM según la luz ──────────────────
  const hexA = (a) => "#" + a.map((v) => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join("");
  const mult = (h, m) => hexA(rgb(h).map((v, i) => v * m[i]));
  const lum = (c) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  let ultimoCss = "";
  function aplicarCss(pal) {
    const tObj = pal.tinte.map((v) => v + (1 - v) * 0.3);
    const L = lum(pal.alto);
    const oscuro = Math.min(1, Math.max(0, (0.36 - L) / 0.08)); // 0 cielo claro, 1 cielo oscuro: cambio corto, sin grises lodosos
    const vars = {
      "--texto-hero": hexA(mezcla(rgb("#5c4a3d"), rgb("#e2dbcf"), oscuro)),
      "--titulo-hero": hexA(mezcla(rgb("#161412"), rgb("#f1efea"), oscuro)),
      "--t-tinta": hexA(mezcla(rgb("#141110"), rgb("#f1efea"), oscuro)),
      "--t-oro": hexA(mezcla(rgb("#a8722b"), rgb("#d6a45c"), oscuro)),
      "--t-cafe": hexA(mezcla(rgb("#5e3520"), rgb("#d9bf9c"), oscuro)),
      "--oro-hero": hexA(mezcla(rgb("#a4702e"), rgb("#d2a86a"), oscuro)),
    };
    const clave = JSON.stringify(vars);
    if (clave === ultimoCss) return;
    ultimoCss = clave;
    for (const k in vars) hero.style.setProperty(k, vars[k]);
  }

  // ── Tiempo ────────────────────────────────────────
  const params = new URLSearchParams(location.search);
  const estado = { modo: "real", hora: 12, inicioDemo: 0, horaDemo: 0 };
  if (params.has("hora")) { estado.modo = "fija"; estado.hora = parseFloat(params.get("hora")) || 12; }
  if (params.has("demo")) { estado.modo = "demo"; estado.horaDemo = horaQro(new Date()); }

  function horaActual(ahora) {
    if (estado.modo === "real") return horaQro(new Date());
    if (estado.modo === "demo") return (estado.horaDemo + ((ahora - estado.inicioDemo) / 1000) * (24 / DEMO_SEG)) % 24;
    return estado.hora;
  }

  function uniformes(h, t, pal) {
    const { salida, puesta } = SOL;
    const pd = (h - salida) / (puesta - salida);
    const [sx, sy] = arco(pd);
    const solZ = pd > -0.06 && pd < 1.06 ? 1 : 0;
    const largoNoche = 24 - (puesta - salida);
    const pn = (((h - puesta + 24) % 24)) / largoNoche;
    const [lx, ly] = arco(pn);
    const lunaZ = pn > 0 && pn < 1 ? Math.min(1, Math.min(pn, 1 - pn) * 12) : 0;
    gl.uniform2f(U.uRes, lienzo.width, lienzo.height);
    gl.uniform1f(U.uEsc, esc * dpr);
    gl.uniform1f(U.uDesp, desp);
    gl.uniform1f(U.uT, t);
    gl.uniform3f(U.uSol, sx, sy, solZ);
    gl.uniform3f(U.uLuna, lx, ly, lunaZ);
    gl.uniform3fv(U.uAlto, pal.alto); gl.uniform3fv(U.uMedio, pal.medio); gl.uniform3fv(U.uHoriz, pal.horiz);
    gl.uniform3fv(U.uSolCol, pal.sol); gl.uniform3fv(U.uNube, pal.nube); gl.uniform3fv(U.uAcento, pal.acento);
    gl.uniform3fv(U.uTinte, pal.tinte);
    gl.uniform1f(U.uNoche, pal.noche); gl.uniform1f(U.uEstrellas, pal.estrellas);
  }

  // ── Reloj del prototipo ───────────────────────────
  const salidaHora = reloj && reloj.querySelector("[data-hora]");
  const deslizador = reloj && reloj.querySelector("input[type=range]");
  const fmt = (h) => { const m = Math.floor(((h % 24) + 24) % 24 * 60); return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  function marcarModo() {
    if (!reloj) return;
    for (const b of reloj.querySelectorAll("[data-modo]")) b.setAttribute("aria-pressed", String(b.dataset.modo === estado.modo));
  }
  if (reloj && window.innerWidth < 700) reloj.open = false;
  if (reloj) {
    reloj.querySelector("[data-salida]").textContent = fmt(SOL.salida);
    reloj.querySelector("[data-puesta]").textContent = fmt(SOL.puesta);
    deslizador.addEventListener("input", () => { estado.modo = "fija"; estado.hora = parseFloat(deslizador.value); marcarModo(); });
    for (const b of reloj.querySelectorAll("[data-modo]")) {
      b.addEventListener("click", () => {
        const h = horaActual(performance.now());
        estado.modo = b.dataset.modo;
        if (estado.modo === "demo") { estado.horaDemo = h; estado.inicioDemo = performance.now(); }
        marcarModo();
      });
    }
    marcarModo();
  }

  // ── Bucle ─────────────────────────────────────────
  let visible = true, ultimoGL = -1e9, t0 = performance.now();
  let idCuadro = 0, vivo = true;
  // Sin nada que mostrar (fuera de pantalla, pestaña oculta o una ventana encima) el bucle se
  // detiene del todo, sin despertar 60 veces por segundo; lo reanudan el observador, el cambio de
  // pestaña o el aviso "modal-pantalla" que manda la ventana al abrirse o cerrarse
  function despertar() {
    if (vivo && !idCuadro && visible && !tapado()) idCuadro = requestAnimationFrame(cuadro);
  }
  const obsVisible = new IntersectionObserver((e) => { visible = e[0].isIntersecting; despertar(); });
  obsVisible.observe(hero);
  document.addEventListener("visibilitychange", despertar);
  window.addEventListener("modal-pantalla", despertar);

  function cuadro(ahora) {
    idCuadro = 0;
    if (!vivo || !visible || tapado()) return;
    idCuadro = requestAnimationFrame(cuadro);
    const t = reducido ? 0 : (ahora - t0) / 1000;
    const h = horaActual(ahora);
    const pal = paleta(h);
    // el cielo se pinta a ~24 cuadros (computadora) o ~10 (teléfono); con movimiento reducido,
    // una vez por minuto
    const cada = reducido && estado.modo === "real" ? 60000 : ligero ? 100 : 42;
    if (ahora - ultimoGL >= cada) {
      ultimoGL = ahora;
      if (gl) { uniformes(h, t, pal); gl.viewport(0, 0, lienzo.width, lienzo.height); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      else pintar2D(pal);
      aplicarCss(pal);
      if (salidaHora) salidaHora.textContent = fmt(h);
      if (deslizador && estado.modo !== "fija") deslizador.value = h.toFixed(2);
    }
  }

  // ── Cuadrícula de todo el hero (solo prototipo) ──
  // Filas A–J de arriba abajo y columnas 1–16 de izquierda a derecha (8 en pantallas chicas),
  // en proporción del hero: la misma celda cae en el mismo lugar en cualquier tamaño.
  const cuadricula = hero.querySelector(".hero-cuadricula");
  const casilla = reloj && reloj.querySelector("[data-cuadricula]");
  const FILAS = "ABCDEFGHIJ";
  function dibujarCuadricula() {
    if (!cuadricula || cuadricula.hidden) return;
    const cols = W < 700 ? 8 : 16, filas = FILAS.length;
    const cw = W / cols, ch = H / filas;
    let d = "";
    for (let i = 1; i < cols; i++) d += `<line class="${i % 4 ? "fina" : "guia"}" x1="${i * cw}" x2="${i * cw}" y1="0" y2="${H}"/>`;
    for (let j = 1; j < filas; j++) d += `<line class="${j % 2 ? "fina" : "guia"}" x1="0" x2="${W}" y1="${j * ch}" y2="${j * ch}"/>`;
    for (let j = 0; j < filas; j++) for (let i = 0; i < cols; i++) {
      d += `<text x="${i * cw + 4}" y="${j * ch + 13}">${FILAS[j]}${i + 1}</text>`;
    }
    cuadricula.setAttribute("viewBox", `0 0 ${W} ${H}`);
    cuadricula.innerHTML = d;
  }
  if (cuadricula) {
    const ver = (si) => { cuadricula.hidden = !si; if (casilla) casilla.checked = si; dibujarCuadricula(); };
    if (casilla) casilla.addEventListener("change", () => ver(casilla.checked));
    ver(params.has("cuadricula"));
  }

  function alCambiarTamano() {
    medir();
    prepararPaisaje();
    dibujarCuadricula();
    ultimoGL = -1e9;
  }

  try { iniciarGL(); } catch (e) { console.warn("Hero: sin WebGL2, uso respaldo", e); gl = null; }
  medir();
  prepararPaisaje();
  if (estado.modo === "demo") estado.inicioDemo = performance.now();
  let espera;
  const obsTam = new ResizeObserver(() => { clearTimeout(espera); espera = setTimeout(alCambiarTamano, 120); });
  obsTam.observe(hero);
  hero.classList.add("lista");
  // el alto del texto cambia cuando cargan las fuentes
  if (document.fonts) document.fonts.ready.then(() => { if (vivo) alCambiarTamano(); });
  despertar();

  function detener() {
    vivo = false;
    cancelAnimationFrame(idCuadro);
    clearTimeout(espera);
    obsVisible.disconnect();
    document.removeEventListener("visibilitychange", despertar);
    window.removeEventListener("modal-pantalla", despertar);
    obsTam.disconnect();
    if (gl) { const ext = gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); gl = null; }
    hero.classList.remove("lista");
    delete hero.__detenerHero;
  }
  hero.__detenerHero = detener;
  return detener;
}

  window.HeroDia = { iniciar };
  // En las páginas estáticas arranca solo; en Next lo inicia la portada (window.HERO_MANUAL)
  if (!window.HERO_MANUAL) iniciar(document.querySelector(".hero-dia"));
})();
