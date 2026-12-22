// One builder per landmark. Each returns { group, top, hit, tick? }:
//   top   height of the name label
//   hit   [width, height, depth] of the clickable box
//   tick  (t, dt) => void, called every frame for moving parts
// `at` is where it stands on the island (x, z) and `clear` how much room trees must leave.
import * as T from "../vendor/three.min.js";
import { Kit, person, path, ribbon, random } from "./kit.js";

const TAU = Math.PI * 2;

export const LANDMARKS = {
  restaurant: { at: [-10.4, 4.4], clear: 4.3, boxes: [[-12.5, -5.4, 4, 9.6]], build: restaurant },
  airport: { at: [7.5, -7.2], clear: 0, boxes: [[-1, 15.6, -10.2, -3.2], [-4.6, 0, -10, -6.6]], build: airport },
  noodles: { at: [-0.8, 8.1], clear: 5, build: noodles },
  mountain: { at: [-11, -6.2], clear: 6.4, build: mountain },
  lighthouse: { at: [19.6, 11.6], clear: 0, build: lighthouse },
  stadium: { at: [11.6, 3.4], clear: 5.8, build: stadium },
  galaxy: { at: [-13.4, 15.8], clear: 0, build: galaxy },
};

// Where houses go for sites that don't have their own model yet.
export const LOTS = [[1.6, -0.6], [-2.8, -0.4], [4.3, 7.2], [-3.4, -8.6], [-16, 0.8], [6.2, 10.6], [-6, 9.6]];

/* RezScore: a small restaurant with a perfect 10 on the roof and a line that never ends. */
function restaurant() {
  const k = new Kit();
  k.round(4.6, 0.24, 3.8, 0.1, "#e9dcc8", { at: [0, 0.1, 0] });
  k.round(4, 1.9, 3, 0.12, "#fff4e4", { at: [0, 1.1, -0.2] });
  k.round(4.2, 0.22, 3.2, 0.08, "#8e1d27", { at: [0, 2.1, -0.2] });
  k.round(2.9, 1.3, 2.2, 0.1, "#f7dfc6", { at: [-0.3, 2.8, -0.4] });
  k.round(3.15, 0.2, 2.45, 0.08, "#8e1d27", { at: [-0.3, 3.5, -0.4] });
  for (const x of [-1.15, -0.3, 0.55]) k.round(0.5, 0.66, 0.08, 0.03, "#fff", { at: [x, 2.85, 0.71], mat: "window" });
  k.round(1.5, 0.95, 0.08, 0.03, "#fff", { at: [-1, 1.05, 1.31], mat: "window" });
  k.round(0.72, 1.35, 0.1, 0.04, "#5f1720", { at: [0.85, 0.87, 1.31] });
  k.round(0.42, 0.6, 0.12, 0.03, "#fff", { at: [0.85, 1.12, 1.32], mat: "window" });
  for (const z of [-0.9, 0.3]) k.round(0.08, 0.8, 0.75, 0.03, "#fff", { at: [2.0, 1.1, z], mat: "window" });
  // Striped awning.
  for (let i = 0; i < 9; i++) k.box(0.45, 0.07, 1, i % 2 ? "#fff8ee" : "#c62f39", { at: [-1.8 + i * 0.45, 1.85, 1.68], turn: [0.42, 0, 0] });
  for (let i = 0; i < 9; i++) k.tube(0.225, 0.225, 0.07, i % 2 ? "#fff8ee" : "#c62f39", { at: [-1.8 + i * 0.45, 1.64, 2.14], turn: [Math.PI / 2, 0, 0] });
  // Planters and a side table.
  for (const x of [-2, 1.75]) k.round(0.5, 0.35, 0.4, 0.05, "#7b4a35", { at: [x, 0.4, 1.6] }).ball(0.3, "#4f9a4d", { at: [x, 0.72, 1.6] });
  // Rooftop score.
  k.box(0.1, 0.7, 0.1, "#5f1720", { at: [-0.95, 3.8, -0.2] }).box(0.1, 0.7, 0.1, "#5f1720", { at: [0.35, 3.8, -0.2] });
  k.round(1.95, 1.6, 0.26, 0.12, "#b0252e", { at: [-0.3, 4.85, -0.2], mat: "sign" });
  const group = k.build();
  for (const [z, ry] of [[-0.065, 0], [-0.335, Math.PI]]) {
    const face = new T.Mesh(new T.PlaneGeometry(1.7, 1.36), new T.MeshBasicMaterial({ map: textTexture("10", "#b0252e", "#fff6e8"), transparent: true }));
    face.position.set(-0.3, 4.85, z);
    face.rotation.y = ry;
    group.add(face);
  }

  // The line: everyone steps up, the first person goes in, someone new joins the back.
  const line = path([[0.85, 1.55], [0.95, 2.5], [1.6, 3.15], [2.7, 3.1], [3.5, 2.4], [3.7, 1.2], [3.6, 0], [3.65, -1.2]]);
  const shirts = ["#f2b134", "#2f7fb8", "#e4572e", "#5bb487", "#8e6bbf", "#f4f1ea", "#ef7f9b", "#2c4a68", "#d9b38c", "#4aa9a0", "#c94f4f", "#7d8f3f"];
  const skins = ["#f1c9a5", "#d9a066", "#8d5a3b", "#f6d7bd", "#b97a50"], hairs = ["#2b1d16", "#5a3a22", "#15151a", "#a8733a"];
  const n = 12, people = shirts.map((c, i) => { const p = person(c, skins[i % 5], hairs[i % 4]); group.add(p); return p; });
  const spot = new T.Vector3(), ahead = new T.Vector3();
  const tick = (t) => {
    const beat = t / 3.4, step = Math.floor(beat), f = smooth(Math.min(1, (beat - step) * 3));
    people.forEach((p, i) => {
      const place = ((i - step) % n + n) % n, u = Math.max(0, (place - f) / (n - 1));
      line.getPointAt(Math.min(1, u), spot);
      line.getPointAt(Math.max(0, u - 0.03), ahead);
      p.position.set(spot.x, 0.02 + (f > 0 && f < 1 ? Math.abs(Math.sin(f * TAU)) * 0.07 : 0), spot.z);
      if (u > 0.01) p.rotation.y = Math.atan2(ahead.x - spot.x, ahead.z - spot.z); else p.rotation.y = Math.PI;
      p.scale.setScalar(place === 0 ? Math.max(0.001, 1 - f) : place === n - 1 ? Math.min(1, 0.3 + (beat - step) * 3) : 1);
    });
  };
  return { group, top: 6.2, hit: [5.4, 5.8, 5], tick };
}

