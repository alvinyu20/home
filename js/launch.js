// Phones: the site on the card is thrown up out of the map. Its plot of ground rises on a slab
// of the site's colour, with a shockwave, flying debris, a jolt to the camera and a rattle for
// the neighbours. island.js calls step() every frame and reads `jolt` and `since`.
import * as T from "../vendor/three.min.js";
import { random } from "./kit.js";
import { LANDMARKS } from "./landmarks.js?v=3";

const TAU = Math.PI * 2, BITS = 46;

// The edge of a plot: [half width, half depth, x, z, corner], grown outwards by `grow`.
function outline([w, d, ox, oz, corner], grow = 0) {
  const pts = [];
  for (let i = 0; i < 72; i++) {
    const a = i / 72 * TAU, c = Math.cos(a), s = Math.sin(a);
    pts.push(new T.Vector2(ox + Math.sign(c) * Math.abs(c) ** corner * (w + grow), -(oz + Math.sign(s) * Math.abs(s) ** corner * (d + grow))));
  }
  return pts;
}

export function createLaunch({ scene, places, sites, still, sea, ground }) {
  places.forEach((p, i) => {
    const plot = LANDMARKS[sites[i].landmark]?.plot || [1.9, 1.7, 0, 0, 0.7], color = sites[i].color;
    p.plot = plot; p.home = p.holder.position.y; p.atSea = p.home < 0;
    p.rise = 0; p.push = 0;
    p.tall = Math.min(2.9, Math.max(1.9, p.reach * 0.22));
    const top = p.atSea ? -0.32 : 0.012;
    const layer = (grow, y, depth, material) => {
      const g = new T.ExtrudeGeometry(new T.Shape(outline(plot, grow)), { depth, bevelEnabled: false, curveSegments: 1 });
      const m = new T.Mesh(g.rotateX(-Math.PI / 2).translate(0, y - depth, 0), material);
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    p.slabMat = new T.MeshLambertMaterial({ color, emissive: color });
    // The sea is see-through, so cut the slab off at the waterline.
    if (p.atSea) p.slabMat.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), -sea)];
    p.slab = new T.Group();
    p.slab.add(
      layer(0, top, 0.2, new T.MeshLambertMaterial({ color: p.atSea ? "#a9adb9" : "#8fcb67" })),
      layer(0.1, top - 0.16, 0.2, new T.MeshLambertMaterial({ color: "#fff6e0", emissive: "#fff6e0", emissiveIntensity: 0.15 })),
      layer(0.02, top - 0.36, 4.6, p.slabMat));
    p.slab.visible = false;
    p.holder.add(p.slab);

    // Shockwave: the plot's own outline, sent outwards.
    const ring = new T.Shape(outline(plot, 0.75));
    ring.holes.push(new T.Path(outline(plot, 0.12).reverse()));
    p.wave = new T.Mesh(new T.ShapeGeometry(ring, 1).rotateX(-Math.PI / 2).translate(-plot[2], 0, -plot[3]), new T.MeshBasicMaterial({ color: "#fff", transparent: true, depthWrite: false }));
    p.wave.position.set(p.at[0] + plot[2], p.atSea ? sea + 0.06 : 0.09, p.at[1] + plot[3]);
    p.wave.visible = false;
    scene.add(p.wave);
  });

  const mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), BITS), dummy = new T.Object3D(), chance = random(5);
  const bits = Array.from({ length: BITS }, () => ({ life: 1, span: 1, size: 0, p: new T.Vector3(), v: new T.Vector3(), r: new T.Vector3() }));
  mesh.castShadow = true; mesh.frustumCulled = false; mesh.visible = false;
  for (let i = 0; i < BITS; i++) mesh.setColorAt(i, new T.Color("#fff")); // so its shader is ready before the first launch
  scene.add(mesh);

  const state = { shown: -1, jolt: 0, since: 99, present, step };
  let wait = -1;

  function present(i, delay) {
    if (i === state.shown) return;
    state.shown = i;
    wait = still || i < 0 ? -1 : delay;
  }

  function launch() {
    const p = places[state.shown], rim = outline(p.plot, 0.2), color = sites[state.shown].color;
    const colors = p.atSea ? ["#ffffff", "#d5f3f5", color] : [color, "#fff6e0", "#8a5a3c", "#6fb54f"];
    p.push = -5; // dips first, then throws
    state.jolt = 1; state.since = 0;
    bits.forEach((b, i) => {
      const edge = rim[Math.floor((i + chance()) / BITS * rim.length) % rim.length], out = new T.Vector2(edge.x - p.plot[2], -edge.y - p.plot[3]).normalize(), speed = 2.4 + chance() * 4.6;
      b.life = 0; b.span = 0.8 + chance() * 0.5; b.size = 0.2 + chance() * 0.38;
      b.p.set(p.at[0] + edge.x, p.home + 0.1, p.at[1] - edge.y);
      b.v.set(out.x * speed, 7.5 + chance() * 7.5, out.y * speed);
      b.r.set(chance() * 9, chance() * 9, chance() * 9);
      mesh.setColorAt(i, new T.Color(colors[i % colors.length]));
    });
    mesh.instanceColor.needsUpdate = true;
    mesh.visible = true;
    places.forEach((o, i) => { if (i !== state.shown) o.lift += 60 / (5 + Math.hypot(o.at[0] - p.at[0], o.at[1] - p.at[1])); });
  }

  // wide: 1 while the whole island is in view (everything is small, so exaggerate), 0 up close.
  function step(dt, wide, night) {
    if (wait >= 0 && (wait -= dt) < 0) launch();
    state.since += dt; state.jolt *= Math.exp(-dt * 7);
    const h = Math.min(dt, 0.033), first = state.since < 0.9, beat = first ? state.since / 0.9 : ((state.since - 0.9) % 2.4) / 2.4;
    places.forEach((p, i) => {
      const up = i === state.shown && wait < 0;
      if (still) p.rise = up ? 1 : 0;
      else {
        p.push += (((up ? 1 : 0) - p.rise) * 170 - p.push * (up ? 11 : 17)) * h;
        p.rise += p.push * h;
        // Going down it lands with a small bounce instead of sinking through the ground.
        if (!up && p.rise < 0) { p.rise = 0; p.push = Math.abs(p.push) > 1 ? -p.push * 0.3 : 0; }
      }
      p.slab.visible = Math.abs(p.rise) > 0.004;
      p.slabMat.emissiveIntensity = 0.22 + night * 0.4;
      p.holder.position.y = p.home + p.rise * p.tall * (1 + wide * 0.35);
      // One hard wave on launch, then a slow pulse for as long as the card is up.
      p.wave.visible = up && !still;
      if (p.wave.visible) {
        const grow = (first ? 0.75 : 0.32) * (1 - (1 - beat) ** 2.2);
        p.wave.scale.set(1 + grow, 1, 1 + grow);
        p.wave.material.opacity = (first ? 1 : 0.75) * (1 - beat) ** 1.2;
      }
    });
    if (!mesh.visible) return;
    let any = false;
    bits.forEach((b, i) => {
      b.life += dt / b.span;
      if (b.life < 1) {
        any = true;
        b.v.y -= 21 * dt; b.p.addScaledVector(b.v, dt);
        const floor = ground(b.p.x, b.p.z) + b.size / 2;
        if (b.p.y < floor && b.v.y < 0) { b.p.y = floor; b.v.y *= -0.35; b.v.x *= 0.6; b.v.z *= 0.6; }
      }
      dummy.position.copy(b.p);
      dummy.rotation.set(b.r.x * b.life, b.r.y * b.life, b.r.z * b.life);
      dummy.scale.setScalar(b.life < 1 ? b.size * Math.min(1, (1 - b.life) * 3) : 0.0001);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.visible = any;
  }
  return state;
}
