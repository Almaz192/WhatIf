// What If 03 "Last Human": city pigeons (agent B). A flock pecks and walks on the asphalt, then takes off on cue: a
// crouch and a jump, wings flailing up, a steep climb that curves away and levels out, flapping ~6 Hz with glides.
// Realistic-stylised rock pigeons (~32 cm): blue-grey body, darker head, an iridescent green-violet neck, two black
// wing bars, dark primaries and a dark tail band; individuals vary (darker chequers, a pale one, a brown one).
// Instanced (body, head, two wings), all matrices written during render from the frame (render-safety rule). NOINK.
import React, { useMemo } from "react";
import * as THREE from "three";
import { memo, rng, V3 } from "../util";
import { NOINK } from "../../engine/ink";

const D2R = Math.PI / 180;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- geometry (local: +z forward, +y up, body centre at origin)
const C = (h: string) => new THREE.Color(h);
const BODY_COL = { back: C("#9c9fa5"), belly: C("#8c9096"), neckG: C("#4d7a68"), neckV: C("#7a5a88"), head: C("#62666e"), tail: C("#7e8288"), tailBand: C("#2e3036"), leg: C("#c2706e"), beak: C("#3b3a3a"), cere: C("#e8e4dc") };
function colorize(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => THREE.Color) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const col = fn(p.getX(i), p.getY(i), p.getZ(i)); c.set([col.r, col.g, col.b], i * 3); }
  g.setAttribute("color", new THREE.BufferAttribute(c, 3));
  return g;
}
const merge = (gs: THREE.BufferGeometry[]) => {
  const pos: number[] = [], nrm: number[] = [], col: number[] = [];
  for (const g0 of gs) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...(g.attributes.position.array as Float32Array)); nrm.push(...(g.attributes.normal.array as Float32Array)); col.push(...(g.attributes.color.array as Float32Array));
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute("normal", new THREE.Float32BufferAttribute(nrm, 3)); o.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  o.computeBoundingSphere();
  return o;
};
const bodyGeo = () => memo("pigeon-body", () => {
  // lathe along z: plump chest, tapering to the tail
  const prof: THREE.Vector2[] = [];
  for (let k = 0; k <= 14; k++) {
    const t = k / 14, z = -0.11 + t * 0.22;
    const r = 0.058 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.65) * (0.75 + 0.35 * t);
    prof.push(new THREE.Vector2(Math.max(0.002, r), z));
  }
  const body = new THREE.LatheGeometry(prof, 14);
  body.rotateX(Math.PI / 2);          // lathe axis y -> z
  body.rotateZ(Math.PI);
  body.scale(0.95, 1.05, 1);
  const p = body.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setY(i, p.getY(i) + 0.03 * Math.max(0, z / 0.11) ** 2); }   // chest up
  body.computeVertexNormals();
  colorize(body, (x, y, z) => (z > 0.05 && y > 0.0 ? (x > 0 ? BODY_COL.neckG : BODY_COL.neckV).clone().lerp(BODY_COL.neckG, 0.5) : y > 0 ? BODY_COL.back : BODY_COL.belly));
  // tail fan
  const tail = new THREE.BoxGeometry(0.075, 0.012, 0.12, 3, 1, 4);
  const tp = tail.attributes.position;
  for (let i = 0; i < tp.count; i++) { const z = tp.getZ(i); tp.setX(i, tp.getX(i) * (1 + (0.06 - z) * 3.5)); }
  tail.translate(0, 0.006, -0.155); tail.rotateX(-0.12);
  colorize(tail, (_x, _y, z) => (z < -0.19 ? BODY_COL.tailBand : BODY_COL.tail));
  // legs
  const legL = new THREE.CylinderGeometry(0.004, 0.004, 0.05, 5); legL.translate(0.018, -0.06, 0.01);
  const legR = legL.clone(); legR.translate(-0.036, 0, 0);
  colorize(legL, () => BODY_COL.leg); colorize(legR, () => BODY_COL.leg);
  return merge([body, tail, legL, legR]);
});
/** head + beak (local origin = the neck pivot) */
const headGeo = () => memo("pigeon-head", () => {
  const h = new THREE.SphereGeometry(0.027, 12, 9); h.scale(0.9, 0.95, 1.1); h.translate(0, 0.045, 0.02);
  colorize(h, (x, y, z) => (z > 0.036 && Math.abs(y - 0.05) < 0.006 && Math.abs(Math.abs(x) - 0.016) < 0.006 ? C("#d8742c") : BODY_COL.head));
  const neck = new THREE.CylinderGeometry(0.02, 0.03, 0.05, 10); neck.translate(0, 0.02, 0.0); neck.rotateX(0.35);
  colorize(neck, (x) => (x > 0 ? BODY_COL.neckG : BODY_COL.neckV));
  const beak = new THREE.ConeGeometry(0.007, 0.024, 6); beak.rotateX(Math.PI / 2); beak.translate(0, 0.04, 0.054);
  colorize(beak, (_x, _y, z) => (z < 0.05 ? BODY_COL.cere : BODY_COL.beak));
  return merge([h, neck, beak]);
});
/** right wing (extends to +x from the shoulder), cambered, with the wing bars and dark primaries painted */
const wingGeo = (side: 1 | -1) => memo(`pigeon-wing-${side}`, () => {
  const s = new THREE.Shape();
  const pts: [number, number][] = [[0, 0.05], [0.08, 0.062], [0.17, 0.046], [0.26, 0.012], [0.335, -0.035], [0.32, -0.065], [0.29, -0.06], [0.3, -0.085], [0.26, -0.085], [0.25, -0.1], [0.2, -0.1], [0.15, -0.11], [0.07, -0.105], [0, -0.075]];
  s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const g0 = new THREE.ShapeGeometry(s, 4);
  // subdivide for camber + colours: rebuild as a grid sampled inside the shape (keeps it simple: tessellate via ShapeGeometry, then bend)
  g0.rotateX(Math.PI / 2);   // shape (x, y) -> (x, z=-y)... flip so forward stays +z
  const p = g0.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = -p.getZ(i);
    p.setZ(i, z);
    p.setY(i, 0.018 * Math.sin(Math.PI * clamp01(x / 0.34)) - 0.01 * (z + 0.03));
    if (side < 0) p.setX(i, -x);
  }
  g0.computeVertexNormals();
  colorize(g0, (x, _y, z) => {
    const ax = Math.abs(x);
    if (ax > 0.22 || (ax > 0.16 && z < -0.07)) return C("#3c3f47");                                                    // primaries
    if (ax < 0.16 && ((z < -0.045 && z > -0.062) || (z < -0.077 && z > -0.092))) return C("#24262b");                 // two bars
    return ax < 0.1 ? C("#a6abb6") : C("#959ba7");
  });
  return g0;
});