/* Layover Risk: one runway, one plane that lands and heads straight out again. */
function airport() {
  const k = new Kit();
  k.round(15, 0.1, 2.1, 0.04, "#4a5568", { at: [0, 0.05, -0.9] });
  for (let x = -5.4; x <= 5.4; x += 1.2) k.box(0.62, 0.02, 0.09, "#fff", { at: [x, 0.115, -0.9] });
  for (const x of [-6.9, 6.9]) for (let i = 0; i < 6; i++) k.box(0.7, 0.02, 0.13, "#fff", { at: [x, 0.115, -1.7 + i * 0.32] });
  for (let x = -7.2; x <= 7.2; x += 1.2) for (const z of [-2.05, 0.25]) k.ball(0.07, "#ffe9a8", { at: [x, 0.15, z], mat: "lamp" });
  k.round(8, 0.08, 2.3, 0.03, "#8b97a8", { at: [1.4, 0.04, 1.3] });
  // Terminal with a scalloped roof.
  k.round(5, 1.1, 1.5, 0.08, "#f4f7fa", { at: [1.6, 0.6, 2.9] });
  k.round(4.7, 0.55, 0.06, 0.02, "#fff", { at: [1.6, 0.62, 2.13], mat: "window" });
  k.round(4.7, 0.55, 0.06, 0.02, "#fff", { at: [1.6, 0.62, 3.67], mat: "window" });
  for (let i = 0; i < 5; i++) k.add(new T.CylinderGeometry(0.5, 0.5, 1.8, 20, 1, false, -Math.PI / 2, Math.PI), i % 2 ? "#ffd34d" : "#ffc20e", { at: [-0.4 + i, 1.12, 2.9], turn: [-Math.PI / 2, 0, 0], size: [1, 1, 0.62], smooth: true });
  // Control tower.
  k.tube(0.36, 0.52, 3.2, "#e7edf3", { at: [5.5, 1.6, 2.9] });
  k.tube(0.95, 0.5, 0.35, "#1a2330", { at: [5.5, 3.3, 2.9] });
  k.tube(1.02, 0.88, 0.55, "#fff", { at: [5.5, 3.75, 2.9], mat: "window" });
  k.tube(0.7, 1.1, 0.24, "#ffc20e", { at: [5.5, 4.14, 2.9] });
  k.tube(0.03, 0.03, 0.8, "#1a2330", { at: [5.5, 4.6, 2.9] }).ball(0.09, "#ff4d3d", { at: [5.5, 5.02, 2.9], mat: "lamp" });
  const group = k.build();
  const parked = plane("#2f7fb8");
  parked.position.set(3.4, 0.36, 1.25);
  parked.rotation.y = Math.PI * 0.92;
  group.add(parked);

  // Touch down, roll, take off, one lap of the island. Coordinates are relative to the runway.
  const lap = path([[-6.6, -0.9, 0.42], [-3, -0.9, 0.42], [2, -0.9, 0.42], [5.4, -0.9, 0.42], [9, -0.8, 1.6], [14.5, 1.5, 4.8], [18, 9, 7.6], [13, 18, 9], [0, 22.5, 9.6], [-15, 21, 9.8], [-27, 13, 9.8], [-31, 2, 9.6], [-28, -8, 8.6], [-21, -9.5, 6], [-13, -4, 3.1]], true);
  const flyer = plane("#ffc20e"), next = new T.Vector3(), after = new T.Vector3();
  group.add(flyer);
  let u = 0.55;
  const tick = (t, dt) => {
    const ground = Math.min(u, 1 - u);
    u = (u + dt * (0.02 + 0.022 * smooth(Math.min(1, ground / 0.12)))) % 1;
    lap.getPointAt(u, flyer.position);
    lap.getPointAt((u + 0.012) % 1, next);
    lap.getPointAt((u + 0.045) % 1, after);
    const h1 = Math.atan2(next.x - flyer.position.x, next.z - flyer.position.z), h2 = Math.atan2(after.x - next.x, after.z - next.z);
    let turn = h2 - h1; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const flat = Math.hypot(next.x - flyer.position.x, next.z - flyer.position.z);
    flyer.rotation.set(-Math.atan2(next.y - flyer.position.y, flat) * 0.8, h1, -turn * 0.9, "YXZ");
  };
  return { group, top: 5.9, topAt: [5.5, 2.9], hit: [15, 3.4, 6.2], hitAt: [0, 1], tick };
}

