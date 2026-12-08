// What If 03 "Last Human", agent D: a deer (our own design: a slender white-tailed / roe-like doe, ~0.95 m at the
// shoulder, ~1.5 m long). Realistic-stylised: smooth lofted body, slim jointed legs with hooves, a long neck, a
// tapered head with big ears, dark eyes and nose; reddish-brown coat with a white belly, throat, inner legs and tail
// underside (vertex colours + a soft fur noise in the shader). World layer (NOINK): no ink outline.
// Deer space: origin on the ground under the middle of the body, +z forward, +y up, +x = its left.
//   deerGait(dist, walk)  -> leg cycle from the distance walked (stance hooves stay planted at a steady walk)
//   <Deer state />        one deer; everything is computed during render from the state (render-safety)
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NOINK } from "../engine/ink";
import { memo, NOISE_GLSL } from "../world/util";

type V3 = [number, number, number];
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const D2R = Math.PI / 180;

export type DeerState = {
  pos: V3;            // ground point under the body (world)
  yaw: number;        // heading (rad, 0 = +z)
  dist: number;       // metres walked (drives the leg cycle)
  walk: number;       // 0 = standing square, 1 = walking
  neck: number;       // neck pitch (deg) from the 45-deg carriage: 0 = walking, -12 = raised a little (alert), +60 = down grazing
  headYaw: number;    // deg, + = to its left
  headPitch: number;  // deg, + = nose down
  ears: number;       // 0 relaxed (out to the side) .. 1 pricked forward (alert)
  tail: number;       // 0 down .. 1 raised (flick)
};
export const DEER = { stride: 1.0, duty: 0.62, shoulderY: 0.95 };

// ---------------------------------------------------------------- colours
const COAT = new THREE.Color("#a06a42"), COAT_D = new THREE.Color("#6e4a30"), WHITE = new THREE.Color("#ece5d8"), DARK = new THREE.Color("#2a211c"), MUZ = new THREE.Color("#4a3a30");
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------------------------------------------------------------- loft helper: rings of ellipses along a path
type Ring = { c: THREE.Vector3; rx: number; ry: number; n?: THREE.Vector3 };
function loft(rings: Ring[], seg = 18, colour: (p: THREE.Vector3, nrm: THREE.Vector3, t: number, a: number) => THREE.Color, capStart = true, capEnd = true) {
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  const up = v3(0, 1, 0);
  rings.forEach((r, i) => {
    const prev = rings[Math.max(0, i - 1)].c, next = rings[Math.min(rings.length - 1, i + 1)].c;
    const tdir = next.clone().sub(prev).normalize();
    const side = new THREE.Vector3().crossVectors(up, tdir).normalize();
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    const vup = new THREE.Vector3().crossVectors(tdir, side).normalize();
    for (let j = 0; j < seg; j++) {
      const a = (j / seg) * Math.PI * 2;
      const p = r.c.clone().addScaledVector(side, Math.cos(a) * r.rx).addScaledVector(vup, Math.sin(a) * r.ry);
      const nr = side.clone().multiplyScalar(Math.cos(a) / r.rx).addScaledVector(vup, Math.sin(a) / r.ry).normalize();
      pos.push(p.x, p.y, p.z);
      const c = colour(p, nr, i / (rings.length - 1), a);
      col.push(c.r, c.g, c.b);
    }
  });
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * seg + j, b = i * seg + ((j + 1) % seg), c = (i + 1) * seg + j, d = (i + 1) * seg + ((j + 1) % seg);
    idx.push(a, c, b, b, c, d);
  }
  const cap = (ri: number, flip: boolean) => {
    const r = rings[ri], ci = pos.length / 3;
    pos.push(r.c.x, r.c.y, r.c.z);
    const c = colour(r.c, v3(0, 0, flip ? -1 : 1), ri / (rings.length - 1), 0); col.push(c.r, c.g, c.b);
    for (let j = 0; j < seg; j++) { const a = ri * seg + j, b = ri * seg + ((j + 1) % seg); if (flip) idx.push(ci, a, b); else idx.push(ci, b, a); }
  };
  if (capStart) cap(0, true);
  if (capEnd) cap(rings.length - 1, false);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
