// Connects the list of sites in index.html to the island.
const root = document.documentElement, $ = (s) => document.querySelector(s);
const canvas = $("#scene"), list = $("#sites"), labels = $("#labels"), clock = $("#time"), iris = $("#iris");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = matchMedia("(max-width: 720px), (max-width: 1000px) and (orientation: portrait)"), canHover = matchMedia("(hover: hover) and (pointer: fine)");

const sites = [...list.children].map((li) => {
  const link = li.querySelector("a"), site = { li, link, name: li.querySelector("h2").textContent, landmark: li.dataset.landmark, color: li.dataset.color || "#2f7fb8", ink: li.dataset.ink || "#ffffff" };
  li.style.setProperty("--c", site.color);
  li.style.setProperty("--on", site.ink);
  const go = document.createElement("span");
  go.className = "go";
  go.setAttribute("aria-hidden", "true");
  go.textContent = "Visit site";
  link.append(go);
  return site;
});

/* Time of day: starts from the visitor's clock (see <head>), the button steps through the rest. */
const TIMES = ["day", "sunset", "night"];
const ICONS = {
  day: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/></svg>',
  sunset: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 17h18M7 21h10M7.5 17a4.5 4.5 0 0 1 9 0M12 6.5v2.4M4.6 9.6l1.7 1.7M19.4 9.6l-1.7 1.7"/></svg>',
  night: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/></svg>',
};
let island = null;
function setTime(name) {
  root.dataset.time = name;
  const next = TIMES[(TIMES.indexOf(name) + 1) % 3];
  clock.innerHTML = ICONS[name];
  clock.setAttribute("aria-label", `Change the light to ${next}`);
  clock.title = `Change the light to ${next}`;
  $('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--sea").trim();
  island?.setTime(name);
}
setTime(root.dataset.time);
clock.addEventListener("click", () => setTime(TIMES[(TIMES.indexOf(root.dataset.time) + 1) % 3]));

try {
  const { createIsland } = await import("./island.js?v=3");
  island = createIsland(canvas, sites, { still, time: root.dataset.time });
  connect();
} catch (error) {
  // No WebGL, or it failed to load: the list still does the whole job.
  console.warn("Island unavailable, showing the list only.", error);
  root.classList.add("flat");
}

function connect() {
  let active = -1, leaving = false;

  const tags = sites.map((site) => {
    const a = document.createElement("a");
    a.href = site.link.href; a.textContent = site.name; a.tabIndex = -1;
    a.style.setProperty("--c", site.color); a.style.setProperty("--on", site.ink);
    labels.append(a);
    return a;
  });
  let sizes = [];
  const measure = () => { sizes = tags.map((a) => [a.offsetWidth, a.offsetHeight]); };

  function activate(i) {
    if (i === active) return;
    for (const list of [sites.map((s) => s.li), tags]) { list[active]?.classList.remove("on"); list[i]?.classList.add("on"); }
    active = i;
    island.setActive(i);
  }
  const look = (i) => { root.classList.toggle("close", i >= 0); island.focus(i); };

  function layout() {
    const w = innerWidth, h = innerHeight;
    const room = phone.matches
      ? { left: 0, right: 0, top: $("header").getBoundingClientRect().bottom, bottom: h - list.getBoundingClientRect().top }
      : { left: $("main").offsetWidth + 24, right: 24, top: 40, bottom: 30 };
    measure();
    island.resize({ w, h }, room);
    if (!phone.matches) lift(-1);
    else if (active >= 0) lift(active);
  }

  island.onFrame = () => {
    if (phone.matches) return;
    tags.forEach((a, i) => {
      const p = island.label(i);
      a.style.transform = `translate(${(p.x - sizes[i][0] / 2).toFixed(1)}px, ${(p.y - sizes[i][1] - 6).toFixed(1)}px)`;
    });
  };

  // Phones: whatever the card describes gets thrown up out of the map.
  function lift(i, wait) {
    if (!phone.matches) i = -1;
    island.present(i, wait);
    if (i >= 0 && !still && navigator.userActivation?.hasBeenActive) setTimeout(() => navigator.vibrate?.(18), 300);
  }

  // Walk through the front door: zoom in, fill the screen with the site's colour, go.
  function enter(i) {
    if (leaving) return;
    const href = sites[i].link.href;
    if (still) return void (location.href = href);
    leaving = true;
    const p = island.label(i);
    iris.style.setProperty("--c", sites[i].color);
    iris.style.setProperty("--x", `${p.x}px`); iris.style.setProperty("--y", `${p.y + 40}px`);
    island.dive(i);
    root.classList.add("leaving");
    setTimeout(() => { location.href = href; }, 560);
  }
  addEventListener("pageshow", (e) => { if (e.persisted) { leaving = false; root.classList.remove("leaving"); activate(-1); look(-1); if (phone.matches) show(centred()); island.start(); } });

  /* List: pointing at or tabbing to a site moves the camera to it. */
  let back;
  const show = (i) => { clearTimeout(back); activate(i); look(i); lift(i); };
  const rest = () => { clearTimeout(back); back = setTimeout(() => { if (!leaving) { activate(-1); look(-1); } }, 260); };
  sites.forEach((site, i) => {
    site.link.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse" && !phone.matches) show(i); });
    site.link.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !phone.matches) rest(); });
    site.link.addEventListener("focus", () => { if (site.link.matches(":focus-visible")) show(i); });
    site.link.addEventListener("blur", () => { if (!phone.matches) rest(); });
    tags[i].addEventListener("pointerenter", () => activate(i));
    tags[i].addEventListener("pointerleave", () => activate(-1));
    tags[i].addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); enter(i); });
  });

  /* Phone cards: whichever card is centred has the camera. At either end of the row it's the
     first or last card, which can't reach the centre on a wide tablet. */
  let ticking = false, tapped = 0;
  list.addEventListener("scroll", () => {
    if (!phone.matches || ticking || performance.now() - tapped < 800) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const i = centred();
      if (i !== active || !root.classList.contains("close")) show(i);
    });
  }, { passive: true });
  function centred() {
    const x = list.scrollLeft, end = list.scrollWidth - list.clientWidth, mid = x < 40 ? 0 : x > end - 40 ? innerWidth : innerWidth / 2;
    let best = 0, dist = Infinity;
    sites.forEach((s, i) => { const b = s.li.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mid); if (d < dist) { dist = d; best = i; } });
    return best;
  }

  /* Canvas: drag to turn, point to name, click to visit. */
  let grab = null;
  canvas.addEventListener("pointerdown", (e) => { if (!e.isPrimary || e.button) return; grab = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, v: 0, at: e.timeStamp }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener("pointermove", (e) => {
    if (!e.isPrimary) return;
    if (grab) {
      if (!grab.moved && Math.hypot(e.clientX - grab.sx, e.clientY - grab.sy) > 6) { grab.moved = true; grab.x = e.clientX; grab.y = e.clientY; canvas.classList.add("dragging"); root.classList.add("moved"); if (canHover.matches) activate(-1); }
      if (grab.moved) {
        const dx = e.clientX - grab.x, dt = Math.max(1, e.timeStamp - grab.at) / 1000;
        island.drag(dx, e.clientY - grab.y);
        grab.v = grab.v * 0.6 + (dx / dt) * 0.4; grab.x = e.clientX; grab.y = e.clientY; grab.at = e.timeStamp;
      }
    } else if (e.pointerType === "mouse") {
      const i = island.pick(e.clientX, e.clientY);
      canvas.classList.toggle("over", i >= 0);
      activate(i);
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (!grab || !e.isPrimary) return;
    const g = grab; grab = null;
    canvas.classList.remove("dragging");
    if (g.moved) { if (!still && e.timeStamp - g.at < 80) island.fling(Math.max(-900, Math.min(900, g.v))); return; }
    const i = island.pick(e.clientX, e.clientY);
    if (i < 0) { if (phone.matches || e.pointerType !== "mouse") { if (!phone.matches) activate(-1); look(-1); } return; }
    if (e.metaKey || e.ctrlKey) return void window.open(sites[i].link.href, "_blank", "noopener");
    if (e.pointerType === "mouse" && !phone.matches) return enter(i);
    // Touch: the first tap looks closer, the second visits.
    if (i === active && root.classList.contains("close")) return enter(i);
    show(i);
    tapped = performance.now();
    if (phone.matches) list.scrollTo({ left: sites[i].li.offsetLeft - (innerWidth - sites[i].li.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  });
  canvas.addEventListener("pointercancel", () => { grab = null; canvas.classList.remove("dragging"); });
  canvas.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !grab) { activate(-1); canvas.classList.remove("over"); } });
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); island.stop(); });
  canvas.addEventListener("webglcontextrestored", () => island.start());
  document.addEventListener("visibilitychange", () => (document.hidden ? island.stop() : island.start()));

  if (!canHover.matches) $("#hint").textContent = "Drag to look around, tap a landmark";
  addEventListener("resize", layout);
  layout();
  island.jump();
  document.fonts?.ready.then(layout);
  island.start();
  root.classList.add("ready");
  // The first card is already on screen, so its landmark goes up too, with the whole island in view.
  if (phone.matches) setTimeout(() => { if (active < 0) { const i = centred(); activate(i); lift(i, 0); } }, still ? 0 : 900);
  if (location.hash === "#debug") window.island = island;
}