function plane(tail) {
  const k = new Kit(), body = "#fbfdff";
  k.add(new T.CapsuleGeometry(0.27, 1.55, 6, 16), body, { turn: [Math.PI / 2, 0, 0], smooth: true });
  k.box(3, 0.07, 0.52, "#dfe7ee", { at: [0, -0.06, 0.02] });
  k.box(1.1, 0.06, 0.3, "#dfe7ee", { at: [0, 0.08, -0.9] });
  k.box(0.07, 0.62, 0.42, tail, { at: [0, 0.42, -0.9], turn: [-0.35, 0, 0] });
  for (const x of [-0.75, 0.75]) k.tube(0.13, 0.13, 0.42, tail, { at: [x, -0.18, 0.14], turn: [Math.PI / 2, 0, 0] });
  k.round(0.36, 0.13, 0.12, 0.04, "#fff", { at: [0, 0.12, 0.92], mat: "window" });
  for (const x of [-0.27, 0.27]) for (let z = -0.6; z <= 0.62; z += 0.24) k.ball(0.035, "#fff", { at: [x, 0.06, z], mat: "window" });
  k.ball(0.06, "#ff4d3d", { at: [-1.5, -0.04, 0.05], mat: "lamp" }).ball(0.06, "#57e08a", { at: [1.5, -0.04, 0.05], mat: "lamp" });
  return k.build();
}

