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

  /* ---------- Red de servicios ---------- */
  const net = document.getElementById("red");
  const nodes = [...net.querySelectorAll(".node")];
  const showNode = (node) => {
    net.classList.toggle("has-active", !!node);
    net.querySelectorAll(".is-on").forEach((el) => el.classList.remove("is-on"));
    if (!node) return;
    net.querySelectorAll(`.w-spoke[data-i="${node.dataset.i}"], .w-burst[data-i="${node.dataset.i}"]`)
      .forEach((el) => el.classList.add("is-on"));

    // La viñeta sale hacia afuera del gráfico y cambia de lado si no cabe en pantalla.
    const tip = document.getElementById(node.getAttribute("aria-describedby"));
    const box = net.getBoundingClientRect(), area = net.parentElement.getBoundingClientRect(), r = node.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2, gap = 28;
    const fitsAbove = y - gap - tip.offsetHeight > nav.offsetHeight + 8;
    const fitsBelow = y + gap + tip.offsetHeight < innerHeight - 8;
    const below = y > box.top + box.height / 2 ? fitsBelow || !fitsAbove : !fitsAbove;
    const left = Math.max(area.left, Math.min(x - tip.offsetWidth / 2, area.right - tip.offsetWidth));
    tip.style.left = `${left - box.left}px`;
    tip.style.top = `${(below ? y + gap : y - gap - tip.offsetHeight) - box.top}px`;
    tip.style.setProperty("--caret", `${x - left}px`);
    tip.classList.toggle("is-below", below);
    tip.classList.add("is-on");
    node.classList.add("is-on");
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
      const n = +slab.dataset.i;
      slab.classList.toggle("is-on", n === i);
      // Las placas de encima se levantan para dejar ver la elegida.
      slab.classList.toggle("is-lifted", i !== null && n < i);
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

  // El pulso recorre la torre de abajo hacia arriba y vuelve; cada placa destella a su paso.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const loop = { duration: 5200, iterations: Infinity };
    tower.querySelectorAll(".beam").forEach((beam) =>
      beam.animate({ strokeDashoffset: [-94, 6, -94] }, loop));
    slabs.forEach((slab) => {
      const level = slab.dataset.i / 4;
      const opacity = Array.from({ length: 53 }, (_, k) =>
        Math.max(0, 1 - Math.abs(Math.abs(1 - (k / 52) * 2) - level) * 6));
      slab.querySelector(".slab__flash").animate({ opacity }, loop);
    });
  }

  /* ---------- Aparición al bajar ---------- */
  // Sin JavaScript o con "reducir movimiento" activo, todo se muestra directamente.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const groups = [
      ".head", ".service", ".why__visual", ".why h2", ".reasons > div", ".about__title", ".about > *",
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
        if (el.getBoundingClientRect().top > innerHeight) el.classList.remove("is-in");
      });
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