const solid = (g: THREE.BufferGeometry, c: THREE.Color) => {
  const o = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(o.attributes)) if (k !== "position" && k !== "normal") o.deleteAttribute(k);
  const n = o.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  o.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return o;
};
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);

// ---------------------------------------------------------------- parts (deer space at rest)
const HIP = { x: 0.1, y: 0.83, z: -0.52 }, SHO = { x: 0.095, y: 0.8, z: 0.38 };
const NECK0 = v3(0, 0.9, 0.44);       // neck base pivot (inside the top of the chest)
const LEN = { fem: 0.28, tib: 0.32, met: 0.3, hum: 0.25, rad: 0.28, mc: 0.24, hoof: 0.07 };
const NECK_ANG = 45;                  // the neck carried forward-up at ~45 deg

const bodyGeo = () => memo("deer:body", () => {
  // (z, centre y, half width, half height): rump to chest
  const S: [number, number, number, number][] = [
    [-0.7, 0.83, 0.03, 0.04], [-0.68, 0.83, 0.09, 0.11], [-0.63, 0.82, 0.135, 0.165], [-0.54, 0.8, 0.165, 0.2], [-0.42, 0.785, 0.17, 0.21],
    [-0.26, 0.77, 0.163, 0.21], [-0.08, 0.77, 0.166, 0.215], [0.1, 0.78, 0.17, 0.225], [0.26, 0.8, 0.163, 0.225], [0.4, 0.83, 0.14, 0.195],
    [0.5, 0.87, 0.1, 0.14], [0.56, 0.9, 0.05, 0.06],
  ];
  const rings = S.map(([z, y, rx, ry]) => ({ c: v3(0, y, z), rx, ry }));
  return loft(rings, 22, (p, n, t) => {
    // white belly and the inside of the haunches; a darker back stripe; the white rump patch round the tail
    const belly = sstep(-0.45, -0.8, n.y) * (1 - sstep(0.12, 0.32, p.z));    // white belly, brown chest
    const back = sstep(0.75, 0.95, n.y) * 0.5;
    const rump = sstep(-0.52, -0.64, p.z) * sstep(0.3, 0.75, Math.abs(n.z)) * (1 - sstep(0.3, 0.7, Math.abs(n.x))) * 0.8;
    const c = COAT.clone().lerp(COAT_D, back).lerp(WHITE, Math.max(belly, rump));
    void t; return c;
  });
});
/** neck + head in neck space (origin at the neck base pivot, the neck rising forward-up toward +z/+y) */
const NECK_LEN = 0.36;
const neckGeo = () => memo("deer:neck", () => {
  const rings: Ring[] = [];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    // forward-up at NECK_ANG; deep at the base, slim under the head, a slight upward arch
    const c = v3(0, Math.sin(NECK_ANG * D2R) * NECK_LEN * t + 0.025 * Math.sin(t * Math.PI), Math.cos(NECK_ANG * D2R) * NECK_LEN * t);
    rings.push({ c, rx: 0.088 - 0.036 * t, ry: 0.125 - 0.06 * t });
  }
  // the white throat patch high under the jaw; the rest of the neck brown with a darker crest
  return loft(rings, 16, (_p, n, t) => COAT.clone().lerp(WHITE, sstep(-0.25, -0.7, n.y) * sstep(0.62, 0.82, t)).lerp(COAT_D, sstep(0.75, 0.98, n.y) * 0.3), true, false);
});
/** the head in head space (origin at the poll / top of the neck, the muzzle along +z, slightly down) */
const headGeo = () => memo("deer:head", () => {
  const S: [number, number, number, number, number][] = [   // z, y, rx, ry
    [-0.05, 0.0, 0.03, 0.035, 0], [-0.035, 0.0, 0.055, 0.062, 0], [0.0, -0.004, 0.06, 0.066, 0], [0.045, -0.016, 0.053, 0.056, 0],
    [0.09, -0.03, 0.042, 0.045, 0], [0.135, -0.043, 0.032, 0.036, 0], [0.17, -0.052, 0.026, 0.029, 0], [0.19, -0.057, 0.023, 0.025, 0], [0.2, -0.059, 0.012, 0.013, 0],
  ];
  const rings = S.map(([z, y, rx, ry]) => ({ c: v3(0, y, z), rx, ry }));
  const g = loft(rings, 18, (p, n) => {
    // dark muzzle tip, a pale band behind the nose and round the eyes, white chin and throat
    const tip = sstep(0.165, 0.195, p.z);
    const band = sstep(0.13, 0.15, p.z) * (1 - sstep(0.16, 0.172, p.z)) * 0.85;
    const chin = sstep(-0.4, -0.85, n.y) * sstep(0.05, 0.14, p.z);
    const bridge = sstep(0.6, 0.95, n.y) * sstep(0.04, 0.12, p.z) * 0.35;     // the darker face line down the nose
    return COAT.clone().lerp(COAT_D, bridge).lerp(WHITE, Math.max(band, chin)).lerp(DARK, tip * 0.92);
  });
  const parts = [flat(g)];
  // eyes (dark, glossy) with a pale ring; nose pad
  for (const s of [1, -1]) {
    const ring = new THREE.SphereGeometry(0.021, 12, 8); ring.scale(0.6, 1, 1.2); ring.translate(s * 0.047, 0.01, 0.03); parts.push(solid(ring, WHITE));
    const eye = new THREE.SphereGeometry(0.0165, 12, 8); eye.scale(0.7, 1, 1.25); eye.translate(s * 0.053, 0.011, 0.032); parts.push(solid(eye, new THREE.Color("#120d0a")));
  }
  const nose = new THREE.SphereGeometry(0.022, 12, 8); nose.scale(1.2, 0.85, 0.75); nose.translate(0, -0.052, 0.198); parts.push(solid(nose, new THREE.Color("#121010")));
  return mergeGeometries(parts.map((p) => { for (const k of Object.keys(p.attributes)) if (!["position", "normal", "color"].includes(k)) p.deleteAttribute(k); return p; }), false)!;
});
const earGeo = () => memo("deer:ear", () => {
  // a long cupped leaf, base at the origin, pointing +y, the opening toward +z
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.bezierCurveTo(0.06, 0.02, 0.068, 0.12, 0.0, 0.175); s.bezierCurveTo(-0.068, 0.12, -0.06, 0.02, 0, 0);
  const g = new THREE.ShapeGeometry(s, 8);
  const p = g.attributes.position as THREE.BufferAttribute;
  const col: number[] = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, -11 * x * x * (0.4 + y * 4));
    const inner = 1 - sstep(0.03, 0.055, Math.abs(x));
    const c = COAT.clone().lerp(WHITE, inner * 0.75 * sstep(0.01, 0.05, y)).lerp(DARK, sstep(0.14, 0.175, y) * 0.65);
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
});
const tailGeo = () => memo("deer:tail", () => {
  const rings: Ring[] = [0, 1, 2, 3, 4, 5].map((i) => ({ c: v3(0, -0.04 * i, -0.012 * i), rx: 0.05 - 0.004 * i - (i === 5 ? 0.02 : 0), ry: 0.028 - 0.002 * i }));
  return loft(rings, 12, (_p, n) => (n.z < -0.15 || n.y < -0.3 ? WHITE.clone() : COAT.clone().lerp(COAT_D, 0.3)));
});
/** a leg bone: a tapered limb from the origin down -y, length L, radii r0 (top) -> r1, with a ball joint at the top */
const limb = (key: string, L: number, r0: number, r1: number, top: THREE.Color, bot: THREE.Color, ball = true, knob = 1.05) => memo(`deer:limb:${key}`, () => {
  const rings: Ring[] = [];
  const N = 6;
  for (let i = 0; i <= N; i++) { const t = i / N; rings.push({ c: v3(0, -L * t, 0.004 * Math.sin(t * Math.PI)), rx: r0 + (r1 - r0) * t, ry: (r0 + (r1 - r0) * t) * 1.15 }); }
  const g = flat(loft(rings, 12, (_p, n, t) => top.clone().lerp(bot, t).lerp(WHITE, sstep(0.55, 0.9, Math.abs(n.x)) * 0.0)));
  const parts = [g];
  if (ball) { const b = new THREE.SphereGeometry(r0 * 1.02, 12, 8); b.scale(1, 1, 1.15); parts.push(solid(b, top)); }
  const e = new THREE.SphereGeometry(r1 * knob, 10, 6); e.scale(1, 1.1, 1.2); e.translate(0, -L, 0); parts.push(solid(e, bot));
  return mergeGeometries(parts.map((p) => { for (const k of Object.keys(p.attributes)) if (!["position", "normal", "color"].includes(k)) p.deleteAttribute(k); return p; }), false)!;
});
const hoofGeo = () => memo("deer:hoof", () => {
  // pastern + hoof: from the fetlock (origin) down and forward to the ground
  const p = new THREE.CylinderGeometry(0.019, 0.021, 0.045, 10); p.translate(0, -0.0225, 0); p.rotateX(-0.45);
  const h = new THREE.CylinderGeometry(0.018, 0.028, 0.035, 10); h.scale(1, 1, 1.3); h.translate(0, -0.055, 0.02);
  return mergeGeometries([solid(p, COAT_D.clone().multiplyScalar(0.8)), solid(h, new THREE.Color("#1c1714"))], false)!;
});