/* USA World Food Map: a night market around one enormous bowl. */
function noodles() {
  const k = new Kit();
  k.tube(1.5, 1.7, 0.3, "#c9b79c", { at: [0, 0.15, 0] });
  k.lathe([[0.95, 0], [1, 0.3], [1.7, 0.75], [2.35, 1.5], [2.55, 2.1], [2.45, 2.15], [2.36, 2.1]], "#d8432f", { at: [0, 0.3, 0] });
  k.lathe([[2.553, 1.86], [2.6, 2.1], [2.5, 2.2], [2.36, 2.1], [2.2, 1.6]], "#fff3df", { at: [0, 0.3, 0] });
  k.tube(2.38, 2.3, 0.1, "#e59a3c", { at: [0, 2.12, 0] });
  const r = random(7);
  for (let i = 0; i < 16; i++) k.ring(0.45 + r() * 0.65, 0.07, i % 2 ? "#ffe3a1" : "#ffd67f", { at: [-0.5 + r() * 0.9, 2.17 + r() * 0.16, -0.2 + r() * 0.9], turn: [Math.PI / 2 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, 0] });
  k.ball(0.52, "#fffdf6", { at: [1.25, 2.2, 0.55], size: [1, 0.55, 0.8] }).ball(0.27, "#ff9d2e", { at: [1.25, 2.42, 0.6], size: [1, 0.45, 1] });
  k.box(1, 1.25, 0.06, "#23473a", { at: [0.7, 2.7, -1.25], turn: [-0.22, 0.25, 0.1] }).box(0.9, 1.1, 0.06, "#2d5a48", { at: [0.1, 2.65, -1.45], turn: [-0.22, 0, -0.08] });
  k.tube(0.42, 0.42, 0.1, "#fffdf6", { at: [-1.35, 2.32, -0.5], turn: [0.25, 0, -0.15] }).ring(0.18, 0.045, "#f27a93", { at: [-1.35, 2.39, -0.49], turn: [Math.PI / 2 + 0.25, 0, 0] });
  for (let i = 0; i < 9; i++) k.tube(0.09, 0.09, 0.07, "#6cc04a", { at: [-0.4 + r() * 1.5, 2.46, 0.7 + r() * 0.8], turn: [r(), 0, r()] });
  k.tube(0.07, 0.11, 5.4, "#7a3b22", { at: [-2.1, 3.3, 0.55], turn: [0.15, 0, 0.95] });
  k.tube(0.07, 0.11, 5.4, "#7a3b22", { at: [-2, 3.3, 0.15], turn: [0.02, 0, 0.88] });
  // Stalls.
  const stall = (x, z, ry, a) => {
    const c = Math.cos(ry), sn = Math.sin(ry), put = (px, py, pz) => [x + px * c + pz * sn, py, z - px * sn + pz * c];
    k.round(1.5, 0.75, 0.75, 0.05, "#a56a43", { at: put(0, 0.38, 0), turn: [0, ry, 0] });
    for (const px of [-0.68, 0.68]) for (const pz of [-0.45, 0.45]) k.box(0.07, 1.75, 0.07, "#6b4330", { at: put(px, 0.88, pz), turn: [0, ry, 0] });
    for (let i = 0; i < 6; i++) k.add(new T.BoxGeometry(0.29, 0.06, 1.35), i % 2 ? "#fff8ee" : a, { at: put(-0.725 + i * 0.29, 1.86, 0.06), turn: [0.24, ry, 0] });
    for (let i = 0; i < 3; i++) k.ball(0.14, ["#ffd34d", "#7ac74f", "#e4572e"][i], { at: put(-0.42 + i * 0.42, 0.83, 0.05), size: [1, 0.7, 1] });
    k.ball(0.13, "#ffd889", { at: put(0, 1.45, 0.4), mat: "lamp" });
  };
  stall(-4.1, -1.1, 0.95, "#e4572e"); stall(-4.3, 1.5, 1.6, "#2f9e8f"); stall(3.9, -1.3, -0.95, "#f2b134"); stall(4.1, 1.2, -1.55, "#8e6bbf");
  // Lantern strings between two poles and the stalls.
  const strings = [[[-4, 2, -1.1], [-2.6, 4.1, -2.7]], [[-2.6, 4.1, -2.7], [2.6, 4.1, -2.7]], [[2.6, 4.1, -2.7], [3.9, 2, -1.3]]];
  for (const x of [-2.6, 2.6]) k.tube(0.05, 0.07, 4.1, "#6b4330", { at: [x, 2.05, -2.7] });
  strings.forEach(([a, b], j) => {
    const steps = j === 1 ? 9 : 5;
    for (let i = 1; i < steps; i++) {
      const u = i / steps, dip = Math.sin(u * Math.PI) * (j === 1 ? 0.8 : 0.4);
      k.ball(0.17, i % 2 ? "#ff6a4d" : "#ffc14d", { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - dip, a[2] + (b[2] - a[2]) * u], size: [1, 1.15, 1], mat: "lamp" });
    }
  });
  const group = k.build(), steam = puffs(6, "#ffffff");
  group.add(steam.group);
  return { group, top: 5.5, hit: [9.4, 4.4, 5.6], tick: (t) => steam.tick(t, 0.1, 2.6, 0.1, 2.4) };
}

