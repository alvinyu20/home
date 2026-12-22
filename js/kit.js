// Small modelling kit. Each landmark is a handful of simple shapes; Kit bakes the
// colours in and merges them into one mesh per material, so the whole island stays
// at a few dozen draw calls and runs on a phone.
import * as T from "../vendor/three.min.js";

export const solidMat = new T.MeshLambertMaterial({ vertexColors: true });
// Glass by day, lit from inside at night (island.js drives emissiveIntensity).
export const windowMat = new T.MeshLambertMaterial({ color: "#5d8aa8", emissive: "#ffc75e", emissiveIntensity: 0 });
// Lamps, lanterns and signs: always their full colour, whatever the light.
// Red signs that switch on after dark.
export const signMat = new T.MeshLambertMaterial({ vertexColors: true, emissive: "#d3281c", emissiveIntensity: 0 });
export const lampMat = new T.MeshBasicMaterial({ vertexColors: true });

// Seeded, so the island is the same on every visit.
export function random(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3();

export class Kit {
  constructor() { this.parts = { solid: [], window: [], lamp: [], sign: [] }; }

  // at: [x, y, z], turn: [rx, ry, rz], size: number or [x, y, z], mat: solid | window | lamp | sign
  add(geometry, color, { at = [0, 0, 0], turn = [0, 0, 0], size = 1, mat = "solid", smooth = false } = {}) {
    let g = geometry.index ? geometry.toNonIndexed() : geometry.clone();
    for (const name of Object.keys(g.attributes)) if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    g.morphAttributes = {};
    if (typeof size === "number") s.set(size, size, size); else s.set(...size);
    m.compose(v.set(...at), q.setFromEuler(e.set(...turn)), s);
    g.applyMatrix4(m);
    if (!smooth) g.computeVertexNormals();
    const c = new T.Color(color), n = g.attributes.position.count, colors = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(colors, i * 3);
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    this.parts[mat].push(g);
    return this;
  }

  box(w, h, d, color, o) { return this.add(new T.BoxGeometry(w, h, d), color, o); }
  round(w, h, d, r, color, o) { return this.add(new T.RoundedBoxGeometry(w, h, d, r > 0.05 ? 2 : 1, r), color, { smooth: true, ...o }); }
  tube(top, bottom, h, color, o = {}) { return this.add(new T.CylinderGeometry(top, bottom, h, o.sides || (Math.max(top, bottom) < 0.15 ? 7 : 26)), color, { smooth: !o.sides, ...o }); }
  ball(r, color, o) { return this.add(new T.SphereGeometry(r, r < 0.08 ? 6 : r < 0.2 ? 9 : 20, r < 0.08 ? 4 : r < 0.2 ? 6 : 13), color, { smooth: true, ...o }); }
  ring(r, tube, color, o) { return this.add(new T.TorusGeometry(r, tube, 6, 28), color, { smooth: true, ...o }); }
  lathe(points, color, o) { return this.add(new T.LatheGeometry(points.map((p) => new T.Vector2(...p)), 40), color, { smooth: true, ...o }); }

  build() {
    const group = new T.Group();
    for (const [name, mat] of [["solid", solidMat], ["window", windowMat], ["lamp", lampMat], ["sign", signMat]]) {
      if (!this.parts[name].length) continue;
      const mesh = new T.Mesh(T.mergeGeometries(this.parts[name]), mat);
      mesh.castShadow = name !== "lamp";
      mesh.receiveShadow = name === "solid";
      group.add(mesh);
    }
    return group;
  }
}

// A flat strip that follows a curve: roads, paths and painted lines.
export function ribbon(curve, width, segments, y = 0) {
  const points = curve.getSpacedPoints(segments), pos = [], idx = [];
  points.forEach((p, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
    let dx = b.x - a.x, dz = b.z - a.z;
    if (curve.closed && (i === 0 || i === points.length - 1)) { dx = points[1].x - points[points.length - 2].x; dz = points[1].z - points[points.length - 2].z; }
    const l = Math.hypot(dx, dz) || 1, nx = (-dz / l) * width / 2, nz = (dx / l) * width / 2;
    pos.push(p.x + nx, p.y + y, p.z + nz, p.x - nx, p.y + y, p.z - nz);
    if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export const path = (points, closed = false) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(p[0], p[2] ?? 0, p[1])), closed);

export function person(shirt, skin, hair) {
  const k = new Kit();
  k.add(new T.CapsuleGeometry(0.13, 0.26, 4, 10), shirt, { at: [0, 0.27, 0], smooth: true });
  k.ball(0.115, skin, { at: [0, 0.62, 0] });
  k.ball(0.12, hair, { at: [0, 0.655, -0.025], size: [1, 0.8, 1] });
  return k.build();
}