// ---------------------------------------------------------------- the flock
export type Pigeon = { p: V3; yaw: number; seed: number };
export type FlockProps = {
  birds: Pigeon[];
  f: number;                  // absolute frame
  takeoff?: number;           // frame the flock takes off (each bird 0-6 frames later); undefined = they stay
  away?: V3;                  // general escape direction (horizontal), default -z
  climb?: number;             // climb angle at takeoff (deg, default 55)
  scale?: number;             // size factor (default 1)
};
/** a flock of pigeons around given spots (seeded variations per bird) */
export function flockAround(center: V3, n: number, radius: number, seed = 1, yawBias = 0): Pigeon[] {
  const r = rng(seed), out: Pigeon[] = [];
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radius;
    out.push({ p: [center[0] + Math.cos(a) * d, center[1], center[2] + Math.sin(a) * d], yaw: yawBias + (r() - 0.5) * 300, seed: r() });
  }
  return out;
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Matrix4(), _l = new THREE.Matrix4();
const PAL = ["#ffffff", "#ffffff", "#d8dbe2", "#c2c6cf", "#ffffff", "#e9e1d6", "#f4f4f6", "#b9b3b0"];

export const Flock: React.FC<FlockProps> = ({ birds, f, takeoff, away = [0, 0, -1], climb = 55, scale = 1 }) => {
  const objs = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, side: THREE.DoubleSide });
    const n = birds.length;
    const mk = (g: THREE.BufferGeometry) => {
      const m = new THREE.InstancedMesh(g, mat, Math.max(1, n));
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.layers.set(NOINK);
      for (let i = 0; i < n; i++) m.setColorAt(i, new THREE.Color(PAL[Math.floor(birds[i].seed * 97) % PAL.length]));
      return m;
    };
    const g = new THREE.Group();
    const o = { body: mk(bodyGeo()), head: mk(headGeo()), wl: mk(wingGeo(1)), wr: mk(wingGeo(-1)), g };
    g.add(o.body, o.head, o.wl, o.wr);
    return o;
  }, [birds]);
  const awayYaw = Math.atan2(away[0], away[2]);
  birds.forEach((b, i) => {
    const r = rng(Math.floor(b.seed * 1e6) + 7);
    const delay = r() * 6, t0 = takeoff === undefined ? Infinity : takeoff + delay;
    const tt = (f - t0) / 30;               // seconds since this bird's takeoff
    const tsec = f / 30 + b.seed * 10;
    let pos = new THREE.Vector3(...b.p), yaw = b.yaw * D2R, pitch = 0, roll = 0, flap = 0, fold = 1, headDip = 0, headYaw = 0;
    if (!(tt > 0)) {
      // ground: short walks and pecks
      const walk = Math.max(0, Math.sin(tsec * 0.9 + b.seed * 20)) ;
      const stepT = tsec * 2.2;
      const dist = 0.12 * (Math.floor(stepT) + ss(0.2, 0.8, stepT - Math.floor(stepT))) * walk;
      yaw += 0.35 * Math.sin(tsec * 0.4 + b.seed * 9);
      pos.add(_v.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(dist % 0.9));
      const peck = Math.max(0, Math.sin(tsec * 3.1 + b.seed * 30)) ** 6;
      headDip = peck;
      headYaw = 25 * Math.sin(tsec * 1.7 + b.seed * 5) * (1 - peck);
      pos.y += 0.095 * scale + 0.004 * Math.abs(Math.sin(stepT * Math.PI)) * walk;
      pitch = -6 + 22 * peck;
      // a crouch just before the jump
      const pre = takeoff === undefined ? 0 : ss(t0 - 4, t0, f);
      pos.y -= 0.02 * pre * scale; pitch -= 12 * pre; headDip *= 1 - pre;
      flap = -0.2 * pre; fold = 1 - pre * 0.6;
    } else {
      // takeoff: turn toward the escape direction, steep climb, accelerating, levelling out
      const turn = ss(0, 0.5, tt);
      const yaw0 = yaw, yaw1 = awayYaw + (b.seed - 0.5) * 1.3;
      let dy = yaw1 - yaw0; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yaw = yaw0 + dy * turn;
      const v = Math.min(8.5, 1.2 + 9 * tt) * scale;          // m/s
      const cl = (climb - 30 * ss(0.3, 1.6, tt)) * D2R;
      // integrate analytically enough: distance ~ (1.2 t + 4.5 t^2) capped
      const s = (tt < 0.81 ? 1.2 * tt + 4.5 * tt * tt : 1.2 * 0.81 + 4.5 * 0.656 + 8.5 * (tt - 0.81)) * scale;
      const hx = Math.sin(yaw0 + dy * ss(0, 0.5, tt) * 0.6), hz = Math.cos(yaw0 + dy * ss(0, 0.5, tt) * 0.6);
      pos.add(_v.set(hx * Math.cos(cl), Math.sin(cl), hz * Math.cos(cl)).multiplyScalar(s));
      pos.y += 0.095 * scale;
      void v;
      pitch = -(cl / D2R) * 0.55 - 10;
      roll = dy * 25 * Math.sin(Math.PI * clamp01(tt / 0.6));
      const freq = tt < 1.0 ? 6.5 : 5.5;
      const glide = tt > 1.4 && Math.sin(tt * 2.3 + b.seed * 8) > 0.65;
      flap = glide ? 0.05 : Math.sin(2 * Math.PI * freq * tt + b.seed * 6);
      fold = 0;
      headDip = 0; headYaw = 0;
    }
    // body
    _e.set(pitch * D2R, yaw, roll * D2R, "YXZ");
    _q.setFromEuler(_e);
    _m.compose(pos, _q, _s.setScalar(scale));
    objs.body.setMatrixAt(i, _m);
    // head: pivot at the front-top of the body; dips to the ground when pecking
    _l.compose(_v.set(0, 0.035, 0.085), _q.setFromEuler(_e.set((headDip * 75 - 10) * D2R, headYaw * D2R, 0, "YXZ")), _s.setScalar(1));
    objs.head.setMatrixAt(i, _w.copy(_m).multiply(_l));
    // wings: hinge at the shoulders; folded along the body on the ground, flapping in the air
    const up = fold > 0.5 ? 0 : flap;     // -1 .. 1
    const ang = (12 + 58 * up) * D2R;     // raise angle about the body axis
    const sweep = fold * 1.45;            // folded: swept back along the body
    const span = 1 - 0.55 * fold;
    for (const [side, im] of [[1, objs.wl], [-1, objs.wr]] as const) {
      _e.set(0, -side * sweep, side * (fold > 0.5 ? 0.25 : ang), "YZX");
      _l.compose(_v.set(side * 0.03, 0.035, 0.03), _q.setFromEuler(_e), _s.set(span, 1, 1));
      im.setMatrixAt(i, _w.copy(_m).multiply(_l));
    }
  });
  for (const im of [objs.body, objs.head, objs.wl, objs.wr]) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  return <primitive object={objs.g} dispose={null} />;
};
