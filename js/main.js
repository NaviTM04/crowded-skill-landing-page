(() => {
  const cfg = window.CONTACTO;
  const phone = cfg.whatsapp.replace(/\D/g, "");

  /* ---------- Canales de contacto ---------- */
  const channels = {
    whatsapp: phone && { href: `https://wa.me/${phone}`, text: `+${phone}` },
    instagram: cfg.instagram && { href: `https://www.instagram.com/${cfg.instagram}/`, text: `@${cfg.instagram}` },
  };
  document.querySelectorAll("[data-channel]").forEach((a) => {
    const c = channels[a.dataset.channel];
    if (!c) {
      if ("optional" in a.dataset) a.hidden = true;
      return;
    }
    a.href = c.href + (a.dataset.text ? `?text=${encodeURIComponent(a.dataset.text)}` : "");
    if (c.href.startsWith("http")) {
      a.target = "_blank";
      a.rel = "noopener";
    }
    const value = a.querySelector("[data-value]");
    if (value) value.textContent = c.text;
  });

  document.getElementById("anio").textContent = new Date().getFullYear();

  /* ---------- Menú ---------- */
  const nav = document.getElementById("nav");
  const toggle = nav.querySelector(".nav__toggle");
  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", open);
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  };
  toggle.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (e) => e.target.closest("a") && setMenu(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("is-open")) {
      setMenu(false);
      toggle.focus();
    }
  });

  // Marca el último enlace del menú cuya sección ya se alcanzó.
  const links = [...nav.querySelectorAll(".nav__menu a:not(.btn)")];
  const targets = links.map((a) => document.querySelector(a.hash));
  const markActive = () => {
    const line = innerHeight * 0.4;
    let active = 0;
    targets.forEach((t, i) => t.getBoundingClientRect().top <= line && (active = i));
    links.forEach((a, i) => (i === active ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
  };
  addEventListener("scroll", markActive, { passive: true });
  markActive();

  /* ---------- Botón flotante ---------- */
  // Se oculta desde Contacto en adelante: ahí ya hay WhatsApp y taparía el formulario.
  const wa = document.getElementById("wa");
  const contacto = document.getElementById("contacto");
  const toggleWa = () => wa.classList.toggle("is-hidden", contacto.getBoundingClientRect().top < innerHeight - 100);
  addEventListener("scroll", toggleWa, { passive: true });
  addEventListener("resize", toggleWa);
  toggleWa();

  /* ---------- Torre de tecnologías ---------- */
  const tech = document.querySelector(".tech");
  const tower = document.getElementById("torre");
  const rows = [...document.querySelectorAll(".stack > div")];
  const slabs = [...tower.querySelectorAll(".slab__body")];
  const hits = [...tower.querySelectorAll(".slab-hit")];
  const showLayer = (i) => {
    tech.classList.toggle("has-active", i !== null);
    rows.forEach((row, n) => row.classList.toggle("is-on", n === i));
    slabs.forEach((slab) => {
      slab.classList.toggle("is-on", +slab.dataset.i === i);
    });
  };
  const bindLayer = (el, i) => {
    el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && showLayer(i));
    el.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && showLayer(null));
    el.addEventListener("click", () => showLayer(i));
  };
  rows.forEach(bindLayer);
  hits.forEach((hit) => bindLayer(hit, +hit.dataset.i));
  document.addEventListener("pointerdown", (e) => !e.target.closest(".slab-hit, .stack > div") && showLayer(null));

  // La luz sube por la torre; en cada piso se desvía hacia su fila y al final enciende el cubo CS.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const loop = { duration: 6500, iterations: Infinity };
    const climb = 0.55, floors = 0.418; // fracción del ciclo hasta la cima y hasta el último piso
    tower.querySelectorAll(".beam").forEach((beam) =>
      beam.animate({ strokeDashoffset: [10, -102, -102], offset: [0, climb, 1] }, loop));
    slabs.forEach((slab) => {
      const i = +slab.dataset.i, at = 0.02 + ((4 - i) / 4) * floors;
      const peak = (end) => [0, at, at + 0.015, end, 1];
      slab.querySelector(".slab__flash").animate({ opacity: [0, 0, 1, 0, 0], offset: peak(at + 0.16) }, loop);
      rows[i].animate(
        { opacity: [0, 0, 1, 1, 0, 0], left: ["-20px", "-20px", "-20px", "calc(var(--wire) - 46px)", "calc(var(--wire) - 46px)", "calc(var(--wire) - 46px)"], offset: [0, at, at + 0.01, at + 0.08, at + 0.1, 1] },
        { ...loop, pseudoElement: "::after" });
      rows[i].querySelectorAll("dd span").forEach((tag, n) => {
        const on = at + 0.08 + n * 0.012;
        tag.animate({ color: ["#f3f9ff", "#f3f9ff", "#1be4ff", "#f3f9ff", "#f3f9ff"], offset: [0, on, on + 0.015, on + 0.17, 1] }, loop);
      });
    });
    tower.querySelector(".cap").animate(
      { filter: [0.55, 0.55, 1, 0.55, 0.55].map((o, n) => `drop-shadow(0 0 ${n === 2 ? 30 : 14}px rgb(27 180 255 / ${o}))`), offset: [0, climb - 0.02, climb + 0.02, climb + 0.25, 1] }, loop);
  }

  /* ---------- Aparición al bajar ---------- */
  // Sin JavaScript o con "reducir movimiento" activo, todo se muestra directamente.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const groups = [
      ".head", ".service", ".why__visual", ".why h2", ".reasons > li", ".about__title", ".about > *",
      ".team", ".stack > div", ".contact > div > h2, .contact__lead", ".channels li", ".form", ".footer__grid > *",
    ];
    const items = groups.flatMap((selector) =>
      [...document.querySelectorAll(selector)].map((el, i) => {
        el.classList.add("reveal");
        el.style.setProperty("--d", `${i * 90}ms`);
        return el;
      }));
    // Las filas de tecnologías entran junto con su placa, de abajo hacia arriba.
    if (innerWidth >= 900) rows.forEach((row, i) => row.style.setProperty("--d", `${(4 - i) * 160}ms`));
    const steps = document.querySelector(".steps");
    const stepItems = [...steps.children];
    document.documentElement.classList.add("anima");

    /* Etapas: cada pantalla dibuja su avance cuando la línea llega a ella */
    const wide = matchMedia("(min-width: 900px)");
    const play = (li) => { li.classList.remove("is-live"); void li.offsetWidth; li.classList.add("is-live"); };
    let timers = [];
    // Solo desde aquí el CSS oculta los dibujos: si este código no corre, se ven completos.
    steps.classList.add("has-shots");
    const live = (li, wait) => timers.push(setTimeout(() => li.classList.contains("is-live") || play(li), wait));
    new MutationObserver(() => {
      if (wide.matches) { if (steps.classList.contains("is-in")) stepItems.forEach((li, i) => live(li, 250 + i * 420)); }
      else stepItems.forEach((li) => li.classList.contains("is-in") && live(li, 250));
    }).observe(steps, { attributes: true, attributeFilter: ["class"], subtree: true });
    stepItems.forEach((li) => {
      const on = () => {
        if (li.classList.contains("is-on") || !li.classList.contains("is-live")) return;
        stepItems.forEach((other) => other.classList.toggle("is-on", other === li));
        play(li);
      };
      li.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && on());
      li.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && li.classList.remove("is-on"));
      li.addEventListener("click", on);
    });

    // Un pulso recorre la ruta y enciende cada pantalla a su paso.
    const pulse = document.querySelector(".route__pulse");
    let routeSeen = false;
    new IntersectionObserver(([e]) => { routeSeen = e.isIntersecting; }).observe(steps);
    setInterval(() => {
      if (!routeSeen || document.hidden || !stepItems.every((li) => li.classList.contains("is-live"))) return;
      const travel = 3600;
      const stops = stepItems.map((li) =>
        `${li.offsetLeft + 7}px ${li.offsetTop + parseFloat(getComputedStyle(li, "::before").top) + 7}px`);
      pulse.animate({ translate: stops }, travel);
      pulse.animate({ opacity: [0, 1, 1, 0], offset: [0, 0.04, 0.96, 1] }, travel);
      stepItems.forEach((li, i) => li.querySelector(".shot__bg").animate(
        { stroke: ["#1be4ff", "#2a5a80"] }, { duration: 1100, delay: (i / 4) * travel, easing: "ease-out" }));
    }, 7500);

    const show = (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-in"));
    const onEnter = new IntersectionObserver(show, { rootMargin: "0px 0px -8% 0px" });
    [...items, ...stepItems].forEach((el) => onEnter.observe(el));
    // En escritorio la escalera arranca completa, cuando ya se ve buena parte de ella.
    const onHalf = new IntersectionObserver(show, { threshold: 0.45 });
    onHalf.observe(steps);
    onHalf.observe(tower);

    // Al volver al inicio se rearma todo para que se repita en el siguiente recorrido.
    addEventListener("scroll", () => {
      if (scrollY > 10) return;
      [...items, ...stepItems, steps, tower].forEach((el) => {
        if (el.getBoundingClientRect().top > innerHeight) el.classList.remove("is-in", "is-live");
      });
      timers.forEach(clearTimeout);
      timers = [];
    }, { passive: true });
  }

  /* ---------- Formulario ---------- */
  const form = document.getElementById("form");
  const status = document.getElementById("estado");
  const messages = {
    nombre: "Escribe tu nombre.",
    correo: "Escribe un correo válido, por ejemplo ana@empresa.com.",
    mensaje: "Cuéntanos brevemente qué necesitas.",
  };
  const check = (name) => {
    const input = form.elements[name];
    const ok = input.value.trim() !== "" && input.validity.valid;
    input.setAttribute("aria-invalid", !ok);
    document.getElementById(`e-${name}`).textContent = ok ? "" : messages[name];
    return ok;
  };
  form.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") === "true") check(e.target.name);
  });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    status.textContent = "";
    const bad = Object.keys(messages).filter((n) => !check(n));
    if (bad.length) return form.elements[bad[0]].focus();

    if (!channels.whatsapp) {
      status.textContent = `WhatsApp aún no está disponible. Escríbenos por Instagram: @${cfg.instagram}.`;
      return;
    }
    const d = Object.fromEntries(new FormData(form));
    const text = `Hola, soy ${d.nombre.trim()}.\nNecesito: ${d.servicio}\n\n${d.mensaje.trim()}\n\nMi correo: ${d.correo.trim()}`;
    window.open(`${channels.whatsapp.href}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    status.textContent = "Abrimos WhatsApp con tu mensaje listo. Solo falta que pulses enviar.";
  });
})();