/* Shanlu means "mountain road": a road up to the character 山 (mountain) in its seal red. */
function mountain() {
  const k = new Kit(), r = random(11), H = 8.2, R = 5.3;
  const peak = (x, z, radius, height, seed, snow) => {
    const g = new T.ConeGeometry(radius, height, 22, 9, true).toNonIndexed(), p = g.attributes.position, rr = random(seed), bump = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`;
      if (!bump.has(key)) bump.set(key, 1 + (rr() - 0.5) * 0.1);
      const f = p.getY(i) > height / 2 - 0.1 ? 1 : bump.get(key);
      p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
    }
    // Colour by height: forest, then rock, then snow.
    const bands = [[], [], [], []];
    for (let i = 0; i < p.count; i += 3) {
      const y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3 / height + 0.5;
      bands[y > snow ? 3 : y > 0.5 + rr() * 0.08 ? 2 : y > 0.24 + rr() * 0.1 ? 1 : 0].push(i);
    }
    ["#4f9a52", "#6fae5b", "#8c93a3", "#f7fbff"].forEach((color, b) => {
      if (!bands[b].length) return;
      const out = new Float32Array(bands[b].length * 9);
      bands[b].forEach((i, j) => { for (let n = 0; n < 9; n++) out[j * 9 + n] = p.array[i * 3 + n]; });
      const part = new T.BufferGeometry();
      part.setAttribute("position", new T.BufferAttribute(out, 3));
      part.computeVertexNormals();
      k.add(part, color, { at: [x, height / 2, z] });
    });
  };
  peak(0, 0, R, H, 3, 0.8);
  peak(-4, -0.8, 2.9, 4.6, 5, 0.86);
  peak(3.6, -2.2, 2.9, 5, 8, 0.86);
  // The road: a ledge that winds round the main peak.
  const turns = 2.75, start = 1.39, road = [];
  for (let i = 0; i <= 150; i++) {
    const u = i / 150, y = u * H * 0.86, a = start + u * TAU * turns, rad = R * (1 - y / H) * 1.03 + 0.2;
    road.push([Math.cos(a) * rad, Math.sin(a) * rad, y + 0.06]);
  }
  const curve = path(road);
  k.add(ribbon(curve, 0.62, 260), "#ffe9bf");
  k.add(ribbon(curve, 0.62, 260, -0.02).clone().scale(1, 1, 1), "#e6c88e");
  const lampAt = new T.Vector3();
  for (let i = 1; i < 15; i++) { curve.getPointAt(i / 15, lampAt); const out = 1 + 0.3 / Math.hypot(lampAt.x, lampAt.z); k.tube(0.025, 0.025, 0.4, "#6b2a22", { at: [lampAt.x * out, lampAt.y + 0.2, lampAt.z * out] }).ball(0.1, "#ff7a52", { at: [lampAt.x * out, lampAt.y + 0.45, lampAt.z * out], mat: "lamp" }); }
  // 山, built from four strokes.
  const red = "#d63a2d", y0 = H - 0.35;
  k.tube(0.75, 0.95, 0.35, "#f7fbff", { at: [0, y0 - 0.1, 0] });
  k.round(2.5, 0.36, 0.44, 0.09, red, { at: [0, y0 + 0.25, 0], mat: "sign" });
  k.round(0.36, 1.35, 0.44, 0.09, red, { at: [-1.07, y0 + 0.75, 0], mat: "sign" }).round(0.36, 1.35, 0.44, 0.09, red, { at: [1.07, y0 + 0.75, 0], mat: "sign" });
  k.round(0.38, 2.15, 0.44, 0.09, red, { at: [0, y0 + 1.15, 0], mat: "sign" });
  // Gate where the road begins.
  const gx = Math.cos(start) * (R + 0.55), gz = Math.sin(start) * (R + 0.55), ry = -start;
  const gate = (px, py, w, h, d, c) => k.round(w, h, d, 0.04, c, { at: [gx + px * Math.sin(start) * -1, py, gz + px * Math.cos(start)], turn: [0, ry + Math.PI / 2, 0] });
  gate(-0.6, 0.75, 0.16, 1.5, 0.16, red); gate(0.6, 0.75, 0.16, 1.5, 0.16, red);
  gate(0, 1.5, 1.75, 0.15, 0.28, red); gate(0, 1.2, 1.35, 0.1, 0.14, red); gate(0, 1.62, 1.95, 0.09, 0.42, "#33413d");
  // Pines on the lower slopes, off the road.
  for (let i = 0; i < 34; i++) {
    const a = r() * TAU, y = r() * 2.6, rad = R * (1 - y / H) + 0.05, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
    if (road.some((p) => Math.hypot(p[0] - x, p[1] - z) < 0.62 && Math.abs(p[2] - y) < 0.9)) continue;
    k.add(new T.ConeGeometry(0.28, 0.85, 7), r() > 0.5 ? "#2f7a4a" : "#3b8a50", { at: [x, y + 0.42, z] });
  }
  const group = k.build();
  group.rotation.y = 0.42; // 山 faces the opening view
  return { group, top: H + 2.7, hit: [10, H + 1.6, 8.6] };
}

/* Claude Recs: a lighthouse on its own rock, pointing at what's next. */
function lighthouse() {
  const k = new Kit();
  k.add(new T.DodecahedronGeometry(2.5, 1), "#8b8f9c", { at: [0, -1.15, 0], size: [1.15, 0.62, 1] });
  k.add(new T.DodecahedronGeometry(1.2, 0), "#777c8b", { at: [2, -0.95, 1], turn: [0.4, 1, 0] }).add(new T.DodecahedronGeometry(0.9, 0), "#9a9eab", { at: [-1.9, -0.95, 1.3], turn: [1, 0.3, 0] });
  k.tube(1.8, 2, 0.35, "#a9adb9", { at: [0, 0.35, 0], sides: 12 });
  for (let i = 0; i < 6; i++) { const y = i * 0.78, a = 0.98 - i * 0.075; k.tube(a - 0.075, a, 0.78, i % 2 ? "#fdfdfb" : "#0f8a91", { at: [0, 0.9 + y, 0] }); }
  k.tube(0.86, 0.6, 0.2, "#21343f", { at: [0, 5.3, 0] }).ring(0.84, 0.03, "#21343f", { at: [0, 5.68, 0], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 10; i++) k.tube(0.02, 0.02, 0.34, "#21343f", { at: [Math.cos(i / 10 * TAU) * 0.84, 5.52, Math.sin(i / 10 * TAU) * 0.84] });
  k.tube(0.42, 0.42, 0.72, "#fff1b8", { at: [0, 5.76, 0], mat: "lamp" });
  k.tube(0.03, 0.62, 0.55, "#0f8a91", { at: [0, 6.38, 0] }).ball(0.1, "#21343f", { at: [0, 6.7, 0] });
  for (const [y, a] of [[1.9, 0.6], [3.3, 0.9]]) k.round(0.26, 0.42, 0.1, 0.04, "#fff", { at: [Math.sin(a) * (0.93 - y * 0.075), y, Math.cos(a) * (0.93 - y * 0.075)], turn: [0, a, 0], mat: "window" });
  k.round(1.3, 0.8, 1, 0.06, "#fdfdfb", { at: [-1.05, 0.9, 0.5] }).add(new T.CylinderGeometry(0.02, 0.92, 0.5, 4, 1), "#0f8a91", { at: [-1.05, 1.54, 0.5], turn: [0, Math.PI / 4, 0], size: [1.1, 1, 0.88] });
  k.round(0.3, 0.3, 0.06, 0.02, "#fff", { at: [-1.05, 0.95, 1.01], mat: "window" });
  // Footbridge back to the island.
  for (let i = 0; i < 9; i++) k.box(0.42, 0.08, 0.95, i % 2 ? "#b98556" : "#a87548", { at: [-2.1 - i * 0.42, 0.5 - Math.sin(i / 8 * Math.PI) * 0.16, -1.05 - i * 0.29], turn: [0, -0.6, 0] });
  const group = k.build();
  const beamGeo = new T.ConeGeometry(1.5, 13, 24, 1, true).translate(0, -6.5, 0).rotateZ(Math.PI / 2);
  const beams = new T.Group(), mat = fade("#ffe79a", 13);
  for (const ry of [0, Math.PI]) { const b = new T.Mesh(beamGeo, mat); b.rotation.y = ry; beams.add(b); }
  beams.position.y = 5.76;
  group.add(beams);
  return { group, top: 7.7, hit: [4.6, 7, 4.2], tick: (t) => { beams.rotation.y = t * 0.55; }, night: (n) => { mat.uniforms.strength.value = n * 0.5; beams.visible = n > 0.02; } };
}

/* Funtasy Tootball: the league's own ground, in the site's green and gold. */
function stadium() {
  const k = new Kit(), long = 1.36;
  const step = (r0, r1, y0, y1, c) => k.lathe([[r0, y0], [r0, y1], [r1, y1]], c, { size: [long, 1, 1] });
  k.lathe([[4.1, 2.35], [4.28, 2.35], [4.28, 0], [4.2, 0]], "#2f8458", { size: [long, 1, 1] });
  step(2.75, 3.1, 0, 0.55, "#e9b43a"); step(3.1, 3.42, 0.55, 1.0, "#1f6a45"); step(3.42, 3.76, 1.0, 1.45, "#e9b43a"); step(3.76, 4.1, 1.45, 1.95, "#1f6a45"); step(4.1, 4.29, 1.95, 2.4, "#f7efdd");
  // Arches round the outside.
  for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; k.round(0.5, 1.15, 0.1, 0.05, "#f6dc8c", { at: [Math.cos(a) * 4.27 * long, 0.75, Math.sin(a) * 4.27], turn: [0, Math.atan2(Math.cos(a) / long, Math.sin(a)), 0] }); }
  k.tube(2.8, 2.8, 0.08, "#3f8f4c", { at: [0, 0.03, 0], size: [long, 1, 1] });
  for (let i = 0; i < 8; i++) k.box(0.68, 0.02, 3.1, i % 2 ? "#4fa65a" : "#5cb767", { at: [-2.38 + i * 0.68, 0.09, 0] });
  for (let i = 0; i < 7; i++) k.box(0.04, 0.02, 3.1, "#fff", { at: [-2.04 + i * 0.68, 0.105, 0] });
  for (const z of [-1.56, 1.56]) k.box(5.5, 0.02, 0.05, "#fff", { at: [0, 0.105, z] });
  for (const x of [-2.95, 2.95]) {
    k.tube(0.05, 0.05, 0.7, "#ffd23f", { at: [x, 0.4, 0] }).tube(0.045, 0.045, 1.2, "#ffd23f", { at: [x, 0.75, 0], turn: [Math.PI / 2, 0, 0] });
    for (const z of [-0.6, 0.6]) k.tube(0.04, 0.04, 1.35, "#ffd23f", { at: [x, 1.42, z] });
  }
  for (const [x, z] of [[-4.6, -3], [4.6, -3], [-4.6, 3], [4.6, 3]]) {
    const ry = Math.atan2(-x, -z);
    k.tube(0.07, 0.11, 4.4, "#dfe5e2", { at: [x, 2.2, z] }).round(1.15, 0.66, 0.14, 0.04, "#38534a", { at: [x, 4.55, z], turn: [0.35, ry, 0] });
    for (let i = 0; i < 6; i++) { const px = -0.36 + (i % 3) * 0.36, py = i < 3 ? 0.15 : -0.15; k.ball(0.12, "#fff7d6", { at: [x + px * Math.cos(ry) + 0.1 * Math.sin(ry), 4.55 + py, z - px * Math.sin(ry) + 0.1 * Math.cos(ry)], mat: "lamp" }); }
  }
  const group = k.build();
  group.rotation.y = 0.12;
  const b = new Kit();
  b.ball(0.3, "#9c4a22", { size: [1.6, 1, 1] }).box(0.36, 0.03, 0.04, "#fff", { at: [0, 0.3, 0] });
  for (const x of [-0.27, 0.27]) b.ring(0.245, 0.022, "#fff", { at: [x, 0, 0], turn: [0, Math.PI / 2, 0] });
  const ball = b.build();
  group.add(ball);
  return { group, top: 4.9, hit: [11.4, 3.2, 8.4], tick: (t) => {
    const beat = t / 2.6, way = Math.floor(beat) % 2 ? -1 : 1, u = Math.min(1, (beat % 1) * 1.3);
    ball.position.set((-2.3 + 4.6 * u) * way, 0.35 + Math.sin(u * Math.PI) * 3.6, Math.sin(Math.floor(beat) * 2.1) * 0.35);
    ball.rotation.z = u < 1 ? -u * TAU * 2 * way : 0;
  } };
}

/* Twilight Imperium: a patch of hex-tile galaxy that has drifted in from the board. */
function galaxy() {
  const k = new Kit(), r = random(21), size = 1.52, tiles = [[0, 0]];
  for (let i = 0; i < 6; i++) tiles.push([Math.cos(i / 6 * TAU + Math.PI / 6) * size * 1.78, Math.sin(i / 6 * TAU + Math.PI / 6) * size * 1.78]);
  const planets = ["#f5c451", "#e4572e", "#4fb3d9", "#7bc47f", "#b48be0", "#f2a0b5", "#58c2b0"];
  tiles.forEach(([x, z], i) => {
    k.tube(size, size * 0.94, 0.36, "#3c3590", { at: [x, 0, z], sides: 6 }).tube(size * 0.9, size * 0.9, 0.04, "#17173f", { at: [x, 0.19, z], sides: 6 });
    for (let j = 0; j < 7; j++) { const a = r() * TAU, d = Math.sqrt(r()) * 1.05; k.ball(0.028 + r() * 0.025, "#fdf6d8", { at: [x + Math.cos(a) * d, 0.23, z + Math.sin(a) * d], mat: "lamp" }); }
    const big = i === 0 ? 0.78 : 0.36 + r() * 0.2, y = i === 0 ? 1.25 : 0.75;
    k.ball(big, planets[i], { at: [x, y, z] });
    if (i === 0 || i === 4) k.ring(big * 1.5, big * 0.09, "#ffe7b0", { at: [x, y, z], turn: [Math.PI / 2 - 0.35, 0.25, 0] });
  });
  const group = k.build(), s = new Kit();
  s.add(new T.ConeGeometry(0.2, 1.1, 8), "#eef0ff", { turn: [Math.PI / 2, 0, 0] });
  s.add(new T.ConeGeometry(0.62, 0.7, 3), "#7f73e6", { at: [0, 0, -0.22], turn: [Math.PI / 2, 0, 0], size: [1, 1, 0.16] });
  for (const x of [-0.22, 0.22]) s.ball(0.09, "#7ff0ff", { at: [x, 0, -0.58], mat: "lamp" });
  const ships = [0, 1, 2].map(() => { const c = s.build(); group.add(c); return c; });
  return { group, top: 3.6, hit: [8, 2.6, 8], base: 0.1, tick: (t) => {
    group.position.y = 0.05 + Math.sin(t * 0.9) * 0.1;
    ships.forEach((ship, i) => {
      const a = t * 0.42 - i * 0.36, d = 2.75 + i * 0.2;
      ship.position.set(Math.cos(a) * d, 1.75 + Math.sin(t * 1.3 + i) * 0.12 - i * 0.1, Math.sin(a) * d);
      ship.rotation.set(0, -a, 0.35, "YXZ");
    });
  } };
}

/* Any site without its own landmark yet. */
export function house(color) {
  const k = new Kit();
  k.round(2.1, 1.4, 1.8, 0.06, "#fff4e4", { at: [0, 0.7, 0] });
  k.add(new T.CylinderGeometry(0.04, 1.75, 1.1, 4, 1), color, { at: [0, 1.92, 0], turn: [0, Math.PI / 4, 0], size: [1, 1, 0.88] });
  k.round(0.5, 0.95, 0.1, 0.04, color, { at: [0.45, 0.5, 0.88] }).round(0.55, 0.5, 0.1, 0.04, "#fff", { at: [-0.45, 0.8, 0.88], mat: "window" });
  k.round(0.1, 0.5, 0.6, 0.04, "#fff", { at: [1.03, 0.8, 0], mat: "window" }).box(0.3, 0.8, 0.3, "#b56a4c", { at: [-0.55, 2.2, -0.2] });
  const group = k.build(), smoke = puffs(4, "#ffffff");
  smoke.group.position.set(-0.55, 2.6, -0.2);
  group.add(smoke.group);
  return { group, top: 3.6, hit: [2.6, 3, 2.4], tick: (t) => smoke.tick(t, 0.05, 0, 0, 1.4) };
}

/* Helpers */
export const smooth = (x) => x * x * (3 - 2 * x);

function puffs(n, color) {
  const group = new T.Group(), geo = new T.SphereGeometry(0.42, 14, 10), list = [];
  for (let i = 0; i < n; i++) { const p = new T.Mesh(geo, new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false })); group.add(p); list.push(p); }
  return { group, tick: (t, sway, y, z, rise) => list.forEach((p, i) => {
    const u = (t * 0.16 + i / n) % 1;
    p.position.set(Math.sin(i * 2.4 + u * 3) * (0.35 + sway), y + u * rise, z + Math.cos(i * 1.7) * 0.35);
    p.scale.setScalar(0.35 + u * 0.8);
    p.material.opacity = Math.sin(u * Math.PI) * 0.34;
  }) };
}

// Light that fades with distance from its source.
function fade(color, length) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    uniforms: { color: { value: new T.Color(color) }, strength: { value: 0 }, len: { value: length } },
    vertexShader: "varying float d; uniform float len; void main(){ d = abs(position.x) / len; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "varying float d; uniform vec3 color; uniform float strength; void main(){ gl_FragColor = vec4(color, strength * pow(1.0 - d, 1.6)); }",
  });
}

function textTexture(text, bg, fg) {
  const c = document.createElement("canvas"), tex = new T.CanvasTexture(c);
  c.width = 320; c.height = 256;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  const draw = () => {
    const x = c.getContext("2d");
    x.clearRect(0, 0, 320, 256);
    x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "alphabetic";
    x.font = '230px "Bagel Fat One", sans-serif';
    x.fillText(text, 160, 210);
    tex.needsUpdate = true;
  };
  draw();
  document.fonts?.load('230px "Bagel Fat One"').then(draw, () => {});
  return tex;
}
