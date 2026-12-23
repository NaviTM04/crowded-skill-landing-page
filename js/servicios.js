/* Servicios: las cuatro viñetas siguen a un mismo cliente, desde que reserva hasta que lo atiende la IA. */
(() => {
  const grid = document.querySelector(".services");
  const cards = [...grid.querySelectorAll(".service")];
  const wires = [...grid.querySelectorAll(".services__wire:not(.services__light) path")];
  const lights = [...grid.querySelectorAll(".services__light path")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const wide = matchMedia("(min-width: 900px)");
  const LAST = [3700, 2600, 3300, 7200]; // cuánto dura cada demostración, en ms

  /* ---------- Botón "Quiero esto": deja elegido el servicio en el formulario ---------- */
  const select = document.getElementById("servicio");
  grid.querySelectorAll("[data-service]").forEach((link) => link.addEventListener("click", () => {
    select.value = link.dataset.service;
    select.classList.add("is-picked");
    setTimeout(() => select.classList.remove("is-picked"), 3500);
  }));

  /* ---------- El borde se ilumina bajo el cursor ---------- */
  cards.forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const box = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - box.left}px`);
      card.style.setProperty("--my", `${e.clientY - box.top}px`);
    });
    card.addEventListener("pointerleave", () => card.style.removeProperty("--mx"));
  });

  /* ---------- Cables entre viñetas ---------- */
  const layout = () => cards.slice(1).forEach((b, i) => {
    const a = cards[i], ax = a.offsetLeft, ay = a.offsetTop, bx = b.offsetLeft, by = b.offsetTop;
    const row = ay === by, y = ay + a.offsetHeight / 2;
    const from = ax + a.offsetWidth / 2, to = bx + b.offsetWidth / 2, mid = (ay + a.offsetHeight + by) / 2;
    wires[i].setAttribute("d", row
      ? `M${ax + a.offsetWidth} ${y}H${bx}`
      : `M${from} ${ay + a.offsetHeight}V${mid}H${to}V${by}`);
  });
  new ResizeObserver(layout).observe(grid);
  layout();
  if (still.matches) return; // sin movimiento, las viñetas se ven ya completas

  /* ---------- Demostraciones ---------- */
  const cursor = grid.querySelector(".cursor");
  const targets = [...grid.querySelectorAll("[data-click]")];
  const moveCursor = () => {
    const box = cursor.parentElement.getBoundingClientRect();
    const [a, b, c] = targets.map((el) => {
      const r = el.getBoundingClientRect();
      return `translate(${r.left - box.left + r.width * 0.62}px, ${r.top - box.top + r.height * 0.55}px)`;
    });
    const start = `translate(${box.width * 0.85}px, ${box.height * 0.9}px)`;
    cursor.getAnimations().forEach((old) => old.cancel());
    const at = [0, 0.75, 0.85, 1.55, 1.65, 2.4, 3.6].map((s) => s / 3.6);
    cursor.animate({ transform: [start, a, a, b, b, c, c], offset: at, easing: "ease-in-out" }, { duration: 3600, fill: "both" });
  };

  // Escribe la respuesta letra por letra; el resto ocupa su lugar sin verse, para que nada salte.
  const typed = [...grid.querySelectorAll("[data-type]")].map((el) => {
    const text = el.textContent, on = document.createElement("span"), off = document.createElement("span");
    off.className = "chat__rest";
    el.replaceChildren(on, off);
    const set = (n) => { on.textContent = text.slice(0, n); off.textContent = text.slice(n); };
    set(text.length);
    return { set, size: text.length, wait: +el.dataset.type };
  });
  let typing = [];
  const stopTyping = () => { typing.forEach(clearInterval); typing = []; };
  const type = () => {
    stopTyping();
    const t0 = performance.now();
    typed.forEach((line) => {
      line.set(0);
      const id = setInterval(() => {
        const n = Math.floor((performance.now() - t0 - line.wait) / 26);
        if (n > 0) line.set(n);
        if (n >= line.size) clearInterval(id);
      }, 26);
      typing.push(id);
    });
  };

  const reset = (card) => {
    card.classList.remove("is-run");
    card.classList.add("is-wait");
    if (cards.indexOf(card) === 3) stopTyping();
  };
  const play = (card) => {
    card.classList.remove("is-wait", "is-run");
    void card.offsetWidth;
    card.classList.add("is-run");
    card.dataset.until = performance.now() + LAST[cards.indexOf(card)];
    if (card === cards[0]) moveCursor();
    if (card === cards[3]) type();
  };
  const spark = (i) => {
    const length = wires[i].getTotalLength();
    const light = lights[i];
    light.setAttribute("d", wires[i].getAttribute("d"));
    light.style.strokeDasharray = `${Math.min(40, length)} ${length + 60}`;
    light.animate({ strokeDashoffset: [Math.min(40, length), -length], opacity: [1, 1] }, { duration: Math.max(350, length * 1.1), easing: "ease-in-out" });
    return Math.max(350, length * 1.1);
  };
  /* ---------- La historia, de viñeta en viñeta ---------- */
  let timer = 0;
  const focus = (i) => cards.forEach((card, n) => card.classList.toggle("is-now", n === i));
  const tell = (i) => {
    focus(i);
    play(cards[i]);
    timer = setTimeout(() => {
      if (i < 3) timer = setTimeout(() => tell(i + 1), spark(i));
      else timer = setTimeout(again, 3500);
    }, LAST[i]);
  };
  // Si alguien está mirando una viñeta de cerca, espera antes de volver a empezar.
  const again = () => { if (grid.matches(":hover")) timer = setTimeout(again, 1500); else begin(); };
  const begin = () => {
    clearTimeout(timer);
    cards.forEach(reset);
    timer = setTimeout(() => tell(0), 900);
  };
  const stop = () => { clearTimeout(timer); focus(-1); };

  cards.forEach((card) => card.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse" && card.classList.contains("is-run") && performance.now() > +card.dataset.until) play(card);
  }));

  // En pantallas anchas corre la historia completa; apiladas, cada viñeta se activa al llegar a ella.
  const seen = new Map();
  const start = () => {
    stop();
    if (wide.matches) { if (seen.get(grid)) begin(); }
    else cards.forEach((card) => (seen.get(card) ? play(card) : reset(card)));
  };
  new IntersectionObserver(([e]) => {
    seen.set(grid, e.isIntersecting);
    if (wide.matches) e.isIntersecting ? begin() : stop();
  }, { threshold: 0.2 }).observe(grid);
  const each = new IntersectionObserver((entries) => entries.forEach((e) => {
    seen.set(e.target, e.isIntersecting);
    if (wide.matches) return;
    if (e.isIntersecting) play(e.target);
    else if (e.boundingClientRect.top > innerHeight * 0.4) reset(e.target);
  }), { threshold: 0.45 });
  cards.forEach((card) => each.observe(card));
  wide.addEventListener("change", start);
  cards.forEach(reset);
})();
