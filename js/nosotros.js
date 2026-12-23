/* Cubo de "Nosotros": 64 cubitos dispersos que se juntan en uno solo.
   Cada área del equipo es una de las tres piezas que lo forman. */
(() => {
  const canvas = document.getElementById("union");
  const ctx = canvas.getContext("2d");
  const items = [...document.querySelectorAll(".team li")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // Un color y una dirección de salida por área: Diseño, Desarrollo, Automatización e IA.
  const TONES = [[226, 248, 255], [27, 228, 255], [58, 118, 255]];
  const AXES = [[0, 1, 0], [0, 0, 1], [1, 0, 0]];
  const N = 4, HALF = 0.46, FLY = 1.15, SPREAD = 1.5;
  const PITCH = 0.56, CP = Math.cos(PITCH), SP = Math.sin(PITCH);

  // Números "al azar" fijos, para que la escena sea siempre la misma.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const around = (min, max) => {
    const a = rnd() * Math.PI * 2, h = rnd() * 2 - 1, r = min + rnd() * (max - min);
    const k = Math.sqrt(1 - h * h) * r;
    return [Math.cos(a) * k, h * r * 0.8, Math.sin(a) * k];
  };

  const cubes = [];
  for (let y = 0; y < N; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const m = Math.max(x, y, z);
    // Las tres piezas encajan entre sí alrededor de la esquina que mira al frente.
    const area = x === m && z < m ? 2 : z === m && y < m ? 1 : 0;
    cubes.push({
      area, home: [x - 1.5, y - 1.5, z - 1.5], from: around(2.7, 3.7),
      delay: (y / N) * SPREAD * 0.7 + rnd() * SPREAD * 0.3, phase: rnd() * 6.28, size: HALF,
    });
  }
  // Unos pocos quedan flotando alrededor.
  const loose = Array.from({ length: 12 }, (_, i) => ({
    area: i % 3, from: around(3.5, 3.9), phase: rnd() * 6.28, size: 0.1 + rnd() * 0.09, loose: true,
  }));
  const all = [...cubes, ...loose];

  let W = 0, H = 0, S = 1, clock = 0, built = 0, started = still.matches, active = null, yaw = Math.PI / 4;
  const out = [0, 0, 0], lit = [1, 1, 1];

  const project = (x, y, z, ca, sa) => {
    const d = x * sa + z * ca;
    return [W / 2 + (x * ca - z * sa) * S, H / 2 + (d * SP - y * CP) * S, d * CP + y * SP];
  };
  const corners = (h) => [
    [[-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]],   // arriba
    [[-h, -h, h], [h, -h, h], [h, h, h], [-h, h, h]],   // frente izquierdo
    [[h, -h, -h], [h, -h, h], [h, h, h], [h, h, -h]],   // frente derecho
  ];
  const LIGHT = [0.62, 0.2, 0.36];

  const trace = (c, p, f, ca, sa) => {
    ctx.beginPath();
    for (const [x, y, z] of corners(c.size)[f]) {
      const q = project(p[0] + x, p[1] + y, p[2] + z, ca, sa);
      ctx.lineTo(q[0], q[1]);
    }
    ctx.closePath();
  };

  // Cuánto ha avanzado cada cubito hacia su lugar, de 0 a 1.
  const travel = (c) => (still.matches ? 1 : Math.min(Math.max((built - c.delay) / FLY, 0), 1));

  const place = (c) => {
    const drift = Math.sin(clock * 0.7 + c.phase) * 0.14;
    if (c.loose) return [c.from[0], c.from[1] + drift, c.from[2]];
    const k = travel(c);
    // Llega, se pasa apenas y encaja.
    const e = 1 + 1.9 * (k - 1) ** 3 + 0.9 * (k - 1) ** 2;
    return c.home.map((v, i) =>
      c.from[i] + (v - c.from[i]) * e + (i === 1 ? drift * (1 - k) : 0) + AXES[c.area][i] * out[c.area]);
  };

  const draw = () => {
    const ca = Math.cos(yaw), sa = Math.sin(yaw);
    ctx.clearRect(0, 0, W, H);
    ctx.lineWidth = 1.2;
    ctx.lineJoin = "round";
    all.map((c) => { const p = place(c); return { c, p, d: project(...p, ca, sa)[2] }; })
      .sort((a, b) => a.d - b.d)
      .forEach(({ c, p }) => {
        const l = lit[c.area] * (c.loose ? 0.7 : 1);
        // Dispersos son pequeños; crecen al acercarse a su lugar.
        const size = c.loose ? c.size : c.size * (0.5 + 0.5 * travel(c));
        ctx.strokeStyle = `rgba(${TONES[c.area]},${0.9 * l})`;
        for (let f = 0; f < 3; f++) {
          const rgb = TONES[c.area].map((v, i) => Math.round([4, 14, 32][i] + (v - [4, 14, 32][i]) * LIGHT[f] * l));
          trace({ size }, p, f, ca, sa);
          ctx.fillStyle = `rgb(${rgb})`;
          ctx.fill();
          ctx.stroke();
        }
      });
  };

  /* ---------- Movimiento ---------- */
  const step = (dt) => {
    clock += dt;
    if (started) built += dt;
    const ease = still.matches ? 1 : 1 - Math.exp(-dt * 9);
    for (let i = 0; i < 3; i++) {
      out[i] += ((active === i ? 0.95 : 0) - out[i]) * ease;
      lit[i] += ((active === null || active === i ? 1 : 0.3) - lit[i]) * ease;
    }
    if (!still.matches) yaw = Math.PI / 4 + Math.sin(clock * 0.45) * 0.2;
    draw();
  };
  let raf = 0, last = 0, visible = false;
  const frame = (now) => {
    step(Math.min((now - last) / 1000, 0.05));
    last = now;
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (still.matches) return step(0);
    if (visible) { last = performance.now(); raf = requestAnimationFrame(frame); }
  };

  /* ---------- Áreas del equipo ---------- */
  const show = (i) => {
    if (i === active) return;
    active = i;
    items.forEach((li, n) => {
      li.classList.toggle("is-on", n === i);
      li.classList.toggle("is-off", i !== null && n !== i);
    });
    if (still.matches) step(0);
  };
  items.forEach((li, i) => {
    li.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && show(i));
    li.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && show(null));
    li.addEventListener("click", () => show(i));
  });

  // Busca la pieza bajo el cursor con el cubo cerrado, para que no parpadee al separarse.
  const pick = (e) => {
    const box = canvas.getBoundingClientRect(), ca = Math.cos(yaw), sa = Math.sin(yaw);
    const dpr = canvas.width / W;
    const x = (e.clientX - box.left) * dpr, y = (e.clientY - box.top) * dpr;
    let best = null, depth = -Infinity;
    for (const c of cubes) {
      const d = project(...c.home, ca, sa)[2];
      if (d <= depth) continue;
      for (let f = 0; f < 3; f++) {
        trace({ size: 0.5 }, c.home, f, ca, sa);
        if (ctx.isPointInPath(x, y)) { best = c.area; depth = d; }
      }
    }
    return best;
  };
  canvas.addEventListener("pointermove", (e) => e.pointerType === "mouse" && show(pick(e)));
  canvas.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && show(null));
  canvas.addEventListener("click", (e) => show(pick(e)));
  document.addEventListener("pointerdown", (e) => !e.target.closest(".team li, #union") && show(null));

  /* ---------- Arranque ---------- */
  new ResizeObserver(() => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W, H) / 8.2;
    draw();
  }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(canvas);
  new IntersectionObserver(([e]) => { if (e.isIntersecting) started = true; }, { threshold: 0.5 }).observe(canvas);
  // Al volver al inicio se desarma, como el resto de animaciones de la página.
  addEventListener("scroll", () => { if (scrollY <= 10 && !visible) { started = still.matches; built = 0; } }, { passive: true });
  still.addEventListener("change", run);
})();