// ---------------------------------------------------------------- material
const deerMat = () => memo("deer:mat", () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vOP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvOP = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vOP;\n${NOISE_GLSL}`).replace("#include <color_fragment>", `#include <color_fragment>
      {
        // short fur: fine streaks along the body and a soft mottle
        float f1 = wiNoise(vOP.zy * vec2(55.0, 150.0) + vOP.x * 40.0);
        float f2 = wiNoise(vOP.zx * 6.0 + vOP.y * 5.0);
        diffuseColor.rgb *= 0.96 + 0.06 * f1 + 0.07 * f2;
      }`);
  };
  m.customProgramCacheKey = () => "deer-coat";
  return m;
});

// ---------------------------------------------------------------- gait
/** 2-bone IK in the leg plane (y, z): from root R to target T with bone lengths a, b; bend = +1 knee forward, -1 back.
 *  Returns the two bone angles from straight down (rad, + = swung forward). */
function ik2(R: THREE.Vector2, T: THREE.Vector2, a: number, b: number, bend: number): [number, number] {
  const d = T.clone().sub(R), L = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-4, d.length()));
  const base = Math.atan2(d.x, -d.y);          // angle of the root->target line from straight down (x = z axis)
  const cA = (a * a + L * L - b * b) / (2 * a * L);
  const A = Math.acos(Math.min(1, Math.max(-1, cA)));
  const th1 = base + bend * A;
  const J = R.clone().add(new THREE.Vector2(Math.sin(th1) * a, -Math.cos(th1) * a));
  const e = T.clone().sub(J);
  const th2 = Math.atan2(e.x, -e.y);
  return [th1, th2];
}
type LegAngles = { a1: number; a2: number; a3: number; lift: number; rz: number; ry: number };
/** hoof target (deer space z offset from neutral, height) for a leg at cycle phase p (0..1) */
function hoofPath(p: number, front: boolean, walk: number) {
  const S = DEER.stride * DEER.duty * walk;   // how far the planted hoof travels back under the body
  const u = ((p % 1) + 1) % 1, d = DEER.duty;
  if (u < d) return { z: S / 2 - (u / d) * S, y: 0, sw: 0 };
  const w = (u - d) / (1 - d), e = w * w * (3 - 2 * w);
  return { z: -S / 2 + e * S, y: Math.sin(w * Math.PI) * (front ? 0.13 : 0.1) * Math.min(1, walk * 1.5), sw: Math.sin(w * Math.PI) };
}
/** leg bone angles (rad from straight down, + = forward). The shoulder blade / pelvis let the top joint slide toward
 *  the hoof (rz, ry) so the leg reaches the ends of the stride. */
function legAngles(front: boolean, p: number, walk: number, bodyY: number): LegAngles {
  const J = front ? SHO : HIP;
  const h = hoofPath(p, front, walk);
  const hz = (front ? J.z + 0.02 : J.z + 0.06) + h.z;
  const rz = h.z * (front ? 0.5 : 0.3), ry = -Math.abs(h.z) * (front ? 0.08 : 0.04);
  const root = new THREE.Vector2(J.z + rz, J.y + bodyY + ry);
  const hoofTop = new THREE.Vector2(hz + (front ? -0.012 : -0.015), h.y + 0.068);   // fetlock above the hoof
  // the cannon: near vertical in stance; folds back in the swing (front carpus flexes, hind hock lifts)
  const fold = h.sw * walk;
  const c = front ? -(4 * D2R) - fold * 75 * D2R : 9 * D2R - fold * 40 * D2R;
  const Lc = front ? LEN.mc : LEN.met;
  const joint = hoofTop.clone().add(new THREE.Vector2(-Math.sin(c) * Lc, Math.cos(c) * Lc));
  const [t1, t2] = ik2(root, joint, front ? LEN.hum : LEN.fem, front ? LEN.rad : LEN.tib, front ? -1 : 1);
  const t3 = Math.atan2(hoofTop.x - joint.x, -(hoofTop.y - joint.y));
  return { a1: t1, a2: t2, a3: t3, lift: h.y, rz, ry };
}

// ---------------------------------------------------------------- <Deer>
const P: React.FC<{ g: THREE.BufferGeometry }> = ({ g }) => <mesh geometry={g} material={deerMat()} castShadow receiveShadow layers={NOINK} />;
export const Deer: React.FC<{ state: DeerState; scale?: number }> = ({ state: s, scale = 1 }) => {
  const g = useMemo(() => ({
    body: bodyGeo(), neck: neckGeo(), head: headGeo(), ear: earGeo(), tail: tailGeo(), hoof: hoofGeo(),
    fem: limb("fem", LEN.fem, 0.085, 0.045, COAT, COAT), tib: limb("tib", LEN.tib, 0.036, 0.019, COAT, COAT.clone().lerp(COAT_D, 0.2), true, 1.45),
    met: limb("met", LEN.met, 0.016, 0.013, COAT.clone().lerp(COAT_D, 0.3), COAT_D), hum: limb("hum", LEN.hum, 0.072, 0.04, COAT, COAT),
    rad: limb("rad", LEN.rad, 0.03, 0.017, COAT, COAT.clone().lerp(COAT_D, 0.15), true, 1.4), mc: limb("mc", LEN.mc, 0.015, 0.012, COAT.clone().lerp(COAT_D, 0.3), COAT_D),
  }), []);
  const cyc = s.dist / DEER.stride;
  const w = s.walk;
  const bob = 0.012 * w * Math.cos(cyc * Math.PI * 4);
  const roll = 0.025 * w * Math.sin(cyc * Math.PI * 2);
  const pitch = 0.012 * w * Math.sin(cyc * Math.PI * 4 + 0.6);
  // walk in diagonal couplets: a hind foot and the opposite fore foot move nearly together (LH + RF, then RH + LF)
  const legs: { side: 1 | -1; front: boolean; ph: number }[] = [
    { side: 1, front: false, ph: 0 }, { side: -1, front: true, ph: 0.08 }, { side: -1, front: false, ph: 0.5 }, { side: 1, front: true, ph: 0.58 },
  ];
  // the head nods with each step (twice per cycle)
  const neckPitch = (s.neck + 4 * w * Math.sin(cyc * Math.PI * 4 - 0.8)) * D2R;
  // ears: tilt back a little, turn the opening (out when relaxed, forward when alert), splay out from the head
  const earRot = (side: number) => [(-8 - 6 * s.ears) * D2R, side * (55 - 50 * s.ears) * D2R, -side * (52 - 24 * s.ears) * D2R, "ZYX"] as [number, number, number, THREE.EulerOrder];
  return (
    <group position={s.pos} rotation={[0, s.yaw, 0]} scale={scale}>
      {legs.map((L, i) => {
        // (three's rotation.x swings a limb hanging down -y BACKWARD for + angles: use the negatives)
        const J = L.front ? SHO : HIP, a = legAngles(L.front, cyc + L.ph, w, bob);
        return (
          <group key={i} position={[L.side * J.x, J.y + bob + a.ry, J.z + a.rz]} rotation={[-a.a1, 0, 0]}>
            <P g={L.front ? g.hum : g.fem} />
            <group position={[0, -(L.front ? LEN.hum : LEN.fem), 0]} rotation={[-(a.a2 - a.a1), 0, 0]}>
              <P g={L.front ? g.rad : g.tib} />
              <group position={[0, -(L.front ? LEN.rad : LEN.tib), 0]} rotation={[-(a.a3 - a.a2), 0, 0]}>
                <P g={L.front ? g.mc : g.met} />
                <group position={[0, -(L.front ? LEN.mc : LEN.met), 0]} rotation={[a.a3, 0, 0]}><P g={g.hoof} /></group>
              </group>
            </group>
          </group>
        );
      })}
      <group position={[0, bob, 0]} rotation={[pitch, 0, roll]}>
        <P g={g.body} />
        <group position={[0, 0.92, -0.67]} rotation={[(-25 - 80 * s.tail) * D2R, 0, 0]}><P g={g.tail} /></group>
        {/* neck turns at its base (yaw, part of the head turn) and pitches */}
        <group position={NECK0.toArray() as V3} rotation={[neckPitch, s.headYaw * 0.45 * D2R, 0, "YXZ"]}>
          <P g={g.neck} />
          <group position={[0, Math.sin(NECK_ANG * D2R) * NECK_LEN, Math.cos(NECK_ANG * D2R) * NECK_LEN]} rotation={[(28 + s.headPitch - s.neck * 0.45) * D2R, s.headYaw * 0.55 * D2R, 0, "YXZ"]}>
            <P g={g.head} />
            {[1, -1].map((side) => (
              <group key={side} position={[side * 0.038, 0.04, -0.03]} rotation={earRot(side)}><P g={g.ear} /></group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
};

/** a deer walking a straight line from `from` toward `to` at `speed` m/s, starting at frame f0 with `lead` m already
 *  walked; it slows to a stop at `stop` (frame) over `ease` frames if given */
export function deerLine(f: number, from: V3, to: V3, f0: number, speed: number, lead = 0, stop?: number, ease = 18) {
  const dir = v3(to[0] - from[0], 0, to[2] - from[2]).normalize();
  const t = (f - f0) / 30;
  let dist: number, walk = 1;
  if (stop === undefined || f <= stop - ease) dist = lead + speed * t;
  else {
    const tS = (stop - ease - f0) / 30, e = Math.min(1, (f - (stop - ease)) / ease);
    // decelerate smoothly: distance = integral of speed * (1 - e)^2-ish
    dist = lead + speed * tS + speed * (ease / 30) * (e - (e * e * e) / 3 - 0) * 0.75;
    walk = 1 - e * e * (3 - 2 * e);
  }
  const p = v3(from[0], 0, from[2]).addScaledVector(dir, dist);
  return { pos: [p.x, 0, p.z] as V3, yaw: Math.atan2(dir.x, dir.z), dist, walk };
}
