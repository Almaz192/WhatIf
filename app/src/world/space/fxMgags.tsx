// What If 06 v3 - the MYTH gags (agent A, black-and-white montage M1-M3): rubber-hose cartoon props in the cast's print
// style (toon fill + off-register plate + brush hull, cast/toon.ts). No blood, no wounds, no body parts.
//   <SpringEyes placed ext L R />      two eyeballs on coil springs shooting out of the (noEyes) face
//   <HairLid placed hop tilt />        the hair as a kettle lid that hops on the head
//   steamJet(origin, dir, t, dur)      a kettle's steam jet (Particles items), continuous, smooth in t (s since the start)
//   <Balloon placed k />               the body blown up into a ball: T-shirt above, jeans below, the belt between
//   <Burst at t />                     the pop: a comic star flash, confetti and stars, sneakers and the T-shirt drifting off
//   <MythBack at />                    a soft grey glow behind the figure, so the dark hair reads on black space
// Everything is a pure function of the props (the frame); geometry built per frame is disposed on the next one.
import React, { useContext, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { CARD_LOOK, NOINK, untone } from "../../engine";
import { StageCtx } from "../../engine/context";
import { INK, OffReg, ToonMat, facets, geo, lathe, makeHull, makeToon, rbox, hairH, ring, sblob, setHull, setToon, smoothNormals } from "../../cast/toon";
import { DIM } from "../../cast/rig";
import { printScreen, youMats, type YouProps, type YouSpec } from "../../cast/You";
import type { Particle } from "./fxA";

type V3 = [number, number, number];
type Placed = Pick<YouProps, "pose" | "t" | "look" | "position" | "rotationY" | "reachL" | "reachR" | "breathe">;
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const ss = (a: number, b: number, x: number) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a: number, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---------------------------------------------------------------- the print materials (as in cast/You.tsx)
type Role = { fill: ToonMat; plate: ToonMat };
const useInk = (anchor: V3, lineK = 1) => {
  const st = useContext(StageCtx);
  const { gl } = useThree();
  const mats = useMemo(() => ({ bank: new Map<string, Role>(), hull: makeHull(), thin: makeHull() }), []);
  useEffect(() => () => { mats.bank.forEach((r) => { r.fill.dispose(); r.plate.dispose(); }); mats.hull.dispose(); mats.thin.dispose(); }, [mats]);
  const size = gl.getDrawingBufferSize(new THREE.Vector2()), W = size.x || 1080, H = size.y || 1920, pxScale = H / 1920;
  const screen = printScreen(st, W, H, new THREE.Vector3(...anchor));
  const cl = CARD_LOOK[st?.look ?? "day"] ?? CARD_LOOK.day, off: OffReg = { w: 0.021, min: 2.4, max: 12, push: 0.045 };
  const ink = untone(INK), lw = 0.0168 * lineK;
  setHull(mats.hull, { res: [W, H], width: lw, pxMin: 1.5, pxMax: 9, pxScale, seed: 2.6, ink });
  setHull(mats.thin, { res: [W, H], width: lw * 0.6, pxMin: 1, pxMax: 5.4, pxScale, seed: 5.2, ink, wob: 0.25 });
  let n = 0;
  const role = (name: string, color: string, shade?: string) => {
    let r = mats.bank.get(name);
    if (!r) { r = { fill: makeToon(), plate: makeToon({ plate: true }) }; mats.bank.set(name, r); }
    const p = { color, shade, gain: cl.gain, tint: cl.tint, rMax: 0.74, seed: mats.bank.size * 1.7, screen, off };
    setToon(r.fill, p); setToon(r.plate, p);
    return r;
  };
  const part = (g: THREE.BufferGeometry, r: Role, pos?: V3, rot?: V3, scale?: V3 | number, o: { hull?: boolean | 0.5; plate?: boolean } = {}) => (
    // always explicit transforms: the keys shift when a part appears, and a reused group would keep its old position
    <group key={n++} position={pos ?? [0, 0, 0]} rotation={rot ?? [0, 0, 0]} scale={scale ?? 1}>
      <mesh geometry={g} material={r.fill} castShadow receiveShadow layers={NOINK} />
      {o.plate ?? true ? <mesh geometry={g} material={r.plate} receiveShadow layers={NOINK} renderOrder={1} /> : null}
      {o.hull === false ? null : <mesh geometry={g} material={o.hull === 0.5 ? mats.thin : mats.hull} layers={NOINK} renderOrder={2} />}
    </group>
  );
  return { role, part };
};
/** geometry rebuilt when `key` changes; the previous one is disposed */
const useGeo = (key: string, make: () => THREE.BufferGeometry) => {
  const prev = useRef<THREE.BufferGeometry | null>(null);
  const g = useMemo(make, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  if (prev.current && prev.current !== g) prev.current.dispose();
  prev.current = g;
  useEffect(() => () => { prev.current?.dispose(); }, []);
  return g;
};
const boneMat = (p: Placed, b: "head" | "spine" | "pelvis") => youMats(p)[b];

// ---------------------------------------------------------------- M1: eyes on springs
const PX = DIM.headR[0] / 42;   // face.ts sheet px -> m
/** the painted shock eyes in head space (face.ts EYES), on the front of the head */
export const EYE_AT: Record<"R" | "L", { p: V3; r: V3 }> = {
  R: { p: [-15.5 * PX, DIM.headC + 6 * PX, DIM.headR[2] * 0.95], r: [13 * PX, 16.5 * PX, 13 * PX] },
  L: { p: [16.5 * PX, DIM.headC + 6.7 * PX, DIM.headR[2] * 0.95], r: [11.7 * PX, 14.8 * PX, 11.7 * PX] },
};
/** a coil from a to b (head space), `turns` windings of radius r */
const coil = (a: THREE.Vector3, b: THREE.Vector3, bow: THREE.Vector3, turns: number, r: number, wire: number) => {
  const N = Math.round(turns * 14), pts: THREE.Vector3[] = [], mid = a.clone().lerp(b, 0.5).add(bow);
  const c = new THREE.QuadraticBezierCurve3(a, mid, b), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) {
    const u = i / N, p = c.getPoint(u), t = c.getTangent(u).normalize(), x = new THREE.Vector3().crossVectors(up, t).normalize(), y = new THREE.Vector3().crossVectors(t, x);
    const rr = r * Math.min(1, Math.min(u, 1 - u) * 12 + 0.25), an = u * turns * Math.PI * 2;
    pts.push(p.addScaledVector(x, Math.cos(an) * rr).addScaledVector(y, Math.sin(an) * rr));
  }
  return smoothNormals(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 2, wire, 7, false));
};
export type EyeState = { out: V3; bow?: V3; scale?: number; pupil?: [number, number] };
/** `R` / `L`: where each eyeball is, as an offset (m, head space) from its socket; pupil = look offset (-1..1) */
export const SpringEyes: React.FC<{ placed: Placed; R: EyeState; L: EyeState }> = ({ placed, R, L }) => {
  const M = boneMat(placed, "head");
  const c = new THREE.Vector3(0, DIM.headC, 0).applyMatrix4(M);
  const { role, part } = useInk([c.x, c.y, c.z]);
  const white = role("white", "#fdf7ea"), ink = role("pupil", INK), steel = role("steel", "#c3c8ce", "#6d737c");
  const one = (side: "R" | "L", s: EyeState) => {
    const e = EYE_AT[side], a = new THREE.Vector3(e.p[0], e.p[1], e.p[2] - 0.02), b = new THREE.Vector3(...e.p).add(new THREE.Vector3(...s.out));
    const len = b.distanceTo(a), k = s.scale ?? 1, dir = b.clone().sub(a).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir).slerp(new THREE.Quaternion(), 0.45);
    return { e, a, b, len, k, q, s };
  };
  const E = { R: one("R", R), L: one("L", L) };
  const key = (o: ReturnType<typeof one>) => [...o.a.toArray(), ...o.b.toArray(), ...(o.s.bow ?? [0, 0, 0])].map((v) => v.toFixed(4)).join(",");
  const mk = (o: ReturnType<typeof one>) => coil(o.a, o.b.clone().addScaledVector(new THREE.Vector3(0, 0, 1).applyQuaternion(o.q), -o.e.r[2] * o.k * 0.7), new THREE.Vector3(...(o.s.bow ?? [0, 0, 0])), 7, 0.03, 0.0062);
  const gR = useGeo(`R${key(E.R)}`, () => mk(E.R)), gL = useGeo(`L${key(E.L)}`, () => mk(E.L));
  return (
    <group matrixAutoUpdate={false} matrix={M}>
      {(["R", "L"] as const).map((side) => {
        const o = E[side], [px, py] = o.s.pupil ?? [0, 0], r = o.e.r;
        return (
          <React.Fragment key={side}>
            {o.len > 0.09 ? part(side === "R" ? gR : gL, steel, undefined, undefined, undefined, { hull: 0.5, plate: false }) : null}
            <group position={o.b} quaternion={o.q} scale={o.k}>
              {part(geo(`eyeball:${side}`, () => sblob(r[0], r[1], r[2], 2.1, 0.02, side === "R" ? 81 : 82, 36).clone()), white)}
              {part(geo("eyePupil", () => sblob(0.0135, 0.0155, 0.007, 2, 0.03, 83, 20).clone()), ink, [px * r[0] * 0.5, py * r[1] * 0.5, r[2] * Math.sqrt(Math.max(0.2, 1 - 0.25 * (px * px + py * py))) + 0.0005], undefined, undefined, { hull: false, plate: false })}
            </group>
          </React.Fragment>
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------- M2: the kettle
/** the hair as a lid: a shell just outside the hair, its lower edge = the painted hairline, with the two crown spikes */
const lidGeo = () => geo("myth:lid", () => {
  const g = new THREE.SphereGeometry(1, 96, 26, 0, Math.PI * 2, 0, Math.PI * 0.5), p = g.attributes.position as THREE.BufferAttribute, n = 2.7;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const az = Math.atan2(x, z);
    const rim = Math.max(-0.45, hairH(az) - 0.035);      // the lower edge (unit height), just over the hairline
    y = rim + (1 - rim) * y; const h = Math.hypot(x, z) || 1e-6, w = Math.sqrt(Math.max(0, 1 - y * y)); x = (x / h) * w; z = (z / h) * w;
    const k = 1 / Math.pow(Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n, 1 / n);
    p.setXYZ(i, x * k * DIM.headR[0] * 1.1, y * k * DIM.headR[1] * 1.09, z * k * DIM.headR[2] * (z < 0 ? 1.16 : 1.1));
  }
  g.computeVertexNormals();
  return smoothNormals(g);
});
export const HairLid: React.FC<{ placed: Placed; hop: number; tilt?: number; spec: YouSpec }> = ({ placed, hop, tilt = 0, spec }) => {
  const M = boneMat(placed, "head"), c = new THREE.Vector3(0, DIM.headC, 0).applyMatrix4(M);
  const { role, part } = useInk([c.x, c.y, c.z]);
  const hair = role("hair", spec.hair, spec.hairDots);
  hair.fill.side = THREE.DoubleSide;
  return (
    <group matrixAutoUpdate={false} matrix={M}>
      <group position={[0, DIM.headC + hop, 0]} rotation={[0, 0, tilt]}>
        {part(lidGeo(), hair, undefined, undefined, undefined, { plate: false })}
        {part(facets("myth:lick0", [[-0.035, 0.185, -0.01], [0.03, 0.185, -0.03], [0, 0.175, -0.07], [-0.012, 0.29, -0.075], [0, 0.195, 0.02]]), hair, undefined, undefined, undefined, { hull: 0.5 })}
        {part(facets("myth:lick1", [[0.01, 0.18, -0.06], [0.05, 0.17, -0.07], [0.03, 0.165, -0.11], [0.068, 0.26, -0.115], [0.03, 0.195, -0.04]]), hair, undefined, undefined, undefined, { hull: 0.5 })}
      </group>
    </group>
  );
};
/** a steam jet at t seconds since it started: puffs leave every 1/rate s, shoot along dir, slow down, grow and thin out */
export function steamJet(o: THREE.Vector3, dir: THREE.Vector3, t: number, opt: { power?: number; seed?: number; rate?: number; stop?: number } = {}): Particle[] {
  const { power = 1, seed = 0, rate = 180, stop = 1e9 } = opt, out: Particle[] = [];
  const d = dir.clone().normalize(), a = new THREE.Vector3(0, 0, 1).cross(d).normalize(), b = new THREE.Vector3().crossVectors(d, a);
  const life = 0.62, i1 = Math.floor(Math.min(t, stop) * rate), i0 = Math.max(0, Math.ceil((t - life) * rate));
  for (let i = i0; i <= i1; i++) {
    const h1 = hash(i, seed + 1), h2 = hash(i, seed + 2), h3 = hash(i, seed + 3), tt = t - i / rate;
    if (tt < 0 || tt > life) continue;
    const dist = (4.6 * power * (0.94 + 0.12 * h1)) * (1 - Math.exp(-5.2 * tt)) / 5.2, ang = h2 * 6.283, cone = 0.03 + 0.2 * h3;
    const p = o.clone().addScaledVector(d, dist).addScaledVector(a, Math.cos(ang) * cone * dist).addScaledVector(b, Math.sin(ang) * cone * dist);
    p.y += 0.5 * tt * tt;
    const u = tt / life;
    out.push({ p: [p.x, p.y, p.z], s: (0.085 + 0.34 * Math.sqrt(u)) * (0.8 + 0.4 * h1) * (0.6 + 0.4 * power), a: 0.46 * ss(-0.02, 0.03, tt) * (1 - u) ** 1.3, c: [0.96, 0.97, 1], rot: h2 * 6.28 + tt, seed: h3 * 9 });
  }
  return out;
}

// ---------------------------------------------------------------- M3: the balloon and the pop
/** the ball in the pelvis frame: k 0..1.1 its size; the neck keeps its place, so the ball grows down from under the chin */
export const ballAt = (k: number) => { const r = 0.2 + 0.36 * k; return { r, c: [0, 0.4 - r * 0.93, 0.0] as V3 }; };
export const Balloon: React.FC<{ placed: Placed; k: number; spec: YouSpec; squash?: number }> = ({ placed, k, spec, squash = 0 }) => {
  const M = boneMat(placed, "pelvis"), { r, c } = ballAt(k), w = new THREE.Vector3(...c).applyMatrix4(M);
  const { role, part } = useInk([w.x, w.y, w.z]);
  const shirt = role("shirt", spec.hoodie), jeans = role("jeans", spec.jeans), belt = role("belt", spec.harness ?? "#3b4048"), steel = role("steel", "#c9cdd2"), skin = role("collar", spec.top2 ?? spec.hoodie);
  const half = (top: boolean) => lathe(`ball${top}`, Array.from({ length: 25 }, (_, i) => { const a = (top ? -0.28 : -Math.PI / 2) + (i / 24) * ((top ? Math.PI / 2 + 0.28 : Math.PI / 2 - 0.24)); return [Math.max(0.0005, Math.cos(a)), Math.sin(a) * 0.95] as [number, number]; }), 1, 0.94, 56, 0.006, top ? 3 : 4, 2.15);
  return (
    <group matrixAutoUpdate={false} matrix={M}>
      <group position={c} scale={[r * (1 + squash), r * (1 - squash), r * (1 + squash)]}>
        {part(half(false), jeans)}
        {part(half(true), shirt, undefined, undefined, 1.004)}
        {part(ring(0.985, 0.93, 0.1, 0.03, 0.01, 7, 2.15), belt, [0, -0.24, 0], undefined, undefined, { hull: 0.5 })}
        {part(rbox(0.15, 0.12, 0.04, 0.015), steel, [0, -0.24, 0.96], undefined, undefined, { hull: 0.5, plate: false })}
        {part(ring(0.2, 0.18, 0.07, 0.03, 0.02, 5, 2.2), skin, [0, 0.94, 0], undefined, undefined, { hull: 0.5 })}
      </group>
    </group>
  );
};
const star5 = (R: number, r: number, n = 5): [number, number][] => Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
/** the empty T-shirt: a flat boxy tee, softly billowing */
const teeGeo = () => geo("myth:tee", () => {
  const P: [number, number][] = [[-0.19, -0.27], [0.19, -0.27], [0.185, 0.09], [0.3, 0.0], [0.37, 0.1], [0.2, 0.27], [0.08, 0.27], [0.045, 0.235], [-0.045, 0.235], [-0.08, 0.27], [-0.2, 0.27], [-0.37, 0.1], [-0.3, 0.0], [-0.185, 0.09]];
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.07, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 4 });
  g.translate(0, 0, -0.035);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + 0.03 * Math.sin(p.getX(i) * 9) * Math.cos(p.getY(i) * 7));
  return smoothNormals(g, false);
});
const Sneaker: React.FC<{ part: ReturnType<typeof useInk>["part"]; role: ReturnType<typeof useInk>["role"]; spec: YouSpec }> = ({ part, role, spec }) => {
  const shoe = role("shoe", spec.shoe), sole = role("sole", spec.sole), accent = role("accent", spec.accent), dark = role("shoeIn", "#3a3330");
  return (
    <>
      {part(rbox(0.108, 0.075, 0.238, 0.026, 0.05, 34), shoe, [0, 0.0, 0])}
      {part(rbox(0.12, 0.042, 0.262, 0.012, 0.03, 36), sole, [0, -0.041, 0.002])}
      {part(rbox(0.06, 0.02, 0.095, 0.008, 0, 3), shoe, [0, 0.035, 0.035], [-0.34, 0, 0], undefined, { hull: 0.5, plate: false })}
      {part(ring(0.05, 0.058, 0.026, 0.012, 0, 4, 2.5), shoe, [0, 0.038, -0.062])}
      {part(sblob(0.046, 0.006, 0.053, 2.4, 0, 5, 18), dark, [0, 0.046, -0.062], undefined, undefined, { hull: false, plate: false })}
      {part(rbox(0.07, 0.05, 0.022, 0.008, 0, 5), accent, [0, 0.013, -0.118], undefined, undefined, { hull: 0.5 })}
      {[-1, 1].map((k) => part(rbox(0.006, 0.03, 0.11, 0.003, 0, 6), accent, [k * 0.054, 0.003, -0.01], [0.14, 0, 0], undefined, { hull: false, plate: false }))}
    </>
  );
};
const CONF = ["#ffffff", "#f2c14e", "#e2704f", "#9fd0cc", "#f8efda", "#5e80a6"];
/** the pop at `at`, t seconds after the bang; toCam = unit vector to the camera (the burst opens toward it a little) */
export const Burst: React.FC<{ at: V3; t: number; spec: YouSpec; quat: THREE.Quaternion }> = ({ at, t, spec, quat }) => {
  const { role, part } = useInk(at);
  const N = 190;
  const FM = useMemo(() => ["#0c0c0e", "#b4b4b4", "#ffffff"].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide, toneMapped: false })), []);
  useEffect(() => () => FM.forEach((m) => m.dispose()), [FM]);
  const im = useMemo(() => {
    const mk = (g: THREE.BufferGeometry, n: number) => { const m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n); m.frustumCulled = false; m.layers.set(NOINK); m.setColorAt(0, new THREE.Color()); return m; };
    return { paper: mk(new THREE.PlaneGeometry(0.05, 0.085), N), stars: mk(new THREE.ShapeGeometry(new THREE.Shape(star5(0.065, 0.028).map(([x, y]) => new THREE.Vector2(x, y)))), 44) };
  }, []);
  useEffect(() => () => { for (const m of Object.values(im)) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose(); } }, [im]);
  if (t < 0) return null;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  const fill = (m: THREE.InstancedMesh, n: number, sd: number, flat: boolean) => {
    for (let i = 0; i < n; i++) {
      const h = (k: number) => hash(i + 1, sd + k), z = h(1) * 2 - 1, a = h(2) * 6.283, r = Math.sqrt(1 - z * z);
      const v = new THREE.Vector3(r * Math.cos(a), z, r * Math.sin(a) * 0.75).multiplyScalar(2.2 + 5.4 * h(3)), k = 3.4 + 2 * h(4);
      const p = v.multiplyScalar((1 - Math.exp(-k * t)) / k + 0.05 * t).add(new THREE.Vector3(...at));   // air-like slowdown: cartoon rules
      const w = 2.2 + 4.5 * h(5);
      if (flat) q.copy(quat).multiply(new THREE.Quaternion().setFromEuler(e.set(0.5 * Math.sin(w * t + a), 0.5 * Math.cos(w * t + a), a + (h(6) - 0.5) * 3 * t)));
      else q.setFromEuler(e.set(a + w * t, h(6) * 6.28 + w * 0.7 * t, h(7) * 6.28));
      const s = (0.7 + 0.8 * h(8)) * ss(-0.02, 0.05, t);
      m.setMatrixAt(i, m4.compose(p, q, new THREE.Vector3(s, s, s)));
      m.setColorAt(i, col.set(CONF[Math.floor(h(9) * CONF.length)]));
    }
    m.instanceMatrix.needsUpdate = true; m.instanceColor!.needsUpdate = true;
  };
  fill(im.paper, N, 10, false); fill(im.stars, 44, 40, true);
  const shirt = role("tee", spec.hoodie);
  const fl = t < 0.17 ? [0.62, 0.82, 0.86, 0.64, 0.32][Math.min(4, Math.round(t * 30))] : 0;       // the comic star: 5 frames
  const drift = (v: V3, k: number): V3 => { const d = (1 - Math.exp(-k * t)) / k + 0.07 * t; return [at[0] + v[0] * d, at[1] + v[1] * d, at[2] + v[2] * d]; };
  return (
    <>
      <primitive object={im.paper} /><primitive object={im.stars} />
      {fl > 0 ? (
        <group position={at} quaternion={quat}>
          {([[0, 1.07, 0.2], [1, 1, 0.2], [0, 0.73, 0], [2, 0.68, 0]] as const).map(([m, s, r], i) => (
            <mesh key={i} geometry={geo("myth:flash", () => new THREE.ShapeGeometry(new THREE.Shape(star5(1, 0.58, 11).map(([x, y]) => new THREE.Vector2(x, y)))))} material={FM[m]} position={[0, 0, 0.2 + 0.02 * i]} rotation={[0, 0, r]} scale={fl * s} layers={NOINK} />
          ))}
        </group>
      ) : null}
      <group position={drift([-1.5, -3.1, 0.6], 4)} rotation={[0.5 + t * 1.9, 0.9 + t * 0.8, 0.4 + t * 1.4]}><Sneaker part={part} role={role} spec={spec} /></group>
      <group position={drift([1.9, -2.2, 0.9], 4)} rotation={[-0.5 - t * 1.5, -0.7 + t * 1.0, -0.7 - t * 1.6]}><Sneaker part={part} role={role} spec={spec} /></group>
      <group position={drift([0.15, 1.1, 0.5], 4)} quaternion={quat}>
        <group rotation={[-0.25 + 0.2 * Math.sin(t * 2.4), 0.35 * Math.sin(t * 1.7 + 0.5), 0.22 - t * 0.42]} scale={ss(-0.03, 0.08, t)}>{part(teeGeo(), shirt)}</group>
      </group>
    </>
  );
};

// ---------------------------------------------------------------- the glow behind the figure
export const MythBack: React.FC<{ at: V3; r?: number; k?: number; quat: THREE.Quaternion }> = ({ at, r = 1.6, k = 0.16, quat }) => {
  const m = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uK: { value: k } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uK; varying vec2 vUv; void main() { float r = length(vUv - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - r), 1.5);
      float d = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      gl_FragColor = vec4(max(vec3(0.9, 0.95, 1.0) * a * uK + d * 0.002, 0.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => m.dispose(), [m]);
  m.uniforms.uK.value = k;
  return <mesh geometry={geo("myth:back", () => new THREE.PlaneGeometry(2, 2))} material={m} position={at} quaternion={quat} scale={r} renderOrder={-5} layers={NOINK} />;
};
