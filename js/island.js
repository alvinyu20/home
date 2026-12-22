// The island: ground, roads, trees, light, camera. Landmarks come from landmarks.js.
import * as T from "../vendor/three.min.js";
import { Kit, path, random, ribbon, signMat, windowMat } from "./kit.js";
import { createLaunch } from "./launch.js?v=3";
import { LANDMARKS, LOTS, house, smooth } from "./landmarks.js?v=3";

const TAU = Math.PI * 2, SEA = -1;

// Light for each time of day. The sea colour itself is --sea in style.css.
const LIGHT = {
  day: { sky: "#eaf7ff", ground: "#b7c98a", hemi: 2.1, sun: "#fff3d6", sunPower: 2.7, from: [-16, 26, 14], shade: 0.17, shallow: "#a5e4e2", shallowOn: 0.75, night: 0 },
  sunset: { sky: "#ffd0c4", ground: "#a07a8c", hemi: 1.75, sun: "#ffae6b", sunPower: 3, from: [-25, 11.5, 10], shade: 0.24, shallow: "#ffcba6", shallowOn: 0.7, night: 0.55 },
  night: { sky: "#7f97ea", ground: "#3a3f7d", hemi: 1.45, sun: "#a9bcff", sunPower: 0.95, from: [14, 24, -4], shade: 0.32, shallow: "#2c4688", shallowOn: 0.75, night: 1 },
};

const edge = (a) => 1 + 0.06 * Math.sin(3 * a + 1) + 0.045 * Math.sin(5 * a + 2.2) + 0.03 * Math.sin(2 * a);
function coast(scale) {
  const s = new T.Shape();
  for (let i = 0; i <= 120; i++) {
    const a = i / 120 * TAU, x = Math.cos(a) * 21 * edge(a) * scale, z = Math.sin(a) * 15.4 * edge(a) * scale;
    i ? s.lineTo(x, -z) : s.moveTo(x, -z);
  }
  return s;
}
const inland = (x, z) => { const a = Math.atan2(z / 15.4, x / 21); return Math.hypot(x / 21, z / 15.4) / edge(a); };

const ROADS = [
  [[[-6.2, 0.2], [-5.2, 3], [-1.6, 3.9], [2.6, 3.6], [5, 1.6], [4.9, -1.4], [2.2, -3.2], [-2.6, -3.4], [-5.4, -2.2]], true],
  [[[-5.3, 2.6], [-6.6, 4.4], [-7.4, 6.4], [-9.6, 7.2], [-11.4, 7.2]], false],
  [[[-0.8, 3.95], [-0.8, 5.4]], false],
  [[[4.9, -1.2], [6.2, -2.4], [8.2, -2.9]], false],
  [[[-5.2, -2.2], [-6.1, -3.2], [-6.6, -4.4]], false],
  [[[5.1, 1.2], [5.5, 2.4], [5.9, 3.2]], false],
  [[[2.6, 3.6], [5.6, 6.6], [9.4, 8.8], [13.2, 9.3], [15.6, 9.3]], false],
];

