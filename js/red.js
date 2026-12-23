/* "¿Por qué elegirnos?": una red de servicios que cambia de forma para mostrar cada razón. */
(() => {
  const net = document.getElementById("red");
  const svg = net.querySelector("svg");
  const nodes = [...net.querySelectorAll(".node")];
  const list = document.querySelector(".reasons");
  const reasons = [...list.children];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const VW = 600, VH = 570, CX = 300, CY = 280, HOLD = 7;

  /* ---------- Formas ---------- */
  // ring: distancia al centro · turn: giro · r: tamaño de los nodos · core: tamaño del centro
  // edge: visibilidad del anillo · spoke: visibilidad de los radios · tag: altura del nombre
  const MODES = [
    { ring: 170, turn: 30, r: 94, core: 94, edge: 0, spoke: 0, tag: 34, up: -17 },
    { ring: 196, turn: 0, r: 54, core: 92, edge: 0.3, spoke: 1, tag: 70, up: 0 },
    { ring: 196, turn: 0, r: 56, core: 76, edge: 1, spoke: 1, tag: 72, up: 0 },
    { ring: 142, turn: 0, r: 44, core: 62, edge: 0.8, spoke: 1, tag: 58, up: 0 },
  ];

  // Iconos en píxeles, del mismo estilo que los títulos.
  const ICONS = [
    "........##. .......#### ......#.### .....#...#. ....#...#.. ...#...#... ..#...#.... .#...#..... .##.#...... .###....... .#.........",
    "########### #.#.#.....# ########### #.........# #.####....# #.........# #.##..###.# #.....###.# #.##..###.# #.........# ###########",
    "....###.... .#..###..#. ..#######.. ..##...##.. ###.....### ###.....### ###.....### ..##...##.. ..#######.. .#..###..#. ....###....",
    "..#######.. .#.......#. .##.....##. .#.#####.#. .#.......#. .##.....##. .#.#####.#. .#.......#. .##.....##. ..#######..",
    "......##... .....##.... ....##..... ...##...... ..########. ......##... .....##.... ....##..... ...##...... ..##.......",
    ".....#..... .....#..... ..#######.. .#.......#. ##.##.##.## ##.##.##.## .#.......#. .#.#####.#. .#.......#. ..#######..",
  ];
  const pixels = (map) => {
    const lines = map.split(" "), h = lines.length;
    return lines.flatMap((l, y) => [...l].map((c, x) => (c === "#" ? `M${x - 5.5} ${y - h / 2}h1.04v1.04h-1.04z` : ""))).join("");
  };

  const HEX = "M0-1 .866-.5V.5L0 1-.866.5V-.5Z";
  const add = (tag, attrs, parent) => {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return parent.appendChild(el);
  };
  const hex = (parent, cls) => add("path", { d: HEX, class: cls }, parent);

  const layer = add("g", {}, svg);
  const edges = nodes.map(() => add("path", { class: "net__line" }, layer));
  const spokes = nodes.map(() => add("path", { class: "net__line net__line--spoke" }, layer));

  // Brotes: seis hexágonos con "+" entre los nodos y seis más pequeños por fuera.
  const sprouts = Array.from({ length: 12 }, (_, j) => {
    const big = j < 6, angle = (big ? -60 : -90) + (j % 6) * 60;
    const link = add("path", { class: "net__line net__line--new" }, layer);
    const g = add("g", { class: "sprout" }, svg);
    hex(g, "hx");
    if (big) add("path", { class: "sprout__plus", d: "M-.4 0H.4M0-.4V.4" }, g);
    return { g, link, angle, j, big, dist: big ? 238 : 256, size: big ? 23 : 10, v: 0 };
  });

  const hexes = ICONS.map((map) => {
    const g = add("g", {}, svg), shape = add("g", {}, g);
    hex(shape, "hx");
    const glow = hex(shape, "hx hx--lit");
    const icon = add("path", { class: "net__icon", d: pixels(map) }, g);
    const check = add("g", { class: "net__check" }, g);
    add("circle", { r: 13 }, check);
    add("path", { d: "M-5.500 0-1.500 4 6-4.500" }, check);
    return { g, shape, glow, icon, check, lit: 0.4, done: 0 };
  });

  const core = add("g", { class: "net__core" }, svg);
  const coreShape = add("g", {}, core);
  hex(coreShape, "hx hx--core");
  const cs = add("g", { class: "net__cs" }, core);
  add("path", { class: "net__facets", d: "M0-56-24-28-48-28M0-56 24-28 48-28M-24-28H24M0 56-24 28-48 28M0 56 24 28 48 28M-24 28H24M-24-28-48 0-24 28M24-28 48 0 24 28" }, cs);
  add("path", { class: "net__letters", d: "M-4-13H-19L-26-6V6L-19 13H-4M27-13H11L6-8V-4L10 0H22L26 4V8L21 13H5" }, cs);
  const biz = add("text", { class: "net__biz" }, core);
  add("tspan", { x: 0, y: -4 }, biz).textContent = "Tu";
  add("tspan", { x: 0, y: 28 }, biz).textContent = "negocio";
  const pulses = nodes.map(() => add("path", { class: "net__pulse", d: "M-4-4h8v8h-8z" }, svg));

  /* ---------- Estado ---------- */
  let mode = 0, since = 0, hover = null, held = false, pinned = false, bizV = 0, coreGlow = 0.5;
  const cur = { ...MODES[0] };
  const mix = (a, b, k) => a + (b - a) * k;
  const polar = (deg, d) => [CX + Math.cos((deg * Math.PI) / 180) * d, CY + Math.sin((deg * Math.PI) / 180) * d];
  const at = (x, y, s) => `translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${Math.max(s, 0.001).toFixed(4)})`;
  const path = (a, b) => `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;

  // Luz de cada nodo y posición de su pulso (0 = centro, 1 = nodo) según la razón.
  const story = (i) => {
    if (still.matches) return { lit: 1, p: null, done: mode === 2 };
    if (mode === 0) return { lit: 0.45 + 0.55 * Math.max(0, Math.cos(since * 1.7 - (i * Math.PI) / 3)) ** 3, p: null };
    if (mode === 2) {
      const t = since - (0.9 + i * 0.75);
      return { lit: t > 0 ? 1 : 0.12, p: t > 0 && t < 0.7 ? 1 - t / 0.7 : null, done: t > 0 };
    }
    // Del centro hacia afuera, un nodo tras otro.
    const c = since * 0.62 - i / 6 - 0.2, p = c - Math.floor(c);
    return { lit: c > 1 ? 0.35 + 0.65 * Math.max(0, 1 - p * 1.6) : 0.25, p: c > 0 ? p : null };
  };

  const render = (dt) => {
    since += dt;
    const k = still.matches ? 1 : 1 - Math.exp(-dt * 5), quick = still.matches ? 1 : 1 - Math.exp(-dt * 10);
    for (const key in cur) cur[key] = mix(cur[key], MODES[mode][key], k);
    bizV = mix(bizV, mode === 1 ? 1 : 0, k);

    const scale = net.clientWidth / VW;
    const pos = nodes.map((_, i) => polar(-90 + i * 60 + cur.turn, cur.ring));
    nodes.forEach((node, i) => {
      const s = story(i), h = hexes[i], [x, y] = pos[i];
      const lit = hover === null ? s.lit : hover === i ? 1 : 0.12;
      h.lit = mix(h.lit, lit, quick);
      h.done = mix(h.done, s.done ? 1 : 0, quick);
      h.g.setAttribute("transform", at(x, y, 1));
      h.shape.setAttribute("transform", `scale(${cur.r.toFixed(2)})`);
      h.glow.style.opacity = h.lit.toFixed(3);
      h.icon.style.opacity = (0.45 + 0.55 * h.lit).toFixed(3);
      h.icon.setAttribute("transform", at(0, cur.up, cur.r * 0.062));
      h.check.setAttribute("transform", at(cur.r * 0.72, -cur.r * 0.62, h.done));

      node.style.left = `${(x / VW) * 100}%`;
      node.style.top = `${(y / VH) * 100}%`;
      node.style.width = node.style.height = `${cur.r * 1.75 * scale}px`;
      node.style.setProperty("--tag", `${cur.tag * scale + (1 - scale) * (cur.tag > 50 ? 8 : -4)}px`);
      node.classList.toggle("is-lit", h.lit > 0.7);
      node.classList.toggle("is-apart", cur.tag > 50);

      edges[i].setAttribute("d", path(pos[i], pos[(i + 1) % 6]));
      edges[i].style.opacity = cur.edge;
      spokes[i].setAttribute("d", path([CX, CY], pos[i]));
      spokes[i].style.opacity = cur.spoke;
      spokes[i].classList.toggle("is-on", hover === i);

      const p = s.p === null || hover !== null ? null : s.p;
      pulses[i].style.opacity = p === null ? 0 : Math.min(1, p * 6, (1 - p) * 6);
      if (p !== null) {
        const from = cur.core * 0.87, to = cur.ring - cur.r * 0.87;
        const [px, py] = polar(-90 + i * 60 + cur.turn, mix(from, to, p));
        pulses[i].setAttribute("transform", at(px, py, 1));
      }
    });

    sprouts.forEach((s) => {
      const born = mode === 3 && (still.matches || since > 0.7 + s.j * 0.28);
      s.v = mix(s.v, born ? 1 : 0, born ? k : quick);
      const to = polar(s.angle, mix(cur.ring, s.dist, s.v));
      s.g.setAttribute("transform", at(to[0], to[1], s.size * s.v));
      s.g.style.opacity = s.link.style.opacity = s.v;
      // Los grandes nacen entre dos nodos vecinos; los pequeños, de uno solo.
      s.link.setAttribute("d", s.big ? path(pos[s.j], to) + path(pos[(s.j + 1) % 6], to) : path(pos[s.j - 6], to));
    });

    const complete = mode === 2 && since > 5.4;
    coreGlow = mix(coreGlow, mode === 1 || complete ? 1 : 0.55, k);
    core.setAttribute("transform", at(CX, CY, 1));
    coreShape.setAttribute("transform", `scale(${cur.core.toFixed(2)})`);
    core.style.setProperty("--glow", coreGlow.toFixed(3));
    cs.setAttribute("transform", `scale(${(cur.core / 58).toFixed(3)})`);
    cs.style.opacity = 1 - bizV;
    biz.style.opacity = bizV;
  };

  /* ---------- Razones ---------- */
  const choose = (i) => {
    if (i !== mode) { mode = i; since = 0; }
    reasons.forEach((li, n) => {
      li.classList.toggle("is-open", n === i);
      li.querySelector("button").setAttribute("aria-expanded", n === i);
      li.style.setProperty("--time", n === i && (pinned || still.matches) ? 1 : 0);
    });
    if (still.matches) render(0);
  };
  // Todas las respuestas reservan el mismo alto, para que la página no salte al cambiar.
  const measure = () => list.style.setProperty("--answer",
    `${Math.max(...reasons.map((li) => li.querySelector("p").offsetHeight))}px`);

  reasons.forEach((li, i) => {
    li.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse") return;
      held = true;
      choose(i);
    });
    li.querySelector("button").addEventListener("click", () => { pinned = true; choose(i); });
  });
  list.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") held = false; });

  /* ---------- Viñetas de cada servicio ---------- */
  const bar = document.querySelector(".nav");
  const showNode = (node) => {
    net.querySelectorAll(".is-on").forEach((el) => el.classList.remove("is-on"));
    hover = node ? nodes.indexOf(node) : null;
    if (node) {
      // Sale hacia afuera del gráfico y cambia de lado si no cabe en pantalla.
      const tip = document.getElementById(node.getAttribute("aria-describedby"));
      const box = net.getBoundingClientRect(), r = node.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const up = r.height * 0.57 + 14, down = Math.max(up, node.querySelector("span").getBoundingClientRect().bottom - y + 14);
      const fitsAbove = y - up - tip.offsetHeight > bar.offsetHeight + 8;
      const fitsBelow = y + down + tip.offsetHeight < innerHeight - 8;
      const below = y > box.top + box.height / 2 ? fitsBelow || !fitsAbove : !fitsAbove;
      const left = Math.max(box.left, Math.min(x - tip.offsetWidth / 2, box.right - tip.offsetWidth));
      tip.style.left = `${left - box.left}px`;
      tip.style.top = `${(below ? y + down : y - up - tip.offsetHeight) - box.top}px`;
      tip.style.setProperty("--caret", `${x - left}px`);
      tip.classList.toggle("is-below", below);
      tip.classList.add("is-on");
      node.classList.add("is-on");
    }
    if (still.matches) render(0);
  };
  nodes.forEach((node) => {
    node.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && showNode(node));
    node.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && showNode(null));
    node.addEventListener("focus", () => showNode(node));
    node.addEventListener("blur", () => showNode(null));
    node.addEventListener("click", () => showNode(node));
  });
  document.addEventListener("pointerdown", (e) => !e.target.closest(".node") && showNode(null));
  document.addEventListener("keydown", (e) => e.key === "Escape" && showNode(null));

  /* ---------- Tiempo ---------- */
  let raf = 0, last = 0, visible = false;
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    render(dt);
    if (!pinned && !held && hover === null && !list.contains(document.activeElement)) {
      if (since >= HOLD) choose((mode + 1) % MODES.length);
      reasons[mode].style.setProperty("--time", Math.min(since / HOLD, 1).toFixed(3));
    }
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (still.matches) return render(0);
    if (visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };

  list.classList.add("is-live");
  choose(0);
  measure();
  render(0);
  document.fonts.ready.then(measure);
  new ResizeObserver(() => { measure(); render(0); }).observe(net);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (!visible) pinned = false; // al salir de la sección, la secuencia vuelve a correr sola
    run();
  }).observe(net);
  still.addEventListener("change", run);
})();
