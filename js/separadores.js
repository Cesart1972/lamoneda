/* =====================================================
   SEPARADORES AUTOMÁTICOS (v10.0)
   Cada categoría empieza con una imagen armada en el celular:
   el nombre de la categoría a la izquierda y 3 fotos de sus
   productos en tarjetas blancas en abanico a la derecha.
   - Se dibuja recién cuando la barra se va a ver (no carga de más).
   - En el celular es 3 a 1; en pantallas anchas se estira a lo
     ancho (180 px de alto) para no quedar gigante.
   - Si la categoría no tiene fotos, queda la barra de siempre.
   Configuración: cliente/config.js → separadores
   ===================================================== */

const SEPARADORES = Object.assign(
  { automatico: true, estilo: "empresa", imagenes: {} },
  (typeof CLIENTE !== "undefined" && CLIENTE.separadores) || {}
);

const separadoresHechos = new Map(); // nombre|ancho → dataURL

function normSeparador(texto) {
  return String(texto || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
}

// Una foto por grupo (el poster si tiene) y los productos sueltos; primero destacados y con stock
function fotosParaSeparador(nombre) {
  if (typeof products === "undefined") return [];
  const cat = normSeparador(nombre);
  const grupos = new Map();
  products.forEach((p, i) => {
    if (normSeparador(p.category) !== cat || !p.image) return;
    const clave = String(p.keywords || "").trim() ? "g:" + normSeparador(p.keywords) : "p:" + i;
    const actual = grupos.get(clave);
    const esPoster = typeof tipoMuestra === "function" && tipoMuestra(p) === "poster";
    const puntos = (esPoster ? 4 : 0) + (p.destacado ? 2 : 0) + (p.inStock !== false ? 1 : 0);
    if (!actual || puntos > actual.puntos) grupos.set(clave, { src: p.image, puntos, orden: i });
  });
  return [...grupos.values()].sort((a, b) => b.puntos - a.puntos || a.orden - b.orden).slice(0, 3).map(x => x.src);
}

function mezclaColorSeparador(hex, otro, t) {
  const a = hex.replace("#", "").match(/../g).map(x => parseInt(x, 16));
  const b = otro.replace("#", "").match(/../g).map(x => parseInt(x, 16));
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

function cargarImagenSeparador(src) {
  return new Promise(resolve => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function rectanguloRedondeado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function estiloSeparador(numero) {
  const elegido = SEPARADORES.estilo === "variado"
    ? ["empresa", "claro", "oscuro"][numero % 3]
    : SEPARADORES.estilo;
  const P = (typeof CLIENTE !== "undefined" && CLIENTE.colores?.principal) || "#FFA500";
  if (elegido === "claro") {
    return { fondo: [mezclaColorSeparador(P, "#ffffff", .9), mezclaColorSeparador(P, "#ffffff", .75)], texto: "#1d1f1e", deco: mezclaColorSeparador(P, "#ffffff", .55), acento: P };
  }
  if (elegido === "oscuro") {
    return { fondo: ["#232726", "#111413"], texto: "#ffffff", deco: P + "26", acento: P };
  }
  return { fondo: [P, mezclaColorSeparador(P, "#000000", .28)], texto: "#ffffff", deco: "rgba(255,255,255,.10)", acento: "#ffffff" };
}

async function dibujarSeparador(nombre, fotos, ancho, numero) {
  const H = 360;
  const W = Math.round(ancho);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const E = estiloSeparador(numero);

  // Fondo con degradé y círculos suaves
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, E.fondo[0]);
  g.addColorStop(1, E.fondo[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = E.deco;
  [[W - 260, 180, 260], [W - 40, 30, 150], [W - 480, 400, 120]].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });

  // Fotos en abanico a la derecha
  const imgs = (await Promise.all(fotos.map(cargarImagenSeparador))).filter(Boolean);
  const lugares = imgs.length >= 3
    ? [[W - 380, 190, 200, -8], [W - 120, 190, 200, 8], [W - 250, 180, 236, 0]]
    : imgs.length === 2
      ? [[W - 340, 185, 220, -6], [W - 170, 185, 220, 6]]
      : [[W - 250, 180, 250, 0]];
  imgs.slice(0, 3).forEach((im, i) => {
    const [x, y, t, rot] = lugares[i];
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot * Math.PI / 180);
    ctx.shadowColor = "rgba(0,0,0,.28)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = "#ffffff";
    rectanguloRedondeado(ctx, -t / 2, -t / 2, t, t, 22);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.save();
    rectanguloRedondeado(ctx, -t / 2 + 10, -t / 2 + 10, t - 20, t - 20, 14);
    ctx.clip();
    const k = Math.min((t - 24) / im.width, (t - 24) / im.height);
    ctx.drawImage(im, -im.width * k / 2, -im.height * k / 2, im.width * k, im.height * k);
    ctx.restore();
    ctx.restore();
  });

  // Nombre de la categoría (hasta 3 renglones, la letra se achica para entrar)
  try { await document.fonts?.load?.("700 80px Fredoka"); } catch (e) { /* sigue con la del sistema */ }
  const x0 = 64;
  const maxW = imgs.length ? Math.min(W - 580, 900) : W - 128;
  const altoMax = H - 2 * 46 - 34;
  let tam = 96;
  let lineas = [];
  const partir = texto => {
    const ls = [];
    let l = "";
    texto.split(" ").forEach(w => {
      const prueba = l ? l + " " + w : w;
      if (ctx.measureText(prueba).width > maxW && l) { ls.push(l); l = w; } else l = prueba;
    });
    ls.push(l);
    return ls;
  };
  const entra = () => lineas.length <= 3 && lineas.every(l => ctx.measureText(l).width <= maxW) && lineas.length * tam * 1.04 <= altoMax;
  do {
    ctx.font = `700 ${tam}px Fredoka, system-ui, sans-serif`;
    lineas = partir(nombre.toUpperCase());
    if (entra()) break;
    tam -= 3;
  } while (tam > 30);

  const alto = tam * 1.04;
  let y = (H - (34 + lineas.length * alto)) / 2;
  ctx.fillStyle = E.acento;
  rectanguloRedondeado(ctx, x0 + 2, y, 64, 8, 4);
  ctx.fill();
  y += 34 + tam * .78;
  ctx.fillStyle = E.texto;
  lineas.forEach(l => { ctx.fillText(l, x0, y); y += alto; });

  return canvas.toDataURL("image/webp", 0.85);
}

// Proporción según el ancho de la barra: 3 a 1 en el celular; en pantallas anchas, 180 px de alto
function anchoDelSeparador(barra) {
  const w = barra.getBoundingClientRect().width || 340;
  const proporcion = Math.max(3, Math.round((w / 180) * 2) / 2);
  return 360 * proporcion;
}

function ponerImagenSeparador(barra, src) {
  const img = document.createElement("img");
  img.className = "separadorImagen";
  img.alt = "";
  img.decoding = "async";
  img.src = src;
  img.onload = () => barra.classList.add("conImagen");
  barra.appendChild(img);
}

// Número fijo de cada categoría (para el estilo "variado")
let ordenCategorias = null;
function numeroDeCategoria(nombre) {
  if (!ordenCategorias) {
    ordenCategorias = [];
    (typeof products !== "undefined" ? products : []).forEach(p => {
      const c = normSeparador(p.category);
      if (c && !ordenCategorias.includes(c)) ordenCategorias.push(c);
    });
  }
  return Math.max(0, ordenCategorias.indexOf(normSeparador(nombre)));
}

async function generarSeparador(barra) {
  const nombre = barra.dataset.nombre || "";
  const fotos = fotosParaSeparador(nombre);
  if (!fotos.length) return;
  const ancho = anchoDelSeparador(barra);
  const clave = nombre + "|" + ancho;
  if (!separadoresHechos.has(clave)) {
    separadoresHechos.set(clave, dibujarSeparador(nombre, fotos, ancho, numeroDeCategoria(nombre)));
  }
  try {
    ponerImagenSeparador(barra, await separadoresHechos.get(clave));
  } catch (error) {
    console.error("No se pudo armar el separador de", nombre, error);
  }
}

const observadorSeparadores = "IntersectionObserver" in window
  ? new IntersectionObserver(entradas => {
      entradas.forEach(e => {
        if (!e.isIntersecting) return;
        observadorSeparadores.unobserve(e.target);
        generarSeparador(e.target);
      });
    }, { rootMargin: "800px 0px" })
  : null;

// La llama crearBarraCategoria (app.js) con cada barra nueva
function adornarSeparador(barra) {
  const nombre = barra.dataset.nombre || "";
  const propia = SEPARADORES.imagenes?.[nombre];
  if (propia) {
    ponerImagenSeparador(barra, propia);
    return;
  }
  if (!SEPARADORES.automatico) return;
  if (observadorSeparadores) observadorSeparadores.observe(barra);
  else generarSeparador(barra);
}