export function createIsland(canvas, sites, { still, time }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(24, 1, 5, 300);
  const hemi = new T.HemisphereLight(), sun = new T.DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(Math.min(innerWidth, innerHeight) < 600 ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 28, bottom: -28, near: 1, far: 90 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(hemi, sun, sun.target);

  /* Sea: the page shows through, so only shallows, foam and shadows are drawn. */
  const flat = (geo, mat, y) => { const m = new T.Mesh(geo.rotateX(-Math.PI / 2), mat); m.position.y = y; scene.add(m); return m; };
  const shallowMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false });
  flat(new T.ShapeGeometry(coast(1.17), 1), shallowMat, SEA + 0.01);
  const seaShade = new T.ShadowMaterial({ transparent: true, depthWrite: false });
  flat(new T.PlaneGeometry(110, 90), seaShade, SEA + 0.03).receiveShadow = true;
  const foam = [0, 1, 2].map(() => {
    const outer = coast(1), hole = coast(0.991);
    outer.holes.push(new T.Path(hole.getPoints().reverse()));
    return flat(new T.ShapeGeometry(outer, 1), new T.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false }), SEA + 0.02);
  });

  /* Land */
  const slab = (scale, top, depth, color, bevel) => {
    const g = new T.ExtrudeGeometry(coast(scale), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 1 });
    g.rotateX(-Math.PI / 2).translate(0, top - depth - bevel, 0);
    return [g, color];
  };
  const land = new Kit();
  land.add(...slab(0.985, -0.42, 0.7, "#f6dd9f", 0.25), { smooth: true });
  land.add(...slab(0.915, 0, 0.5, "#8fcb67", 0.22), { smooth: true });
  const curves = ROADS.map(([p, closed]) => path(p, closed));
  curves.forEach((c, i) => { land.add(ribbon(c, i ? 1.0 : 1.35, 90, 0.022 + i * 0.001), "#d9c79d"); land.add(ribbon(c, i ? 0.8 : 1.12, 90, 0.035 + i * 0.001), "#fbf1d8"); });
  // Pond in the middle of town.
  land.tube(1, 1, 0.05, "#d9c79d", { at: [-0.4, 0.0, -1.7], size: [2.1, 1, 1.05] }).tube(1, 1, 0.05, "#6cc3dd", { at: [-0.4, 0.02, -1.7], size: [1.9, 1, 0.88] });
  land.ball(0.16, "#fff", { at: [-0.9, 0.13, -1.8], size: [1.4, 0.8, 1] }).ball(0.08, "#fff", { at: [-0.68, 0.3, -1.8] }).box(0.09, 0.03, 0.05, "#ff9d2e", { at: [-0.58, 0.29, -1.8] });

  /* Landmarks */
  const places = [], hits = [], lots = [...LOTS];
  sites.forEach((site, i) => {
    const plan = LANDMARKS[site.landmark], at = plan ? plan.at : lots.shift() || [0, -1];
    const made = plan ? plan.build() : house(site.color), holder = new T.Group();
    holder.position.set(at[0], plan?.at === LANDMARKS.lighthouse.at ? SEA + 0.35 : 0, at[1]);
    holder.add(made.group);
    scene.add(holder);
    const hit = new T.Mesh(new T.BoxGeometry(...made.hit));
    hit.position.set(at[0] + (made.hitAt?.[0] || 0), holder.position.y + made.hit[1] / 2, at[1] + (made.hitAt?.[1] || 0));
    hit.updateMatrixWorld();
    hit.userData.index = i;
    hits.push(hit);
    places.push({ ...made, holder, hop: 0, lift: 0, clear: plan ? plan.clear : 1.9, boxes: plan?.boxes || [], at,
      label: new T.Vector3(at[0] + (made.topAt?.[0] || 0), holder.position.y + made.top, at[1] + (made.topAt?.[1] || 0)),
      focus: new T.Vector3(at[0] + (made.hitAt?.[0] || 0), holder.position.y + made.hit[1] * 0.5, at[1] + (made.hitAt?.[1] || 0)),
      reach: Math.max(made.hit[0], made.hit[1] * 1.35, made.hit[2]) });
  });

  /* Trees and street lamps fill whatever is left. */
  const r = random(42), roadPoints = curves.flatMap((c) => c.getSpacedPoints(60)), trees = [];
  const free = (x, z, gap) => inland(x, z) < 0.87 && roadPoints.every((p) => Math.hypot(p.x - x, p.z - z) > gap) && Math.hypot((x + 0.4) / 2.1, z + 1.7) > 1.5
    && places.every((p) => Math.hypot(p.at[0] - x, p.at[1] - z) > p.clear && p.boxes.every(([x0, x1, z0, z1]) => x < x0 || x > x1 || z < z0 || z > z1));
  const greens = ["#3f9a55", "#57ad57", "#2f8a5a", "#75b84f"];
  for (let n = 0; n < 2600 && trees.length < 110; n++) {
    const x = (r() - 0.5) * 42, z = (r() - 0.5) * 32;
    if (!free(x, z, 1.05) || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.95)) continue;
    trees.push([x, z]);
    const h = 0.75 + r() * 0.65, green = greens[Math.floor(r() * 4)];
    land.tube(0.07 * h, 0.1 * h, 0.6 * h, "#8a5a3c", { at: [x, 0.3 * h, z], sides: 6 });
    if (r() < 0.42) for (let i = 0; i < 3; i++) land.add(new T.ConeGeometry((0.62 - i * 0.14) * h, 0.8 * h, 8), green, { at: [x, (0.8 + i * 0.42) * h, z], turn: [0, r() * 3, 0] });
    else land.add(new T.IcosahedronGeometry(0.6 * h, 1), green, { at: [x, 1.1 * h, z], size: [1, 1.12, 1], turn: [r(), r() * 3, 0] }).add(new T.IcosahedronGeometry(0.38 * h, 1), green, { at: [x + 0.35 * h, 0.88 * h, z + 0.15 * h] });
  }
  const glows = [];
  curves.forEach((c, i) => {
    const n = i ? Math.floor(c.getLength() / 3.2) : 11;
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n, p = c.getPointAt(u), t = c.getTangentAt(u), side = j % 2 ? 0.85 : -0.85, x = p.x - t.z * side, z = p.z + t.x * side;
      land.tube(0.035, 0.05, 1.15, "#3b4657", { at: [x, 0.57, z] }).ball(0.13, "#ffedb8", { at: [x, 1.2, z], mat: "lamp" });
      glows.push([x, z, 1.7]);
    }
  });
  for (const site of ["restaurant", "noodles", "airport", "stadium"]) if (sites.some((s) => s.landmark === site)) {
    const [x, z] = LANDMARKS[site].at;
    glows.push([x, z + (site === "restaurant" ? 2 : site === "airport" ? 1.6 : 0), site === "restaurant" ? 4 : 6.4]);
  }
  scene.add(land.build());
  const show = createLaunch({ scene, places, sites, still, sea: SEA, ground: (x, z) => (inland(x, z) < 0.93 ? 0 : SEA) });

  // The busiest places light up their surroundings after dark.
  const lanterns = [["restaurant", 0.4, 3.4, 4, 60], ["noodles", 0, 4.6, 1.6, 95], ["stadium", 0, 5.4, 0, 120], ["airport", 1.5, 3.4, 1.4, 60]]
    .filter(([name]) => sites.some((s) => s.landmark === name)).map(([name, x, y, z, power]) => {
      const l = new T.PointLight("#ffc582", 0, 15, 1.7);
      if (name === "stadium") l.color.set("#f4f7e4");
      l.position.set(LANDMARKS[name].at[0] + x, y, LANDMARKS[name].at[1] + z);
      l.userData.power = power;
      scene.add(l);
      return l;
    });

  // Warm pools of light on the ground after dark.
  const glowMat = new T.MeshBasicMaterial({ map: glowTexture(), color: "#ffb45c", transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  const glowGeo = T.mergeGeometries(glows.map(([x, z, size], i) => new T.PlaneGeometry(size * 2, size * 2).rotateX(-Math.PI / 2).translate(x, 0.06 + i * 0.0006, z)));
  const glowMesh = new T.Mesh(glowGeo, glowMat);
  scene.add(glowMesh);

  /* Traffic: a bus on the ring road and a sailboat offshore. */
  const bus = (() => {
    const k = new Kit();
    k.round(0.62, 0.62, 1.35, 0.1, "#f2553d", { at: [0, 0.48, 0] }).round(0.64, 0.24, 1.1, 0.05, "#fff", { at: [0, 0.58, 0], mat: "window" }).round(0.5, 0.26, 1.37, 0.04, "#fff", { at: [0, 0.58, 0], mat: "window" }).round(0.5, 0.06, 1.1, 0.03, "#fff4e4", { at: [0, 0.8, 0] });
    for (const x of [-0.27, 0.27]) for (const z of [-0.4, 0.4]) k.tube(0.14, 0.14, 0.1, "#26303c", { at: [x, 0.15, z], turn: [0, 0, Math.PI / 2] });
    for (const x of [-0.19, 0.19]) k.ball(0.055, "#fff3c4", { at: [x, 0.33, 0.68], mat: "lamp" });
    return k.build();
  })();
  const boat = (() => {
    const k = new Kit();
    k.add(new T.CapsuleGeometry(0.42, 1.3, 6, 14), "#c2473a", { turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.62], smooth: true }).round(0.62, 0.08, 1.6, 0.03, "#ffe9c9", { at: [0, 0.24, 0] });
    k.tube(0.035, 0.05, 2.5, "#7a5236", { at: [0, 1.4, 0.15] });
    const sail = (pts, c) => { const s = new T.Shape(pts.map((p) => new T.Vector2(...p))); k.add(new T.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), c, { at: [0.02, 0.5, 0.15], turn: [0, Math.PI / 2, 0] }); };
    sail([[0.08, 0], [1.05, 0], [0.08, 2]], "#fffdf6"); sail([[-0.08, 0.1], [-0.8, 0.1], [-0.08, 1.7]], "#ffd34d");
    k.ball(0.07, "#fff3c4", { at: [0, 2.7, 0.15], mat: "lamp" });
    return k.build();
  })();
  scene.add(bus, boat);
  const p1 = new T.Vector3(), p2 = new T.Vector3();
  function traffic(t) {
    const u = (t * 0.022) % 1;
    curves[0].getPointAt(u, p1); curves[0].getPointAt((u + 0.012) % 1, p2);
    const ang = Math.atan2(p2.x - p1.x, p2.z - p1.z);
    bus.position.set(p1.x - Math.cos(ang) * 0.24, 0.03, p1.z + Math.sin(ang) * 0.24);
    bus.rotation.y = ang;
    const a = 1.75 - t * 0.012, rx = 29, rz = 22.5;
    boat.position.set(Math.cos(a) * rx, SEA + 0.12 + Math.sin(t * 1.4) * 0.05, Math.sin(a) * rz);
    boat.rotation.set(Math.sin(t * 1.1) * 0.04, Math.atan2(Math.sin(a) * rx, -Math.cos(a) * rz), Math.sin(t * 0.9) * 0.06);
    foam.forEach((f, i) => { const w = (t * 0.11 + i / 3) % 1, s = 1.008 + w * 0.105; f.scale.set(s, 1, s); f.material.opacity = Math.sin(Math.min(1, w * 1.6) * Math.PI * 0.5) * (1 - w) * 0.7 * foamPower; });
  }

  /* Time of day */
  const tint = (o) => ({ ...o, sky: new T.Color(o.sky), ground: new T.Color(o.ground), sun: new T.Color(o.sun), shallow: new T.Color(o.shallow), from: new T.Vector3(...o.from) });
  const modes = Object.fromEntries(Object.entries(LIGHT).map(([k, v]) => [k, tint(v)])), now = tint(LIGHT[time]);
  let goal = modes[time], foamPower = 1;
  function light(f) {
    for (const k of ["hemi", "sunPower", "shade", "shallowOn", "night"]) now[k] += (goal[k] - now[k]) * f;
    for (const k of ["sky", "ground", "sun", "shallow", "from"]) now[k].lerp(goal[k], f);
    hemi.color.copy(now.sky); hemi.groundColor.copy(now.ground); hemi.intensity = now.hemi;
    sun.color.copy(now.sun); sun.intensity = now.sunPower; sun.position.copy(now.from);
    seaShade.opacity = now.shade;
    shallowMat.color.copy(now.shallow); shallowMat.opacity = now.shallowOn;
    windowMat.emissiveIntensity = now.night * 1.15; signMat.emissiveIntensity = now.night * 0.85;
    lanterns.forEach((l) => { l.intensity = Math.max(0, now.night - 0.25) * l.userData.power; });
    glowMat.opacity = Math.max(0, now.night - 0.25) * 0.95; glowMesh.visible = glowMat.opacity > 0.01;
    foamPower = 1 - now.night * 0.55;
    places.forEach((p) => p.night?.(now.night));
  }

  /* Camera: turns with a drag, moves in on whichever place has focus. */
  const aim = new T.Vector3();
  let wide = 1; // 1 while the whole island is in view, 0 once the camera has moved in
  const HOME = new T.Vector3(1.4, 0.6, 1.2);
  const cam = { a: 0.42, e: 0.62, d: 100, x: HOME.x, y: HOME.y, z: HOME.z, ox: 0, oy: 0 };
  const want = { a: 0.42, e: 0.62, focus: -1, dive: false };
  let W = 1, H = 1, room = { left: 0, top: 0, right: 0, bottom: 0 }, spin = 0;
  // On phones the title fades out up close, which frees the space it was using.
  const top = () => (W < 721 || (W <= 1000 && H > W) ? 24 + (room.top - 24) * wide : room.top);
  const fit = (wide, tall) => {
    const k = 2 * Math.tan(camera.fov * Math.PI / 360) / H, w = Math.max(80, W - room.left - room.right), h = Math.max(80, H - top() - room.bottom);
    return Math.max(wide / (k * w), tall / (k * h));
  };
  function goalView() {
    const p = places[want.focus], narrow = W < 721 || (W <= 1000 && H > W);
    const all = fit(narrow ? 45 : 49, narrow ? 27 : 35);
    if (!p) return { at: HOME, d: all };
    const near = fit(p.reach * (narrow ? 1.28 : 2.3), p.reach * (narrow ? 1.12 : 1.8));
    return { at: want.focus === show.shown ? aim.copy(p.focus).setY(p.focus.y + p.tall * 0.6) : p.focus, d: want.dive ? near * 0.3 : Math.min(all, near) };
  }
  function moveCamera(f, fa) {
    const { at, d } = goalView();
    cam.a += (want.a - cam.a) * fa; cam.e += (want.e - cam.e) * fa;
    cam.x += (at.x - cam.x) * f; cam.y += (at.y - cam.y) * f; cam.z += (at.z - cam.z) * f; cam.d += (d - cam.d) * f;
    camera.position.set(cam.x + Math.sin(cam.a) * Math.cos(cam.e) * cam.d, cam.y + Math.sin(cam.e) * cam.d, cam.z + Math.cos(cam.a) * Math.cos(cam.e) * cam.d);
    camera.lookAt(cam.x, cam.y, cam.z);
    wide += ((want.focus < 0 ? 1 : 0) - wide) * f;
    if (show.jolt > 0.01) camera.position.y += Math.sin(show.since * 55) * show.jolt * cam.d * 0.006;
    camera.near = Math.max(1, cam.d - 60); camera.far = cam.d + 90;
    camera.setViewOffset(W, H, -(room.left - room.right) / 2, -(top() - room.bottom) / 2, W, H);
    camera.updateMatrixWorld();
  }

  function resize(size, space) {
    W = size.w; H = size.h; room = space;
    camera.aspect = W / H;
    renderer.setPixelRatio(Math.min(devicePixelRatio, W < 721 ? 2 : 1.75));
    renderer.setSize(W, H, false);
    moveCamera(0, 0);
    draw();
  }

  /* Loop */
  const ray = new T.Raycaster(), mouse = new T.Vector2(), spot = new T.Vector3();
  let active = -1, t = 0, last = 0, onFrame = () => {}, running = false, drawnOnce = false;
  function step(dt) {
    t += dt;
    const ease = 1 - Math.exp(-dt * (want.dive ? 5.5 : 3.6));
    if (Math.abs(spin) > 0.0001) { want.a += spin * dt; spin *= Math.exp(-dt * 4); }
    moveCamera(still ? 1 : ease, still ? 1 : 1 - Math.exp(-dt * 14));
    light(still ? 1 : 1 - Math.exp(-dt * 3));
    show.step(dt, wide, now.night);
    places.forEach((p, i) => {
      p.tick?.(t, dt);
      // The one you point at gives a springy hop.
      const target = i === active ? 1 : 0;
      p.lift += ((target - p.hop) * 190 - p.lift * 15) * Math.min(dt, 0.033);
      p.hop += p.lift * Math.min(dt, 0.033);
      const s = still ? target * 0.05 : p.hop * 0.055;
      // A raised landmark stands a little larger, and stretches while it's moving fast.
      const big = 1 + Math.max(0, p.rise) * (0.09 + wide * 0.22), pull = Math.max(-0.12, Math.min(0.16, p.push * 0.012));
      const across = (1 + s * 0.8) * big * (1 - pull * 0.5);
      p.holder.scale.set(across, (1 + s * 1.5) * big * (1 + pull), across);
    });
    traffic(t);
  }
  // Shadows move slowly enough to refresh every other frame.
  let shadowTurn = false;
  function draw() { shadowTurn = !shadowTurn; renderer.shadowMap.needsUpdate = still || shadowTurn || !drawnOnce; renderer.render(scene, camera); drawnOnce = true; onFrame(); }
  // Slower machines get fewer pixels instead of a stutter.
  let slow = 0;
  function pace(dt) {
    slow = dt > 0.03 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 45 && renderer.getPixelRatio() > 1) { renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() - 0.4)); renderer.setSize(W, H, false); slow = 0; }
  }
  function frame(ms) {
    if (!running) return;
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016);
    last = ms;
    step(dt); draw(); pace(dt);
    requestAnimationFrame(frame);
  }
  function refresh() { if (still) { step(0); draw(); } }
  const start = () => { if (still) return refresh(); if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } };
  const stop = () => { running = false; };
  t = 14; // so the first frame has the plane, bus and queue mid-story
  light(1);
  places.forEach((p) => { for (let i = 0; i < 140; i++) p.tick?.(t, 0.05); });

  renderer.compile(scene, camera);

  return {
    start, stop, resize, refresh,
    jump() { moveCamera(1, 1); },
    set onFrame(f) { onFrame = f; },
    get drawn() { return drawnOnce; },
    setTime(name) { goal = modes[name]; refresh(); },
    setActive(i) { active = i; refresh(); },
    // Phones: raise the landmark that belongs to the card on screen (-1 for none).
    present(i, wait = 0.26) { show.present(i, wait); refresh(); },
    focus(i) { want.focus = i; want.dive = false; refresh(); },
    dive(i) { want.focus = i; want.dive = true; },
    drag(dx, dy) { want.a -= dx * 0.0055; want.e = Math.min(1.15, Math.max(0.3, want.e + dy * 0.004)); spin = 0; refresh(); },
    fling(v) { spin = -v * 0.0055; },
    pick(x, y) {
      ray.setFromCamera(mouse.set(x / W * 2 - 1, 1 - y / H * 2), camera);
      const found = ray.intersectObjects(hits, false)[0];
      return found ? found.object.userData.index : -1;
    },
    // Screen position of each name label.
    label(i) {
      spot.copy(places[i].label).project(camera);
      return { x: (spot.x + 1) / 2 * W, y: (1 - spot.y) / 2 * H, front: spot.z < 1 };
    },
    debug: { cam, want, places, step, draw, renderer, set t(v) { t = v; } },
  };
}

function glowTexture() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,.85)"); g.addColorStop(0.35, "rgba(255,255,255,.32)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
