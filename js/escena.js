// Escena del hero: cubo de cristal con órbita y redes de nodos en las esquinas.
// Canvas 2D con proyección propia, sin librerías.
(() => {
  const canvas = document.getElementById("escena");
  const slot = document.getElementById("cubo");
  const hero = canvas.parentElement;
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const TAU = Math.PI * 2;

  let W, H, cx, cy, S, narrow;
  const aim = { x: 0, y: 0 }, look = { x: 0, y: 0 };

  /* Resplandor reutilizable (más barato que shadowBlur) */
  const glow = document.createElement("canvas");
  glow.width = glow.height = 128;
  {
    const g = glow.getContext("2d");
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, "rgba(225,250,255,1)");
    r.addColorStop(0.12, "rgba(90,215,255,.75)");
    r.addColorStop(0.4, "rgba(20,130,255,.2)");
    r.addColorStop(1, "rgba(0,80,255,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  }
  const spark = (x, y, r, a = 1) => {
    ctx.globalAlpha = a;
    ctx.drawImage(glow, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };
  const line = (a, b, power) => {
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    for (const [w, alpha] of [[11, 0.05], [5, 0.13], [1.6, 0.85]]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = `rgba(${w < 2 ? "150,232,255" : "20,140,255"},${alpha * power})`;
      ctx.stroke();
    }
  };

  /* Geometría del cubo */
  const V = [];
  for (const y of [-1, 1]) for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) V.push([x, y, z]);
  const E = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
  const F = [[0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7], [0, 1, 2, 3], [4, 5, 6, 7]];

  const projector = (yaw, pitch, roll) => {
    const [sy, cyw, sp, cp, sr, cr] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)];
    return ([x, y, z], k = 1) => {
      const x1 = x * cyw + z * sy, z1 = -x * sy + z * cyw;
      const y1 = y * cp + z1 * sp, z2 = -y * sp + z1 * cp;
      const persp = (S * k * 7) / (7 - z2 * k);
      return [cx + (x1 * cr - y1 * sr) * persp, cy + (x1 * sr + y1 * cr) * persp, z2];
    };
  };

  /* Redes de las esquinas: coordenadas relativas al hero */
  const NETS = [
    { p: [[-0.02, 0.8], [0.012, 0.75], [0.066, 0.92], [0.16, 0.91], [0.083, 0.875], [0.02, 1.02], [0.21, 1.02]], t: [[0, 4, 2], [2, 4, 3], [0, 2, 5]], e: [[1, 2], [2, 3], [0, 3], [2, 5], [3, 6]] },
    { p: [[-0.01, 0.24], [0.027, 0.11], [0.055, 0.2]], t: [], e: [[0, 1], [1, 2], [2, 0]] },
    { p: [[0.935, 0.2], [0.981, 0.1], [1.02, 0.04], [1.02, 0.17]], t: [[0, 1, 3]], e: [[0, 1], [1, 2], [1, 3], [0, 3]] },
    { p: [[0.69, 0.92], [0.742, 0.84], [0.787, 0.88], [0.819, 0.79], [0.856, 0.765], [0.889, 0.63], [0.937, 0.51], [1.02, 0.58], [0.92, 0.69]], t: [[1, 3, 2], [5, 6, 8]], e: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [5, 6], [6, 7], [5, 8], [8, 7], [4, 7]] },
    { p: [[0.83, 1.03], [0.872, 0.92], [0.964, 0.955], [1.02, 0.77]], t: [[1, 2, 3]], e: [[0, 1], [1, 2], [2, 3], [1, 3]] },
  ];
  /* Cubos que flotan alrededor del principal: [x, y, tamaño], en unidades del cubo */
  const WIRE = [[-1.72, -1.42, 0.27], [1.78, 1.38, 0.31], [-1.5, 1.42, 0.21]];
  const BITS = Array.from({ length: 30 }, (_, i) => {
    const a = i * 2.39996, r = 1.5 + ((i * 0.6180339) % 1) * 0.75;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.95, 0.034 + (i % 4) * 0.011];
  });

  const drawNets = (t) => {
    for (const [n, net] of NETS.entries()) {
      // En pantallas angostas solo quedan las redes que no cruzan el texto.
      if (narrow && n !== 0 && n !== 4) continue;
      const P = net.p.map(([x, y], i) => [
        x * W + Math.sin(t * 0.35 + i * 1.7 + n) * 6,
        y * H + Math.cos(t * 0.3 + i * 2.1 + n) * 6,
      ]);
      for (const tri of net.t) {
        const [a, b, c] = tri.map((i) => P[i]);
        const g = ctx.createLinearGradient(a[0], a[1], c[0], c[1]);
        g.addColorStop(0, "rgba(10,110,200,.28)");
        g.addColorStop(1, "rgba(5,50,110,.04)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c);
        ctx.fill();
      }
      ctx.lineWidth = 1;
      ctx.strokeStyle = "rgba(35,150,235,.42)";
      ctx.beginPath();
      for (const [a, b] of net.e) { ctx.moveTo(...P[a]); ctx.lineTo(...P[b]); }
      ctx.stroke();
      P.forEach(([x, y], i) => spark(x, y, i % 3 === 2 ? 15 : 10, 0.95));
    }
  };

  const drawFloating = (t) => {
    BITS.forEach(([x, y, k], i) => {
      const s = S * k;
      const px = cx + x * S + Math.sin(t * 0.4 + i) * S * 0.04;
      const py = cy + y * S + Math.cos(t * 0.5 + i * 1.9) * S * 0.07;
      const w = s * 0.87, h = s * 0.5, light = 0.45 + (i % 3) * 0.25;
      // Cara superior, izquierda y derecha, cada una con su luz.
      const faces = [
        [[0, -s], [w, -h], [0, 0], [-w, -h], "190,244,255", 0.95],
        [[-w, -h], [0, 0], [0, s], [-w, h], "40,150,225", 0.6],
        [[w, -h], [0, 0], [0, s], [w, h], "90,200,245", 0.75],
      ];
      for (const [p, q, u, v, rgb, alpha] of faces) {
        ctx.fillStyle = `rgba(${rgb},${alpha * light})`;
        ctx.beginPath();
        ctx.moveTo(px + p[0], py + p[1]);
        for (const c of [q, u, v]) ctx.lineTo(px + c[0], py + c[1]);
        ctx.fill();
      }
    });
    WIRE.forEach(([x, y, k], i) => {
      const a = 0.6 + Math.sin(t * 0.3 + i * 2) * 0.5, ca = Math.cos(a), sa = Math.sin(a);
      const ox = cx + x * S, oy = cy + y * S + Math.sin(t * 0.45 + i * 2.2) * S * 0.07;
      const P = V.map(([vx, vy, vz]) => {
        const z = -vx * sa + vz * ca;
        return [ox + (vx * ca + vz * sa) * S * k, oy + (vy * 0.87 + z * 0.5) * S * k];
      });
      for (const [m, n] of E) line(P[m], P[n], 0.5);
    });
  };

  const drawRing = (t, front) => {
    const ring = projector(0, 0.32, -0.36);
    const N = 160;
    const head = (t * 0.045) % 1;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU, b = ((i + 1) / N) * TAU;
      const p = ring([Math.cos(a) * 2.12, 0, Math.sin(a) * 2.12]);
      if (p[2] >= 0 !== front) continue;
      const q = ring([Math.cos(b) * 2.12, 0, Math.sin(b) * 2.12]);
      // Dos destellos opuestos recorren la órbita con estela.
      const tail = Math.max(1 - ((head - i / N + 1) % 1) * 3.2, 1 - ((head + 0.5 - i / N + 1) % 1) * 3.2, 0);
      line(p, q, 0.3 + tail * 0.8);
    }
    for (const h of [head, head + 0.5]) {
      const p = ring([Math.cos(h * TAU) * 2.12, 0, Math.sin(h * TAU) * 2.12]);
      if (p[2] >= 0 === front) spark(p[0], p[1], S * 0.24);
    }
  };

  const drawCube = (t) => {
    const yaw = 0.5 + Math.sin(t * 0.42) * 0.26 + look.x * 0.5;
    const pitch = 0.5 + Math.sin(t * 0.33) * 0.06 + look.y * 0.3;
    const P = projector(yaw, pitch, 0.06);
    const out = V.map((v) => P(v));
    const inn = V.map((v) => P(v, 0.72));

    for (const f of F) {
      const q = f.map((i) => out[i]);
      const z = q.reduce((s, p) => s + p[2], 0) / 4;
      const g = ctx.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
      const k = z > 0 ? 1 : 0.5;
      g.addColorStop(0, `rgba(60,170,255,${0.36 * k})`);
      g.addColorStop(0.4, `rgba(15,90,200,${0.09 * k})`);
      g.addColorStop(1, `rgba(40,150,255,${0.2 * k})`);
      ctx.fillStyle = g;
      ctx.beginPath();
      q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.fill();
    }
    for (const [a, b] of E) line(inn[a], inn[b], 0.3);
    V.forEach((_, i) => line(inn[i], out[i], 0.22));

    // Monograma: plano central que acompaña el giro del cubo.
    const M = projector(yaw * 0.62, pitch * 0.35, -0.07);
    const o = M([0, 0, 0]), u = M([0.01, 0, 0]), v = M([0, 0.01, 0]);
    ctx.save();
    ctx.transform(u[0] - o[0], u[1] - o[1], v[0] - o[0], v[1] - o[1], o[0], o[1]);
    ctx.lineJoin = "bevel";
    const cs = new Path2D("M-8-34H-40L-56-18V18L-40 34H-8M60-34H24L10-22V-10L20 0H46L56 10V22L42 34H6");
    ctx.lineWidth = 17;
    ctx.strokeStyle = "#a9efff";
    ctx.shadowColor = "rgba(0,140,255,.9)";
    ctx.shadowBlur = S * 0.3;
    ctx.stroke(cs);
    ctx.restore();

    for (const [a, b] of E) line(out[a], out[b], out[a][2] + out[b][2] > 0 ? 1 : 0.5);
    out.forEach((p) => spark(p[0], p[1], S * (p[2] > 0 ? 0.26 : 0.16), 0.9));
  };

  const draw = (t) => {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    drawNets(t);
    ctx.globalAlpha = 0.55;
    ctx.drawImage(glow, cx - S * 3, cy - S * 3, S * 6, S * 6);
    ctx.globalAlpha = 1;
    // Reflejo en el suelo
    ctx.drawImage(glow, cx - S * 1.5, cy + S * 1.88, S * 3, S * 0.24);
    drawFloating(t);
    drawRing(t, false);
    drawCube(t);
    drawRing(t, true);
  };

  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const box = hero.getBoundingClientRect(), s = slot.getBoundingClientRect();
    W = box.width; H = box.height;
    narrow = W < 900;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = s.left - box.left + s.width / 2;
    cy = s.top - box.top + s.height / 2;
    S = Math.min(s.width / 4.7, s.height / 4.1);
    draw(clock);
  };

  let clock = 0, last = 0, raf = 0, visible = true;
  const frame = (now) => {
    clock += Math.min((now - last) / 1000, 0.05);
    last = now;
    look.x += (aim.x - look.x) * 0.05;
    look.y += (aim.y - look.y) * 0.05;
    draw(clock);
    raf = requestAnimationFrame(frame);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (visible && !still.matches) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  hero.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    aim.x = (e.clientX / innerWidth - 0.5) * 2;
    aim.y = (e.clientY / innerHeight - 0.5) * 2;
  });
  hero.addEventListener("pointerleave", () => { aim.x = aim.y = 0; });
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(hero);
  still.addEventListener("change", run);
  resize();
})();
